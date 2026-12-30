// Original articulated vector companion, no raster background. One rig per animal family.
const styles={
 milo:['#e1a85d','#ffe8bd','#93572e','dog'],british:['#8faaae','#ddebed','#455d65','cat'],
 corgi:['#c17c43','#fff3cb','#754933','corgi'],shiba:['#c87c42','#fff4d0','#7c482d','shiba'],
 tabby:['#9d9376','#e7d7bd','#59553f','cat'],fox:['#de773d','#fff0d3','#673827','fox'],
 lop:['#bd8e88','#ffe3d6','#785555','rabbit'],cockatiel:['#e9c457','#fff4bc','#77612e','bird'],
 budgie:['#70b896','#d9f3cf','#386656','bird'],hamster:['#c49a6b','#fce8c9','#72543b','hamster']
};
export function companionArt(id){
 const [fur,muzzle,ink,kind]=styles[id]||styles.milo;
 const bird=kind==='bird',cat=kind==='cat',rabbit=kind==='rabbit',round=kind==='hamster',flop=kind==='dog'||rabbit;
 const ears=bird?'<path d="M77 45 74 18 88 34 101 15 96 47" />':round?'<circle cx="49" cy="49" r="14"/><circle cx="111" cy="49" r="14"/>':flop?'<path d="M53 51Q20 36 22 76Q23 102 40 107L56 70M107 51Q140 36 138 76Q137 102 120 107L104 70"/>':'<path d="M42 64 33 25Q36 19 68 51M118 64 127 25Q124 19 92 51"/><path d="M40 35 56 51 43 55M120 35 104 51 117 55" fill="#e0a3a1" stroke="none"/>';
 const stripes=id==='tabby'?'<path d="M68 49l5 13m8-14v14m10-13-5 13M39 82l12 3m58 0 12-3" fill="none" stroke-width="4"/>':'';
 const face=bird?'<path d="M77 88 92 92 80 104Z" fill="#eb9c50"/><circle cx="60" cy="95" r="7" fill="#ee9b77" stroke="none"/><circle cx="105" cy="95" r="7" fill="#ee9b77" stroke="none"/>':'<path d="M56 98Q65 87 80 96Q95 87 104 98Q100 118 80 118Q61 118 56 98" fill="'+muzzle+'" stroke="none"/><path d="M73 96q7-4 14 0l-7 7z" fill="'+ink+'"/><path d="M80 104v5m-8 0q4 6 8 0 4 6 8 0" fill="none" stroke-width="2"/>';
 return '<svg class="companionRig" viewBox="0 0 160 168" aria-hidden="true"><ellipse cx="80" cy="154" rx="50" ry="7" fill="#234450" opacity=".18"/><g class="rig-body" fill="'+fur+'" stroke="'+ink+'" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><g class="rig-tail"><path d="M111 134Q147 128 143 102Q157 116 145 142Q129 151 112 145" fill="'+fur+'"/><path d="M143 102Q150 110 150 118" stroke="'+muzzle+'" stroke-width="6"/></g><ellipse cx="80" cy="126" rx="38" ry="30"/><ellipse cx="80" cy="128" rx="21" ry="23" fill="'+muzzle+'" stroke="none"/><g class="rig-paw"><ellipse cx="58" cy="145" rx="19" ry="9" fill="'+muzzle+'"/><ellipse cx="102" cy="145" rx="19" ry="9" fill="'+muzzle+'"/></g><g class="rig-head"><g class="rig-ears">'+ears+'</g><path d="M33 85Q32 47 80 45Q128 47 127 85Q125 117 80 120Q35 117 33 85Z"/>'+stripes+'<g class="rig-eyes" fill="'+ink+'"><ellipse cx="58" cy="80" rx="5" ry="6"/><ellipse cx="102" cy="80" rx="5" ry="6"/><circle cx="59" cy="78" r="1.4" fill="white" stroke="none"/><circle cx="103" cy="78" r="1.4" fill="white" stroke="none"/></g>'+face+'</g></g></svg>';
}
