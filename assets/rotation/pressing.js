/* Analytic 12-inch vinyl. paint() is driven by the portfolio, with no idle loop. */
(function () {
  'use strict';
  const vertex = `
    attribute vec2 corner;
    varying vec2 p;
    void main() {
      p = corner * 1.006;
      gl_Position = vec4(corner, 0., 1.);
    }`;
  const fragment = `
    #ifdef GL_FRAGMENT_PRECISION_HIGH
      precision highp float;
    #else
      precision mediump float;
    #endif
    varying vec2 p;
    uniform vec3 dye;
    uniform vec2 light;
    uniform vec2 spin;
    uniform float pixel;

    float grain(vec2 uv) {
      vec3 a = fract(uv.xyx * vec3(.1031,.11369,.13787));
      a += dot(a, a.yzx + 29.07);
      return fract((a.x + a.y) * a.z) - .5;
    }
    float ring(float r, float center, float width) {
      return 1. - smoothstep(width, width + pixel, abs(r-center));
    }
    float peak(float x, float width) {
      float y = x / width;
      return 1. / (1. + y*y);
    }
    vec3 spectral(float phase) {
      return .5 + .5*cos(phase + vec3(.0, 4.189, 2.094));
    }
    void main() {
      float r = length(p);
      if (r > 1. + pixel || r < .023 - pixel) {
        gl_FragColor = vec4(0.);
        return;
      }
      vec2 dir = p / max(r,.001);
      vec2 local = mat2(spin.x,-spin.y,spin.y,spin.x) * p;
      float fleck = grain(floor(local*389.));
      float alpha = smoothstep(.023-pixel,.023+pixel,r)
                  * (1.-smoothstep(1.-pixel,1.+pixel,r));
      vec2 lamp = normalize(vec2(-.65,.82) + light*.27);
      float diffuse = dot(dir,lamp);
      float fiber = grain(floor(local * 248.));
      vec3 ink = mix(vec3(.65,.8,1.),dye,.20);
      vec3 c;

      if(r < .328) {
        // Rag paper, two embossings, a dyed keyline and recessed spindle.
        c = dye*(.91 + .09*dot(p,lamp)*3. + .04*fiber + .025*fleck);
        c += .22*ring(r,.319,.0008) - .31*ring(r,.314,.0012);
        c -= .20*ring(r,.292,.0007) + .15*ring(r,.281,.0004);
        c += .11*ring(r,.287,.0004);
        c -= .13*ring(r,.122,.0015) + .35*ring(r,.068,.002);
        c += .18*ring(r,.115,.001) + .13*ring(r,.074,.001);
        c *= 1. - .44*ring(r,.030,.003);
        c += .25*diffuse*ring(r,.025,.002);
        float mark = smoothstep(.68,.70,local.y/.265);
        c -= .14*mark*ring(r,.258,.005);
        c *= 1.-.35*smoothstep(.321,.328,r);
      } else {
        // Slight eccentricity and uneven pitch give each pass its own reflection.
        float s = r + dot(local,vec2(.0018,-.0013)) + .0005*sin(r*64.);
        float track = s*541. + .42*sin(s*110.) + .16*sin(s*43.);
        float line = .5+.5*cos(track);
        float micro = .5+.5*sin(s*968.+sin(71.*s));
        float energy = .67 + .13*sin(s*146.) + .07*sin(s*295.) + .06*sin(s*72.);
        float gaps = ring(s,.518,.0065) + ring(s,.604,.006)
                   + ring(s,.730,.005) + ring(s,.833,.0065) + ring(s,.895,.004);
        float cut = smoothstep(.403,.418,s)*(1.-smoothstep(.953,.964,s))*(1.-gaps);
        float etch = mix(.83, energy+.32*line+.095*micro,cut);

        // Stationary softboxes illuminate the moving grooves at a grazing angle.
        float swing = .22*light.x + .15*light.y + .045*spin.y + .027*spin.x;
        float top = .712+swing+.034*sin(7.*s);
        float bottom = -.637+.76*swing+.025*cos(10.*s);
        float a = dot(dir,vec2(-sin(top),cos(top)));
        float b = dot(dir,vec2(-sin(bottom),cos(bottom)));
        float upper = peak(a,.236)*.27 + peak(a+.022,.081)*.29
                    + peak(a-.066,.017)*.115 + peak(a+.114,.029)*.065;
        float lower = peak(b,.266)*.17 + peak(b-.010,.086)*.23
                    + peak(b+.080,.021)*.068 + peak(b-.156,.034)*.034;
        float spill = peak(dir.y+.061+light.x*.07,.33)*.051;
        float surface = (.81+.19*sin(4.*s-1.1))*(.86+.14*dir.x);
        vec3 sheen = upper*vec3(.94,.985,1.) + lower*mix(ink,vec3(1.),.52);
        vec3 prism = spectral(a*31.+s*4.2+1.6) * peak(a-.04,.151)
                   + spectral(b*29.-s*3.3-.8) * peak(b+.015,.137);
        sheen += (prism*.105 + ink*spill + ink*.037*max(0.,diffuse));
        c = vec3(.037,.044,.058) + .021*ink;
        c += sheen * surface * etch;
        c += (.051*line + .019*micro + .03*(energy-.5)) * cut;
        c += (fleck*.027 + fiber*.018) * (.6+upper+lower);
        c *= 1.-.32*gaps;
        c += (.05 + .19*(upper+lower))*(
              ring(s,.511,.0008) + ring(s,.611,.001) + ring(s,.724,.0008)
            + ring(s,.840,.001) + ring(s,.890,.0005));
        // Mirror-black runout, terminal groove, raised lip and machined edge.
        if(s < .414) {
          c *= .57;
          c += .085*ring(s,.341,.0007) + .11*ring(s,.386+.01*local.x,.0007);
          c += .05*ring(s,.409,.0007);
        }
        c += .105 * ring(s,.958,.001);
        c *= 1.-.41*ring(r,.976,.007);
        c += (.10+.30*upper+.22*lower)*ring(r,.969,.0012);
        c += (.24+.18*diffuse)*ring(r,.988,.0027);
        c += (.12+.58*max(0.,-diffuse))*ink*ring(r,.997,.0016);
      }
      gl_FragColor = vec4(clamp(c,0.,1.),alpha);
    }`;

  window.pressVinyl = function (canvas) {
    const gl = canvas.getContext('webgl', {
      alpha: true, antialias: false, depth: false, stencil: false,
      premultipliedAlpha: false, preserveDrawingBuffer: true
    });
    if (!gl) return null;
    let program = gl.createProgram(), buffer = gl.createBuffer();
    function destroy() {
      if (!program) return;
      gl.deleteBuffer(buffer);
      gl.useProgram(null);
      gl.deleteProgram(program);
      program = buffer = null;
    }
    for (const [type, src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader,src);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) {
        console.warn('Vinyl shader',gl.getShaderInfoLog(shader));
        gl.deleteShader(shader);
        destroy();
        return null;
      }
      gl.attachShader(program,shader);
      gl.deleteShader(shader);
    }
    gl.bindAttribLocation(program,0,'corner');
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program,gl.LINK_STATUS)) {
      console.warn('Vinyl program',gl.getProgramInfoLog(program));
      destroy();
      return null;
    }
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    const [dye,spin,light,pixel] = ['dye','spin','light','pixel'].map(k=>gl.getUniformLocation(program,k));
    function paint(hex='#67efbe',angle=0,lightX=0,lightY=0) {
      if (!program || gl.isContextLost()) return;
      const color = parseInt(hex.replace(/^#/,''),16);
      gl.useProgram(program);
      gl.viewport(0,0,canvas.width,canvas.height);
      gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
      gl.uniform3f(dye,(color>>>16)/255,((color>>8)&255)/255,(color&255)/255);
      gl.uniform2f(light,lightX,-lightY);
      gl.uniform2f(spin,Math.cos(angle),Math.sin(angle));
      gl.uniform1f(pixel,1.5/Math.min(canvas.width,canvas.height));
      gl.drawArrays(gl.TRIANGLES,0,3);
    }
    return {paint,destroy};
  };
})();
