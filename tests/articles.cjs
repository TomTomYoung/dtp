// Reconstruct the rendered lines, not only the cached frame text. Embedded
// marks, combining sequences and emoji must survive a break on either side.
const {createCanvas,Path2D}=require('@napi-rs/canvas');
const {readFileSync}=require('node:fs');
const assert=require('node:assert/strict');
const document={createElement:()=>createCanvas(1,1)};
const read=f=>readFileSync('src/'+f+'.js','utf8');
const actions=read('actions');
const src=['art','model','layout','articles','feature','export'].map(read).join('\n')+'\n'+
 actions.slice(actions.indexOf('function reading(p)'),actions.indexOf('function readingEditor'));
async function test(){
 let checks=0;
 function verify(d,a,full=false){
  const entries=articleFrames(d,a),state=articleLayouts.get(a);
  let rendered='',offset=0;
  const boundaries=new Set([a.text.length,...Array.from(seg.segment(a.text),o=>o.index)]);
  for(const {f,p} of entries){
   const {lines,em,start,end,used,overflow}=typeset(f);
   assert.equal(start,offset);
   assert.ok(boundaries.has(end),'a grapheme was split');
   assert.equal(used,end-start);
   const areas=wrapAreas(f,p);
   let s='';
   for(const {line,start,cross,hard} of lines){
    for(const g of line){
     const x=start+g.offset;
     for(const [l,r,t,b] of areas)assert.ok(x>=r-.001||x+g.width<=l+.001||cross>=b-.001||cross+em<=t+.001,'text intersects wrapped art');
     s+=g.g
    }
    if(hard)s+='\n'
   }
   assert.equal(s,f.text);
   assert.equal(overflow,!!state.remaining&&entries.findLast(e=>!e.f.hide)?.f===f);
   rendered+=s;offset=end
  }
  assert.equal(rendered,a.text.slice(0,state.placed));
  assert.equal(rendered+a.text.slice(offset),a.text);
  assert.equal(offset+state.remaining,a.text.length);
  if(full)assert.equal(rendered,a.text);
  checks++
 }
 const d=validate(featureSample()),a=d.articles[0],initial=a.text;
 verify(d,a,true);
 const frames=articleFrames(d,a).map(e=>e.f);
 const heading=d.pages[0].items.find(f=>f.role==='h1'),before=clone(heading);
 const photoFrame=d.pages[1].items.find(f=>f.type==='image');
 const original=frames.map(f=>f.text);
 for(const text of ['','短い原稿','加筆しました。'+initial,initial.slice(37),initial]){
  a.text=text;reflow(d);verify(d,a,true);
  if(text==='短い原稿')assert.deepEqual(frames.slice(1).map(f=>f.text),['',''])
 }
 assert.deepEqual(original,frames.map(f=>f.text));
 const sample='「夜明けの市場」abc defghij　か\u3099👨‍👩‍👧‍👦🇯🇵🌊、行くよ！\n\n';
 a.text=Array.from({length:68},(_,i)=>i+sample).join('');
 const imageSize={...photoFrame};let landscape;
 for(const vertical of [true,false])for(const cols of [2,3])for(const w of [15,47,81,118]){
  for(const f of frames)Object.assign(f,{vertical,cols});
  Object.assign(photoFrame,{x:31,y:48,w,h:63,angle:w===47?25:0});
  reflow(d);verify(d,a);
  const hidden=clone(photoFrame);
  photoFrame.hide=true;reflow(d);verify(d,a);
  const free=frames[1].text.length;
  Object.assign(photoFrame,hidden);reflow(d);
  assert.ok(frames[1].text.length<free)
 }
 for(const kind of ['bay','cape']){
  Object.assign(photoFrame,{...imageSize,fit:'contain',src:kind});
  reflow(d);verify(d,a);
  if(kind==='bay')assert.ok(frames[1].text.length);
  else assert.notEqual(frames[1].text.length,landscape);
  landscape=frames[1].text.length
 }
 frames[0].hide=true;frames[1].w=.2;reflow(d);verify(d,a);
 assert.equal(frames[0].text+frames[1].text,'');
 frames[0].hide=false;frames[1].w=120;
 Object.assign(frames[1],{angle:18,font:'mono',size:13.6,leading:2});
 a.after=6;a.indent=1.5;reflow(d);verify(d,a);
 assert.deepEqual(heading,before);
 assert.equal(audit(d).filter(w=>w.msg.includes('文字あふれ')).length,1);
 a.auto=true;const added=reflow(d,true);assert.ok(added>0);verify(d,a,true);
 const recovered=validate(JSON.parse(JSON.stringify(d)));
 recovered.pages[0].items.find(f=>f.id===frames[0].id).text='stale';
 reflow(recovered);verify(recovered,recovered.articles[0],true);
 assert.equal(recovered.articles[0].text,a.text);
 for(const id of ['unknown',heading.id,photoFrame.id,frames[0].id]){
  const invalid=clone(d);invalid.articles[0].frames.push(id);
  assert.throws(()=>validate(invalid))
 }
 d.pages.reverse();reflow(d);verify(d,a);
 d.pages.splice(1,1);reflow(d);verify(d,a);
 unlinkFrame(d,a,frames[0]);reflow(d);verify(d,a);
 assert.equal(frames[0].text,'');
 const pair=book('ふたつの記事'),u=txt(10,10,80,32,11,'先頭'),v=txt(10,45,80,80,11,'続き'),other=txt(10,130,90,60,12,'');
 pair.pages[0].items=[v,u,other];
 const one=makeArticle('短編','',[]),two=makeArticle('別稿','別の記事',[other]);
 pair.articles=[one,two];linkFrames(pair,one,[u,v]);
 assert.equal(one.text,'先頭続き');
 one.text=sample.repeat(3);reflow(pair);verify(pair,one,true);verify(pair,two,true);
 assert.equal(readingRuns(pair.pages)[0][0].text,one.text);
 one.text=initial;reflow(pair,true);verify(pair,one);verify(pair,two,true);
 assert.equal(other.text,'別の記事');
 pair.pages[0].items=[other];reflow(pair);
 assert.equal(one.frames.length,0);verify(pair,one);assert.equal(one.text,initial);
 unlinkFrame(pair,two,other);assert.equal(other.text,'別の記事');
 const doc=book('EPUB');
 const continuous='港の鐘が二つ鳴った。'.repeat(380);
 doc.author='編集部';doc.pages=splitManuscript(continuous,false,11,2,1.7,doc);
 const story=makeArticle('港',continuous,doc.pages.map(p=>p.items[0]));
 for(const p of doc.pages){delete p.thread;delete p.part}
 doc.articles=[story];reflow(doc);verify(doc,story,true);
 const epub=Buffer.from(await (await makeEpub(doc)).arrayBuffer()).toString();
 assert.equal(epub.split('<p>'+continuous+'</p>').length,2);
 assert.ok(!epub.includes('EPUB/p2.xhtml'));
 const long=txt(0,0,590,590,3,'朝'.repeat(16383)+'👨‍👩‍👧‍👦');
 assert.equal(typeset(long).used,long.text.length);
 console.log('PASS',checks,'article layouts, wrapping, Unicode, round trips and linked EPUB')
}
eval(src+'\n('+test.toString()+')()').catch(e=>{console.error(e);process.exitCode=1});
