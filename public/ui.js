'use strict';
const $ = id=>document.getElementById(id);
const periods = {6:'6月',12:'1年',36:'3年',60:'5年',120:'10年'};
const keys=['fg','price','vol'];
const colors={fg:'var(--ink)',price:'var(--ink)',vol:'var(--ink)',daily:'var(--gold)',weekly:'var(--violet)',pe:'var(--ink)'};
const fmt=(v,n=2)=>v==null?'—':v.toFixed(n);
const sign=v=>(v>0?'+':'')+fmt(v);
const tone=v=>v<0?'down':'up';
const line=(name,content)=>'<span class="dim"><i class="key" style="color:'+colors[name]+'"></i>'+content+'</span>';
const defaults=()=>({symbol:'SPY',months:6,dark:false,SPY:{threshold:30,daily:true,week:false},QQQ:{threshold:35,daily:true,week:false}});
let prefs=defaults(), data, timer, pinned=false, pointer=0, cursorID=0, pointerReq, lastKey;
try {const obj=JSON.parse(localStorage.getItem('sentiment-local-1'));if(obj?.[obj.symbol] && obj.months in periods)prefs=obj;} catch{}
const setting=()=>prefs[prefs.symbol];
function save(){try{localStorage.setItem('sentiment-local-1',JSON.stringify(prefs))}catch{notify('偏好仅在本次浏览中保留')}}
function notify(msg){
 clearTimeout(timer);$('toast').hidden=false;$('toast').textContent=msg;
 timer=setTimeout(()=>$('toast').hidden=true,2600);
}
function appearance(){
 document.documentElement.classList.toggle('dark',prefs.dark);
 $('theme').innerHTML=prefs.dark?'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/></svg>':'<svg viewBox="0 0 24 24"><path d="M20.5 14A9 9 0 0 1 10 3.5 9 9 0 1 0 20.5 14Z"/></svg>';
}
const stops=[0,25,45,55,75,100],palette=['#f27473','#ffb074','#ffdc00','#a1d99c','#55c78c'];
const moods=['极度恐惧','恐惧','中性','贪婪','极度贪婪'];
function gauge(f){
 const words=[['EXTREME','FEAR'],['FEAR'],['NEUTRAL'],['GREED'],['EXTREME','GREED']];
 const xy=(val,r)=>[160-r*Math.cos(Math.PI*val/100),156-r*Math.sin(Math.PI*val/100)];
 let arc='';
 const zone=f.value==null?-1:stops.slice(1).findIndex((t,i)=>f.value<t||i===4);
 palette.forEach((color,i)=>{
   const a=stops[i]+(i ? .24 : 0),b=stops[i+1]-(i===4?0:.24);
   const active=i===zone;
   const edge=active?'color-mix(in srgb,'+color+' 76%,black)':'var(--dial-line)';
   arc+='<path fill="'+(active?color:'var(--paper)')+'" stroke="'+edge+'" stroke-width=".9" d="M'+xy(a,150)+'A150 150 0 0 1 '+xy(b,150)+'L'+xy(b,93)+'A93 93 0 0 0 '+xy(a,93)+'Z"/>';
   const [x,y]=xy((a+b)/2,words[i].length===1?135:125);
   words[i].forEach((word,j)=>{
     const fit=i===2?' textLength="35" lengthAdjust="spacingAndGlyphs"':'';
     arc+='<text class="dial-label" transform="translate('+x+' '+y+') rotate('+((a+b)*.9-90)+')" y="'+(words[i].length===1?4:j*12-2)+'"'+fit+' style="fill:'+(active?'#121212':'var(--muted)')+'">'+word+'</text>';
   });
 });
 for(let j=0;j<=100;j+=5){
   const [x,y]=xy(j,84);
   if(j%25===0)arc+='<text class="dial-number" x="'+x+'" y="'+(y+(j===0||j===100?-2:4))+'">'+j+'</text>';
   else arc+='<circle cx="'+x+'" cy="'+y+'" r="1.05" fill="var(--muted)"/>';
 }
 $('gauge').innerHTML='<svg viewBox="0 0 320 157" aria-hidden="true">'+arc+
   '<path transform="rotate('+f.angle+' 160 156)" fill="var(--dial-ink)" stroke="var(--paper)" stroke-width=".7" d="M155 156L158.5 49Q160 46 161.5 49L165 156Z"/>'+
   '<circle cx="160" cy="156" r="32.5" fill="var(--paper)" class="dial-hub"/>'+
   '<text id="score" x="160" y="153">'+fmt(f.value,1)+'</text></svg>';
 $('asof').textContent=f.day;
 $('rating').textContent=fmt(f.value,1)+' · '+f.label;
 $('zone').textContent=f.label;

 $('compare').textContent='上次收盘 '+fmt(f.compare[0]?.value,1)+'　·　变化 '+(f.change>0?'+':'')+fmt(f.change,1);
 document.documentElement.style.setProperty('--mood',zone<0?'var(--muted)':zone===2?'var(--gold)':zone<2?'var(--neg)':'var(--pos)');
}
function plotComparison(){
 const el=$('fg'),rows=data.rows,n=rows.length-1;
 const spy=new Map(SNAPSHOT.rows.SPY.map(r=>[r.date,r.price]));
 const prices=rows.map(r=>spy.get(r.date)).filter(Number.isFinite);
 const min=Math.min(...prices),max=Math.max(...prices);
 const rough=(max-min)/4,unit=10**Math.floor(Math.log10(rough||1));
 const step=unit*[1,1.5,2,2.5,3,4,5,6,8,10].find(v=>v*unit>=rough);
 const floor=Math.floor((min-.05*rough)/step)*step;
 const ceil=Math.ceil((max+.05*rough)/step)*step;
 const priceY=v=>100*(ceil-v)/(ceil-floor);
 const x=i=>100*i/Math.max(1,n);
 let svg='',labels='';
 for(let j=0;j<=5;j++){
   svg+='<path d="M0 '+j*20+'H100" stroke="var(--line)" vector-effect="non-scaling-stroke"/>';
   labels+='<span class="axis y moodAxis" style="top:'+j*20+'%">'+(100-j*20)+'</span>';
 }
 for(let v=floor;v<=ceil+.001;v+=step)labels+='<span class="axis y spyAxis" style="top:'+priceY(v)+'%">$'+Number(v.toFixed(2))+'</span>';
 const count=el.clientWidth<450?2:el.clientWidth<750?4:6;
 for(let j=0;j<=count;j++){
   const i=Math.round(j*n/count);
   labels+='<span class="axis x '+(j===0?'first':j===count?'last':'')+'" style="left:'+x(i)+'%">'+rows[i].date.slice(0,7)+'</span>';
 }
 for(const key of ['fg','spy']){
   let pen='M',path='';
   rows.forEach((r,i)=>{
     const value=key==='fg'?r.fg:spy.get(r.date);
     if(value==null){pen='M';return}
     path+=pen+x(i).toFixed(4)+','+(key==='fg'?100-value:priceY(value)).toFixed(3);
     pen='L';
   });
   svg+='<path data-series="'+key+'" d="'+path+'" stroke="var(--'+key+'Line)" stroke-width="'+(key==='fg'?1.25:2.1)+'" fill="none" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>';
 }
 el.innerHTML='<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">'+svg+'</svg>'+labels+'<div class="cursor" hidden></div><div class="tip" hidden></div>';
 el.tabIndex=0;
 el.setAttribute('role','slider');
 el.setAttribute('aria-label','CNN / SPY');
 el.setAttribute('aria-valuemin',0);el.setAttribute('aria-valuemax',n);el.setAttribute('aria-valuenow',n);
 el.compare=(i,show)=>{
   const r=rows[i],price=spy.get(r.date),left=x(i);
   const tip=el.querySelector('.tip'),rule=el.querySelector('.cursor');
   rule.hidden=false;rule.style.left=left+'%';tip.hidden=!show;
   let html='<b>'+r.date+'</b>';
   for(const [key,label,value,y] of [['fg','CNN',r.fg,100-r.fg],['spy','SPY',price,priceY(price)]]){
     html+='<div><span style="color:var(--'+key+'Line)">'+label+'</span><b>'+(key==='spy'&&value!=null?'$':'')+fmt(value,key==='spy'?2:1)+'</b></div>';
     if(value!=null)el.insertAdjacentHTML('beforeend','<i class="point marker" style="left:'+left+'%;top:'+y+'%;background:var(--'+key+'Line)"></i>');
   }
   tip.innerHTML=html;
   tip.style.left=Math.max(0,el.clientWidth*left/100+(left>50?-tip.offsetWidth-9:9))+'px';
   el.setAttribute('aria-valuenow',i);el.setAttribute('aria-valuetext',tip.textContent);
 };
}
function plot(id,c){
 if(id==='fg')return plotComparison();
 const el=$(id);
 if(!c.count || !c.paths[id]){el.textContent='该区间暂无数据';el.removeAttribute('tabindex');return}
 const scale=c.ticks;
 const main=colors[id];
 const path=c.paths[id];
 const end=path.match(/([\d.]+),([\d.]+)$/);
 const base=path.match(/^M([\d.]+)/);
 let svg='<defs><linearGradient id="shade-'+id+'" x2="0" y2="1"><stop stop-color="'+main+'" stop-opacity=".15"/><stop offset="1" stop-color="'+main+'" stop-opacity="0"/></linearGradient>';
 if(id==='fg'){
   svg+='<linearGradient id="sentiment" gradientUnits="userSpaceOnUse" x2="0" y2="100"><stop offset="25%" stop-color="var(--pos)"/><stop offset="25%" stop-color="var(--ink)"/><stop offset="75%" stop-color="var(--ink)"/><stop offset="75%" stop-color="var(--neg)"/></linearGradient>';
 }
 svg+='</defs>';
 const stroke=(d,color,w=1,att='')=>'<path vector-effect="non-scaling-stroke" stroke="'+color+'" fill="none" stroke-linejoin="round" stroke-linecap="round" stroke-width="'+w+'" d="'+d+'" '+att+'/>';
 for(const [,y] of scale)svg+=stroke('M0 '+y+(id==='pe'?'h1000':'h1080'),'var(--line)',1,'class="grid"');
 const shades=['var(--warm)','var(--neg)'];
 if(id==='vol'||id==='price')data.bands.forEach((d,i)=>{
   if(d)svg+='<path stroke="'+shades[i]+'" opacity=".2" stroke-width="'+Math.max(2,c.width)+'" d="'+d+'"/>';
 });
 if(id==='vol'){
   const [warm,hot]=c.guides.map(g=>g[1]);
   svg+='<defs><linearGradient id="volTint" gradientUnits="userSpaceOnUse" x2="0" y2="100">'+
    [[hot,shades[1]],[hot,shades[0]],[warm,shades[0]],[warm,'var(--muted)']].map(([at,color])=>'<stop offset="'+at+'%" stop-color="'+color+'"/>').join('')+'</linearGradient></defs>';
 }
 if(id==='price'||id==='pe'){
   svg+='<path d="'+path+'L'+end[1]+',100H'+base[1]+'Z" fill="url(#shade-'+id+')"/>';
 }
 for(const [i,[,y]] of c.guides.entries())svg+=stroke('M0 '+y+'h1080',id==='vol'?shades[i]:'var(--muted)',1,'stroke-dasharray="5 5" opacity=".8"');
 for(const [name,d] of Object.entries(c.paths)){
   svg+=stroke(d,id==='fg'?'url(#sentiment)':id==='vol'?'url(#volTint)':colors[name],name===id?(c.count>800?1.3:1.9):1.65);
 }
 const vertical=scale.map(([v,y])=>'<span class="axis y" style="top:'+y+'%">'+v+'</span>').join('');
 const horizontal=id==='price'?'':c.dates.map((d,i)=>(i%2===1||c.count<5&&i!==0&&i!==4)?'':'<span class="axis x '+(i===0?'first':i===4?'last':i%2?'odd':'')+'" style="left:'+25*i+'%">'+(id==='pe'||data.months>=36?d.slice(0,7):d)+'</span>').join('');
 el.innerHTML='<svg viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true">'+svg+'</svg>'+vertical+horizontal+
  '<i class="point latest" style="background:'+main+';left:'+Number(end[1])/10+'%;top:'+end[2]+'%"></i><div class="cursor" hidden></div><div class="tip" hidden></div>';
 if(id!=='pe'){
   el.querySelector('svg').setAttribute('viewBox','0 0 1080 100');
   for(const x of el.querySelectorAll('.axis.x,.latest'))x.style.left=parseFloat(x.style.left)/1.08+'%';
   el.insertAdjacentHTML('beforeend','<i class="lastline" style="left:'+Number(end[1])/10.8+'%"></i>');
 }
 if(id==='fg'){
   const bands=palette.map((color,i)=>color+' '+stops[i]+'% '+stops[i+1]+'%');
   el.insertAdjacentHTML('beforeend','<i class="moodScale" aria-hidden="true" style="background:linear-gradient(to top,'+bands.join(',')+')"></i>');
 }
 if(id==='vol'){
   const [,low,warm,hot]=scale.map(t=>t[1]);
   el.style.minHeight=Math.max(129,Math.ceil(15/(warm-hot)*100))+'px';
   el.insertAdjacentHTML('beforeend','<i class="volScale" style="background:linear-gradient(var(--neg) '+hot+'%,var(--warm) '+hot+'% '+warm+'%,var(--gold) '+warm+'% '+low+'%,var(--pos) '+low+'%)"></i>');
 }
 if(id==='price'||id==='vol')el.insertAdjacentHTML('beforeend',data.events.map(e=>e[id]==null?'':'<i class="eventDot" style="left:'+e.x+'%;top:'+e[id]+'%"></i>').join(''));
 el.tabIndex=0;
 el.setAttribute('role','slider');
 el.setAttribute('aria-label',({fg:'情绪指数',price:'价格',vol:'波动率',pe:'市盈率'})[id]+'，左右方向键查看，点击锁定');
 el.setAttribute('aria-valuemin',0);el.setAttribute('aria-valuemax',c.count-1);el.setAttribute('aria-valuenow',c.count-1);
}
let inspectingMood=false;
function showMood(row,at){
 inspectingMood=true;
 const value=row.fg;
 const previous=SNAPSHOT.rows[data.symbol].at(at-data.rows.length-1)?.fg;
 const label=value==null?'暂无数据':moods[stops.slice(1).findIndex((v,i)=>value<v||i===4)];
 gauge({...data.fg,day:row.date,value,label,angle:value*1.8-90,compare:[{value:previous}],
   change:value==null||previous==null?null:value-previous});
 if(value==null){
   $('gauge').querySelector('path[transform]').style.display='none';

 }
}
let syncSurveys=()=>{};
function hideCursor(){
 syncSurveys();
 if(inspectingMood&&data){inspectingMood=false;gauge(data.fg)}
 cursorID++;lastKey=null;
 document.querySelectorAll('.plot:not(#surveyBox .plot) .cursor,.plot .tip').forEach(e=>e.hidden=true);
 document.querySelectorAll('.marker').forEach(e=>e.remove());
 document.querySelectorAll('.latest').forEach(e=>e.hidden=false);
}
function lookup(id,index,surveyDay=null){
 const monthly=id==='pe',c=data.charts[id];
 if(!c.count||!c.paths[id])return;
 pointer=Math.max(0,Math.min(c.count-1,index));
 const key=id+pointer+String(pinned)+surveyDay;
 if(key===lastKey)return;
 lastKey=key;const turn=++cursorID;
 cancelAnimationFrame(pointerReq);
 pointerReq=requestAnimationFrame(async()=>{
   const at=pointer;
   const read=data.rows[at];
   if(turn!==cursorID)return;
   if(id==='fg'){showMood(read,at);syncSurveys(surveyDay||read.date)}
   else if(inspectingMood){inspectingMood=false;gauge(data.fg)}
   const x=at/Math.max(c.count-1,1)*100/(monthly?1:1.08);
   const names={fg:'情绪指数',price:data.symbol,vol:data.index,daily:'200 日 EMA',weekly:'200 周 EMA',pe:'市盈率'};
   for(const k of keys){
     const area=$(k),chart=data.charts[k];
     const rule=area.querySelector('.cursor'),tip=area.querySelector('.tip');
     if(!rule)continue;
     area.querySelectorAll('.marker').forEach(e=>e.remove());
     if(k==='fg'){area.compare(at,k===id&&!surveyDay);continue}
     rule.hidden=(k==='pe')!==monthly;
     tip.hidden=k!==id||!!surveyDay;area.querySelector('.latest').hidden=!rule.hidden;
     if(rule.hidden)continue;
     area.setAttribute('aria-valuenow',at);area.setAttribute('aria-valuetext',read.date+' '+fmt(read[k]));
     rule.style.left=x+'%';
     let html='<b>'+read.date+(pinned?' · 已固定':'')+'</b>';
     for(const name of Object.keys(chart.paths)){
       const v=read[name];
       html+='<div><span>'+names[name]+'</span><b>'+fmt(v,name==='fg'?1:2)+'</b></div>';
       if(v==null)continue;
       const y=(chart.ticks.at(-1)[0]-v)/(chart.ticks.at(-1)[0]-chart.ticks[0][0])*100;
       area.insertAdjacentHTML('beforeend','<i class="point marker" style="left:'+x+'%;top:'+y+'%;background:'+colors[name]+'"></i>');
     }
     if(k===id){
       tip.innerHTML=html;
       tip.style.left=Math.min(Math.max(0,area.clientWidth*x/100+(x>50?-tip.offsetWidth-11:11)),Math.max(0,area.clientWidth-tip.offsetWidth))+'px';
     }
   }
 });
}
for(const id of keys){
 const el=$(id);
 const locate=e=>Math.round((e.clientX-el.getBoundingClientRect().left)/el.getBoundingClientRect().width*(id==="fg"||id==="pe"?1:1.08)*(data.charts[id].count-1));
 el.onpointermove=e=>{if(!pinned)lookup(id,locate(e))};
 el.onpointerleave=()=>{if(!pinned)hideCursor()};
 el.onclick=e=>{pinned=!pinned;if(pinned)lookup(id,locate(e));else hideCursor()};
 el.onfocus=()=>{if(!pinned)pointer=data.charts[id].count-1};
 el.onkeydown=e=>{
   if(['ArrowLeft','ArrowRight','Home','End','Enter'].includes(e.key)){
     e.preventDefault();pinned=true;
     lookup(id,e.key==='Home'?0:e.key==='End'?data.charts[id].count-1:pointer+(e.key==='ArrowLeft'?-1:e.key==='ArrowRight'?1:0));
   }
 };
}
document.addEventListener('keydown',e=>{if(e.key==='Escape'){pinned=false;hideCursor()}});
document.addEventListener('pointerdown',e=>{if(!e.target.closest('.plot')){pinned=false;hideCursor()}});

function quote(name,subtitle,v,extra){
 if(!v)return '暂时没有数据';
 return '<div class="row"><span class="ticker">'+name+'</span><span class="dim">'+subtitle+'</span><time class="push">'+v.day+'</time></div>'+
 '<div class="row"><span class="big">'+(name===data.symbol?'$':'')+fmt(v.value)+'</span><b class="push '+tone(v.pct)+'">'+sign(v.pct)+'%</b></div>'+extra;
}
function pair(a,b){return '<div class="row"><span class="dim">'+a+'</span><b class="push">'+b+'</b></div>'}
function paint(){
 const {fg,price:p,vol:v,symbol:s,index,pe}=data;
 const o=setting();
 $('loading').hidden=true;$('board').hidden=false;
 gauge(fg);
 $('period').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',Number(b.dataset.m)===data.months));
 $('markets').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.textContent===s));
 $('threshold').value=o.threshold;
 for(const key of ['daily','week'])$(key).checked=o[key];
 $('marketDate').textContent=p.day;
 $('priceQuote').innerHTML=quote(s,'↗',p,pair('252 日回撤',fmt(p.drawdown)+'%'));
 $('volQuote').innerHTML=quote(index,'↗',v,pair('近 5 年分位',fmt(v?.rank,1)+'%'));
 const volDate=$('volQuote').querySelector('time');
 if(volDate)volDate.hidden=v.day===p.day;
 $('hits').textContent='区间内 '+data.hits+' 天';
 $('priceTitle').innerHTML='<h3>━　'+s+' 股价　$'+fmt(p.value)+'</h3><span class="push dim">与 CNN 同期 · '+periods[data.months]+'</span>';
 const [[warn],[high]]=data.charts.vol.guides;
 $('volTitle').innerHTML='<h3><i class="key down"></i> '+index+' 波动率　<span class="dim">'+fmt(v?.value)+'</span></h3><span class="push ranges"><i></i>'+warn+' – '+high+'<i></i>≥ '+high+'</span>';
 $('volStats').innerHTML='<span>'+(prefs.en?'Bands · ':'同色竖带 · ')+data.marked+(prefs.en?' sessions':' 个交易日')+'</span><span class="push">'+(prefs.en?'Change':'区间涨跌')+'　<b class="'+tone(data.change)+'">'+sign(data.change)+'%</b></span>';
 loadValuation();
 pinned=false;hideCursor();
 for(const id of keys)plot(id,data.charts[id]);
}
function status(d){
 const failed=d.feeds.filter(f=>f.old||f.error);
 $('info').classList.toggle('warn',!!failed.length);
 const built=new Date(SNAPSHOT.built);
 $('info').querySelector('span').textContent=(prefs.en?'Snapshot ':'快照 · ')+built.toLocaleDateString('sv-SE');
 $('info').title=built.toLocaleString();
 $('message').textContent='';
 const label={FG:'情绪指数',EARLY:'早期情绪',SPY_PE:'SPY 估值',QQQ_PE:'QQQ 估值'};
 $('feedList').innerHTML='<div class="feed dim"><span>指标与来源</span><span>数据截至</span><span>上次成功检查</span></div>'+d.feeds.map(f=>{
   const t=f.success?new Date(f.success*1000).toLocaleString('sv-SE').slice(5,16):'—';
   return '<div class="feed"><span>'+(label[f.code]||f.code)+'<br><small>'+f.name+'</small></span><span>'+(f.day?.slice(0,f.code.endsWith('_PE')?7:10)||'—')+'</span><span class="'+(f.old||f.error?'down':'')+'">'+t+(f.error?'<br>更新失败':f.old?'<br>待更新':'')+'</span></div>';
 }).join('');
}
function reload(){
 try{
   const s=prefs.symbol,o=setting();
   const v=SNAPSHOT.views[s+'-'+prefs.months];
   const price=v.priceCharts[Number(o.daily)+''+Number(o.week)];
   const rows=SNAPSHOT.rows[s].slice(-price.count);
   const high=o.threshold,step=Math.min(5,Math.floor(high/3)),warn=high-step,lower=warn-step;
   const top=Math.max(50,Math.ceil((Math.max(high,...rows.map(r=>r.vol||0))+3)/10)*10);
   const y=v=>+(100-100*v/top).toFixed(3);
   const vol={...v.charts.vol,ticks:[0,lower,warn,high,top].map(v=>[v,y(v)]),
     guides:[[warn,y(warn)],[high,y(high)]],paths:{vol:''}};
   const bottom=price.ticks[0][0],upper=price.ticks.at(-1)[0];
   const stock={...price,ticks:[[bottom,100],[+(0.5*(bottom+upper)).toFixed(2),50],[upper,0]]};
   const bands=['',''],events=[];
   let hits=0,marked=0,pen='M';
   rows.forEach((r,i)=>{
     if(r.vol==null){pen='M';return}
     const x=+(1000*i/Math.max(rows.length-1,1)).toFixed(2);
     vol.paths.vol+=pen+x+','+y(r.vol);pen='L';
     if(r.vol<warn)return;
     marked++;
     const hot=r.vol>=high;
     bands[Number(hot)]+='M'+x+',0v100';
     if(hot){
       hits++;
       events.push({x:x/10.8,vol:y(r.vol),price:r.price==null?null:100*(upper-r.price)/(upper-bottom)});
     }
   });
   const change=100*(rows.at(-1).price/rows[0].price-1);
   data={...v,rows,hits,marked,change,bands,events,charts:{...v.charts,price:stock,vol}};
   paint();renderMacro();renderSurveys();status(SNAPSHOT);save();
 }catch(e){
   $('loading').hidden=true;
   $('message').textContent='无法加载快照，请确认 index.html、data.js 和 public 文件夹在同一目录。';
   console.error(e);
 }
}
$('period').innerHTML=Object.entries(periods).map(([n,label])=>'<button data-m="'+n+'">'+label+'</button>').join('');
$('period').onclick=e=>{if(e.target.dataset.m){prefs.months=Number(e.target.dataset.m);reload()}};
$('markets').onclick=e=>{if(e.target.tagName==='BUTTON'){prefs.symbol=e.target.textContent;valuationSymbol=prefs.symbol;reload()}};
for(const k of ['daily','week'])$(k).onchange=()=>{setting()[k]=$(k).checked;reload()};
{ const k='threshold';
 const input=$(k);
 input.onkeydown=e=>{if(e.key==='Enter')input.blur()};
 input.onchange=()=>{
   const v=input.valueAsNumber;
   if(!Number.isInteger(v)||!input.checkValidity()){
     input.value=setting()[k];notify('请输入 5 到 100 的整数');return;
   }
   setting()[k]=v;reload();
 };
}
$('theme').onclick=()=>{prefs.dark=!prefs.dark;appearance();save()};
$('info').onclick=$('details').onclick=()=>$('sources').showModal();
$('close').onclick=()=>$('sources').close();
$('refresh').onclick=()=>location.reload();
appearance();


function clock(timeZone){
 return new Date().toLocaleTimeString('en-GB',{timeZone,hour:'2-digit',minute:'2-digit'});
}
function clocks(){
 const en=prefs.en,et=clock('America/New_York'),cn=clock('Asia/Shanghai');
 $('clocks').innerHTML=(en?'ET ':'美东 ')+et+'<br><span>'+(en?'Beijing ':'北京 ')+cn+(cn<et?(en?' · +1':' · 次日'):'')+'</span>';
}
try{
 const n=Number(localStorage.getItem('local-views')||0)+1;
 localStorage.setItem('local-views',n);
 $('count').textContent=n.toLocaleString();
}catch{$('count').textContent='—'}
clocks();setInterval(clocks,30000);
const glossary={'全市场观察':'Market Watch','图表观察':'Charts','油金比（CPI）':'Oil/Gold (CPI)','铜金比（PPI）':'Copper/Gold (PPI)','市场宽度':'Market Breadth','市场观察系统':'Market Monitor','恐惧与贪婪指数':'Fear & Greed Index','恐惧与贪婪':'Fear & Greed','浏览量':'Views','使用说明':'Guide','自动更新':'Auto','更新中':'Syncing','离线模式':'Offline','部分待更新':'Check feeds','极度恐惧':'Extreme fear','极度贪婪':'Extreme greed','中性':'Neutral','恐惧':'Fear','贪婪':'Greed','当前情绪区间':'Current sentiment','CNN + SPY 走势图':'CNN + SPY chart','上次收盘':'Previous close','变化':'Change','点击固定':'Click to pin','区间低 / 高':'Low / High','波动观察':'Volatility','252 日回撤':'252-day drawdown','200 日 EMA':'200D EMA','200 周 EMA':'200W EMA','近 5 年分位':'5Y percentile','近 10 年分位':'10Y percentile','波动率标记':'Highlight','区间内':'In range','天':'days','股价':'price','与 CNN 同期':'CNN range','波动率':'volatility','市盈率':'P/E','月度估值':'monthly estimate','10 年中位数':'10Y median','数据来源与计算说明':'Data & methodology','已固定':'Pinned','情绪指数':'Sentiment','价格':'Price','早期情绪':'Archive','指标与来源':'Source','数据截至':'As of','上次成功检查':'Last check','历史档案':'Archive','估值':'valuation','日线按美股交易日显示，月度市盈率为估算值。行情可能延迟，仅供研究。':'US trading days. Monthly P/E estimates. Data may be delayed. For research only.'};
const paragraphs=['Static snapshot. Reload reads the saved file. Check times use your local clock.','CNN daily readings since February 2021. The latest reading is calculated from seven equally weighted components and checked against CNN. Earlier readings are archived estimates. Bands begin at 25, 45, 55 and 75.','Closing prices exclude dividend reinvestment. Drawdown uses the highest close in 252 sessions. Moving averages use 200 days or weeks.','Volatility uses Cboe closes. Red marks indicate sessions at or above the selected level. Percentiles count observations at or below the latest reading. Monthly ETF valuations can change.'];
document.querySelectorAll('dialog p').forEach((p,i)=>glossary[p.textContent]=paragraphs[i]);
Object.assign(glossary,{'估值（PE）观察':'Valuation (P/E)','指数 · 日频':'Index · Daily','ETF 参考 · 月频':'ETF · Monthly','分位':'Rank'});
Object.assign(glossary,{'宏观观察':'Macro overview','全部':'All','市场情绪':'Market sentiment','利率与信用':'Rates & credit','美元与铜油':'Dollar, oil & copper','走势联动 · 悬停查看，点击固定日期　｜　按各来源的公布频率更新':'Hover to compare, click to pin a date. Updates follow each source.'});
const translateRE=new RegExp(Object.keys(glossary).sort((a,b)=>b.length-a.length).join('|')+'|\\d+[年月]','g');
function translate(){
 const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
 for(let n=walker.nextNode();n;n=walker.nextNode()){
  const next=n.data.replace(translateRE,x=>glossary[x]||x.replace('年','Y').replace('月','M'));
  if(next!==n.data)n.data=next;
 }
}
for(const b of $('lang').children){
 b.setAttribute('aria-pressed',Boolean(prefs.en)===(b.lang==='en'));
 b.onclick=()=>{prefs.en=b.lang==='en';save();location.reload()};
}
if(prefs.en){
 document.documentElement.lang='en';translate();
 new MutationObserver(translate).observe(document.body,{subtree:true,childList:true,characterData:true});
}



let valuationSymbol=prefs.symbol,showRank=false;
const modes=Array.from($('valSwitch').children);
modes.forEach((button,i)=>button.onclick=()=>{showRank=!!i;loadValuation()});
$('valCards').onclick=e=>{
 const button=e.target.closest('button[data-code]');
 if(!button||button.dataset.code===valuationSymbol)return;
 valuationSymbol=button.dataset.code;
 loadValuation();
 $('valCards').querySelector('[aria-pressed="true"]').focus({preventScroll:true});
};
function loadValuation(){

 const symbol=valuationSymbol,monthly=false,percent=showRank;
 const en=prefs.en,word=(cn,english)=>en?english:cn;
 const names={SPY:word('标普 500','S&P 500'),QQQ:word('纳指 100','Nasdaq 100')};
 const grades=en?['Very low','Low','Fair','High','Very high']:['极低','较低','适中','较高','极高'];
 modes.forEach((button,i)=>{
   button.textContent=i?word('百分比','Percentile'):word('市盈率','P/E');
   button.setAttribute('aria-pressed',i===Number(percent));
 });
 const graph=$('valGraph'),legend=$('valLegend');
 $('valTitle').textContent=(monthly?symbol:names[symbol])+word(' · 估值走势',' · Valuation');
 const v=SNAPSHOT.valuations[symbol+'-'+prefs.months+'-'+Number(monthly)+Number(percent)];
 const card=v.cards[symbol];
 const date=d=>monthly?d.slice(0,7):d;
 const delayed=!monthly&&(v.error||!card||card.day<v.end);
 $('valDate').textContent=word('最新交易日 · ','Latest session · ')+v.end+(delayed?word(' · 等待新估值',' · Pending'):'');
 $('valRange').textContent=word('与 CNN 同期 · ','CNN range · ')+periods[prefs.months];
 const histories=Object.fromEntries(Object.keys(names).map(k=>[k,SNAPSHOT.valuations[k+'-'+prefs.months+'-00'].history]));
 let shown;
 function displayCards(day){
   if(shown===day)return;
   shown=day;
   $('valCards').innerHTML=Object.keys(names).map(k=>renderCard(k,day?histories[k][day]:v.cards[k])).join('');
 }
 displayCards(null);
 function renderCard(k,c){
   const title='<div class="row"><strong>'+k+'</strong><small>'+names[k]+'</small>';
   const grade=c?grades[c.grade]:'—';
   c=c||{grade:2};
   return '<button type="button" class="vcard" data-code="'+k+'" aria-pressed="'+(k===symbol)+'" style="--level:var(--c'+c.grade+');--ratio:'+(c.rank??0)+'%">'+title+
    '<span class="push">'+grade+'</span></div><div class="vpair"><div><span>'+(monthly?'ETF P/E':word('指数 PE-TTM','Index PE-TTM'))+'</span><b>'+fmt(c.pe)+'</b></div>'+
    '<div><span>'+word('近 10 年分位','10Y percentile')+'</span><b>'+(c.rank==null?'—':fmt(c.rank,1)+'%')+'</b></div></div>'+
    (monthly?'<div class="vpb"><span>'+date(c.day)+'</span><span>'+word('月度参考','Monthly')+'</span></div>':'<div class="vpb"><span>PB <b>'+fmt(c.pb)+'</b></span><span>PB '+word('分位','percentile')+' <b>'+(c.br==null?'—':fmt(c.br,1)+'%')+'</b></span></div>')+
    '<div class="vtrack"'+(c.rank==null?' hidden':'')+'><i></i></div></button>';
 }
 graph.replaceChildren();legend.replaceChildren();
 graph.onpointermove=graph.onpointerleave=graph.onclick=graph.onkeydown=null;
 const pts=v.points;
 if(!card||!pts.length){graph.textContent=word('所选区间暂无可用估值','No observations');return}
 let svg='',axis='';
 const rule=(y,color)=>'<path d="M0 '+y+'H100" stroke="'+color+'" stroke-dasharray="5 5" vector-effect="non-scaling-stroke" opacity=".7"/>';
 for(const [i,[val,y]] of v.ticks.entries()){
   svg+=rule(y,['var(--line)','var(--c4)','var(--c0)','var(--line)'][i]);
   axis+='<span class="axis y" style="top:'+y+'%">'+(percent?val+'%':fmt(val))+'</span>';
 }
 svg+='<rect width="100" height="'+v.ticks[1][1]+'" fill="var(--c4)" opacity=".085"/><rect width="100" y="'+v.ticks[2][1]+'" height="'+(100-v.ticks[2][1])+'" fill="var(--c0)" opacity=".085"/>'+rule(v.center,'var(--muted)');
 const paths=['','','','',''];
 for(let i=1;i<pts.length;i++){
   const [,x,y,g]=pts[i],p=pts[i-1],mx=(p[1]+x)/2,my=(p[2]+y)/2;
   paths[p[3]]+='M'+p[1]+','+p[2]+'L'+mx+','+my;
   paths[g]+='M'+mx+','+my+'L'+x+','+y;
 }
 paths.forEach((d,i)=>{if(d)svg+='<path d="'+d+'" fill="none" stroke="var(--c'+i+')" stroke-linecap="round" stroke-width="2" vector-effect="non-scaling-stroke"/>'});
 [v.start,v.mid,v.end].forEach((d,i)=>{
   axis+='<span class="axis x '+(i===0?'first':'')+'" style="left:'+([0,43,86][i])+'%">'+(graph.clientWidth<420?d.slice(5):d)+'</span>';
 });
 graph.innerHTML='<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">'+svg+'</svg>'+axis+'<i class="valGuide"></i><i class="cursor"></i><b class="valValue"></b><b class="valDay"></b><i class="point"></i>';
 graph.setAttribute('aria-valuemax',pts.length-1);
 legend.innerHTML=grades.map((g,i)=>'<span style="--level:var(--c'+i+')"><em>'+g+'</em></span>').join('');
 let pinned=false,idx=pts.length-1;
 function select(i,tracking=true){
   idx=Math.max(0,Math.min(i,pts.length-1));
   const [day,x,y,g,value]=pts[idx];
   displayCards(day===v.end?null:day);
   graph.classList.toggle('tracking',tracking);
   graph.style.setProperty('--vy',y+'%');
   graph.style.setProperty('--vx',x+'%');
   graph.querySelector('.valValue').textContent=percent?fmt(value,1)+'%':fmt(value);
   graph.querySelector('.valDay').textContent=day;
   const dateX=Math.max(40,Math.min(graph.clientWidth-40,x*graph.clientWidth/100));
   graph.querySelectorAll('.axis.x').forEach(tick=>{
     const center=parseFloat(tick.style.left)*graph.clientWidth/100+(tick.classList.contains('first')?tick.offsetWidth/2:0);
     tick.style.visibility=tracking&&Math.abs(center-dateX)<44+tick.offsetWidth/2?'hidden':'';
   });
   graph.querySelectorAll('.axis.y').forEach(tick=>{
     tick.hidden=tracking&&Math.abs(parseFloat(tick.style.top)-y)*graph.clientHeight<1600;
   });
   graph.querySelector('.cursor').style.left=x+'%';
   graph.querySelector('.point').style.cssText='left:'+x+'%;top:'+y+'%;background:var(--c'+g+')';
   Array.from(legend.children).forEach((e,j)=>e.classList.toggle('active',j===g));
   graph.setAttribute('aria-valuenow',idx);graph.setAttribute('aria-valuetext',day+' '+graph.querySelector('.valValue').textContent);
 }
 function nearest(e){
   const x=(e.clientX-graph.getBoundingClientRect().left)/graph.clientWidth*100;
   let l=0,r=pts.length-1;
   while(l<r){const m=(l+r)>>1;if(pts[m][1]<x)l=m+1;else r=m}
   return l&&x-pts[l-1][1]<pts[l][1]-x?l-1:l;
 }
 graph.onpointermove=e=>{if(!pinned)select(nearest(e))};
 graph.onpointerleave=()=>{if(!pinned)select(pts.length-1,false)};
 graph.onclick=e=>{pinned=!pinned;select(pinned?nearest(e):pts.length-1,pinned)};
 graph.onkeydown=e=>{
   if(!['Home','End','ArrowLeft','ArrowRight','Escape'].includes(e.key))return;
   e.preventDefault();pinned=e.key!=='Escape';
   select(e.key==='Home'?0:e.key==='ArrowLeft'?idx-1:e.key==='ArrowRight'?idx+1:pts.length-1,pinned);
 };
 select(idx,false);
}

const panels=document.querySelectorAll('[data-group]');
$('categories').onclick=e=>{
 const category=e.target.dataset.cat;
 if(!category)return;
 for(const b of $('categories').children)b.setAttribute('aria-pressed',b.dataset.cat===category);
 for(const panel of panels)panel.hidden=category!=='all'&&panel.dataset.group!==category;
};
let resetMacro=()=>{};
document.addEventListener('keydown',e=>{if(e.key==='Escape')resetMacro()});
function renderMacro(){
 const start=SNAPSHOT.valuations['SPY-'+prefs.months+'-00'].start;
 const charts=[];
 let locked=false;
 function show(day){
   for(const draw of charts)draw(day);
 }
 resetMacro=()=>{locked=false;show()};
 for(const panel of panels){
   const group=panel.dataset.group;
     if(group==="rates"||group==="assets")renderRates(panel,start,charts,day=>{if(!locked)show(day)},day=>{locked=!locked;show(locked?day:null)});
 }
 show();
}
reload();
function renderSurveys(){
 const start=SNAPSHOT.valuations['SPY-'+prefs.months+'-00'].start;
 const en=prefs.en,txt=(a,b)=>en?b:a;
 const green='var(--pos)',red='var(--neg)',ink='var(--ink)';
 const views=[];
 syncSurveys=day=>{for(const show of views)show(day)};
 function move(day){
   const index=data.rows.findLastIndex(r=>r.date<=day);
   if(index<0){hideCursor();syncSurveys(day);showMood({date:day,fg:null},0);return}
   lookup('fg',index,day);
 }
 for(const id of ['aaii','pcr']){
   const aa=id==='aaii',box=$(id),series=SNAPSHOT.survey[id].filter(r=>r[0]>=start&&r[1]!=null);
   const title=aa?txt('AAII 散户情绪调查','AAII Sentiment Survey'):txt('Options Put/Call 比率','Options Put/Call Ratio');
   const url=aa?'https://www.aaii.com/sentimentsurvey':'https://www.cboe.com/markets/us/options/market-statistics/daily';
   box.innerHTML='<div class="row summary"><h2><a href="'+url+'" target="_blank" rel="noopener">'+title+'</a></h2><span class="surveyRating"></span><time class="push"></time></div>'+
     '<div class="left"><div class="row">'+(aa?txt('当前情绪区间','Current sentiment'):txt('10 日均值','10-day mean'))+'<div class="surveyStatus push"></div></div><div class="readout"></div></div>'+
     '<div class="right"><div class="row legend"></div><div class="plot" tabindex="0"></div><div class="surveyStats"></div></div>';
   const read=box.querySelector('.readout'),plot=box.querySelector('.plot'),legend=box.querySelector('.legend');
   const names=aa?[txt('乐观','Bullish'),txt('悲观','Bearish'),txt('中性','Neutral')]:[txt('10 日均值','10-day mean')];
   const colors=aa?[green,red,'var(--muted)']:[ink];
   const badge=box.querySelector('.surveyStatus'),rating=box.querySelector('.surveyRating'),dateLabel=box.querySelector('time'),stats=box.querySelector('.surveyStats');
   function updateSummary(day,value,label,color){
     rating.style.setProperty('--tone',color);
     rating.textContent=value+' · '+label;
     dateLabel.textContent=day;
     badge.style.setProperty('--tone',color);
     badge.innerHTML='<span>'+label+'</span>';
     stats.innerHTML='<span>'+day+'　<b>'+rating.textContent+'</b>　'+(pinned?txt('已固定','Pinned'):txt('点击固定','Click to pin'))+'</span><span>'+txt('区间低 / 高　','Low / high　')+fmt(min,aa?1:3)+' / '+fmt(max,aa?1:3)+(aa?'%':'')+'</span>';
   }
   legend.innerHTML='<h3>'+(aa?txt('AAII走势图','AAII chart'):txt('P/C走势图','P/C chart'))+'</h3>'+names.map((n,i)=>'<span><i style="color:'+colors[i]+'"></i>'+n+'</span>').join('');
   let [lo,hi]=prefs.cutoffs||[.8,.95];
   if(!aa){
     legend.insertAdjacentHTML('beforeend','<button class="push">'+txt('☷ 阈值','Thresholds')+'</button>');
     read.insertAdjacentHTML('beforebegin','<form hidden class="row"><label>≤ <input required type="number" min="0" step=".01" value="'+lo+'"></label><label>≥ <input required type="number" min=".01" step=".01" value="'+hi+'"></label><button>'+txt('应用','Apply')+'</button></form>');
     const form=box.querySelector('form');
     legend.querySelector('button').onclick=()=>form.hidden=!form.hidden;
     form.onsubmit=e=>{e.preventDefault();const pair=Array.from(form.querySelectorAll('input'),x=>x.valueAsNumber);if(pair[0]>=pair[1])return notify(txt('低阈值须小于高阈值','Invalid thresholds'));prefs.cutoffs=pair;save();renderSurveys()};
     legend.insertAdjacentHTML('beforeend','<span style="color:'+green+'">┄ '+txt('极低','Low')+' ≤ '+fmt(lo)+'</span><span style="color:'+red+'">┄ '+txt('极高','High')+' ≥ '+fmt(hi)+'</span>');
   }
   if(!series.length){
     read.textContent=txt('暂无可用数据','No observations');
     plot.textContent=aa?txt('AAII 历史数据尚未获取。点击左侧标题查看官方调查。','AAII history unavailable. Open the survey link for official results.'):txt('暂无完整的 10 日数据','No complete 10-day window');
     continue;
   }
   const values=series.flatMap(r=>r.slice(1,1+names.length)),min=Math.min(...values),max=Math.max(...values);
   const bottom=aa?Math.max(0,Math.floor(min-4)):Math.min(min,lo)-.035,top=aa?Math.ceil(max+4):Math.max(max,hi)+.035;
   const y=v=>100*(top-v)/(top-bottom),x=i=>92*i/Math.max(1,series.length-1);
   let svg='',labels='';
   const ticks=aa?Array.from({length:5},(_,i)=>bottom+i*(top-bottom)/4):[bottom,lo,hi,top];
   if(!aa){
     const u=y(hi),l=y(lo);
     svg='<rect width="100" height="'+u+'" fill="'+red+'" opacity=".09"/><rect y="'+l+'" width="100" height="'+(100-l)+'" fill="'+green+'" opacity=".09"/><linearGradient id="ratioInk" gradientUnits="userSpaceOnUse" x2="0" y2="100">'+[[u,red],[u,ink],[l,ink],[l,green]].map(([v,c])=>'<stop offset="'+v+'%" stop-color="'+c+'"/>').join('')+'</linearGradient>';
     if(Math.min(y(lo)-50,50-y(hi))>13)ticks.push((top+bottom)/2);
   }
   for(const v of ticks){
     const color=aa?null:v===lo?green:v===hi?red:null;
     svg+='<path d="M0 '+y(v)+'H100" stroke="'+(color||'var(--line)')+'" stroke-dasharray="4 4" vector-effect="non-scaling-stroke"/>';
     labels+='<span class="axis y" style="top:'+y(v)+'%;color:'+(color||'var(--muted)')+'">'+(aa?Math.round(v)+'%':fmt(v))+'</span>';
   }
   colors.forEach((c,j)=>{
     const d=series.map((r,i)=>(!i||Date.parse(r[0])-Date.parse(series[i-1][0])>(aa?12:6)*86400000?'M':'L')+x(i).toFixed(3)+' '+y(r[j+1]).toFixed(3)).join('');
     svg+='<path d="'+d+'" stroke="'+(aa?c:'url(#ratioInk)')+'" fill="none" stroke-width="'+(j===2?1.3:2)+'" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>';
   });
   [0,Math.floor(series.length/2),series.length-1].forEach((i,j)=>labels+='<span class="axis x '+['first','','last'][j]+'" style="left:'+x(i)+'%">'+series[i][0].slice(0,7)+'</span>');
   plot.innerHTML='<svg viewBox="0 0 100 100" preserveAspectRatio="none">'+svg+'</svg>'+labels+'<div class="cursor"></div>'+colors.map(c=>'<i class="dot" style="background:'+c+'"></i>').join('');
   let idx=series.length-1;
   views.push(day=>{
     idx=day?series.findLastIndex(r=>r[0]<=day):series.length-1;
     plot.querySelectorAll('.cursor,.dot').forEach(n=>n.hidden=idx<0);
     if(idx<0){if(spyLabel)spyLabel.textContent="—";for(const el of [badge,rating,dateLabel,stats])el.replaceChildren();read.textContent=txt('该日期暂无数据','No observation');return}
     const [d,a,b,c]=series[idx];
     plot.querySelector('.cursor').style.left=x(idx)+'%';
     plot.querySelectorAll('.dot').forEach((n,j)=>{n.style.left=x(idx)+'%';n.style.top=y(series[idx][j+1])+'%'});
     if(aa){
       const votes=[b,c,a],labels=[names[1],names[2],names[0]];
       const win=votes.indexOf(Math.max(...votes));
       const previous=idx>0?series[idx-1]:SNAPSHOT.survey.aaii.findLast(r=>r[0]<d);
       // Compare the same category even when last week's leading category differed.
       const lastShare=previous&&Date.parse(d)-Date.parse(previous[0])===604800000
         ?previous[[2,3,1][win]]:null;
       const delta=lastShare==null?null:Math.round(votes[win]*10)-Math.round(lastShare*10);
       const signed=n=>n==null?'—':(n>0?'+':'')+fmt(n/10,1);
       const tones=['#fa8073','#ffcb65','#35c4aa'],accent=[red,'var(--gold)',green][win];
       const xy=(angle,r)=>[115+r*Math.sin(angle*Math.PI/180),112-r*Math.cos(angle*Math.PI/180)];
       const edges=[-90,-30,30,90];
       const centers=[-60,0,60];
       let dial='';
       for(let j=0;j<3;j++){
         const [x,y]=xy(centers[j],105);
         dial+='<path d="M'+xy(edges[j],85)+'A85 85 0 0 1 '+xy(edges[j+1],85)+'" stroke="'+tones[j]+'" stroke-width="14" fill="none"/><text x="'+Math.max(15,Math.min(215,x))+'" y="'+(y+4)+'">'+labels[j]+'</text>';
       }
       const tick=(angle,major)=>'<path d="M'+xy(angle,75)+'L'+xy(angle,major?65:70)+'" stroke="'+(major?'var(--muted)':'#abb5c2')+'" stroke-width="1.3"/>';
       for(let j=1;j<24;j++){
         const angle=j*7.5-90;
         if(edges.every(edge=>Math.abs(edge-angle)>3))dial+=tick(angle,false);
       }
       for(const edge of edges)dial+=tick(edge,true);
       dial+='<path class="surveyNeedle" transform="rotate('+centers[win]+' 115 112)" d="M110 112L115 25L120 112Z"/><circle cx="115" cy="112" r="7"/><circle cx="115" cy="112" r="2.5" fill="var(--paper)"/>';
       updateSummary(d,fmt(votes[win],1)+'%',labels[win],accent);
       read.innerHTML='<div class="surveyDial"><svg viewBox="0 0 230 145" aria-label="'+labels[win]+'" role="img">'+dial+'<path class="surveyHub" d="M78 144a37 24 0 0 1 74 0Z"/><text class="surveyScore" x="115" y="140">'+fmt(votes[win],1)+'%</text></svg></div><div class="voteSummary">'+[2,1,0].map(i=>'<span>'+labels[i]+' <b style="color:'+[red,'var(--gold)',green][i]+'">'+fmt(votes[i],1)+'%</b></span>').join('')+'</div><div class="voteDiff">'+txt('上周数值 ','Last week ')+(lastShare==null?'—':fmt(lastShare,1)+'%')+txt('　·　变化 ','　·　Change ')+signed(delta)+(delta==null?'':txt(' 个百分点',' pp'))+'</div>';
       return;
     }
     const tone=a<=lo?green:a>=hi?red:'var(--gold)';
     const label=a<=lo?txt('极低','Low'):a>=hi?txt('极高','High'):txt('常规区间','Normal');
     const span=hi-lo;
     const angle=Math.max(-90,Math.min(90,-30+60*(a-lo)/span));
     const xy=(deg,r)=>[115+r*Math.sin(deg*Math.PI/180),112-r*Math.cos(deg*Math.PI/180)];
     let face='';
     ['#35c4aa','#ffcb65','#fa8073'].forEach((color,i)=>{
       face+='<path d="M'+xy(-90+i*60,85)+'A85 85 0 0 1 '+xy(-30+i*60,85)+'" stroke="'+color+'" fill="none" stroke-width="14"/>';
     });
     for(let j=0;j<=24;j++){
       const t=j*7.5-90;
       face+='<path d="M'+xy(t,75)+'L'+xy(t,j%8?70:64)+'" stroke="'+(j%8?'#abb5c2':'var(--muted)')+'" stroke-width="1.3"/>';
     }
     [lo,hi].forEach((v,i)=>{
       const [x,y]=xy(i?30:-30,105);
       face+='<text x="'+x+'" y="'+(y+4)+'">'+fmt(v)+'</text>';
     });
     updateSummary(d,fmt(a,3),label,tone);
     read.innerHTML='<div class="surveyDial"><svg viewBox="0 0 230 145" role="img" aria-label="'+label+' '+fmt(a,3)+'">'+face+
       '<path class="ratioNeedle" transform="rotate('+angle+' 115 112)" d="M110 112L115 25L120 112Z"/><circle cx="115" cy="112" r="7"/><circle cx="115" cy="112" r="2.5" fill="var(--paper)"/><path class="surveyHub" d="M78 144a37 24 0 0 1 74 0Z"/><text class="surveyScore" x="115" y="140">'+fmt(a,3)+'</text></svg></div>'+
       '<div class="voteDiff">'+txt('当日比率 ','Daily ratio ')+fmt(b)+'</div>';
   });
   const at=e=>series[Math.max(0,Math.min(series.length-1,Math.round((e.clientX-plot.getBoundingClientRect().left)/plot.clientWidth*(series.length-1)/.92)))][0];
   plot.onpointermove=e=>{if(!pinned)move(at(e))};
   plot.onpointerleave=()=>{if(!pinned)hideCursor()};
   plot.onclick=e=>{pinned=!pinned;if(pinned)move(at(e));else hideCursor()};
   plot.onkeydown=e=>{
     if(!['ArrowRight','ArrowLeft','Home','End'].includes(e.key))return;
     e.preventDefault();pinned=true;
     const next=e.key==='Home'?0:e.key==='End'?series.length-1:idx+(e.key==='ArrowLeft'?-1:1);
     move(series[Math.max(0,Math.min(series.length-1,next))][0]);
   };
 }
 syncSurveys();
}

function renderRates(panel,start,charts,hover,pin){
 const t=(cn,en)=>prefs.en?en:cn;
 const bank='<svg width="19" height="19" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M2 7L10 2L18 7ZM4 10v5m6-5v5m6-5v5M2 18h16"/></svg>';
 const assets=panel.dataset.group==='assets';
 const drop='<svg width="19" height="19" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M10 1Q-3 18 10 18Q23 18 10 1ZM7 12q0 3 3 3"/></svg>';
 if(assets)panel.innerHTML='<h2 class="row">'+drop+t('美元与铜油','Dollar, oil & copper')+'</h2>';
 else  panel.innerHTML='<h2 class="row">'+bank+t('利率与信用','Rates & credit')+'</h2>';
 const source='https://fred.stlouisfed.org/series/';
 const treasury='https://home.treasury.gov/resource-center/data-chart-center/interest-rates/TextView?type=daily_treasury_yield_curve';
 const unit=t(' 基点',' bp'), annual=t('年化收益率','Annual yield');
 const end=SNAPSHOT.views['SPY-'+prefs.months].end;
 const from=Date.parse(start),to=Date.parse(end),span=to-from;
 const x=d=>92*(Date.parse(d)-from)/span;
 const two=t('2 年','2Y'),ten=t('10 年','10Y');
 const items=assets?[
 ['DTWEXBGS',t('广义美元指数','Broad dollar index'),t('贸易加权','Trade weighted'),source+'DTWEXBGS',t('美联储按贸易权重计算的美元名义指数，2006 年 1 月为 100。','Trade-weighted nominal dollar index, Jan 2006 = 100.')],
 ['DCOILWTICO',t('WTI 原油现货','WTI crude spot'),t('美元 / 桶','USD / barrel'),source+'DCOILWTICO',t('美国能源信息署公布的库欣 WTI 原油现货价格。','EIA spot price at Cushing, Oklahoma.')],
 ['HG',t('COMEX 铜期货','COMEX copper futures'),t('美元 / 磅','USD / lb'),'https://finance.yahoo.com/quote/HG=F/',t('纽约商品交易所铜期货收盘价，与铜金比分子相同。','HG=F close used in Copper/Gold.')],
 ['GC',t('COMEX 黄金期货','COMEX gold futures'),t('美元 / 盎司','USD / troy oz'),'https://finance.yahoo.com/quote/GC=F/',t('纽约商品交易所黄金期货，每金衡盎司美元收盘价，与油金比、铜金比分母一致。','GC=F close per troy ounce, used in both ratios.')]]:[

 ['DGS10',t('10 年期美债收益率','10Y Treasury yield'),annual,treasury,t('美国财政部公布的 10 年期固定期限收益率。','10-year constant maturity Treasury yield.')],
 ['DGS2',t('2 年期美债收益率','2Y Treasury yield'),annual,treasury,t('美国财政部公布的 2 年期固定期限收益率。','2-year constant maturity Treasury yield.')],
 ['curve',t('2/10 年利率倒挂','2Y / 10Y yield curve'),ten+' − '+two,source+'T10Y2Y',t('仅比较同日数据。10 年期低于 2 年期时利差为负，红色背景标记倒挂日期。','Red shading marks days when the 10Y yield is below the 2Y yield.')],
 ['BAMLH0A0HYM2',t('高收益债信用利差','High yield credit spread'),t('高收益债 OAS','High yield OAS'),source+'BAMLH0A0HYM2',t('ICE BofA 美国高收益债期权调整利差。','ICE BofA US High Yield Index option-adjusted spread.')]];
 for(const [code,title,caption,url,help] of items){
   const curve=code==='curve',rows=(SNAPSHOT.macro[code]||[]).filter(r=>r[0]>=start);
   const article=document.createElement('article');
   article.className='rateRow';
   panel.append(article);
   article.innerHTML='<div class="rateInfo"><h3><a target="_blank" rel="noopener" href="'+url+'">'+title+' ↗</a></h3><small>'+caption+'</small><output></output><div class="rateDetail"></div><div class="row"><time></time><details class="push"><summary>'+t('说明','Info')+'</summary><p>'+help+'</p></details></div></div><div class="ratePlot" tabindex="0" aria-label="'+title+'"></div>';
   const graph=article.lastChild,output=article.querySelector('output'),detail=article.querySelector('.rateDetail'),time=article.querySelector('time');
   if(!rows.length){graph.textContent=t('暂无数据','No data');continue}
   const dollar=code==='DTWEXBGS',digits=code==='HG'?4:2;
   if(assets){
     article.style.setProperty('--asset',dollar?'var(--rateBlue)':code==='GC'?'var(--gold)':code==='HG'?'#159882':'var(--rateOrange)');
     output.style.color='var(--asset)';
   }
   const colors=assets?['var(--asset)']:curve?['var(--rateBlue)','var(--rateOrange)']:['var(--rateBlue)'];
   const values=rows.flatMap(r=>r.slice(1,1+colors.length)),low=Math.min(...values),high=Math.max(...values),pad=Math.max(.05,(high-low)*.12);
   const y=v=>100*(high+pad-v)/(high-low+2*pad);
   let svg='',axis='';
   for(let j=0;j<=4;j++){
     svg+='<path d="M0 '+j*25+'H100" vector-effect="non-scaling-stroke" stroke="var(--line)" stroke-dasharray="4 4"/>';
     axis+='<span class="axis y" style="top:'+j*25+'%">'+fmt(high+pad-j*(high-low+2*pad)/4)+(assets?'':'%')+'</span>';
   }
   if(curve){
     rows.forEach((r,i)=>{if(r[3]<0)svg+='<rect x="'+x(r[0])+'" width="'+(i+1<rows.length?x(rows[i+1][0])-x(r[0]):.2)+'" height="100" fill="var(--neg)" opacity=".11"/>'});
   }
   colors.forEach((color,j)=>{
     const path=rows.map((r,i)=>(i?'L':'M')+x(r[0]).toFixed(3)+' '+y(r[j+1]).toFixed(3)).join('');
     svg+='<path d="'+path+'" fill="none" stroke="'+color+'" vector-effect="non-scaling-stroke" stroke-width="1.9" stroke-linejoin="round"/>';
   });
   [0,46,92].forEach((v,i)=>axis+='<span class="axis x '+['first','','last'][i]+'" style="left:'+v+'%">'+new Date(from+span*v/92).toISOString().slice(0,7)+'</span>');
   graph.innerHTML='<svg viewBox="0 0 100 100" preserveAspectRatio="none">'+svg+'</svg>'+axis+'<i class="cursor"></i>'+colors.map(c=>'<i class="ratePoint" style="background:'+c+'"></i>').join('');
   const marks=graph.querySelectorAll('i');
   let idx=rows.length-1;
   charts.push(day=>{
     idx=day?rows.findLastIndex(r=>r[0]<=day):rows.length-1;
     marks.forEach(el=>el.hidden=idx<0);
     if(idx<0){output.textContent='—';detail.textContent=t('该日期暂无数据','No observation');time.textContent='';return}
     const [d,v,short,bp]=rows[idx];
     marks.forEach((el,j)=>{el.style.left=x(d)+'%';if(j)el.style.top=y(rows[idx][j])+'%'});
     time.textContent=t('日度 · ','Daily · ')+d;
     if(assets){
       if(dollar)time.textContent=t('日值 · 每周发布 · ','Daily · Weekly release · ')+d;
       const change=idx?Number((v-rows[idx-1][1]).toFixed(digits)):null;
       output.textContent=(dollar?'':'$')+v.toFixed(digits);
       detail.textContent=t('较上期　','Change ')+(change===null?'—':(change>0?'+':'')+change.toFixed(digits)+(dollar?t(' 点',' pts'):t(' 美元',' USD')));
     }else if(curve){
       output.style.color=bp<0?'var(--neg)':'var(--rateBlue)';
       output.textContent=(bp>0?'+':'')+bp+unit+' · '+(bp<0?t('倒挂','Inverted'):bp===0?t('持平','Flat'):t('未倒挂','Normal'));
       detail.innerHTML='<b style="color:var(--rateBlue)">'+ten+' '+fmt(v)+'%</b>　<b style="color:var(--rateOrange)">'+two+' '+fmt(short)+'%</b>';
     }else{
       const change=idx?Math.round(100*(v-rows[idx-1][1])):null;
       output.textContent=fmt(v)+'%';
       detail.textContent=Math.round(v*100)+unit+t('　·　变化 ',' · Change ')+(change===null?'—':(change>0?'+':'')+change+unit);
     }
   });
   const at=e=>{
     const day=from+span*(e.clientX-graph.getBoundingClientRect().left)/graph.clientWidth/.92;
     return rows.reduce((a,b)=>Math.abs(Date.parse(b[0])-day)<Math.abs(Date.parse(a[0])-day)?b:a)[0];
   };
   graph.onpointermove=e=>hover(at(e));graph.onpointerleave=()=>hover();graph.onclick=e=>pin(at(e));
   graph.onkeydown=e=>{if(e.key==='Enter')pin(rows[Math.max(idx,0)][0]);if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();hover(rows[Math.max(0,Math.min(rows.length-1,idx+(e.key==='ArrowLeft'?-1:1)))][0])}};
 }
}
