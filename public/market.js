(()=>{
const groupZh={
 'Global Markets':'全球市场','U.S. Market':'美国市场','Developed Markets':'发达市场','Emerging Markets':'新兴市场',
 'China Market':'中国市场','Real Estate':'房地产','High Dividends':'高股息','Premium Income':'期权权利金收益',
 'Broad Market':'综合债券市场','Treasury Bonds':'美国国债','Corporation Bonds':'公司债券','EM Bonds':'新兴市场债券',
 'Broad':'宽基指数','Equal Weighted Sectors':'等权重行业','Market Cap. Weighted Sectors':'市值加权行业',
 'Factors':'投资因子','Growth':'成长风格','Communication Service':'通信服务','Consumer Discretionary':'可选消费',
 'Consumer Staples':'必需消费','Energy':'能源','Finance':'金融','Healthcare':'医疗保健','Industrials':'工业',
 'Materials':'原材料','Technology':'信息技术','Utilities':'公用事业','Thematic':'主题投资'
};
const tickerZh={
 "VT": "先锋全球股票",
 "ACWI": "全球股票指数",
 "ACWX": "全球股票（美国除外）",
 "VTI": "美国全市场股票",
 "SPY": "标普500指数",
 "QQQ": "纳斯达克100指数",
 "EFA": "欧洲澳洲远东发达市场",
 "EZU": "欧元区",
 "EWU": "英国",
 "EWG": "德国",
 "EWQ": "法国",
 "EWI": "意大利",
 "EWP": "西班牙",
 "EWC": "加拿大",
 "EWJ": "日本",
 "EWA": "澳大利亚",
 "EEM": "新兴市场",
 "EMXC": "新兴市场（中国除外）",
 "EWY": "韩国",
 "EWS": "新加坡",
 "EIDO": "印度尼西亚",
 "EZA": "南非",
 "EWM": "马来西亚",
 "INDA": "印度",
 "ARGT": "阿根廷",
 "TUR": "土耳其",
 "VNM": "越南",
 "EWW": "墨西哥",
 "EWZ": "巴西",
 "EWT": "中国台湾",
 "MCHI": "中国股票",
 "FXI": "中国大型股",
 "KWEB": "中国互联网",
 "ASHR": "沪深300指数",
 "REET": "全球房地产信托",
 "VNQI": "美国以外房地产",
 "VNQ": "美国房地产",
 "REM": "抵押型房地产信托",
 "MBB": "美国抵押贷款支持证券",
 "PFF": "优先股及收益证券",
 "DVY": "美国精选股息股",
 "SCHD": "嘉信美国红利股",
 "IDV": "国际精选股息股",
 "AMLP": "能源基础设施合伙企业",
 "JEPI": "摩根美国股票溢价收益",
 "JEPQ": "摩根纳斯达克股票溢价收益",
 "QQQI": "纳斯达克100高收益",
 "DIVO": "增强股息收益",
 "QDVO": "成长与收益",
 "QYLD": "纳斯达克100备兑看涨期权",
 "XYLD": "标普500备兑看涨期权",
 "BND": "先锋美国综合债券",
 "AGG": "安硕美国综合债券",
 "BNDX": "国际综合债券",
 "TIP": "美国通胀保值国债",
 "VTIP": "短期通胀保值国债",
 "TLT": "20年以上美债",
 "TLH": "10至20年美债",
 "IEF": "7至10年美债",
 "IEI": "3至7年美债",
 "SHY": "1至3年美债",
 "BILS": "3至12个月美债",
 "BIL": "1至3个月美债",
 "SGOV": "0至3个月美债",
 "LQD": "投资级公司债",
 "HYG": "高收益公司债",
 "BINC": "贝莱德灵活收益债券",
 "JAAA": "AAA级贷款抵押证券",
 "JBBB": "B至BBB级贷款抵押证券",
 "EMB": "新兴市场美元债",
 "EMHY": "新兴市场高收益债",
 "PDBC": "优化收益大宗商品",
 "DBC": "综合大宗商品",
 "DBB": "基本金属",
 "DBA": "农产品",
 "USO": "美国原油",
 "UNG": "美国天然气",
 "GLD": "黄金",
 "SLV": "白银",
 "CPER": "美国铜基金",
 "IBIT": "安硕比特币信托",
 "MAGS": "美股七巨头",
 "XLG": "标普500前50强",
 "OEF": "标普100指数",
 "MDY": "标普400中盘股",
 "RSP": "标普500等权重",
 "IJR": "标普600小盘股",
 "IWB": "罗素1000指数",
 "IWM": "罗素2000指数",
 "IWC": "罗素微盘股",
 "SPMO": "标普500动量股",
 "SPHB": "标普500高贝塔股",
 "SPHQ": "标普500优质股",
 "SPLV": "标普500低波动股",
 "SPHD": "标普500高股息低波动股",
 "IWY": "罗素前200成长股",
 "IVW": "标普500成长股",
 "IWF": "罗素1000成长股",
 "IWO": "罗素2000成长股",
 "IYZ": "美国电信",
 "SOCL": "社交媒体",
 "HERO": "电子游戏与电竞",
 "ITB": "美国住宅建筑",
 "XHB": "住宅建筑及相关产业",
 "IBUY": "网络零售",
 "ONLN": "在线零售",
 "PEJ": "休闲娱乐",
 "XRT": "零售业",
 "GUNR": "全球上游自然资源",
 "FCG": "天然气生产商",
 "XOP": "油气勘探与生产",
 "ICLN": "全球清洁能源",
 "QCLN": "清洁能源",
 "OIH": "油田服务",
 "TAN": "太阳能",
 "NLR": "铀与核能",
 "VFH": "美国金融",
 "KRE": "美国区域银行",
 "KBE": "美国银行业",
 "IAI": "美国证券经纪与交易所",
 "KIE": "保险业",
 "IPAY": "移动支付",
 "IBB": "安硕生物科技",
 "XBI": "标普生物科技",
 "IHI": "美国医疗器械",
 "IHF": "美国医疗服务",
 "XHE": "医疗设备",
 "XPH": "制药业",
 "MJ": "大麻产业",
 "ITA": "美国航空航天与国防",
 "ROKT": "前沿探索",
 "UFO": "太空产业",
 "NASA": "太空创新",
 "SHLD": "国防科技",
 "BOTZ": "机器人与人工智能",
 "IYT": "美国运输",
 "JETS": "航空公司",
 "SNSR": "物联网",
 "DRIV": "电动车与自动驾驶",
 "GDX": "金矿企业",
 "SIL": "银矿企业",
 "COPX": "铜矿企业",
 "XME": "金属与采矿",
 "LIT": "锂与电池技术",
 "IYM": "美国基础材料",
 "URA": "铀矿",
 "REMX": "稀土与战略金属",
 "CHAT": "生成式人工智能",
 "AIQ": "人工智能与科技",
 "IXN": "全球科技",
 "QTEC": "纳斯达克100科技股",
 "QTUM": "量子计算",
 "VGT": "美国信息技术",
 "SOXX": "安硕半导体",
 "SMH": "范达半导体",
 "DRAM": "存储芯片",
 "IGV": "北美软件",
 "FDN": "互联网",
 "CIBR": "网络安全",
 "HACK": "网络安全产业",
 "SKYY": "云计算",
 "METV": "元宇宙",
 "FINX": "金融科技",
 "XT": "突破性技术",
 "IGF": "全球基础设施",
 "PAVE": "美国基础设施建设",
 "GRID": "智能电网",
 "MEME": "热门网络概念股",
 "DXYZ": "命运科技100",
 "BLOK": "区块链",
 "IPO": "首次公开发行新股",
 "MOAT": "宽护城河企业",
 "MOO": "农业企业",
 "ARKK": "方舟创新",
 "ARKW": "方舟下一代互联网",
 "ARKF": "方舟金融科技",
 "ARKX": "方舟太空探索",
 "ARKQ": "方舟自动化与机器人",
 "RSPC": "标普500等权重通信服务",
 "RSPD": "标普500等权重可选消费",
 "RSPS": "标普500等权重必需消费",
 "RSPG": "标普500等权重能源",
 "RSPF": "标普500等权重金融",
 "RSPH": "标普500等权重医疗保健",
 "RSPN": "标普500等权重工业",
 "RSPM": "标普500等权重原材料",
 "RSPR": "标普500等权重房地产",
 "RSPT": "标普500等权重信息技术",
 "RSPU": "标普500等权重公用事业",
 "XLC": "标普500通信服务",
 "XLY": "标普500可选消费",
 "XLP": "标普500必需消费",
 "XLE": "标普500能源",
 "XLF": "标普500金融",
 "XLV": "标普500医疗保健",
 "XLI": "标普500工业",
 "XLB": "标普500原材料",
 "XLRE": "标普500房地产",
 "XLK": "标普500信息技术",
 "XLU": "标普500公用事业"
};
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
     if(sub||title!=='Assets')html+='<tr class="mwGroup"><th colspan="2" style="cursor:help" title="'+esc(groupZh[sub||category]||sub||category)+'"><span>'+esc(sub||category)+'</span></th><td colspan="'+(keys.length-2)+'"></td></tr>';
     for(const r of part)html+='<tr>'+keys.map(k=>'<td data-key="'+k+'"'+(k==='symbol'&&tickerZh[r.symbol]?' title="'+esc(tickerZh[r.symbol])+'" style="cursor:help"':k==='ytd'&&r.yearStart?' title="'+r.yearStart+'"':'')+fill(r,k)+'>'+cell(r,k)+'</td>').join('')+'</tr>';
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
