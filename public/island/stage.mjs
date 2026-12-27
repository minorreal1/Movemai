const root=document.documentElement,find=id=>document.getElementById(id)
const looks=['bell','lap','winter']
const tabs=[...document.querySelectorAll('[data-look]')]
function select(look){
 root.dataset.scene=look
 for(const b of tabs)b.setAttribute('aria-pressed',String(b.dataset.look===look))
}
for(const tab of tabs)tab.onclick=()=>{
 const look=tab.dataset.look
 select(look)
 try{localStorage.setItem('mm-scene-43',look)}catch{}
 const url=new URL(location.href);url.searchParams.set('scene',look);history.replaceState(history.state,'',url)
}
function readLook(){
 const requested=new URLSearchParams(location.search).get('scene')
 if(looks.includes(requested))return requested
 try{const saved=localStorage.getItem('mm-scene-43');if(looks.includes(saved))return saved}catch{}
 return 'bell'
}
select(readLook())
const links=[...document.querySelectorAll('.pickMode')]
for(const a of links){
 a.addEventListener('keydown',e=>{
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
   e.preventDefault();links[(links.indexOf(a)+(e.key==='ArrowLeft'?-1:1)+links.length)%links.length].focus()
  }
 })
}
