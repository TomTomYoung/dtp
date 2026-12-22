// The ordered list of frame IDs is the only link. A frame can belong to one
// article. Its text is a compatibility snapshot for Folio 1.0 readers.
function makeArticle(title,text,frames,auto=false){
 return {id:uid(),title,text,frames:frames.map(f=>f.id),indent:0,after:0,auto}
}
function articleFor(d,f){
 return f&&d.articles?.find(a=>a.frames.includes(f.id))
}
function frameIndex(d){
 const index=new Map();
 d.pages.forEach((p,i)=>p.items.forEach(f=>{
  if(f.type==='text')index.set(f.id,{f,p,i})
 }));
 return index
}
function articleFrames(d,a){
 const index=frameIndex(d);
 return a.frames.map(id=>index.get(id)).filter(Boolean)
}
function checkArticles(d,checkId,ok,bad){
 if(!Object.hasOwn(d,'articles'))return;
 if(!Array.isArray(d.articles))bad();
 const index=frameIndex(d);
 for(const a of d.articles){
  if(!a||typeof a.title!=='string'||typeof a.text!=='string'||!Array.isArray(a.frames)||
    typeof a.auto!=='boolean'||!ok(a.indent,0,5)||!ok(a.after,0,100))bad();
  checkId(a.id);
  for(const id of a.frames){
   if(!['p','skip'].includes(index.get(id)?.f.role))bad();
   index.delete(id)
  }
 }
}
const textProperties=['font','size','leading','tracking','bold','italic','align','vertical','cols','gap','color'];
function textStyle(f){
 return Object.fromEntries(textProperties.map(key=>[key,f[key]]))
}
function continuationFrame(d,model){
 const m=d.margin,w=d.w-2*m,h=d.h-2*m;
 if(w<10||h<10)return null;
 return txt(m,m,w,h,model.size,'',{...textStyle(model),role:model.role})
}
function distribute(a,entries){
 const stream=textCursor(a.text);
 let last;
 for(const {f,areas} of entries){
  const layout=f.hide?{used:0,lines:[],em:f.size*PT,start:stream.offset,end:stream.offset}:
   composeFrame(f,stream,areas,a);
  f.text=a.text.slice(layout.start,layout.end);
  layout.articleId=a.id;layout.overflow=false;
  frameLayouts.set(f,layout);
  if(!f.hide)last=layout
 }
 if(last)last.overflow=stream.offset<a.text.length;
 return stream
}
// Only generate continuation pages when explicitly requested by the editor.
// Opening, painting, exporting and undo must never add pages.
function extendArticle(d,a,entries,stream){
 const tail=entries.at(-1);
 const model=entries.findLast(e=>!e.f.hide)?.f;
 if(!model||stream.offset===a.text.length)return 0;
 const extra=[];
 while(stream.offset<a.text.length&&extra.length<500){
  const f=continuationFrame(d,model);
  if(!f)break;
  const layout=composeFrame(f,stream,[],a);
  if(!layout.used)break;
  f.text=a.text.slice(layout.start,layout.end);
  layout.articleId=a.id;frameLayouts.set(f,layout);
  const p=page(a.title||'本文',[f]);p.toc=false;
  extra.push(p);a.frames.push(f.id)
 }
 if(extra.length){
  frameLayouts.get(model).overflow=false;
  for(const p of extra.slice(0,-1))frameLayouts.get(p.items[0]).overflow=false;
  d.pages.splice(d.pages.indexOf(tail.p)+1,0,...extra);
  for(const p of extra)entries.push({p,f:p.items[0],areas:[]})
 }
 return extra.length
}
function reflow(d,grow=false){
 if(!d.articles?.length)return 0;
 const index=frameIndex(d);
 let count=0;
 for(const a of d.articles){
  // Moving a page changes reading order. Stacking changes within the page do not.
  const entries=a.frames.map(id=>index.get(id)).filter(Boolean).sort((l,r)=>l.i-r.i);
  a.frames=entries.map(e=>e.f.id);
  const extend=grow===a.id||(grow===true&&a.auto),previous=articleLayouts.get(a);
  // Moving an image only invalidates articles with a changed wrap rectangle.
  // Keep this transient state out of snapshots and saved projects.
  for(const e of entries)e.areas=wrapAreas(e.f,e.p);
  const geometry=JSON.stringify([a.indent,a.after,entries.map(({f,areas})=>[
   f.id,f.hide,f.w,f.h,f.vertical,f.cols,f.gap,f.size,f.tracking,f.leading,f.font,f.bold,f.italic,f.align,areas
  ])]);
  if(previous?.text===a.text&&previous.geometry===geometry&&!(extend&&previous.remaining)&&
    entries.every(({f},i)=>previous.frames[i]===f&&previous.slices[i]===f.text))continue;
  const stream=distribute(a,entries);
  const added=extend?extendArticle(d,a,entries,stream):0;
  count+=added;
  const remaining=a.text.length-stream.offset;
  const overset=remaining?glyphs(a.text.slice(stream.offset)).length:0;
  const total=entries.reduce((sum,{f})=>sum+frameLayouts.get(f).lines.reduce((n,l)=>n+l.line.length+Number(l.hard),0),overset);
  articleLayouts.set(a,{placed:stream.offset,remaining,overset,total,text:a.text,
   geometry:added?null:geometry,frames:entries.map(e=>e.f),slices:entries.map(e=>e.f.text)})
 }
 return count
}
function unlinkFrame(d,a,f){
 frameLayouts.delete(f);
 a.frames.splice(a.frames.indexOf(f.id),1);
 f.text=a.frames.length?'':a.text;
 if(!a.frames.length)d.articles.splice(d.articles.indexOf(a),1)
}
function linkFrames(d,a,frames){
 const owners=new Map(d.pages.flatMap(p=>p.items.map(f=>[f,p])));
 for(const f of frames){
  a.text+=f.text;
  a.frames.push(f.id);
  const p=owners.get(f);
  delete p.thread;delete p.part
 }
}
function splitManuscript(text,vertical,size,cols,leading,d=doc){
 const model=txt(0,0,1,1,size,'',{vertical,cols,leading});
 const result=[],thread=uid(),stream=textCursor(text.replace(/\r\n?/g,'\n'));
 while(stream.offset<stream.text.length){
  if(result.length===500)throw Error('1回の流し込みは500ページまでです。原稿を分けてください。');
  const f=continuationFrame(d,model);
  if(!f)throw Error('余白を小さくしてください。');
  const {start,end,used}=composeFrame(f,stream);
  if(!used)throw Error('文字が入りません。段数・余白・サイズを小さくしてください。');
  f.text=stream.text.slice(start,end);
  const p=page(Array.from(f.text.trim()).slice(0,18).join('')||'本文',[f]);
  p.toc=!result.length;p.thread=thread;p.part=result.length;result.push(p)
 }
 return result
}
