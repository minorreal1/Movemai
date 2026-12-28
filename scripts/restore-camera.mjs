// Restore externally provided camera dependencies from an authorized, extracted v4.4 archive (same three files as v4.6).
import {readFile,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
const dir='public/relay/arcade/vendor/'
const {files}=JSON.parse(await readFile(dir+'manifest.json','utf8'))
const list={'public/island/pose.task':'59929e1d1ee95287735ddd833b19cf4ac46d29bc7afddbbf6753c459690d574a'}
for(const [path,item] of Object.entries(files))if(path.endsWith('.wasm'))list[dir+path]=item.sha256
for(const [path,digest] of Object.entries(list)){
 const bytes=await readFile(join(process.argv[2]||'.',path))
 if(createHash('sha256').update(bytes).digest('hex')!==digest)throw Error('Unexpected dependency '+path)
 if(process.argv[2])await writeFile(path,bytes)
 console.log('Verified',path)
}
