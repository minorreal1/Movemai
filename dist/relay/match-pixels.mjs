// Original 12 × 12 sprites. Only these constant pixels enter the SVG.
const ink = {
 '#':'#281d40', w:'#fffbee', s:'#adaad3', o:'#ff862a', r:'#ee4140',
 y:'#ffd441', b:'#2981d9', c:'#5edbec', g:'#42ab76', l:'#b7e347',
 p:'#ff9780', v:'#8145cf', t:'#97433b'
}
const art = {
 basketball: [
  '....####....','..##oo#o##..','.#y#oo#o#o#.','#oy#oo#o#oo#',
  '#o#ooo#oo#o#','############','#o#ooo#oo#o#','#o#ooo#oo#r#',
  '#oo#oo#o#rr#','.#o#oo#o#r#.','..##rr#r##..','....####....'
 ],
 football: [
  '....####....','..###ww###..','.#ww#ww#ww#.','#www####www#',
  '##ww####ww##','###w####w###','##wws##www##','#swww##wwws#',
  '#sww#ww#wws#','.###swws###.','..##ssss##..','....####....'
 ],
 running: [
  '.......###..','......#ppp#.','......#pop#.','...#######..',
  '..#pp#rr#.##','.#p##rrr##p#','..#.#rr#pp#.','...#bbb####.',
  '###b##b#....','#p##..#b#...','.#.....#pp##','........###.'
 ],
 fitness: [
  '............','..##....##..','.#cb#..#cb#.','##cb####cb##',
  '#bcb#ss#bcb#','#bcb#ww#bcb#','#bbb#ss#bbb#','#bbb####bbb#',
  '##bb#..#bb##','..##....##..','............','............'
 ],
 badminton: [
  '..##.##.##..','.#ww#ww#ww#.','#wws#ww#sww#','#wws#ww#sww#',
  '.#ws#ww#sw#.','.#ww#ww#ww#.','..#w#ww#w#..','..#ssssss#..',
  '...######...','...#rrrr#...','...#wyyo#...','....####....'
 ],
 tennis: [
  '....####....','..##lwwl##..','.#lllwlllw#.','#wlllwllwll#',
  '#wwllwllwll#','#lwwwwlwwlg#','#llllwwlllg#','#glllwwllgg#',
  '#ggllwwllgg#','.#ggwlwwgg#.','..##wggw##..','....####....'
 ],
 swimming: [
  '....###.....','...#roo#....','..#o##po#...','.#o#..##.##.',
  '..#o#...#by#','...#o###ppp#','..#oooo####.','##c##cc##cc#',
  'cbbccbbccbb#','.##bb##bb##.','ccbccbbccbbc','bb.bb..bb.bb'
 ],
 volleyball: [
  '....####....','..##yyyw##..','.#bb#yy#ww#.','#wwbb##wwwb#',
  '#ywwb#wbbbb#','#yyw#bbwwwy#','#byw#wwyyyy#','#by#y#######',
  '#w#yyyywbbb#','.#bbwwwwwb#.','..##bbbb##..','....####....'
 ],
 'table tennis': [
  '....####....','...#prrr#...','..#prrrrr#..','..#prrrrt#..',
  '..#rrrrrt#..','..#rrrrt#...','...#ttt#..##','...####.#ww#',
  '..#o#...#ss#','.#y#......##','#o#.........','.#..........'
 ],
 'field hockey': [
  '.........##.','........#o#.','........#y#.','.......#o#..',
  '.......#r#..','......#r#...','.###..#w#...','#www##w#....',
  '#sswwws#.##.','.######.#bb#','........####','............'
 ],
 'sepak takraw': [
  '....####....','..##yooy##..','.#oy#yy#yo#.','#yooyooyy#y#',
  '#yo###o##yo#','#oyoy##oyo##','##oy#yy##oo#','#yo##yo##yo#',
  '#oyoyooyyyo#','.#oy#yy#yo#.','..##ooyo##..','....####....'
 ],
 petanque: [
  '............','......####..','.....#wcbs#.','....#wccbbs#',
  '..####bbscb#','.#wwws#ssbb#','#wsssss#ss#.','#ssssvv###..',
  '#ssvvsv#.##.','#svvsvv##oo#','.#vvvv#.####','..####......'
 ],
 skateboarding: [
  '............','.........###','........#yc#','.......#yc#.',
  '......#yc##.','.....#yc#r#.','....#yc###..','...#yc#.....',
  '..#yc##.....','.#yc#r#.....','#yc###......','###.........'
 ],
 cycling: [
  '.......##...','......#r#...','..###..#....','...#..##....',
  '...####.#...','..#.#.#..#..','.###.#..###.','#c#c####c#c#',
  '#c#c#..#c#c#','#ccc#..#ccc#','.###....###.','............'
 ],
 'enter-code': [
  '......####..','.....#wwww#.','.....#w##w#.','..#..#w##w#.',
  '..##.#w##w#.','##cg##w##w#.','#ccggg###w#.','##cg##w##w#.',
  '..##.#w##w#.','..#..#wwww#.','......####..','............'
 ],
 'new-party': [
  '....####....','...#wwww#...','...#wcbb#...','####wcbb####',
  '#wwwwcbbwww#','#wccccccccb#','#wbbbbbbbbb#','####wcbb####',
  '...#wcbb#...','...#wbbb#...','...#bbbb#...','....####....'
 ],
 mine: [
  '....####....','...#wppo#...','...#pppo#...','.##.#oo#.##.',
  '#wp######wp#','#po#cccc#po#','.##wcbbbw##.','##r#cbbb#rr#',
  '#rr#bvvv#rt#','#tt#vvvv#tt#','####vvvv####','...######...'
 ]
}
const aliases = {walking:'running',cardio:'running',weights:'fitness',futsal:'football'}
const sprites = new Map()
export function pixelIcon(key){
 const name=aliases[key]||key
 if(!Object.hasOwn(art,name))return ''
 if(sprites.has(name))return sprites.get(name)
 const paths={}
 art[name].forEach((row,y)=>{
  for(let x=0;x<row.length;){
   const color=row[x],start=x
   while(row[x]===color)x++
   if(color!=='.')paths[color]=(paths[color]||'')+'M'+start+' '+y+'h'+(x-start)+'v1H'+start+'Z'
  }
 })
 const body=Object.entries(paths).map(([color,d])=>'<path fill="'+ink[color]+'" d="'+d+'"/>').join('')
 const svg='<svg class="sport-pixel" aria-hidden="true" viewBox="0 0 12 12" shape-rendering="crispEdges">'+body+'</svg>'
 sprites.set(name,svg)
 return svg
}

