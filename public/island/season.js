(()=>{
 const html=document.documentElement,button=document.getElementById('theme')
 function theme(day){
  html.classList.toggle('sunrise',day)
  button.textContent=day?'☾':'☀'
  button.setAttribute('aria-label',day?'Dark mode · โหมดมืด':'Light mode · โหมดสว่าง')
  document.querySelector('meta[name=theme-color]').content=day?'#f5fcff':'#131b19'
 }
 try{theme(localStorage.getItem('mm-sky')==='day')}catch{theme(false)}
 button.onclick=()=>{const day=!html.classList.contains('sunrise');theme(day);try{localStorage.setItem('mm-sky',day?'day':'night')}catch{}}
 const art=(target,lines)=>{
  const colors={x:'#141730',w:'#fff7df',g:'#8fffd8',r:'#f53262',p:'#ff96b2',y:'#ffdd55',a:'#d55740',f:'#ffa147'}
  const ctx=document.getElementById(target).getContext('2d')
  lines.forEach((line,y)=>[...line].forEach((c,x)=>{if(colors[c]){ctx.fillStyle=colors[c];ctx.fillRect(x*2+2,y*2+2,2,2)}}))
 }
 art('boxArt',[
 '    xxxx    xxxx','   xyyyyx  xyyyyx','   xyxxxyxxyxxxyx','   xyyxxyyyyxxyyx','    xxyyyyyyyyxx',
 ' xxxxxxxxxxxxxxxxxx',' xrrrrrpryyrrrrrrrx',' xpppppppyypppppppx',' xrrrrrrryyrrrrrrrx',' xxxxxxxxxxxxxxxxxx',
 '  xrrrraxyyxarrrrx','  xprrrrxyyxrrrrrx','  xprrrrxyyxrrrrrx','  xprrrrxyyxrrrrrx','  xprrrrxyyxrrrrrx','  xaaaaaxyyxaaaaax','  xxxxxxxxxxxxxxxx'])
})()
