"""Reproducible stylized coach render from licensed Rocketbox rig.
No new movement claims; preserve the actual 13 skeletal sequences and re-time the source.
"""
import bpy,bmesh,math,sys,numpy as np,time
from pathlib import Path
from mathutils import Vector
root=Path(__file__).resolve().parent
args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
out=Path(args[0]) if args else root/'game-renders'
out.mkdir(parents=True,exist_ok=True)
sample='sample' in args
engine='BLENDER_WORKBENCH'
bpy.ops.wm.read_factory_settings(use_empty=True)
s=bpy.context.scene
s.render.fps=24
bpy.ops.import_scene.gltf(filepath=str(root.parent/'dist/relay/warmup-v2/coach.glb'))
rig=next(o for o in s.objects if o.type=='ARMATURE')
mesh=next(o for o in s.objects if o.type=='MESH' and any(m.type=='ARMATURE' for m in o.modifiers))
for o in list(s.objects):
 if o not in (mesh,rig) and o.type=='MESH':bpy.data.objects.remove(o,do_unlink=True)
actions={a.name.split('_Bip01')[0]:a for a in bpy.data.actions}
rig.animation_data_clear()
for p in mesh.data.polygons:p.use_smooth=True


for mat in mesh.data.materials:
 tex=next(n for n in mat.node_tree.nodes if n.type=='TEX_IMAGE' and n.image and 'color' in n.image.name)
 mat.node_tree.nodes.active=tex
def C(hex):return np.array([int(hex[i:i+2],16)/255 for i in (0,2,4)],np.float32)
def material(name,hex):
 m=bpy.data.materials.new(name);m.diffuse_color=(*C(hex),1);m.use_nodes=True
 nodes=m.node_tree.nodes;nodes.clear()
 # 2x2 flat color for Workbench's texture mode; same palette in Eevee.
 im=bpy.data.images.new(name+' tone',width=2,height=2,alpha=False);im.colorspace_settings.name='sRGB';im.pixels.foreach_set(np.tile(np.array(m.diffuse_color,dtype=np.float32),4));im.pack()
 n=nodes.new('ShaderNodeTexImage');n.image=im;nodes.active=n
 sh=nodes.new('ShaderNodeBsdfPrincipled');sh.inputs['Roughness'].default_value=.82
 m.node_tree.links.new(n.outputs['Color'],sh.inputs['Base Color']);op=nodes.new('ShaderNodeOutputMaterial');m.node_tree.links.new(sh.outputs['BSDF'],op.inputs['Surface']);return m
def color_obj(o,mat):o.data.materials.append(mat);return o
head_objects=[]
# Cache each cosmetic transform in rest space; the animation still uses actual
# source head pose, so nod/turn direction remains consistent with original bones.
bpy.context.view_layer.update()
head_rest=rig.matrix_world@rig.data.bones['Bip01 Head'].matrix_local
head_initial=[(o,o.matrix_world.copy()) for o in head_objects]
def cylinder(name,radius,depth,z,mat):
 bpy.ops.mesh.primitive_cylinder_add(vertices=96,radius=radius,depth=depth,location=(0,0,z));o=bpy.context.object;o.name=name;color_obj(o,mat)
 for p in o.data.polygons:p.use_smooth=(len(p.vertices)==4)
 bevel=o.modifiers.new('Molded edge','BEVEL');bevel.width=.02;bevel.segments=3
 return o
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.11));color_obj(bpy.context.object,material('Warm sand','101f29'))
cylinder('Practice platform edge',.83,.08,-.055,material('Deep sea edge','152733'))
cylinder('Soft mint mat',.80,.025,-.009,material('Soft mint','2b4452'))
# subtle ring and center alignment mark, outside athlete's foot stance.
ring=material('Cream lane marking','b7f663')
for radius in [.70,.73]:
 bpy.ops.mesh.primitive_torus_add(major_segments=96,minor_segments=8,major_radius=radius,minor_radius=.005,location=(0,0,.011));color_obj(bpy.context.object,ring)
bpy.ops.object.camera_add();cam=bpy.context.object;s.camera=cam;cam.data.type='ORTHO';cam.data.ortho_scale=2.12
def camera(yaw=28):
 a=math.radians(yaw);cam.location=(5*math.sin(a),-5*math.cos(a),1.84);cam.rotation_euler=(Vector((0,0,.844))-cam.location).to_track_quat('-Z','Y').to_euler()
camera()
s.render.engine=engine;s.render.resolution_x=720;s.render.resolution_y=720;s.render.resolution_percentage=100
s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGB';s.render.image_settings.compression=6
shade=s.display.shading;shade.light='STUDIO';shade.studio_light='paint.sl';shade.studiolight_rotate_z=math.radians(20);shade.color_type='TEXTURE';shade.show_shadows=True;shade.show_cavity=True;shade.cavity_type='WORLD';shade.cavity_ridge_factor=.35;shade.cavity_valley_factor=.30
shade.show_specular_highlight=False;shade.show_object_outline=False;shade.show_backface_culling=False;s.display.render_aa='FXAA'
s.view_settings.view_transform='Standard';s.view_settings.look='None';s.view_settings.exposure=.4;s.view_settings.gamma=1
# Frame-aware exercise pacing, one coherent bilateral or single rep.
# Not a clinical timing prescription; playback is independent of the user's timer.
duration={'march':1.8,'knee':2.8,'heel-dig':2.4,'shoulder-roll':3.0,'squat':4.0,'side-step':2.8,'heel-raise':3.5,'arm-circle':2.8,'torso-turn':3.6,'heel-flick':2.0,'weight-shift':3.5,'forward-step':3.0,'shoulder-rotate':3.2}
angles={'squat':57,'heel-raise':50,'heel-dig':36,'heel-flick':50,'forward-step':40,'knee':38,'arm-circle':18,'torso-turn':20,'shoulder-rotate':19,'side-step':18,'weight-shift':19}
# Continuous eased descend / brief hold / controlled return, no missing frames.
def phase(move,u):
 if move not in ('squat','heel-raise'):return u
 def smooth(x):return .5-.5*math.cos(math.pi*x)
 if u<.10:return 0
 if u<.45:return .5*smooth((u-.10)/.35)
 if u<.57:return .5
 if u<.90:return .5+.5*smooth((u-.57)/.33)
 return 1
def frame_at(move,u):
 act=actions[move];lo,hi=act.frame_range
 x=float(lo)+(float(hi)-float(lo))*phase(move,u);s.frame_set(int(x),subframe=x-int(x));bpy.context.view_layer.update();delta=(rig.matrix_world@rig.pose.bones['Bip01 Head'].matrix)@head_rest.inverted();
 for o,rest in head_initial:o.matrix_world=delta@rest
 bpy.context.view_layer.update()
def select(move):
 rig.animation_data_clear();rig.animation_data_create().action=actions[move];camera(angles.get(move,28))
def render(move,u,path):
 frame_at(move,u);s.render.filepath=str(path);bpy.ops.render.render(write_still=True)
if sample:
 for move,u in [('march',.25),('squat',.50),('arm-circle',.12)]:
  select(move);t=time.monotonic();render(move,u,out/(move+'.png'));print('SAMPLE',move,time.monotonic()-t,flush=True)
else:
 for move in [m for m in duration if len(args)<2 or m in args[1:]]:
  select(move);folder=out/move;folder.mkdir(exist_ok=True);frames=round(duration[move]*24);t=time.monotonic()
  for i in range(frames):
   p=folder/f'{i:03d}.png'
   if not p.exists():render(move,i/frames,p)
  print('CLIP_DONE',move,frames,time.monotonic()-t,flush=True)
