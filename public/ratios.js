(()=>{
const board=$('ratioBoard'),zoom=$('ratioZoom'),tabs=$('ratioTabs'),t=(cn,en)=>prefs.en?en:cn;
const all=SNAPSHOT.ratios,hidden=new Set();
let months=0,active='oil',unlock;
const specs={
 oil:['油金比','Oil/Gold','#11af8b'],copper:['铜金比','Copper/Gold','#eb9c16'],
 CPIAUCNS:['美国 CPI','US CPI','var(--indexLine)'],CPILFENS:['核心 CPI','Core CPI','#e49512'],
 cyc:['周期性核心 PCE','Cyclical core PCE','#f35236'],acyc:['非周期性核心 PCE','Acyclical core PCE','#d47adf'],
 PCEPILFE:['核心 PCE','Core PCE','#28b9e6'],PPIFES:['核心 PPI','Core PPI','#eb417b'],
 PPIFIS:['美国 PPI','US PPI','var(--indexLine)']
};
const name=k=>specs[k][prefs.en?1:0],color=k=>specs[k][2];
const stamp=d=>typeof d==='number'?d:Date.parse(d);
const frame=$('breadthFrame');
window.addEventListener('message',e=>{
 if(e.source!==frame.contentWindow)return;
 if(e.data?.type==='breadth-dialog'){
   const r=frame.getBoundingClientRect();
   const start=Math.max(0,-r.top),end=Math.min(r.height,innerHeight-r.top);
   frame.contentWindow.postMessage({type:'dialog-area',start,end},'*');
   return;
 }
 if(e.data?.type!=='breadth-size')return;
 const h=e.data.height;
 if(Number.isFinite(h)&&h>0&&h<30000)frame.style.height=Math.ceil(h)+'px';
});
function route(){
 const breadth=!location.hash||location.hash==='#breadth';
 document.body.classList.toggle('breadthOpen',breadth);
 frame.hidden=!breadth;
 if(breadth&&!frame.hasAttribute('src'))frame.src='./breadth.html';

 const chart=['#oil','#copper'].includes(location.hash);
 const market=['#assets','#structure','#industry'].includes(location.hash);
 document.body.classList.toggle('marketOpen',market);
 $('marketTabs').hidden=$('marketBoard').hidden=!market;
 for(const e of [board,tabs,zoom])e.hidden=!chart;
 for(const e of [$('categories'),$('period'),$('board')])e.hidden=chart||market||breadth;
 document.body.classList.toggle('chartsOpen',chart);
 for(const a of document.querySelectorAll('.mainTabs a')){
   if(a.hash===(breadth?'#breadth':market?'#assets':chart?'#oil':'#overview'))a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
 }
 if(!chart)return;
 active=location.hash.slice(1);
 for(const b of tabs.children)b.setAttribute('aria-pressed',b.dataset.ratio===active);
 draw();
}
tabs.onclick=e=>{if(e.target.dataset.ratio)location.hash=e.target.dataset.ratio};
for(const n of [0,6,-1,12,24,36,60,120]){
 const btn=document.createElement('button');
 btn.textContent=n===0?t('全部','All'):n===-1?'YTD':n===6?t('6月','6m'):n/12+t('年','y');
 btn.onclick=()=>{months=n;draw()};btn.dataset.months=n;zoom.append(btn);
}
function draw(){
 for(const b of zoom.children)b.setAttribute('aria-pressed',+b.dataset.months===months);
 const oil=active==='oil',keys=oil?['oil','CPIAUCNS','CPILFENS','cyc','acyc','PCEPILFE']:['copper','PPIFES','PPIFIS'];
 const index=oil?'CPI':'PPI';
 if(!all?.[active]?.length){board.textContent=t('本地数据未就绪','No local snapshot');return}
 const end=stamp(all[active].at(-1)[0]),date=new Date(end);
 if(months>0){
   const day=date.getUTCDate();
   date.setUTCDate(1);
   date.setUTCMonth(date.getUTCMonth()-months);
   date.setUTCDate(Math.min(day,new Date(Date.UTC(date.getUTCFullYear(),date.getUTCMonth()+1,0)).getUTCDate()));
 }
 const start=months===0?Date.UTC(2000,0):months===-1?Date.UTC(date.getUTCFullYear(),0):+date;
 const range=end-start,x=d=>100*(stamp(d)-start)/range;
 const group=k=>k===active?0:1;
 const series=keys.map(k=>({k,rows:(all[k]||[]).filter(r=>stamp(r[0])>=start&&stamp(r[0])<=end)}));
 const visible=series.filter(s=>!hidden.has(s.k)&&s.rows.length);
 const title=name(active)+' vs. '+index;
 board.innerHTML='<h2 class="row"><svg width="19" height="19" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M1 12l4-6 4 3 6-7M1 15h14"/></svg>'+title+'</h2><div class="rateRow"><div class="rateInfo ratioInfo"></div><div class="ratioMain"><div class="row ratioTop"><b>'+name(active)+'</b><span class="push">'+index+' / '+t('同比 %','YoY %')+'</span></div><div class="ratioPlot" tabindex="0" role="slider" aria-label="'+title+'"></div><div class="ratioLegend"></div></div></div>';
 const plot=board.querySelector('.ratioPlot'),info=board.querySelector('.ratioInfo'),legend=board.querySelector('.ratioLegend');
 const scales=[],ticks=5;
 let svg='',labels='';
 for(const d of all.USREC?.map(r=>r[0])||[]){
   const dt=new Date(d);dt.setUTCMonth(dt.getUTCMonth()+1);
   const a=Math.max(0,x(d)),b=Math.min(100,100*(dt-start)/range);
   if(b>a)svg+='<rect x="'+a+'" width="'+(b-a)+'" height="100" fill="var(--muted)" opacity=".09"/>';
 }
 for(let i=0;i<=ticks;i++)svg+='<path d="M0 '+i*20+'H100" stroke="var(--line)" vector-effect="non-scaling-stroke"/>';
 for(const g of [0,1]){
   const values=visible.filter(s=>group(s.k)===g).flatMap(s=>s.rows.map(r=>r[1]));
   if(!values.length)continue;
   const min=Math.min(...values),max=Math.max(...values);
   const bounds=oil?[[-.05,.2],[-3,12]]:[[.001,.008],[-4,16]];
   const [bottom,top]=bounds[g];
   const full=!months&&min>=bottom&&max<=top;
   const log=full&&!oil&&g===0;
   const unit=10**Math.floor(Math.log10((max-min||1)/ticks));
   const step=unit*[1,1.5,2,2.5,3,4,5,6,8,10,12].find(n=>Math.floor(min/(n*unit))+ticks>=max/(n*unit));
   const lo=full?bottom:Math.floor(min/step)*step;
   const hi=full?top:lo+step*ticks;
   scales[g]=v=>100*(log?Math.log(hi/v)/Math.log(hi/lo):(hi-v)/(hi-lo));
   const marks=log?[.008,.006,.004,.002,.001]:Array.from({length:ticks+1},(_,i)=>hi-(hi-lo)*i/ticks);
   for(const v of marks)labels+='<span class="axis ry r'+g+'" style="top:'+scales[g](v)+'%">'+Number(v.toFixed(8))+'</span>';
 }
 const iso=ms=>new Date(ms).toISOString().slice(0,10);
 const dates=document.createElement('time');
 dates.textContent=iso(start)+' – '+iso(end);
 board.querySelector('.ratioTop b').after(dates);
 const step=months===0?24:months===120?24:months===60?12:months===36?6:months===24?3:months===6?1:2;
 const first=new Date(start);
 let lastX=-Infinity;
 for(let m=0;;m+=step){
   const ms=Date.UTC(first.getUTCFullYear(),first.getUTCMonth()+m,1);
   if(ms>end)break;
   const px=x(ms)*plot.clientWidth/100;
   if(ms<start||px-lastX<58)continue;
   lastX=px;
   labels+='<span class="axis x" style="left:'+x(ms)+'%">'+iso(ms).slice(0,months===0||months>=60?4:7)+'</span>';
 }
 for(const {k,rows} of visible){
   const gap=(a,b)=>!a||!b||stamp(b[0])-stamp(a[0])>(group(k)?45:8)*864e5;
   const path=rows.map((r,i)=>{
     const point=x(r[0]).toFixed(4)+' '+scales[group(k)](r[1]).toFixed(3);
     const move=gap(rows[i-1],r);
     if(move&&i&&group(k)&&stamp(r[0])-stamp(rows[i-1][0])<=63*864e5){
       const [d,v]=rows[i-1];
       svg+='<path class="missingMonth" d="M'+x(d)+' '+scales[group(k)](v)+'L'+point+'" fill="none" stroke="'+color(k)+'" stroke-width="1.6" stroke-dasharray="4 2" vector-effect="non-scaling-stroke"/>';
     }
     if(move&&gap(r,rows[i+1]))svg+='<path d="M'+point+'h0.001" stroke="'+color(k)+'" stroke-linecap="round" stroke-width="6" vector-effect="non-scaling-stroke"/>';
     return (move?'M':'L')+point;
   }).join('');
   svg+='<path data-key="'+k+'" d="'+path+'" fill="none" stroke="'+color(k)+'" stroke-width="'+(['CPIAUCNS','PPIFIS','PCEPILFE'].includes(k)?2.1:1.2)+'" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>';
 }
 plot.innerHTML='<svg viewBox="0 0 100 100" preserveAspectRatio="none">'+svg+'</svg>'+labels+'<i class="cursor" hidden></i>';
 const cursor=plot.querySelector('.cursor');
 for(const {k} of series){
   const button=document.createElement('button');
   button.style.setProperty('--series',color(k));button.textContent=name(k)+(group(k)===1?t(' 同比',' YoY'):'');
   button.setAttribute('aria-pressed',!hidden.has(k));
   button.onclick=()=>{if(hidden.has(k))hidden.delete(k);else if(visible.length>1||!visible.some(s=>s.k===k))hidden.add(k);draw()};
   legend.append(button);
 }
 const price=series[0].rows;
 let pinned=false,idx=price.length-1;
 const format=(v,k)=>v==null?'—':fmt(v,group(k)?2:oil?5:6)+(group(k)===1?'%':'');
 function show(i,latest=false){
   idx=Math.max(0,Math.min(price.length-1,i));
   const day=latest?new Date(end).toISOString().slice(0,10):price[idx]?.[0];
   cursor.hidden=latest;if(day)cursor.style.left=x(day)+'%';
   dates.textContent=latest?iso(start)+" – "+iso(end):day;
   info.innerHTML=series.filter(s=>!hidden.has(s.k)).map(({k,rows})=>{
     const history=all[k]||[],j=history.findLastIndex(r=>r[0]<=day),r=history[j];
     return '<div style="--series:'+color(k)+'"><div class="row"><b>'+name(k)+'</b><time class="push">'+(r?r[0].slice(0,group(k)?7:10):'—')+'</time></div><div class="row"><strong>'+format(r?.[1],k)+'</strong><small class="push">'+t('前值 ','Prev ')+format(history[j-1]?.[1],k)+'</small></div></div>';
   }).join('');
   plot.setAttribute('aria-valuenow',idx);plot.setAttribute('aria-valuemax',Math.max(0,price.length-1));plot.setAttribute('aria-valuetext',info.textContent);
 }
 const at=e=>{const r=plot.getBoundingClientRect(),d=start+range*(e.clientX-r.left)/r.width;let l=0,h=price.length-1;while(l<h){const m=Math.ceil((l+h)/2);if(stamp(price[m][0])<=d)l=m;else h=m-1}return l};
 unlock=()=>{pinned=false;show(price.length-1,true)};
 plot.onpointermove=e=>{if(!pinned)show(at(e))};plot.onpointerleave=()=>{if(!pinned)unlock()};
 plot.onclick=e=>{if(pinned)unlock();else{pinned=true;show(at(e))}};
 plot.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();pinned=true;show(idx+(e.key==='ArrowRight'?1:-1))}};
 const note=document.createElement('details');
 note.innerHTML='<summary>'+t('口径与数据来源','Method and sources')+'</summary><p>'+t('同日美元期货收盘价相除，黄金按盎司、WTI 按桶、铜按磅。月度指标按统计月对齐，非发布日期。灰色区域为美国经济衰退期。','Daily USD futures closes, gold per ounce, WTI per barrel, copper per pound. Monthly data by observation month, not release date. Shading marks US recessions.')+'</p><p>'+t('期货','Futures')+' · Yahoo Finance (GC=F, '+(oil?'CL':'HG')+'=F)　'+(oil?'FRED · CPIAUCNS / CPILFENS / PCEPILFE　<a href="https://www.frbsf.org/research-and-insights/data-and-indicators/cyclical-and-acyclical-core-pce-inflation/" target="_blank" rel="noopener">FRBSF ↗</a>':'FRED · PPIFIS / PPIFES')+'　FRED · USREC</p>';
 if(plot.querySelector('.missingMonth')){
   const hint=document.createElement('small');
   hint.className='gapNote';
   hint.textContent=t('虚线连接缺失月份前后的实测值','Dashed segments span missing months');
   legend.after(hint);
 }
 board.append(note);unlock();
}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!board.hidden)unlock?.()});
window.addEventListener('hashchange',route);route();
})();

