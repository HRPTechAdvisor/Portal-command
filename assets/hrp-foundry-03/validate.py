"""Validate GLB framing, embedded buffers, accessors, mesh indices and catalog."""
import json, struct, pathlib, hashlib, math, sys
root=pathlib.Path(sys.argv[1]) if len(sys.argv)>1 else pathlib.Path(__file__).parent
m=json.loads((root/'manifest.json').read_text())
for a in m['assets']:
    p=root/a['file']; data=p.read_bytes()
    magic,version,length=struct.unpack_from('<4sII',data)
    assert (magic,version,length)==(b'glTF',2,len(data)),p
    size,kind=struct.unpack_from('<I4s',data,12);assert kind==b'JSON'
    g=json.loads(data[20:20+size]); start=20+size
    n,k=struct.unpack_from('<I4s',data,start);assert k==b'BIN\0'
    binary=data[start+8:start+8+n]; assert len(binary)==n
    assert len(g['buffers'])==1 and 'uri' not in g['buffers'][0]
    assert g['buffers'][0]['byteLength']<=n
    assert not g.get('images') and g.get('materials')
    for v in g['bufferViews']:
        assert v.get('byteOffset',0)+v['byteLength']<=n
    sizes={5120:1,5121:1,5122:2,5123:2,5125:4,5126:4};counts={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
    for ac in g['accessors']:
        view=g['bufferViews'][ac['bufferView']];width=sizes[ac['componentType']]*counts[ac['type']]
        assert ac.get('byteOffset',0)+(ac['count']-1)*view.get('byteStride',width)+width<=view['byteLength']
    tris=0
    for mesh in g['meshes']:
        for prim in mesh['primitives']:
            assert prim.get('mode',4)==4 and 'POSITION' in prim['attributes']
            pos=g['accessors'][prim['attributes']['POSITION']]
            ac=g['accessors'][prim['indices']]; assert ac['count']%3==0
            view=g['bufferViews'][ac['bufferView']]
            fmt={5121:'B',5123:'H',5125:'I'}[ac['componentType']]
            vals=struct.unpack_from('<'+fmt*ac['count'],binary,view.get('byteOffset',0)+ac.get('byteOffset',0))
            assert max(vals)<pos['count'];tris+=ac['count']//3
            assert all(math.isfinite(x) for x in pos['min']+pos['max'])
    assert tris==a['triangles'],(a['id'],tris,a['triangles'])
    assert a['bytes']==len(data)
    assert bool(g.get('skins'))==a['skeletal']
    assert [v.get('name','Animation') for v in g.get('animations',[])]==a['animation_clips']
    for animation in g.get('animations',[]):
        assert animation['channels'] and animation['samplers']
        varying=False
        for channel in animation['channels']:
            sampler=animation['samplers'][channel['sampler']]
            ac=g['accessors'][sampler['output']]
            view=g['bufferViews'][ac['bufferView']]
            width=counts[ac['type']]; assert ac['componentType']==5126
            vals=struct.unpack_from('<'+'f'*(ac['count']*width),binary,view.get('byteOffset',0)+ac.get('byteOffset',0))
            first=vals[:width]
            varying |= any(abs(vals[i]-first[i%width])>1e-5 for i in range(width,len(vals)))
        assert varying, 'Animation has no changing transforms'
    print(f"PASS {a['id']}: {tris:,} triangles / {len(data):,} bytes")
print(f"Validated {len(m['assets'])} GLB files")
