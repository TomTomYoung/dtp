const pictures=new Map(),PT=25.4/72,seg=new Intl.Segmenter('ja',{granularity:'grapheme'});
const measure=document.createElement('canvas').getContext('2d');
async function resolveImages(d){
 for(const [key,data] of Object.entries(d.assets)){
  if(pictures.get(key)?.src===data)continue;
  let img=new Image();img.src=data;await img.decode();pictures.set(key,img)
 }
}
function getPhoto(f){return pictures.get(f.src)||coast(f.src)}
const glyphs=s=>Array.from(seg.segment(s),o=>o.segment);
const fontOf=(f,px)=>(f.italic?'italic ':'')+(f.bold?'700 ':'400 ')+px+'px '+fonts[f.font];
const openMark=/[（「『【〈《〔［“‘(]$/,closeMark=/^[、。，．）」』】〉》〕］”’!?！？：；ぁぃぅぇぉっゃゅょー,.%)…]/;
const linesCache=new Map();
function typeset(f){
 let key=JSON.stringify([f.text,f.w,f.h,f.size,f.font,f.leading,f.tracking,f.gap,f.cols,f.vertical,f.bold,f.italic,f.align]);
 if(linesCache.has(key))return linesCache.get(key);
 const v=f.vertical,em=f.size*PT,step=em*f.leading,space=f.tracking*PT,cols=f.cols;
 const span=((v?f.h:f.w)-(cols-1)*f.gap)/cols,rows=Math.max(0,Math.floor(((v?f.w:f.h)-em+.00001)/step)+1);
 let lines=[],used=0,over=false;
 measure.font=fontOf(f,100);
 const widths=new Map();
 function width(g){if(v)return em;if(!widths.has(g))widths.set(g,measure.measureText(g).width*em/100);return widths.get(g)}
 let s=f.text, index=0, count=0, iterator=seg.segment(s)[Symbol.iterator]();
 let current=iterator.next(),queue=[];
 while((queue.length||!current.done)&&count<rows*cols){
  let line=[],l=0,hard=false;
  while(queue.length||!current.done){
   let g;
   if(queue.length)g=queue.shift();else{g=current.value.segment;current=iterator.next()}
   if(g.includes('\n')){hard=true;used+=g.length;break}
   let a=width(g);
   if(l+a+(line.length?space:0)>span+.0001){
    if(!line.length){over=true;queue.unshift(g);break}
    queue.unshift(g);
    if(line.length>1&&(closeMark.test(g)||openMark.test(line.at(-1).g))){
     let last=line.pop();l-=last.width+space;used-=last.g.length;queue.unshift(last.g)
    }
    if(line.length>3&&/[A-Za-z]/.test(g)&&/[A-Za-z]/.test(line.at(-1).g)){
     let n=line.findLastIndex(o=>!/[A-Za-z]/.test(o.g));
     if(n>=0)while(line.length>n+1){let last=line.pop();l-=last.width+space;used-=last.g.length;queue.unshift(last.g)}
    }
    break
   }
   if(line.length)l+=space;
   line.push({g,width:a,offset:l});l+=a;used+=g.length;
   if(line.length>6000){over=true;break}
  }
  if(over)break;
  const start=(f.align==='right'?span-l:f.align==='center'?(span-l)/2:0)+Math.floor(count/rows)*(span+f.gap);
  lines.push({line,start,cross:count%rows*step});count++
 }
 const result={lines,used,overflow:over||used<s.length,em};
 if(linesCache.size>=400)linesCache.clear();
 linesCache.set(key,result);return result
}
function drawText(c,f){
 let {lines,em}=typeset(f);c.fillStyle=f.color;
 // Render at constant font size to keep metrics consistent at thumbnail and press resolutions.
 c.save();c.scale(em/100,em/100);let k=100/em;
 c.font=fontOf(f,100);c.textBaseline='alphabetic';
 let m=c.measureText(f.font==='latin'||f.font==='ui'||f.font==='mono'?'Ag':'国'),baseline=(100+m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2;
 for(let {line,start,cross} of lines){
  for(let {g,offset} of line){
   let a=(start+offset)*k,b=cross*k;
   if(!f.vertical)c.fillText(g,a,b+baseline);
   else{
    c.save();c.translate(f.w*k-b-50,a+50);
    if(/[、。，．]/.test(g))c.translate(48,-49);
    if(/^[\x21-\x7e（）「」『』《》〈〉【】ー…―～]$/.test(g))c.rotate(Math.PI/2);
    c.fillText(g,-c.measureText(g).width/2,baseline-50);c.restore()
   }
  }
 }
 c.restore()
}
function drawItem(c,f){
 if(f.hide)return;
 c.save();c.globalAlpha=f.opacity/100;
 let {x,y,w,h}=f;c.translate(x+w/2,y+h/2);c.rotate(f.angle*Math.PI/180);c.translate(-w/2,-h/2);
 c.fillStyle=f.color;c.beginPath();c.rect(0,0,w,h);c.clip();
 if(f.type==='text')drawText(c,f);
 else if(f.type==='image'){
  const img=getPhoto(f),r=Math[f.fit==='contain'?'min':'max'](w/img.width,h/img.height);
  const dw=img.width*r,dh=img.height*r;
  c.imageSmoothingQuality='high';c.drawImage(img,(w-dw)*f.fx/100,(h-dh)*f.fy/100,dw,dh);
 }else if(f.type==='oval'){
  c.beginPath();c.ellipse(w/2,h/2,w/2,h/2,0,0,2*Math.PI);c.fill()
 }else c.fillRect(0,0,w,h);
 c.restore()
}
function bleedFor(d,i,mode='none',first=0){
 const a=mode==='print'?d.bleed:mode==='kdp'?3.175:0;
 const left=Boolean((i-first)%2)!==!!d.rtl;
 return {l:mode==='kdp'&&!left?0:a,r:mode==='kdp'&&left?0:a,t:a,b:a}
}
function paintPage(d,i,scale,canvas=document.createElement('canvas'),mode='none',first=0){
 const b=bleedFor(d,i,mode,first),w=d.w+b.l+b.r,h=d.h+b.t+b.b,p=d.pages[i];
 const cw=Math.round(w*scale),ch=Math.round(h*scale);
 if(cw*ch>64000000||cw>15000||ch>15000)throw Error('用紙が大きすぎます。出力解像度を下げてください。');
 if(canvas.width!==cw)canvas.width=cw;if(canvas.height!==ch)canvas.height=ch;
 const c=canvas.getContext('2d',{alpha:false});c.setTransform(cw/w,0,0,ch/h,0,0);c.fillStyle=p.bg;c.fillRect(0,0,w,h);c.translate(b.l,b.t);
 if(p.panels)drawCover(c,p.panels);else for(let f of p.items)drawItem(c,f);
 if(d.folioNum&&(!d.cover||i>0)){
  const left=Boolean((i-first)%2)!==!!d.rtl;
  drawItem(c,label(10,d.h-10,d.w-20,9,String(i+1-(d.cover?1:0)),{align:left?'left':'right'}))
 }
 return canvas
}
function audit(d,kdp=false,bleed=false,first=+(kdp&&d.cover)){
 let issues=[],n=d.pages.length-first;
 const warn=(i,msg)=>issues.push({i,msg});
 if(!d.title.trim())warn(-1,'書名が未入力です');
 if(!d.author.trim())warn(-1,'著者名が未入力です');
 if(kdp&&n<24)warn(-1,'本文が24ページ未満です。KDPの判型・印刷条件を確認してください');
 if(kdp&&n%2)warn(-1,'本文が奇数ページです。最終ページの追加を検討してください');
 const gutter=n<=150?9.6:n<=300?12.7:n<=500?15.9:n<=700?19.1:22.3;
 for(let i=first;i<d.pages.length;i++){
  const p=d.pages[i],b=bleedFor(d,i,bleed?'kdp':'none',first);
  let notes=new Set();
  if(!p.items.some(f=>!f.hide))notes.add('空白ページ');
  for(let f of p.items){
   if(f.hide)continue;
   let {x,y,w,h}=f;
   if(f.type==='text'){
    if(typeset(f).overflow)notes.add('文字あふれ');
    if(!f.text.trim())notes.add('空のテキスト枠');
    if(f.size<7&&kdp)notes.add('7 pt 未満の文字');
    const a=f.angle*Math.PI/180,dx=(Math.abs(w*Math.cos(a))+Math.abs(h*Math.sin(a))-w)/2,dy=(Math.abs(h*Math.cos(a))+Math.abs(w*Math.sin(a))-h)/2;
    let l=x-dx,r=d.w-x-w-dx,t=y-dy,bt=d.h-y-h-dy,odd=Boolean((i-first)%2)!==!!d.rtl;
    if(Math.min(l,r,t,bt)<-.01)notes.add('テキスト枠が仕上がり線の外側');
    else if(kdp&&(Math.min(t,bt,odd?l:r)<9.5||(odd?r:l)<gutter))notes.add('文字枠がKDPの余白目安に接近');
   }
   if(f.type==='image'){
    const img=getPhoto(f),ppi=Math[f.fit==='contain'?'max':'min'](img.width/w,img.height/h)*25.4;
    if(ppi<299)notes.add('低解像度の画像（'+Math.round(ppi)+' ppi）');
    if(!f.alt.trim())notes.add('画像の代替テキストなし')
   }
   if(bleed&&f.type!=='text'&&((b.l&&x<=0&&x>-b.l)||(b.r&&x+w>=d.w&&x+w<d.w+b.r)||(y<=0&&y>-b.t)||(y+h>=d.h&&y+h<d.h+b.b)))notes.add('端にある図版の塗り足し不足')
  }
  for(let msg of notes)warn(i,msg)
 }
 return issues
}

// Combine two cover panels without changing their trim dimensions or drawing page numbers.
function wrapCover(d,spine,spineColor){
 if(d.pages.length<2)throw Error('表紙と裏表紙の2ページ以上が必要です。');
 const id='wrap',bleed=3.175;
 return {...d,w:2*d.w+spine+2*bleed,h:d.h+2*bleed,folioNum:false,
  pages:[{id,bg:spineColor,items:[],panels:{trimW:d.w,trimH:d.h,spine,bleed,leaves:d.rtl?[d.pages[0],d.pages.at(-1)]:[d.pages.at(-1),d.pages[0]]}}]}
}
function drawCover(c,panels){
 const {trimW,trimH,spine,bleed,leaves}=panels;
 for(let j=0;j<2;j++){
  let p=leaves[j],start=j?trimW+bleed+spine:0;
  c.save();c.translate(start,0);c.beginPath();c.rect(0,0,trimW+bleed,trimH+bleed*2);c.clip();
  c.fillStyle=p.bg;c.fillRect(0,0,trimW+bleed,trimH+bleed*2);c.translate(j?0:bleed,bleed);
  for(let f of p.items){
   if(['image','rect'].includes(f.type)&&f.x<=0&&f.y<=0&&f.x+f.w>=trimW&&f.y+f.h>=trimH&&f.angle===0){
    // Scale only edge-to-edge backdrops to extend past the cut.
    const x=Math.min(-bleed,f.x),y=Math.min(-bleed,f.y);
    drawItem(c,{...f,x,y,w:Math.max(trimW+bleed,f.x+f.w)-x,h:Math.max(trimH+bleed,f.y+f.h)-y})
   }else drawItem(c,f)
  }
  c.restore()
 }
}
