// Query wins on arrival. A toggle replaces only lang, preserving deep links.
const key='mm-club-language'
export function readLang(){
 const explicit=new URLSearchParams(location.search).get('lang')
 if(explicit==='th'||explicit==='en')return explicit
 try{return localStorage.getItem(key)==='en'?'en':'th'}catch{return 'th'}
}
export function useLang(lang){
 document.documentElement.lang=lang
 try{localStorage.setItem(key,lang)}catch{}
 try{
  const url=new URL(location.href)
  if(url.searchParams.get('lang')!==lang){
   url.searchParams.set('lang',lang)
   history.replaceState(history.state,'',url)
  }
 }catch{}
}
