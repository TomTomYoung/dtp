function popup(el,entries){
 menu.innerHTML=entries.map(it=>it?btn(it[0],it[1],it[2]||''):'<hr>').join('');menu.hidden=false;
 let r=el.getBoundingClientRect();
 menu.style.left=cl(r.left,6,innerWidth-menu.offsetWidth-8)+'px';
 menu.style.top=(r.bottom+menu.offsetHeight+10>innerHeight?r.top-menu.offsetHeight-5:r.bottom+5)+'px'
}
function modal(title,body,confirm,fn){
 dialog.innerHTML='<div class="line dialogtop"><h2>'+xml(title)+'</h2>'+btn('close','','close','','閉じる')+'</div><div class="body">'+body+'<p role="status" id="log"></p></div><div class="actions">'+btn('close',confirm?'キャンセル':'閉じる','',confirm?'outline':'primary')+(confirm?btn('confirm',confirm,'','primary'):'')+'</div>';
 if(!dialog.open)dialog.showModal();
 if(fn)dialog.querySelector('[data-a=confirm]').onclick=async()=>{
  if(busy)return;
  busy=true;
  for(let el of dialog.querySelectorAll('button,select,input,textarea'))el.disabled=true;
  try{if(await fn()!==false)dialog.close()}catch(e){$('#log').textContent=e.message}
  finally{busy=false;for(let el of dialog.querySelectorAll('button,select,input,textarea'))el.disabled=false}
 }
}
dialog.oncancel=e=>{if(busy)e.preventDefault()};
const optionNames=Object.fromEntries(Object.keys(sizes).map(k=>[k,k+'　'+sizes[k].join(' × ')+' mm']));
const filename=()=>doc.title.trim().replace(/[\\/:*?"<>|]/g,'_').slice(0,80)||'Folio';
function issueList(issues){
 return issues.length?issues.map(w=>btn('inspect:'+w.i,'<small>'+(w.i<0?'全体':'P. '+(w.i+1))+'</small>'+xml(w.msg),'','issue')).join(''):'<p>チェックした項目に問題はありません。</p>'
}
function reading(p){
 let rank=new Map((p.readOrder||[]).map((k,i)=>[k,i]));
 const list=p.items.filter(f=>!f.hide&&f.role!=='skip').sort((a,b)=>(rank.get(a.id)??1e9)-(rank.get(b.id)??1e9));
 // Keep linked frames in article order unless a custom EPUB order was specified.
 const groups=new Map();
 for(const f of list){
  const id=frameLayouts.get(f)?.articleId;
  if(!id||rank.has(f.id))continue;
  if(!groups.has(id))groups.set(id,[]);
  groups.get(id).push(f)
 }
 for(const frames of groups.values())frames.sort((a,b)=>frameLayouts.get(a).start-frameLayouts.get(b).start);
 return list.map(f=>rank.has(f.id)?f:groups.get(frameLayouts.get(f)?.articleId)?.shift()||f)
}
function readingEditor(){
 let list=reading(pageOf());
 modal('リフロー型 EPUB の読み順','<p class="desc">上から順に収録します。重なり順は変わりません。除外する項目はプロパティの「役割」で指定します。</p><div id="sequence"></div>','適用',()=>mutate(()=>pageOf().readOrder=list.map(f=>f.id)));
 function show(){
  $('#sequence').innerHTML=list.map((f,i)=>'<div class="line"><span>'+ (i+1)+'　'+xml(frameName(f))+'</span><div class="row">'+btn('rank:'+i+':-1','','top','','上へ')+btn('rank:'+i+':1','','bottom','','下へ')+'</div></div>').join('')||'<p>収録する要素がありません。</p>'
 }
 $('#sequence').onclick=e=>{let a=e.target.closest('button')?.dataset.a;if(!a)return;let [,n,delta]=a.split(':'),j=Number(n)+Number(delta);if(j>=0&&j<list.length)list.splice(j,0,list.splice(+n,1)[0]);show()};show()
}
function exportWindow(){
 modal('書き出し','<div class="tabbar" id="outputTypes">'+btn('out:print','印刷 / PDF')+btn('out:cover','紙の表紙')+btn('out:epub','EPUB')+btn('out:web','Web 公開')+btn('out:img','画像')+'</div><div id="outOptions"></div><div id="checks"></div>','書き出す',writeOutput);
 $('#outputTypes').onclick=e=>{let b=e.target.closest('button');if(b)exportType(b.dataset.a.split(':')[1])};exportType('print')
}
function exportType(kind){
 const el=$('#outOptions');el.dataset.kind=kind;
 $$('#outputTypes button').forEach(b=>b.classList.toggle('active',b.dataset.a==='out:'+kind));
 $('#log').textContent='';
 const options=(id,name,items,val)=>field(name,'<select id="'+id+'">'+opt(items,val)+'</select>');
 const cover=doc.cover?'<label class="check"><input id="exclude" type="checkbox">先頭の表紙を除く</label>':'';
 const variants={cover:coverOptions(),
 print:options('trim','仕上がりと裁ち落とし',{none:'仕上がりサイズ・全ページ',print:'印刷用・四辺に塗り足し',interior:'KDP 本文・裁ち落としなし',kdp:'KDP 本文・上、下、小口に 3.175 mm'},'none')+
 options('dpi','解像度',{300:'300 dpi',450:'450 dpi',150:'150 dpi'},300)+cover+'<label class="check"><input id="excludeLast" type="checkbox">末尾の裏表紙を除く</label><p class="hint">1ページずつ RGB の画像に変換した PDF です。カバーは「紙の表紙」から作成できます。端まで印刷する図版は塗り足しまで広げてください。</p>',
 epub:options('epubType','レイアウト',{flow:'リフロー型・横書き',vertical:'リフロー型・縦書き（右綴じ）',fixed:'固定レイアウト・誌面を画像化'},'flow')+'<p class="hint" id="kindleHelp"></p><p class="hint">書名　'+xml(doc.title)+'<br>著者　'+xml(doc.author||'未設定')+'<br>表紙　'+(doc.cover?'先頭ページを使用':'指定なし')+'</p><a target="_blank" rel="noopener" href="https://kdp.amazon.co.jp/ja_JP/help/topic/G202131170">Kindle Previewer での確認方法</a>',
 web:options('webType','Publish Online',{html:'閲覧用 HTML を保存',zip:'静的ホスティング用 ZIP を保存',publish:'GitHub Pages に新規投稿'},'html')+'<p class="hint">目次・ページ送り・拡大・全画面に対応した単体の読書ビューアです。HTML をサーバーへ置くと URL で共有できます。非表示の要素と編集データは収録しません。</p><div id="target"></div>',
 img:options('picture','画像にするページ',{one:'選択中のページ（PNG）',cover:'先頭ページ（JPEG）',all:'全ページ（JPEG / ZIP）'},'one')+'<p class="hint">長辺 2,560 px で書き出します。表紙の確認や告知画像に使えます。</p>'
 };
 el.innerHTML=variants[kind];el.oninput=kind==='cover'?showCover:null;el.onchange=e=>{if(e.target.id==='trim'&&$('#exclude'))$('#exclude').checked=['kdp','interior'].includes(e.target.value);refreshOutput(e.target.id==='webType')};refreshOutput(true)
}
function refreshOutput(change=false){
 let type=$('#outOptions').dataset.kind,trim=$('#trim')?.value,kdp=['kdp','interior'].includes(trim);
 const first=+!!$('#exclude')?.checked,pub=$('#webType')?.value==='publish';
 if($('#kindleHelp'))$('#kindleHelp').textContent=$('#epubType').value==='fixed'?'ページを JPEG に変換します。文字サイズの変更や本文検索はできません。':'段組みと位置を外し、見出し・本文・挿絵を読み順に収録します。図形と除外指定は省き、挿絵はトリミング前の原画像を使います。';
 if($('#target')&&change)$('#target').innerHTML=pub?publishForm():'';
 $('#dialog [data-a="confirm"]').textContent=pub?'投稿先を確認':'書き出す';
 if(type==='cover')showCover();
 const source=$('#excludeLast')?.checked?{...doc,pages:doc.pages.slice(0,-1)}:doc;
 let issues=audit(source,kdp,trim==='kdp',first);
 const omitted=doc.articles?.some(a=>a.frames.length&&articleLayouts.get(a)?.remaining);
 const caution=omitted&&type!=='cover'?'<label class="check overset"><input id="omitText" type="checkbox">枠に収まらない本文を除いて書き出す</label>':'';
 let b=bleedFor(doc,first,trim,first);
 let info=type==='print'?'<h3>'+round(doc.w+b.l+b.r)+' × '+round(doc.h+b.t+b.b)+' mm　'+(source.pages.length-first)+' ページ</h3>':'';
 $('#checks').innerHTML=info+caution+(issues.length?'<details><summary>要確認　'+issues.length+' 件</summary>'+issueList(issues)+'</details>':'')
}
function publishForm(){
 return '<p>公開設定済みの GitHub Pages の配信元に、新規フォルダーを追加します。同名ファイルは上書きしません。</p>'+
 field('リポジトリ（所有者/名前）','<input id="repo" placeholder="owner/repository" autocomplete="off">')+
 group(field('配信ブランチ','<input id="branch" value="main">'),field('配信元','<select id="root"><option value="">/</option><option value="docs/">/docs</option></select>'))+
 field('新規フォルダー名（英数字・ハイフン）','<input id="slug" placeholder="journal-vol-01">')+
 '<p class="hint">次の画面で投稿内容を確認できます。GitHub Pages の有効化は別途必要です。公開先の権限設定によって誰でも読める状態になります。</p>'
}
async function publishConfirm(){
 let repo=$('#repo').value.trim(),slug=$('#slug').value.trim(),branch=$('#branch').value.trim(),path=$('#root').value+slug+'/index.html';
 if(!/^[\w-]+\/[\w-][\w.-]*$/.test(repo)||!/^[\w-]+$/.test(slug)||!/^[\w-][\w./-]*$/.test(branch)||branch.includes('..'))throw Error('リポジトリ、ブランチ、新規フォルダー名を確認してください。');
 const url='https://api.github.com/repos/'+repo+'/contents/'+path;
 const html=await makeWeb(doc,progress);
 if(utf(html).length>20*1024*1024)throw Error('20 MB を超えています。ZIP で保存して手動で公開してください。');
 const payload=await new Promise(resolve=>{let fr=new FileReader();fr.onload=()=>resolve(fr.result.split(',')[1]);fr.readAsDataURL(new Blob([html]))});
 modal('Web 版を新規投稿','<p><b>'+xml(doc.title)+'</b>　全 '+doc.pages.length+' ページ</p><p>'+xml(repo)+'　'+xml(branch)+'<br>'+xml(path)+'</p><p>画像と本文を含む閲覧版がリポジトリの履歴に残り、Pages の設定によって一般公開されます。</p>'+field('このリポジトリの Contents 書き込み用トークン','<input id="access" type="password" autocomplete="off" spellcheck="false">')+'<p class="hint">トークンは GitHub API にのみ送信します。プロジェクトには保存しません。</p>','GitHub に投稿',async()=>{
  let key=$('#access').value.trim();$('#access').value='';if(!key)throw Error('トークンが未入力です。');
  $('#log').textContent='送信中…';
  let r=await fetch(url,{method:'PUT',redirect:'error',credentials:'omit',headers:{Authorization:'Bearer '+key,Accept:'application/vnd.github+json','Content-Type':'application/json'},body:JSON.stringify({branch,message:'Publish '+doc.title+' via Folio',content:payload})});
  if(r.status!==201)throw Error('投稿できませんでした（HTTP '+r.status+'）。既存ファイル、権限、ブランチを確認してください。');
  let [owner,name]=repo.split('/'),base='https://'+owner+'.github.io/'+(name.toLowerCase()===owner.toLowerCase()+'.github.io'?'':name+'/')+slug+'/';
  modal('投稿しました','<p>GitHub へのファイル追加が完了しました。配信の完了はリポジトリでご確認ください。</p><p><a href="'+base+'" target="_blank" rel="noopener">標準設定での公開予定 URL</a></p><a href="https://github.com/'+repo+'/actions" rel="noopener" target="_blank">配信状況を確認</a>');return false
 });
 dialog.onclose=()=>{if($('#access'))$('#access').value='';dialog.onclose=null};return false
}
function progress(i,n){$('#log').textContent='書き出し中　'+i+' / '+n}
async function writeOutput(){
 const name=filename(),type=$('#outOptions').dataset.kind;
 if($('#omitText')&&!$('#omitText').checked)throw Error('未配置の本文があります。続きのページを追加するか、除外にチェックを入れてください。');
 if(type==='print'){
  const mode=$('#trim').value,first=+!!$('#exclude')?.checked;
  const source=$('#excludeLast').checked?{...doc,pages:doc.pages.slice(0,-1)}:doc;
  download(await makePDF(source,{mode,first,dpi:+$('#dpi').value},progress),name+'-'+mode+'.pdf')
 }else if(type==='cover'){
  const spine=+$('#spine').value;
  if(spine<.1||spine>120)throw Error('背幅は 0.1〜120 mm で指定してください。');
  const cover=wrapCover(doc,spine,$('#spineColor').value);
  download(await makePDF(cover,{dpi:300},progress),name+'-wrap.pdf')
 }else if(type==='epub'){
  const kind=$('#epubType').value;
  download(await makeEpub(doc,kind==='fixed',kind==='vertical',progress),name+'-'+kind+'.epub')
 }else if(type==='web'){
  let out=$('#webType').value;if(out==='publish')return publishConfirm();
  let html=await makeWeb(doc,progress);if(out==='zip')download(zip({'index.html':html}),name+'-web.zip');else download(html,name+'.html','text/html;charset=utf-8')
 }else{
  let mode=$('#picture').value;
  if(mode==='all'){
   let files={};for(let i=0;i<doc.pages.length;i++){progress(i+1,doc.pages.length);await pause();files[String(i+1).padStart(3,'0')+'.jpg']=bytes(jpeg(raster(doc,i,2560)))}
   download(zip(files),name+'-images.zip')
  }else if(mode==='cover')download(bytes(jpeg(raster(doc,0,2560))),name+'-cover.jpg','image/jpeg');
  else download(bytes(raster(doc,at,2560).toDataURL()),name+'-'+(at+1)+'.png','image/png')
 }
 toast('書き出しが完了しました')
}
function showNew(){
 modal('新規ドキュメント',field('テンプレート','<select id="template">'+opt({blank:'白紙',book:'書籍・横書き',novel:'小説・縦書き',paperback:'ペーパーバック・表と裏の表紙付き',flyer:'パンフレット・両面',sample:'雑誌・海辺の時間',feature:'異世界雑誌・連結枠の特集記事'},'blank')+'</select>')+field('書名','<input id="newName" placeholder="新しいドキュメント">')+field('判型','<select id="formatSelect">'+opt(optionNames,'A5')+'</select>')+'<p class="hint">自動保存は直近の1冊分です。現在の原稿を残す場合は「保存」でプロジェクトをダウンロードしてください。</p>','作成',()=>{
  const type=$('#template').value;
  replaceDoc(preset(type,$('#formatSelect').value,$('#newName').value),type==='sample'?1:0)
 });
 $('#template').onchange=()=>{$('#formatSelect').disabled=$('#newName').disabled=['sample','feature'].includes($('#template').value);$('#formatSelect').value=$('#template').value==='flyer'?'A4 横':'A5'}
}
function showFlow(){
 modal('原稿の流し込み',field('記事名','<input id="articleName" placeholder="先頭の18文字を使用">')+'<div class="line"><b>本文</b><input type="file" id="manuscript" accept=".txt,.md" style="max-width:75%"></div><textarea placeholder="原稿を貼り付けるか、UTF-8 のテキストファイルを選んでください。" id="story"></textarea>'+
 group(field('組み方向','<select id="direction">'+opt({h:'横書き',v:'縦書き'},doc.rtl?'v':'h')+'</select>'),field('文字（pt）','<input id="fs" type="number" value="11">'),field('段数','<input id="columns" type="number" value="1">'))+
 '<label class="check"><input id="linked" type="checkbox" checked>本文枠を連結して自動再組版</label><label class="check"><input id="autoExtend" type="checkbox" checked>あふれたら続きのページを自動追加</label>'+
 '<p class="hint">現在のページの後ろに組みます。単独の空白ページは置き換えます。連結を外すと各枠を独立して編集できます。</p>','自動組版',()=>{
  let story=$('#story').value;if(!story.trim())throw Error('原稿を入力してください。');
  const result=splitManuscript(story,$('#direction').value==='v',cl(+$('#fs').value,5,96),cl(Math.floor(+$('#columns').value),1,6),1.75);
  const linked=$('#linked').checked;
  mutate(()=>{
   const use=!pageOf().items.length&&doc.pages.length===1;
   if(!use)at++;
   if(linked){
    const title=$('#articleName').value.trim()||result[0].title;
    const a=makeArticle(title,story,result.map(p=>p.items[0]),$('#autoExtend').checked);
    (doc.articles??=[]).push(a);
    for(const p of result){p.title=title;delete p.thread;delete p.part}
   }
   doc.pages.splice(at,+use,...result);sel=linked?result[0].items[0].id:null;leftTab='pages';rightTab='prop'
  },true);toast(result.length+' ページに組みました')
 });
 $('#linked').onchange=()=>{$('#autoExtend').disabled=$('#articleName').disabled=!$('#linked').checked};
 $('#manuscript').onchange=async e=>{if(e.target.files[0])$('#story').value=await e.target.files[0].text()}
}
function closeMobile(){$$('aside').forEach(e=>e.classList.remove('mobile'))}
function action(cmd,el){
 const [a,v,w]=cmd.split(':'),p=pageOf(),f=itemOf(),d=doc;
 switch(a){
 case 'left':case 'right':{let e=$('#'+a),visible=e.classList.contains('mobile');closeMobile();if(!visible)e.classList.add('mobile');break}
 case 'file':popup(el,[['new','新規作成','plus'],['open','開く','folder'],['save','プロジェクトを保存','save'],null,['info','書誌情報','page'],['flow','原稿の流し込み','flow'],['check','プリフライト','check'],['export','書き出し','export'],null,['help','使い方','help']]);break;
 case 'new':showNew();break;
 case 'info':rightTab='doc';panelView();updateUI();$('#right').classList.add('mobile');panel.querySelector('input')?.focus();break;
 case 'prop':case 'doc':rightTab=a;panelView();updateUI();break;
 case 'pages':case 'layers':leftTab=a;rail(true);updateUI();break;
 case 'page':go(+v);closeMobile();break;
 case 'pageMenu':popup(el,[['pagePrev','前へ移動','top'],['pageNext','後ろへ移動','bottom'],['dupPage','ページ複製','copy'],['delPage','ページ削除','trash']]);break;
 case 'pagePrev':case 'pageNext':reorderPage(at,at+(a==='pagePrev'?-1:1));break;
 case 'addPage':case 'dupPage':mutate(()=>{
  let next=page('ページ '+(at+2));
  if(a==='dupPage'){
   next=clone(p);next.id=uid();delete next.thread;delete next.part;next.title+=' のコピー';const ids=new Map();
   next.items.forEach(item=>{let id=uid();ids.set(item.id,id);item.id=id});
   if(next.readOrder)next.readOrder=next.readOrder.map(id=>ids.get(id)).filter(Boolean)
  }
  d.pages.splice(++at,0,next);sel=null;rightTab='prop'
 },true);break;
 case 'delPage':if(d.pages.length===1){toast('最後の1ページは削除できません。');break}
 modal('ページの削除','<p>'+xml(p.title)+'（'+(at+1)+' ページ）を削除しますか？</p>','削除',()=>mutate(()=>{d.pages.splice(at,1);at=Math.min(at,d.pages.length-1);sel=null},true));break;
 case 'articlePlace':placeArticle(v);break;
 case 'link':showLinks(f);break;
 case 'unlink':showUnlink(f);break;
 case 'compare':compareLayouts(f);break;
 case 'articleGo':go(+v,w);closeMobile();break;
 case 'articleEdit':editArticle(d.articles.find(t=>t.id===v),f);break;
 case 'articleDelete':discardArticle(v);break;
 case 'articleMore':continueArticle(v);break;
 case 'articleStyle':applyStyle(f);break;
 case 'articleOrder':orderArticle(f);break;
 case 'choose':sel=v;rightTab='prop';render();closeMobile();break;
 case 'deselect':sel=null;rightTab='prop';render();break;
 case 'pick':case 'pan':mode=a;updateUI();break;
 case 'shapes':popup(el,[['rect','長方形','rect'],['oval','楕円','oval'],['line','罫線','line']]);break;
 case 'text':addItem(txt(d.w*.13,d.h*.4,d.w*.74,Math.min(39,d.h*.5),16,'テキストを入力'));panel.querySelector('textarea')?.select();if(innerWidth<=730)action('editText');break;
 case 'rect':case 'oval':case 'line':addItem(frame(a,d.w*.3,d.h*.35,d.w*.4,a==='line'?.6:d.h*.23,{color:orange}));break;
 case 'image':case 'replace':replaceTarget=a==='replace'?sel:null;$('#imgInput').click();break;
 case 'fill':selected(f=>Object.assign(f,{x:-d.bleed,y:-d.bleed,w:d.w+2*d.bleed,h:d.h+2*d.bleed,fit:'cover'}));break;
 case 'color':change(v,w);break;
 case 'bold':case 'italic':selected(f=>f[a]=!f[a]);break;
 case 'vertical':case 'horizontal':selected(f=>f.vertical=a==='vertical');break;
 case 'rtl':case 'ltr':change('d.rtl',a==='rtl');break;
 case 'align':selected(f=>f.align=v);break;
 case 'hide':case 'lock':mutate(()=>{let e=p.items.find(it=>it.id===v);e[a]=!e[a]});break;
 case 'orderup':case 'orderdown':selected(f=>{let i=p.items.indexOf(f),j=cl(i+(a==='orderup'?1:-1),0,p.items.length-1);p.items.splice(j,0,p.items.splice(i,1)[0])});break;
 case 'duplicate':if(f)addItem(duplicate(f));break;
 case 'remove':selected(f=>{p.items.splice(p.items.indexOf(f),1);sel=null},false,false);break;
 case 'copy':if(f){clip={item:clone(f),asset:d.assets[f.src]};toast('コピーしました')}break;
 case 'paste':if(clip){if(clip.asset)d.assets[clip.item.src]=clip.asset;addItem(duplicate(clip.item))}break;
 case 'editText':if(!f||f.lock||f.type!=='text')return;
 if(articleFor(d,f)){editArticle(articleFor(d,f),f);break}
 modal('テキストの編集','<textarea id="edit">\n'+xml(f.text)+'</textarea>','適用',()=>selected(f=>f.text=$('#edit').value));$('#edit').focus();$('#edit').select();break;
 case 'undo':case 'redo':restore(a==='redo');break;
 case 'save':download(JSON.stringify(doc),filename()+'.folio.json','application/json');savedRev=revision;toast('画像を含むプロジェクトを保存しました');break;
 case 'open':$('#openInput').click();break;
 case 'flow':showFlow();break;
 case 'order':readingEditor();break;
 case 'check':{
  modal('プリフライト','<label class="check"><input type="checkbox" id="kdpCheck">KDP 本文（裁ち落としあり）も確認</label><div id="issues"></div><p class="hint">文字あふれ、テキスト枠の位置、画像解像度と代替テキストなどを確認します。入稿審査の全項目を保証するものではありません。</p>');
  const list=()=>{$('#issues').innerHTML=issueList(audit(doc,$('#kdpCheck').checked,$('#kdpCheck').checked))};list();$('#kdpCheck').onchange=list;break
 }
 case 'inspect':dialog.close();if(+v<0)action('info');else go(+v);break;
 case 'export':exportWindow();break;
 case 'close':dialog.close();break;
 case 'spread':duo=!duo;zoom=0;render(true);break;
 case 'guides':guides=!guides;render();break;
 case 'prev':case 'next':goDelta(a==='next'?1:-1);break;
 case 'jump':modal('ページへ移動',field('ページ番号','<input id="goto" type="number" min="1" max="'+doc.pages.length+'" value="'+(at+1)+'">'),'移動',()=>go(Math.floor(+$('#goto').value)-1));break;
 case 'plus':case 'minus':case 'fit':magnify(a==='fit'?0:a==='plus'?1.25:.8);break;
 case 'zoom':popup(el,[['fit','全体を表示'],...[25,50,75,100,150,200,300].map(k=>['level:'+k,k+'%'])]);break;
 case 'level':magnify(+v*96/2540/scale);break;
 case 'preview':preview=!preview;sel=null;zoom=0;mode='pick';document.body.classList.toggle('preview',preview);$('#exit').hidden=!preview;render(true);break;
 case 'help':modal('Folio の使い方','<h3>誌面を作る</h3><p>左上の Folio で新規作成と読み込みができます。ページを選び、上部のツールから文字や画像を配置します。枠はドラッグで移動、四隅で拡大縮小、ダブルクリックで編集できます。背景イラストのロックは左のレイヤーで解除します。</p><h3>ページと文字</h3><p>サムネイルをドラッグするとページ順が変わります。「流し込み」で記事の本文枠を連結できます。どの連結枠からも全文を編集できます。既存の枠は「枠を連結」、記事の一覧は「ドキュメント」から開けます。画像ごとに「本文を回り込ませる」を設定できます。あふれた文字は赤い枠で表示されます。用紙サイズの変更は全ページに適用され、枠の位置と寸法はそのままです。</p><h3>操作</h3><p>V 選択　H 手のひら　T 文字　I 画像　G ガイド　W プレビュー　0 全体表示　Esc 解除<br>Ctrl + S 保存　Ctrl + Z 元に戻す　Ctrl + D 複製<br>矢印で枠を 1 mm 移動。Alt でスナップ解除、Shift と四隅のドラッグで縦横比を維持します。</p><h3>保存と配布</h3><p>自動保存はこのブラウザ内の最新1冊です。保存ボタンで編集用 JSON を保管してください。EPUB と PDF は書き出しから選べます。Web 版は HTML を置くだけで配信できます。</p>');break
 }
}
document.addEventListener('click',e=>{
 const el=e.target.closest('[data-a]');menu.hidden=true;
 if(!el||el.disabled||busy)return;
 action(el.dataset.a,el)
});
$('#desk').addEventListener('pointerdown',closeMobile);
$('footer').insertAdjacentHTML('afterbegin','<button id="exit" data-a="preview" hidden>'+icon('close')+'編集に戻る</button>'+btn('left','','spread','mobileOnly','ページを表示'));
$('footer').insertAdjacentHTML('beforeend',btn('right','','settings','mobileOnly','プロパティを表示'));
window.addEventListener('resize',()=>{if(started){canvasView();rail();updateUI()}});
async function boot(){
 let cached;
 try{db=await openDatabase();cached=await draftRead();if(cached){validate(cached.doc);await resolveImages(cached.doc)}}catch(e){cached=null;toast('下書きの復元ができません。保存ファイルから開けます。')}
 if(cached){doc=cached.doc;at=cl(cached.at||0,0,doc.pages.length-1);duo=doc.pages.length>1}
 else{doc=sample();at=1}
 await document.fonts.ready;
 reflowEditor();started=true;render(true);saved(db?'保存済み':'端末保存のみ');if(!cached&&db)storeDraft()
}
boot().catch(e=>{console.error(e);toast(e.message)});

function coverOptions(){
 const n=Math.max(0,doc.pages.length-2),even=n+n%2;
 return '<p class="desc">先頭と末尾のページを表表紙・裏表紙に使い、背を単色にします。'+(doc.rtl?'右綴じ（表は左）':'左綴じ（表は右）')+'。本文は '+n+' ページです。</p>'+
 field('背幅の計算方法','<select id="stock">'+opt({white:'白い用紙・白黒 / 標準カラー',cream:'クリーム用紙・白黒',color:'プレミアムカラー',manual:'背幅を指定'},'white')+'</select>')+
 group(field('本文ページ数','<input type="number" id="length" min="2" max="1200" step="2" value="'+even+'">'),field('背幅（mm）','<input type="number" min="0.1" max="120" step="0.001" id="spine" value="0">'),field('背の色','<input type="color" id="spineColor" value="'+doc.pages.at(-1).bg+'">'))+
 '<div id="wrapView"></div><p class="hint">表紙計算ツールで寸法とバーコード領域を照合してください。四辺に各 3.175 mm を追加し、全面の背景図版を拡張します。300 dpi の RGB 画像 PDF です。本文 PDF では表紙と裏表紙の除外を選びます。</p><a href="https://kdp.amazon.co.jp/ja_JP/help/topic/G201953020" target="_blank" rel="noopener">KDP の表紙仕様</a>'
}
function showCover(){
 const stock=$('#stock').value,manual=stock==='manual',n=cl(Math.round(+$('#length').value),0,1200);
 $('#spine').readOnly=!manual;$('#length').readOnly=manual;
 if(!manual)$('#spine').value=(n*({white:.0572,cream:.0635,color:.0596})[stock]).toFixed(4);
 const w=+$('#spine').value;
 if(w<=0||w>120||doc.pages.length<2){$('#wrapView').textContent='ページ数または背幅を指定してください。';return}
 let cover=wrapCover(doc,w,$('#spineColor').value);
 $('#wrapView').innerHTML='<h3>'+round(cover.w)+' × '+round(cover.h)+' mm</h3>';
 let c=paintPage(cover,0,Math.min(820/cover.w,500/cover.h));c.style='display:block;width:100%;max-height:220px;object-fit:contain';$('#wrapView').append(c)
}
