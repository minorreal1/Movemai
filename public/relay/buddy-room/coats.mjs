// Version-1 coat/iris slots stay intact. Resolve to natural colors only when
// drawing, so rollback and old saves use precisely the same numeric IDs.
const coat=(th,en,f,h,w,pattern='solid',m=h)=>({label:[th,en],f,h,w,pattern,m})
const cream='#fff1d3', white='#fffdf6', black='#343338'
const dog=[
 coat('ทองแสกขาว','Golden blaze','#e99841','#9f502b',cream,'blaze'),
 coat('แดงอกขาว','Red & white','#ca602e','#823719',cream,'bib'),
 coat('ขาวปนน้ำตาล','Brown pied',white,'#b99874',white,'pied','#945233'),
 coat('ดำแต้มแทน','Black & tan',black,'#232125','#d29859','tan'),
 coat('เทาแสกขาว','Grey blaze','#93999c','#4e5762',white,'blaze')]
const cat=[
 coat('ลายสลิดเทา','Grey tabby','#abaeae','#50525b','#e8e6da','tabby'),
 coat('ส้มลายสลิด','Orange tabby','#f4ac54','#aa4c20',cream,'tabby'),
 coat('ขาวล้วน','White',white,'#ccc5b8','#f4eee4'),
 coat('สามสี','Calico',white,black,white,'calico','#de8536'),
 coat('ดำล้วน','Black',black,'#191a20','#48474c')]
const varieties={
 milo:dog,corgi:dog,shiba:[dog[1],dog[0],...dog.slice(2)],
 fox:[coat('แดงปลายหางขาว','Red fox','#ed762e','#9a4126',cream,'bib'),dog[0],...dog.slice(2)],
 british:cat,tabby:[coat('ลายสลิดน้ำตาล','Brown tabby','#b78966','#533927',cream,'tabby'),...cat.slice(1)],
 hamster:[
  coat('ทองแก้มขีด','Golden','#e8ac55','#704126',cream,'flash'),
  coat('ครีม','Cream','#ffda96','#ac774a',cream),
  coat('ทองคาดขาว','Golden banded','#d49a56','#774928',white,'band'),
  coat('เซเบิลขอบตาครีม','Sable','#5f4538','#33271f','#e3bb7b','ring'),
  coat('เทาเงิน','Silver grey','#b6b5b0','#545152',white,'flash')],
 lop:[
  coat('ครีม','Cream','#f7e4c4','#b99675',white),
  coat('ส้ม','Orange','#e9974b','#b66535',cream),
  coat('ขาวแต้มดำ','Broken black',white,'#beb7ad',white,'broken',black),
  coat('น้ำตาลแต้มเข้ม','Tortoise','#c48652','#583d32','#926042','points'),
  coat('เทาอมฟ้า','Blue grey','#828b96','#4a525d','#afb6bf')],
 cockatiel:[
  coat('เทาหน้าเหลือง','Normal grey','#797a7c','#424349','#ffe46a'),
  coat('อบเชย','Cinnamon','#b18d70','#795847','#f9df82'),
  coat('ด่างเหลือง','Pied','#fff1a2','#696561','#ffe573','pied'),
  coat('ลายมุก','Pearl','#858384','#565655','#fff0ae','pearl'),
  coat('เทาหน้าขาว','Whiteface','#747679','#41444a',white,'whiteface')],
 budgie:[
  coat('เขียวหน้าเหลือง','Light green','#86bf54','#416437','#ffdf60','bars'),
  coat('เหลือง','Yellow','#f5dd68','#ab8f47','#fff187'),
  coat('เขียวเข้ม','Dark green','#4d913e','#285531','#f9dd65','bars'),
  coat('เทาหน้าขาว','Grey','#9a9c9b','#424348',white,'bars'),
  coat('ฟ้าหน้าขาว','Blue','#639fce','#385b7b',white,'bars')],
 capybara:[
  coat('น้ำตาลแดง','Russet','#ba7043','#663d2e','#e3b278','coarse'),
  coat('น้ำตาลทอง','Golden brown','#d39b55','#885c35','#edc486','coarse'),
  coat('น้ำตาลอ่อน','Light brown','#c39b73','#805234','#e5ba87','coarse'),
  coat('น้ำตาลเข้ม','Dark brown','#77523c','#492e22','#ca9559','coarse'),
  coat('น้ำตาลเทา','Grey brown','#988576','#665448','#c4a67c','coarse')],
 monkey:[
  coat('น้ำตาลหัวดำ','Black cap','#996639','#35241d','#e9bb87','cap'),
  coat('ทองหน้าครีม','Golden','#cf8849','#884a28','#f6d79d','mask'),
  coat('ดำหน้าขาว','White face',black,'#231e1c','#fff1d0','mask'),
  coat('น้ำตาลเข้ม','Dark brown','#684733','#311c17','#cd9572','cap'),
  coat('เทาหัวดำ','Grey brown','#948575','#352921','#e4b888','cap')],
 turtle:[
  coat('มะกอกแถบเหลือง','Yellow stripe','#87934b','#464928','#ffe48a','stripe'),
  coat('แก้มแดง','Red ear','#768342','#394021','#f7d87c','stripe','#ce4625'),
  coat('ดำจุดเหลือง','Yellow spots','#464632','#28281d','#ffc84e','spots'),
  coat('น้ำตาลสามแถบ','Three stripes','#ad9241','#473421','#e9c971','bands','#d67a20'),
  coat('เขียวเข้มลายเส้น','Olive lines','#56623f','#313e25','#f6de8b','lines')]
}
export const coatsFor=id=>Object.hasOwn(varieties,id)?varieties[id]:dog
const eyeSet=rows=>rows.map(([th,en,color])=>({label:[th,en],color}))
const brown=eyeSet([['น้ำตาลเข้ม','Dark brown','#563527'],['อำพัน','Amber','#ce8938'],['น้ำตาลแดง','Chestnut','#9e5129'],['น้ำตาลอ่อน','Light brown','#b67945']])
const dark=eyeSet([['ดำ','Black','#141213'],['น้ำตาลเข้ม','Dark brown','#483021'],['ดำอมเทา','Charcoal','#33363a'],['น้ำตาลดำ','Black-brown','#31211b']])
const feline=eyeSet([['ทองแดง','Copper','#d48036'],['อำพัน','Amber','#eca835'],['ทอง','Gold','#ffcf5b'],['เขียวมะกอก','Olive','#aabd5a']])
export const eyesFor=id=>['british','tabby'].includes(id)?feline:['hamster','cockatiel','budgie','capybara','monkey'].includes(id)?dark:brown
