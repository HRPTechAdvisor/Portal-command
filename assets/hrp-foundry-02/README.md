# HRP Asset Foundry — Collection 02

Original, stylized science-fiction game assets created for HRP Game Studios. These are **actual 3D meshes**, not concept-image placeholders. No paid services, external texture downloads, or third-party game models are required.

## Files
- `models/*.glb`: self-contained glTF 2.0 binaries, meter scale, Y-up. Each has named mesh components and metallic/roughness materials including emissive accents.
- `manifest.json`: model paths, categories, triangle counts, original file sizes and dimensions (Blender X/Y/Z width/depth/height).
- `generate.py`: editable Blender 4.3 procedural source for the complete collection.
- `validate.py`: zero-dependency GLB structural/index validation.
- `import_test.py`: Blender import smoke test for all files in the local manifest.

## Load into a web game
Use the game's existing glTF 2.0 loader. For a Three.js project with GLTFLoader installed:

```js
const loader = new GLTFLoader();
const model = await loader.loadAsync('./assets/hrp-foundry-02/models/atlas_rover.glb');
scene.add(model.scene);
```

Change the filename to an asset present in this repo. Models are separate instances; clone materials only when modifying an individual object's color. Import into Blender via File > Import > glTF 2.0. For Unreal use the appropriate glTF/Interchange import pipeline in the installed engine version.

## Regenerate / verify
```sh
blender -b -P generate.py -- --output .
python3 validate.py .
blender -b -P import_test.py -- .
```

Use `--showroom` on the generator to render the asset gallery.

## Integration notes
These are static, named-component meshes (not rigged characters or drivable vehicles). Attach gameplay controller, animation rig, collision primitives, vehicle physics, and LODs in the target engine. Batch or instance repeated static props to reduce draw calls. The asset addition does not change the game's current runtime, gameplay, or deployment.

Created for HRP Game Studios / HRPTechAdvisor. Original procedural geometry and materials; no third-party assets are included. No external runtime dependencies are bundled.
