"""HRP Asset Foundry 02: original procedural meshes. Run with Blender 4.3+:
blender -b -t 4 -P generate.py -- --output /path/to/pack
"""
import bpy, math, os, json, sys, argparse
from mathutils import Vector
from pathlib import Path
parser=argparse.ArgumentParser()
parser.add_argument('--output',default=str(Path(__file__).resolve().parent))
parser.add_argument('--showroom',action='store_true')
args=parser.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
out=Path(args.output); (out/'models').mkdir(parents=True,exist_ok=True)
bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete(use_global=False)
for m in list(bpy.data.materials): bpy.data.materials.remove(m)
M={}
def material(name,hex,metal=.0,rough=.45,em=0):
    c=tuple(int(hex[i:i+2],16)/255 for i in (0,2,4))
    c=tuple(v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4 for v in c)
    m=bpy.data.materials.new(name); m.diffuse_color=(*c,1); m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF'); p.inputs['Base Color'].default_value=(*c,1); p.inputs['Metallic'].default_value=metal;p.inputs['Roughness'].default_value=rough
    if em:p.inputs['Emission Color'].default_value=(*c,1);p.inputs['Emission Strength'].default_value=em
    M[name]=m;return m
for a in [
 ('graphite','252d39',.6,.36,0),('ceramic','d3dce1',.25,.34,0),('titanium','748b9d',.8,.32,0),
 ('amber','f1a63b',.42,.38,0),('teal','127a89',.52,.35,0),('cyan','36e7ff',.2,.26,2.3),
 ('red','f74d50',.1,.32,1.2),('rubber','14191f',.0,.78,0),('glass','173c65',.55,.18,0),
 ('white','f1f5ef',.1,.4,0),('skin','895637',.0,.52,0),('leather','49362d',.0,.65,0),
 ('violet','9e76ff',.2,.32,1.5),('stone','4e525d',.1,.85,0),('moss','31574d',.0,.8,0),
 ('steel','adaeaf',.7,.35,0),('yellow','e7c653',.25,.3,0)]:material(*a)

def finish(o,name,mat,bevel=0):
    o.name=name;o.data.materials.append(M[mat])
    if bevel:
        b=o.modifiers.new('Machined edges','BEVEL');b.width=bevel;b.segments=2
        n=o.modifiers.new('Weighted normals','WEIGHTED_NORMAL')
    return o
def box(name,loc,size,mat='graphite',bev=.025,rot=(0,0,0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot)
    o=bpy.context.object;o.dimensions=size;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    return finish(o,name,mat,bev)
def sphere(name,loc,size,mat='graphite',seg=12,rings=8):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg,ring_count=rings,radius=1,location=loc)
    o=bpy.context.object;o.scale=size;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    for p in o.data.polygons:p.use_smooth=True
    return finish(o,name,mat)
def cyl(name,loc,r,depth,mat='graphite',axis='Z',n=12,r2=None):
    rot={'Z':(0,0,0),'X':(0,math.pi/2,0),'Y':(math.pi/2,0,0)}[axis]
    if r2 is None:bpy.ops.mesh.primitive_cylinder_add(vertices=n,radius=r,depth=depth,location=loc,rotation=rot)
    else:bpy.ops.mesh.primitive_cone_add(vertices=n,radius1=r,radius2=r2,depth=depth,location=loc,rotation=rot)
    return finish(bpy.context.object,name,mat,min(.02,r*.13))
def beam(name,a,b,r,mat='titanium',n=8):
    a,b=Vector(a),Vector(b); v=b-a
    bpy.ops.mesh.primitive_cylinder_add(vertices=n,radius=r,depth=v.length,location=(a+b)*.5)
    o=bpy.context.object;o.rotation_euler=v.to_track_quat('Z','Y').to_euler();return finish(o,name,mat,r*.1)
def prism(name,levels,mat='ceramic',bev=.025):
    # Each level: z and clockwise-in-XY outline; faces reversed as required below.
    verts=[(x,y,z) for z,pts in levels for x,y in pts]; n=len(levels[0][1]); faces=[tuple(reversed(range(n)))]
    for j in range(len(levels)-1):
        for i in range(n):faces.append((j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i))
    faces.append(tuple(range((len(levels)-1)*n,len(levels)*n)))
    me=bpy.data.meshes.new(name);me.from_pydata(verts,[],faces);me.update();o=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(o)
    return finish(o,name,mat,bev)
def octrect(w,l,cut):
    x=w/2;y=l/2;c=cut
    return [(-x+c,-y),(x-c,-y),(x,-y+c),(x,y-c),(x-c,y),(-x+c,y),(-x,y-c),(-x,-y+c)]
def chamfer(name,loc,w,l,h,mat,top=.85):
    obj=prism(name,[(0,octrect(w,l,min(w,l)*.14)),(h*.23,octrect(w,l,min(w,l)*.14)),(h,octrect(w*top,l*top,min(w,l)*.13))],mat,.016)
    obj.location=loc;return obj
def ring(name,loc,major,minor,mat,axis='Z',n=20):
    rot={'Z':(0,0,0),'X':(0,math.pi/2,0),'Y':(math.pi/2,0,0)}[axis]
    bpy.ops.mesh.primitive_torus_add(major_segments=n,minor_segments=6,location=loc,rotation=rot,major_radius=major,minor_radius=minor)
    return finish(bpy.context.object,name,mat)

def scout():
    # Separate named body components for later skeletal rigging; no borrowed design.
    box('Tactical utility belt',(0,0,.92),(.52,.30,.12),'leather')
    chamfer('Armored chest',(0,0,1.0),.64,.37,.47,'teal',.83)
    box('Chest plate',(0,-.19,1.28),(.43,.09,.25),'ceramic',.035)
    box('Pulse status strip',(0,-.245,1.31),(.24,.015,.035),'cyan',.006)
    box('Field backpack',(0,.25,1.24),(.43,.25,.39),'graphite',.045)
    for x in [-.21,.21]:
        sphere('Hip joint',(x,0,.85),(.13,.13,.13),'graphite')
        box('Upper leg',(x,0,.67),(.225,.25,.35),'graphite',.04)
        box('Thigh panel',(x,-.105,.66),(.19,.095,.26),'teal',.025)
        sphere('Knee',(x,-.04,.44),(.13,.11,.12),'titanium')
        box('Shin shell',(x,0,.27),(.19,.22,.28),'ceramic',.03)
        box('Combat boot',(x,-.09,.10),(.23,.40,.20),'rubber',.035)
        box('Boot toe',(x,-.25,.13),(.20,.13,.14),'titanium')
    for s in [-1,1]:
        x=s*.43
        sphere('Shoulder assembly',(x,0,1.39),(.18,.17,.14),'teal')
        beam('Upper arm',(x,0,1.36),(s*.52,0,1.13),.105,'graphite')
        sphere('Elbow',(s*.52,0,1.12),(.10,.10,.105),'titanium')
        beam('Forearm armor',(s*.52,0,1.10),(s*.58,-.02,.91),.105,'ceramic')
        box('Glove',(s*.59,-.02,.84),(.15,.14,.15),'rubber',.03)
    cyl('Neck seal',(0,0,1.52),.10,.12,'rubber')
    sphere('Head',(0,-.015,1.68),(.15,.13,.19),'skin',16,10)
    sphere('Kinetic helmet',(0,.035,1.72),(.177,.147,.19),'graphite',16,10)
    # Exposed face and dark skin under protective visor.
    sphere('Face',(0,-.079,1.66),(.133,.086,.133),'skin',14,9)
    box('Visor',(0,-.149,1.72),(.245,.07,.07),'glass',.021)
    box('HUD band',(0,-.191,1.73),(.21,.01,.015),'cyan',.003)
    for s in [-1,1]:
        cyl('Helmet comm',(s*.16,.005,1.70),.067,.07,'teal','X')
    box('Head crest',(0,.005,1.88),(.07,.18,.025),'amber',.008)

def hoverboard():
    chamfer('Composite board',(0,0,.14),.68,1.75,.14,'teal',.84)
    box('Foot grip',(0,0,.31),(.52,1.20,.05),'rubber',.035)
    for y in [-.52,.52]:
        box('Grip bar',(0,y,.345),(.43,.06,.012),'titanium',.003)
    for x in [-.27,.27]:
        box('Lift rail',(x,0,.20),(.13,1.32,.19),'graphite',.025)
        box('Ion light',(x,0,.075),(.08,1.20,.04),'cyan',.012)
    for y in [-.69,.69]:
        box('End bumper',(0,y,.2),(.55,.19,.13),'graphite',.03)
        box('Running light',(0,y*1.10,.25),(.37,.03,.035),'amber',.008)

def crystal():
    cyl('Shrine footing',(0,0,.14),.92,.28,'stone',n=8,r2=.8)
    cyl('Ritual ring',(0,0,.31),.67,.07,'titanium',n=12)
    ring('Power ring',(0,0,.36),.61,.035,'violet',n=16)
    for i in range(5):
        a=i*math.tau/5; r=.60
        chamfer('Anchor',(math.cos(a)*r,math.sin(a)*r,.29),.23,.24,.28,'stone')
        sphere('Anchor lamp',(math.cos(a)*r,math.sin(a)*r,.61),(.055,.055,.055),'cyan')
    for i,(x,y,h,r) in enumerate([(0,0,1.4,.30),(.31,.14,.78,.15),(-.22,.19,.91,.19),(.08,-.31,.65,.15)]):
        cyl('Crystal lower',(x,y,.42+h*.28),r,h*.56,'violet',n=6,r2=r*.82)
        cyl('Crystal crown',(x,y,.42+h*.78),r*.82,h*.44,'violet',n=6,r2=0)

def racecar():
    # -Y forward
    chamfer('Monocoque',(0,0,.24),1.88,4.1,.34,'graphite',.92)
    prism('Sculpted body',[(.47,octrect(1.95,4.25,.38)),(.70,[(-.68,-2.02),(.68,-2.02),(.96,-1.3),(.91,1.65),(.63,2.05),(-.63,2.05),(-.91,1.65),(-.96,-1.3)]),(.86,octrect(1.66,3.45,.34))],'amber',.06)
    # Canopy as slanted faceted glass.
    prism('Canopy',[(.83,[(-.66,-.9),(.66,-.9),(.65,1.03),(-.65,1.03)]),(1.34,[(-.47,-.30),(.47,-.30),(.45,.65),(-.45,.65)])],'glass',.045)
    box('Roof backbone',(0,.18,1.35),(.18,.97,.065),'amber',.017)
    box('Front splitter',(0,-1.98,.33),(1.96,.35,.11),'graphite',.02)
    box('Rear diffuser',(0,1.94,.36),(1.83,.30,.13),'graphite')
    for s in [-1,1]:
        x=s*.92
        for y in [-1.27,1.31]:
            cyl('Performance tire',(x,y,.42),.41,.31,'rubber','X',16)
            cyl('Alloy wheel',(x+s*.17,y,.42),.27,.06,'titanium','X',12)
            cyl('Hub',(x+s*.21,y,.42),.10,.035,'graphite','X')
            for j in range(5):
                a=j*math.tau/5
                beam('Forged spoke',(x+s*.22,y,.42),(x+s*.22,y+.21*math.cos(a),.42+.21*math.sin(a)),.026,'graphite',6)
        box('Side sill',(s*.86,0,.49),(.20,2.0,.16),'graphite')
        box('Headlamp',(s*.63,-1.99,.63),(.46,.10,.10),'white',.018,rot=(0,0,s*.13))
        box('Tail lamp',(s*.62,1.96,.68),(.48,.08,.09),'red',.016)
        box('Rear wing mount',(s*.52,1.54,.98),(.10,.17,.36),'titanium')
        box('Aero mirror',(s*.83,-.36,1.01),(.25,.19,.11),'graphite',.025)
    box('Rear wing',(0,1.55,1.20),(1.96,.44,.095),'graphite',.025)
    for s in [-1,1]:box('Wing end plate',(s*.98,1.55,1.20),(.08,.53,.21),'amber')

def pit():
    chamfer('Platform',(0,0,0),1.1,.80,.17,'graphite')
    chamfer('Terminal body',(0,0,.15),.64,.48,1.25,'ceramic',.82)
    box('Inset screen',(0,-.26,1.07),(.47,.055,.38),'glass',.02)
    for i in range(3):box('Telemetry strip',(0,-.292,1.17-i*.09),(.29-i*.05,.015,.025),'cyan',.004)
    box('Button bar',(0,-.27,.77),(.38,.06,.08),'graphite')
    for x in [-.12,0,.12]:sphere('Status button',(x,-.32,.77),(.023,.025,.023),'amber')
    box('Header',(0,0,1.48),(.68,.49,.12),'teal',.02)
    box('Base beacon',(0,-.26,.31),(.49,.035,.045),'cyan',.007)

def barrier():
    chamfer('Impact foot',(0,0,0),2.05,.72,.24,'rubber')
    prism('Impact shell',[(.20,octrect(1.95,.62,.12)),(.78,octrect(1.95,.36,.13)),(.86,octrect(1.86,.32,.10))],'ceramic',.025)
    for s in [-1,1]:
        for x in [-.68,0,.68]:
            box('Visibility marker',(x,s*.27,.44),(.33,.034,.13),'amber',.008,rot=(s*.23,0,.0))
    for x in [-.74,.74]:box('Top safety lamp',(x,0,.91),(.2,.15,.10),'cyan',.015)

def rover():
    chamfer('Chassis',(0,0,.42),2.05,3.2,.56,'graphite')
    chamfer('Armor body',(0,0,.91),1.9,2.9,.67,'teal',.75)
    chamfer('Crew canopy',(0,-.40,1.55),1.17,1.3,.47,'glass',.76)
    box('Sensor head',(0,.67,1.67),(.80,.71,.29),'ceramic',.06)
    cyl('Scanner',(0,.68,1.88),.22,.12,'graphite')
    ring('Scanner light',(0,.68,1.95),.16,.024,'cyan')
    beam('Antenna',(.62,.90,1.12),(.82,.9,2.05),.023,'steel')
    for s in [-1,1]:
        box('Side armor',(s*.85,0,1.02),(.18,2.40,.28),'ceramic')
        for y in [-1.1,0,1.1]:
            cyl('All terrain wheel',(s*1.03,y,.48),.47,.35,'rubber','X',14)
            cyl('Wheel hub',(s*1.24,y,.48),.25,.09,'titanium','X')
            cyl('Wheel cap',(s*1.30,y,.48),.10,.037,'amber','X')
        box('Headlamp',(s*.61,-1.39,1.08),(.30,.08,.10),'cyan',.016)
        box('Tail marker',(s*.61,1.41,1.08),(.28,.08,.10),'red',.016)
    box('Front brush bar',(0,-1.55,.76),(1.65,.16,.19),'graphite')
def reactor():
    cyl('Foundation',(0,0,.16),1.18,.32,'graphite',n=8,r2=1.10)
    cyl('Housing',(0,0,.65),.78,.82,'ceramic',n=10,r2=.72)
    cyl('Core column',(0,0,1.38),.44,1.25,'cyan',n=12)
    for z in [1.05,1.63,1.99]:ring('Containment collar',(0,0,z),.51,.085,'titanium',n=16)
    cyl('Top cap',(0,0,2.08),.64,.18,'graphite',n=10,r2=.53)
    for i in range(4):
        a=math.pi/2*i; x=math.cos(a)*.73;y=math.sin(a)*.73
        box('Support pillar',(x,y,1.16),(.22,.22,1.4),'teal',.025)
        beam('Conduit',(x,y,.57),(x*1.24,y*1.24,.31),.095,'amber')
    for i in range(6):
        a=math.tau*i/6
        box('Warning plate',(.91*math.cos(a),.91*math.sin(a),.31),(.20,.12,.08),'amber',.01,rot=(0,0,a))
def outpost():
    chamfer('Base',(0,0,0),3.20,2.6,.20,'graphite')
    chamfer('Operations module',(0,0,.20),2.75,2.2,1.47,'teal',.91)
    chamfer('Roof',(0,0,1.66),2.94,2.37,.25,'ceramic',.88)
    box('Airlock entrance',(0,-1.10,.87),(.84,.14,1.28),'graphite',.04)
    box('Door panel',(0,-1.19,.87),(.67,.065,1.12),'titanium',.03)
    box('Door strip',(0,-1.23,.89),(.025,.018,.95),'cyan',.004)
    for x in [-.89,.89]:
        box('Front view slit',(x,-1.09,1.22),(.55,.08,.26),'glass',.025)
        box('Facade trim',(x,-1.11,.92),(.54,.04,.05),'amber')
    for s in [-1,1]:
        for y in [-.58,.55]:
            box('Side wall panel',(s*1.32,y,.96),(.10,.66,.85),'ceramic',.025)
            box('Side inset',(s*1.39,y,1.15),(.025,.44,.16),'glass',.016)
    cyl('Roof radar mount',(.65,.22,2.06),.22,.44,'graphite')
    box('Radar array',(.65,.22,2.32),(.90,.16,.25),'titanium',.04,rot=(0,.15,.36))
    beam('Signal mast',(-.82,.35,1.91),(-.82,.35,2.83),.035,'steel')
    sphere('Signal beacon',(-.82,.35,2.84),(.075,.075,.075),'red')

def submersible():
    sphere('Pressure hull',(0,0,.80),(.80,1.55,.66),'amber',20,12)
    sphere('Panoramic bow',(0,-.94,.83),(.66,.78,.53),'glass',18,10)
    ring('View seal',(0,-.87,.83),.62,.065,'titanium','Y',20)
    for s in [-1,1]:
        cyl('Thruster nacelle',(s*.91,.32,.77),.28,1.18,'teal','Y',14)
        ring('Thruster guard',(s*.91,.93,.77),.225,.055,'graphite','Y')
        cyl('Drive core',(s*.91,.95,.77),.145,.08,'cyan','Y')
        beam('Skid support',(s*.53,.52,.42),(s*.74,.52,.16),.075,'titanium')
        beam('Skid support',(s*.53,-.61,.42),(s*.74,-.61,.16),.075,'titanium')
        box('Landing skid',(s*.74,0,.12),(.13,1.78,.17),'graphite',.035)
        sphere('Floodlight',(s*.60,-1.00,.61),(.12,.12,.12),'white')
    chamfer('Dorsal array',(0,.22,1.35),.44,.74,.29,'graphite')
    box('Nav light',(0,.22,1.68),(.24,.29,.08),'cyan')
def crate():
    chamfer('Salvage case',(0,0,.0),1.04,.78,.50,'graphite',.95)
    chamfer('Case lid',(0,0,.50),1.08,.82,.13,'teal',.92)
    for x in [-.36,.36]:
        for s in [-1,1]:box('Corner bumper',(x,s*.36,.31),(.18,.11,.55),'rubber',.015)
    for x in [-.31,.31]:box('Travel latch',(x,-.42,.48),(.13,.09,.19),'titanium',.014)
    box('Asset indicator',(0,-.424,.39),(.30,.024,.045),'cyan',.007)
    box('Carry grip',(0,0,.65),(.38,.12,.09),'titanium',.02)

ASSETS=[
 ('vanguard_scout','Vanguard scout','character',scout),
 ('ion_hoverboard','Ion hoverboard','vehicle',hoverboard),
 ('rift_crystal_shrine','Rift crystal shrine','environment',crystal),
 ('specter_gt','Specter GT','vehicle',racecar),
 ('pit_telemetry','Pit telemetry terminal','prop',pit),
 ('impact_barrier','Impact barrier','track',barrier),
 ('atlas_rover','Atlas exploration rover','vehicle',rover),
 ('helios_reactor','Helios reactor','structure',reactor),
 ('frontier_outpost','Frontier outpost','structure',outpost),
 ('abyss_submersible','Abyss submersible','vehicle',submersible),
 ('salvage_case','Salvage case','prop',crate)]
catalog=[]
for slug,title,category,build in ASSETS:
    before=set(bpy.data.objects);build()
    obs=list(set(bpy.data.objects)-before)
    bpy.context.view_layer.update()
    # Center models in XY and move bottom to z=0, retaining all named components.
    corners=[o.matrix_world @ Vector(c) for o in obs for c in o.bound_box]
    lower=Vector(tuple(min(v[i] for v in corners) for i in range(3)))
    upper=Vector(tuple(max(v[i] for v in corners) for i in range(3)))
    center=Vector(((lower.x+upper.x)/2,(lower.y+upper.y)/2,lower.z))
    for o in obs:o.location-=center
    bpy.context.view_layer.update()
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs:o.select_set(True)
    deps=bpy.context.evaluated_depsgraph_get(); triangles=0
    for o in obs:
        ev=o.evaluated_get(deps); mesh=ev.to_mesh();mesh.calc_loop_triangles();triangles+=len(mesh.loop_triangles);ev.to_mesh_clear()
    p=out/'models'/f'{slug}.glb'
    bpy.ops.export_scene.gltf(filepath=str(p),export_format='GLB',use_selection=True,export_yup=True,export_apply=True,export_cameras=False,export_lights=False)
    catalog.append(dict(id=slug,name=title,category=category,file=f'models/{slug}.glb',triangles=triangles,components=len(obs),meters=[round(float(v),3) for v in upper-lower],bytes=p.stat().st_size))
    if args.showroom:
        # Arrange the exact exported meshes in a sample gallery; scale uniformly to fit the tiles.
        idx=len(catalog)-1; px=(idx%4)*5.2; py=-(idx//4)*5.2
        scale=2.9/max(float((upper-lower).x),float((upper-lower).y),float((upper-lower).z))
        for o in obs:o.location=o.location*scale+Vector((px,py,.24));o.scale*=scale
        base=chamfer('Display plinth',(px,py,0),4.25,4.25,.24,'graphite',.98)
        # Text label at the rear of each plinth, facing camera.
        bpy.ops.object.text_add(location=(px,py-1.78,.27));t=bpy.context.object;t.data.body=title.upper();t.data.size=.22;t.data.align_x='CENTER';t.data.materials.append(M['white'])
    else:
        bpy.ops.object.delete()
(out/'manifest.json').write_text(json.dumps({'collection':'HRP Asset Foundry 02','version':'2.0.0','units':'meters','coordinate_system':'glTF Y-up','assets':catalog},indent=2)+'\n')
if args.showroom:
    scene=bpy.context.scene
    # Workbench produces a truthful geometry preview without GPU/third-party dependencies.
    scene.render.engine='BLENDER_WORKBENCH';scene.display.shading.light='STUDIO';scene.display.shading.studiolight_rotate_z=.3
    scene.display.shading.color_type='MATERIAL';scene.display.shading.show_shadows=True;scene.display.shading.show_cavity=True;scene.display.shading.cavity_type='BOTH';scene.display.shading.show_specular_highlight=True
    scene.display.shading.background_type='WORLD';scene.world.color=(.035,.045,.065)
    bpy.ops.object.camera_add(location=(12,-25,35));camera=bpy.context.object;camera.rotation_euler=(Vector((7.8,-5.0,0))-camera.location).to_track_quat('-Z','Y').to_euler();camera.data.type='ORTHO';camera.data.ortho_scale=25;scene.camera=camera
    scene.render.resolution_x=1800;scene.render.resolution_y=1400;scene.render.resolution_percentage=100
    scene.render.image_settings.file_format='PNG';scene.render.filepath=str(out/'HRP_Foundry_02_Showroom.png')
    bpy.ops.wm.save_as_mainfile(filepath=str(out/'HRP_Foundry_02_Showroom.blend'))
    bpy.ops.render.render(write_still=True)
