"""Restore exact local-only vendor/assets for the retained camera lab, never the public site."""
import hashlib, json, pathlib, sys, zipfile
root = pathlib.Path(__file__).resolve().parent / 'dist'
manifest = json.loads((root/'vendor/manifest.json').read_text())
pose = json.loads((root/'vendor/pose-manifest.json').read_text())
files = dict(manifest['files']); files['pose_landmarker_lite.task'] = {'bytes': pose['bytes'], 'sha256': pose['sha256']}
if len(sys.argv)!=2: raise SystemExit('Usage: python prepare-local.py <authorized-private-arcade.zip>')
with zipfile.ZipFile(sys.argv[1]) as z:
    checked = []
    for name, spec in files.items():
        data=z.read('dist/vendor/'+name)
        if len(data)!=spec['bytes'] or hashlib.sha256(data).hexdigest()!=spec['sha256']: raise SystemExit('Integrity mismatch: '+name)
        checked.append((root/'vendor'/name, data))
    for dest, data in checked:
        dest.parent.mkdir(parents=True,exist_ok=True); dest.write_bytes(data)
print('Restored nine verified local files. Serve dist on localhost only.')
