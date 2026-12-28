"""HRP Asset Foundry 03: original procedural meshes. Run with Blender 4.3+:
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

# Collection 03: terrain, engineering, characters and animated mechanical assets.
import random
random.seed(602)
for a in [
 ('maroon','992e45',.45,.4,0),('cobalt','235da9',.55,.33,0),
 ('sand','b7ab8e',.1,.63,0),('olive','596650',.3,.52,0),
 ('orange','f46c32',.45,.34,0),('mint','5ff0c0',.1,.35,1.4),
 ('denim','20334d',.0,.75,0),('hair','231913',.0,.86,0),
 ('skin_dark','6f422e',.0,.53,0),('skin_warm','915c41',.0,.55,0),
 ('coral','de5a65',.0,.63,0),('coral_light','f7a4b0',.0,.57,0),
 ('aqua','306c87',.25,.43,0),('midnight','202744',.35,.4,0),
 ('concrete','6a7179',.0,.83,0),('rust','8d4733',.45,.75,0),
 ('sodium','ffd88c',.0,.38,1.6),('solar','294988',.55,.28,0),
 ('bronze','b16a43',.65,.4,0),('seagreen','248772',.3,.5,0)]: material(*a)
ANIM=[]
def taper(name,a,b,r1,r2,mat='graphite',n=12):
    a,b=Vector(a),Vector(b);v=b-a
    bpy.ops.mesh.primitive_cone_add(vertices=n,radius1=r1,radius2=r2,depth=v.length,location=(a+b)*.5)
    o=bpy.context.object;o.rotation_euler=v.to_track_quat('Z','Y').to_euler()
    return finish(o,name,mat,min(r1,r2)*.12)
def panel(name,loc,size,mat='graphite',bev=.02,rot=(0,0,0)):
    return box(name,loc,size,mat,bev,rot)
def rotate_anim(obj,axis=2,turns=1):
    ANIM.append((obj,'rotation_euler',axis,[(1,0),(13,math.tau*turns/4),(25,math.tau*turns/2),(37,math.tau*turns*3/4),(49,math.tau*turns)]))
def slide_anim(obj,axis,delta):
    ANIM.append((obj,'location',axis,[(1,0),(18,delta),(31,delta),(49,0)]))
def bolt(loc,axis='Z',r=.035):cyl('Fastener',loc,r,.03,'steel',axis,6)
def wing(name,poly,z,h,mat):
    return prism(name,[(z,poly),(z+h,poly)],mat,.018)
def fairing(name,profiles,mat):
    # A stack of octagonal loft profiles in meters; silhouette cut corners.
    return prism(name,[(z,[(x+dx,y+dy) for x,y in octrect(w,l,min(w,l)*.15)]) for z,w,l,dx,dy in profiles],mat,.035)
def tube_curve(name,pts,r,mat):
    # Curve mesh composed of capped segments for portable GLB.
    for i,(a,b) in enumerate(zip(pts,pts[1:])):
        beam(name+str(i),a,b,r,mat)
    for p in pts[1:-1]:sphere(name+' joint',p,(r,r,r),mat,8,5)

def nova_ranger():
    # An original exposed-face character with layered textile/outfit shapes.
    sphere('Pelvis',(0,0,.91),(.225,.15,.14),'denim',16,12)
    sphere('Athletic torso',(0,.005,1.245),(.30,.17,.32),'midnight',20,14)
    fairing('Chest vest',[(1.03,.38,.31,0,-.015),(1.14,.49,.36,0,-.015),(1.42,.60,.36,0,0),(1.48,.40,.28,0,0)],'olive')
    for s in [-1,1]:
        box('Harness strap',(s*.13,-.177,1.34),(.07,.05,.29),'leather',.015,rot=(0,s*.13,s*.05))
        box('Utility pocket',(s*.16,-.205,1.17),(.15,.09,.15),'graphite',.018)
        box('Pocket flap',(s*.16,-.26,1.22),(.12,.023,.04),'sand',.006)
        box('Waist pouch',(s*.22,-.08,.95),(.15,.16,.17),'olive',.025)
        hip=(s*.13,0,.88);knee=(s*.16,-.02,.52);ankle=(s*.16,.025,.18)
        taper('Cargo thigh',hip,knee,.134,.10,'denim',14)
        taper('Shin trousers',knee,ankle,.104,.086,'denim',14)
        sphere('Knee pad',(s*.16,-.101,.515),(.102,.06,.12),'olive',12,8)
        box('Shin strap',(s*.16,-.007,.34),(.19,.22,.05),'graphite',.016)
        sphere('Boot toe',(s*.16,-.095,.115),(.122,.205,.091),'graphite',16,8)
        box('Boot sole',(s*.16,-.07,.04),(.24,.37,.075),'rubber',.028)
        for j in range(3):box('Boot lace',(s*.16,-.17+j*.04,.16),(.10,.026,.018),'sand',.006)
        shoulder=(s*.31,0,1.43);elbow=(s*.40,-.012,1.17);wrist=(s*.43,-.045,.94)
        sphere('Jacket shoulder',shoulder,(.145,.145,.132),'midnight',14,10)
        taper('Sleeve',shoulder,elbow,.112,.085,'midnight',14)
        sphere('Elbow fabric',elbow,(.086,.084,.085),'midnight',12,8)
        taper('Forearm sleeve',elbow,wrist,.085,.066,'olive',12)
        box('Gauntlet strap',(s*.426,-.045,1.00),(.15,.17,.06),'graphite',.012)
        sphere('Fingerless glove',(s*.435,-.05,.887),(.07,.061,.088),'leather',12,8)
        sphere('Thumb',(s*.38,-.076,.903),(.028,.033,.051),'skin_dark',10,6)
        for j in range(3):sphere('Finger grip',(s*.435+(j-1)*.03,-.075,.84),(.018,.026,.035),'skin_warm',8,6)
    box('Belt',(0,0,.98),(.46,.31,.08),'graphite',.025)
    box('Buckle',(0,-.18,.98),(.10,.045,.055),'bronze',.008)
    sphere('Neck',(0,0,1.50),(.09,.08,.12),'skin_dark',14,9)
    # Human facial silhouette, dark skin, cropped textured hair, amber communication earpiece.
    sphere('Face/head',(0,-.02,1.69),(.131,.117,.169),'skin_dark',24,16)
    sphere('Chin',(0,-.05,1.58),(.09,.077,.068),'skin_warm',16,9)
    sphere('Nose',(0,-.137,1.68),(.025,.035,.036),'skin_warm',12,9)
    for s in [-1,1]:
        sphere('Ear',(s*.127,-.012,1.675),(.025,.038,.047),'skin_warm',12,8)
        sphere('Eye white',(s*.049,-.126,1.718),(.03,.013,.016),'white',14,8)
        sphere('Iris',(s*.049,-.139,1.717),(.012,.006,.012),'leather',12,8)
        sphere('Pupil',(s*.049,-.145,1.717),(.006,.004,.007),'hair',8,6)
        box('Eyebrow',(s*.05,-.126,1.747),(.06,.015,.013),'hair',.006,rot=(0,s*.08,0))
    sphere('Lower lip',(0,-.121,1.62),(.037,.014,.012),'skin_warm',12,8)
    sphere('Hair crown',(0,.007,1.792),(.133,.118,.077),'hair',20,12)
    for j in range(18):
        a=j*math.tau/18; x=.10*math.cos(a); y=.087*math.sin(a)
        sphere('Hair texture',(x,y,1.797+.025*(j%3)),(.033,.033,.035),'hair',8,6)
    sphere('Ear communicator',(.143,.001,1.698),(.026,.039,.042),'bronze',10,8)
    box('Comm status',(.16,-.018,1.70),(.007,.025,.011),'mint',.002)
    box('Backpack',(0,.185,1.29),(.34,.20,.38),'sand',.055)
    box('Pack strip',(0,.298,1.32),(.25,.020,.042),'mint',.005)

def manta():
    # Swept ribbon wings formed from curved elliptical cross-sections; ray has a long tail.
    sphere('Ray core',(0,0,.34),(.43,.65,.21),'aqua',20,12)
    for s in [-1,1]:
        upper=[];lower=[]
        for x,y,z,depth in [(0,0,.35,.20),(.35,.08,.34,.15),(.72,.25,.25,.075),(1.10,.55,.42,.035),(1.35,.83,.62,.008)]:
            upper.extend([(s*x,y-.45*(1-x/1.6),z),(s*x,y+.56*(1-x/1.6),z)])
            lower.extend([(s*x,y-.45*(1-x/1.6),z-depth),(s*x,y+.56*(1-x/1.6),z-depth)])
        vs=upper+lower;fs=[]
        for i in range(4):
            a=2*i;fs.extend([(a,a+1,a+3,a+2),(a+10,a+12,a+13,a+11),(a,a+2,a+12,a+10),(a+1,a+11,a+13,a+3)])
        fs.extend([(0,10,11,1),(8,9,19,18)])
        if s==1:fs=[tuple(reversed(f)) for f in fs]
        me=bpy.data.meshes.new('Ray fin');me.from_pydata(vs,[],fs);me.update()
        obj=bpy.data.objects.new('Swept membrane',me);bpy.context.collection.objects.link(obj);finish(obj,'Swept membrane','aqua',.025)
        tube_curve('Luminous fin edge',[(s*x,y-.45*(1-x/1.6),z) for x,y,z,d in [(0,0,.35,.2),(.35,.08,.34,.15),(.72,.25,.25,.075),(1.10,.55,.42,.035),(1.35,.83,.62,.008)]],.019,'mint')
        sphere('Ray eye',(s*.245,-.43,.45),(.09,.07,.054),'glass',12,8)
        sphere('Ray eye glow',(s*.258,-.48,.47),(.032,.035,.025),'cyan',10,6)
    tube_curve('Ray tail',[(0,.45,.34),(0,.86,.34),(.03,1.25,.31),(.10,1.65,.24),(.18,1.95,.15)],.055,'aqua')
    for i in range(5):
        box('Gill marking',(0,-.22+i*.13,.14),(.46,.025,.013),'mint',.008)

def reef_gateway():
    cyl('Ancient base',(0,0,.15),1.55,.30,'stone',n=10,r2=1.4)
    for s in [-1,1]:
        x=s*.86
        chamfer('Ruined side pier',(x,0,.25),.53,.66,1.55,'stone',.76)
        chamfer('Pier crown',(x,0,1.73),.66,.74,.31,'seagreen')
        for z in [.55,.95,1.35,1.8]:box('Luminous inlay',(x,-.35,z),(.17,.028,.06),'mint',.009)
    # Arch stones follow a semicircle. Separate components allow fracture/scatter.
    for i in range(9):
        a=math.pi*i/8; x=.91*math.cos(a); z=1.95+.91*math.sin(a)
        box('Arch segment',(x,0,z),(.32,.62,.35),'stone',.045,rot=(0,-a,0))
        box('Rune',(x,-.33,z),(.15,.035,.05),'mint',.006,rot=(0,-a,0))
    for i in range(8):
        a=math.tau*i/8;x=1.18*math.cos(a);y=1.06*math.sin(a)
        if abs(x)<.4:continue
        stem=(x,y,.29);tip=(x+random.uniform(-.17,.17),y+.08,.9+random.random()*.43)
        taper('Coral stem',stem,tip,.10,.045,'coral',8)
        for s in [-1,1]:
            mid=(x,y,.57);end=(x+s*.23,y+.09,.88)
            taper('Coral branch',mid,end,.075,.025,'coral_light',8)
            sphere('Coral bud',end,(.045,.045,.055),'coral_light',8,5)

def kepler_drone():
    fairing('Survey body',[(.39,.62,.70,0,0),(.52,.95,.91,0,0),(.80,.70,.67,0,0),(.90,.44,.44,0,0)],'ceramic')
    sphere('Sensor gimbal',(0,-.29,.36),(.21,.22,.18),'graphite',16,10)
    cyl('Optics',(0,-.49,.36),.12,.08,'glass','Y',16)
    ring('Optic ring',(0,-.54,.36),.12,.023,'cyan','Y')
    for s in [-1,1]:
        for y in [-.52,.52]:
            x=s*.80
            beam('Carbon arm',(s*.31,y*.42,.66),(x,y,.66),.08,'graphite')
            cyl('Motor base',(x,y,.68),.135,.13,'amber')
            ring('Rotor guard',(x,y,.83),.31,.028,'titanium',n=20)
            cyl('Rotor axis',(x,y,.81),.055,.12,'graphite')
            # Cross rotor: two blades combined to one object so one local animated axis.
            a=box('Rotor blade A',(x,y,.86),(.60,.075,.028),'graphite',.015)
            b=box('Rotor blade B',(x,y,.86),(.08,.55,.028),'graphite',.015)
            bpy.ops.object.select_all(action='DESELECT');a.select_set(True);b.select_set(True);bpy.context.view_layer.objects.active=a;bpy.ops.object.join()
            a.name='Rotor assembly';rotate_anim(a,2,2 if s>0 else -2)
        beam('Landing leg',(s*.36,.21,.45),(s*.53,.25,.12),.045,'titanium')
        beam('Landing leg',(s*.36,-.22,.45),(s*.53,-.25,.12),.045,'titanium')
        box('Landing skid',(s*.53,0,.10),(.09,.65,.07),'rubber')
    box('Top telemetry',(0,0,.92),(.25,.28,.055),'mint')

def vortex_car():
    # Long low body with sculpted profile, wheel arches and independent wheel parts.
    fairing('Carbon chassis',[(.25,1.85,4.45,0,0),(.43,2.03,4.71,0,0),(.65,1.88,4.36,0,0)],'graphite')
    fairing('Forged orange body',[(.54,2.02,4.60,0,0),(.72,2.06,4.48,0,.04),(.97,1.70,3.45,0,.25)],'orange')
    prism('Cowl',[(.90,[(-.68,-.94),(.68,-.94),(.70,1.04),(-.70,1.04)]),(1.42,[(-.40,-.12),(.40,-.12),(.43,.71),(-.43,.71)])],'glass',.07)
    box('Roof stripe',(0,.27,1.42),(.13,.73,.06),'graphite',.015)
    box('Nose splitter',(0,-2.23,.30),(2.02,.47,.11),'graphite',.035)
    for s in [-1,1]:
        for y in [-1.40,1.47]:
            x=s*.99
            cyl('Tire',(x,y,.43),.43,.36,'rubber','X',24)
            cyl('Wheel rim',(x+s*.19,y,.43),.30,.075,'graphite','X',20)
            ring('Rim highlight',(x+s*.239,y,.43),.24,.025,'titanium','X',n=18)
            cyl('Wheel hub',(x+s*.25,y,.43),.085,.05,'bronze','X',10)
            for i in range(6):
                a=i*math.tau/6
                beam('Alloy spoke',(x+s*.25,y,.43),(x+s*.25,y+.22*math.cos(a),.43+.22*math.sin(a)),.028,'steel',6)
            for i in range(12):
                a=i*math.tau/12
                cube=box('Tread channel',(x,y+.403*math.cos(a),.43+.403*math.sin(a)),(.33,.025,.022),'graphite',.004,rot=(a,0,0))
        box('Front lamp',(s*.65,-2.09,.65),(.56,.12,.10),'white',.027,rot=(0,0,s*.15))
        box('Daytime LED',(s*.65,-2.155,.68),(.50,.023,.027),'cyan',.006)
        box('Air scoop',(s*.89,.49,.73),(.18,.46,.23),'graphite',.036)
        box('Side rocker',(s*.92,0,.38),(.25,2.30,.16),'graphite',.020)
        box('Mirror',(s*.81,-.29,1.13),(.26,.17,.13),'graphite',.027)
        box('Tail lamp',(s*.65,2.18,.76),(.55,.11,.09),'red',.021)
        box('Wing pylon',(s*.55,1.66,1.12),(.105,.20,.42),'titanium')
        box('Wing end',(s*1.03,1.79,1.36),(.07,.56,.23),'orange',.015)
    box('Rear aero wing',(0,1.76,1.36),(2.08,.53,.1),'graphite',.028)
    for x in [-.66,-.33,0,.33,.66]:box('Diffuser fin',(x,2.10,.35),(.08,.40,.27),'graphite',.013)
    for x in [-.28,.28]:cyl('Exhaust',(x,2.25,.58),.10,.21,'titanium','Y',14)

def apex_bike():
    for y in [-.93,.92]:
        cyl('Road tire',(0,y,.41),.41,.19,'rubber','X',22)
        cyl('Rim',(0,y,.41),.29,.21,'graphite','X',18)
        for s in [-1,1]:
            ring('Rim stripe',(s*.119,y,.41),.25,.019,'bronze','X',18)
            for j in range(5):
                a=j*math.tau/5;beam('Spoke',(s*.13,y,.41),(s*.13,y+.22*math.cos(a),.41+.22*math.sin(a)),.024,'steel',6)
    for s in [-1,1]:
        beam('Front fork',(s*.11,-.93,.42),(s*.11,-.53,1.10),.055,'steel')
        beam('Rear swingarm',(s*.12,.92,.40),(s*.12,.22,.65),.045,'graphite')
        beam('Frame tube',(s*.15,-.52,1.09),(s*.15,.23,.71),.05,'titanium')
        cyl('Engine side cap',(s*.195,.12,.66),.16,.08,'titanium','X')
        for j in range(4):box('Cooling fin',(s*.17,.11,.54+j*.07),(.24,.27,.026),'steel',.006)
        beam('Handle bar',(0,-.56,1.12),(s*.31,-.46,1.19),.034,'graphite')
        beam('Handle grip',(s*.29,-.46,1.19),(s*.40,-.43,1.19),.045,'rubber')
    sphere('Sculpted fuel tank',(0,-.20,.94),(.24,.43,.24),'cobalt',20,14)
    box('Saddle',(0,.42,1.00),(.29,.62,.14),'rubber',.06)
    fairing('Tail fairing',[(.80,.29,.60,0,.63),(.98,.32,.66,0,.61),(1.07,.24,.42,0,.72)],'cobalt')
    fairing('Nose fairing',[(.76,.37,.57,0,-.66),(1.06,.43,.55,0,-.60),(1.21,.29,.32,0,-.48)],'cobalt')
    box('Headlamp',(0,-.89,1.02),(.28,.065,.10),'white',.025)
    box('Tail lamp',(0,.98,1.0),(.21,.065,.07),'red',.015)
    box('Engine',(0,.10,.65),(.36,.40,.36),'graphite',.06)
    beam('Exhaust pipe',(.21,.05,.46),(.24,.83,.54),.069,'titanium')

def race_gantry():
    # Clear 6m opening for a road below; reusable road checkpoint.
    for s in [-1,1]:
        x=s*3.65
        chamfer('Foundation',(x,0,0),1.18,1.3,.30,'concrete')
        box('Truss leg',(x,0,2.44),(.55,.72,4.35),'graphite',.04)
        for y in [-.35,.35]:
            beam('Brace',(x-.23,y,.32),(x+.23,y,4.60),.055,'titanium')
        box('Vertical status rail',(x,-.39,2.5),(.13,.055,3.4),'cyan',.012)
        for z in [1.0,2.2,3.4,4.4]:bolt((x,-.41,z),'Y',.065)
    box('Gantry span',(0,0,4.75),(7.80,.78,.68),'graphite',.06)
    box('Display panel',(0,-.45,4.75),(5.15,.115,.43),'glass',.04)
    for i in range(10):
        x=-2.22+i*.49
        box('Timing segment',(x,-.52,4.74),(.33,.025,.13),'mint',.012)
    for x in [-1.35,0,1.35]:
        for i,mat in enumerate(['red','amber','mint']):
            sphere('Timing light',(x+(i-1)*.23,-.15,4.24),(.080,.08,.08),mat,10,7)
    for x in [-3.34,3.34]:box('Warning marker',(x,-.43,4.74),(.30,.055,.40),'orange',.025)

def service_truck():
    fairing('Utility chassis',[(.35,1.75,4.65,0,0),(.64,1.85,4.75,0,0)],'graphite')
    chamfer('Cab',(0,-1.13,.64),1.79,1.56,1.43,'sand',.92)
    box('Windshield',(0,-1.89,1.66),(1.42,.09,.55),'glass',.05)
    box('Hood',(0,-1.99,.71),(1.68,.54,.42),'sand',.04)
    box('Front grille',(0,-2.29,.91),(1.20,.065,.26),'graphite',.02)
    for j in range(5):box('Grille slat',(0,-2.33,.81+j*.043),(1.12,.035,.018),'steel',.005)
    chamfer('Repair service body',(0,.73,.64),1.90,2.15,1.25,'cobalt',.97)
    for s in [-1,1]:
        x=s*.91
        for y in [-1.4,1.35]:
            cyl('Utility tire',(x,y,.46),.45,.34,'rubber','X',18)
            cyl('Utility wheel',(x+s*.19,y,.46),.26,.09,'steel','X',12)
        box('Cab side glass',(s*.90,-1.10,1.65),(.05,.83,.48),'glass',.025)
        for y in [.06,.79,1.51]:
            box('Compartment door',(s*.95,y,1.19),(.055,.62,.79),'graphite',.025)
            box('Door hinge',(s*.99,y+.15,1.19),(.03,.05,.55),'steel',.006)
            box('Handle',(s*.99,y-.17,1.31),(.028,.16,.06),'orange',.007)
        box('Headlight',(s*.62,-2.31,.93),(.25,.04,.18),'white',.027)
        box('Tail light',(s*.63,1.87,.95),(.22,.06,.15),'red',.02)
    box('Roof beacon housing',(0,-1.1,2.12),(.79,.22,.13),'graphite')
    for x in [-.28,.28]:box('Amber beacon',(x,-1.1,2.23),(.22,.17,.10),'amber',.02)
    for x in [-.55,.55]:beam('Roof rack rail',(x,-.15,1.97),(x,1.72,1.97),.055,'steel')
    for y in [.03,.50,.97,1.44]:box('Rack crossbar',(0,y,2.0),(1.35,.08,.08),'steel',.012)

def skyforge():
    fairing('Fighter fuselage',[(.27,.74,3.85,0,0),(.49,1.18,4.62,0,-.06),(.81,.98,3.74,0,.07),(.98,.55,1.88,0,.30)],'midnight')
    prism('Nose section',[(.46,[(-.36,-1.65),(.36,-1.65),(.13,-2.58),(-.13,-2.58)]),(.68,[(-.26,-1.65),(.26,-1.65),(.08,-2.43),(-.08,-2.43)])],'ceramic',.035)
    sphere('Flight canopy',(0,-.57,.90),(.36,.73,.28),'glass',18,10)
    for s in [-1,1]:
        poly=[(s*.46,-.80),(s*1.99,.55),(s*2.30,1.00),(s*.56,1.35)]
        if s<0:poly.reverse()
        wing('Swept main wing',poly,.48,.13,'midnight')
        box('Wing edge trim',(s*1.59,.59,.64),(.48,.11,.045),'orange',.014,rot=(0,0,s*.57))
        cyl('Engine pod',(s*.55,1.32,.72),.33,1.26,'titanium','Y',16)
        cyl('Engine nozzle',(s*.55,2.00,.72),.26,.12,'graphite','Y',16)
        ring('Thruster surround',(s*.55,2.08,.72),.23,.045,'cyan','Y',20)
        cyl('Thruster core',(s*.55,2.08,.72),.15,.045,'cyan','Y')
        box('Vertical tail',(s*.61,1.36,1.06),(.13,.82,.74),'midnight',.045,rot=(0,s*.25,-s*.13))
        sphere('Wing navigation',(s*2.0,.63,.60),(.083,.055,.042),'red' if s<0 else 'mint',10,6)
        for j in range(4):box('Cooling vent',(s*.67,.5+j*.14,.86),(.11,.06,.055),'graphite',.008)
    box('Undercarriage sensor',(0,-1.32,.25),(.30,.33,.16),'teal',.035)
    for x,y in [(-.55,.65),(.55,.65),(0,-1.24)]:
        beam('Landing brace',(x,y,.32),(x,y,.12),.045,'titanium')
        box('Landing pad',(x,y,.08),(.21,.33,.10),'rubber',.025)

def citadel_gate():
    for s in [-1,1]:
        x=s*2.90
        chamfer('Foundation',(x,0,0),1.20,1.44,.23,'graphite')
        chamfer('Gate tower',(x,0,.23),1.01,1.18,2.75,'ceramic',.88)
        chamfer('Tower cap',(x,0,2.97),1.25,1.40,.35,'graphite')
        box('Access status',(x,-.58,2.6),(.25,.06,.44),'cyan',.025)
        for z in [.54,1.06,1.58,2.10]:box('Tower armor strip',(x,-.60,z),(.65,.09,.15),'olive',.016)
        # Join decorated door shell to move as one mechanical entity.
        parts=[]
        plate=box('Sliding gate leaf',(s*1.20,0,1.19),(2.40,.43,1.98),'graphite',.045);parts.append(plate)
        for j in range(3):parts.append(box('Layered armor',(s*1.2,-.255,.56+j*.62),(2.24,.12,.43),'olive',.04))
        for j in range(4):parts.append(box('Amber chevron',(s*(.31+j*.52),-.33,1.19),(.16,.045,1.54),'amber',.012,rot=(0,.23*s,0)))
        bpy.ops.object.select_all(action='DESELECT')
        for obj in parts:obj.select_set(True)
        bpy.context.view_layer.objects.active=plate;bpy.ops.object.join();plate.name='Sliding gate leaf '+str(s)
        slide_anim(plate,0,s*2.38)
    box('Upper rail',(0,0,3.3),(6.63,.63,.26),'graphite',.025)
    for i in range(7):box('Rail warning marker',(-2.7+i*.9,-.34,3.29),(.30,.05,.13),'amber',.01)
    box('Lower track',(0,0,.12),(6.55,.80,.19),'steel',.025)

def sentinel_relay():
    cyl('Base',(0,0,.14),1.16,.28,'graphite',n=8,r2=1.05)
    chamfer('Electronics hut',(0,0,.27),1.55,1.45,1.13,'olive')
    for y in [-.39,.39]:
        box('Panel',(0,y,1.42),(.87,.40,.08),'titanium')
        for x in [-.30,-.10,.1,.30]:box('Panel grid',(x,y,1.47),(.025,.32,.027),'graphite',.005)
    for i in range(4):
        a=i*math.pi/2+math.pi/4;x=.57*math.cos(a);y=.57*math.sin(a)
        beam('Mast strut',(x,y,1.38),(x*.32,y*.32,3.39),.067,'steel')
    for z in [1.75,2.22,2.70,3.15]:
        for s in [-1,1]:beam('Truss bracing',(s*.36,-.37,z),(s*.2,.25,z+.37),.045,'graphite')
    cyl('Rotating mount',(0,0,3.45),.20,.22,'graphite')
    base=box('Radar rotating array',(0,0,3.70),(1.70,.19,.41),'ceramic',.045)
    parts=[base]
    for x in [-.64,-.32,0,.32,.64]:
        parts.append(box('Receiver plate',(x,-.12,3.70),(.22,.08,.31),'glass',.018))
        parts.append(box('Receiver strip',(x,-.17,3.70),(.14,.02,.035),'cyan',.006))
    bpy.ops.object.select_all(action='DESELECT')
    for o in parts:o.select_set(True)
    bpy.context.view_layer.objects.active=base;bpy.ops.object.join();base.name='Rotating receiver';rotate_anim(base,2,1)
    box('Status panel',(0,-.74,.93),(.46,.04,.25),'glass')
    for x in [-.12,0,.12]:sphere('Status lamp',(x,-.79,.92),(.035,.035,.035),'mint',10,6)

def field_repair():
    chamfer('Repair platform',(0,0,0),3.6,4.1,.22,'graphite',.98)
    for s in [-1,1]:
        x=s*1.35
        box('Bay column',(x,.78,1.50),(.47,.66,2.56),'olive',.045)
        box('Column light',(x,-.40,1.44),(.11,.035,1.55),'mint')
        box('Service deck',(x,-.63,.39),(.58,1.75,.30),'titanium',.025)
        for j in range(5):box('Deck stripe',(x,-1.32+j*.28,.55),(.46,.08,.025),'amber',.004)
    box('Rear equipment wall',(0,1.65,1.48),(3.21,.43,2.48),'ceramic',.055)
    for x in [-1.05,0,1.05]:
        box('Tool cabinet',(x,1.36,1.33),(.83,.18,1.52),'graphite',.035)
        for z in [.88,1.22,1.56,1.90]:box('Drawer handle',(x,1.24,z),(.60,.05,.05),'steel',.007)
    box('Overhead roof',(0,.66,2.90),(3.52,2.82,.24),'olive',.05)
    for x in [-1.05,0,1.05]:
        box('Overhead luminaire',(x,.49,2.74),(.66,.19,.05),'white',.018)
    for s in [-1,1]:
        x=s*1.33
        beam('Service arm',(x,.65,2.42),(s*.89,-.04,2.18),.105,'amber')
        sphere('Arm joint',(s*.89,-.04,2.18),(.14,.14,.14),'graphite')
        beam('Service arm tip',(s*.89,-.04,2.18),(s*.55,-.50,1.61),.085,'amber')
        box('Tool head',(s*.55,-.50,1.56),(.21,.25,.25),'titanium')
    for y in [-1.55,-1.10,-.65,-.2,.25,.7]:box('Floor strip',(0,y,.23),(.055,.20,.014),'mint',.003)

def orbital_station():
    # Orbital habitat wheel and docking hub, independent assembly parts.
    cyl('Central hub',(0,0,.68),.72,1.27,'ceramic',n=16)
    ring('Habitat wheel',(0,0,1.14),2.0,.36,'ceramic',n=32)
    ring('Habitat service ring',(0,0,1.35),1.98,.065,'titanium',n=32)
    cyl('Dorsal docking collar',(0,0,1.55),.58,.47,'graphite',n=16,r2=.46)
    ring('Docking marker',(0,0,1.80),.39,.052,'cyan',n=18)
    for i in range(8):
        a=i*math.tau/8; dx=math.cos(a);dy=math.sin(a)
        beam('Radial truss',(.48*dx,.48*dy,1.04),(1.78*dx,1.78*dy,1.04),.105,'titanium')
        box('Module window',(2.04*dx,2.04*dy,1.42),(.27,.15,.11),'glass',.034,rot=(0,0,a+math.pi/2))
        box('Micro beacon',(2.30*dx,2.30*dy,1.14),(.09,.10,.075),'mint',.01,rot=(0,0,a))
    for s in [-1,1]:
        beam('Solar arm',(0,s*.45,.68),(0,s*3.05,.68),.075,'graphite')
        box('Solar frame',(0,s*3.07,.75),(2.10,.85,.08),'graphite',.018)
        for j in range(8):box('Solar tile',(-.89+j*.255,s*3.07,.81),(.23,.77,.04),'solar',.006)
    sphere('Antenna dish',(0,0,2.02),(.26,.26,.10),'steel',16,10)

def cargo_shuttle():
    fairing('Freight hull',[(.36,1.66,4.05,0,0),(.60,2.03,4.40,0,0),(1.28,1.85,3.73,0,.11),(1.55,1.52,2.55,0,.27)],'ceramic')
    prism('Flight deck',[(1.24,[(-.62,-1.54),(.62,-1.54),(.62,-.48),(-.62,-.48)]),(1.68,[(-.43,-.95),(.43,-.95),(.43,-.42),(-.43,-.42)])],'glass',.045)
    for s in [-1,1]:
        poly=[(s*.76,-.26),(s*2.03,.97),(s*1.97,1.61),(s*.74,1.42)]
        if s<0:poly.reverse()
        wing('Support aero wing',poly,.67,.18,'midnight')
        cyl('Main propulsion',(s*.78,1.61,.88),.32,1.25,'titanium','Y',18)
        ring('Drive nozzle',(s*.78,2.27,.88),.26,.05,'cyan','Y')
        cyl('Drive interior',(s*.78,2.27,.88),.18,.065,'cyan','Y')
        for j in range(4):box('Cargo side panel',(s*.93,-.52+j*.46,.96),(.055,.37,.51),'olive',.02)
        for y in [-.92,.92]:
            beam('Landing gear',(s*.71,y,.43),(s*.97,y,.12),.07,'steel')
            box('Landing foot',(s*.97,y,.07),(.35,.47,.12),'graphite',.035)
    box('Cargo ramp',(0,2.01,.79),(1.20,.13,.78),'graphite',.035)
    for x in [-.43,.43]:box('Ramp lamp',(x,2.10,1.08),(.15,.025,.09),'sodium')

def emergency_locker():
    chamfer('Locker foot',(0,0,0),.92,.66,.13,'graphite')
    box('Emergency locker shell',(0,0,1.01),(.86,.62,1.80),'maroon',.04)
    for x in [-.234,.234]:
        box('Locker door',(x,-.335,1.01),(.405,.055,1.73),'rust',.022)
        box('Reinforced panel',(x,-.37,1.04),(.33,.035,1.57),'maroon',.02)
        for j in range(5):box('Vent louver',(x,-.394,1.60-j*.065),(.22,.025,.025),'graphite',.004)
        box('Locker latch',(x+(.13 if x<0 else -.13),-.40,1.02),(.055,.055,.22),'steel',.012)
    box('Locker ID panel',(0,-.38,1.78),(.32,.035,.15),'sand',.012)
    box('Emergency red light',(0,0,1.99),(.29,.21,.10),'red',.02)
    for x in [-.35,.35]:
        for z in [.24,1.82]:bolt((x,-.36,z),'Y')

def tunnel_lamp():
    box('Concrete footing',(0,0,.13),(1.0,.88,.25),'concrete',.05)
    cyl('Steel post',(0,0,1.46),.105,2.62,'graphite',n=12)
    beam('Overhead arm',(0,0,2.72),(0,-.59,3.05),.075,'rust')
    box('Lamp housing',(0,-.66,3.05),(.60,.49,.18),'graphite',.05)
    box('Diffuser',(0,-.66,2.94),(.49,.39,.055),'sodium',.02)
    for x in [-.25,.25]:beam('Cage rail',(x,-.91,2.92),(x,-.40,2.92),.026,'steel')
    for y in [-.84,-.66,-.48]:beam('Cage crossbar',(-.28,y,2.90),(.28,y,2.90),.026,'steel')
    for z in [.66,1.85]:ring('Pipe clamp',(0,0,z),.121,.033,'steel',n=12)
    box('Control box',(0,-.14,1.23),(.26,.16,.39),'rust')
    box('Status switch',(0,-.237,1.25),(.10,.027,.12),'red',.01)

ASSETS=[
 ('nova_ranger','Nova Ranger','character',nova_ranger),('abyss_manta','Abyss Manta','wildlife',manta),
 ('reef_gateway','Reef Gateway','environment',reef_gateway),('kepler_drone','Kepler Drone','vehicle',kepler_drone),
 ('vortex_r7','Vortex R7','vehicle',vortex_car),('apex_bike','Apex Bike','vehicle',apex_bike),
 ('race_gantry','Race Gantry','track',race_gantry),('service_truck','Service Truck','vehicle',service_truck),
 ('skyforge_interceptor','Skyforge Interceptor','aircraft',skyforge),('citadel_gate','Citadel Gate','structure',citadel_gate),
 ('sentinel_relay','Sentinel Relay','structure',sentinel_relay),('field_repair_bay','Field Repair Bay','structure',field_repair),
 ('orbital_station','Orbital Station','space',orbital_station),('cargo_shuttle','Cargo Shuttle','space',cargo_shuttle),
 ('emergency_locker','Emergency Locker','prop',emergency_locker),('tunnel_lamp','Tunnel Lamp','prop',tunnel_lamp)]
def rig_ranger(objects,center):
    # Rigid-part skeletal skinning: named body components follow an articulated FK armature.
    data=bpy.data.armatures.new('Nova_Ranger_Rig');arm=bpy.data.objects.new('Nova_Ranger_Rig',data);bpy.context.collection.objects.link(arm)
    bpy.ops.object.select_all(action='DESELECT');arm.select_set(True);bpy.context.view_layer.objects.active=arm
    bpy.ops.object.mode_set(mode='EDIT')
    def bone(name,h,t,parent=None):
        b=data.edit_bones.new(name);b.head=Vector(h)-center;b.tail=Vector(t)-center
        if parent:b.parent=data.edit_bones[parent]
    bone('root',(0,0,.04),(0,0,.31))
    bone('pelvis',(0,0,.89),(0,0,1.03),'root')
    bone('spine',(0,0,1.03),(0,0,1.49),'pelvis')
    bone('head',(0,0,1.49),(0,0,1.82),'spine')
    for s,side in [(-1,'L'),(1,'R')]:
        bone('thigh.'+side,(s*.13,0,.88),(s*.16,-.02,.52),'pelvis')
        bone('shin.'+side,(s*.16,-.02,.52),(s*.16,.025,.18),'thigh.'+side)
        bone('foot.'+side,(s*.16,.025,.18),(s*.16,-.21,.08),'shin.'+side)
        bone('arm.'+side,(s*.31,0,1.43),(s*.40,-.012,1.17),'spine')
        bone('forearm.'+side,(s*.40,-.012,1.17),(s*.43,-.045,.94),'arm.'+side)
        bone('hand.'+side,(s*.43,-.045,.94),(s*.435,-.05,.84),'forearm.'+side)
    bpy.ops.object.mode_set(mode='OBJECT')
    for o in objects:
        n=o.name.lower();p=o.location+center;side='L' if p.x<0 else 'R'
        if p.z>=1.54 or 'neck' in n: bn='head'
        elif any(k in n for k in ['boot']):bn='foot.'+side
        elif any(k in n for k in ['shin','knee']):bn='shin.'+side
        elif 'cargo thigh' in n:bn='thigh.'+side
        elif any(k in n for k in ['glove','thumb','finger']):bn='hand.'+side
        elif any(k in n for k in ['forearm','elbow','gauntlet']):bn='forearm.'+side
        elif 'shoulder' in n or n.startswith('sleeve'):bn='arm.'+side
        elif any(k in n for k in ['pelvis','belt','buckle','waist']):bn='pelvis'
        else:bn='spine'
        vg=o.vertex_groups.new(name=bn);vg.add(list(range(len(o.data.vertices))),1,'REPLACE')
        mod=o.modifiers.new('Nova skeletal rig','ARMATURE');mod.object=arm
        o.parent=arm
    scene=bpy.context.scene
    for frame,phase in [(1,0),(13,1),(25,0),(37,-1),(49,0)]:
        for side,sign in [('L',1),('R',-1)]:
            for name,angle in [('thigh',.28),('shin',-.20),('arm',-.27),('forearm',.12)]:
                p=arm.pose.bones[name+'.'+side];p.rotation_mode='XYZ'
                p.rotation_euler.x=angle*phase*sign;p.keyframe_insert(data_path='rotation_euler',frame=frame)
    if arm.animation_data and arm.animation_data.action:arm.animation_data.action.name='Nova_Ranger_Walk'
    scene.frame_set(1)
    return arm

def inspect_glb(path):
    import struct
    d=path.read_bytes();n=struct.unpack_from('<I',d,12)[0]
    return json.loads(d[20:20+n])
"""Group synchronized glTF object tracks into one easy-to-play clip."""
import json,struct
NAMES={'nova_ranger':'Nova_Walk','kepler_drone':'Rotor_Spin','citadel_gate':'Gate_Open_Close','sentinel_relay':'Radar_Sweep'}
def merge(path,slug):
    if slug not in NAMES:return
    d=path.read_bytes();n=struct.unpack_from('<I',d,12)[0]
    g=json.loads(d[20:20+n]); animations=g.get('animations',[])
    assert animations,slug
    samplers=[];channels=[]
    for clip in animations:
        offset=len(samplers);samplers.extend(clip['samplers'])
        for c in clip['channels']:channels.append({**c,'sampler':c['sampler']+offset})
    # Exported actions must target distinct transform channels.
    keys=[(c['target']['node'],c['target']['path']) for c in channels]
    assert len(set(keys))==len(keys),(slug,'duplicate animation targets')
    g['animations']=[{'name':NAMES[slug],'samplers':samplers,'channels':channels}]
    raw=json.dumps(g,ensure_ascii=False,separators=(',',':')).encode()
    raw+=b' '*((-len(raw))%4);tail=d[20+n:]
    path.write_bytes(struct.pack('<4sII',b'glTF',2,20+len(raw)+len(tail))+struct.pack('<I4s',len(raw),b'JSON')+raw+tail)

catalog=[]
scene=bpy.context.scene;scene.frame_start=1;scene.frame_end=49;scene.render.fps=24
for slug,title,category,build in ASSETS:
    ANIM.clear();scene.frame_set(1);before=set(bpy.data.objects);build()
    obs=sorted(set(bpy.data.objects)-before,key=lambda o:o.name)
    bpy.context.view_layer.update()
    corners=[o.matrix_world@Vector(c) for o in obs for c in o.bound_box]
    low=Vector([min(c[i] for c in corners) for i in range(3)])
    high=Vector([max(c[i] for c in corners) for i in range(3)])
    center=Vector(((low.x+high.x)/2,(low.y+high.y)/2,low.z))
    for o in obs:o.location-=center
    bpy.context.view_layer.update()
    arm=rig_ranger(obs,center) if slug=='nova_ranger' else None
    for obj,prop,axis,keys in ANIM:
        base=getattr(obj,prop)[axis]
        for frame,offset in keys:
            getattr(obj,prop)[axis]=base+offset
            obj.keyframe_insert(data_path=prop,index=axis,frame=frame)
        for fcurve in obj.animation_data.action.fcurves:
            for k in fcurve.keyframe_points:k.interpolation='LINEAR'
    scene.frame_set(1);bpy.context.view_layer.update()
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs:o.select_set(True)
    if arm:arm.select_set(True)
    deps=bpy.context.evaluated_depsgraph_get()
    p=out/'models'/f'{slug}.glb'
    bpy.ops.export_scene.gltf(filepath=str(p),export_format='GLB',use_selection=True,export_yup=True,export_apply=True,
        export_cameras=False,export_lights=False,export_animations=bool(ANIM or arm),export_animation_mode='SCENE')
    merge(p,slug)
    g=inspect_glb(p)
    triangles=sum(g['accessors'][q['indices']]['count']//3 for m in g['meshes'] for q in m['primitives'])
    catalog.append(dict(id=slug,name=title,category=category,file=f'models/{slug}.glb',triangles=triangles,components=len(obs),
        meters=[round(float(v),3) for v in high-low],bytes=p.stat().st_size,
        animation_clips=[a.get('name','Animation') for a in g.get('animations',[])],skeletal=bool(g.get('skins'))))
    print('ASSET',slug,triangles,p.stat().st_size,'animations',catalog[-1]['animation_clips'],'skin',catalog[-1]['skeletal'],flush=True)
    if args.showroom:
        # Freeze at neutral poses, detach showroom copies from rig (exports retain the rig).
        for obj,_,_,_ in ANIM:obj.animation_data_clear()
        if arm:
            for o in obs:
                world=o.matrix_world.copy();o.parent=None;o.matrix_world=world
                for mod in list(o.modifiers):
                    if mod.type=='ARMATURE':o.modifiers.remove(mod)
            bpy.data.objects.remove(arm,do_unlink=True)
        idx=len(catalog)-1;px=(idx%4)*5.3;py=-(idx//4)*5.3
        scale=3.35/max(high-low)
        for o in obs:o.location=o.location*scale+Vector((px,py,.24));o.scale*=scale
        plinth=chamfer('Display plinth',(px,py,0),4.78,4.55,.22,'graphite',.98)
        bpy.ops.object.text_add(location=(px,py-1.92,.24));t=bpy.context.object;t.data.body=title.upper();t.data.size=.27;t.data.align_x='CENTER';t.data.materials.append(M['white'])
    else:
        bpy.ops.object.delete()
(out/'manifest.json').write_text(json.dumps({'collection':'HRP Asset Foundry 03','version':'3.0.0','units':'meters','coordinate_system':'glTF Y-up','assets':catalog},indent=2)+'\n')
if args.showroom:
    scene.render.engine='BLENDER_WORKBENCH';scene.display.shading.light='STUDIO';scene.display.shading.studiolight_rotate_z=.25
    scene.display.shading.color_type='MATERIAL';scene.display.shading.show_shadows=True;scene.display.shading.show_cavity=True;scene.display.shading.cavity_type='BOTH';scene.display.shading.show_specular_highlight=True
    scene.display.shading.background_type='WORLD';scene.world.color=(.09,.11,.14)
    bpy.ops.object.camera_add(location=(13,-32,41));camera=bpy.context.object;camera.rotation_euler=(Vector((7.95,-7.95,0))-camera.location).to_track_quat('-Z','Y').to_euler();camera.data.type='ORTHO';camera.data.ortho_scale=25.5;scene.camera=camera
    scene.render.resolution_x=2100;scene.render.resolution_y=2000;scene.render.resolution_percentage=100
    scene.render.image_settings.file_format='PNG';scene.render.filepath=str(out/'HRP_Foundry_03_Showroom.png')
    bpy.ops.wm.save_as_mainfile(filepath=str(out/'HRP_Foundry_03_Showroom.blend'))
    bpy.ops.render.render(write_still=True)
