const $=id=>document.getElementById(id),cv=$('cv'),ctx=cv.getContext('2d');
const PER={in:1,cm:2.54,mm:25.4};
const P=[['A4',21,29.7,'cm'],['A3',29.7,42,'cm'],['A5',14.8,21,'cm'],['Letter',8.5,11,'in'],['Photo 4×6',4,6,'in'],['Photo 5×7',5,7,'in'],['YouTube thumbnail',1280,720,'px'],['YouTube banner',2560,1440,'px'],['Instagram post',1080,1080,'px'],['Instagram portrait',1080,1350,'px'],['Story / Reel',1080,1920,'px'],['Facebook cover',851,315,'px'],['Custom',0,0,'']];
const S={brightness:0,contrast:0,saturation:0,warmth:0};
let W=2480,H=3508,dpi=300,orig=null,cut=null,src=null,photo={x:0,y:0,w:0,h:0},spots=[],busy=false;
const say=t=>$('msg').textContent=t;
const toPx=(v,u=$('unit').value)=>u==='px'?v:v/PER[u]*dpi;
const fromPx=(v,u=$('unit').value)=>{return +(u==='px'?v:v/dpi*PER[u]).toFixed(u==='px'?0:2)};
const mk=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});

P.forEach((p,i)=>$('preset').add(new Option(p[0],i)));
for(const k in S){const l=document.createElement('label');l.textContent=k[0].toUpperCase()+k.slice(1);const r=Object.assign(document.createElement('input'),{type:'range',min:-100,max:100,value:0,id:k});l.append(r);$('sliders').append(l);r.oninput=()=>{S[k]=+r.value;schedule()}}
let pending=false;
function play(c){cv.classList.remove('develop','feed','flash');void cv.offsetWidth;cv.classList.add(c)}
function schedule(){if(pending)return;pending=true;setTimeout(()=>{pending=false;process()},60)}

function process(){
  const base=cut||orig;if(!base){src=null;draw();return}
  src=mk(base.width,base.height);const c=src.getContext('2d');c.drawImage(base,0,0);
  const fl=$('filter').value;
  if(fl||Object.values(S).some(v=>v)){
    const d=c.getImageData(0,0,src.width,src.height),a=d.data;
    const b=S.brightness*1.27,k=S.contrast*2.55,f=259*(k+255)/(255*(259-k)),s=1+S.saturation/100,t=S.warmth*.5;
    for(let i=0;i<a.length;i+=4){
      let r=f*(a[i]-128)+128+b+t,g=f*(a[i+1]-128)+128+b,u=f*(a[i+2]-128)+128+b-t;
      const y=.299*r+.587*g+.114*u;
      let R=y+(r-y)*s,G=y+(g-y)*s,B=y+(u-y)*s;
      if(fl){const l=.299*R+.587*G+.114*B;if(fl==='gray')R=G=B=l;else if(fl==='sepia'){R=l*1.07+20;G=l*.92+8;B=l*.72}else{R=255-R;G=255-G;B=255-B}}
      a[i]=R;a[i+1]=G;a[i+2]=B;
    }
    c.putImageData(d,0,0);
  }
  draw();
}
function draw(){
  if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H}
  ctx.clearRect(0,0,W,H);
  if(!$('clear').checked){ctx.fillStyle=$('page').value;ctx.fillRect(0,0,W,H)}
  const n=Math.max(1,Math.min(100,Math.floor(+$('copies').value||1)));
  spots=[];
  document.body.classList.toggle('loaded',!!orig);
  document.querySelectorAll('[type=range]').forEach(r=>r.parentNode.dataset.v=r.value);
  if(src){
    if(n===1)spots=[[photo.x,photo.y]];
    else{const gap=Math.round(Math.min(W,H)*.012),cols=Math.max(1,Math.floor((W-gap)/(photo.w+gap))),rows=Math.max(1,Math.floor((H-gap)/(photo.h+gap))),m=Math.min(n,cols*rows);
      for(let i=0;i<m;i++)spots.push([gap+(i%cols)*(photo.w+gap),gap+Math.floor(i/cols)*(photo.h+gap)]);
      if(m<n)say(`Only ${m} copies fit. Make the photo smaller to fit more.`)}
    for(const [x,y] of spots){if($('useback').checked){ctx.fillStyle=$('back').value;ctx.fillRect(x,y,photo.w,photo.h)}const k=Math.max(photo.w/src.width,photo.h/src.height),cw=photo.w/k,ch=photo.h/k;ctx.globalAlpha=$('opacity').value/100;ctx.drawImage(src,(src.width-cw)/2,(src.height-ch)/2,cw,ch,x,y,photo.w,photo.h);ctx.globalAlpha=1;
      const b=+$('bw').value/25.4*dpi;if(b>0){ctx.strokeStyle=$('bc').value;ctx.lineWidth=b;ctx.strokeRect(x+b/2,y+b/2,photo.w-b,photo.h-b)}}
  }
  const t=$('text').value;
  if(t){ctx.font=`bold ${textPx()}px ${$('font').value}`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=$('tcolor').value;ctx.fillText(t,tp.x*W,tp.y*H)}
  const u=P[$('preset').value][3]||$('unit').value;$('custom').hidden=+$('preset').value!==P.length-1;
  $('info').textContent=`Page ${fromPx(W,u)} × ${fromPx(H,u)} ${u}, ${W} × ${H} px at ${dpi} DPI`;
}
function fields(){$('pw').value=fromPx(W);$('ph').value=fromPx(H);$('iw').value=src?fromPx(photo.w):'';$('ih').value=src?fromPx(photo.h):''}
const center=()=>{photo.x=(W-photo.w)/2;photo.y=(H-photo.h)/2};
function fit(fill){if(!src)return;const r=(fill?Math.max:Math.min)(W/src.width,H/src.height);photo.w=src.width*r;photo.h=src.height*r;center();fields();draw()}
function setPage(w,h){
  const max=Math.min(1,10000/Math.max(w,h),Math.sqrt(4e7/(w*h)));
  W=Math.max(1,Math.round(w*max));H=Math.max(1,Math.round(h*max));
  if(max<1)say('Page was reduced to the largest size a browser can handle.');
  if(src&&(photo.w>W||photo.h>H))fit();else{if(src)center();fields();draw()}
}
$('preset').onchange=()=>{play('feed');const p=P[$('preset').value];if(!p[1])return draw();setPage(toPx(p[1],p[3]),toPx(p[2],p[3]))};
$('unit').onchange=()=>{fields();draw()};
$('dpi').onchange=()=>{const old=dpi;dpi=Math.min(600,Math.max(72,+$('dpi').value||300));$('dpi').value=dpi;const p=P[$('preset').value];if(p[3]!=='px'){photo.w*=dpi/old;photo.h*=dpi/old;setPage(W*dpi/old,H*dpi/old)}else{fields();draw()}};
$('pw').onchange=$('ph').onchange=()=>{const w=toPx(+$('pw').value),h=toPx(+$('ph').value);if(w>0&&h>0){$('preset').value=P.length-1;setPage(w,h)}else fields()};
for(const id of ['iw','ih'])$(id).onchange=()=>{const v=toPx(+$(id).value);if(!src||!(v>0))return fields();const w=id==='iw';photo[w?'w':'h']=v;if($('lock').checked){if(w)photo.h=v*src.height/src.width;else photo.w=v*src.width/src.height}center();fields();draw()};
function photoSize(){const v=$('photopreset').value;if(!v||!src)return;const[w,h,u]=v.split(',');photo.w=toPx(+w,u);photo.h=toPx(+h,u);$('lock').checked=false;center();fields();draw()}
$('photopreset').onchange=()=>{if(!src)say('Choose a photo first, then this size will apply.');photoSize()};
for(const id of ['iw','ih'])$(id).addEventListener('input',()=>$('photopreset').value='');
$('swap').onclick=()=>{$('preset').value=P.length-1;setPage(H,W)};
$('fit').onclick=()=>fit();$('fill').onclick=()=>fit(true);$('center').onclick=()=>{center();draw()};
for(const id of ['page','clear','copies','useback','back','opacity','bw','bc','text','font','tsize','tcolor'])$(id).oninput=draw;
$('filter').onchange=()=>process();
$('reset').onclick=()=>{$('filter').value='';for(const k in S){S[k]=0;$(k).value=0}process()};

$('file').onchange=e=>{
  const f=e.target.files[0];if(!f)return;const img=new Image(),url=URL.createObjectURL(f);
  img.onload=()=>{const r=Math.min(1,3500/Math.max(img.width,img.height));orig=mk(Math.round(img.width*r),Math.round(img.height*r));orig.getContext('2d').drawImage(img,0,0,orig.width,orig.height);URL.revokeObjectURL(url);cut=null;process();fit();photoSize();play('develop');say('Photo loaded. Drag it to move it.');commit()};
  img.onerror=()=>say('This file could not be opened. Use a JPG, PNG or WebP photo.');img.src=url;
};
function transform(rotate){
  if(!orig||busy)return;
  const turn=c=>{if(!c)return null;const o=rotate?mk(c.height,c.width):mk(c.width,c.height),x=o.getContext('2d');if(rotate){x.translate(o.width,0);x.rotate(Math.PI/2)}else{x.translate(o.width,0);x.scale(-1,1)}x.drawImage(c,0,0);return o};
  orig=turn(orig);cut=turn(cut);if(rotate){[photo.w,photo.h]=[photo.h,photo.w];center();fields()}process();
}
$('rot').onclick=()=>transform(true);$('flip').onclick=()=>transform(false);

let drag=null,tp={x:.5,y:.85};
const textPx=()=>W*$('tsize').value/100;
const pos=e=>{const r=cv.getBoundingClientRect();return[(e.clientX-r.left)*W/r.width,(e.clientY-r.top)*H/r.height]};
function dab(x,y){
  const k=Math.max(photo.w/src.width,photo.h/src.height),cw=photo.w/k,ch=photo.h/k;
  const sx=(src.width-cw)/2+(x-photo.x)/k,sy=(src.height-ch)/2+(y-photo.y)/k,r=$('brush').value/2/k;
  for(const c of [cut,src]){const g=c.getContext('2d');g.save();g.beginPath();g.arc(sx,sy,r,0,Math.PI*2);
    if($('mode').value==='erase'){g.globalCompositeOperation='destination-out';g.fill()}else{g.clip();g.clearRect(0,0,c.width,c.height);g.drawImage(orig,0,0)}
    g.restore()}
}
cv.onpointerdown=e=>{
  const[x,y]=pos(e),mode=$('mode').value;
  if(mode!=='move'){
    if(!src||+$('copies').value>1)return say('Upload a photo and set copies to 1 to use the brush.');
    const c=mk(orig.width,orig.height);c.getContext('2d').drawImage(cut||orig,0,0);cut=c;drag={mode,x,y};dab(x,y);draw();
  }else{
    ctx.font=`bold ${textPx()}px ${$('font').value}`;
    const t=$('text').value,onText=t&&Math.abs(x-tp.x*W)<ctx.measureText(t).width/2&&Math.abs(y-tp.y*H)<textPx();
    if(onText)drag={mode:'text',x:x-tp.x*W,y:y-tp.y*H};
    else if(src&&+$('copies').value<=1)drag={mode,x:x-photo.x,y:y-photo.y};
    else return;
  }
  cv.setPointerCapture(e.pointerId);
};
cv.onpointermove=e=>{
  if(!drag)return;const[x,y]=pos(e);
  if(drag.mode==='text')tp={x:(x-drag.x)/W,y:(y-drag.y)/H};
  else if(drag.mode==='move'){photo.x=x-drag.x;photo.y=y-drag.y}
  else{const n=Math.ceil(Math.hypot(x-drag.x,y-drag.y)/($('brush').value/6))||1;for(let i=1;i<=n;i++)dab(drag.x+(x-drag.x)*i/n,drag.y+(y-drag.y)*i/n);drag.x=x;drag.y=y}
  draw();
};
cv.onpointerup=cv.onpointercancel=()=>{if(!drag)return;const brushed=drag.mode==='erase'||drag.mode==='restore';drag=null;if(brushed)process();commit()};

document.querySelectorAll('[data-t]').forEach(t=>t.onclick=()=>{document.querySelectorAll('[data-t]').forEach(o=>{o.setAttribute('aria-selected',o===t);if(o===t)t.parentNode.style.setProperty('--i',[...t.parentNode.children].indexOf(t));$(o.dataset.t).hidden=o!==t});if(t.dataset.t!=='cut')$('mode').value='move'});

/* undo and redo */
const IDS=['page','clear','copies','useback','back','filter','text','font','tsize','tcolor','bw','bc','opacity','lock','unit','preset','photopreset','dpi'];
const past=[],future=[];
const snap=()=>({vals:IDS.map(id=>$(id).type==='checkbox'?$(id).checked:$(id).value),W,H,dpi,photo:{...photo},S:{...S},tp:{...tp},orig,cut});
const key=o=>JSON.stringify([o.vals,o.W,o.H,o.photo,o.S,o.tp]);
function commit(){const n=snap(),l=past[past.length-1];if(l&&l.orig===n.orig&&l.cut===n.cut&&key(l)===key(n))return;past.push(n);if(past.length>15)past.shift();future.length=0}
function load(o){
  IDS.forEach((id,i)=>{$(id)[$(id).type==='checkbox'?'checked':'value']=o.vals[i]});
  ({W,H,dpi,orig,cut}=o);photo={...o.photo};tp={...o.tp};Object.assign(S,o.S);for(const k in S)$(k).value=S[k];
  process();fields();
}
$('undo').onclick=()=>{if(past.length>1){future.push(past.pop());load(past[past.length-1])}};
$('redo').onclick=()=>{const n=future.pop();if(n){past.push(n);load(n)}};
for(const ev of ['change','click'])document.querySelector('aside').addEventListener(ev,e=>{if(!['undo','redo','file'].includes(e.target.id))setTimeout(commit,150)});
addEventListener('keydown',e=>{if(!(e.ctrlKey||e.metaKey)||e.target.id==='text')return;const k=e.key.toLowerCase();if(k==='z'||k==='y'){e.preventDefault();$(k==='z'?'undo':'redo').click()}});

/* AI: MediaPipe, runs in the browser; the photo is never uploaded */
let ai=null;
async function loadAI(){
  if(ai)return ai;
  const base='https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';
  const M=await import(base+'/vision_bundle.mjs'),fs=await M.FilesetResolver.forVisionTasks(base+'/wasm'),g='https://storage.googleapis.com/mediapipe-models/';
  const det=await M.ObjectDetector.createFromOptions(fs,{baseOptions:{modelAssetPath:g+'object_detector/efficientdet_lite0/float16/latest/efficientdet_lite0.tflite'},runningMode:'IMAGE',scoreThreshold:.4,categoryAllowlist:['person']});
  const seg=await M.ImageSegmenter.createFromOptions(fs,{baseOptions:{modelAssetPath:g+'image_segmenter/selfie_segmenter/float16/latest/selfie_segmenter.tflite'},runningMode:'IMAGE',outputConfidenceMasks:true,outputCategoryMask:false});
  return ai={det,seg};
}
function personCut(source,seg){
  const res=seg.segment(source),m=res.confidenceMasks[res.confidenceMasks.length-1],v=m.getAsFloat32Array();
  const mc=mk(m.width,m.height),mx=mc.getContext('2d'),md=mx.createImageData(m.width,m.height);let sum=0;
  for(let i=0;i<v.length;i++){const a=Math.min(1,Math.max(0,(v[i]-.25)/.5));md.data[i*4+3]=a*255;sum+=a}
  mx.putImageData(md,0,0);const share=sum/v.length;res.close();
  if(share<.02)return null;
  const o=mk(source.width,source.height),x=o.getContext('2d');x.drawImage(source,0,0);x.globalCompositeOperation='destination-in';x.drawImage(mc,0,0,o.width,o.height);return o;
}
function edgeCut(source,tol){
  const w=source.width,h=source.height,o=mk(w,h),x=o.getContext('2d');x.drawImage(source,0,0);
  const d=x.getImageData(0,0,w,h),a=d.data,seen=new Uint8Array(w*h),stack=[];
  const corners=[0,w-1,(h-1)*w,h*w-1].map(p=>[a[p*4],a[p*4+1],a[p*4+2]]);
  const push=p=>{if(seen[p])return;seen[p]=1;const i=p*4;if(corners.some(c=>Math.hypot(a[i]-c[0],a[i+1]-c[1],a[i+2]-c[2])<=tol))stack.push(p)};
  for(let i=0;i<w;i++){push(i);push((h-1)*w+i)}for(let j=0;j<h;j++){push(j*w);push(j*w+w-1)}
  while(stack.length){const p=stack.pop(),i=p%w;a[p*4+3]=0;if(i)push(p-1);if(i<w-1)push(p+1);if(p>=w)push(p-w);if(p<w*(h-1))push(p+w)}
  x.putImageData(d,0,0);return o;
}
$('remove').onclick=async()=>{
  if(!orig)return say('Choose a photo first.');if(busy)return;busy=true;$('remove').disabled=true;$('stage').classList.add('scan');
  const source=orig;
  try{
    say('Looking for people… the first run downloads the AI and can take a while.');
    const{det,seg}=await loadAI(),count=det.detect(source).detections.length,result=personCut(source,seg);
    if(source!==orig)return say('The photo changed. Press Remove background again.');
    if(result){cut=result;say(count?`${count} ${count>1?'people':'person'} detected. Background removed.`:'Person-like subject found. Background removed.')}
    else{cut=edgeCut(source,+$('tol').value);say('No person found, so the plain background was removed by color. Adjust edge tolerance and try again if needed.')}
    process();
  }catch(e){
    console.error(e);
    if(source===orig){cut=edgeCut(source,+$('tol').value);process();say('The AI could not load (check your internet). Removed the background by color instead.')}
  }finally{$('stage').classList.remove('scan');play('develop');busy=false;$('remove').disabled=false;commit()}
};
$('restore').onclick=()=>{cut=null;process()};

function save(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}
document.querySelectorAll('[data-f]').forEach(btn=>btn.onclick=async()=>{
  process();play('flash');const f=btn.dataset.f;
  if(f==='png')return cv.toBlob(b=>save(b,'photo.png'),'image/png');
  const o=mk(W,H),x=o.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,W,H);x.drawImage(cv,0,0);
  if(f==='pdf'){
    if(!window.jspdf)return say('The PDF tool did not load. Check your internet and reload.');
    const w=W/dpi*25.4,h=H/dpi*25.4,pdf=new jspdf.jsPDF({unit:'mm',format:[w,h],orientation:w>h?'l':'p'});
    pdf.addImage(o.toDataURL('image/jpeg',.95),'JPEG',0,0,w,h);return pdf.save('photo.pdf');
  }
  o.toBlob(async b=>{const u=new Uint8Array(await b.arrayBuffer());if(u[3]===0xE0){u[13]=1;u[14]=u[16]=dpi>>8;u[15]=u[17]=dpi&255}save(new Blob([u],{type:'image/jpeg'}),'photo.jpg')},'image/jpeg',.95);
});
const take=f=>{if(f&&f.type.startsWith('image/'))$('file').onchange({target:{files:[f]}})};
$('file2').onchange=e=>take(e.target.files[0]);
addEventListener('dragover',e=>e.preventDefault());
addEventListener('drop',e=>{e.preventDefault();take(e.dataTransfer.files[0])});
addEventListener('paste',e=>take(e.clipboardData.files[0]));
addEventListener('input',e=>{if(e.target.type==='range')e.target.parentNode.dataset.v=e.target.value});
setPage(toPx(21,'cm'),toPx(29.7,'cm'));commit();
