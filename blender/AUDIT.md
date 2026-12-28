# Phase 03 scene audit

## Why rotation reveals gaps

The original scene was composed for an orthographic view down −Z. For a yaw angle θ the projected horizontal position contains x cos θ − z sin θ. Two features aligned from the front but separated in depth by Δz diverge by −Δz sin θ. Sharing a parent keeps their relative positions constant but cannot join disconnected surfaces. A shared transform alone cannot fix the fallback geometry.

## Inventory

| File and function under src/three | Finding |
| --- | --- |
| objects/Mountain.ts · MountainModel | Four copies of one 128 × 80 displaced plane use hill.webp. Each is a thin surface with baked lighting, vegetation and an alpha silhouette. One copy is mirrored at X scale −1.23. No closed back or continuous summit exists. |
| objects/Mountain.ts · MountainModel | 21 fixed, single-sided tree.webp cards reuse one silhouette. Instanced cylinder trunks, icosahedron crowns and dodecahedron rocks use estimated depths. Dark radial planes provide fake contact shadows. Positions do not sample the displaced surface. Cards become edge-on and disappear from behind. |
| objects/Mountain.ts · TempleModel | Boxes form the platform, columns, seven tapered tiers, trim and ornaments. Ten alpha-tested tower.webp strips sit at local Z 0.61 down to 0.475, detached from the different depths of the box faces. The door glow is another plane at Z 0.64. The summit position is hard-coded. The explorer now omits the strips and glow and shows the plain fallback structure. |
| objects/Mountain.ts · WindingStaircase | 96 samples of a seven-knot Catmull–Rom path place axis-aligned boxes for stone, rails and lights, plus additive planes for bloom. The route uses z = 0.92 + (2.32 − y) × 0.52. The main hill uses a separate local slope, noise, and translation. At world y = 0 its nominal z is about 1.14 versus 2.13 for the path. No raycast, landing fit, tangent alignment or terrain foundation connects them. |
| objects/Foreground.ts · PalmLeafManuscript and palmTexture | 19 near-identical shallow extrusions reuse a cropped wood.webp texture. Nearly straight edges, uniform thickness and tight spacing read as a plank. Ten tube curves approximate rope. No individual flexible leaf surfaces or fibre detail. |
| objects/Foreground.ts · WoodenDoors | Box slabs, frames and inset panels, sphere studs and torus handles. Relief is mostly painted into door.webp. The right leaf is mirrored with negative X scale. The pivots are real but carvings lack geometric depth. |
| objects/Sky.ts · SkyEnvironment, SunsetGlow, AtmosphericMist, GoldenParticles | A sky.webp shader plane at Z −6, a radial glow plane at −5 and a mist shader plane at 3.7 are fixed to the composition. PointsMaterial renders screen-facing particle sprites. No tree or tower geometry follows the camera as a true billboard. SceneLighting supplies lights, not contact geometry. |
| objects/build.ts · solid, batch, glowTexture, halo | Mesh and instance helpers apply explicit transforms. Radial canvas textures and additive materials simulate halos. No collision, surface fitting or camera tracking occurs here. |
| scenes/CinematicScene.tsx · former CinematicCamera and build | Previously one camera blended between home and explorer, with ±0.38 rad yaw, a fixed 16 × 10 projection, mobile world scaling (1.14, 0.55, 1), independent sky/book scaling and depth-offset layers. Projection and nonuniform scaling distorted proportions. The independent depths caused parallax. |
| ../styles/home.css · .simple | static.jpg and mobile.jpg are flat renders used only for lightweight or unsupported-WebGL mode. They do not participate in the orbit camera. |

## After separation

CinematicScene now selects CinematicHomeScene or InteractiveExplorerScene. The former keeps art-directed framing for the legacy fallback. The latter uses independent OrbitControls, unrestricted azimuth, polar limits 0.18 to 0.6π radians, zoom 0.5–5 and pan. Left drag rotates, right drag pans, wheel zooms, and two fingers pan and pinch. The toolbar supports reset, zoom and arrow-key rotation.

The shared assembly lives in scenes/environment.ts. assets/Models.tsx selects known files and assets/attachModels.ts clones them without rebasing. The explorer excludes the foreground and cinematic sky effects. The temporary relief terrain, tree cards and unsupported steps remain visible from unsuitable angles until replaced.
