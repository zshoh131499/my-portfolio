// This worker owns the detector and at most one transferred camera frame.
// Files in the standalone edition are stored inline as compressed data.
'use strict';
let detector;
const urls=[];
async function source(name,mime){
  if(!self.packaged)return new URL('vision/'+name, self.location.href).href;
  const base=self.packaged[name];
  const zipped=Uint8Array.fromBase64?Uint8Array.fromBase64(base):Uint8Array.from(atob(base),ch=>ch.charCodeAt(0));
  const stream=new Blob([zipped]).stream().pipeThrough(new DecompressionStream('gzip'));
  const buffer=await new Response(stream).arrayBuffer();
  if(!mime)return new Uint8Array(buffer);
  const asset=URL.createObjectURL(new Blob([buffer],{type:mime}));
  urls.push(asset);
  return asset;
}
async function prepare(){
  const [bundle,loader,wasm,model]=await Promise.all([
    source('vision_bundle.mjs','text/javascript'),
    source('vision_wasm_internal.js','text/javascript'),
    source('vision_wasm_internal.wasm','application/wasm'),
    source('hand_landmarker.task')
  ]);
  const {HandLandmarker}=await import(bundle);
  const weights=typeof model==='string'?{modelAssetPath:model}:{modelAssetBuffer:model};
  detector=await HandLandmarker.createFromOptions({wasmLoaderPath:loader,wasmBinaryPath:wasm},{
    baseOptions:{...weights,delegate:'CPU'},runningMode:'VIDEO',numHands:2,
    minHandDetectionConfidence:.53,minHandPresenceConfidence:.52,minTrackingConfidence:.5
  });
  for(const url of urls)URL.revokeObjectURL(url);
  self.packaged=null;
}
self.onmessage=async({data})=>{
  try{
    if(data.type==='start'){
      await prepare();postMessage({type:'ready'});return;
    }
    const {frame,time,serial}=data;
    const result=detector.detectForVideo(frame,time);
    postMessage({type:'sample',hands:result.landmarks,time,serial});
  }catch(error){
    postMessage({type:'failure',message:String(error?.message||error)});
  }finally{data.frame?.close()}
};
