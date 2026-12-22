function articleList(d){
 const rows=(d.articles||[]).map(a=>{
  const first=articleFrames(d,a)[0],missing=articleLayouts.get(a)?.overset;
  return '<div class="articleRow"><b>'+xml(a.title||'無題の記事')+'</b><small>'+
   (first?a.frames.length+' 枠　P. '+(first.i+1)+' から':'未配置')+(missing?' ・ 残り '+missing+' 文字':'')+
   '</small><div class="row">'+(first?jumpFrame(first,'枠へ'):btn('articleDelete:'+a.id,'削除','','danger'))+
   btn('articleEdit:'+a.id,'原稿編集','edit')+'</div>'+btn('articlePlace:'+a.id,'このページに本文枠を追加','plus','outline full')+'</div>'
 }).join('');
 return section('記事一覧','flow','<div id="articleList">'+rows+'</div>'+btn('flow','原稿を流し込む','plus','outline full')+
  (d.articles?.some(a=>!a.frames.length)?'<p class="hint">未配置の記事は本文枠を選び「枠を連結」から戻せます。</p>':''))
}
function jumpFrame(entry,label){
 return btn('articleGo:'+entry.i+':'+entry.f.id,label,'','outline')
}
function textPanel(f,a){
 if(!a)return section('テキスト','type','<textarea aria-label="テキスト" data-k="f.text">\n'+xml(f.text)+'</textarea><div class="line"><small>'+f.text.length+' 文字</small>'+btn('editText','拡大編集','edit')+'</div>'+
  (f.role==='p'?btn('link','枠を連結','flow','outline full'):''));
 return section('記事全文を編集','flow','<div id="articleNav" class="line"></div>'+
  '<textarea aria-label="記事全文" data-k="a.text"></textarea><div class="line"><small id="articleCount"></small>'+btn('editText','全文編集','edit')+'</div>'+
  '<div id="overflowNote" role="status"></div>'+
  group(btn('link','枠を連結','','outline'),btn('articleMore:'+a.id,'ページを追加','','outline'))+
  btn('compare','縦横・段組みを比較','spread','outline full')+
  check('a.auto','あふれたらページを自動追加',a.auto))+
  section('記事と段落','edit',str('a.title','記事名',a.title)+
   group(num('a.indent','字下げ',a.indent,'字',0,5,.5),num('a.after','段落後',a.after,'pt',0,100,.5))+
   group(btn('articleOrder','連結順','','outline'),btn('unlink','連結解除','','outline')))
}
function articleStatus(a,f,initial=false){
 const entries=articleFrames(doc,a),i=a.frames.indexOf(f.id),layout=typeset(f);
 const prev=entries[i-1],next=entries[i+1];
 $('#articleNav').innerHTML=(prev?jumpFrame(prev,'‹ P.'+(prev.i+1)):'<span></span>')+
  btn('articleOrder',(i+1)+' / '+entries.length+' 枠')+(next?jumpFrame(next,'P.'+(next.i+1)+' ›'):'<span></span>');
 $('#articleCount').textContent='枠内 '+glyphs(f.text).length+' ／ 全 '+articleLayouts.get(a).total+' 字';
 const {overset}=articleLayouts.get(a);
 $('#overflowNote').textContent=overset?'未配置の本文が '+overset+' 文字あります。':'';
 if(initial){
  const el=panel.querySelector('[data-k="a.text"]');el.value=a.text;
  revealText(el,layout.start)
 }
}
// A textarea does not scroll to an unfocused selection in all browsers.
function revealText(el,offset){
 el.setSelectionRange(offset,offset);
 if(!offset)return;
 const text=el.value,original=el.style.cssText;
 el.style.minHeight='0';el.style.height='1px';
 el.value=text.slice(0,offset+1);
 const css=getComputedStyle(el);
 const y=el.scrollHeight-parseFloat(css.lineHeight)-parseFloat(css.paddingTop)-parseFloat(css.paddingBottom);
 el.style.cssText=original;el.value=text;el.setSelectionRange(offset,offset);el.scrollTop=Math.max(0,y)
}
function editArticle(a,f){
 const start=a.frames.includes(f?.id)?typeset(f).start:0;
 modal('記事全文の編集',field('記事名','<input id="articleTitle" value="'+xml(a.title)+'">')+
  '<p class="hint">全文を編集します。適用すると連結した '+a.frames.length+' 枠に組み直します。</p><textarea id="edit" aria-label="記事全文"></textarea>','適用',()=>{
  mutate(()=>{a.title=$('#articleTitle').value;a.text=$('#edit').value},false,true,a.auto&&a.id)
 });
 const el=$('#edit');el.value=a.text;el.focus();revealText(el,start)
}
function showLinks(f){
 if(!f||f.lock||f.type!=='text'||f.role!=='p')return;
 const current=articleFor(doc,f),p=pageOf();
 const linked=new Set((doc.articles||[]).flatMap(a=>a.frames));
 const candidates=[...frameIndex(doc).values()].filter(({f:t})=>t!==f&&!t.lock&&!t.hide&&t.role==='p'&&!linked.has(t.id));
 const choices=candidates.map(({f:t,p:q,i})=>'<label class="check" data-page-no="'+(i+1)+'"><input type="checkbox" name="append" value="'+t.id+'" '+
   (p.thread&&p.items.length===1&&q.items.length===1&&p.thread===q.thread?'checked':'')+'><span>P. '+(i+1)+'　'+xml(t.text.slice(0,32)||'空き枠')+'</span></label>').join('');
 const target=current?'<b>'+xml(current.title||'無題の記事')+'</b>':field('連結する記事','<select id="linkTarget"><option value="">この枠から新規記事を作る</option>'+
  (doc.articles||[]).map(a=>'<option value="'+a.id+'">'+xml(a.title||'無題の記事')+'（'+a.frames.length+' 枠）</option>').join('')+'</select>');
 modal('本文枠を連結',target+'<p class="desc">連結する独立枠を選んでください。既存の文字は改行を加えず、ページ順に記事の末尾へ追加します。見出し・非表示・ロック中の枠は対象外です。</p>'+
  (candidates.length?group(field('ページ','<select id="linkPage"><option value="">すべて</option>'+[...new Set(candidates.map(e=>e.i+1))].map(n=>'<option value="'+n+'">P. '+n+'</option>').join('')+'</select>'),field('本文で絞り込み','<input id="linkFilter" type="search">'))+'<small id="linkCount"></small>':'')+
  '<div id="linkChoices">'+(choices||'<p class="hint">ほかに独立した本文枠はありません。記事を作成すると、続きのページを追加できます。</p>')+'</div>','連結する',()=>{
   const a=current||doc.articles?.find(t=>t.id===$('#linkTarget').value);
   const ids=new Set($$('#linkChoices input:checked').map(el=>el.value));
   if(!current)ids.add(f.id);
   if(!ids.size)throw Error('連結する枠を選択してください。');
   const frames=[...frameIndex(doc).values()].filter(e=>ids.has(e.f.id)).map(e=>e.f);
   mutate(()=>{
    const story=a||makeArticle(p.title||'新しい記事','',[]);
    if(!a)(doc.articles??=[]).push(story);
    linkFrames(doc,story,frames)
   },false,false,a?.auto&&a.id)
  });
 if(!candidates.length)return;
 function filter(){
  const page=$('#linkPage').value,term=$('#linkFilter').value;
  $$('#linkChoices label').forEach((row,i)=>row.hidden=!!((page&&row.dataset.pageNo!==page)||!candidates[i].f.text.includes(term)));
  $('#linkCount').textContent='追加する枠　'+$$('#linkChoices input:checked').length+' / '+candidates.length+'　絞り込み後も選択を保持'
 }
 $('#linkFilter').oninput=$('#linkPage').onchange=$('#linkChoices').onchange=filter;filter()
}
function placeArticle(id){
 const a=doc.articles.find(t=>t.id===id);
 const model=articleFrames(doc,a).at(-1)?.f||txt(0,0,1,1,11,'');
 const f=continuationFrame(doc,model);
 if(!f){toast('余白を小さくしてください。');return}
 f.h=Math.min(f.h,doc.h/3);f.role='p';
 mutate(()=>{
  pageOf().items.push(f);a.frames.push(f.id);sel=f.id;mode='pick';rightTab='prop'
 })
}
function showUnlink(f){
 const a=articleFor(doc,f);
 if(!a||f.lock)return;
 modal('連結を解除',a.frames.length===1?'<p>全文をこの枠に戻し、独立したテキスト枠として編集します。</p>':
  '<p>この枠は空の独立枠に戻ります。原稿は残りの枠に組み直します。収まらない本文も記事に残ります。</p>',
  '解除する',()=>mutate(()=>unlinkFrame(doc,a,f)))
}
function discardArticle(id){
 const a=doc.articles.find(t=>t.id===id);
 if(!a||a.frames.length)return;
 modal('未配置の記事を削除','<p>「'+xml(a.title)+'」の原稿を削除しますか？</p>','削除',()=>mutate(()=>doc.articles.splice(doc.articles.indexOf(a),1)))
}
function continueArticle(id){
 const a=doc.articles.find(t=>t.id===id),tail=articleFrames(doc,a).at(-1);
 const f=continuationFrame(doc,tail.f);
 if(!f){toast('余白を小さくしてください。');return}
 if(articleLayouts.get(a).remaining){
  const before=a.frames.length;
  checkpoint();done(false,false,a.id);
  if(before===a.frames.length)toast('末尾の枠の表示・段数・文字サイズを確認してください。')
 }else{
  mutate(()=>{
   const p=page(a.title||'本文',[f]);p.toc=false;
   at=tail.i+1;doc.pages.splice(at,0,p);a.frames.push(f.id);sel=f.id
  },true)
 }
}
function orderArticle(f){
 const a=articleFor(doc,f),entries=articleFrames(doc,a);
 modal('連結順','<p class="desc">ページ順に流れます。同じページの枠は矢印で並べ替えられます。非表示の枠は飛ばします。</p><div id="frameOrder"></div>','適用',()=>{
  mutate(()=>a.frames=entries.map(e=>e.f.id))
 });
 const draw=()=>$('#frameOrder').innerHTML=entries.map(({f:t,i},j)=>{
  const move=(step,icon,title)=>entries[j+step]?.i===i?btn('moveFrame:'+j+':'+step,'',icon,'',title):'';
  return '<div class="line"><span>'+ (j+1)+'　P. '+(i+1)+'　'+xml(t.hide?'非表示':t.text.slice(0,12)||'空き枠')+'</span><div class="row">'+move(-1,'top','前へ')+move(1,'bottom','次へ')+'</div></div>'
 }).join('');
 $('#frameOrder').onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  const [,i,d]=b.dataset.a.split(':');entries.splice(+i+(+d),0,entries.splice(+i,1)[0]);draw()
 };draw()
}
function applyStyle(f){
 const a=articleFor(doc,f),style=textStyle(f);
 mutate(()=>{for(const {f:t} of articleFrames(doc,a))if(!t.lock)Object.assign(t,style)},false,true,a.auto&&a.id)
}
function compareLayouts(f){
 const a=articleFor(doc,f),entries=articleFrames(doc,a),pages=[...new Set(entries.map(e=>e.i))];
 const variants=[[false,2],[false,3],[true,2],[true,3]];
 const options=variants.map(([vertical,cols])=>{
  const d={...doc,pages:pages.map(i=>clone(doc.pages[i])),articles:[clone(a)]};
  // Retain the actual composition of any neighbouring story on this page.
  d.pages.forEach((p,j)=>p.items.forEach((t,k)=>{
   const layout=frameLayouts.get(doc.pages[pages[j]].items[k]);
   if(layout)frameLayouts.set(t,layout)
  }));
  for(const {f:t} of articleFrames(d,a))if(!t.lock)Object.assign(t,{vertical,cols});
  reflow(d);
  return d
 });
 modal('同じ原稿で組み方を比較','<div class="line"><small>現在の枠で比較します。ロック中の枠はそのままです。</small><select id="comparePage" aria-label="比較ページ">'+
  pages.map((n,i)=>'<option value="'+i+'" '+(n===at?'selected':'')+'>P. '+(n+1)+'</option>').join('')+'</select></div>'+
  '<div id="variants">'+variants.map(([v,cols],i)=>'<label><canvas></canvas><div class="row"><input type="radio" name="variant" value="'+i+'" '+
    (i===0?'checked':'')+'><b>'+(v?'縦':'横')+'書き '+cols+'段</b></div><small></small></label>').join('')+'</div>',
  '全枠に適用',()=>{
   const [vertical,cols]=variants[+$('#variants input:checked').value];
   mutate(()=>{for(const {f:t} of entries)if(!t.lock)Object.assign(t,{vertical,cols})},false,false,a.auto&&a.id)
  });
 const draw=()=>{
  const i=+$('#comparePage').value;
  $$('#variants label').forEach((el,j)=>{
   const d=options[j],story=d.articles[0],remaining=articleLayouts.get(story).overset;
   const sheet={...doc,pages:doc.pages.map((p,k)=>k===pages[i]?d.pages[i]:p)};
   paintPage(sheet,pages[i],480/Math.max(doc.w,doc.h),el.querySelector('canvas'));
   const count=articleFrames(d,story).filter(e=>e.i===i).reduce((n,e)=>n+glyphs(e.f.text).length,0);
   el.querySelector('small').textContent='このページ '+count+' 字 ・ '+(remaining?'残り '+remaining+' 字':'全量配置')
  })
 };
 $('#comparePage').onchange=draw;draw()
}
