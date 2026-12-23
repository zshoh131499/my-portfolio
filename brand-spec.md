# Toby Tang Portfolio Brand Specification

## Brand idea

The portfolio presents Toby as a multidisciplinary product designer who turns particles, systems, and visual craft into shipped experiences. The interaction system follows one narrative: **From Particle to Product**.

The page itself is **one evening**. The hero's roof clock reads 15:40; scrolling is going under water and getting later; the sea floor is a sunken twin of the same city at 23:59, where the last train takes you back up to a hero in which night has fallen. New scenes should fit somewhere on that way down.

## Existing identity assets

- Wordmark: `TOBY TANG`, set in Anybody, heavy weight.
- Mark: `assets/images/favicon.svg`, a cream T on a navy tile crossed by three flowing light lines (Pool → Sunset purple → Coral) with a small Pool star, echoing the hero and sky light lines. `favicon-32.png` and `apple-touch-icon.png` are rendered from it.
- Hero world: the pixel-city video in `hero-bg.mp4`, framed as a window with a pixel-art waterfront and a scroll-driven dive by `heroscene.js`.
- Portrait: `assets/images/toby-tang-headshot.webp`.
- Project imagery: the WebP files in `assets/images/` remain the primary proof and should not be obscured by effects.

## Visual tokens

- Navy base: `#0c1445`.
- Pool cyan: `#00d4ff`.
- Mint: `#5eead4`.
- Sunset purple: `#c084fc`.
- Coral: `#ff6b7f`.
- Cream text: `#fff5eb`.
- Display: Anybody. Body: Outfit. Technical labels: Space Mono.
- Cards use 6–12 px radii, thin translucent borders, and restrained shadows. Glow is reserved for the Hero flow, the active capability, and the product case kickers (Sammy, AI Business Simulator).

## Motion language

- Hero: a quiet, mist-like particle current drifts through loose Product, UX, Game, and VFX formations. Modes morph slowly without visible geometry guides; pointer and touch create a soft current rather than a hard collision. Scrolling gathers the field into a broad, staggered handoff above the featured project.
- Tools: the technology list uses one low-contrast, continuous horizontal marquee. Figma leads, followed by the front-end stack (React, TypeScript, JavaScript, Next.js), then the game, 3D and VFX tools. It pauses on hover, the global Pause Motion control, and `prefers-reduced-motion`.
- Expertise: Product uses a grid, UX uses connected nodes, Game uses trajectories, and VFX uses energy ripples.
- Projects: AI uses agent nodes, Game uses sparks, VFX uses a shockwave, and Calligraphy × 3D uses ink diffusion.
- Effects are short, input-driven, and idle at zero animation frames. Mouse, touch, and keyboard focus receive equivalent responses.
- Respect `prefers-reduced-motion`; the Pause Motion control stops the Hero video and all Canvas animation.

### P3 motion specification

| Token | Value | Use |
| --- | --- | --- |
| Fast | `160ms` | Color, opacity, underline, and focus feedback |
| Base | `280ms` | Small transforms, borders, shadows, and control state changes |
| Slow | `520ms` | Navigation, media transitions, and section reveals |
| Effect | `720ms` | Standard one-shot Canvas responses |
| Effect long | `960ms` | Organic diffusion, ripples, and ink-like responses |
| Morph | `1040ms` | Hero formations and other deliberate state-to-state transformations |

- Use `cubic-bezier(.22, 1, .36, 1)` as the primary easing. Linear easing is reserved for the Tools marquee; particle springs and smootherstep interpolation are reserved for generative formations.
- Use three viewport triggers: **near** (`threshold: 0`, `rootMargin: 100px`) for resource preparation, **reveal** (`threshold: .18`, bottom margin `-18%`) for one-shot content entry, and **commit** (`threshold: .62`, once per item) for coarse-pointer previews. The Hero scroll handoff remains a separate narrative timeline.
- Color feedback is semantic: Pool cyan for global actions and focus, Mint for Product and shipped states, Sunset purple for Game, Coral for VFX and energy, and Cream for neutral selection. Strengthen the existing semantic color before adding glow or a new hue.

| Profile | Frame rate | Canvas DPR | Hero particles | Default use |
| --- | ---: | ---: | ---: | --- |
| Full | `60fps` | up to `1.5` | `120–150` | Healthy desktop and fine-pointer devices |
| Lite | `30fps` | `1` | `42–56` | Screens up to 900 px, coarse pointers, or limited hardware |
| Static | `0fps` | up to `1` | `24–32`, drawn once | Reduced motion, Save-Data, or sustained low performance |

- Profiles may only step down during a session. Mobile starts in Lite: avoid hover-only behavior, keep touch and keyboard responses equivalent, run no more than one local effect at once, and remove secondary continuous motion before hiding content.
- Pause video, Canvas, and the Tools marquee outside the **near** range and whenever the page is hidden, the menu or lightbox is open, or the user pauses motion. Resume only visible instances. Temporary background or user pauses remain distinct from the persistent Static profile.
- `prefers-reduced-motion` always selects Static, replaces scroll animation with immediate state changes, and preserves a clear still composition rather than an empty effect layer.

## Guardrails

- Never place decorative effects above readable copy or project labels.
- Keep project screenshots visually dominant.
- Avoid adding new glow, pill, or looping-animation styles unless they replace an existing one.
- Keep Hero particles low-contrast and organic: no permanent grids, straight connection networks, synchronized pulsing, or tightly collapsed landing points.
- Maintain a 44 px target for interactive controls and a visible focus indicator.

## Motion enhancements layer (`assets/enhance.js`)

The enhancement layer sits on top of `motion.js` and borrows the vocabulary of award-winning typographic portfolios: smooth scrolling, masked text reveals, scroll-linked parallax, a cursor follower and magnetic controls. It never replaces the particle system and degrades to the CSS fallbacks when GSAP is unavailable.

- Libraries: GSAP 3.13 core, ScrollTrigger and SplitText, plus Lenis 1.3 for smooth scrolling. All are pinned CDN builds; `html.no-enhance` marks a page where they failed to load.
- **Base tier** (`html.is-enhanced`, any profile except Static): hero entrance choreography with masked headline lines, one-shot section reveals (titles split into masked lines on entry and reverted afterwards), project card wipe-ins, the experience timeline draw and the top scroll-progress line.
- **Rich tier** (`html.is-rich`, fine pointer and motion not paused): Lenis smooth scroll, hero exit parallax, thumbnail parallax (images are oversized by 18% so no edge shows), the cursor follower with `View` / `Open` / `See work` / `ArtStation ↗` labels (`ArtStation ↗` over art stickers and falling cards that leave the site, `View` over falling cards that open the lightbox; it is written straight from each pointer event with no easing, has no click squeeze, and grows on hover by scaling from its tip, so it never trails the hidden system cursor), magnetic CTAs and the scroll-velocity-driven tools marquee.
- In-page links settle in 1.1 s; jumps of more than three screens take up to 2.3 s with a slow start, so a long one reads as a dive through the water rather than a blur.
- Pause Motion tears the rich tier down and restores native scrolling and the CSS marquee; Static and `prefers-reduced-motion` skip both tiers. Menu and lightbox open states stop Lenis so focus trapping keeps working.
- Reveals clear their inline styles on completion so the existing hover transforms keep working; hover zoom on thumbnails uses the `scale` property so it can coexist with GSAP transforms.
- Contact adds a local-time clock for the current base and a copy-to-clipboard control with visible and announced feedback; both work without GSAP.

## Hero window (`assets/heroscene.js`)

The first screen is a small playful scene rather than a backdrop. The copy has the left half of the screen to itself; the pixel city stands at the water's edge inside a rounded window on the right, and small stickers pop out around it. Scrolling is the way in: the window opens to full screen, the camera dives under the water and Selected Work rises out of it. The motion language borrows from the Sammy landing page: things pop in with a little overshoot, float, bounce when touched, and fly apart when you move on.

- Layout: `html.has-hero-window` is set in the head before first paint when WebGL is available and reduced motion is off. The hero becomes a 230vh track (190vh on small screens) with a sticky 100vh `.hero-stage`, and Selected Work overlaps the last part of the track so its heading rises as the dive ends. `body` uses `overflow-x: clip` here, because `hidden` would turn it into a scroll container and stop the stage from sticking.
- The window: the footage is drawn through WebGL into a rounded rect (right half on desktop, the top of the screen above the copy on phones, sized to the room the copy leaves). Above the waterline the footage gets a light unsharp mask, since the source video is soft; below it the scene is mirrored as a pixel-art reflection on the art's own grid, with a slow swell, smeared lights and depth. Keep the motion at a calm, lagoon pace. The window pops in with a slight overshoot, and the pointer tilts the scene and the stickers a few pixels.
- Stickers (`.hw-sticker`): a chat bubble from Toby (click for the next line, after a typing indicator), a "Toby · designing" cursor, a "build passing" chip, a "Now shipping · Sammy" card that links to the Sammy case study, the mark as a badge, and a "Dive in" button. They pop in one after another, float gently, and bounce when touched. No two move alike: the stylesheet gives each its own float period, height and drift (`--ft`, `--fdx`, `--fdy`, `--frz`) and hover lift (`--hy`, `--hsc`, `--hrz`); on load `heroscene.js` nudges each float's period and height, picks its easing (`--fe`) and bends its path into an arc (`--fcx`); and every bounce, from a press or a hint, draws a fresh jump, tilt, squash and speed (`--pj`, `--pr`, `--ps`, `--pq`, `--pt`). Hovering a headline line pops its sticker (design: cursor, build: build chip, ship: shipping card); choosing a discipline bounces the badge, ripples the water and tints the reflected neon (Product mint, UX pool, Game purple, VFX coral). Phones keep only the chat bubble and the shipping card.
- Role pills (`.role-pill`) are links, one project each: Product Engineer → Sammy, UI/UX Designer → AI Business Simulator, Game Designer → Freestyle Exile, VFX Artist → Dream Raiders 2. While the work stage is pinned they scroll to that project's chapter (`siteStage.show`), otherwise to its card. Hover or focus previews the discipline's tint; the chosen pill keeps `.is-on` (cream text, underline) and the tint. The cursor reads `See work` over them.
- Art stickers (`.hw-art`): ten works from ArtStation (`assets/images/art/`, 240px WebP, about 60 KB in all) as die-cut shapes with a cream outline, each one a different shape with its own idle motion: Cyber Pop Sphere as a planet with a tilted ring and Serene Lotus Pond as its orbiting moon, The Tome of Ethereal Whispers as a tilting hexagon, Temple in the Clouds as a drifting cloud inside the window's sky, Firework as a slowly turning starburst (sparks screened over a coral-to-purple gradient), NFT Coin as a diamond that flips now and then, Ethereal Evaporation as a glossy bubble on the water, the hand puppy rig as a beating heart, The Sentinel of Sunset as a wobbling star, Reverie on the Last Train as a swinging ticket (LAST TRAIN 23:59), and a Storyboard frame as a swaying polaroid. They pop in after the main stickers, spring bigger on hover with a title label, open the work on ArtStation in a new tab (the cursor says `ArtStation ↗` first, since the site only holds 240px crops of most of them), and fly out on scroll with the rest. They are mouse-only shortcuts (`tabindex="-1"`, `aria-hidden`), since the ArtStation link elsewhere on the page carries the same work. Phones keep the planet, the star and the bubble, scaled down; the others and the labels are hidden. Each one drifts on its own path (`--ft` period, `--fdx`/`--fdy` travel, `--frz` sway) and answers the pointer in its own way: the planet turns, the tome opens toward you, the cloud puffs up, the firework bursts, the coin flips over, the bubble wobbles like jelly, the heart races, the star spins one point, the ticket is tugged on its string and the polaroid is picked up and straightened. They are scattered on purpose rather than lined up on the frame: two float in the gap between the headline and the window, four sit inside the window's sky, two hang off its right edge and two drop below it. Each can carry a resting tilt (`--rot`) and size (`--s`) so no two read alike. Keep new stickers clear of the headline text, the pills, the buttons, the Dive in button and the motion toggle; at 1366 × 768 the lowest ones end just inside the viewport.
- Scroll story (progress through the pinned track): the copy slides left and fades by about 22%; the stickers fly outward and fade by 30%; the window opens to full screen by 50%; from 40% to 92% the water rises over the frame with light shafts and pixel bubbles drifting up, and the scene dissolves through an ordered dither (no soft gradient) into the deep, where Selected Work is already rising.
- Water input: the mouse draws ripples, a click on the scene drops a larger one, and the odd drop lands on its own while the window is at rest.
- Fallbacks: without WebGL, or with reduced motion, the hero keeps its original single-screen layout and the same scene fills it edge to edge, with the copy's box measured and darkened behind it. Without WebGL the original video and overlay remain. Small screens use the poster. Full draws about 30 fps at up to 1.5× DPR, Lite about 20 fps at 1×; Static holds a still frame, and Pause Motion freezes the water and the floating stickers (scrolling still opens the window, since it follows the user's own input). It stops off screen.

- Night: after the last train (`siteHeroScene.setNight`), a grade in the shader cools the sky, turns the sun's disc into a moon and keeps everything that is lit (windows, signs, neon). More stars come out, the roof clock becomes a lit board that starts at 00:08 and keeps counting, the chat bubble switches to its night lines and the ticket sticker reads FIRST TRAIN 05:00. The disc and the clock are placed in the artwork's own coordinates (1920 × 1050), so they must be moved if the footage changes.

## Hero drop (`assets/herodrop.js`)
- Clicking or tapping anywhere in the hero (not on a link, button or window sticker) throws 10 of Toby's own works out of that point (7 on Lite, 6 under 700px). They tumble and drift down like paper. On first load, 6 works (3 on phones) drift down over the window by themselves about 2.3s after load, so people find the idea. The caption reads "Click anywhere · Scroll to dive in" and the chat line "Tap anywhere. My work rains down."
- Each work is a two-sided die-cut card in CSS 3D: the art on a cream sticker border at the front, cream paper at the back. Shapes are circle, rounded square, hex, diamond, star, burst, heart, or a captioned polaroid. Images are 240px square crops in `assets/images/art/` (`3d-*` crops come from the ArtStation frames). The works are dealt from a shuffled deck, so one burst rarely repeats a piece.
- Physics, per card:
  - gravity of 1400px/s²;
  - quadratic drag, so a fast throw (1400–2500px/s, fanned over the upper half) brakes hard and hangs at about 0.55s;
  - linear drag that is low during the launch and rises as the card "catches the air". It grows further when the card tips flat, giving a terminal speed of about 400px/s;
  - a damped spring that keeps the card near face-on, plus a slow rock, so it flips at the burst and then flutters;
  - a sideways glide driven by the rock, so it sways as it falls.
- Light from the upper left shades each card and slides a highlight across it as it turns. Cards are sorted by depth.
- Cards behind the front plane that reach the window's waterline sink into the water, fading as they go, and ripple it. Nearer cards pass in front of the window.
- Clicking a falling card opens that work instead of throwing more: 3D pieces open the lightbox on the 3D Worlds images at their own frame (`siteLightbox.open`, pageable through the set; Orbital Harmony, Fragmentation of Rifle and the lighting test start on the collage), and the rest open their ArtStation page in a new tab. Cards stay `aria-hidden` and unfocusable, since the same works are reachable in the project section.
- It does not run under reduced motion, Pause Motion or the Static profile; pausing clears any cards already falling. The loop only runs while cards are alive, with at most 64 cards.

## Work stage (`assets/stage.js`)

On large fine-pointer screens the Selected Work grid becomes one pinned, scroll-driven scene, borrowing the single-stage storytelling of the Sammy landing page. The grid markup stays the source of truth: the stage is built from it at runtime and the grid returns whenever the stage is not allowed.

- Structure: a tall track (`.stage`) with a `position: sticky` viewport (`.stage-sticky`). Scroll progress maps to a continuous chapter position; each chapter rests for 62% of its length and morphs during the rest. Scrolling never rests mid-morph: it settles to the nearer pose 220 ms after input stops.
- One glass window holds the project image and interpolates between per-project poses (centre, width, aspect, tilt) under CSS perspective. Copy, gallery satellites, the rolling counter, the accent color and the chapter rail all read the same chapter position.
- Pointer adds a few degrees of tilt, moves the glare and parallaxes the satellites and backdrop by depth. The loop renders only when something changed and stops off screen.
- The window and satellites open the existing lightbox through the original thumbnails, so paging and captions are unchanged.
- Gate: Full profile, fine pointer, at least 1024 × 620, motion not paused or reduced. Everything else (touch, Lite, Static, Pause Motion) keeps the grid. Poses live in `POSES` (six now); add an entry when a project is added, and set `data-stage-label` on the card for its rail name. `data-stage-sats` caps how many gallery images float around the window as satellites (the default is three; the 3D Worlds collage uses 0 because the window already shows several works).
- Handoffs: during a morph the window pulls back in depth and leans with the travel direction, the next image wipes in behind a light edge, and the satellites fold into the window and burst back out for the next project. Scroll speed adds a small forward or backward lean.
- Direct control: drag the window sideways (80 px or more) or press the left and right arrow keys while the stage is pinned to move one project; the chapter rail still jumps to any project.
- Backdrop: each project has its own canvas scene tinted with its accent (agent nodes, rising sparks, a perspective grid, ink washes and ripples), a blurred glow of its own image behind the window and an outlined chapter numeral. Scenes slide through each other during a morph and react to the pointer. The canvas draws on every second frame, only while the stage is on screen and the lightbox is closed. Scene order follows `MOTIFS`. The scenes thin out under the copy, so no line runs through a sentence, and each change of project pushes the water (and the fish) along with the morph.

## The deep (`assets/ocean.js`)

One fixed layer sits behind the hero copy and every section below it, so "Dive in" keeps going for the whole page. Behind the hero it is the art's dusk sky; past the dive it is the sea. The site's flowing contour lines run through all of it, and scroll is depth:

| Section | Depth | What lives there |
| --- | --- | --- |
| Selected Work | Sunset shallows | Light shafts from the surface, a few fish round the edges of the stage |
| About | Twilight | Jellyfish and a few fish in the gap beside the copy |
| Expertise | Midnight | Only moving things glow; the contour lines take the colour of the open row |
| Signal Lab | Darkest | A whale crosses behind the phase word with the scroll |
| Experience, Education | City haze | The fish hang back as silhouettes; the first roofs appear |
| Contact | Sea floor | A sunken twin of the hero's city, its roof clock at 23:59, a big screen playing Toby's 3D works, and the station |

- Drawing: creatures, buildings and kelp are hard-edged sprites on a small 2D canvas (one canvas pixel per block); a WebGL pass lights it. Palettes per section live in `KEYS`, the loops the fish swim in `laneFor`, the skyline in `paintCity`.
- Contour lines are the signature of this layer and stay on every screen, behind the hero copy too. They drift slowly like the heights on a map, bend round the pointer and light up beside it (or beside the train's headlight), and carry the section's colour: Pool in Work and Signal Lab, Cream in About, Mint in Expertise, Sunset purple in Experience, Coral in Contact. In Expertise they follow the open row (Product mint, UX pool, Game purple, VFX coral). They fade to about a third behind copy.
- Fish are a handful, never a crowd: 14 on Full, 8 on Lite, 6 on phones. They keep to the edges and the gaps, and never gather round the pointer or in front of the work.
- It answers input rather than playing at the reader: the lines follow the pointer, fish shy away from it, and project changes push the water sideways. A click on open water sends a sonar ring (the whale answers with its own), and the pointer or a ring lights the city's windows, which stay lit. Hints appear once each, for seven seconds.
- Copy comes first: the layer measures where text is (`COPY`), fish and jellyfish steer around it, and anything that still passes behind it is dimmed by 84%. Add a selector there when a new text block sits directly on the water.
- Keep it dark: apart from the shallows right under the hero, the water stays under roughly a third of full brightness.
- `html.has-sky` turns the section backgrounds transparent; without WebGL the original gradients stay. Full draws about 30 fps, and every frame while the page scrolls; Lite about 20 fps with fewer fish. Static, reduced motion and Pause Motion hold one composed still frame. It skips drawing while the hero covers the screen, while the tab is hidden and while the lightbox is open.

## The last train (`assets/station.js`)

The end of the page is a way back instead of a dead end. A train after Toby's film "Last Train" (silver-violet cars, coral light in the windows, flowers growing over everything) pulls in at SEA FLOOR when Contact is reached; a pixel Toby waits on the platform and waves when you reach for the train or the email.

- `Last train up ↑` is a plain link to the hero, styled like the hero's "Dive in". With motion allowed it becomes a ride of about 6.5 seconds: the doors close, only the water stays on screen, and the page runs backwards past the city, the whale and the last light while the train climbs with the fish beside it. It arrives at a hero at night. The next one is the first train, and brings the sunset back.
- The visitor stays in charge: wheel or touch hands the page back on the spot, a click, Enter, Space or Escape skips to the arrival, and keyboard riders land on the hero heading. Static, reduced motion and Pause Motion skip the ride and simply arrive at the other time of day.
- Station and train are painted on the ocean layer (`siteOcean.dock`), so they share its pixel grid and light. The box's height follows `--deep-block`, which the ocean sets. Without WebGL the link stands alone as a "back to the top" button.
- At night the train now and then crosses the sky above the headline and drops a few petals.
- The evening's clock is a small tab on the end of the scroll progress line: 15:40 to 23:59 by day, 00:08 to 05:00 after the last train. It always runs forward, on board too.

## About and Expertise (`assets/sections.js`)

Neither section uses cards.

- **About** is an editorial composition: a three-line oversized headline (the last line outlined in Pool), a free-standing arch portrait that overlaps it, a seal of the four disciplines, and a large-type manifesto. The manifesto lights up word by word with scroll, the headline lines drift in opposite directions, the portrait parallaxes and the seal turns. All of it is scroll-driven, so nothing loops while the page is still.
- **Expertise** is four oversized outlined type rows. One row is open at a time (hover, keyboard focus or tap): its title fills with the discipline colour, an accent rule draws across and the description and tools unfold. The existing Expertise canvas effects still fire from the same rows.
- Without the script every row stays open and the manifesto is fully lit; Static, reduced motion and Pause Motion show the lit, untransformed state.

## Sammy by Sammurai (lead project)

The first project is current, shipped work. Every image is a screenshot of the public sites (sammurai.ai and sammurai.com) and the copy only restates what those pages and the Experience entry already say; nothing internal is shown. Its stage chapter uses a lilac accent and a "listening lines" backdrop (`data-stage-motif="waves"`), echoing the lines behind Sammy on the landing page. Backdrops are now chosen per project with `data-stage-motif` rather than by position.

## 3D Worlds (collage card)

The second project, right after Sammy, is a collage of personal 3D work from ArtStation: Reverie on the Last Train, Pool of Dread (poolcore) and A Normal Dream as the large tiles, with Cybernetic Seascape, Orbital Harmony and Fragmentation of Rifle along the bottom. The rifle tile is a mid-shatter frame (about 3 s into the clip, stitched from four 2× captures because the clip cannot be downloaded or drawn to a canvas), not the intact-rifle thumbnail. The collage is one 1600 × 1000 WebP (`assets/images/3d-worlds-collage.webp`) composed from the full-size ArtStation frames with 12 px navy gutters and rounded tiles, so the stage window and the lightbox treat it like any other hero image. The gallery holds five single frames (`3d-worlds-*.webp`, 1200 px wide) that the lightbox pages through after the collage.

- Grid: a full-width card under Sammy with the copy on the left and the collage framed at 16:10 on the right. On hover or keyboard focus a name tag rises onto each tile (`.worlds-tags`, positioned in percentages of the 16:10 frame, so the frame must stay 16:10 and this card skips the image parallax and hover zoom). Phones show the collage edge to edge without tags.
- Stage: chapter two, window on the right, peach accent (`label-3d`), the perspective-grid backdrop (it echoes the tiled pool rooms) and no satellites.
- Order: Sammy, 3D Worlds, Dream Raiders, Freestyle Exile, Calligraphy × 3D, then the AI Business Simulator as the closing full-width card. Poses are taken by position, so the Simulator now uses the last pose (window right, 16:10).
- To swap a tile, rebuild the collage with the same grid so the tag positions still match, or move the tags with it.

## Experience timeline (`assets/experience.js`)

Roles are listed newest first and numbered in order; the ruler above them places one bar per role by its real start and end month. Roles that overlap in time (the part-time Cornell research role runs beside Assurant and Sammurai) move up a lane (`--lane`), so no bar hides another. The Cornell entry restates the résumé's Sibley School research (Unity VR simulations for agrivoltaic farms); the earlier self-employed portfolio tutoring entry was removed.

## Signal Lab (`assets/signal.js`)

The process section is an instrument rather than a card. One canvas signal tells the story: scattered noisy traces (Frame, Pool) converge into a single clean wave (Prototype, Sunset purple) and lock into a steady line with a travelling pulse (Ship, Mint). An oversized phase word rolls like a reel, outlined numerals sit behind it, and the pointer swells the wave. On large fine-pointer screens the section pins and scroll plays the three phases; elsewhere it is an accessible tablist. Static, reduced motion and Pause Motion draw one still frame, and without the script the three panels stack.

## Personal mark

The tab icon and nav mark are a dreamcore doorway: an arch opening onto a violet-to-peach sky with a single Pool eye and clouds at the threshold, on deep navy. It replaces the plain "T".

## Experience index

- Experience is a role index, not a bullet timeline: six rows (index, role, company, years) with one role open at a time.
- A time ruler above the rows draws one bar per role from its real start and end month (`data-start` / `data-end` on `.xp-item`); the open role's bar lights in that role's accent (`--xa`).
- Desktop (1024px and up): rows on the left, the open role's detail on the right with an outlined numeral; hover, focus, click, arrow keys or a ruler bar switches role.
- Narrower screens: the same rows are a one-open accordion. Without `assets/experience.js` every role is listed in full.
- Keep each role to two or three bullets.

## Hero line, Education, Contact, mobile projects

- Hero headline is "Small worlds / you'll want / to stay in." with "worlds" in pool: it ties the product work, the games and the 3D worlds to the town-by-the-water hero. The eyebrow above it names the role and company ("Product Engineer at Sammurai"), and is the one intro line phones keep; the description below says what Toby does without repeating the role, and is hidden on phones.
- Education uses open rows in the Experience language (hairlines, accent bar on hover, courses as underlined mono tags). No cards.
- Contact is a left-aligned typographic closer: three-line uppercase headline with the last line outlined in coral, the email as the main action, and numbered link rows (LinkedIn, ArtStation, Resume). Both résumé links (nav and Contact) open the PDF in a new tab; neither forces a download. The description and the clock line say what Toby is open to: full-time product engineer and design engineer roles, NYC or remote; About ends on the same line. A coral glow trails the pointer. The section ends on the station platform (see The last train), with the footer on the platform's wall. Do not wrap the links in a `nav` element; the site nav styles are global.
- At 900px and below, project cards drop their shells: full-bleed image, outlined project number, hairline meta rows.
- Project links name where they go ("Get it on the App Store", "Visit the game site", "View on ArtStation"), never a generic "View Project"; every external link carries ↗ and a screen-reader "(opens in new tab)".

## One world: pixel world under crisp UI

- The hero's pixel-art city sets the rule for the whole page: pixel-art backdrop, crisp type and UI on top.
- The ocean layer renders as pixel art (one canvas pixel per 4 CSS px, 3 on phones, 5 on Lite): flat steps of light with a 4x4 ordered-dither seam between them, finer in the dark. `.site-sky` must keep `image-rendering:pixelated`.
- The first water below the hero is sunset pink and purple, so the city's light carries on under the surface.
- Sprites share one ink set (dark navy bodies, purple outlines, orange beacons, warm windows) taken from the hero art.
