# Toby Tang Portfolio Brand Specification

## Brand idea

The portfolio presents Toby as a multidisciplinary product designer who turns particles, systems, and visual craft into shipped experiences. The interaction system follows one narrative: **From Particle to Product**.

## Existing identity assets

- Wordmark: `TOBY TANG`, set in Anybody, heavy weight.
- Hero world: the pixel-city video in `hero-bg.mp4`.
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
- Cards use 6–12 px radii, thin translucent borders, and restrained shadows. Glow is reserved for the Hero flow, the active capability, and the Featured Product Case.

## Motion language

- Hero: a quiet, mist-like particle current drifts through loose Product, UX, Game, and VFX formations. Modes morph slowly without visible geometry guides; pointer and touch create a soft current rather than a hard collision. Scrolling gathers the field into a broad, staggered handoff above the featured project.
- Tools: the technology list uses one low-contrast, continuous horizontal marquee. It pauses on hover, the global Pause Motion control, and `prefers-reduced-motion`.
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
- **Rich tier** (`html.is-rich`, fine pointer and motion not paused): Lenis smooth scroll, hero exit parallax, thumbnail parallax (images are oversized by 18% so no edge shows), the cursor follower with `View` / `Open` labels, magnetic CTAs and the scroll-velocity-driven tools marquee.
- Pause Motion tears the rich tier down and restores native scrolling and the CSS marquee; Static and `prefers-reduced-motion` skip both tiers. Menu and lightbox open states stop Lenis so focus trapping keeps working.
- Reveals clear their inline styles on completion so the existing hover transforms keep working; hover zoom on thumbnails uses the `scale` property so it can coexist with GSAP transforms.
- Contact adds a local-time clock for the current base and a copy-to-clipboard control with visible and announced feedback; both work without GSAP.

## Hero fluid ink (`assets/fluid.js`)

A compact WebGL stable-fluids solver (advection, vorticity confinement, Jacobi pressure solve) renders brand-colored ink over the hero. Pointer movement injects velocity and dye; the ink swirls, dissolves over roughly six seconds and the loop sleeps shortly after the last input, so the layer idles at zero frames.

- Layering: the fluid canvas sits at z-index 3 between the particle field and the copy, blends with `screen`, and dims the particle field to 30% while active. Three intersecting masks keep the ink faint under the headline (left), away from the bright sun (centre) and off the CTAs (bottom), so it lives mostly in the dark sky and city on the right.
- Brightness is tone-mapped with a hard cap (`OPACITY`, 0.42) so overlapping strokes saturate instead of washing the hero white; single strokes land around 0.3. Raise `OPACITY` or soften the masks to make it louder.
- Palette follows the selected discipline pill (Product mint, UX pool, Game purple, VFX coral); switching a pill fires a short burst in the new color, and hovering a pill previews its palette.
- Profiles: Full runs a 128-cell simulation with a 720-wide dye buffer, Lite drops to 96 and 480, Static and reduced-motion never start it. A frame-time watchdog downgrades once and then disables the layer on slow GPUs.
- Pause Motion, hidden tabs, open menus and the lightbox freeze the current frame and resume where they left off; Static, reduced motion, coarse pointers, a lost context or a slow GPU tear the layer down and clear it. Touch pointers do not drive it.

## Work stage (`assets/stage.js`)

On large fine-pointer screens the Selected Work grid becomes one pinned, scroll-driven scene, borrowing the single-stage storytelling of the Sammy landing page. The grid markup stays the source of truth: the stage is built from it at runtime and the grid returns whenever the stage is not allowed.

- Structure: a tall track (`.stage`) with a `position: sticky` viewport (`.stage-sticky`). Scroll progress maps to a continuous chapter position; each chapter rests for 62% of its length and morphs during the rest. Scrolling never rests mid-morph: it settles to the nearer pose 220 ms after input stops.
- One glass window holds the project image and interpolates between per-project poses (centre, width, aspect, tilt) under CSS perspective. Copy, gallery satellites, the rolling counter, the accent color and the chapter rail all read the same chapter position.
- Pointer adds a few degrees of tilt, moves the glare and parallaxes the satellites and backdrop by depth. The loop renders only when something changed and stops off screen.
- The window and satellites open the existing lightbox through the original thumbnails, so paging and captions are unchanged.
- Gate: Full profile, fine pointer, at least 1024 × 620, motion not paused or reduced. Everything else (touch, Lite, Static, Pause Motion) keeps the grid. Poses live in `POSES`; add an entry when a fifth project is added, and set `data-stage-label` on the card for its rail name.
- Handoffs: during a morph the window pulls back in depth and leans with the travel direction, the next image wipes in behind a light edge, and the satellites fold into the window and burst back out for the next project. Scroll speed adds a small forward or backward lean.
- Direct control: drag the window sideways (80 px or more) or press the left and right arrow keys while the stage is pinned to move one project; the chapter rail still jumps to any project.
- Backdrop: each project has its own canvas scene tinted with its accent (agent nodes, rising sparks, a perspective grid, ink washes and ripples), a blurred glow of its own image behind the window and an outlined chapter numeral. Scenes slide through each other during a morph and react to the pointer. The canvas draws on every second frame, only while the stage is on screen and the lightbox is closed. Scene order follows `MOTIFS`.

## Site sky (`assets/sky.js`)

One fixed WebGL layer sits behind every section below the hero, so the page reads as a single continuous space instead of stacked navy panels. It draws slow colour clouds crossed by flowing contour lines, takes its palette from the section in view (Work mint/purple, About purple/pool, Expertise mint/coral, Process pool/purple, Experience pool/mint, Contact coral/purple), drifts with scroll and brightens slightly around the pointer.

- `html.has-sky` turns the section backgrounds transparent; without WebGL the original gradients stay.
- Full renders at 0.75× resolution and about 30fps, Lite at 0.45× and about 20fps. Static, reduced motion and Pause Motion hold one still frame. The layer skips drawing while the hero covers the viewport, while the tab is hidden and while the lightbox is open.
- Keep it dark: clouds stay under roughly a third of full brightness and lines stay thin, so body copy never needs a scrim.

## About and Expertise (`assets/sections.js`)

Neither section uses cards.

- **About** is an editorial composition: a three-line oversized headline (the last line outlined in Pool), a free-standing arch portrait that overlaps it, a seal of the four disciplines, and a large-type manifesto. The manifesto lights up word by word with scroll, the headline lines drift in opposite directions, the portrait parallaxes and the seal turns. All of it is scroll-driven, so nothing loops while the page is still.
- **Expertise** is four oversized outlined type rows. One row is open at a time (hover, keyboard focus or tap): its title fills with the discipline colour, an accent rule draws across and the description and tools unfold. The existing Expertise canvas effects still fire from the same rows.
- Without the script every row stays open and the manifesto is fully lit; Static, reduced motion and Pause Motion show the lit, untransformed state.

## Sammy by Sammurai (lead project)

The first project is current, shipped work. Every image is a screenshot of the public sites (sammurai.ai and sammurai.com) and the copy only restates what those pages and the Experience entry already say; nothing internal is shown. Its stage chapter uses a lilac accent and a "listening lines" backdrop (`data-stage-motif="waves"`), echoing the lines behind Sammy on the landing page. Backdrops are now chosen per project with `data-stage-motif` rather than by position.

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

- Hero headline is "I design it. / I build it. / I ship it." with "build" in pool; the description names the role and company.
- Education uses open rows in the Experience language (hairlines, accent bar on hover, courses as underlined mono tags). No cards.
- Contact is a left-aligned typographic closer: three-line uppercase headline with the last line outlined in coral, the email as the main action, and numbered link rows (LinkedIn, ArtStation, Resume). A coral glow trails the pointer. Do not wrap the links in a `nav` element; the site nav styles are global.
- At 900px and below, project cards drop their shells: full-bleed image, outlined project number, hairline meta rows.

## One world: pixel sky under crisp UI

- The hero's pixel-art city sets the rule for the whole page: pixel-art backdrop, crisp type and UI on top.
- The site sky renders as pixel art (one canvas pixel per 4 CSS px, 3 on phones, 5 on Lite), posterised through a 4x4 ordered dither, with block stars. `.site-sky` must keep `image-rendering:pixelated`.
- The first palette below the hero is sunset pink and purple so the city fades into the same sky.
