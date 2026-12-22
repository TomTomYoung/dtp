const icons={
 down:'M5 9l7 7 7-7',undo:'M9 5 3 11l6 6M4 11h10a6 6 0 0 1 6 6v2',redo:'M15 5l6 6-6 6m5-6H10a6 6 0 0 0-6 6v2',
 edit:'M4 16 16 4q2-2 4 0t0 4L8 20 3 21zM14 6l4 4',save:'M4 3h13l4 4v14H3V3zM7 3v6h9V3M7 21v-8h10v8',eye:'M2 12Q12-5 22 12 12 29 2 12z M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',export:'M12 16V3m-5 5 5-5 5 5M4 13v7h16v-7',pointer:'M4 3l6 18 3-8 8-3z',hand:'M6 12V6a1.6 1.6 0 0 1 3.2 0v5-7.4a1.6 1.6 0 0 1 3.2 0V11 5a1.6 1.6 0 0 1 3.2 0v7-5a1.7 1.7 0 0 1 3.4 0v8q0 7-7 7-4 0-6-4l-4-6q0-3 4 0z',type:'M4 8V4h16v4m-8-4v16m-4 0h8',image:'M3 4h18v16H3zM3 17l6-6 4 4 3-3 5 5M17 8a1.3 1.3 0 1 1-2.6 0 1.3 1.3 0 1 1 2.6 0',shape:'M11 15H3V3h12v8M21 16a5 5 0 1 1-10 0 5 5 0 1 1 10 0',flow:'M4 4h16M4 9h16M4 14h7M4 19h7m7-6v8m-3-3 3 3 3-3',prev:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7',spread:'M2 4h7l3 2 3-2h7v15h-7l-3 2-3-2H2zM12 6v14',guide:'M3 3h18v18H3zM8 7h8m-9 1v8m1 1h8m1-9v8',plus:'M4 12h16M12 4v16',minus:'M4 12h16',fit:'M8 4H4v4m12-4h4v4M4 16v4h4m12-4v4h-4',help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 5 2l-2 2v1m0 3v.1',
 more:'M5 12h.4m6.4 0h.4m6.4 0h.4',close:'M5 5l14 14M5 19 19 5',page:'M5 2h10l4 4v16H5zM14 2v5h5',copy:'M8 8h13v13H8zM16 6V3H3v13h3',trash:'M3 6h18M8 6V3h8v3M6 6l1 15h10l1-15M10 10v7m4-7v7',lock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3',unlock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0',off:'M3 3l18 18M2 12q3-5 6-6m4-1q5 0 10 7l-3 4m-3 2Q9 21 2 12',check:'M5 12l5 5L20 6',cloud:'M6 18C0 18 0 10 5 9 6 1 18 2 18 9 24 9 24 18 18 18M8 14l3 3 5-6',rect:'M3 4h18v16H3z',oval:'M22 12a10 9 0 1 1-20 0 10 9 0 1 1 20 0',line:'M3 20 21 4',folder:'M2 5h7l3 3h10l-2 12H3z',settings:'M3 7h5m4 0h9M3 17h11m4 0h3M8 5h4v4H8zM14 15h4v4h-4z',palette:'M12 2a10 10 0 0 0 0 20c5 0-2-7 4-7 10 0 6-13-4-13zM7 10h.4M11 6h.4M16 8h.4',top:'M5 10l7-7 7 7M12 3v18',bottom:'M5 14l7 7 7-7M12 3v18',center:'M3 6h18M7 12h10M3 18h18',left:'M3 6h18M3 12h10M3 18h18',right:'M3 6h18M11 12h10M3 18h18'
};
function icon(name){return '<i data-i="'+name+'"><svg viewBox="0 0 24 24" fill="'+(name==='pointer'?'currentColor':'none')+'" stroke="currentColor" stroke-width="'+(name==='more'?3.6:1.75)+'" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+icons[name]+'"/></svg></i>'}
$$('i[data-i]').forEach(e=>e.outerHTML=icon(e.dataset.i));
const btn=(a,label='',ic='',css='',title='')=>'<button type="button" data-a="'+a+'" class="'+css+'" '+(title?'title="'+xml(title)+'" aria-label="'+xml(title)+'"':'')+'>'+(ic?icon(ic):'')+label+'</button>';
const opt=(values,val)=>Object.entries(values).map(([k,v])=>'<option value="'+xml(k)+'" '+(k==val?'selected':'')+'>'+xml(v)+'</option>').join('');
const field=(name,el)=>'<label class="field"><span>'+name+'</span>'+el+'</label>';
const num=(key,name,val,unit='mm',min=0,max=2000,step=.1)=>field(name,'<div class="inputwrap"><input type="number" data-k="'+key+'" min="'+min+'" max="'+max+'" value="'+round(val)+'" step="'+step+'">'+unit+'</div>');
const check=(key,name,val)=>'<label class="check"><input type="checkbox" data-k="'+key+'" '+(val?'checked':'')+'>'+name+'</label>';
const str=(key,name,val)=>field(name,'<input data-k="'+key+'" value="'+xml(val)+'">');
const select=(key,name,list,val)=>field(name,'<select data-k="'+key+'">'+opt(list,val)+'</select>');
const group=(...items)=>'<div class="fields">'+items.join('')+'</div>';
const section=(name,ic,body)=>'<section><h3>'+icon(ic)+name+'</h3>'+body+'</section>';
const tabs=(items,cur)=>'<div class="tabbar">'+Object.entries(items).map(([a,v])=>btn(a,v,'',a===cur?'active':'')).join('')+'</div>';
const palette=['#ffffff','#fffdf6','#ffdf9b','#e25435','#6bb7c7','#0b7386','#123747','#20202a'];
function color(key,val){
 return '<div class="inputwrap"><input aria-label="色を選択" type="color" data-k="'+key+'" value="'+val+'"><input aria-label="カラーコード" data-k="'+key+'" value="'+val.toUpperCase()+'"></div><div class="swatches">'+palette.map(v=>'<button data-a="color:'+key+':'+v+'" aria-label="'+v+'" class="'+(v===val?'chosen':'')+'" style="background:'+v+'"></button>').join('')+'</div>'
}
const formatName=d=>Object.keys(sizes).find(k=>sizes[k][0]===d.w&&sizes[k][1]===d.h)||'カスタム';
const pageOf=()=>doc.pages[at], itemOf=()=>pageOf()?.items.find(f=>f.id===sel);
const view=$('#viewport'),spread=$('#spread'),panel=$('#panel'),dialog=$('#dialog'),menu=$('#popup');
let doc,at=0,sel=null,mode='pick',leftTab='pages',rightTab='prop',zoom=0,scale=1,duo=true,guides=false,preview=false,snap=true,drag=null;
let historyBack=[],historyForward=[],typing=null,clip=null,toastTimer,busy=false;
const names={text:'テキスト',image:'画像',rect:'長方形',oval:'楕円',line:'罫線'};
const frameName=f=>f.type==='text'?f.text.slice(0,24)||'テキスト':f.alt||names[f.type];
function toast(t){let e=$('#toast');e.textContent=t;e.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>e.hidden=true,3200)}
const flag=(key,on)=>$$('[data-a="'+key+'"]').forEach(e=>e.classList.toggle('active',on));
const disable=(a,state)=>{const el=$('[data-a="'+a+'"]');if(el)el.disabled=state};
function pairs(){
 const list=[];
 for(let i=0;i<doc.pages.length;){let x=[i++];if(duo&&x[0]!==0&&i<doc.pages.length)x.push(i++);list.push(x)}
 return list
}
function current(){return pairs().find(g=>g.includes(at))}
function updateUI(){
 $('#docname strong').textContent=doc.title||'無題';document.title=(doc.title||'無題')+' · Folio';
 disable('undo',!historyBack.length);disable('redo',!historyForward.length);
 for(let a of ['prop','doc','layers','pages','pick','pan'])flag(a,[rightTab,leftTab,mode].includes(a));
 flag('guides',guides);flag('spread',duo);
 $('#format').textContent=formatName(doc)+'　'+doc.w+' × '+doc.h+' mm';
 let g=current();$('#numbers').textContent=g.map(n=>n+1).join(' – ')+' / '+doc.pages.length;
 disable('prev',g[0]===0);disable('next',g.at(-1)===doc.pages.length-1);
 $('#zoom').textContent=Math.round(scale*2540/96)+'%';
 const issues=audit(doc);
 $('#preflight').innerHTML='<em></em>'+(issues.length?'要確認 '+issues.length+' 件':'問題なし');$('#preflight').classList.toggle('warn',!!issues.length);
 view.style.cursor=mode==='pan'?'grab':'default';
}
function rail(reveal=false){
 clearTimeout(thumbnailTimer);
 const r=$('#rail'),foot=$('#leftfoot'),prev=r.scrollTop;
 if(leftTab==='pages'){
  const width=Math.max(43,Math.min((r.clientWidth-48)/2,143*doc.w/doc.h));
  r.innerHTML=pairs().map(g=>'<div class="pair '+(g.includes(at)?'current':'')+'"><div class="row">'+[...g].sort((a,b)=>doc.rtl?b-a:a-b).map(i=>'<button class="thumb" draggable="true" data-a="page:'+i+'" title="'+(i+1)+'　'+xml(doc.pages[i].title)+'"><canvas style="width:'+width+'px" data-n="'+i+'"></canvas></button>').join('')+'</div><small data-a="page:'+g[0]+'">'+g.map(i=>i+1).join(' – ')+'</small></div>').join('');
  for(let c of $$('.thumb canvas')){let i=+c.dataset.n;paintPage(doc,i,width*1.75/doc.w,c)}
  foot.innerHTML=btn('addPage','ページ追加','plus','outline')+btn('pageMenu','','more','','ページ操作');
 }else{
  r.innerHTML='<small>ページ '+(at+1)+' ・ 上ほど手前</small>'+[...pageOf().items].reverse().map(f=>'<div class="layer '+(f.id===sel?'active':'')+'">'+btn('choose:'+f.id,'<span>'+xml(frameName(f))+'</span>',f.type==='text'?'type':f.type)+btn('hide:'+f.id,'',f.hide?'off':'eye','',f.hide?'表示':'非表示')+btn('lock:'+f.id,'',f.lock?'lock':'unlock','',f.lock?'ロック解除':'ロック')+'</div>').join('');
  foot.innerHTML=btn('orderup','','top','','前面へ')+btn('orderdown','','bottom','','背面へ')+btn('duplicate','','copy','','複製')+btn('remove','','trash','','削除')
 }
 r.scrollTop=prev;
 if(reveal)r.querySelector('.current')?.scrollIntoView({block:'nearest'})
}
function rulers(){
 if(preview)return;
 const box=spread.getBoundingClientRect(),vp=view.getBoundingClientRect();
 for(let h of [true,false]){
  let x=h?box.left-vp.left:box.top-vp.top,a=h?vp.width:vp.height,step=scale<1.4?10:scale>5?2:5,parts=[];
  for(let j=Math.ceil(-x/scale/step)*step;j<(a-x)/scale;j+=step){
   let big=j%(step*4)===0;
   parts.push('<span style="'+(h?'left:':'top:')+(x+j*scale)+'px;'+(h?'height:':'width:')+(big?8:4)+'px">'+(big?'<b>'+j+'</b>':'')+'</span>')
  }
  $(h?'#rx':'#ry').innerHTML=parts.join('')
 }
}
function outline(){
 $$('.selection').forEach(e=>e.remove());
 const f=itemOf(),host=spread.querySelector('[data-page="'+at+'"]');
 if(!f||f.hide||!host||preview)return;
 let e=document.createElement('div');e.className='selection '+(f.type==='text'&&typeset(f).overflow?'bad':'');
 e.style.cssText='left:'+f.x*scale+'px;top:'+f.y*scale+'px;width:'+f.w*scale+'px;height:'+f.h*scale+'px;transform:rotate('+f.angle+'deg);'+(f.lock?'pointer-events:none;outline:1px dashed gray':'');
 if(!f.lock)for(let [k,x,y] of [['nw',0,0],['n',50,0],['ne',100,0],['e',100,50],['se',100,100],['s',50,100],['sw',0,100],['w',0,50]])e.innerHTML+='<span class="knob" data-edge="'+k+'" style="left:'+x+'%;top:'+y+'%;cursor:'+k+'-resize"></span>';
 host.append(e)
}
function canvasView(center=false){
 let g=current();if(doc.rtl)g.reverse();
 const W=view.clientWidth,H=view.clientHeight,pad=preview?12:cl(W*.05,18,62),head=preview?10:86;
 scale=zoom||Math.max(.15,Math.min((W-2*pad)/(doc.w*g.length),(H-head-30)/doc.h));
 const w=doc.w*scale,h=doc.h*scale,bw=Math.max(W,w*g.length+2*pad),bh=Math.max(H,h+head+29);
 $('#buffer').style.cssText='width:'+bw+'px;height:'+bh+'px';
 spread.style.left=(bw-w*g.length)/2+'px';spread.style.top=(bh-h+head-(preview?10:25))/2+'px';
 spread.innerHTML='';
 for(let i of g){
  const el=document.createElement('div');el.className='sheet';el.dataset.page=i;el.style.cssText='width:'+w+'px;height:'+h+'px';
  el.append(paintPage(doc,i,Math.min(scale*Math.max(2,devicePixelRatio),4000/Math.max(doc.w,doc.h))));
  if(guides&&!preview)el.insertAdjacentHTML('beforeend','<div class="guide" style="inset:'+doc.margin*scale+'px"></div><div class="guide bleed" style="inset:'+(-doc.bleed*scale)+'px"></div>');
  spread.append(el)
 }
 if(center){view.scrollLeft=(bw-W)/2;view.scrollTop=0}
 outline();rulers()
}
function panelView(keep=false){
 const y=panel.scrollTop,f=itemOf(),p=pageOf(),d=doc;
 const pageSize=select('d.format','判型',Object.fromEntries([...Object.keys(sizes),'カスタム'].map(n=>[n,n])),formatName(d))+group(num('d.w','幅',d.w,'mm',40,600),num('d.h','高さ',d.h,'mm',40,600));
 const guidesUI=group(num('d.margin','余白',d.margin,'mm',0,100),num('d.bleed','塗り足し',d.bleed,'mm',0,15))+check('v.guides','ガイドを表示',guides)+check('v.snap','位置をスナップ',snap);
 if(rightTab==='doc'){
  panel.innerHTML=section('書誌情報','spread',str('d.title','タイトル',d.title)+str('d.author','著者',d.author)+select('d.lang','言語',{ja:'日本語',en:'English'},d.lang))+
   section('製本・ページ設定','settings',tabs({'ltr':'左綴じ','rtl':'右綴じ'},d.rtl?'rtl':'ltr')+check('d.cover','先頭を表紙として扱う',d.cover)+check('d.folioNum','ノンブルを自動で振る',d.folioNum))+
   articleList(d)+
   section('書き出し前の確認','check',btn('check','プリフライト','','outline full')+'<p class="hint">目次には各ページのタイトルを使います。リフロー版の順序は各ページで調整できます。</p>');
 }else if(!f){
  panel.innerHTML=section('ページ '+(at+1),'page',str('p.title','ページタイトル',p.title)+check('p.toc','EPUB の目次に含める',p.toc))+
   section('用紙サイズ','rect',pageSize+'<p class="hint">全ページに適用</p>')+
   section('ガイド','guide',guidesUI)+section('背景色','palette',color('p.bg',p.bg))+
   section('ページ操作','copy',group(btn('dupPage','複製','copy','outline'),btn('delPage','削除','trash','outline danger'))+btn('order','EPUB の読み順','flow','outline full'));
 }else{
  const article=articleFor(d,f);
  const edit=f.type==='text'?textPanel(f,article)+section(article?'この枠の書式':'書式','type',
   select('f.font','フォント',{serif:'明朝体',sans:'ゴシック体',latin:'Georgia / Serif',ui:'Arial / Sans',mono:'等幅'},f.font)+
   group(num('f.size','サイズ',f.size,'pt',3,400),num('f.leading','行送り',f.leading,'倍',.7,5,.05))+
   tabs({'horizontal':'横書き','vertical':'縦書き'},f.vertical?'vertical':'horizontal')+
   '<div class="tabbar">'+btn('bold','<b>B</b>','',f.bold?'active':'','太字')+btn('italic','<em>I</em>','',f.italic?'active':'','斜体')+['left','center','right'].map((a,j)=>btn('align:'+a,'',a,f.align===a?'active':'',['行頭揃え','中央揃え','行末揃え'][j])).join('')+'</div>'+
   group(num('f.tracking','字間',f.tracking,'pt',-2,40),num('f.cols','段数',f.cols,'段',1,6,1),num('f.gap','段間',f.gap,'mm',0,100))+color('f.color',f.color)+(article?btn('articleStyle','全枠にこの書式を適用','','outline full'):'')):
   f.type==='image'?section('画像','image',btn('replace','画像を差し替え','image','outline full')+select('f.fit','配置方法',{cover:'枠を埋める',contain:'全体を表示'},f.fit)+group(num('f.fx','横位置',f.fx,'%',0,100),num('f.fy','縦位置',f.fy,'%',0,100))+check('f.wrap','本文を回り込ませる',!!f.wrap)+(f.wrap?num('f.wrapGap','画像と本文の間隔',f.wrapGap??2,'mm',0,50):'')+str('f.alt','代替テキスト',f.alt)+btn('fill','塗り足しまで広げる','','outline full')):section(names[f.type],'shape',color('f.color',f.color));
  panel.innerHTML='<section><div class="line"><h3>'+names[f.type]+'</h3><div class="row">'+btn('lock:'+f.id,'',f.lock?'lock':'unlock','','ロック切替')+btn('duplicate','','copy','','複製')+btn('remove','','trash','danger','削除')+btn('deselect','','close','','選択解除')+'</div></div></section>'+
   (f.lock?'<section>'+btn('lock:'+f.id,'ロックを解除','unlock','outline full')+'</section>':edit+
   section('位置とサイズ','fit',group(num('f.x','X',f.x,'mm',-2000),num('f.y','Y',f.y,'mm',-2000))+group(num('f.w','幅',f.w,'mm',.1),num('f.h','高さ',f.h,'mm',.1))+group(num('f.angle','回転',f.angle,'°',-360,360),num('f.opacity','不透明度',f.opacity,'%',0,100))+
   group(btn('orderup','前面へ','top','outline'),btn('orderdown','背面へ','bottom','outline')))+
   (['image','text'].includes(f.type)?section('リフロー型 EPUB','flow',select('f.role','役割',f.type==='text'?(article?{p:'本文',skip:'除外'}:{h1:'章見出し',h2:'小見出し',p:'本文',skip:'除外'}):{img:'挿絵',skip:'除外'},f.role)+btn('order','読み順を編集','','full outline')):''))
 }
 if(f&&panel.querySelector('[data-k="a.text"]'))articleStatus(articleFor(d,f),f,true);
 panel.scrollTop=keep?y:0
}
function render(reveal=false,keep=false){canvasView(reveal);panelView(keep);rail(reveal);updateUI()}
