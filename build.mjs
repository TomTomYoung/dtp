import {readFileSync, writeFileSync} from 'node:fs';
const read=name=>readFileSync('src/'+name,'utf8');
const code=['art','model','layout','articles','feature','export','ui','editor','article-ui','actions'].map(name=>read(name+'.js')).join('\n');
const html=read('shell.html').replace('/*STYLE*/',()=>read('folio.css')).replace('/*CODE*/',()=>"'use strict';\n"+code);
writeFileSync('index.html',html);
