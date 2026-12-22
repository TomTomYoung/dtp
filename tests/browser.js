// Executed only by the isolated test build. No remote requests, persistent writes or downloads.
async function testUI(){
 const results=document.createElement('pre');
 results.style='position:fixed;z-index:100;left:0;top:0;background:white;padding:12px;';
 document.body.append(results);
 const log=t=>{results.textContent+=t+'\n';document.title=t};
 const ok=(v,name)=>{if(!v)throw Error(name);log('PASS '+name)};
 const check=(v,name)=>{if(!v)throw Error(name)};
 try{
  const click=a=>{const b=$$('[data-a="'+a+'"]').find(e=>e.offsetWidth);if(!b)throw Error(a+' missing');b.click()};
  const wait=async(fn)=>{for(let n=0;n<400;n++){if(fn())return;await new Promise(r=>setTimeout(r,50))}throw Error('Timeout '+fn.toString())};
  const choose=(id,value)=>{let el=$(id);el.value=value;el.dispatchEvent(new Event('change',{bubbles:true}))};
  const run=async()=>{click('confirm');await wait(()=>!busy);if(dialog.open&&$('#log').textContent)throw Error($('#log').textContent)};
  await wait(()=>started&&$('.sheet'));
  let output=null;
  download=(data,name)=>output={data,name};
  ok(!audit(doc).length&&$('#zoom').innerText!=='1%','Sample layout and scale');
  let original=JSON.stringify(doc);
  click('text');let t=panel.querySelector('textarea');t.value='編集する文字';t.dispatchEvent(new Event('input',{bubbles:true}));t.blur();
  check(itemOf().text==='編集する文字','文字の編集');
  click('vertical');check(itemOf().vertical,'縦書き');
  click('undo');check(!itemOf().vertical,'Undo');click('redo');check(itemOf().vertical,'Redo');
  click('duplicate');click('remove');click('dupPage');check(doc.pages.length===9,'複製');click('delPage');await run();
  ok(doc.pages.length===8,'Edit, undo, redo, page duplication and deletion');
  click('file');click('new');choose('#template','novel');await run();
  check(doc.rtl,'右綴じ');
  click('flow');let story='午後の岬はよく晴れていた。「明日もきっと、いい天気だよ」\n'.repeat(180);
  $('#story').value=story;$('#columns').value=2;await run();
  ok(doc.pages.slice(1).map(p=>p.items[0].text).join('')===story&&doc.pages.slice(1).every(p=>!typeset(p.items[0]).overflow),'Vertical manuscript pagination');
  click('save');ok(validate(JSON.parse(output.data)).pages.length>4,'Project round trip');
  replaceDoc(JSON.parse(original),1);
  click('preview');click('next');click('preview');ok(at===3&&!preview,'Preview navigation');
  click('page:2');click('order');let before=reading(pageOf());click('rank:0:1');await run();ok(reading(pageOf())[0]===before[1],'Reflow order');
  click('export');choose('#trim','kdp');check($('#exclude').checked,'KDP cover exclusion');await run();
  ok((await output.data.slice(0,8).text())==='%PDF-1.4','KDP PDF '+output.data.size+' bytes');
  click('export');click('out:cover');choose('#stock','manual');$('#spine').value=8.4;await run();
  ok((await output.data.slice(0,8).text())==='%PDF-1.4','Full paperback cover PDF');
  for(let kind of ['flow','vertical','fixed']){
   click('export');click('out:epub');choose('#epubType',kind);await run();
   ok((await output.data.slice(0,2).text())==='PK'&&output.data.size>100000,'EPUB '+kind+' '+output.data.size+' bytes')
  }
  click('export');click('out:web');await run();
  const iframe=document.createElement('iframe');iframe.srcdoc=output.data;iframe.style='position:fixed;left:-2000px';
  document.body.append(iframe);await wait(()=>iframe.contentDocument.querySelector('output')?.textContent);
  let frameDoc=iframe.contentDocument;frameDoc.getElementById('next').click();
  ok(frameDoc.querySelector('output').textContent==='2 / 8','Web page navigation');
  iframe.remove();
  let request;window.fetch=async(url,options)=>{request={url,...options};return {status:201}};
  click('export');click('out:web');choose('#webType','publish');$('#repo').value='demo/test';$('#slug').value='seaside';await run();
  $('#access').value='only-for-local-testing';await run();
  ok(request.url.endsWith('/demo/test/contents/seaside/index.html')&&request.method==='PUT'&&!('sha' in JSON.parse(request.body))&&!JSON.stringify(doc).includes('only-for-local-testing'),'GitHub API (mock only)');
  dialog.close();
  let data=bytes(jpeg(raster(doc,0,400)));
  await importPictures([new File([data],'p.jpg',{type:'image/jpeg'})]);
  ok(itemOf()?.type==='image'&&Object.keys(validate(doc).assets).length===1,'Image placement');
  log('ALL PASS')
 }catch(e){dialog.close();log('FAILED '+e.message+' '+e.stack)}
}
testUI();
