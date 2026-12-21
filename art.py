# Original portfolio objects. Run with blender -b -t 6 -P art.py
import bpy as b,math,os,sys
from math import pi,sin,cos
from mathutils import Vector
s=b.context.scene
s.render.engine='CYCLES'
s.cycles.samples=24
s.cycles.max_bounces=4
s.cycles.use_denoising=False
s.render.film_transparent=True
s.render.resolution_x=880
s.render.resolution_y=680
s.render.resolution_percentage=100
s.render.image_settings.file_format='WEBP'
s.render.image_settings.quality=92
s.render.image_settings.color_mode='RGBA'
s.view_settings.view_transform='AgX'
s.view_settings.look='AgX - Medium High Contrast'
s.world.use_nodes=True
s.world.node_tree.nodes.get('Background').inputs[0].default_value=(.46,.46,.53,1)
s.world.node_tree.nodes.get('Background').inputs[1].default_value=.52
def obj():return b.context.object
def mat(name,color,mt=0,r=.3,coat=.2):
 m=b.data.materials.new(name);m.use_nodes=True;p=m.node_tree.nodes.get('Principled BSDF')
 p.inputs['Base Color'].default_value=(*color,1);p.inputs['Metallic'].default_value=mt;p.inputs['Roughness'].default_value=r;p.inputs['Coat Weight'].default_value=coat
 return m
def assign(o,m):
 o.data.materials.append(m)
 return o
def bevel(o,w):
 a=o.modifiers.new('Edge','BEVEL');a.width=w;a.segments=5
 o.modifiers.new('Normals','WEIGHTED_NORMAL')
def box(pos,size,m,r=.03,rot=(0,0,0)):
 b.ops.mesh.primitive_cube_add(size=1,location=pos);o=obj();o.dimensions=size;b.ops.object.transform_apply(location=False,rotation=False,scale=True);o.rotation_euler=rot;bevel(o,r);return assign(o,m)
def cylinder(pos,r,d,m,be=.02,rot=(0,0,0)):
 b.ops.mesh.primitive_cylinder_add(vertices=112,radius=r,depth=d,location=pos,rotation=rot);o=obj();bevel(o,be);return assign(o,m)
def label(pos,body,size,m,rot=(0,0,0)):
 b.ops.object.text_add(location=pos,rotation=rot);o=obj();o.data.font=ft;o.data.body=body;o.data.align_x='CENTER';o.data.align_y='CENTER';o.data.size=size;o.data.extrude=.002;return assign(o,m)
def tube(pts,r,m,loop=False):
 c=b.data.curves.new('tube','CURVE');c.dimensions='3D';c.bevel_depth=r;c.bevel_resolution=5;c.use_fill_caps=True
 a=c.splines.new('POLY');a.points.add(len(pts)-1)
 for p,v in zip(a.points,pts):p.co=(*v,1)
 a.use_cyclic_u=loop
 o=b.data.objects.new('line',c);s.collection.objects.link(o);return assign(o,m)
def start(cam,scale,target=(0,0,0),roll=0):
 b.ops.object.select_all(action='SELECT');b.ops.object.delete()
 b.ops.object.camera_add(location=cam);s.camera=obj();s.camera.data.type='ORTHO';s.camera.data.ortho_scale=scale
 s.camera.rotation_euler=(Vector(target)-Vector(cam)).to_track_quat('-Z','Y').to_euler();s.camera.rotation_euler.rotate_axis('Z',roll)
 for pos,power,w,h,col in [((-3,-4,6),620,4,4,(1,.93,.86)),((4,2,3),900,1,5,(.88,.92,1)),((-3,4,1),490,4,2,(1,.91,.87)),((2,-5,-1),160,1,3,(.71,.8,1))]:
  b.ops.object.light_add(type='AREA',location=pos);o=obj();o.rotation_euler=(-Vector(pos)).to_track_quat('-Z','Y').to_euler();o.data.energy=power;o.data.shape='RECTANGLE';o.data.size=w;o.data.size_y=h;o.data.color=col
def render(name):
 s.render.filepath=os.path.abspath('dist/assets/'+name+'.webp');b.ops.render.render(write_still=True)
ft=b.data.fonts.load('/usr/share/fonts/truetype/artifacts/inter/Inter_700Bold.ttf')
white=mat('ivory',(.89,.89,.81),.12,.28)
ink=mat('obsidian',(.009,.01,.014),.25,.25)
green=mat('d',(.003,.095,.043),.17,.32)
mint=mat('mint',(.22,.97,.53),.1,.26)
chrome=mat('polished',(.56,.57,.59),.97,.17)
rose=mat('sugar',(.94,.04,.22),.23,.24)
pink=mat('peony',(1,.26,.55),.16,.28)
red=mat('tangerine',(.98,.055,.003),.2,.26)
blue=mat('indigo',(.035,.041,.46),.35,.23)
# Bevelled AP mark
start((2.4,-3.9,9),4.52,(0,0,0),-.08)
s.render.resolution_x=s.render.resolution_y=1000
points=[]
for i in range(8):
 a=i*pi/4
 for x,y in [(2,-.34),(2,.34),(.34/(math.tan(pi/8)),.34)]:
  points.append((x*cos(a)-y*sin(a),x*sin(a)+y*cos(a)))
n=len(points)
v=[(x,y,z) for z in [-.38,.38] for (x,y) in points]
f=[list(reversed(range(n))),list(range(n,2*n))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
mesh=b.data.meshes.new('star');mesh.from_pydata(v,[],f);mesh.update();o=b.data.objects.new('star',mesh);s.collection.objects.link(o);bevel(o,.14)
assign(o,mat('candy',(1,.048,.29),.54,.17,.58))
render('mark')
