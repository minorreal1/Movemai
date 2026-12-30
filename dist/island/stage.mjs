document.documentElement.dataset.scene='bell'
const links=[...document.querySelectorAll('.pickMode')]
for(const a of links){
 a.addEventListener('keydown',e=>{
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
   e.preventDefault();links[(links.indexOf(a)+(e.key==='ArrowLeft'?-1:1)+links.length)%links.length].focus()
  }
 })
}
