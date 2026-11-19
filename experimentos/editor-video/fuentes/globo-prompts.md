<!-- Fuente: https://www.its-applied-ai.com/r/balloon · descargado 2026-11-19 · texto íntegro de la página -->

One Hot Air Balloon, 10 Animation Styles: The Claude Code Prompts | Applied AI

✨Applied AI

You commented "BALLOON"
# One Hot Air Balloon, 10 Animation Styles: The Claude Code Prompts
One prompt for each style in the Reel, ready to paste into Claude Code
Here are the ten prompts, one for each style in the Reel. Each one can be pasted into Claude Code (HyperFrames or Remotion) and works on its own. Swap the bits in [brackets] for your own colours or subject, and the rest of the style stays the same.

### 1. Three.js-3D

Build a 3-second, 1080×1920, 30 fps vertical animation: a hot air balloon fires its burner, swells, drops its tether ropes and lifts off from a field, rising past the camera. Render it in real 3D with three.js.
Content (swap in your own): balloon stripes in [coral #C4613F and cream], accent band in [gold #E8B04A], one distant balloon in [teal #2f6f73].
Scene: Build the envelope with LatheGeometry from a teardrop profile (round crown, narrowing to a neck), split into 16 scalloped gores that alternate the two stripe colours, with a gold band near the equator. Hang a woven wicker basket (box with a slightly darker rim) on four cables, with a burner cone between them. Ground is a soft green plane with low-poly cone pine trees around the edges, a small scorch disc under the basket, and two or three small distant balloons. Light it at golden hour: a warm directional sun (#fff1d6) with soft shadow maps, a cool sky fill, light fog (#f6ead6) for depth, and a sky gradient from pale blue to warm cream.
Flame: an additive orange-to-yellow cone (#ff8a3a to #fff1b0) plus a point light inside the envelope whose intensity follows the flame, so the lower gores glow warm when it fires.
Motion (drive everything from timeline time): the burner flares at 0s and the envelope swells to full size with an elastic ease by 0.75s. The tethers drop at 0.5s, and at 0.6s the balloon lifts off, accelerating up about 1,300 px with a gentle ±2.4° sway. From 0.7s the camera tilts up 340 px and pushes in slightly so the craft rises past it. The shadow shrinks, clouds drift in opposite directions and a distant balloon rises slowly. In 3D, start the camera low and close to the basket and let it climb with the craft so the balloon sails past the lens.
Finish: MeshStandardMaterial everywhere with slight roughness, ACES tone mapping, gentle vignette.📋Copy Prompt

### 2. Paper-Cutout

Build a 3-second, 1080×1920, 30 fps vertical animation: a hot air balloon fires its burner, swells, drops its tether ropes and lifts off from a field, rising past the camera. Style it as a layered paper-cut diorama.
Content (swap in your own): balloon stripes in [coral #C4613F and cream], accent band in [gold #E8B04A], one distant balloon in [teal #2f6f73].
Scene: Every shape is a flat piece of card with a soft drop shadow (offset 4–8 px, 25% brown #3a1608) so the layers read as stacked paper. Background is warm cream paper (#f7ead2) with a feTurbulence grain overlay. Behind the hills sits a coral paper sun with three concentric halo rings, a few cream paper clouds with cut edges, small V-shaped birds and the distant balloon. Two or three layers of rolling green hills (#3f6e45 and lighter greens), a white picket fence, and foreground bushes with tiny paper flowers and grass tufts framing the bottom corners.
Balloon: each gore is its own cut strip in alternating stripe colours with a thin darker edge, a gold band, kraft-brown cables (#5a3a22) and a basket made of crossed paper strips. Give the edges a slight wobble with feDisplacementMap so they look hand-cut.
Flame: layered orange and yellow paper teardrops.
Motion (drive everything from timeline time): the burner flares at 0s and the envelope swells to full size with an elastic ease by 0.75s. The tethers drop at 0.5s, and at 0.6s the balloon lifts off, accelerating up about 1,300 px with a gentle ±2.4° sway. From 0.7s the camera tilts up 340 px and pushes in slightly so the craft rises past it. The shadow shrinks, clouds drift in opposite directions and a distant balloon rises slowly.
Finish: keep the lighting flat and let the cast shadows do the depth.📋Copy Prompt

### 3. Isometric

Build a 3-second, 1080×1920, 30 fps vertical animation: a hot air balloon fires its burner, swells, drops its tether ropes and lifts off from a field, rising past the camera. Style it as a clean isometric low-poly illustration.
Content (swap in your own): balloon stripes in [coral #C4613F and cream], accent band in [gold #E8B04A], one distant balloon in [teal #2f6f73].
Scene: A floating island made of isometric grass tiles (three-tone shading: light top, mid left, dark right) with rocky underside chunks, a dirt path, a small red barn, a short fence, rounded bushes and stacked-cone pine trees. A couple of tiny floating islets and blocky iso clouds hang in a soft sky gradient (cream #f6ead6 to pale blue).
Balloon: a faceted low-poly envelope built from flat-shaded polygons. Each gore is split into quads that get lighter on the sun side and darker on the shade side, so it reads as a crisp 3D gem shape. Add a gold band, a cube basket in wood tones (#a46a35, #7a5235, #5a3a22) and thin cables. Put a soft elliptical contact shadow under the basket.
Flame: a faceted yellow-orange diamond (#ffc94a to #ffe7b8) with a warm glow inside the envelope.
Motion (drive everything from timeline time): the burner flares at 0s and the envelope swells to full size with an elastic ease by 0.75s. The tethers drop at 0.5s, and at 0.6s the balloon lifts off, accelerating up about 1,300 px with a gentle ±2.4° sway. From 0.7s the camera tilts up 340 px and pushes in slightly so the craft rises past it. The shadow shrinks, clouds drift in opposite directions and a distant balloon rises slowly.
Finish: crisp edges, no outlines, one gentle drop shadow under the island so it floats.📋Copy Prompt

### 4. Mosaic

Build a 3-second, 1080×1920, 30 fps vertical animation: a hot air balloon fires its burner, swells, drops its tether ropes and lifts off from a field, rising past the camera. Style it as a glazed tile mosaic on a wall.
Content (swap in your own): balloon stripes in [coral #C4613F and cream], accent band in [gold #E8B04A], one distant balloon in [teal #2f6f73].
Scene: Draw the whole frame on a canvas, then rebuild it from about 5,000 small square tesserae (about 20 px) in offset rows. Give every tile fixed, seeded irregularity: ±1 px position jitter, slightly uneven size, a tiny rotation and a ±5% brightness variation, with dark grout (#2e2622) showing between them. Sample each tile's colour from the scene underneath and snap it to a limited palette: sky blues, cream (#f4e6c8), field greens (#6c9a45), wood browns, coral, gold and teal.
Scene content: a sun disc, hills and a field, a fence line, the shadow and ropes, the distant balloon and the main balloon with a dark tile outline around the envelope so it reads clearly.
Tile finish: a subtle bevel on each tesserae (light top-left edge, dark bottom-right) and a glossy glaze highlight.
Flame: bright orange and yellow tiles (#ff9a3a, #ffe6a0) that flicker by swapping colours.
Motion (drive everything from timeline time): the burner flares at 0s and the envelope swells to full size with an elastic ease by 0.75s. The tethers drop at 0.5s, and at 0.6s the balloon lifts off, accelerating up about 1,300 px with a gentle ±2.4° sway. From 0.7s the camera tilts up 340 px and pushes in slightly so the craft rises past it. The shadow shrinks, clouds drift in opposite directions and a distant balloon rises slowly. Re-sample the tiles every frame so the motion stays in the mosaic grid.
Finish: a slow diagonal glaze sheen sweeps across the wall once during the clip.📋Copy Prompt

### 5. Pixel-Art

Build a 3-second, 1080×1920, 30 fps vertical animation: a hot air balloon fires its burner, swells, drops its tether ropes and lifts off from a field, rising past the camera. Style it as 16-bit pixel art.
Content (swap in your own): balloon stripes in [coral #C4613F and cream], accent band in [gold #E8B04A], one distant balloon in [teal #2f6f73].
Scene: Draw at a native resolution of 180×320 on a canvas, then scale it up 6× with image smoothing turned off so every pixel stays crisp. Use the 16-colour Sweetie-16 palette (#1a1c2c, #5d275d, #b13e53, #ef7d57, #ffcd75, #a7f070, #257179, #94b0c2, #f4f4f4 and so on) and quantise everything to it with 4×4 ordered (Bayer) dithering for the gradients.
Sky: a retro sunset gradient from purple to coral, with a striped setting sun cut by horizontal gaps, blocky pixel clouds and a few twinkling stars near the top. Below sit layered purple mountains, green hills, a row of pixel pine trees and a bright green field with a white fence.
Balloon: chunky pixel stripes, a gold band, a brown basket, one-pixel cables, and a 2–3 frame flickering flame.
Motion (drive everything from timeline time): the burner flares at 0s and the envelope swells to full size with an elastic ease by 0.75s. The tethers drop at 0.5s, and at 0.6s the balloon lifts off, accelerating up about 1,300 px with a gentle ±2.4° sway. From 0.7s the camera tilts up 340 px and pushes in slightly so the craft rises past it. The shadow shrinks, clouds drift in opposite directions and a distant balloon rises slowly. Snap all positions to whole native pixels so the movement steps like a real game sprite.
Finish: no blur and no anti-aliasing anywhere.📋Copy Prompt

### 6. Ink-Wash

Build a 3-second, 1080×1920, 30 fps vertical animation: a hot air balloon fires its burner, swells, drops its tether ropes and lifts off from a field, rising past the camera. Style it as a Japanese sumi-e ink wash painting.
Content (swap in your own): balloon stripes in [coral #C4613F and cream], accent band in [gold #E8B04A], one distant balloon in [teal #2f6f73].
Scene: Warm rice paper (#efe6d2) with a fibre texture from feTurbulence. Paint layered karst peaks in diluted ink: the far peaks pale grey and soft-edged, the mid peaks darker, with drifting bands of mist between them that slowly move sideways. A vermilion sun (#c8402a) sits high in the sky. On the near bank there is a gnarled brush-stroke pine with clustered needle strokes, a few flying birds as single brush flicks, and a red square seal stamp with the characters 気球 in a corner.
Balloon: outline it in confident dark ink strokes (#1d1a17) with varying weight, then fill the gores with a translucent red wash (#d9542e, #b8321f) using multiply blending so the paper shows through. Basket and cables in dry-brush strokes.
Ink look: run every shape through feTurbulence + feDisplacementMap for rough brush edges, and soften the washes with a light blur so the pigment bleeds.
Flame: an orange wash flick (#e8873a, #f0a245).
Motion (drive everything from timeline time): the burner flares at 0s and the envelope swells to full size with an elastic ease by 0.75s. The tethers drop at 0.5s, and at 0.6s the balloon lifts off, accelerating up about 1,300 px with a gentle ±2.4° sway. From 0.7s the camera tilts up 340 px and pushes in slightly so the craft rises past it. The shadow shrinks, clouds drift in opposite directions and a distant balloon rises slowly.
Finish: lots of empty paper; keep the palette to ink, grey and one red.📋Copy Prompt

### 7. Neon-Synth

Build a 3-second, 1080×1920, 30 fps vertical animation: a hot air balloon fires its burner, swells, drops its tether ropes and lifts off from a field, rising past the camera. Style it as glowing neon tubes over a synthwave night.
Content (swap in your own): balloon stripes in [coral #C4613F and cream], accent band in [gold #E8B04A], one distant balloon in [teal #2f6f73]. For neon, use [hot pink #ff3cac], [cyan #2de2e6] and [amber #ffb347].
Scene: Deep navy-black sky (#07051a). A neon crescent moon in cyan, a jagged mountain ridge drawn as a single pink tube, and a perspective ground grid in magenta that scrolls toward the camera. A few neon clouds and the distant balloon are simple glowing outlines.
Balloon: outlines only, drawn as tubes: the envelope silhouette and its gore lines in pink and cyan, a yellow band (#f9f871), the basket and cables in amber. Each tube is a bright near-white core (2–3 px) with two stacked Gaussian-blur glows in the tube colour behind it.
Reflection: below the horizon, draw a mirrored, faded copy of the craft that follows the same motion.
Flame: an orange-to-white neon teardrop (#ff8a1e to #fffde0) that brightens the inner glow.
Intro: the tubes flicker on unevenly during the first 0.25s, like real neon starting up.
Motion (drive everything from timeline time): the burner flares at 0s and the envelope swells to full size with an elastic ease by 0.75s. The tethers drop at 0.5s, and at 0.6s the balloon lifts off, accelerating up about 1,300 px with a gentle ±2.4° sway. From 0.7s the camera tilts up 340 px and pushes in slightly so the craft rises past it. The shadow shrinks, clouds drift in opposite directions and a distant balloon rises slowly.
Finish: slight bloom over everything and a faint scanline texture.📋Copy Prompt

### 8. Claymation

Build a 3-second, 1080×1920, 30 fps vertical animation: a hot air balloon fires its burner, swells, drops its tether ropes and lifts off from a field, rising past the camera. Style it as a stop-motion plasticine scene.
Content (swap in your own): balloon stripes in [coral #C4613F and cream], accent band in [gold #E8B04A], one distant balloon in [teal #2f6f73].
Scene: A soft pale-blue sky (#bfe3ef), rounded clay hills in greens (#4fa86a), lollipop trees, little clay flowers, puffy clouds and a smiling clay sun (#ffd166). Everything has the slightly lumpy look of modelling clay.
Clay look: give every shape a bump texture with feTurbulence, then light it with feDiffuseLighting and feSpecularLighting from the top-left so each piece has soft rounded shading and a waxy highlight. Add soft drop shadows so pieces sit on top of each other. Visible thumbprint dents add to the effect.
Balloon: each gore is a separate puffy clay strip in the stripe colours with a rounded seam between them, a gold clay band, a chunky basket (#9a6a45) and thick clay cables. A tiny clay pilot peeks out of the basket.
Flame: a squishy orange-yellow clay teardrop (#ffb02e) that squashes and stretches as it flickers.
Motion (drive everything from timeline time): the burner flares at 0s and the envelope swells to full size with an elastic ease by 0.75s. The tethers drop at 0.5s, and at 0.6s the balloon lifts off, accelerating up about 1,300 px with a gentle ±2.4° sway. From 0.7s the camera tilts up 340 px and pushes in slightly so the craft rises past it. The shadow shrinks, clouds drift in opposite directions and a distant balloon rises slowly. For a stop-motion feel, you can hold every pose for 2 frames (animate on twos).
Finish: warm, cosy colour grade and a gentle vignette.📋Copy Prompt

### 9. Blueprint

Build a 3-second, 1080×1920, 30 fps vertical animation: a hot air balloon fires its burner, swells, drops its tether ropes and lifts off from a field, rising past the camera. Style it as a technical blueprint that draws itself.
Content (swap in your own): balloon stripes in [coral #C4613F and cream], accent band in [gold #E8B04A], one distant balloon in [teal #2f6f73]. The ink colour is [white #e8f2ff] on [blueprint blue #1f5ea3].
Scene: A blueprint-blue sheet (#174a86 to #1f5ea3) with a fine grid pattern and a faint paper texture. Everything is drawn as thin white line work: the balloon envelope outline and gore lines, cables, basket, a ground line with hatching, a compass-construction sun (circle with crosshairs), and simple outline clouds and the distant balloon.
Annotations: dimension lines with arrowheads showing the envelope width (for example "Ø 15.2 m"), leader callouts labelled ENVELOPE, BURNER and BASKET, and a title block in the bottom corner reading "HOT AIR BALLOON — LIFT-OFF" with sheet details. Use a monospace font.
Draw-on: in the first 0.6s, reveal all strokes with stroke-dasharray / stroke-dashoffset in a quick cascade.
Live readouts: an altitude dimension on the side whose number ("ALT 0.0 m") counts up as the balloon rises, and a T+ clock counting the seconds.
Flame: a soft pale-yellow glow (#ffe7a8) inside the burner, the only warm colour in the frame.
Motion (drive everything from timeline time): the burner flares at 0s and the envelope swells to full size with an elastic ease by 0.75s. The tethers drop at 0.5s, and at 0.6s the balloon lifts off, accelerating up about 1,300 px with a gentle ±2.4° sway. From 0.7s the camera tilts up 340 px and pushes in slightly so the craft rises past it. The shadow shrinks, clouds drift in opposite directions and a distant balloon rises slowly.
Finish: very slight bloom on the lines.📋Copy Prompt

### 10. Watercolor

Build a 3-second, 1080×1920, 30 fps vertical animation: a hot air balloon fires its burner, swells, drops its tether ropes and lifts off from a field, rising past the camera. Style it as a loose watercolour painting.
Content (swap in your own): balloon stripes in [coral #C4613F and cream], accent band in [gold #E8B04A], one distant balloon in [teal #2f6f73].
Scene: Cold-press watercolour paper (#fbf3e6) with a visible grain, made with feTurbulence + feDiffuseLighting. The sky is wet-in-wet washes of soft blue (#8ab4d8) blending into warm yellow near a pale sun (#f2b84b). Rolling hills in layered green washes (#86b06a), a few soft trees, cloud blooms and the distant balloon as a small, lighter wash.
Watercolour look: every fill uses multiply blending, slightly transparent, with darker pigment pooling at the edges (an inner edge darkening) and granulation noise inside the shapes. Distort edges with feDisplacementMap so they bleed unevenly. Add a faint pencil underdrawing (#4d4740 at low opacity) that sits slightly off the paint, and a few random paint splatters.
Balloon: each gore is its own wash in coral, pink (#d9607a) and yellow, with a darker wash on the right side for shade, a gold band, a light brown basket (#c89458) and fine pencil-line cables.
Flame: a soft orange bloom.
Motion (drive everything from timeline time): the burner flares at 0s and the envelope swells to full size with an elastic ease by 0.75s. The tethers drop at 0.5s, and at 0.6s the balloon lifts off, accelerating up about 1,300 px with a gentle ±2.4° sway. From 0.7s the camera tilts up 340 px and pushes in slightly so the craft rises past it. The shadow shrinks, clouds drift in opposite directions and a distant balloon rises slowly.
Finish: keep the whites as untouched paper; no hard outlines except the pencil lines.📋Copy Prompt
© 2026 Applied AI. Built with practical AI workflows.
Privacy·Mastermind