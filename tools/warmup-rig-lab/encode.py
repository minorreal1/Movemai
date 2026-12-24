import pathlib,subprocess,time,sys,shutil
p=pathlib.Path(__file__).resolve().parent;dst=p/'preview/relay/warmup-v2/motions';dst.mkdir(exist_ok=True)
names=['march','knee','heel-dig','shoulder-roll','side-step','heel-raise','arm-circle','torso-turn','heel-flick','weight-shift','forward-step','shoulder-rotate']
until=time.monotonic()+1000
for move in names:
 frames=p/'fallback'/move
 while len(list(frames.glob('*.png')))<27:
  if time.monotonic()>until:sys.exit('render timeout '+move)
  time.sleep(2)
 time.sleep(.25)
 subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-framerate','9','-i',str(frames/'%03d.png'),'-vf','hqdn3d=2:1.5:3:2.25','-c:v','libx264','-preset','fast','-crf','19','-pix_fmt','yuv420p','-movflags','+faststart','-an',str(dst/(move+'.mp4'))],check=True)
 subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-i',str(frames/'006.png'),'-vf','hqdn3d=2:1.5:3:2.25','-c:v','libwebp','-quality','88','-frames:v','1',str(dst/(move+'.webp'))],check=True)
 print('VIDEO_READY',move,(dst/(move+'.mp4')).stat().st_size,flush=True)
