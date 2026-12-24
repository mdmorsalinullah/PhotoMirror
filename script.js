const $=id=>document.getElementById(id),cv=$('cv'),ctx=cv.getContext('2d');
const PER={in:1,cm:2.54,mm:25.4};
const P=[['A4',21,29.7,'cm'],['A3',29.7,42,'cm'],['A5',14.8,21,'cm'],['Letter',8.5,11,'in'],['Photo 4×6',4,6,'in'],['Photo 5×7',5,7,'in'],['YouTube thumbnail',1280,720,'px'],['YouTube banner',2560,1440,'px'],['Instagram post',1080,1080,'px'],['Instagram portrait',1080,1350,'px'],['Story / Reel',1080,1920,'px'],['Facebook cover',851,315,'px'],['Custom',0,0,'']];
const SKEYS=['brightness','contrast','saturation','warmth'],PIDS=['filter','opacity','bw','bc','useback','back'],MAXL=6;
const defP=()=>({filter:'',opacity:100,bw:0,bc:'#000000',useback:false,back:'#438edb'});
let W=2480,H=3508,dpi=300,busy=false,layers=[],cur=-1,uid=1;
const L=()=>layers[cur]||null;
const newLayer=(orig,name)=>({id:uid++,name,orig,cut:null,src:null,photo:{x:0,y:0,w:0,h:0},S:{brightness:0,contrast:0,saturation:0,warmth:0},p:defP(),hidden:false});
const say=t=>$('msg').textContent=t;
const toPx=(v,u=$('unit').value)=>u==='px'?v:v/PER[u]*dpi;
const fromPx=(v,u=$('unit').value)=>{return +(u==='px'?v:v/dpi*PER[u]).toFixed(u==='px'?0:2)};
const mk=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
/* features that need a login (see auth.js); never blocks when login is not set up */
function need(f){const A=window.Auth;if(A&&A.locked(f)){A.open(f);return true}return false}

P.forEach((p,i)=>$('preset').add(new Option(p[0],i)));
for(const k of SKEYS){const l=document.createElement('label');l.textContent=k[0].toUpperCase()+k.slice(1);const r=Object.assign(document.createElement('input'),{type:'range',min:-100,max:100,value:0,id:k});l.append(r);$('sliders').append(l);r.oninput=()=>{const a=L();if(!a)return;a.S[k]=+r.value;schedule()}}
let pending=false;
function play(c){cv.classList.remove('develop','feed','flash');void cv.offsetWidth;cv.classList.add(c)}
function schedule(){if(pending)return;pending=true;setTimeout(()=>{pending=false;process()},60)}

/* per-layer controls: the page controls always show the selected layer */
const readP=id=>{const e=$(id);return e.type==='checkbox'?e.checked:(id==='opacity'||id==='bw')?(+e.value||0):e.value};
function syncUI(){
  const l=L(),p=l?l.p:defP();
  for(const id of PIDS){const e=$(id);e[e.type==='checkbox'?'checked':'value']=p[id]}
  for(const k of SKEYS)$(k).value=l?l.S[k]:0;
}
for(const id of PIDS)$(id)[id==='filter'?'onchange':'oninput']=()=>{const l=L();if(!l)return;l.p[id]=readP(id);id==='filter'?process():draw()};

/* rendering */
function build(l){
  const base=l.cut||l.orig;l.src=mk(base.width,base.height);const c=l.src.getContext('2d');c.drawImage(base,0,0);
  const S=l.S,fl=l.p.filter;
  if(fl||SKEYS.some(k=>S[k])){
    const d=c.getImageData(0,0,l.src.width,l.src.height),a=d.data;
    const b=S.brightness*1.27,k=S.contrast*2.55,f=259*(k+255)/(255*(259-k)),s=1+S.saturation/100,t=S.warmth*.5;
    for(let i=0;i<a.length;i+=4){
      let r=f*(a[i]-128)+128+b+t,g=f*(a[i+1]-128)+128+b,u=f*(a[i+2]-128)+128+b-t;
      const y=.299*r+.587*g+.114*u;
      let R=y+(r-y)*s,G=y+(g-y)*s,B=y+(u-y)*s;
      if(fl){const v=.299*R+.587*G+.114*B;if(fl==="gray")R=G=B=v;else if(fl==="sepia"){R=v*1.07+20;G=v*.92+8;B=v*.72}else{R=255-R;G=255-G;B=255-B}}
      a[i]=R;a[i+1]=G;a[i+2]=B;
    }
    c.putImageData(d,0,0);
  }
}
function process(l=L()){if(l)build(l);draw()}
function paint(l,x,y){
  const ph=l.photo,src=l.src,p=l.p;
  if(p.useback){ctx.fillStyle=p.back;ctx.fillRect(x,y,ph.w,ph.h)}
  const k=Math.max(ph.w/src.width,ph.h/src.height),cw=ph.w/k,ch=ph.h/k;
  ctx.globalAlpha=p.opacity/100;ctx.drawImage(src,(src.width-cw)/2,(src.height-ch)/2,cw,ch,x,y,ph.w,ph.h);ctx.globalAlpha=1;
  const b=p.bw/25.4*dpi;if(b>0){ctx.strokeStyle=p.bc;ctx.lineWidth=b;ctx.strokeRect(x+b/2,y+b/2,ph.w-b,ph.h-b)}
}
function draw(exp){
  if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H}
  ctx.clearRect(0,0,W,H);
  if(!$('clear').checked){ctx.fillStyle=$('page').value;ctx.fillRect(0,0,W,H)}
  const multi=layers.length>1,n=multi?1:Math.max(1,Math.min(100,Math.floor(+$('copies').value||1)));
  document.body.classList.toggle('loaded',layers.length>0);
  $('copies').disabled=multi;
  $('uptxt').textContent=layers.length?'Add photo':'Upload photo';
  document.querySelectorAll('[type=range]').forEach(r=>r.parentNode.dataset.v=r.value);
  for(const l of layers){
    if(l.hidden||!l.src||l.photo.w<=0||l.photo.h<=0)continue;
    const ph=l.photo;let sp=[[ph.x,ph.y]];
    if(n>1){const gap=Math.round(Math.min(W,H)*.012),cols=Math.max(1,Math.floor((W-gap)/(ph.w+gap))),rows=Math.max(1,Math.floor((H-gap)/(ph.h+gap))),m=Math.min(n,cols*rows);
      sp=[];for(let i=0;i<m;i++)sp.push([gap+(i%cols)*(ph.w+gap),gap+Math.floor(i/cols)*(ph.h+gap)]);
      if(m<n)say(`Only ${m} copies fit. Make the photo smaller to fit more.`)}
    for(const [x,y] of sp)paint(l,x,y);
  }
  const a=L();
  if(!exp&&multi&&a&&!a.hidden&&a.src){const lw=Math.max(2,W/450),ph=a.photo;ctx.save();ctx.strokeStyle='#ffffffcc';ctx.lineWidth=lw*2;ctx.strokeRect(ph.x,ph.y,ph.w,ph.h);ctx.strokeStyle='#1f5eff';ctx.lineWidth=lw;ctx.setLineDash([lw*4,lw*3]);ctx.strokeRect(ph.x,ph.y,ph.w,ph.h);ctx.restore()}
  const t=$('text').value;
  if(t){ctx.font=`bold ${textPx()}px ${$('font').value}`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=$('tcolor').value;ctx.fillText(t,tp.x*W,tp.y*H)}
  const u=P[$('preset').value][3]||$('unit').value;$('custom').hidden=+$('preset').value!==P.length-1;
  $('info').textContent=`Page ${fromPx(W,u)} × ${fromPx(H,u)} ${u}, ${W} × ${H} px at ${dpi} DPI`;
}

/* size and position (these act on the selected layer) */
function fields(){$('pw').value=fromPx(W);$('ph').value=fromPx(H);const l=L();$('iw').value=l?fromPx(l.photo.w):'';$('ih').value=l?fromPx(l.photo.h):''}
const center=(l=L())=>{if(l){l.photo.x=(W-l.photo.w)/2;l.photo.y=(H-l.photo.h)/2}};
const mid=l=>[l.photo.x+l.photo.w/2,l.photo.y+l.photo.h/2];
const recenter=(l,cx,cy)=>{if(layers.length>1){l.photo.x=cx-l.photo.w/2;l.photo.y=cy-l.photo.h/2}else center(l)};
function fit(fill,l=L()){if(!l||!l.src)return;const r=(fill?Math.max:Math.min)(W/l.src.width,H/l.src.height);l.photo.w=l.src.width*r;l.photo.h=l.src.height*r;center(l);fields();draw()}
function setPage(w,h){
  const max=Math.min(1,10000/Math.max(w,h),Math.sqrt(4e7/(w*h)));
  W=Math.max(1,Math.round(w*max));H=Math.max(1,Math.round(h*max));
  if(max<1)say('Page was reduced to the largest size a browser can handle.');
  if(layers.length===1){const l=layers[0];if(l.photo.w>W||l.photo.h>H)return fit(false,l);center(l)}
  else for(const l of layers){const ph=l.photo;if(ph.w>W||ph.h>H)fit(false,l);else{ph.x=Math.max(0,Math.min(ph.x,W-ph.w));ph.y=Math.max(0,Math.min(ph.y,H-ph.h))}}
  fields();draw();
}
$('preset').onchange=()=>{play('feed');const p=P[$('preset').value];if(!p[1])return draw();setPage(toPx(p[1],p[3]),toPx(p[2],p[3]))};
$('unit').onchange=()=>{fields();draw()};
$('dpi').onchange=()=>{const old=dpi;dpi=Math.min(600,Math.max(72,+$('dpi').value||300));$('dpi').value=dpi;const p=P[$('preset').value];if(p[3]!=='px'){const r=dpi/old;for(const l of layers){const ph=l.photo;ph.x*=r;ph.y*=r;ph.w*=r;ph.h*=r}setPage(W*r,H*r)}else{fields();draw()}};
$('pw').onchange=$('ph').onchange=()=>{const w=toPx(+$('pw').value),h=toPx(+$('ph').value);if(w>0&&h>0){$('preset').value=P.length-1;setPage(w,h)}else fields()};
for(const id of ['iw','ih'])$(id).onchange=()=>{const l=L(),v=toPx(+$(id).value);if(!l||!(v>0))return fields();const w=id==='iw',ph=l.photo,[cx,cy]=mid(l);ph[w?'w':'h']=v;if($('lock').checked){if(w)ph.h=v*l.src.height/l.src.width;else ph.w=v*l.src.width/l.src.height}recenter(l,cx,cy);fields();draw()};
function photoSize(){const v=$('photopreset').value,l=L();if(!v||!l)return;const[w,h,u]=v.split(','),[cx,cy]=mid(l);l.photo.w=toPx(+w,u);l.photo.h=toPx(+h,u);$('lock').checked=false;recenter(l,cx,cy);fields();draw()}
$('photopreset').onchange=()=>{if(!L())say('Choose a photo first, then this size will apply.');photoSize()};
for(const id of ['iw','ih'])$(id).addEventListener('input',()=>$('photopreset').value='');
$('swap').onclick=()=>{$('preset').value=P.length-1;setPage(H,W)};
$('fit').onclick=()=>fit();$('fill').onclick=()=>fit(true);$('center').onclick=()=>{center();draw()};
for(const id of ['page','clear','copies','text','font','tsize','tcolor'])$(id).oninput=()=>draw();
$('reset').onclick=()=>{const l=L();if(!l)return;l.p.filter='';$('filter').value='';for(const k of SKEYS){l.S[k]=0;$(k).value=0}process(l)};

/* adding photos: every photo becomes a layer */
function addPhoto(f){
  if(!f)return;
  if(layers.length>=1&&need('layers'))return;
  if(layers.length>=MAXL)return say(`You can have up to ${MAXL} layers. Delete one to add another.`);
  const img=new Image(),url=URL.createObjectURL(f),name=((f.name||'Photo').replace(/\.[^.]+$/,'')||'Photo').slice(0,30);
  img.onload=()=>{
    const cap=layers.length?2400:3500,r=Math.min(1,cap/Math.max(img.width,img.height));
    const o=mk(Math.round(img.width*r),Math.round(img.height*r));o.getContext('2d').drawImage(img,0,0,o.width,o.height);URL.revokeObjectURL(url);
    const l=newLayer(o,name);layers.push(l);cur=layers.length-1;build(l);fit(false,l);
    if(layers.length>1){const ph=l.photo,off=(layers.length-1)*.04*Math.min(W,H);ph.w*=.6;ph.h*=.6;ph.x=Math.min(W-ph.w,(W-ph.w)/2+off);ph.y=Math.min(H-ph.h,(H-ph.h)/2+off);if(+$('copies').value>1)$('copies').value=1}
    photoSize();syncUI();fields();draw();play('develop');
    say(layers.length>1?'Layer added. Drag a layer to move it, or pick one in the Layers tab.':'Photo loaded. Drag it to move it.');
    commit();
  };
  img.onerror=()=>{URL.revokeObjectURL(url);say('This file could not be opened. Use a JPG, PNG or WebP photo.')};img.src=url;
}
$('file').onchange=e=>{addPhoto(e.target.files[0]);e.target.value=''};
$('file2').onchange=e=>{addPhoto(e.target.files[0]);e.target.value=''};
for(const id of ['file','file2'])$(id).addEventListener('click',e=>{if(layers.length>=1&&(layers.length>=MAXL?(say(`You can have up to ${MAXL} layers. Delete one to add another.`),true):need('layers')))e.preventDefault()});
$('addlayer').onclick=()=>$('file').click();

function transform(rotate){
  const l=L();if(!l||busy)return;
  const turn=c=>{if(!c)return null;const o=rotate?mk(c.height,c.width):mk(c.width,c.height),x=o.getContext('2d');if(rotate){x.translate(o.width,0);x.rotate(Math.PI/2)}else{x.translate(o.width,0);x.scale(-1,1)}x.drawImage(c,0,0);return o};
  const[cx,cy]=mid(l);l.orig=turn(l.orig);l.cut=turn(l.cut);
  if(rotate){const ph=l.photo;[ph.w,ph.h]=[ph.h,ph.w];recenter(l,cx,cy);fields()}
  process(l);
}
$('rot').onclick=()=>transform(true);$('flip').onclick=()=>transform(false);

/* layers panel */
function thumb(t,c){const g=t.getContext('2d'),k=Math.min(t.width/c.width,t.height/c.height),w=c.width*k,h=c.height*k;g.drawImage(c,(t.width-w)/2,(t.height-h)/2,w,h)}
function selectLayer(i){cur=i;syncUI();fields();renderLayers();draw()}
function moveLayer(i,d){const j=i+d;if(j<0||j>=layers.length)return;[layers[i],layers[j]]=[layers[j],layers[i]];if(cur===i)cur=j;else if(cur===j)cur=i;draw();commit()}
function dupLayer(i){
  if(need('layers'))return;if(layers.length>=MAXL)return say(`You can have up to ${MAXL} layers.`);
  const s=layers[i],n=newLayer(s.orig,(s.name+' copy').slice(0,30));
  n.cut=s.cut;n.S={...s.S};n.p={...s.p};n.photo={...s.photo};
  n.photo.x=Math.max(0,Math.min(s.photo.x+W*.03,W-n.photo.w));n.photo.y=Math.max(0,Math.min(s.photo.y+W*.03,H-n.photo.h));
  layers.splice(i+1,0,n);cur=i+1;build(n);if(+$('copies').value>1)$('copies').value=1;syncUI();fields();draw();commit();
}
function delLayer(i){
  layers.splice(i,1);if(i<cur)cur--;else if(i===cur)cur=Math.min(cur,layers.length-1);
  syncUI();fields();draw();commit();if(!layers.length)say('Upload a photo to start.');
}
function renderLayers(){
  if($('lay').hidden)return;
  const box=$('layerlist');box.textContent='';
  $('layhint').textContent=layers.length?`${layers.length} of ${MAXL} layers. The top of the list is the front. Click a layer to select it, then use the other tabs to edit it.`:'No photos yet. Upload one to start.';
  for(let i=layers.length-1;i>=0;i--){
    const l=layers[i],row=document.createElement('div');row.className='lrow'+(l.hidden?' off':'');row.setAttribute('role','listitem');if(i===cur)row.setAttribute('aria-current','true');
    const sel=document.createElement('button');sel.type='button';sel.className='lsel';
    const th=document.createElement('canvas');th.width=th.height=88;thumb(th,l.src||l.orig);
    const nm=document.createElement('span');nm.className='lname';nm.textContent=l.name;
    sel.append(th,nm);sel.onclick=()=>selectLayer(i);
    const bar=document.createElement('div');bar.className='lbtns';
    const b=(txt,label,fn,dis)=>{const x=document.createElement('button');x.type='button';x.textContent=txt;x.title=label;x.setAttribute('aria-label',label);x.disabled=!!dis;x.onclick=fn;return x};
    bar.append(b(l.hidden?'Show':'Hide',l.hidden?'Show layer':'Hide layer',()=>{l.hidden=!l.hidden;draw();commit()}),b('↑','Move layer up',()=>moveLayer(i,1),i===layers.length-1),b('↓','Move layer down',()=>moveLayer(i,-1),i===0),b('Copy','Duplicate layer',()=>dupLayer(i)),b('Delete','Delete layer',()=>delLayer(i)));
    row.append(sel,bar);box.append(row);
  }
}

let drag=null,tp={x:.5,y:.85};
const textPx=()=>W*$('tsize').value/100;
const pos=e=>{const r=cv.getBoundingClientRect();return[(e.clientX-r.left)*W/r.width,(e.clientY-r.top)*H/r.height]};
function pickLayer(x,y){for(let i=layers.length-1;i>=0;i--){const l=layers[i],ph=l.photo;if(!l.hidden&&l.src&&x>=ph.x&&x<=ph.x+ph.w&&y>=ph.y&&y<=ph.y+ph.h)return i}return -1}
function dab(x,y){
  const l=L(),ph=l.photo,src=l.src,k=Math.max(ph.w/src.width,ph.h/src.height),cw=ph.w/k,ch=ph.h/k;
  const sx=(src.width-cw)/2+(x-ph.x)/k,sy=(src.height-ch)/2+(y-ph.y)/k,r=$('brush').value/2/k;
  for(const c of [l.cut,src]){const g=c.getContext('2d');g.save();g.beginPath();g.arc(sx,sy,r,0,Math.PI*2);
    if($('mode').value==='erase'){g.globalCompositeOperation='destination-out';g.fill()}else{g.clip();g.clearRect(0,0,c.width,c.height);g.drawImage(l.orig,0,0)}
    g.restore()}
}
cv.onpointerdown=e=>{
  const[x,y]=pos(e),mode=$('mode').value,l=L();
  if(mode!=='move'){
    if(!l||!l.src||(layers.length===1&&+$('copies').value>1))return say('Upload a photo and set copies to 1 to use the brush.');
    if(l.hidden)return say('This layer is hidden. Show it to use the brush.');
    const c=mk(l.orig.width,l.orig.height);c.getContext('2d').drawImage(l.cut||l.orig,0,0);l.cut=c;drag={mode,x,y};dab(x,y);draw();
  }else{
    ctx.font=`bold ${textPx()}px ${$('font').value}`;
    const t=$('text').value,onText=t&&Math.abs(x-tp.x*W)<ctx.measureText(t).width/2&&Math.abs(y-tp.y*H)<textPx();
    if(onText)drag={mode:'text',x:x-tp.x*W,y:y-tp.y*H};
    else if(layers.length&&(layers.length>1||+$('copies').value<=1)){
      const hit=pickLayer(x,y);if(hit>=0&&hit!==cur){cur=hit;syncUI();fields();renderLayers()}
      const a=L();if(!a||a.hidden)return;drag={mode,x:x-a.photo.x,y:y-a.photo.y};
    }else return;
  }
  cv.setPointerCapture(e.pointerId);
};
cv.onpointermove=e=>{
  if(!drag)return;const[x,y]=pos(e);
  if(drag.mode==='text')tp={x:(x-drag.x)/W,y:(y-drag.y)/H};
  else if(drag.mode==='move'){const ph=L().photo;ph.x=x-drag.x;ph.y=y-drag.y}
  else{const n=Math.ceil(Math.hypot(x-drag.x,y-drag.y)/($('brush').value/6))||1;for(let i=1;i<=n;i++)dab(drag.x+(x-drag.x)*i/n,drag.y+(y-drag.y)*i/n);drag.x=x;drag.y=y}
  draw();
};
cv.onpointerup=cv.onpointercancel=()=>{if(!drag)return;const brushed=drag.mode==='erase'||drag.mode==='restore';drag=null;if(brushed)process();commit()};

document.querySelectorAll('[data-t]').forEach(t=>t.onclick=()=>{document.querySelectorAll('[data-t]').forEach(o=>{o.setAttribute('aria-selected',o===t);if(o===t)t.parentNode.style.setProperty('--i',[...t.parentNode.children].indexOf(t));$(o.dataset.t).hidden=o!==t});if(t.dataset.t!=='cut')$('mode').value='move';if(t.dataset.t==='lay')renderLayers()});

/* undo and redo */
const IDS=['page','clear','copies','text','font','tsize','tcolor','lock','unit','preset','photopreset','dpi'];
const past=[],future=[];
const snapLayer=l=>({id:l.id,name:l.name,orig:l.orig,cut:l.cut,photo:{...l.photo},S:{...l.S},p:{...l.p},hidden:l.hidden});
const snap=()=>({vals:IDS.map(id=>$(id).type==='checkbox'?$(id).checked:$(id).value),W,H,dpi,tp:{...tp},layers:layers.map(snapLayer)});
const key=o=>JSON.stringify([o.vals,o.W,o.H,o.tp,o.layers.map(l=>[l.id,l.name,l.photo,l.S,l.p,l.hidden])]);
const sameCv=(a,b)=>a.layers.length===b.layers.length&&a.layers.every((l,i)=>l.orig===b.layers[i].orig&&l.cut===b.layers[i].cut);
function commit(){renderLayers();const n=snap(),l=past[past.length-1];if(l&&sameCv(l,n)&&key(l)===key(n))return;past.push(n);if(past.length>15)past.shift();future.length=0}
function load(o){
  const keep=L()&&L().id;
  IDS.forEach((id,i)=>{$(id)[$(id).type==='checkbox'?'checked':'value']=o.vals[i]});
  ({W,H,dpi}=o);tp={...o.tp};
  layers=o.layers.map(l=>({...snapLayer(l),src:null}));
  const i=layers.findIndex(l=>l.id===keep);cur=layers.length?(i<0?layers.length-1:i):-1;
  layers.forEach(l=>build(l));
  syncUI();fields();renderLayers();draw();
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
  const l=L();
  if(!l)return say('Choose a photo first.');if(busy)return;if(need('removeBg'))return;busy=true;$('remove').disabled=true;$('stage').classList.add('scan');
  const source=l.orig,same=()=>source===l.orig&&layers.includes(l);
  try{
    say('Looking for people… the first run downloads the AI and can take a while.');
    const{det,seg}=await loadAI(),count=det.detect(source).detections.length,result=personCut(source,seg);
    if(!same())return say('The photo changed. Press Remove background again.');
    if(result){l.cut=result;say(count?`${count} ${count>1?'people':'person'} detected. Background removed.`:'Person-like subject found. Background removed.')}
    else{l.cut=edgeCut(source,+$('tol').value);say('No person found, so the plain background was removed by color. Adjust edge tolerance and try again if needed.')}
    process(l);
  }catch(e){
    console.error(e);
    if(same()){l.cut=edgeCut(source,+$('tol').value);process(l);say('The AI could not load (check your internet). Removed the background by color instead.')}
  }finally{$('stage').classList.remove('scan');play('develop');busy=false;$('remove').disabled=false;commit()}
};
$('restore').onclick=()=>{const l=L();if(!l)return;l.cut=null;process(l)};

function save(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}
document.querySelectorAll('[data-f]').forEach(btn=>btn.onclick=async()=>{
  const f=btn.dataset.f;if(f==='pdf'&&need('pdf'))return;
  draw(true);play('flash');
  if(f==='png'){cv.toBlob(b=>save(b,'photo.png'),'image/png');return draw()}
  const o=mk(W,H),x=o.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,W,H);x.drawImage(cv,0,0);draw();
  if(f==='pdf'){
    if(!window.jspdf)return say('The PDF tool did not load. Check your internet and reload.');
    const w=W/dpi*25.4,h=H/dpi*25.4,pdf=new jspdf.jsPDF({unit:'mm',format:[w,h],orientation:w>h?'l':'p'});
    pdf.addImage(o.toDataURL('image/jpeg',.95),'JPEG',0,0,w,h);return pdf.save('photo.pdf');
  }
  o.toBlob(async b=>{const u=new Uint8Array(await b.arrayBuffer());if(u[3]===0xE0){u[13]=1;u[14]=u[16]=dpi>>8;u[15]=u[17]=dpi&255}save(new Blob([u],{type:'image/jpeg'}),'photo.jpg')},'image/jpeg',.95);
});
const take=f=>{if(f&&f.type.startsWith('image/'))addPhoto(f)};
addEventListener('dragover',e=>e.preventDefault());
addEventListener('drop',e=>{e.preventDefault();take(e.dataTransfer.files[0])});
addEventListener('paste',e=>take(e.clipboardData.files[0]));
addEventListener('input',e=>{if(e.target.type==='range')e.target.parentNode.dataset.v=e.target.value});
syncUI();setPage(toPx(21,'cm'),toPx(29.7,'cm'));commit();
