# Blender asset handoff

Use `sources/` for editable .blend files, `textures/` for source maps, `scripts/` for Blender tools and `exports/` for staged binary glTF. None of these folders is served by Vite. Copy approved, self-contained GLBs to `public/models/`. Restart Vite after additions or removals and rebuild for production. Vite lists the actual files at startup and build time. The loader requests only recognized names in that list.

## Assembly contract

Use one Blender scene in metric units at unit scale 1. One Blender unit equals one metre and one Three.js unit. Use Z up in Blender and face the initial camera along Blender −Y. Export glTF with +Y up, producing Three.js coordinates (X, Z, −Y) and a front facing +Z. Keep the shared origin at (0, 0, 0) in every export. Keep root rotation zero and scale one. Preserve each child’s assembly transform and local pivots. Do not move selected meshes to the origin before export.

| File | Parent | Contents |
| --- | --- | --- |
| mountain.glb | mount | Terrain and summit plateau |
| temple.glb | mount | Temple buildings excluding tower |
| gopuram.glb | mount | Complete tower with all sides |
| staircase.glb | mount | Steps, supporting structure and rails |
| vegetation.glb | mount | Planted vegetation |
| rocks.glb | mount | Rock clusters |
| olachuvadi.glb | front | Manuscript bundle including binding |
| temple-doors.glb | front | Door frame and hinged leaves |

Both scenes load the six site files. The homepage also loads the two foreground files. Each file replaces its corresponding fallback. Keep a site's exports together when departing from the legacy layout. Never fit, normalize or recenter individual assets. The cloned roots retain authored transforms. The homepage frames the whole site and foreground separately. The explorer orbits the site at native scale.

### Staging and animation

The current illustrative Three.js layout uses a camera on +Z, a summit near (4.22, 2.26, 0.23), and an orbit target at (2.4, 0.1, 1). These are demo coordinates, not surveyed dimensions. For a different real-world footprint, adjust camera framing and the common site transform once. The explorer currently uses a fixed target and frustum.

Optional nodes use exact, unique names. Put `ExploreAnchor` on the hill for the hotspot. Place `DoorLeft` and `DoorRight` at the closed leaf hinges with local Y vertical after export. The intro animates opposite Y rotations. Name the foreground bundle `Olachuvadi` to enable its vertical reveal. Preserve the full authored pose at the end. The procedural stair illumination applies only to fallback steps. A final GLB lighting animation will require its own authored material or clip binding.

Before accepting a set, check the tower foundation, every landing, plant roots and rock contacts from all sides in Blender and in the explorer. Inspect the mobile framing separately. The manuscript is the first available GLB.

### Olachuvadi

Run Blender from the repository root with `-b --factory-startup --python-exit-code 1 --python blender/scripts/create_olachuvadi.py`. This regenerates the editable source, packed textures, staged export, public copy and five studio views. Save manual edits under a separate name before regenerating.

The manuscript is authored in metres near its own origin. The homepage uses a uniform display transform independent of the older site assets. The bottom 37 leaves share one mesh with separate connected components. TopLeaf01 through TopLeaf03 each contain a FreeEndLift morph target. The page derives their weights from the GSAP clock. DecorativeSurface is the top material with a dedicated base map and longitudinal UVs. The temporary engraving contains only geometry-inspired borders.

The two Simple View JPEGs are static background captures of the assembled scene and must be refreshed separately if the artwork changes.
