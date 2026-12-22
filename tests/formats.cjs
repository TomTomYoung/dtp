// Reuse the production renderer and file writers under Node. No network required.
const {createCanvas,Path2D}=require('@napi-rs/canvas');
const {readFileSync,writeFileSync,mkdirSync}=require('node:fs');
const {spawnSync}=require('node:child_process');
const assert=require('node:assert/strict');
const read=f=>readFileSync('src/'+f+'.js','utf8');
const document={createElement:()=>createCanvas(1,1)};
function part(file, start, end) {
 const js=read(file);
 return js.slice(js.indexOf(start), end?js.indexOf(end):undefined)
}
const source=[...['art','model','layout','export'].map(read),
 part('actions','function reading(p)','function readingEditor'),
 part('editor','function splitManuscript('),
 'let doc;'
].join('\n');
mkdirSync('reports',{recursive:true});
const write=(f,data)=>writeFileSync('reports/'+f,data);
async function report(){
 doc=sample();
 validate(doc);
 assert.deepEqual(audit(doc),[]);
 for(let type of ['book','flyer','novel','paperback','blank','sample'])validate(preset(type,'A5','test'));
 for(let v of [true,false])for(let cols of [1,2]){
  let text='いろはにほへと。ふたりは歩いた。「こんにちは、世界！」\n雨の朝に、花が咲いた。🪻'.repeat(135);
  let result=splitManuscript(text,v,11,cols,1.75);
  assert.ok(result.length>=4);
  assert.equal(result.map(p=>p.items[0].text).join(''),text);
  assert.ok(result.every(p=>!typeset(p.items[0]).overflow));
  console.log('Pagination',v,cols,result.length,text.length)
 }
 for(let mode of ['print','none','interior','kdp']){
  let first=+['kdp','interior'].includes(mode);
  let pdf=await makePDF(doc,{mode,first,dpi:mode==='kdp'?300:150});
  write(mode+'.pdf',Buffer.from(await pdf.arrayBuffer()));
 }
 let jacket=wrapCover(doc,8.4,'#123747');
 assert.equal(jacket.w,310.75);
 assert.equal(jacket.pages[0].panels.leaves[0].title,'奥付');
 write('wrap.pdf',Buffer.from(await (await makePDF(jacket)).arrayBuffer()));
 for(let kind of ['flow','vertical','fixed']){
  let epub=await makeEpub(doc,kind==='fixed',kind==='vertical');
  write(kind+'.epub',Buffer.from(await epub.arrayBuffer()));
 }
 let manuscript='朝の光を待っている。'.repeat(400);
 let pages=splitManuscript(manuscript,false,11,1,1.7);
 let epub=await makeEpub({...doc,cover:false,pages});
 write('manuscript.epub',Buffer.from(await epub.arrayBuffer()));
 let html=await makeWeb(doc);
 write('viewer.html',html);write('web.zip',Buffer.from(await zip({'index.html':html}).arrayBuffer()));
 assert.ok(html.includes('海辺の時間'));
 let d=clone(doc);
 d.pages[2].items.push(txt(0,0,10,10,10,'hidden-test',{hide:true}));
 d.title='悪い <script> テスト & "';
 assert.ok(!(await makeWeb(d)).includes('hidden-test'));
 assert.ok((await makeEpub(d)).size>1000);
 assert.equal(bleedFor(doc,1,'kdp',1).l,0);
 assert.equal(bleedFor(doc,2,'kdp',1).l,3.175);
 doc.rtl=true;
 assert.equal(bleedFor(doc,1,'kdp',1).l,3.175);
 assert.equal(bleedFor(doc,2,'kdp',1).l,0);
}
eval(source+'\n('+report.toString()+')()').then(()=>{
 let r=spawnSync(process.env.PYTHON||'python',['tests/verify.py','--formats'],{stdio:'inherit'});
 process.exitCode=r.status??1
}).catch(e=>{console.error(e);process.exitCode=1});
