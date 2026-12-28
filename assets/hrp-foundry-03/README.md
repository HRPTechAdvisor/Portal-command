# HRP Asset Foundry — Collection 03

Original 3D geometry, materials, and mechanical animations for HRP Game Studios. Self-contained GLB 2.0 models, meter scale, Y-up, named components, metallic/roughness PBR materials, emissive accents, and no external runtime dependencies.

## Assets
The manifest lists the models actually included in this repository, dimensions (Blender X/Y/Z width/depth/height), triangle counts, size and imported clip names. The Blender generator includes the full collection.

- Nova Ranger: articulated FK armature with a two-second in-place walk cycle; rigid-part weighting. This is an initial game rig, not a production facial or deforming-skinned character.
- Kepler Drone: four rotating rotor assemblies.
- Citadel Gate: opening and closing leaves.
- Sentinel Relay: rotating receiver.
- Other assets: static named meshes for attachment to gameplay controllers.

## Import
For an existing Three.js project using GLTFLoader:
```js
const gltf = await loader.loadAsync('./assets/hrp-foundry-03/models/nova_ranger.glb');
scene.add(gltf.scene);
const mixer = new THREE.AnimationMixer(gltf.scene);
if (gltf.animations.length) mixer.clipAction(gltf.animations[0]).play();
// In your render loop: mixer.update(deltaSeconds);
```
Use a filename available in your repository. The assets can also be imported using Blender's glTF 2.0 importer. Do not assume collision, physics, networking, character controls, or combat behavior have already been integrated.

## Regenerate and test
```sh
blender -b -P generate.py -- --output .
python3 validate.py .
blender -b -P import_test.py -- .
```

The gallery is a scaled, neutral-pose visualization of the exported mesh geometry. The GLBs retain their original scale, animation clips and skin.

Created for HRPTechAdvisor / HRP Game Studios. All geometry and material designs are original; no third-party models or paid assets are bundled.
