const utf=s=>new TextEncoder().encode(s);
function bytes(url){return Uint8Array.from(atob(url.split(',')[1]),x=>x.charCodeAt(0))}
function binary(n,l=4){return Uint8Array.from({length:l},(_,i)=>n>>>(8*i)&255)}
const crcTable=Uint32Array.from({length:256},(_,i)=>{for(let j=0;j<8;j++)i=i&1?0xedb88320^(i>>>1):i>>>1;return i>>>0});
function zip(entries,type='application/zip'){
 let offset=0,local=[],catalog=[],names=Object.keys(entries),sum=0;
 for(let name of names){
  const file=utf(name),value=entries[name],data=typeof value==='string'?utf(value):value;
  let crc=-1;for(let u of data)crc=crcTable[(crc^u)&255]^(crc>>>8);
  const hdr=[binary(20,2),binary(0,4),binary(0,2),binary(0x5021,2),binary(~crc),binary(data.length),binary(data.length),binary(file.length,2),binary(0,2)];
  local.push(binary(0x04034b50),...hdr,file,data);
  catalog.push(binary(0x02014b50),binary(20,2),...hdr,new Uint8Array(10),binary(offset),file);
  offset+=30+file.length+data.length;sum+=46+file.length;
 }
 if(names.length>=65535||offset+sum>0xffffffff)throw Error('ファイルが大きすぎます。分冊してください。');
 return new Blob([...local,...catalog,binary(0x06054b50),binary(0),binary(names.length,2),binary(names.length,2),binary(sum),binary(offset),binary(0,2)],{type})
}
const pause=()=>new Promise(r=>setTimeout(r,0));
function jpeg(canvas,q=.94){const url=canvas.toDataURL('image/jpeg',q);if(!url.startsWith('data:image/jpeg'))throw Error('画像化に失敗しました。');return url}
function raster(d,i,long=2400){return paintPage(d,i,long/Math.max(d.w,d.h))}
// Join only consecutive visible ranges, preserving explicit TOC breaks,
// independent headings, images, skipped frames and custom reading order.
function readingRuns(pages){
 let previous;
 return pages.map(p=>{
  if(p.toc||p.thread)previous=null;
  const items=[];
  for(const f of reading(p)){
   const layout=frameLayouts.get(f);
   if(layout&&previous&&layout.articleId===previous.id&&layout.start===previous.end){
    previous.item.text+=f.text;previous.end=layout.end
   }else if(layout){
    const item={...f};
    items.push(item);previous={id:layout.articleId,end:layout.end,item}
   }else{items.push(f);previous=null}
  }
  if(p.thread)previous=null;
  return items
 })
}
function contentText(p){return readingRuns([p])[0].map(f=>f.type==='text'?f.text:f.alt).filter(Boolean).join('\n')}
async function makePDF(d,{mode='none',first=0,dpi=300}={},progress=()=>{}){
 const chunks=[],offsets=[0],N=d.pages.length-first;
 if(N<=0)throw Error('本文ページがありません。');
 let offset=0;
 function out(value){let part=typeof value==='string'?utf(value):value;chunks.push(part);offset+=part.length}
 function obj(id,source,stream){
  offsets[id]=offset;out(id+' 0 obj\n'+source+'\n');
  if(stream){out('stream\n');out(stream);out('\nendstream\n')}
  out('endobj\n')
 }
 out('%PDF-1.4\n%âãÏÓ\n');
 obj(1,'<< /Type /Catalog /Pages 2 0 R >>');
 obj(2,'<< /Type /Pages /Count '+N+' /Kids ['+Array.from({length:N},(_,j)=>(3+j*3)+' 0 R').join(' ')+'] >>');
 let c=document.createElement('canvas');
 for(let i=first;i<d.pages.length;i++){
  progress(i-first+1,N);await pause();
  let id=3+(i-first)*3,b=bleedFor(d,i,mode,first);
  const pt=mm=>(mm/PT).toFixed(4),w=pt(d.w+b.l+b.r),h=pt(d.h+b.t+b.b);
  paintPage(d,i,dpi/25.4,c,mode,first);let data=bytes(jpeg(c,.975));
  const trim=mode==='print'?' /TrimBox ['+[pt(b.l),pt(b.b),pt(b.l+d.w),pt(b.b+d.h)].join(' ')+'] /BleedBox [0 0 '+w+' '+h+']':'';
  obj(id,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+w+' '+h+']'+trim+' /Resources << /XObject << /I '+(id+1)+' 0 R >> >> /Contents '+(id+2)+' 0 R >>');
  obj(id+1,'<< /Type /XObject /Subtype /Image /Width '+c.width+' /Height '+c.height+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+data.length+' >>',data);
  let cmds=utf('q '+w+' 0 0 '+h+' 0 0 cm /I Do Q');
  obj(id+2,'<< /Length '+cmds.length+' >>',cmds)
 }
 let start=offset;out('xref\n0 '+offsets.length+'\n0000000000 65535 f \n');
 offsets.slice(1).forEach(n=>out((''+n).padStart(10,'0')+' 00000 n \n'));
 out('trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+start+'\n%%EOF\n');
 return new Blob(chunks,{type:'application/pdf'})
}
const xdecl='<?xml version="1.0" encoding="utf-8"?>\n';
async function makeEpub(d,fixed=false,vertical=false,progress=()=>{}){
 const data={mimetype:'application/epub+zip','META-INF/container.xml':xdecl+'<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="EPUB/package.opf" media-type="application/oebps-package+xml"/></rootfiles></container>'};
 let manifest='',spine='',nav='',firstBody='',res='',coverId='',hasPages=0;
 function add(id,path,mime,value,prop=''){
  manifest+='<item id="'+id+'" href="'+path+'" media-type="'+mime+'"'+(prop?' properties="'+prop+'"':'')+'/>';data['EPUB/'+path]=value
 }
 const lang=d.lang;
 const xhtml=(title,body,extra='')=>xdecl+'<!DOCTYPE html><html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="'+lang+'" lang="'+lang+'"><head><title>'+xml(title)+'</title><link rel="stylesheet" type="text/css" href="layout.css"/>'+extra+'</head><body>'+body+'</body></html>';
 add('css','layout.css','text/css',fixed?'html,body{margin:0;padding:0}img{display:block;width:100%;height:auto}':'img{max-width:100%;max-height:95vh}figure{text-align:center;margin:1em 0}p{line-height:1.7;margin:0 0 .45em}h1,h2{break-after:avoid}'+(vertical?'html{-webkit-writing-mode:vertical-rl;writing-mode:vertical-rl}':''));
 const resources=new Map();
 const runs=!fixed&&d.articles?.length?readingRuns(d.pages.map((p,i)=>i===0&&d.cover?{...p,items:[]}:p)):null;
 for(let i=0;i<d.pages.length;i++){
  progress(i+1,d.pages.length);await pause();
  let p=d.pages[i],n=i+1,title=p.title||'ページ '+n,path='p'+n+'.xhtml',body='',extra='';
  const isCover=d.cover&&!i;
  // A mechanical page break in a manuscript is not a paragraph break.
  if(!fixed&&!isCover&&p.thread&&p.items.length===1&&p.items[0].type==='text'&&p.items[0].role==='p'&&!p.items[0].hide){
   let full=p.items[0].text,part=p.part;
   while(i+1<d.pages.length){
    let q=d.pages[i+1],block=q.items[0];
    if(q.toc||q.thread!==p.thread||q.part!==part+1||q.items.length!==1||block.type!=='text'||block.role!=='p'||block.hide)break;
    full+=block.text;i++;part++
   }
   p={...p,items:[{...p.items[0],text:full}]}
  }
  if(fixed||isCover){
   const canvas=raster(d,i,isCover?2560:2400),id='pic'+n;
   if(fixed){
    res=canvas.width+'x'+canvas.height;
    extra='<meta name="viewport" content="width='+canvas.width+',height='+canvas.height+'"/>';
   }
   if(isCover)coverId=id;
   add(id,id+'.jpg','image/jpeg',bytes(jpeg(canvas)),isCover?'cover-image':'');
   body='<div'+(isCover?' epub:type="cover"':'')+'><img src="'+id+'.jpg" alt="'+xml(contentText(p)||title)+'"/></div>';
   canvas.width=1;
  }else{
   for(let f of (runs&&!p.thread?runs[i]:reading(p))){
    if(f.hide||f.role==='skip')continue;
    if(f.type==='text'){
     let tag=['h1','h2'].includes(f.role)?f.role:'p';
     if(f.text.trim())body+=f.text.split('\n').map(line=>'<'+tag+'>'+(xml(line)||'&#160;')+'</'+tag+'>').join('');
    }
    if(f.type==='image'){
     if(!resources.has(f.src)){
      let id='ill'+resources.size,url=d.assets[f.src]||jpeg(getPhoto(f)),png=url.startsWith('data:image/png'),file=id+(png?'.png':'.jpg');
      add(id,file,png?'image/png':'image/jpeg',bytes(url));resources.set(f.src,file)
     }
     body+='<figure><img src="'+resources.get(f.src)+'" alt="'+xml(f.alt)+'"/></figure>'
    }
   }
  }
  if(!body)continue;
  if(!isCover&&!firstBody)firstBody=path;
  add('page'+n,path,'application/xhtml+xml',xhtml(title,body,extra));
  spine+='<itemref idref="page'+n+'"/>';hasPages++;
  if(p.toc)nav+='<li><a href="'+path+'">'+xml(title)+'</a></li>'
 }
 if(!hasPages||(!firstBody&&d.cover))throw Error('本文がありません。表紙設定と読み順を確認してください。');
 let links='<nav epub:type="toc" id="toc"><h1>'+(lang==='ja'?'目次':'Contents')+'</h1><ol>'+(nav||'<li><a href="'+firstBody+'">'+xml(d.title)+'</a></li>')+'</ol></nav>';
 links+='<nav epub:type="landmarks" hidden="hidden"><h2>Landmarks</h2><ol>'+(coverId?'<li><a epub:type="cover" href="p1.xhtml">Cover</a></li>':'')+'<li><a epub:type="bodymatter" href="'+firstBody+'">Start</a></li></ol></nav>';
 add('nav','nav.xhtml','application/xhtml+xml',xhtml('Contents',links),'nav');
 const rtl=vertical||d.rtl;
 const meta='<meta property="rendition:layout">'+(fixed?'pre-paginated':'reflowable')+'</meta>'+(fixed?'<meta property="rendition:orientation">auto</meta><meta property="rendition:spread">none</meta><meta name="original-resolution" content="'+res+'"/>':'')+
 '<meta name="primary-writing-mode" content="'+(vertical?'vertical-rl':rtl?'horizontal-rl':'horizontal-lr')+'"/>'+(coverId?'<meta name="cover" content="'+coverId+'"/>':'');
 data['EPUB/package.opf']=xdecl+'<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="uid" xml:lang="'+lang+'"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:identifier id="uid">urn:folio:'+d.id+(fixed?'-fxl':vertical?'-vert':'-flow')+'</dc:identifier><dc:title>'+xml(d.title||'無題')+'</dc:title><dc:language>'+lang+'</dc:language>'+(d.author?'<dc:creator>'+xml(d.author)+'</dc:creator>':'')+'<meta property="dcterms:modified">'+new Date().toISOString().slice(0,19)+'Z</meta>'+meta+'</metadata><manifest>'+manifest+'</manifest><spine page-progression-direction="'+(rtl?'rtl':'ltr')+'">'+spine+'</spine></package>';
 return zip(data,'application/epub+zip')
}
// Serialized into the self-contained web edition. Only flattened visible pages are shipped.
function reader(){
 const by=s=>document.querySelector(s),pages=[...document.querySelectorAll('figure')],select=by('select'),view=by('main'),rtl=document.body.dataset.dir==='rtl';
 let i=0,start;
 function show(n){
  i=Math.min(pages.length-1,Math.max(0,n));pages.forEach((p,k)=>p.hidden=i!==k);
  select.selectedIndex=i;by('output').textContent=(i+1)+' / '+pages.length;
  by('#prev').disabled=i===0;by('#next').disabled=i===pages.length-1;
  view.scrollTo(0,0);
 }
 by('#next').onclick=()=>show(i+1);by('#prev').onclick=()=>show(i-1);
 select.onchange=()=>show(select.selectedIndex);
 by('#zoom').onclick=()=>{by('#zoom').textContent=view.classList.toggle('zoom')?'全体表示':'拡大'};
 by('#full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen();
 if(!document.fullscreenEnabled)by('#full').hidden=true;
 document.onkeydown=e=>{
  if(e.target===select)return;
  if(e.key==='ArrowRight')show(i+(rtl?-1:1));if(e.key==='ArrowLeft')show(i+(rtl?1:-1))
 };
 view.ontouchstart=e=>start=e.touches[0].clientX;
 view.ontouchend=e=>{let x=start-e.changedTouches[0].clientX;if(Math.abs(x)>50&&!view.classList.contains('zoom'))show(i+Math.sign(x)*(rtl?-1:1))};
 show(0)
}
async function makeWeb(d,progress=()=>{}){
 let pages='',options='';
 for(let i=0;i<d.pages.length;i++){
  progress(i+1,d.pages.length);await pause();
  const p=d.pages[i],name=xml(p.title||'ページ '+(i+1)),c=raster(d,i,2000);
  pages+='<figure hidden><img alt="'+name+'" src="'+jpeg(c,.9)+'"/><figcaption>'+xml(contentText(p))+'</figcaption></figure>';c.width=1;
  options+='<option>'+(i+1)+'　'+name+'</option>'
 }
 return '<!doctype html><html lang="'+d.lang+'"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+xml(d.title)+'</title><style>*{box-sizing:border-box}body{margin:0;background:#20212a;color:white;font:14px system-ui;display:grid;grid-template-rows:52px minmax(0,1fr) 56px;height:100dvh}header,footer{display:flex;align-items:center;justify-content:center;gap:10px;padding:6px}b{overflow:hidden;white-space:nowrap;text-overflow:ellipsis}main{overflow:auto;background:#16171d}figure{margin:0;height:100%}img{display:block;margin:auto;width:100%;height:100%;object-fit:contain}figcaption{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}.zoom img{width:max(150%,950px);height:auto}.zoom figure{height:auto}button,select{background:#383b4b;border:0;border-radius:6px;color:white;padding:8px;cursor:pointer;font:inherit;white-space:nowrap}button:disabled{opacity:.4}select{max-width:45vw}footer{flex-direction:'+(d.rtl?'row-reverse':'row')+'}</style><body data-dir="'+(d.rtl?'rtl':'ltr')+'"><header><b>'+xml(d.title)+'</b><select aria-label="目次">'+options+'</select><button id="full">全画面</button></header><main>'+pages+'</main><footer><button id="prev">前へ</button><output></output><button id="next">次へ</button><button id="zoom">拡大</button></footer><script>('+reader.toString()+')()<\/script></body></html>'
}
function download(content,name,type){
 const a=document.createElement('a');a.download=name;a.href=URL.createObjectURL(content instanceof Blob?content:new Blob([content],{type}));
 document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
