import bpy, sys, pathlib, json
from mathutils import Vector
root=pathlib.Path(sys.argv[-1])
catalog=json.loads((root/'manifest.json').read_text())
for asset in catalog['assets']:
    for obj in list(bpy.data.objects): bpy.data.objects.remove(obj,do_unlink=True)
    bpy.ops.import_scene.gltf(filepath=str(root/asset['file']))
    armatures=[o for o in bpy.context.scene.objects if o.type=='ARMATURE']
    gizmos={bone.custom_shape for arm in armatures for bone in arm.pose.bones if bone.custom_shape}
    meshes=[o for o in bpy.context.scene.objects if o.type=='MESH' and o not in gizmos]
    assert bool(armatures)==asset['skeletal']
    bpy.context.scene.frame_set(1)
    assert meshes
    bpy.context.view_layer.update()
    corners=[o.matrix_world@Vector(c) for o in meshes for c in o.bound_box]
    bottom=min(c.z for c in corners)
    assert abs(bottom)<.05,(asset['id'],bottom)
    assert any(o.data.materials for o in meshes)
    if asset['animation_clips']:
        animated=[o for o in bpy.context.scene.objects if o.animation_data and (o.animation_data.action or len(o.animation_data.nla_tracks))]
        assert animated, 'Expected animated nodes'
    print('IMPORT PASS',asset['id'],len(meshes),'meshes',round(bottom,4),'bottom')
print('IMPORT VERIFIED',len(catalog['assets']))
