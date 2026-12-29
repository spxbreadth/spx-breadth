(()=>{
const tabs=$('marketTabs'),board=$('marketBoard'),data=SNAPSHOT.market;
const t=(zh,en)=>prefs.en?en:zh;
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
function spark(points){
 if(!points.length)return '—';
 const min=Math.min(...points),range=Math.max(...points)-min;
 const path=points.map((p,i)=>(i?'L':'M')+(i*94/Math.max(1,points.length-1)).toFixed(1)+' '+(range?24-22*(p-min)/range:13).toFixed(1)).join('');
 return '<svg width="94" height="26" viewBox="0 0 94 26" aria-hidden="true"><path d="'+path+'" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linejoin="round"/></svg>';
}
function openMarket(){
 const tab=[...tabs.children].find(b=>'#'+b.textContent.toLowerCase()===location.hash);
 if(!tab)return;
 for(const b of tabs.children)b.setAttribute('aria-pressed',b===tab);
 const title=tab.textContent,rows=data?.tabs?.[title];
 if(!rows){board.textContent=t('暂无本地行情','No local quotes');return}
 const groups=[...new Set(rows.map(r=>r.group))];
 const columns={symbol:'Ticker',name:'Name',price:'Price',daily:'1D%',trend:'60-Day Trend',r20:'20R',r60:'60R',r120:'120R',rank:'Rank',rel5:'REL5',rel20:'REL20',rel60:'REL60',rel120:'REL120',ytd:'From '+data.base,et:'ET'};
 board.innerHTML='<div class="mwHead"><h2>'+title+'</h2><span class="mwCount"></span><time>'+data.day+'</time><select aria-label="'+t('分组','Group')+'"><option value="">'+t('全部分组','All groups')+'</option>'+groups.map(g=>'<option>'+esc(g)+'</option>').join('')+'</select><input type="search" placeholder="'+t('搜索代码或名称','Ticker or name')+'" aria-label="'+t('搜索','Search')+'"></div><div class="mwScroll"><table><thead><tr></tr></thead><tbody></tbody></table></div><details><summary>'+t('数据来源与指标说明','Source and metrics')+'</summary>'+t('Yahoo Finance 日线快照，时间为美东时间。REL 为相对 SPY 的区间涨幅差，按工作日回溯。R 为本表相对表现分位，Rank 为综合排名分，YTD 基准日为 ','Yahoo Finance daily snapshot, Eastern time. REL measures excess return vs SPY over weekdays. R shows percentile, Rank the composite score, YTD base: ')+data.base+(title==='Industry'?t('。DRAM 使用伦敦美元份额 DRAM.L，年内上市标的按首个可用收盘价计算，悬停年度涨幅可查看起算日。',' · DRAM uses the London USD listing DRAM.L. New listings use the first available close. Hover for the base date.'):'')+'</details>';
 const q=s=>board.querySelector(s),input=q('input'),select=q('select'),keys=Object.keys(columns);
 let sort='',dir=1;
 board.dataset.tab=title;
 const ratings=['r20','r60','r120','rank'];
 const peak=Math.max(70,...rows.flatMap(r=>ratings.map(k=>r[k]??0)));
 function fill(r,k){
   const v=r[k];
   if(v==null||typeof v!=='number'||k==='price')return '';
   const score=ratings.includes(k);
   const amount=score?(v-69)/(peak-69):Math.abs(v)/30;
   if(!score && v<=-15)return ' style="--loss:'+Math.min(100,(-v-15)*100/15).toFixed(2)+'%"';
   const color=score?'#ff6d01':v<0?'#ea4335':'#57bb8a';
   return ' style="--tone:'+color+';--level:'+Math.min(100,Math.max(0,amount*100)).toFixed(2)+'%;--base:var(--'+(score?'sheet':'zero')+')"';
 }
 function cell(r,k){
   const v=r[k];
   if(k==='trend')return spark(v);
   if(v==null)return '<span title="'+t('缺少同期记录','No matching observation')+'">—</span>';
   if(k==='name')return '<span title="'+esc(v)+'">'+esc(v)+'</span>';
   if(k==='symbol')return '<b>'+esc(v)+'</b>'+(r.day&&r.day!==data.day?'<small>'+r.day+'</small>':'');
   if(k==='price')return v.toFixed(2);
   if(k==='et')return esc(v);
   if(ratings.includes(k))return Math.round(v);
   return '<span class="'+(v>0?'up':v<0?'down':'')+'">'+(Math.abs(v)<.005?0:v).toFixed(2)+'%</span>';
 }
 function draw(){
   const search=input.value.trim().toLowerCase();
   const list=rows.filter(r=>(!select.value||select.value===r.group)&&(r.symbol+' '+r.name).toLowerCase().includes(search));
   q('.mwCount').textContent=list.length+' / '+rows.length;
   q('thead tr').innerHTML=keys.map(k=>'<th data-key="'+k+'" aria-sort="'+(sort!==k?'none':dir>0?'ascending':'descending')+'">'+(k==='trend'?columns[k]:'<button data-col="'+k+'">'+columns[k]+(sort===k?(dir>0?' ↑':' ↓'):'')+'</button>')+'</th>').join('');
   let html='',section='';
   for(const g of groups){
     const part=list.filter(r=>r.group===g);
     if(!part.length)continue;
     if(sort)part.sort((a,b)=>a[sort]==null?1:b[sort]==null?-1:dir*(typeof a[sort]==='number'?a[sort]-b[sort]:a[sort].localeCompare(b[sort])));
     const [category,sub]=g.split(' · ');
     if(title==='Assets'&&category!==section){
       section=category;
       const number=['EQUITIES','FIXED-INCOME','COMMODITIES','BITCOIN'].indexOf(section)+1;
       html+='<tr class="mwSection"><th colspan="'+keys.length+'"><span>'+number+'. '+esc(section)+'</span></th></tr>';
     }
     if(sub||title!=='Assets')html+='<tr class="mwGroup"><th colspan="2"><span>'+esc(sub||category)+'</span></th><td colspan="'+(keys.length-2)+'"></td></tr>';
     for(const r of part)html+='<tr>'+keys.map(k=>'<td data-key="'+k+'"'+(k==='ytd'&&r.yearStart?' title="'+r.yearStart+'"':'')+fill(r,k)+'>'+cell(r,k)+'</td>').join('')+'</tr>';
   }
   q('tbody').innerHTML=html||'<tr><td colspan="'+keys.length+'">'+t('没有匹配的标的','No matching tickers')+'</td></tr>';
   q('.mwScroll').scrollTop=0;
 }
 input.oninput=select.onchange=draw;
 q('thead').onclick=e=>{
   const k=e.target.dataset.col;if(!k)return;
   if(sort===k){if(dir===-1)dir=1;else sort=''}
   else{sort=k;dir=-1}
   draw();
 };
 draw();
}
tabs.onclick=e=>{if(e.target.tagName==='BUTTON')location.hash=e.target.textContent.toLowerCase()};
window.addEventListener('hashchange',openMarket);openMarket();
})();
