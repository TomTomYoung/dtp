// Original procedural illustrations for the travel magazine. All coordinates are in poster space.
const scenes = new Map();
function coast(kind){
 if(scenes.has(kind))return scenes.get(kind);
 const canvas=document.createElement('canvas'), harbor=kind==='bay', evening=kind==='dusk',island=kind==='isle';
 const W=1200,H=harbor?710:1700, y0=harbor?320:evening?870:950;
 canvas.width=W*1.6;canvas.height=H*1.6;
 const c=canvas.getContext('2d'); c.scale(1.6,1.6);
 let seed=724;
 function rnd(n=1){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return n*seed/4294967296}
 const paint=(d,col)=>{c.fillStyle=col;c.fill(new Path2D(d))};
 function rect(x,y,w,h,f){c.fillStyle=f;c.fillRect(x,y,w,h)}
 function dot(x,y,r,f,sy=1){c.beginPath();c.ellipse(x,y,r,r*sy,0,0,Math.PI*2);c.fillStyle=f;c.fill()}
 function pen(d,f,w){c.lineWidth=w;c.strokeStyle=f;c.stroke(new Path2D(d))}
 function grad(a,b,colors){let g=c.createLinearGradient(0,a,0,b);colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g}
 const ink='#112f40',deep='#123e51',pine='#145052',spray='#fff5d9';
 const sky=evening?['#374e71','#ca7975','#ffc67e']:harbor?['#6bb7c7','#ffedc3']:['#70bed1','#a0d7d7','#ffe5b1'];
 rect(0,0,W,H,grad(0,y0,sky));
 const sx=harbor?836:island?340:evening?421:880,sy=harbor?166:evening?707:island?748:641;
 dot(sx,sy,harbor?85:128,evening?'#ffda88':'#ff7146');
 function cloud(x,y,w,h){
  c.save();c.translate(x,y);c.scale(w/650,h/90);
  paint('M0 77L80 58L132 59Q145 39 210 49Q264 5 338 30Q421 -6 475 41Q507 42 539 63L650 79L448 76L308 83L125 76Z','#fff4d5bb');rect(220,94,314,3,'#fff4d5aa');c.restore()
 }
 if(harbor){cloud(-150,58,577,56);cloud(900,120,511,44)}
 else{cloud(-190,627,630,85);cloud(825,666,610,52);cloud(331,767,375,28);cloud(-44,830,300,26)}
 function ridge(x,y,len,h,f){
  let levels=[0,.24,.31,.64,.48,.71,1,.89,.52,.48,.21,0],d='M'+x+' '+y;
  for(let i=0;i<=132;i++){
   let p=i/12,j=i%12/12;
   d+='L'+(x+i*len/132)+' '+(y-h*(levels[Math.floor(p)]*(1-j)+(levels[Math.ceil(p)]||0)*j)-rnd(6))
  }
  paint(d+'Z',f)
 }
 ridge(-192,y0,861,H*.086,evening?'#967180':'#80aeb1');ridge(520,y0,918,H*.063,evening?'#8b6271':'#71a3aa');
 ridge(-80,y0+2,641,H*.043,evening?'#684e68':'#458596');ridge(816,y0+1,620,H*.053,evening?'#513f5d':'#548a9a');
 rect(0,y0,1200,H-y0,grad(y0,H,evening?['#b36457','#544a67',ink]:['#3caeb4','#087e94','#075476',deep]));
 for(let i=0;i<1150;i++){
  let x=rnd(1200),y=y0+rnd(H-y0),t=(y-y0)/(H-y0),l=(rnd(86)+2)*(1+t);
  let light=Math.abs(x-sx)<rnd(150+t*220);
  rect(x,y,l,1+t*rnd(4),light?'#ffdf9b88':rnd()<.5?'#f4f1d534':'#0b425f33')
 }
 for(let i=0;i<120;i++){let t=rnd(1);rect(sx+(rnd(2)-1)*(44+t*130),y0+t*t*(H-y0)*.7,rnd(82),1+rnd(4), '#ffe5abcc')}
 function boat(x,y,s){
  c.save();c.translate(x,y);c.scale(s,s);
  paint('M-44 0L60 0L39 14L-29 14Z',ink);
  paint('M1 -8L1 -140L-51 -8Z',spray);paint('M6 -9L11 -112L54 -9Z','#ffdfab');
  rect(-19,14,75,3,spray);rect(-55,23,74,2,'#ffffff7a');
  c.restore()
 }
 function gull(x,y,w,r){
  c.save();c.translate(x,y);c.rotate(r);c.scale(w/100,w/100);
  paint('M0 0 Q30 -3 50 15 Q74 -8 100 -2 Q67 5 51 25 Q28 5 0 0Z',ink);c.restore()
 }
 function bush(x,y,r,col){
  for(let j=0;j<7;j++)dot(x+rnd(r*1.2)-.6*r,y+rnd(r)-.5*r,r*(.3+rnd(.45)),col)
 }
 function village(x,y,s){
  for(let i=0;i<12;i++){
   const w=s*(46+rnd(33)),h=s*(38+rnd(68)),xx=x+i*66*s,yy=y-h;
   rect(xx,yy,w,h,spray);rect(xx+w*.6,yy,w*.4,h,'#d3b886');
   paint('M'+(xx-4)+' '+yy+'l'+w*.34+' '+(-w*.33)+'h'+w*.44+'l'+w*.36+' '+w*.33+'Z',i%3?'#c35031':deep);
   for(let j=0;j<2;j++)rect(xx+7*s+j*23*s,yy+7*s,9*s,14*s,ink)
  }
 }
 if(harbor){
  ridge(-292,380,940,173,pine);ridge(634,367,837,120,deep);
  village(-34,404,.72);village(855,388,.55);
  paint('M0 392L330 402L623 394L627 413L0 443Z',ink);rect(821,383,500,14,ink);
  boat(722,542,1.28);boat(924,458,.71);boat(446,513,.42);
  gull(533,107,49,-.16);gull(610,76,36,.17);gull(495,161,22,-.15);
  paint('M0 454L349 540L308 571L0 542Z',ink);
  for(let j=0;j<5;j++)rect(15+j*78,419+j*21,18,171-j*15,ink)
 }else if(island||evening){
  ridge(464,y0+124,1080,339,deep);ridge(753,y0+160,695,390,ink);
  village(801,y0+172,.76);rect(748,y0+160,500,30,pine);
  boat(470,1178,1.28);boat(708,1167,.6);boat(282,1300,.67);
  gull(230,590,78,.21);gull(346,547,60,-.3);gull(286,674,41,-.1);
  paint('M0 1113L98 1171L155 1350L311 1373L476 1680L850 1700H0Z',ink)
 }else{
  boat(200,1101,.7);boat(404,1019,.34);
  gull(542,611,70,-.21);gull(603,558,46,.26);gull(657,631,36,-.33);
  // Layered outcrop and foam.
  paint('M1200 919Q814 998 620 1093L572 1156L416 1205L556 1221L812 1260L602 1306L423 1318L182 1473L0 1480V1700H1200Z','#f5f0c9');
  paint('M1200 928L811 990L660 1060L572 1163L459 1198L623 1210L712 1194L909 1246L1200 1251Z',ink);
  paint('M1200 782L1004 817L920 880L762 885L668 945L595 980L577 1067L541 1091L540 1144L482 1187L614 1187L803 1143L1200 1225Z',deep);
  paint('M730 921L667 963L638 1010L603 1137L687 1076L728 1071L845 906Z','#b55b39');
  paint('M567 1136L602 1037L608 990L644 966L626 1028Z','#eb9a53');
  paint('M1200 734Q957 885 732 870L575 989L777 939L916 952L1200 858Z','#d89f48');
  for(let i=0;i<78;i++){let x=682+rnd(549);bush(x,901-(x-691)*.20+rnd(43),14+rnd(31),[pine,'#226363','#8e963e',deep][i%4])}
  // Painted lighthouse and keeper's cabin.
  rect(764,792,150,88,spray);rect(852,792,70,86,'#e9ae71');
  paint('M744 800L794 759H891L940 800Z','#bf3f24');
  rect(794,820,23,55,ink);rect(874,822,20,21,ink);
  paint('M670 893L699 627H760L788 893Z',spray);paint('M737 630L760 630L788 893L744 893Z','#d6ae80');
  paint('M687 735L693 684L766 684L772 735Z','#e15431');
  rect(682,611,96,21,ink);rect(699,551,61,63,spray);
  rect(716,560,39,44,'#ef782d');rect(733,555,6,54,deep);
  paint('M687 553L728 510L772 553Z','#ce452b');rect(727,489,4,38,ink);
  for(let i=0;i<5;i++)rect(682+i*23,585,4,29,ink);rect(682,585,96,4,ink);
  rect(706,783,14,33,ink);rect(713,647,11,21,ink);rect(706,853,25,41,ink);
  paint('M1200 855L1080 915L1000 929L875 1051L868 1136L784 1168L716 1299L529 1317L406 1351L282 1426L0 1522V1700H1200Z',ink);
  paint('M1200 906L951 1030L927 1128L829 1213L767 1298L626 1358L354 1421L286 1532L1200 1502Z','#266762');
  paint('M1180 1012L881 1257L851 1337L650 1449L805 1431L1148 1199Z','#c17742');
  for(let i=0;i<115;i++){let x=rnd(1200);bush(x,1553-x*.43+rnd(194),23+rnd(66),[deep,pine,'#1a5951','#2a7362',ink][i%5])}
  paint('M0 1700L0 1551Q312 1374 552 1448T1200 1216V1700Z','#cd973f');
  paint('M996 1354C860 1483 384 1398 568 1550Q686 1620 458 1700H770C911 1533 469 1503 766 1452Q973 1419 996 1354Z','#ffdf99')
 }
 // Foreground stems and pale flower heads.
 for(let i=0;i<176;i++){
  let x=rnd(W),y=H-rnd(1)*(harbor?88:285)*(Math.abs(x-590)/610+.12),dx=rnd(146)-73;
  pen('M'+x+' '+(H+10)+'Q'+x+' '+y+' '+(x+dx)+' '+(y-18),i%3?ink:pine,3+rnd(7));
  dot(x+dx,y-18,rnd(10)+3,[ink,deep,'#fecc47',spray,'#fa6332'][i%5],1.2)
 }
 // Fine ink grain generated locally.
 c.resetTransform();
 let data=c.getImageData(0,0,canvas.width,canvas.height);
 for(let k=0;k<data.data.length;k+=4){const g=(rnd()+rnd()-1)*30;data.data[k]+=g;data.data[k+1]+=g;data.data[k+2]+=g}
 c.putImageData(data,0,0);
 scenes.set(kind,canvas);
 return canvas
}
