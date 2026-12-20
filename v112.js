// 股市大亨 v1.12 扩展：VIP情报分级新闻 / VIP每日钻石 / 公司控股与大股东权限
// 使用方法：把本文件和 index.html 放在同一个仓库，并在 index.html 的 </body> 前加一行：
// <script src="v112.js"></script>
(function(){
const MAXM=[35,40,50,70,100,140,200,260,320,355,360],TIPN=[0,2,3,4,5,6,8,10,12,15,20],DAY=[0,10,30,60,100,160,300,600,1000,2000,5000];
const fmt=m=>m<60?m+'分钟':(m/60).toFixed(1).replace('.0','')+'小时';
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let CI={},HLD=[],csym='S01',hldFor='';
Object.assign(SFX_MAP,{claim_vip_daily:'claim',rename_company:'ok',owner_news:'news',buyback:'buy',issue_shares:'sell',sell_company:'claim'});
// ---- 公司数据 ----
async function lci(){if(!me)return;const r=await sb.from('company_info').select('*');if(r.data){CI={};r.data.forEach(x=>CI[x.symbol]=x)}}
async function lh(){const r=await sb.rpc('get_holders',{p_symbol:csym});HLD=Array.isArray(r.data)?r.data:[]}
const ldOld=ld;ld=async function(){await ldOld();await lci();if(tab=='c')await lh()};
setInterval(lci,3000);
// ---- 新闻（分级可见 + 趋势时间 + 防注入）----
const rem=x=>x.kind=='trend'?Math.max(0,Math.round((new Date(x.created_at).getTime()+x.drift_minutes*6e4-Date.now())/6e4)):0;
const imp2=x=>{const j=x.impact*100,s=j>=0?'+':'';if(x.kind=='trend')return `开盘跳动 ${s}${f(j,1)}%，预计未来 ${fmt(x.drift_minutes)} 内再 ${x.drift_pct>=0?'+':''}${f(x.drift_pct*100,0)}%`;return (x.kind=='owner'?'公司公告影响 ':'股价瞬间 ')+s+f(j,1)+'%'};
const tag=x=>x.exclusive?'🔒 SVIP独家':x.kind=='owner'?'📢 公司公告':x.kind=='trend'?'⏳ 趋势':'⚡ 突发';
shNews=function(){const nw=$('nw');if(nw.style.display=='flex')return;const x=nq.shift();if(!x)return;const g=x.tone=='good',S=ST.find(a=>a.symbol==x.symbol)||{name:x.symbol},c=g?'--up':'--dn';
nw.style.display='flex';nw.innerHTML=`<div class=sheet style="border-top:6px solid var(${c})"><div class=m>${tag(x)} · ${esc(S.name)}（${x.symbol}）</div><h3>${esc(x.headline)}</h3><p>${esc(x.body)}</p><p class=big style="color:var(${c})">${g?'利好':'利空'}：${imp2(x)}</p><div class=r><button onclick="nwGo('${x.symbol}')">查看并交易</button><button class=off onclick=nwX()>关闭</button></div></div>`;sfx('news')};
V.n=()=>{const l=vlv(),act=NW.filter(x=>x.kind=='trend'&&rem(x)>0).sort((a,b)=>rem(b)-rem(a)).slice(0,TIPN[l]);
const tips=l<1?`<div class=c><b>🔮 VIP未来走势情报</b><p class=m>升级到 VIP1 解锁：提前知道哪些公司未来会涨/跌、还会持续多久。VIP等级越高，能看到的持续时间越长、公司越多；SVIP1 还有独家新闻。</p></div>`:`<div class=c><b>🔮 VIP未来走势情报</b> <span class=m>可见 ≤${fmt(MAXM[l])} 的趋势 · 最多 ${TIPN[l]} 家</span><table>${act.map(x=>{const S=ST.find(a=>a.symbol==x.symbol)||{name:x.symbol},up=x.drift_pct>=0;return `<tr onclick="pick('${x.symbol}')"><td>${esc(S.name)}<td class="${up?'u':'d'}">${up?'▲ 上涨':'▼ 下跌'}<td>剩 ${fmt(rem(x))}<td class="${up?'u':'d'}">${up?'+':''}${f(x.drift_pct*100,0)}%</tr>`}).join('')||'<tr><td>当前暂无可见趋势</tr>'}</table></div>`;
return tips+`<div class=c><b>📰 财经新闻</b><p class=m>突发新闻让股价瞬间暴涨暴跌；趋势新闻会在之后持续推动股价。等级低只能看到持续时间短的新闻。</p></div>`+(NW.map(x=>{const g=x.tone=='good',S=ST.find(a=>a.symbol==x.symbol)||{name:''};return `<div class=c onclick="pick('${x.symbol}')"><b class="${g?'u':'d'}">${g?'利好':'利空'}</b> <span class=m>${tag(x)} · ${esc(S.name)} · ${tm(x.created_at)}</span><br><b>${esc(x.headline)}</b><p class=m>${esc(x.body)}</p><span class="${g?'u':'d'}">${imp2(x)}</span></div>`}).join('')||'<div class=c>暂无新闻</div>')};
// ---- VIP：每日钻石 + 福利一览 ----
const v2=V.v;
V.v=()=>{const l=vlv(),d=DAY[l],can=l>0&&(!me.vip_daily_at||Date.now()-new Date(me.vip_daily_at)>=864e5);
return `<div class=c><b>🎁 每日福利</b><p class=m>${l?`你的等级每天可领 💎${f(d)}（每24小时一次）`:'VIP0 暂无福利，升级到 VIP1 即可每天领钻石'}</p><button class="${can?'bu':'off'}" style="width:100%" ${can?'':'disabled'} onclick=vday()>${l?can?'领取今日 💎'+f(d):'今日已领取 ✓':'VIP1 解锁'}</button></div>`+v2()+`<div class=c><b>📋 VIP福利一览</b><p class=m>情报 = 提前知道哪些公司未来会涨跌以及持续多久。等级越高，能看到的持续时间越长、公司越多。SVIP1 额外有独家新闻（仅SVIP可见）。VIP0 只能看到持续约30分钟的新闻。</p><table><tr><th>等级<th>每日钻石<th>情报时长≤<th>公司数</tr>${DAY.map((x,i)=>`<tr class="${i==l?'on':''}"><td>${vn(i)}<td>${x?'💎'+f(x):'—'}<td>${i?fmt(MAXM[i]):'35分钟'}<td>${i?TIPN[i]:'—'}</tr>`).join('')}</table></div>`};
window.vday=()=>rp('claim_vip_daily',{},'领取成功');
// ---- 公司 / 收购 / 大股东 ----
const ownerPanel=()=>`<div class=c><b>👑 大股东权限</b><p class=m>控股期间不能对自己的公司开杠杆合约；价格影响有上限，防止过度操纵。</p>
<b>✏️ 改名</b> <span class=m>$200,000 · 24小时一次</span><input id=cnm maxlength=8 placeholder="新公司名（2-8字）"><button style="width:100%" onclick=cRename()>改名</button>
<b>📢 发布公司公告</b> <span class=m>$50,000 · 3小时一次 · 利好 +2%~+6%，丑闻 −3%~−8%</span><select id=cnt><option value=good>🟢 利好公告</option><option value=bad>🔴 丑闻 / 利空公告</option></select><input id=cnh maxlength=30 placeholder="标题（4-30字）"><input id=cnb maxlength=120 placeholder="内容（10-120字）"><button style="width:100%" onclick=cNews()>发布公告</button>
<b>💹 回购股份（推高股价）</b> <span class=m>用自己的钱买入流通股，最多推高5% · 1小时一次</span><input id=cba type=number placeholder="回购金额（至少 $10,000）"><button class=bu style="width:100%" onclick=cBuy()>回购</button>
<b>📉 增发新股（套现，股价下跌）</b> <span class=m>按95%市价发行，每增发1%股价约 −0.8%；持股比例被稀释，可能失去控股</span><select id=cis><option value=1>1%</option><option value=2>2%</option><option value=3>3%</option><option value=4>4%</option><option value=5>5%</option></select><button class=bd style="width:100%" onclick=cIss()>增发</button>
<b>🤝 出售公司</b> <span class=m>以市价 +15% 的控股溢价卖出你的全部股份</span><button class=bd style="width:100%" onclick=cSell()>出售公司</button></div>`;
V.c=()=>{const S=ST.find(a=>a.symbol==csym)||{name:'',price:0},C=CI[csym]||{},ts=+(S.total_shares||C.total_shares)||0,held=+C.held||0,my=+C.my_qty||0,own=C.owner_name,isO=!!own&&own==me.username,
pct=q=>ts?f(q/ts*100,2)+'%':'-',need=Math.max(0,Math.ceil(ts*.51)-my),fl=Math.max(0,Math.floor(ts*.7)-held);
return `<div class=c><b>🏢 公司与控股</b><p class=m>每家公司：董事会持股30%（锁定，不可购买），其余70%为流通股，散户和未售出的股份都可以买。持股超过51%成为控股大股东，可改名、发公告、回购/增发、出售公司。</p><select onchange="cs(this.value)">${ST.map(s=>`<option value="${s.symbol}" ${s.symbol==csym?'selected':''}>${s.symbol} ${esc(s.name)}${CI[s.symbol]&&CI[s.symbol].owner_name?' 👑':''}</option>`).join('')}</select></div>
<div class=c><b>${esc(S.name)}</b> ${own?'👑 控股：'+esc(own):'<span class=m>暂无控股股东</span>'}<br><span class=m>总股本 ${f(ts)} 股 · 市值 $${f(S.price*ts)} · 现价 $${f(S.price,2)}</span>
<table><tr><td>董事会（锁定）<td>30.00%</tr><tr><td>玩家持有<td>${pct(held)}（${f(held)} 股）</tr><tr><td>散户 / 未售出<td>${f(Math.max(0,70-(ts?held/ts*100:0)),2)}%（可购买 ${f(fl)} 股）</tr><tr><td>我的持股<td>${pct(my)}（${f(my)} 股）</tr></table>
${isO?'<p class=u><b>你是控股大股东 👑</b></p>':`<p class=m>距离控股还需 ${f(need)} 股 ≈ $${f(need*S.price)}（${pct(need)}）</p>`}<button style="width:100%" onclick="pick('${csym}')">买入 / 卖出 ${esc(S.name)}</button></div>
<div class=c><b>前五大股东</b><table>${HLD.map((h,i)=>`<tr><td>${i+1}<td>${esc(h.n)}<td>${pct(h.q)}<td class=m>${f(h.q)}股</tr>`).join('')||'<tr><td>暂无玩家持股</tr>'}</table></div>`+(isO?ownerPanel():'')};
window.cs=s=>{csym=s;hldFor=s;HLD=[];R();lh().then(()=>{if(tab=='c')R()})};
window.cRename=()=>rp('rename_company',{p_symbol:csym,p_name:$('cnm').value.trim()},'改名成功');
window.cNews=()=>rp('owner_news',{p_symbol:csym,p_tone:$('cnt').value,p_headline:$('cnh').value.trim(),p_body:$('cnb').value.trim()},'公告已发布');
window.cBuy=()=>rp('buyback',{p_symbol:csym,p_amount:Math.floor(+$('cba').value)},'回购完成');
window.cIss=()=>rp('issue_shares',{p_symbol:csym,p_pct:+$('cis').value},'增发完成');
window.cSell=()=>{if(confirm('确定出售公司？将以市价 +15% 的控股溢价卖出你持有的全部股份。'))rp('sell_company',{p_symbol:csym},'公司已出售')};
// ---- 标签栏加入「公司」----
R=function(){if(!me){auth();return}const mw=WK.find(x=>x.username==me.username),bad=mw&&mw.rnk<=10&&!mw.claimed?'🔴':'',
TB=[['v','VIP'],['m','行情'],['n','新闻'],['p','持仓'],['l','合约'],['a','资产'],['c','公司'],['t','自动'],['b','排行'+bad],['h','历史'],['u','账号'],['s','商城'],['k','背包'+gdot()],['x','转账'],['o','设置']],o=document.querySelector('.sc'),st=o?o.scrollTop:0;
if(tab=='c'&&hldFor!=csym){hldFor=csym;lh().then(()=>{if(tab=='c')R()})}
$('app').innerHTML=`<div class=tabs>${TB.map(([k,n])=>`<button class="${k==tab?'on':''}" onclick="go('${k}')">${n}</button>`).join('')}</div>`+V[tab]();
const n=document.querySelector('.sc');if(n)n.scrollTop=st;if(tab=='m')draw();if(tab=='t'){arTy();tUpd()}};
if(me)R();
})();
