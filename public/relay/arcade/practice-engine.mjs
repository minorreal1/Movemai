const lanes=[0,2,1,0,1,2,0,2], seqs=[[0,2],[1,0],[2,1,0],[0,2,1]];
export const modes=['target','rhythm','step','mirror','bloom'];
export function frame(mode,sec){if(!modes.includes(mode)||!Number.isFinite(sec))throw Error('Invalid station');const s=Math.max(0,Math.min(24,sec)),n=Math.min(7,Math.floor(s/3));if(mode==='target')return {lane:lanes[n],phrase:'reach',cycle:n+1,cue:[lanes[n]],phase:'cue'};
if(mode==='rhythm'){const beat=Math.min(15,Math.floor(s/1.5));return {lane:beat%4<2?0:2,phrase:beat%2?'rest':'reach',cycle:beat%4+1,cue:[beat%4],phase:'beat'};}
if(mode==='step'){const j=[1,0,1,2][n%4];return {lane:j,phrase:j===1?'home':'step',cycle:n+1,cue:[j],phase:'cue'};}
if(mode==='mirror'){const j=[0,2,1,2][Math.min(5,Math.floor(s/4))%4];return {lane:j,phrase:'mirror',cycle:Math.min(6,Math.floor(s/4)+1),cue:[j],phase:'pose'};}
const round=Math.min(3,Math.floor(s/6)),show=s%6<3;return {lane:1,phrase:show?'watch':'repeat',cycle:round+1,cue:show?seqs[round]:[],phase:show?'reveal':'recall'};}
export const words=[
{th:['แตะเป้า','ยื่นมือไปทางเป้าที่สว่าง แล้วกลับมาท่าพัก ไม่ต้องแตะหน้าจอ'],en:['Target Tap','Reach toward the lit target, then relax. No screen taps.']},
{th:['เอื้อมตามจังหวะ','เอื้อมสลับซ้ายขวาตามไฟ พักแขนเมื่อไฟเปลี่ยนเป็นขีด'],en:['Rhythm Reach','Follow the silent beat. Reach toward the light and relax on the dash.']},
{th:['ก้าวข้าง','ก้าวสั้น ๆ ไปทางไฟ แล้วกลับมาที่จุดกลาง หรือใช้มือแทนการก้าว'],en:['Side Step','Take a short side step and return to center, or use a hand instead.']},
{th:['กระจกเงา','มองตัวอย่าง แล้วยกแขนตามด้านที่สว่างในระยะที่สบาย'],en:['Mirror Pose','Mirror the lit arm in the guide. Keep the movement comfortable.']},
{th:['จำลำดับ','จำสัญลักษณ์ เมื่อภาพหายให้ชี้ซ้าย กลาง หรือขวาตามลำดับ'],en:['Sequence Bloom','Memorize the sequence; when it disappears, point left, center or right in order.']}];