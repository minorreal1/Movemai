"""Encode 13 silent, web-ready motion studies at their actual rendered cadence."""
import argparse,subprocess,json,hashlib,time
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];FPS=24
TIMES={'march':1.8,'knee':2.8,'heel-dig':2.4,'shoulder-roll':3.0,'squat':4.0,'side-step':2.8,'heel-raise':3.5,'arm-circle':2.8,'torso-turn':3.6,'heel-flick':2.0,'weight-shift':3.5,'forward-step':3.0,'shoulder-rotate':3.2}
PEAK={m:.25 for m in TIMES};PEAK.update({'squat':.5,'heel-raise':.5,'arm-circle':.14,'shoulder-rotate':.5,'shoulder-roll':.18})
parser=argparse.ArgumentParser();parser.add_argument('frames',type=Path);parser.add_argument('--only');parser.add_argument('--verify-only',action='store_true');a=parser.parse_args()
def hashfile(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def paths(move):
 base=ROOT/'dist/relay'
 return (base/'art/squat.mp4',base/'art/squat-poster.webp') if move=='squat' else (base/'warmup-v2/motions'/f'{move}.mp4',base/'warmup-v2/motions'/f'{move}.webp')
def run(cmd):subprocess.run(cmd,check=True,stdout=subprocess.DEVNULL)
def probe(p):
 data=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_entries','stream=codec_type,codec_name,width,height,r_frame_rate,nb_frames,pix_fmt:format=duration','-of','json',str(p)]))
 assert len(data['streams'])==1 and data['streams'][0]['codec_type']=='video',f'Unexpected audio or other stream at {p}'
 s=data['streams'][0];assert s['codec_name']=='h264' and (s['width'],s['height'])==(720,720) and s['r_frame_rate']=='24/1'
 return s,float(data['format']['duration'])
manifest={}
for move,seconds in TIMES.items():
 if a.only and move!=a.only:continue
 n=round(seconds*FPS);folder=a.frames/move;dst,poster=paths(move)
 if not a.verify_only:
  assert all((folder/f'{i:03}.png').is_file() for i in range(n)),f'Missing rendered frame {move}'
  dst.parent.mkdir(parents=True,exist_ok=True)
  run(['ffmpeg','-hide_banner','-loglevel','error','-y','-framerate',str(FPS),'-i',str(folder/'%03d.png'),'-frames:v',str(n),'-c:v','libx264','-preset','medium','-crf','17','-pix_fmt','yuv420p','-movflags','+faststart','-an','-threads','2',str(dst)])
  run(['ffmpeg','-hide_banner','-loglevel','error','-y','-i',str(folder/f'{round(n*PEAK[move]):03}.png'),'-frames:v','1','-c:v','libwebp','-quality','91',str(poster)])
 s,d=probe(dst);assert int(s['nb_frames'])==n and abs(d-n/FPS)<.002
 manifest[move]={'width':720,'height':720,'fps':24,'frames':n,'durationSeconds':round(n/FPS,6),'silent':True,'video':str(dst.relative_to(ROOT/'dist')),'poster':str(poster.relative_to(ROOT/'dist')),'videoSha256':hashfile(dst),'posterSha256':hashfile(poster)}
 print('VIDEO_READY',move,n,round(d,3),dst.stat().st_size,flush=True)
if not a.only:
 p=ROOT/'dist/relay/warmup-v2/motion-render-manifest.json';p.write_text(json.dumps({'format':'studio-athlete-v2','source':'MIT Rocketbox skeletal study (not clinical instruction)','clips':manifest},indent=2)+'\n')
