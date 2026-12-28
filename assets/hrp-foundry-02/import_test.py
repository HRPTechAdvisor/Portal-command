import bpy, sys, pathlib, json
from mathutils import Vector
root=pathlib.Path(sys.argv[-1])
catalog=json.loads((root/'manifest.json').read_text())
for asset in catalog['assets']:
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.delete(use_global=False)
    bpy.ops.import_scene.gltf(filepath=str(root/asset['file']))
    meshes=[o for o in bpy.context.scene.objects if o.type=='MESH']
    assert meshes
    bpy.context.view_layer.update()
    corners=[o.matrix_world@Vector(c) for o in meshes for c in o.bound_box]
    bottom=min(c.z for c in corners)
    assert abs(bottom)<.05,(asset['id'],bottom)
    assert any(o.data.materials for o in meshes)
    print('IMPORT PASS',asset['id'],len(meshes),'meshes',round(bottom,4),'bottom')
print('IMPORT VERIFIED',len(catalog['assets']))
