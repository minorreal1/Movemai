import bpy,math,sys
from pathlib import Path
from mathutils import Vector
p=Path(__file__).resolve().parent
old=set(bpy.context.scene.objects);bpy.ops.import_scene.gltf(filepath=str(p/'athlete.glb'))
new=set(bpy.context.scene.objects)-old
for o in old:
 if o.type=='ARMATURE' or (o.type=='MESH' and any(m.type=='ARMATURE' for m in o.modifiers)):bpy.data.objects.remove(o,do_unlink=True)
rig=next(o for o in new if o.type=='ARMATURE');rig.animation_data_clear()
acts={a.name:a for a in bpy.data.actions}
print('ACTS',[(a.name,list(a.frame_range))for a in bpy.data.actions]);print('MODEL',[(o.name,o.type,tuple(o.location),tuple(o.scale))for o in new])
for a in acts.values():
 if a.name.startswith('march_'):rig.animation_data_create().action=a
s=bpy.context.scene;s.frame_set(1)
mesh=next(o for o in new if o.type=='MESH')
v=[mesh.matrix_world@Vector(c)for c in mesh.bound_box];print('BOUNDS',[min(x[i] for x in v)for i in range(3)],[max(x[i] for x in v)for i in range(3)])
s.render.engine='CYCLES';s.cycles.samples=12;s.cycles.use_denoising=False;s.render.resolution_x=384;s.render.resolution_y=384;s.render.resolution_percentage=100;s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGB';s.render.image_settings.compression=15;s.render.use_file_extension=True
s.render.fps=18;s.frame_start=1;s.frame_end=53;s.frame_step=2
# Render 27 frames / 9fps 3s. Whole body/camera fixed. One verified high-res squat already exists.
out=p/'fallback';out.mkdir(exist_ok=True)
for move in ['march','knee','heel-dig','shoulder-roll','side-step','heel-raise','arm-circle','torso-turn','heel-flick','weight-shift','forward-step','shoulder-rotate']:
 a=next(a for a in bpy.data.actions if a.name.startswith(move+'_'))
 rig.animation_data_clear();rig.animation_data_create().action=a
 target=out/move;target.mkdir(exist_ok=True)
 for f in range(1,55,2):
  s.frame_set(f);s.render.filepath=str(target/f'{(f-1)//2:03}.png')
  bpy.ops.render.render(write_still=True)
 print('CLIP_DONE',move,flush=True)
