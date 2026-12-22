const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const cl=(v,min,max)=>Math.min(max,Math.max(min,v)), round=x=>Math.round(x*100)/100;
const clone=x=>structuredClone(x), uid=()=>crypto.randomUUID?.()||'f'+Math.random().toString(36).slice(2);
const xml=v=>String(v??'').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\ufffe\uffff]/g,'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const fonts={serif:'"Yu Mincho","Hiragino Mincho ProN","Noto Serif CJK JP",serif',sans:'"Yu Gothic","Hiragino Sans","Noto Sans CJK JP",sans-serif',latin:'Georgia,"Times New Roman","Liberation Serif",serif',ui:'Arial,"Liberation Sans",sans-serif',mono:'"Courier New",monospace'};
const sizes={'A5':[148,210],'B5':[182,257],'A4':[210,297],'B6':[128,182],'A6':[105,148],'四六判':[127,188],'KDP 6 × 9 in':[152.4,228.6],'KDP 5 × 8 in':[127,203.2],'正方形':[210,210],'A4 横':[297,210]};
const paper='#fffdf6', blue='#123747', orange='#dc5632';
function frame(type,x,y,w,h,props={}){
 return {id:uid(),type,x,y,w,h,angle:0,opacity:100,lock:false,hide:false,role:type==='text'?'p':type==='image'?'img':'skip',color:blue,...props}
}
function txt(x,y,w,h,size,text,opts={}){return frame('text',x,y,w,h,{text,size,font:'serif',bold:false,italic:false,align:'left',vertical:false,tracking:0,leading:1.65,cols:1,gap:6,...opts})}
function photo(src,x,y,w,h,alt,props={}){return frame('image',x,y,w,h,{src,alt,fit:'cover',fx:50,fy:50,...props})}
const box=(x,y,w,h,color)=>frame('rect',x,y,w,h,{color});
const label=(x,y,w,size,text,opts={})=>txt(x,y,w,size*.7,size,text,{font:'ui',bold:true,leading:1.22,tracking:1.1,role:'skip',...opts});
const head=(x,y,w,h,size,text,opts={})=>txt(x,y,w,h,size,text,{role:'h1',tracking:1.6,leading:1.3,bold:true,...opts});
const page=(title='新規ページ',items=[],bg='#ffffff')=>({id:uid(),title,items,bg,toc:true});
function book(title='新しいドキュメント',format='A5'){
 let [w,h]=sizes[format];
 return {folio:1,id:uid(),title,author:'',lang:'ja',w,h,margin:14,bleed:3,rtl:false,cover:false,folioNum:false,assets:{},pages:[page('本文')]}
}
function sample(){
 const d=book('海辺の時間　Vol. 01');
 const body='朝一番の船に乗った。港を離れてしばらくすると、遠くの岬に白い灯台が見えてきた。甲板に出ると、潮の匂いがした。\n　桟橋から続く細い坂道を上っていく。古い家の軒先には、洗ったばかりの網が干してある。風が吹くたびに、網の影が石畳の上をゆっくりと動いた。\n　坂の途中の小さな店で、冷えたラムネを一本買った。店のおばあさんが、灯台へ行くなら海沿いの道がいいよ、と教えてくれた。\n　角を曲がると、視界いっぱいに海が広がった。白い帆が、青い水面を音もなく横切っていく。';
 const byline=(n)=>[box(14,191,120,.23,'#9badac'),label(14,195,90,7,'SEASIDE JOURNAL     /     01'),label(112,195,22,8,'0'+n,{align:'right'})];
 const side=(n,title,copy,art)=>page(title,[label(14,13,120,8,'FIELD NOTES      /      0'+n),head(14,27,124,22,26,title),txt(14,52,120,53,10.8,copy,{cols:2,leading:1.76}),photo(art,14,112,120,69,'島の岬と沖を行く帆船'),...byline(n)],paper);
 d.author='海辺の時間 編集部';d.cover=true;
 d.pages=[
 page('表紙',[photo('isle',0,0,148,210,'帆船の浮かぶ静かな入江',{role:'skip'}),label(0,14,148,9,'THE COASTAL ISSUE',{align:'center'}),head(0,28,148,38,59,'凪の旅',{align:'center',tracking:5}),label(0,64,148,12,'N A G I     /     0 1',{align:'center'}),head(8,177,132,15,21,'特集　海辺の時間',{align:'center',color:paper})]),
 page('海辺の時間',[photo('cape',0,0,148,210,'赤い屋根の灯台と海辺の小道',{lock:true}),label(15,16,100,8,'S E A S I D E    J O U R N A L',{tracking:.6}),box(15,24,13,.68,blue),head(13,30,130,28,52,'海辺の時間',{tracking:2.5}),txt(15,59,117,14,17,'Time by the Sea',{font:'latin',italic:true,leading:1.18,tracking:1}),label(15,194,42,8,'02',{color:paper})]),
 page('岬の町を歩く',[label(14,14,86,8,'TRAVEL  NOTES',{color:orange}),label(93,14,41,8,'CHAPTER   01',{align:'right'}),box(14,21,120,.3,blue),photo('bay',14,28,120,67,'小さな港に浮かぶ白い帆船'),head(13,103,127,16,25,'岬の町を歩く',{tracking:2.7}),box(14,122,10,.75,orange),txt(14,129,120,57,10.35,body,{cols:2,leading:1.66,gap:6}),...byline(3)],paper),
 side(4,'朝の船着き場','午前六時、船着き場はもう賑やかだった。台車に積み上げた木箱を、二人の男が手際よく船に運び込んでいる。\n　出航を告げる汽笛が鳴る。桟橋にいた犬が、船の行く先を見つめながら一度だけ吠えた。','isle'),
 page('夕凪',[photo('dusk',0,0,148,210,'夕暮れの港を渡る帆船'),head(15,16,118,38,38,'夕凪',{color:paper}),label(15,43,116,9,'THE QUIET HOURS',{color:paper})]),
 page('潮風の便り',[label(14,14,120,8,'L E T T E R S'),head(14,50,115,27,26,'潮風の便り'),txt(18,86,102,89,12,'旅先で葉書を買うことにしている。海の色は、印刷された青よりもずっと深い。そんなことを一行だけ書いて、切手を貼る。\n　明日には私のほうが先に着いてしまう。それでも、何日か遅れて島の空気が届くのが楽しみだ。',{vertical:true,leading:2.1}),...byline(6)],paper),
 side(7,'帰りの航路','帰りの船では、窓際の一番後ろに座った。岬を回ると、朝歩いたばかりの小道が一本の白い線になって見えた。\n　島が見えなくなるまで、私はずっと窓の外を眺めていた。','bay'),
 page('奥付',[head(0,85,148,20,26,'海辺の時間',{align:'center',color:paper}),label(0,109,148,8,'SEASIDE JOURNAL    /    VOL. 01',{align:'center',color:paper}),txt(0,184,148,12,9,'発行　海辺の時間 編集部',{align:'center',color:paper})],blue)];
 return d
}
function preset(type,format,title){
 if(type==='sample')return sample();
 if(type==='feature')return featureSample();
 let b=book(title||undefined,format),{w,h}=b,L=w-28;
 if(type==='book'||type==='novel'){
  const v=type==='novel';b.rtl=v;b.folioNum=true;
  b.pages=[page('第一章',[head(14,19,L,17,21,'第一章'),txt(14,43,L,h-61,11,'ここに本文を入力します。',{vertical:v,leading:1.8})])];
 }
 if(type==='paperback'){
  b.cover=true;b.folioNum=true;
  b.pages=[page('表紙',[head(7,h*.34,w-14,h*.37,24,b.title,{align:'center',color:paper})],blue),
    page('第一章',[head(14,16,L,18,22,'第一章'),txt(14,40,L,h-58,11,'本文を入力します。')]),
    page('裏表紙',[],blue)];
  b.pages.at(-1).toc=false
 }
 if(type==='flyer'){
  b.pages=[page('表面',[photo('bay',0,0,w,h*.56,'帆船と港'),head(14,h*.62,L,25,27,'海の見える町へ'),txt(14,h*.77,L,h*.18,11,'開催日　　月　　日\n会場　港の広場')],paper),page('裏面',[head(14,17,L,19,24,'ご案内'),txt(14,46,L,h-63,11,'詳細をご記入ください。',{cols:2})])];
 }
 return b
}
function validate(d){
 const ok=(v,a=-2000,b=2000)=>Number.isFinite(v)&&v>=a&&v<=b, color=s=>/^#[0-9a-f]{6}$/i.test(s);
 const bad=()=>{throw Error('Folio のプロジェクト形式を確認してください。')};
 const ids=new Set();
 function checkId(id){if(typeof id!=='string'||!/^[a-z0-9-]+$/i.test(id)||ids.has(id))bad();ids.add(id)}
 if(!d||d.folio!==1||!Array.isArray(d.pages)||!d.pages.length||!ok(d.w,40,600)||!ok(d.h,40,600)||!ok(d.margin,0,100)||!ok(d.bleed,0,15)||!['ja','en'].includes(d.lang)||typeof d.title!=='string'||typeof d.author!=='string'||!d.assets||Array.isArray(d.assets)||typeof d.assets!=='object')bad();
 checkId(d.id);
 for(const [key,s] of Object.entries(d.assets)){
  checkId(key);if(typeof s!=='string'||!/^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(s))bad()
 }
 for(const p of d.pages){
  checkId(p.id);if(p.panels||p.readOrder&&!Array.isArray(p.readOrder)||!color(p.bg)||typeof p.title!=='string'||!Array.isArray(p.items))bad();
  for(const f of p.items){
   checkId(f.id);if(!['text','image','rect','oval','line'].includes(f.type)||!color(f.color)||!ok(f.x)||!ok(f.y)||!ok(f.w,.1)||!ok(f.h,.1)||!ok(f.angle,-360,360)||!ok(f.opacity,0,100)||!['h1','h2','p','skip','img'].includes(f.role))bad();
   if(f.type==='text'&&(!Object.hasOwn(fonts,f.font)||typeof f.text!=='string'||!ok(f.size,3,400)||!ok(f.gap,0,100)||!Number.isInteger(f.cols)||!ok(f.cols,1,6)||!ok(f.leading,.7,5)||!ok(f.tracking,-2,40)))bad();
   if(f.type==='image'&&((f.wrap!==undefined&&typeof f.wrap!=='boolean')||(f.wrapGap!==undefined&&!ok(f.wrapGap,0,50))))bad();
   if(f.type==='image'&&(!['cape','bay','isle','dusk'].includes(f.src)&&!Object.hasOwn(d.assets,f.src)||!ok(f.fx,0,100)||!ok(f.fy,0,100)||typeof f.alt!=='string'))bad()
  }
 }
 checkArticles(d,checkId,ok,bad);
 return d
}
