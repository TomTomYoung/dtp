import {readFileSync, writeFileSync} from 'node:fs';
import {mkdirSync} from "node:fs";mkdirSync("reports",{recursive:true});
const original=readFileSync('index.html','utf8');
const test=original.replace("indexedDB.open('Folio:DTP'","indexedDB.open('Folio:DTP-test'")
 .replace('cached=await draftRead()','cached=null')
 .replace('function storeDraft(){','function storeDraft(){savedRev=revision;return;')
 .replace('</script>',()=>'\n'+readFileSync('tests/browser.js','utf8')+'\n</script>');
writeFileSync('reports/verify.html',test);
