import {coatsFor,eyesFor} from './coats.mjs'
// Original 36-cell sprites. Whole-number runs keep the DOM small and the edges sharp.
const palette={k:'#402036',d:'#883650',o:'#f87935',r:'#f44349',y:'#ffc13b',w:'#fff0ba',p:'#ffadad',b:'#60cfff',u:'#475493',v:'#b28afe',g:'#80be4a',t:'#237b70',a:'#fffaf1'}
export const box=(x,y,w,h,c)=>'<path fill="'+(palette[c]||c)+'" d="M'+x+' '+y+'h'+w+'v'+h+'h-'+w+'Z"/>'
export const group=(x,y,art,cls='')=>'<g class="'+cls+'" transform="translate('+x+' '+y+')">'+art+'</g>'
export const svg=(view,art,cls='')=>'<svg class="'+cls+'" aria-hidden="true" shape-rendering="crispEdges" viewBox="'+view+'">'+art+'</svg>'
const layer=(cls,art)=>'<g class="'+cls+'">'+art+'</g>'
const pair=art=>art+'<g transform="translate(36 0) scale(-1 1)">'+art+'</g>'
const stitch=(rows,colors={})=>{
 const paths=new Map()
 rows.split('/').forEach((row,y)=>{
  for(const m of row.matchAll(/(.)\1*/g)){
   if(m[1]==='.')continue
   const c=colors[m[1]]||palette[m[1]]
   paths.set(c,(paths.get(c)||'')+'M'+m.index+' '+y+'h'+m[0].length+'v1h-'+m[0].length+'Z')
  }
 })
 return [...paths].map(([color,d])=>'<path fill="'+color+'" d="'+d+'"/>').join('')
}
const tiles={
 cap:'....kkkkkk.../..kkbbbbbbkk./.kbaabubbbubk/.kbabbuaabubk/.kbbbbuaabubk/kkkkkkkkkkkkk/kuuuuuuuk..../.kkkkkkk.....',
 beanie:'.....kwk...../....kwwwk..../...kkkwkkk.../..kvvvwvvvk../.kvvuvvvuvvk./.kvvuvvvuvvk./kpppppppppppk/kpvpvpvpvpvpk/.kkkkkkkkkkk.',
 blossom:'...kkk.../..kpppk../kkkpapkkk/kppwywppk/kpayyyapk/.kpwywpk./.kppkppk./..kk.kk..',
 beret:'......kk...../.....krk...../...kkkkrkkk../..krppprrrrk./.krprrrwwrrrk/krrrrrrrwrrrk/kddddddddddk./.kkkkkkkkkk..',
 sprout:'kkk.......kkk/kggkk...kkggk/.ktggk.kggtk./..kkktktkkk../....kktkk..../..kkyyyyykk../.kyywwyyyyyk./kyyyyyyyyyyyk/kttgggggggttk/.kkkkkkkkkkk.',
 crown:'......k....../k....kyk....k/kyk.kyyyk.kyk/kyykywwyykyyk/kyyoyyryyoyyk/.koyyrrryyok./.kywwyryyyyk./.kkkkkkkkkkk.',
 round:'.kkkkk.....kkkkk./ktttttk...ktttttk/kt...tkkkkkt...tk/kt...ttttttt...tk/kt...tk...kt...tk/ktttttk...ktttttk/.kkkkk.....kkkkk.',
 shades:'.kkkkk.....kkkkk./kyyyyyk...kyyyyyk/kyabbbykkkyabbbyk/kybabuuyyyybabuuk/kybuuuy...ybuuuyk/kyuuuuk...kyuuuuk/.kkkkk.....kkkkk.',
 visor:'kkkkkkkkkkkkkkkkk/kvvvvvaavvvvvaavk/kuuuuaauuuuuaauuk/.kuuuaauukuuaauk./..kkkkkk.kkkkkk..',
 bandana:'krrrrrrrrrrrk/.kdrrwrrrdkk./..krwrwrrrk../...krrrwrk.../....kdrrk..../.....krk...../......k......',
 scarf:'koooowooooook/kwoooooowowok/.kkkkkkkkkkk./..kowok....../..koook....../..kwwwk....../..kkkkk......',
 medal:'kbuk.....kubk/.kbuk...kubk./..kbuk.kubk../...kkkykkk.../....kywyk..../....kwwwk..../....kywyk..../.....kkk.....',
 bow:'kkk.....kkk/kyykk.kkwwk/kywoyyyowyk/kyyoowoooyk/kyykkokkwwk/kkk..k..kkk',
 ribbon:'kkk.....kkk/kvvkk.kkwvk/kvwuvvvuwvk/kvvuwuwuuvk/kvvkkukkvvk/kkkvk.kvkkk/..kvk.kvk../.kuuk.kuuk.',
 sailor:'kubk.....kbuk/kubwkk.kkwbuk/.kubuwkwubuk./..kbbrrrbbk../...kkrdrkk.../....krdrk..../....kkrkk....',
 lamp:'....kkkkk..../..kkprrrrkk../.krrwwrrwwrk./kwwrrrrrrrwwk/krrrrrrrrrrrk/.kkkkwwwkkkk./....kwwwk..../....kwwwk..../...kwwwwwk.../..koooooook../...kkkkkkk...',
 plant:'.kkk....kk../.kggk..kggk./..kggk.kgtk./...kgtkttk../kkk.kkktkkkk/kggkkktkgggk/.kggtttggtk./..kkkktkkk../.kwwwwwwwwk./.kroooooork./..krrowork../..kdrrrrdk../...kkkkkk...',
 pillow:'..kkkkkkkkk../.kvvvppvvvvk./kvvvvwwvvvuvk/kvvwwyywwvuvk/kvvvwyywvvuvk/kvvwvvvvwvuuk/.kuuuuuuuuuk./..kkkkkkkkk..',
 clock:'.kkk.....kkk./koyokkkkkoyok/kookowwwokook/.kkwwwwwwwkk./.kowwwkwwwok./.kwwwkkkkwwk./.kowwwwwwwok./..kwwwwwwwk../...koowook.../....kkkkk....',
 fish:'kkkkkkkkkkkkkkk/kwwwwwwwwwwwwwk/kbbbbaaabbbbabk/kbobbboooabbbbk/kboooowwokbbbgk/kbobbbooobbgtgk/kggbbbbbbggtgtk/kyyyyyyyyyyyyyk/kuuuuuuuuuuuuuk/kkkkkkkkkkkkkkk',
 cake:'......gg...../.....krrk..../....krprrk.../...kkrrrrkk../.kwwwwwwwwwk./.kwapwwpwwwk./.kpppppppppk./.kwwwwwwwwwk./.kprrrprrrpk./kwwwwwwwwwwwk/.kkkkkkkkkkk.',
 bath:'........kk.../.......kbak../...kk...kk.../..kabk....kk./...kk...kkabk/..kkkkkkkwkk./.kbbbaaabbbk./kwwwwwwwwwwwk/kuubbbbbbbukk/.kuuuuuuuuk../..kkkkkkkk...',
 nutrition:'...gg.yy.rr.../..roogyyrroy../.kwwwwwwwwwwk./.krrrrrrrrrrk./..krrwwwwrrk../...kddddddk.../....kkkkkk....',
 play:'..kkkk...kkkk../.kroyyk.kbwwbk./kyooyykkbuukubk/kyyooookbuk.kuk/kooyyyokbuk.kuk/.kyyyokkbuk.kuk/..kkkk.kkk..kkk',
 rest:'..kkkkk......../.kaaaawk......./.kwwwwwkkkppkk./krrrrrppppppprk/kpwwwpppppwwprk/krrrrrrrrrrrrrk/.kkkkkkkkkkkkk.'
}
const dyes=[{},{y:'#ff83c6',r:'#d32b73',o:'#fc6496',u:'#813275',b:'#ec7bc9',g:'#ffa369',v:'#ff739a',t:'#983260',p:'#ffbddd',w:'#fff3dd'},{r:'#504178',o:'#7962cb',y:'#7dcfff',u:'#26265f',b:'#6063aa',g:'#8374cf',v:'#6550a7',t:'#524497',p:'#a790f9',w:'#affafa'}]
function tile(id,variant=0){
 if(!Object.hasOwn(tiles,id))return ''
 const rows=tiles[id].split('/'),x=Math.floor(18-rows[0].length/2)
 const y=id==='blossom'?6:['shades','round','visor'].includes(id)?(id==='visor'?15:14):['bandana','scarf','sailor','medal','bow','ribbon'].includes(id)?24:12-rows.length
 return group(id==='blossom'?21:x,y,stitch(tiles[id],dyes[variant]),'wear-'+id)
}
export function icon(id,level=0){
 if(!Object.hasOwn(tiles,id))return ''
 const rows=tiles[id].split('/'),width=rows[0].length
 const bars=level?box(0,rows.length,width,1,'k')+box(0,rows.length,Math.ceil(width*level/8),1,'y'):''
 return svg('-1 -1 '+(width+2)+' '+(rows.length+2),stitch(tiles[id])+bars)
}
export function pixelPet(id,s,charm,items=[]){
 const {f,h,w,m,pattern}=coatsFor(id)[s.coat]
 const colors={f,h,w,m,k:'#261f23'}
 const capy=id==='capybara',monkey=id==='monkey',turtle=id==='turtle'
 const bird=['cockatiel','budgie'].includes(id),cat=['british','tabby'].includes(id),ham=id==='hamster',lop=id==='lop'
 const art=(x,y,rows,custom)=>group(x,y,stitch(rows,custom?{...colors,...custom}:colors))
 const darkEar=['points','broken','pied'].includes(pattern)&&!bird
 const earCell=(x,y,rows)=>art(x,y,rows,darkEar?{f:m}:null)
 const ear=capy?earCell(7,6,'.kkkk./kffffk/kfhhhk/khhhhk/.khhk./..kk..'):
 monkey?earCell(1,12,'..kkkkk../.kfffffk./kfwwwwwfk/kwwhhhwwk/kwwhhhwwk/kwwhhhwwk/kfwwwwwfk/.kfffffk./..kkkkk..'):
 id==='milo'?earCell(2,9,'..kkkkkk./.kfffffhk/kfffhhhhh/kffhhhhhh/kfhhhhhhh/khhhhhhhh/khhhhhhk./.khhhhhk./.khhhhk../..kkkk...'):
 lop?earCell(0,8,'....kkkkkk/...kfffffhk/..kfffffhk./.kfpppfhk../kfppppfhk../kfppppfhk../kfppppfhk../kfppppfhk../kfpppfhk.../kfpppfhk.../kfpppfhk.../kfppffhk.../.kfffhk..../..kkkk.....'):
 ham?earCell(5,7,'..kkkkk../.kfffffk./kfpppppfk/kfpppppfk/kfpppppfk/.khhhhhk./..kkkkk..'):
 earCell(5,5,'kk......../kfk......./kffkk...../kfppfkk.../kfpppffkk./kfppppffhk/kfppppfhk./kffffffhk./khhhhhhk..')
 const crest=art(13,2,'.kkk...../.kwwk.kkk/..kwwkwwk/..kwwwwkk/..kwwwk../..kwwwk../...kwwk../...kwwwk.')
 const tail=monkey?art(22,20,'.......kkkk../......kffffk./.....kfkkkffk/.....kfk.kfhk/.....kffkkfhk/......kk.kfhk/.........kfhk/........kffhk/.......kffhk./kkkkkkkffhhk./kfffffffhhk../khhhhhhhhk.../.kkkkkkkk....'):
 bird?art(24,24,'kkk....../khhkk..../khhhhkk../.khhffhk./..khhhfhk/...kkhhhk/.....kkk.'):lop?art(23,26,'..kkk../.kaawk./kaaaawk/kwaawwk/.kwwwk./..kkk..'):
 cat&&pattern!=='tabby'?art(22,21,'.......kkk../......kffhk./......kffhk./......kffhk./......kffhk./.....kffhk../....kffhk.../kkkkffhk..../kffffhk...../khhhhk....../.kkkk.......',pattern==='calico'?{f:'#343338'}:null):
 cat?art(22,21,'.......kkk../......kffhk./......kffhk./......khhhk./......kffhk./.....kffhk../....khhhk.../kkkkffhk..../kffffhk...../khhhhk....../.kkkk.......'):
 art(22,22,'......kkk.../.....kwwwk../.....kaawk../....kfffhk../...kfffhk.../kkkfffhk..../kffffhk...../khhhhk....../.kkkk.......')
 const shell=turtle&&pair(art(1,15,'..........kkkkkkk/.......kkkhhhhhhh/......khhhhhhhhhh/....kkhhmmmmmmmmm/...khhmhhhhhhhhhh/..khhhhmhhhhhhhhh/..khhhhmhhhhhhhhh/.khhhhmhhhhhhhhhh/.khhhhmhhhhhhhhhh/khhhmmhhhhhhhhhhh/kmmmhmmmmmmmmmmmm/khhhhhhwkkwwwwwww/.kkkkkkwwkwwwwwww/....kkwwwkwwwwwww/......kkwwkkkkkkk/........kkwwwwwww/..........kkkkkkk',{m:pattern==='bands'?'#211b15':w}))
 const shellDetail=pattern==='spots'?pair(art(3,20,'..ww/..ww/.....w/ww/ww')):
  pattern==='bands'?pair(art(4,20,'.kk/.kk/.kk/kk/kk/kk')):''
 const torso=turtle?shell+shellDetail:ham?pair(art(9,22,'..kkkkkkk/.kfffffff/kfffwaaaa/kffwaaaaa/khfwaaaaa/khfwwaaaa/.khwwwwww/..khhhhhh/...kkkkkk')):
 bird?pair(art(10,22,'.kkkkkkk/kfffffff/kfffffff/kfffffff/khffffff/.khfffff/.khhffff/..khhhhh/...kkkkk')):
 pair(art(8,22,'..kkkkkkkk/.kffffffff/kfffffwwww/kffffwwwww/kffffwwwww/khfffwwwww/khfffwwwww/.khfffffff/..khhhhhhh/...kkkkkkk'))
 const paws=turtle?pair(art(5,27,'.kkkkk./kfffffk/kffhfhk/kwhwhwk/.kkkkk.')):
 capy?pair(art(9,29,'.kkkkk./kfffffk/kfffffk/khhhhhk/khkhkhk/.kkkkk.')):
 pair(art(ham?10:9,ham?29:30,bird?'..kkk../.koyok./kooyook/kkkkkkk':'..kkk../.kwwwk./kwwwwwk/kwhwhwk/.kkkkk.',bird?{o:'#997961',y:'#cdb49b'}:null))
 const arm=capy?pair(art(9,25,'kkfffk./kffffk./khfffk./.khhk../..kk...')):
 turtle?pair(art(9,26,'.kkkk./kffffk/kfhffk/kffhhk/khhhhkk/kwhwhwk/.kkkkk.')):
 monkey?pair(art(7,24,'.kkkk../kffffk./kffhhk./kffhkk./.kffhhk/..kwwwk/..kwhwk/...kkk.')):
 ham?art(15,24,'..kk../.kyok./kywyok/kyyyok/.kook./..kk..')+pair(art(11,25,'..kkk./.kwwwk/khwppk/.kkkk.')):
 bird?pair(art(8,24,pattern==='pearl'?'.kkkk../khwfwk./khfwfhk/kwfwfwk/khwfhk./.khwk../..kk...':pattern==='bars'?'.kkkk../khfffk./kfhhffk/khffhhk/kfhhfk./.khhk../..kk...':'.kkkk../khfffk./khhaafk/khhhaak/khhhak./.khhk../..kk...')):
 pair(art(lop?11:9,25,lop?'.kkk../kfffk./khffk./kwwwk./kwpwk./.kkk..':'kkfffk./kffffk./khwwwk./.kwwk../..kk...'))
 const bib=pattern==='band'?art(11,25,'aaaaaaaaaaaaaa/aaaaaaaaaaaaaa/aaaaaaaaaaaaaa'):
  pattern==='calico'?art(9,25,'mmm/mmmm/mmm/mm')+art(23,26,'hhh/hhh/hh'):
  pattern==='pied'?art(10,25,'mmm/mmmm/mmmmm/mmmm/mmm'):''
 const face=turtle?pair(art(7,9,'.....kkkkkk/...kkffffff/..kffffffff/.kfffffffff/kffffffffff/kffffffffff/kffffffffff/kffffffffff/kffffffffff/kffffffffff/khfffffffff/.khwwwwwwww/..kwwwwwwww/...kkwwwwww/.....kkkkkk')):
 capy?pair(art(5,8,'....kkkkkkkkk/..kkfffffffff/.kfffffffffff/.kfffffffffff/kffffffffffff/kffffffffffff/kffffffffffff/kffffffffffff/kffffffffffff/kffffffffffff/kffffffffffff/kffffffffffff/khfffffffffff/khfffffffffff/.khffffffffff/..khhhhhhhhhh/...kkkkkkkkkk')):
 pair(art(5,8,'......kkkkkkk/....kkwffffff/...kwwfffffff/..kwfffffffff/.kwffffffffff/.kfffffffffff/kffffffffffff/kffffffffffff/kffffffffffff/kffffffffffff/kffffffffffff/kffffffffffff/kffffffffffff/.khffffffffff/..khhffffffff/...kkhhhhhhhh/.....kkkkkkkk',bird?{f:w}:null))
 const mask=monkey?pair(art(8,12,'...wwww.../..wwwwww../.wwwwwwww./wwwwwwwwww/wwwwwwwwww/wwwwwwwwww/.wwwwwwwww/..wwwwwwww/...wwwwwww/..wwwwwwww/...wwwwwww')):
 capy?pair(art(10,17,'....hhhh/..hhhhhh/.hhhhhhh/hhhhhhhh/hhhhhhhh/hhhhhhhh/.hhhhhhh/..hhhhhh')):
 bird||turtle?'':pair(art(6,18,ham||lop?'..wwwwwwwwww/.wwwwwwwwwww/.wwwwwwwwwww/..wwwwwwwwww/...wwwwwwwww/.....wwwwwww':'.........www/.......wwwww/......wwwwww/.....wwwwwww/....wwwwwwww/.....wwwwwww'))
 // Asymmetric patches and paired markings sit beneath eyes and glasses.
 const patch=()=>art(7,9,'....mmmmm/..mmmmmmm/.mmmmmmm/.mmmmmm/mmmmmm/mmmmm/mmmmmm/mmmmmm/mmmmm/mmmm/mmm/mm')
 const markings=pattern==='tabby'?pair(art(7,9,'......hh..h/......hhh.h/.......hhhh/........hh./hh........./hhhh......./.........../hh........./hhh......../.........../hhh......../hh.........')):
  pattern==='calico'?patch()+art(20,9,'hhhhhh/hhhhhhhh/.hhhhhhh/..hhhhhh/...hhhhhh/....hhhhh/....hhhhh/.....hhhh/......hhh/.......hh'):
  pattern==='blaze'?pair(art(14,9,'...w/...w/..ww/..ww/..ww/.www/.www/wwww/wwww/wwww')):
  pattern==='pied'?patch():
  pattern==='broken'?pair(art(8,12,'...mmm/.mmmmmm/mmmmmmmm/mmmmmmmm/mmmmmmmm/.mmmmmm/..mmmm'))+art(16,18,'.mm./mmmm'):
  pattern==='points'?pair(art(7,14,'hh/hhh/hhh/hhhh/hhh/..hhh/...hhhhhhhh/....hhhhhhh/.....hhhhhh/......hhhhh')):
  pattern==='ring'?pair(art(10,14,'.wwww./wwwwww/wwwwww/wwwwww/wwwwww/.wwww.')):
  ['flash','band'].includes(pattern)?pair(art(7,15,'h../hh./hhh/.hh/..h')):
  pattern==='bars'?pair(art(7,12,'.hhh/..../hhh./..../hh..')):
  pattern==='coarse'?pair(art(8,11,'..w..w/.w..w./....../....../....../....../h..../.hh..')):
  pattern==='cap'?pair(art(10,10,'..hhhhhh/.hhhhhhh/hh.....h/.......h')):
  pattern==='spots'?pair(art(9,13,'ww....ww/ww....ww/......../......../ww....../ww......')):
  pattern==='lines'?pair(art(9,13,'wwwww/...../ww.../...../ww.../..ww.')):
  turtle?pair(art(8,15,'mmm/mmm/..w/...ww',{m:m===h?w:m})):''
 const cheeks=ham?pair(art(3,17,'..kk../.kwwww/kwwwww/kwpppw/kwpppw/.kwwww/..kkww/....kk')):
  id==='cockatiel'&&pattern!=='whiteface'?pair(art(7,18,'.oo./oooo/orro/.oo.')):''
 const iris=eyesFor(id)[s.iris].color
 // Species-specific profiles inside the existing eyewear sockets.
 const eye=(cat?['.kk./kaik/kiik/kiik/.kk.','..../.kk./kiik/k..k','..../kkkk/kiik/.kk.']:
  capy?['.kk./kaik/.kk.','..../kiik/.kk.','..../.kk./kiik']:
  ham||bird||turtle?['.kk./kaik/kiik/.kk.','..../.kk./kiik','..../.kk./kaik/.kk.']:
  lop?['.kk./kaik/kkik/kiik/.kk.','..../.kk./kiik/k..k','.kk./kaik/kiik/.kk.']:
  ['.kk./kaak/kkik/kiik/.kk.','..../.kk./kiik/k..k','..../.kk./kaik/kiik/.kk.'])[s.gaze]
 const eyes=[11,21].map(x=>group(x,15,stitch(eye,{i:iris,k:'#171418'}))).join('')
 const brow=pattern==='tan'?pair(art(10,13,'.www/..ww')):''
 const whiskers=cat?pair(art(3,18,'kkk./...k/..kk/kk..')):lop?art(17,22,'aa/ww'):''
 const cheeksLight=id==='budgie'?pair(art(8,19,'hh./..h')):''
 const ears=turtle?'':bird?(id==='cockatiel'?layer('px-crest',crest):''):pair(layer('px-ear',ear))
 const smile=capy?art(14,19,'kk....kk/.k....k./...kk.../..k..k..'):
 monkey?art(14,18,'..k..k../......../k......k/.kkkkkk.'):
 turtle?art(14,18,'..k..k../......../.k....k./..kkkk..'):
 bird?art(15,18,'.kkkk./kyyyyk/.koook/..kok./...k..',id==='cockatiel'?{o:'#84736a',y:'#cec1ab'}:null):art(15,19,cat||lop?'.kppk./..kk../k.kk.k/.k..k.':'.kkkk./..kk../k.kk.k/.krrk./..rr..')
 const gear=items.map(key=>tile(key,s.variant)).join('')
 const eyelid=pair(art(11,17,'k..k/.kk.'))
 const head=ears+face+mask+markings+brow+cheeks+cheeksLight+whiskers+
  layer('px-eyes',eyes)+'<g class="px-sleep" display="none">'+eyelid+'</g>'+smile+gear
 return svg('0 0 36 36',layer('px-tail',ham||turtle||capy?'':tail)+torso+bib+layer('px-arm',arm)+paws+layer('px-head',head)+group(27,1,charm,'px-charm'),'pixel-pet px-'+id+' mood-'+s.mood)
}
