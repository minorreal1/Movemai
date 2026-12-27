// A single cutaway lodge. Modules accumulate at fixed attachment points.
const ink='#322949',wall='#ffc78b',wood='#a55649',mint='#56bfad',red='#f15c54',sun='#ffe07a',glass='#a9ebff',snow='#fffaf0'
const group=(x,y,s)=>'<g transform="translate('+x+' '+y+')">'+s+'</g>'
const r=(x,y,w,h,c,k=3)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+k+'" fill="'+c+'"/>'
const dot=(x,y,d,c)=>'<circle cx="'+x+'" cy="'+y+'" r="'+d+'" fill="'+c+'"/>'
const p=(d,c)=>'<path d="'+d+'" fill="'+c+'"/>'
const row=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
const windowPane=(x,y)=>group(x,y,r(0,0,46,48,glass,8)+p('M23 0v48M0 24h46','none')+p('M4 4h38l-38 20Z','#e5f8ff'))
const pine=(x,y,k)=>group(x,y,'<g transform="scale('+k+')">'+r(-6,-22,12,24,wood)+p('M0-88L-32-15H32Z','#368a78')+p('M0-88L-21-44L-5-52L8-43L20-47Z',snow)+'</g>')
const plant=(x,y)=>group(x,y,dot(0,-22,12,mint)+r(-10,-14,20,14,red))
const bulbs=(x,y,n)=>group(x,y,row(n,i=>dot(i*22,0,6,[red,sun,glass][i%3])))
const bed=(x,y)=>group(x,y,r(0,0,72,22,red,7)+r(0,-11,23,16,snow,7)+r(25,-8,47,22,mint,7))
const shelves=(x,y)=>group(x,y,r(0,0,50,54,wood)+row(2,j=>row(5,i=>r(4+i*9,5+j*25,8,19,[red,sun,mint,glass][(i+j)%4],1))))
const roof=(x,y,w)=>group(x,y,p('M-8 0L'+w/2+' -50L'+(w+8)+' 0Z',red)+p('M-10 0L'+w/2+' -50L'+(w+10)+' 0','none'))
const room=(x,y,w,h)=>r(x,y,w,h,wood)+r(x+8,y+8,w-16,h-18,wall)
const flower=(x,y)=>group(x,y,r(-2,-16,4,16,mint)+dot(0,-19,8,red)+dot(0,-19,3,sun))
const parts=[
 ['ฐานบ้าน','Foundation',r(232,315,256,26,wood)+r(226,310,268,13,sun)],
 ['ห้องโถง','Main hall',room(242,210,236,100)],
 ['หลังคา','Gabled roof',roof(242,210,236)],
 ['ประตูโค้ง','Arched door',r(331,231,58,69,mint,17)+dot(377,268,4,sun)],
 ['หน้าต่างตะวันตก','West window',windowPane(265,227)],
 ['หน้าต่างตะวันออก','East window',windowPane(410,227)],
 ['ชานหน้า','Front porch',row(3,i=>r(322-i*10,313+i*10,76+i*20,10,wall))],
 ['กระถางดินเผา','Clay pots',plant(310,300)+plant(413,300)],
 ['โคมหน้าบ้าน','Porch lights',dot(320,244,7,sun)+dot(400,244,7,sun)],
 ['กันสาด','Awning',r(319,220,82,14,red)],
 ['ห้องนอน','Bedroom',room(112,222,130,100)],
 ['ชายคาไม้','West eaves',p('M96 222L127 194H242V222Z',mint)],
 ['เตียง','Day bed',bed(136,290)],
 ['ช่องแสง','Skylight',windowPane(133,235)],
 ['โคมไฟอ่านหนังสือ','Reading lamp',r(215,265,5,47,wood)+p('M209 250h17l8 21h-33Z',sun)],
 ['ห้องครัว','Kitchen',room(478,222,130,100)],
 ['หลังคาครัว','Kitchen roof',p('M478 194H590L622 222H478Z',mint)],
 ['เคาน์เตอร์','Counter',r(495,275,93,37,wood)+r(491,270,101,9,snow)],
 ['ชั้นเก็บจาน','Dish rack',r(500,256,85,7,wood)+row(4,i=>dot(512+i*19,246,9,[mint,glass,sun,snow][i]))],
 ['ตู้ครัว','Cabinets',row(3,i=>r(501+i*29,282,26,24,mint)+dot(514+i*29,288,2,sun))],
 ['ชั้นลอย','Loft',room(255,112,210,81)],
 ['หลังคาชั้นบน','Upper roof',roof(255,112,210)],
 ['ระเบียง','Balcony',r(248,191,224,12,wood)],
 ['บันได','Ladder',group(227,191,r(0,0,5,117,sun)+r(24,0,5,117,sun)+row(7,i=>r(3,7+i*16,23,5,wall)))],
 ['ห้องหนังสือ','Library',shelves(271,129)],
 ['โต๊ะเขียนหนังสือ','Desk',r(339,158,96,8,wood)+r(345,166,9,17,wood)+r(420,166,9,17,wood)],
 ['โคมโต๊ะ','Desk lamp',r(350,141,5,17,wood)+p('M341 145l6-16h12l6 16Z',sun)],
 ['กระจกกลม','Round window',dot(407,140,15,glass)+p('M392 140h30M407 125v30','none')],
 ['ราวระเบียง','Balustrade',row(12,i=>r(258+i*18,177,4,20,mint))+r(250,174,220,6,mint)],
 ['หน้าปัดนาฬิกา','Clock face',dot(360,91,16,snow)+p('M360 80v11l8 3','none')],
 ['ทางเดิน','Stepping stones',row(4,i=>r(332+(i%2)*14,347+i*17,46,12,'#d5cae1',5))],
 ['แปลงสวน','Garden beds',r(125,370,162,18,wood)+r(432,370,162,18,wood)],
 ['สวนดอกไม้','Flower border',row(7,i=>flower(137+i*23,370))],
 ['สวนสมุนไพร','Herb pots',row(5,i=>plant(452+i*30,370))],
 ['ต้นสน','Pines',pine(66,314,1.3)+pine(662,314,1.3)],
 ['รั้วไม้','Garden fence',row(5,i=>r(15+i*17,307,12,49,snow))+r(8,329,94,8,wall)],
 ['ประตูสวน','Garden gate',row(5,i=>r(628+i*17,307,12,49,snow))+r(620,329,94,8,wall)],
 ['เสาไฟ','Path lamps',row(2,i=>r(305+i*102,350,8,40,ink)+dot(309+i*102,347,11,sun))],
 ['บ่อน้ำ','Pond',r(22,375,91,38,glass,18)],
 ['บัว','Water lilies',dot(45,393,11,mint)+dot(76,397,8,mint)+dot(46,391,6,'#ffbdce')],
 ['เรือนกระจก','Conservatory',room(137,118,118,75)],
 ['หลังคากระจก','Glass canopy',roof(137,118,118).replace(red,glass)],
 ['หน้าต่างสวน','Garden glazing',r(149,130,94,45,glass)+p('M180 130v45M211 130v45','none')],
 ['สวนในบ้าน','Indoor garden',row(3,i=>plant(165+i*31,183))],
 ['ห้องดนตรี','Music room',room(465,118,118,75)],
 ['จั่วดนตรี','Studio gable',roof(465,118,118)],
 ['เปียโน','Piano',r(481,142,87,41,ink)+row(9,i=>r(484+i*9,156,9,17,snow,1))],
 ['โน้ตเพลง','Sheet music',r(506,128,35,24,snow)+p('M512 137h22m-22 6h22','none')],
 ['ปล่องไฟ','Chimney',r(418,45,24,48,wood)+r(413,39,34,11,snow)],
 ['ควันไฟ','Warm hearth',dot(429,26,8,snow)+dot(449,17,11,snow)],
 ['ห้องใต้หลังคา','Attic lights',dot(193,97,12,sun)+dot(523,96,12,sun)],
 ['แผงโซลาร์','Solar panels',p('M266 106l46-22 12 19Z','#4388bb')+p('M391 84l22 9v12h-24Z','#4388bb')],
 ['ไฟห้องนอน','Bedroom lights',bulbs(124,215,5)],
 ['ไฟห้องครัว','Kitchen lights',bulbs(502,215,5)],
 ['ระฆังประตู','Doorbell',r(348,243,24,15,sun)+dot(360,248,3,ink)],
 ['กระถางแขวน','Hanging baskets',plant(119,260)+plant(603,260)],
 ['ศาลานก','Bird feeder',r(638,362,6,50,wood)+r(622,355,38,25,sun)+roof(622,355,38).replace(' -50',' -18').replace(' -50',' -18')],
 ['สายธง','Pennants',row(9,i=>p('M'+(264+i*22)+' 202h18l-9 12Z',[mint,sun,red][i%3]))],
 ['ไฟห้องใต้หลังคา','Loft festival lights',bulbs(270,113,9)],
 ['ดาวยอดบ้าน','Lodge star',p('M360 15l6 16 18 2-14 12 5 18-15-10-15 10 5-18-14-12 18-2Z',sun)]
]
export const names=parts.map(p=>p.slice(0,2))
export function estate(level,lang='th',accent=mint){
 const n=Math.min(60,Math.max(1,Math.floor(level)))
 const art='<g stroke="'+ink+'" stroke-width="3" stroke-linejoin="round">'+r(3,303,714,129,'#daeeee',48)+parts.slice(0,n).map((part,i)=>'<g data-level="'+(i+1)+'">'+part[2]+'</g>').join('')+'</g>'
 return {box:'0 0 720 450',art:art.replaceAll(mint,/^#[0-9a-f]{6}$/i.test(accent)?accent:mint),name:names[n-1][lang==='en'?1:0]}
}
