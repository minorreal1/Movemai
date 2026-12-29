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
const fur={
 milo:['#ef953f','#a64a2d'],british:['#a19cbb','#665675'],lop:['#fff0db','#dc9b98'],hamster:['#ffbf62','#d67939'],cockatiel:['#ffdf63','#9783a6'],
 corgi:['#ffae55','#b75d40'],shiba:['#c76327','#86332c'],tabby:['#b9896d','#734748'],fox:['#f86634','#9a312e'],budgie:['#94e388','#408e98']
}
export function pixelPet(id,s,coat,charm,items=[]){
 if(!Object.hasOwn(fur,id))id='milo'
 const [natural,h]=fur[id],f=coat||natural, colors={f,h}
 const bird=['cockatiel','budgie'].includes(id),cat=['british','tabby'].includes(id),ham=id==='hamster',lop=id==='lop'
 const art=(x,y,rows)=>group(x,y,stitch(rows,colors))
 const ear=id==='milo'?art(2,9,'..kkkkkk./.koffffhk/kfffhhhhh/kffhhhhhh/kfhhhhhhh/khhhhhhhh/khhhhhhk./.khhhhhk./.khhhhk../..kkkk...'):
 lop?art(0,8,'....kkkkkk/...kfffffhk/..kfffffhk./.kfpppfhk../kfppppfhk../kfppppfhk../kfppppfhk../kfppppfhk../kfpppfhk.../kfpppfhk.../kfpppfhk.../kfppffhk.../.kfffhk..../..kkkk.....'):
 ham?art(5,7,'..kkkkk../.kfffffk./kfpppppfk/kfpppppfk/kfpppppfk/.khhhhhk./..kkkkk..'):
 art(5,5,'kk......../kfk......./kffkk...../kfppfkk.../kfpppffkk./kfppppffhk/kfppppfhk./kffffffhk./khhhhhhk..')
 const crest=art(13,2,'.kkk...../.kywk.kkk/..kywkyyk/..kyyyykk/..kyyyk../..kyyyk../...kyyk../...kyyyk.')
 const tail=bird?art(24,24,'kkk....../khhkk..../khhhhkk../.khhuuhk./..khhhuhk/...kkhhhk/.....kkk.'):lop?art(23,26,'..kkk../.kaawk./kaaaawk/kwaawwk/.kwwwk./..kkk..'):
 cat?art(22,21,'.......kkk../......kffhk./......kffhk./......khhhk./......kffhk./.....kffhk../....khhhk.../kkkkffhk..../kffffhk...../khhhhk....../.kkkk.......'):
 art(22,22,'......kkk.../.....kwwwk../.....kaawk../....kfffhk../...kfffhk.../kkkfffhk..../kffffhk...../khhhhk....../.kkkk.......')
 const torso=ham?pair(art(9,22,'..kkkkkkk/.kfffffff/kfffwaaaa/kffwaaaaa/khfwaaaaa/khfwwaaaa/.khwwwwww/..khhhhhh/...kkkkkk')):
 bird?pair(art(10,22,'.kkkkkkk/kfffffff/kwwfffff/kwwwwfff/khawwwww/.khawwww/.khhwwww/..khhhhh/...kkkkk')):
 pair(art(8,22,'..kkkkkkkk/.kffffffff/kfffffwwww/kffffwwwww/kffffwwwww/khfffwwwww/khfffwwwww/.khfffffff/..khhhhhhh/...kkkkkkk'))
 const paws=pair(art(ham?10:9,ham?29:30,bird?'..kkk../.koyok./kooyook/kkkkkkk':'..kkk../.kwwwk./kwwwwwk/kwhwhwk/.kkkkk.'))
 const arm=ham?art(15,24,'..kk../.kyok./kywyok/kyyyok/.kook./..kk..')+pair(art(11,25,'..kkk./.kwwwk/khwppk/.kkkk.')):
 bird?pair(art(8,24,'.kkkk../khwwwk./khhawhk/khhhwhk/kuuhhk./.kuuk../..kk...')):
 pair(art(lop?11:9,25,lop?'.kkk../kfffk./khffk./kwwwk./kwpwk./.kkk..':'kkfffk./kffffk./khwwwk./.kwwk../..kk...'))
 const face=pair(art(5,8,'......kkkkkkk/....kkwffffff/...kwwfffffff/..kwfffffffff/.kwffffffffff/.kfffffffffff/kffffffffffff/kffffffffffff/kffffffffffff/kffffffffffff/kffffffffffff/kffffffffffff/kffffffffffff/.khffffffffff/..khhffffffff/...kkhhhhhhhh/.....kkkkkkkk'))
 const mask=bird?'':pair(art(6,18,ham||lop?'..wwwwwwwwww/.wwwwwwwwwww/.wwwwwwwwwww/..wwwwwwwwww/...wwwwwwwww/.....wwwwwww':'.........www/.......wwwww/......wwwwww/.....wwwwwww/....wwwwwwww/.....wwwwwww'))
 const stripes=cat?pair(art(7,9,'.......hh.h/.......hh.h/.......hh../.........../hh........./.........../h..........')):id==='milo'||id==='corgi'?pair(art(14,9,'...w/...w/..ww/..ww/..ww/.www/.www/wwww/wwww/wwww')):''
 const cheeks=pair(ham?art(3,17,'..kk../.kwwww/kwwwww/kwpppw/kwpppw/.kwwww/..kkww/....kk'):bird?art(7,18,'.oo./oooo/orro/.oo.'):art(7,19,'pppp/.pp.'))
 const iris=['#392036','#f9b831','#51bffb','#42d6a2'][s.iris]
 // Highlights face the window. Keep the same clear zone for every pair of glasses.
 const eye=['.kk./kaak/kkik/kiia/.kk.','..../.kk./kiik/k..k','..y../.yiy./yyayy/.yiy./..y..'][s.gaze]
 const eyes=[11,21].map(x=>group(x,15,stitch(eye,{i:iris}))).join('')
 const brow=cat?pair(art(10,13,'www.')):bird?'':pair(art(11,13,'.ww.'))
 const whiskers=cat?pair(art(3,18,'kkk./...k/..kk/kk..')):lop?art(17,22,'aa/ww'):''
 const cheeksLight=bird?pair(art(7,16,'..ww/.www')):ham?'':pair(art(8,19,'aa'))
 const ears=bird?(id==='cockatiel'?layer('px-crest',crest):''):pair(layer('px-ear',ear))
 const smile=bird?art(15,18,'.kkkk./kyyyyk/.koook/..kok./...k..'):art(15,19,cat||lop?'.kppk./..kk../k.kk.k/.k..k.':'.kkkk./..kk../k.kk.k/.krrk./..rr..')
 const gear=items.map(key=>tile(key,s.variant)).join('')
 const eyelid=pair(art(11,17,'k..k/.kk.'))
 const head=ears+face+mask+stripes+brow+cheeks+cheeksLight+whiskers+
  layer('px-eyes',eyes)+'<g class="px-sleep" display="none">'+eyelid+'</g>'+smile+gear
 return svg('0 0 36 36',layer('px-tail',ham?'':tail)+torso+layer('px-arm',arm)+paws+layer('px-head',head)+group(27,1,charm,'px-charm'),'pixel-pet px-'+id+' mood-'+s.mood)
}
