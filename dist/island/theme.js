try {
 const theme=document.documentElement.classList
 theme.toggle('day',localStorage.getItem('mm-sky')==='day')
 theme.toggle('calm',localStorage.getItem('mm-calm')==='yes')
} catch {}
