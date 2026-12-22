// Store immutable snapshots of the document structure. Asset data stays shared across undo states.
let db,saveTimer,revision=0,savedRev=0,started=false;
function openDatabase(){return new Promise((resolve,reject)=>{
 let req=indexedDB.open('Folio:DTP',1);
 req.onupgradeneeded=()=>req.result.createObjectStore('draft');
 req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)
})}
function draftRead(){return new Promise((resolve,reject)=>{
 let r=db.transaction('draft').objectStore('draft').get('recent');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)
})}
function saved(state){$('#saved').innerHTML=icon(state==='保存済み'?'cloud':'edit')+state}
function storeDraft(){
 clearTimeout(saveTimer);
 if(!db){saved('端末保存のみ');return}
 const rev=revision;
 try{
  let t=db.transaction('draft','readwrite');t.objectStore('draft').put({doc,at},'recent');
  t.oncomplete=()=>{if(rev===revision){savedRev=rev;saved('保存済み')}};
  t.onabort=()=>{saved('保存失敗');toast('自動保存できません。上部の保存からファイルに保存してください。')}
 }catch(e){saved('保存失敗')}
}
function changed(){revision++;saved('編集中');clearTimeout(saveTimer);saveTimer=setTimeout(storeDraft,480)}
function snapshot(){
 const {assets,...base}=doc;return {doc:{...clone(base),assets:{...assets}},at,sel}
}
function checkpoint(){
 historyBack.push(snapshot());if(historyBack.length>60)historyBack.shift();historyForward=[]
}
function cleanAssets(){
 const used=new Set(doc.pages.flatMap(p=>p.items.filter(f=>f.type==='image').map(f=>f.src)));
 for(let id in doc.assets)if(!used.has(id))delete doc.assets[id]
}
function reflowEditor(grow=false){
 const currentPage=pageOf(),added=reflow(doc,grow);
 if(added){at=doc.pages.indexOf(currentPage);toast('続きのページを '+added+' 枚追加しました')}
 return added
}
function done(reveal=false,keep=false,grow=false){cleanAssets();reflowEditor(grow);changed();render(reveal,keep)}
function mutate(fn,reveal=false,keep=false,grow=false){checkpoint();fn();done(reveal,keep,grow)}
function restore(forward){
 const from=forward?historyForward:historyBack,to=forward?historyBack:historyForward;
 if(!from.length)return;
 to.push(snapshot());({doc,at,sel}=from.pop());typing=null;reflowEditor();changed();render(true)
}
function go(i,selectId=null){
 at=cl(i,0,doc.pages.length-1);sel=selectId;rightTab='prop';typing=null;render(true)
}
function goDelta(dir){let g=current();if(dir>0&&g.at(-1)<doc.pages.length-1)go(g.at(-1)+1);if(dir<0&&g[0]>0)go(g[0]-1)}
let thumbnailTimer;
function change(key,v,live=false){
 let [area,k]=key.split('.'),o=area==='d'?doc:area==='p'?pageOf():area==='a'?articleFor(doc,itemOf()):itemOf();
 if(area==='v'){if(k==='guides')guides=v;else snap=v;canvasView();updateUI();return}
 if(!o||o[k]===v)return;
 if((k==='bg'||k==='color')&&!/^#[\da-f]{6}$/i.test(v)){toast('カラーコードを #RRGGBB で指定してください');panelView(true);return}
 if(k==='format'&&!sizes[v]){panel.querySelector('[data-k="d.w"]').focus();return}
 if(!live||!typing)checkpoint();
 if(k==='format')[doc.w,doc.h]=sizes[v];else o[k]=v;
 const grow=area==='a'?(o.auto?o.id:false):area==='f'&&growthTarget(o);
 const added=reflowEditor(grow);
 changed();canvasView();updateUI();
 if(!live){rail();panelView(true)}
 else{
  if(added)rail();
  if(k==='text'){
   if(area==='a'){
    articleStatus(o,itemOf());
    clearTimeout(thumbnailTimer);
    if(!added)thumbnailTimer=setTimeout(()=>rail(),320)
   }
   else panel.querySelector('textarea + .line small').textContent=v.length+' 文字'
  }
 }
}
panel.addEventListener('input',e=>{
 let el=e.target,k=el.dataset.k;if(!k||!['textarea','text','color'].includes(el.type))return;
 if(el.type==='text'&&/(bg|color)$/.test(k))return;
 change(k,el.value,true);typing=el
});
panel.addEventListener('change',e=>{
 let el=e.target,k=el.dataset.k;if(!k)return;
 if(typing===el){typing=null;clearTimeout(thumbnailTimer);rail();if(el.type==='color')panelView(true);return}
 let val=el.type==='checkbox'?el.checked:el.type==='number'?round(cl(Number(el.value)||0,+el.min,+el.max)):el.value;
 if(k==='f.cols')val=Math.round(val);
 if(el.type==='number')el.value=val;
 change(k,val)
});
panel.addEventListener('focusout',e=>{if(e.target===typing)typing=null});
function addItem(f){
 mutate(()=>{pageOf().items.push(f);sel=f.id;mode='pick';rightTab='prop'});
}
function growthTarget(f){
 if(f?.type==='image'&&f.wrap)return true;
 const a=articleFor(doc,f);return a?.auto?a.id:false
}
function selected(fn,keep=true,grow=true){
 const f=itemOf();if(!f||f.lock){toast(f?'先にロックを解除してください':'対象を選択してください');return}
 mutate(()=>fn(f),false,keep,grow&&growthTarget(f))
}
function duplicate(f,offset=4){
 let copy=clone(f);copy.id=uid();copy.x=cl(copy.x+offset,-copy.w+1,doc.w-1);copy.y=cl(copy.y+offset,-copy.h+1,doc.h-1);copy.lock=false;return copy
}
function reorderPage(i,j){
 if(i===j||j<0||j>=doc.pages.length)return;
 mutate(()=>{doc.pages.splice(j,0,doc.pages.splice(i,1)[0]);at=j;sel=null},true)
}
let dragIndex=-1;
$('#rail').ondragstart=e=>{const el=e.target.closest('.thumb');if(!el)return;dragIndex=+el.dataset.a.split(':')[1];e.dataTransfer.setData('text/plain',String(dragIndex))};
$('#rail').ondragover=e=>e.preventDefault();
$('#rail').ondrop=e=>{e.preventDefault();let el=e.target.closest('.thumb');if(el&&dragIndex>=0)reorderPage(dragIndex,+el.dataset.a.split(':')[1]);dragIndex=-1};
$('#rail').ondragend=()=>dragIndex=-1;
function hit(f,x,y){
 if(f.lock||f.hide)return false;
 const a=-f.angle*Math.PI/180,u=x-f.x-f.w/2,v=y-f.y-f.h/2;
 return Math.abs(u*Math.cos(a)-v*Math.sin(a))<=Math.max(1.4,f.w/2)&&Math.abs(u*Math.sin(a)+v*Math.cos(a))<=Math.max(1.4,f.h/2)
}
view.onpointerdown=e=>{
 if(e.button!==0&&e.button!==1)return;
 menu.hidden=true;
 const page=e.target.closest('.sheet');
 drag={px:e.clientX,py:e.clientY,left:view.scrollLeft,top:view.scrollTop};
 if(mode==='pan'||e.button===1||preview){drag.pan=true;view.setPointerCapture(e.pointerId);view.style.cursor='grabbing';return}
 if(!page){drag=null;sel=null;panelView();outline();rail();return}
 const r=page.getBoundingClientRect(),x=(e.clientX-r.left)/scale,y=(e.clientY-r.top)/scale;
 const same=at===+page.dataset.page;at=+page.dataset.page;
 let f=same&&e.target.closest('.selection')?itemOf():pageOf().items.findLast(it=>hit(it,x,y));
 if(!e.target.dataset.edge&&articleFor(doc,f)){
  const wrapped=pageOf().items.findLast(it=>it.type==='image'&&it.wrap&&hit(it,x,y));
  if(wrapped)f=wrapped
 }
 sel=f?.id||null;rightTab='prop';
 if(!f)drag=null;
 else{Object.assign(drag,{old:{...f},edge:e.target.dataset.edge||''});view.setPointerCapture(e.pointerId)}
 outline();panelView();rail();updateUI()
};
function snapped(v,extent,total){
 if(!snap)return v;
 let choices=[0,doc.margin,total/2,total-doc.margin,total];
 for(let d of choices)for(let n of [0,extent,extent/2])if(Math.abs(v+n-d)<Math.min(1.6,4/scale))return d-n;
 return v
}
view.onpointermove=e=>{
 if(!drag)return;
 let a=e.clientX-drag.px,b=e.clientY-drag.py;
 if(drag.pan){view.scrollTo(drag.left-a,drag.top-b);return}
 if(!drag.moved&&Math.abs(a)+Math.abs(b)<3)return;
 if(!drag.moved){checkpoint();drag.moved=true}
 let f=itemOf(),o=drag.old,edge=drag.edge,x=a/scale,y=b/scale;
 if(!f)return;
 if(!edge){
  f.x=round(cl(e.altKey?o.x+x:snapped(o.x+x,o.w,doc.w),-o.w+1,doc.w-1));f.y=round(cl(e.altKey?o.y+y:snapped(o.y+y,o.h,doc.h),-o.h+1,doc.h-1))
 }else{
  let rad=o.angle*Math.PI/180,c=Math.cos(rad),s=Math.sin(rad),u=c*x+s*y,v=c*y-s*x;
  const ew=edge.includes('w')?-1:edge.includes('e')?1:0,ns=edge.includes('n')?-1:edge.includes('s')?1:0;
  f.w=round(cl(o.w+ew*u,.1,2000));f.h=round(cl(o.h+ns*v,.1,2000));
  if(e.shiftKey&&ew&&ns)f.h=round(cl(f.w*o.h/o.w,.1,2000));
  let dx=ew*(f.w-o.w)/2,dy=ns*(f.h-o.h)/2;
  f.x=round(cl(o.x+(o.w-f.w)/2+c*dx-s*dy,-2000,2000));f.y=round(cl(o.y+(o.h-f.h)/2+s*dx+c*dy,-2000,2000))
 }
 reflowEditor();
 for(const i of current()){
  const canvas=$('[data-page="'+i+'"] canvas');
  paintPage(doc,i,canvas.width/doc.w,canvas)
 }
 outline()
};
function endDrag(){
 if(!drag)return;
 const moved=drag.moved;drag=null;
 if(moved)done(false,true,growthTarget(itemOf()));else updateUI()
}
view.onpointerup=view.onpointercancel=view.onlostpointercapture=endDrag;
view.ondblclick=()=>{if(!preview&&mode==='pick'&&!itemOf()?.lock){if(itemOf()?.type==='text')action('editText');if(itemOf()?.type==='image')action('replace')}};
view.onscroll=rulers;
function magnify(factor){
 let u=(view.scrollLeft+view.clientWidth/2-spread.offsetLeft)/scale,v=(view.scrollTop+view.clientHeight/2-spread.offsetTop)/scale;
 zoom=factor?cl(scale*factor,.22,14):0;canvasView(!zoom);
 if(zoom)view.scrollTo(spread.offsetLeft+u*scale-view.clientWidth/2,spread.offsetTop+v*scale-view.clientHeight/2);
 updateUI()
}
view.addEventListener('wheel',e=>{if(e.ctrlKey||e.metaKey){e.preventDefault();magnify(e.deltaY<0?1.12:1/1.12)}},{passive:false});
let replaceTarget=null;
async function importPictures(files,target){
 try{
  let images=[];
  for(let file of files){
   if(!['image/jpeg','image/png','image/webp'].includes(file.type))throw Error('JPEG / PNG / WebP を選択してください。');
   let url=await new Promise((resolve,reject)=>{let r=new FileReader();r.onerror=reject;r.onload=()=>resolve(r.result);r.readAsDataURL(file)});
   const img=new Image();img.src=url;await img.decode();
   if(file.type==='image/webp'){let c=document.createElement('canvas');c.width=img.width;c.height=img.height;c.getContext('2d').drawImage(img,0,0);url=c.toDataURL('image/png')}
   const id=uid();pictures.set(id,img);images.push({id,url,img})
  }
  if(!images.length)return;
  mutate(()=>{
   for(let {id,url,img} of images){
    doc.assets[id]=url;
    let f=pageOf().items.find(f=>f.id===target);
    if(f){f.src=id;f.alt='';target=null}
    else{
     let r=Math.min(doc.w*.78/img.width,doc.h*.74/img.height),w=img.width*r,h=img.height*r;
     f=photo(id,round((doc.w-w)/2),round((doc.h-h)/2),Math.max(.1,round(w)),Math.max(.1,round(h)),'');
     pageOf().items.push(f)
    }
    sel=f.id;rightTab='prop'
   }
  },false,false,!!target)
 }catch(err){toast('画像を開けませんでした。'+err.message)}
}
$('#imgInput').onchange=e=>{importPictures([...e.target.files],replaceTarget);e.target.value='';replaceTarget=null};
view.ondragover=e=>e.preventDefault();view.ondrop=e=>{e.preventDefault();importPictures([...e.dataTransfer.files])};
window.addEventListener('paste',e=>{if(!isInput(e.target)&&!dialog.open&&e.clipboardData.files.length){e.preventDefault();importPictures([...e.clipboardData.files])}});
function replaceDoc(d,index=0){mutate(()=>{doc=d;at=index;sel=null;zoom=0;duo=doc.pages.length>1;mode='pick';leftTab='pages';rightTab='prop'},true)}
$('#openInput').onchange=async e=>{
 let file=e.target.files[0];e.target.value='';if(!file)return;
 try{
  const d=validate(JSON.parse(await file.text()));await resolveImages(d);replaceDoc(d);toast('プロジェクトを開きました')
 }catch(err){toast('読み込みエラー　'+err.message)}
};
window.addEventListener('beforeunload',e=>{if(savedRev!==revision){storeDraft();e.preventDefault();e.returnValue=''}});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&started&&revision!==savedRev)storeDraft()});
function isInput(e){return /^(INPUT|TEXTAREA|SELECT)$/.test(e.tagName)}
window.addEventListener('keydown',e=>{
 if(e.isComposing||busy||dialog.open)return;
 const mod=e.ctrlKey||e.metaKey,key=e.key.toLowerCase();
 if(mod&&key==='s'){e.preventDefault();action('save');return}
 if(isInput(e.target)){if(key==='enter'&&e.target.tagName==='INPUT')e.target.blur();return}
 if(key==='escape'){menu.hidden=true;closeMobile();action(preview?'preview':'deselect');return}
 let a=mod?{z:e.shiftKey?'redo':'undo',y:'redo',o:'open',d:'duplicate',c:'copy',v:'paste'}[key]:{w:'preview',v:'pick',h:'pan',g:'guides',t:'text',i:'image','0':'fit',delete:'remove',backspace:'remove',pageup:'prev',pagedown:'next'}[key];
 if(key.startsWith('arrow')){
  e.preventDefault();
  let dx=(key==='arrowleft'?-1:key==='arrowright'?1:0),dy=(key==='arrowup'?-1:key==='arrowdown'?1:0);
  if(preview||!sel)goDelta(dy||dx*(doc.rtl?-1:1));
  else selected(f=>{f.x=cl(f.x+dx*(e.shiftKey?5:1),-2000,2000);f.y=cl(f.y+dy*(e.shiftKey?5:1),-2000,2000)});
  return
 }
 if(a&&(!preview||['preview','next','prev','fit'].includes(a))){if(a==='paste'&&!clip)return;e.preventDefault();action(a)}
});
