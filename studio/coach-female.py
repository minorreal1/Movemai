"""Blender 4.3.2. Use the unmodified MIT Sports_Female_02 Export FBX and three *_color.tga textures in the working directory."""
import bpy,os
from pathlib import Path
root=Path(__file__).resolve().parent
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(filepath=os.path.abspath('Sports_Female_02.fbx'),use_anim=False)
for mat in bpy.data.materials:
 mat.use_nodes=True
 nd=mat.node_tree.nodes;nd.clear()
 image=bpy.data.images.load(os.path.abspath(mat.name+'_color.tga'))
 image.scale(1024,1024);image.file_format='PNG';image.pack()
 tx=nd.new('ShaderNodeTexImage');tx.image=image
 sh=nd.new('ShaderNodeBsdfPrincipled');sh.inputs['Roughness'].default_value=.78
 link=mat.node_tree.links.new
 link(tx.outputs['Color'],sh.inputs['Base Color'])
 if 'opacity' in mat.name:
  mat.blend_method='CLIP';link(tx.outputs['Alpha'],sh.inputs['Alpha'])
 out=nd.new('ShaderNodeOutputMaterial')
 link(sh.outputs[0],out.inputs['Surface'])
import bpy, math, json, os
from mathutils import Vector,Matrix,Quaternion
from pathlib import Path
root=Path(__file__).resolve().parent
rig=next(o for o in bpy.context.scene.objects if o.type=='ARMATURE')
mesh=[o for o in bpy.context.scene.objects if o.type=='MESH' and any(m.type=='ARMATURE' and m.object==rig for m in o.modifiers)]
rig.animation_data_clear()
for pb in rig.pose.bones:pb.matrix_basis=Matrix.Identity(4);pb.rotation_mode='QUATERNION'
bpy.context.view_layer.update()
restmat={b.name:rig.matrix_world@b.matrix_local for b in rig.data.bones}
rest={n:m.translation.copy() for n,m in restmat.items()}
inv=rig.matrix_world.inverted()
def b(n):return 'Bip01 '+n
def local_target(n,p,d):
 rig.pose.bones[n].matrix=inv@Matrix.Translation(Vector(p))@d.to_matrix().to_4x4()@Matrix.Translation(-rest[n])@restmat[n]
 bpy.context.view_layer.update()
def head(n):return rig.matrix_world@rig.pose.bones[n].head
def direct(n,n2,p,q):
 d=(rest[n2]-rest[n]).rotation_difference(Vector(q)-Vector(p));local_target(n,p,d);return d
def solve(a,c,l1,l2,pole):
 a,c=Vector(a),Vector(c);delta=c-a;u=delta.normalized();d=min(delta.length,l1+l2-.001)
 if d<=abs(l1-l2):d=abs(l1-l2)+.001
 c=a+u*d;x=(l1*l1-l2*l2+d*d)/(2*d);p=Vector(pole);p=(p-p.dot(u)*u).normalized()
 return a+u*x+p*math.sqrt(max(0,l1*l1-x*x)),c
def rot(axis,degrees):return Quaternion(axis,math.radians(degrees))
def pair(side,names):return [b(side+' '+n) for n in names]
records={}
# Original controlled movement studies on the preserved MIT rig. No health/technique validation.
moves=['march','knee','heel-dig','shoulder-roll','squat','side-step','heel-raise','arm-circle','torso-turn','heel-flick','weight-shift','forward-step','shoulder-rotate']
fps=18;N=54
scene=bpy.context.scene;scene.render.fps=fps;scene.frame_start=1;scene.frame_end=N+1
anim=[b(n) for n in ['Pelvis','Spine','Spine1','Spine2','Neck','Head']]
for side in ['L','R']:anim+=pair(side,['Thigh','Calf','Foot','UpperArm','Forearm','Hand'])
acts=[]
for move in moves:
 rig.animation_data_clear()
 action=bpy.data.actions.new(move);action.use_fake_user=True;rig.animation_data_create().action=action
 for frame in range(1,N+2):
  t=(frame-1)/N*2*math.pi;sine=math.sin(t);cos=math.cos(t);wave=.5-.5*cos
  for pb in rig.pose.bones:pb.matrix_basis=Matrix.Identity(4)
  bpy.context.view_layer.update()
  squat=wave if move=='squat' else 0
  torso=9*sine if move=='torso-turn' else 0
  shift=.075*sine if move in ('side-step','weight-shift') else 0
  hip=rest[b('Pelvis')]+Vector((shift,.012+.07*squat,-.027-.052*squat+(.022*wave if move=='heel-raise' else 0)))
  pel=rot((1,0,0),2+4*squat)
  local_target(b('Pelvis'),hip,pel);sp=hip+pel@(rest[b('Spine')]-rest[b('Pelvis')]);trunk=rot((0,0,1),torso)@rot((1,0,0),3+12*squat)
  local_target(b('Spine'),sp,trunk);local_target(b('Head'),head(b('Head')),rot((0,0,1),torso*.7))
  for side,sign in [('L',1),('R',-1)]:
   q=sign*sine;lift=max(0,q);th,ca,fo=pair(side,['Thigh','Calf','Foot'])
   a=hip+pel@(rest[th]-rest[b('Pelvis')]);ankle=rest[fo].copy();ankle.x=sign*.17
   if move=='march':ankle.z+=.065*lift;ankle.y-=.045*lift
   if move=='knee':ankle.z+=.19*lift;ankle.y-=.16*lift
   if move=='heel-dig':ankle.y-=.17*lift;ankle.z+=.012*lift
   if move=='heel-flick':ankle.y+=.19*lift;ankle.z+=.11*lift
   if move=='forward-step':ankle.y-=.14*lift;ankle.z+=.05*math.sin(math.pi*lift)
   if move=='side-step':ankle.x+=sign*.13*lift;ankle.z+=.035*math.sin(math.pi*lift)
   if move=='heel-raise':ankle.z+=.04*wave
   l1,l2=(rest[ca]-rest[th]).length,(rest[fo]-rest[ca]).length
   k,ankle=solve(a,ankle,l1,l2,(sign*.4,-1,0));direct(th,ca,a,k);direct(ca,fo,k,ankle)
   local_target(fo,ankle,rot((1,0,0),(-14*lift if move=='heel-dig' else 13*wave if move=='heel-raise' else 0)))
   ua,fa,ha=pair(side,['UpperArm','Forearm','Hand']);sh=head(ua)
   wrist=sh+Vector((sign*.06,-.065,-.44))
   if move in ('march','knee','heel-flick','forward-step','side-step'):wrist=sh+Vector((sign*.07,-.13+.15*q,-.38+.04*lift))
   if move=='squat':wrist=sh+Vector((-sign*.085,-.30,-.24))
   if move=='shoulder-roll':wrist=sh+Vector((sign*.11,-.06+.06*cos,-.42+.035*sine))
   if move=='arm-circle':wrist=sh+Vector((sign*.33,-.07-.115*cos,-.24+.115*sine))
   if move=='shoulder-rotate':wrist=sh+Vector((sign*(.15+.11*wave),-.20+.025*cos,-.24))
   if move=='torso-turn':wrist=sh+Vector((sign*.09,-.16-.05*cos,-.30))
   la,lb=(rest[fa]-rest[ua]).length,(rest[ha]-rest[fa]).length
   elbow,wrist=solve(sh,wrist,la,lb,(sign*.5,.20,-.80));direct(ua,fa,sh,elbow);d=direct(fa,ha,elbow,wrist);local_target(ha,wrist,d)
  for n in anim:
   p=rig.pose.bones[n];p.keyframe_insert('location',frame=frame);p.keyframe_insert('rotation_quaternion',frame=frame);p.keyframe_insert('scale',frame=frame)
 records[move]={'frames':N+1,'fps':fps,'rig':rig.name}
 acts.append(action)
 # Stash NLA track with named action so exporter emits individual named clips.
 track=rig.animation_data.nla_tracks.new();track.name=move;track.strips.new(move,1,action);track.mute=True
# ACTION export includes fake-user actions; no other model or floor geometry.
rig.animation_data_clear()
for a in bpy.data.actions:
 if a not in acts:bpy.data.actions.remove(a)
rig.animation_data_create().action=acts[0]
for image in bpy.data.images:
 if image.source=='FILE' and image.size[0]>1024:
  image.scale(1024,1024);image.pack()
bpy.ops.object.select_all(action='DESELECT')
for o in [rig,*mesh]:o.select_set(True)
bpy.context.view_layer.objects.active=rig
bpy.ops.export_scene.gltf(filepath=str(root.parent/'public/relay/warmup-v2/coach-f.glb'),export_format='GLB',use_selection=True,export_animations=True,export_animation_mode='ACTIONS',export_frame_range=True,export_force_sampling=True,export_image_format='AUTO')
(root/'coach-f-clips.json').write_text(json.dumps(records,indent=2))
print('RIG_READY',len(mesh),len(acts))
