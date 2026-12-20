// 股市大亨 v1.13 扩展（含 v1.12）：VIP情报分级新闻 / VIP每日钻石 / 公司控股与大股东权限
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
TB=[['v','VIP'],['m','行情'],['n','新闻'],['p','持仓'],['l','合约'],['a','资产'],['c','公司'],['t','自动'],['b','排行'+bad],['h','历史'],['u','账号'],['s','商城'],['k','背包'+gdot()],['x','转账'],['o','设置']],o=document.querySelector('.sc'),st=o?o.scrollTop:0,tb0=document.querySelector('.tabs'),sl=tb0?tb0.scrollLeft:0;
if(tab=='c'&&hldFor!=csym){hldFor=csym;lh().then(()=>{if(tab=='c')R()})}
$('app').innerHTML=`<div class=tabs>${TB.map(([k,n])=>`<button class="${k==tab?'on':''}" onclick="go('${k}')">${n}</button>`).join('')}</div>`+V[tab]();
const n=document.querySelector('.sc');if(n)n.scrollTop=st;const nt=document.querySelector('.tabs');if(nt)nt.scrollLeft=sl;if(tab=='m')draw();if(tab=='t'){arTy();tUpd()}};
if(me)R();
})();

// ===== v1.13：家园皮肤与装扮 / 商城皮肤特效与新价格 / 钻石取整 =====
(function(){
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nz=v=>v==null?null:v;
// 商城界面皮肤新价格（钻石），服务器价格在 SQL 里同步修改
const UP={cny:100,xm:100,tea:150,bg:150,hw:200,bl:300,gh:300};
Object.keys(UP).forEach(k=>{if(SK[k])SK[k].p=UP[k]});
Object.assign(SFX_MAP,{buy_home_skin:'buy',set_home:'ok',claim_income_v2:'claim'});
document.head.insertAdjacentHTML('beforeend',`<style>
@keyframes fzD{0%{transform:translate(0,-30px) rotate(0)}100%{transform:translate(18px,calc(var(--H,320px) + 30px)) rotate(300deg)}}
@keyframes fzU{0%{transform:translate(0,calc(var(--H,320px) + 20px))}100%{transform:translate(16px,-40px) rotate(40deg)}}
@keyframes fzF{0%,100%{transform:translate(0,calc(var(--H,320px) * .6))}25%{transform:translate(26px,calc(var(--H,320px) * .5))}50%{transform:translate(8px,calc(var(--H,320px) * .3))}75%{transform:translate(-20px,calc(var(--H,320px) * .5))}}
</style>`);
// ---- 漂浮 emoji ----
const AN={u:'fzU',d:'fzD',f:'fzF'};
function fxh(sk,N,fs){if(!sk.em||!sk.em.length)return '';let s='';for(let i=0;i<N;i++){const e=sk.em[i%sk.em.length],l=(i*37+11)%92,t=7+(i*5)%8,dl=-((i*71)%90)/10,sz=(fs||16)+(i*13)%12;s+=`<span style="position:absolute;left:${l}%;top:0;font-size:${sz}px;opacity:.85;animation:${AN[sk.mo]||'fzU'} ${t}s linear infinite;animation-delay:${dl}s">${e}</span>`}return s}
// 商城界面皮肤：对应主题的漂浮 emoji（春节灯笼上飘、圣诞雪花下落、万圣蝙蝠飘动……）
const UFX={d:'u',cny:'u',xm:'d',tea:'u',bg:'d',hw:'f',bl:'d',gh:'f'};
function rfx(){let el=$('fx');if(!el){document.body.insertAdjacentHTML('beforeend','<div id=fx style="position:fixed;inset:0;z-index:0;pointer-events:none;overflow:hidden;--H:100vh"></div>');el=$('fx')}
const key=me?me.skin:'d',k=SK[key]||SK.d;el.innerHTML=fxh({em:Array.from(k.e).filter(x=>x!=='\uFE0F'&&x.trim()),mo:UFX[key]||'u'},16,22)}
const ap0=ap;ap=function(){const o=ap.k;ap0();if(ap.k!==o||!$('fx'))rfx()};
// ---- 钻石收益显示为整数（零头由服务器累积保留）----
const a0=V.a;
V.a=()=>{let pd=0;const now=Date.now();MYA.forEach(u=>{const c=CAT.find(x=>x.id==u.item_id)||{};pd+=(c.dia_rate||0)/24*Math.min(72,(now-new Date(u.dia_claim||u.last_claim))/36e5)});
return a0().replace(/· 💎[\d.,]+<br>/,`· 💎${Math.floor(pd)}<br>`).replace('领取收益</button>','领取收益</button> <span class=m>钻石满1个才发放，零头会继续累积</span>')};
// ---- 家园背景皮肤 ----
const HS=[
{id:'ny',n:'新年',p:300,bg:'linear-gradient(#7f1d1d,#b91c1c 55%,#92400e 55%,#78350f)',em:['🧧','🏮','🎆','🧨','🐉'],mo:'u'},
{id:'xm',n:'圣诞节',p:300,bg:'linear-gradient(#0b1d3a,#1e3a5f 55%,#e8f1f8 55%,#cfe0ee)',em:['❄️','🎄','🎁','⛄','🔔'],mo:'d'},
{id:'ea',n:'复活节',p:350,bg:'linear-gradient(#fde7f3,#dbeafe 55%,#86efac 55%,#4ade80)',em:['🐰','🥚','🌷','🐣','🌸'],mo:'f'},
{id:'tg',n:'感恩节',p:350,bg:'linear-gradient(#fcd9a4,#f59e0b 55%,#b45309 55%,#92400e)',em:['🍂','🦃','🍁','🌽','🥧'],mo:'d'},
{id:'hw',n:'Halloween',p:400,bg:'linear-gradient(#1a0b2e,#4c1d95 55%,#2b1b3d 55%,#1a1025)',em:['🎃','🦇','👻','🕸️','🕯️'],mo:'f'},
{id:'mn',n:'豪宅',p:800,bg:'linear-gradient(#e0e7ff,#f5f3ff 55%,#d6d3d1 55%,#a8a29e)',em:['💎','✨','🍾','👑','🥂'],mo:'u'}];
const HSM={h0:{id:'h0',n:'默认草地',p:0,bg:'linear-gradient(#7ec8ff,#bfe6ff 55%,#8fc26b 55%,#7fae6a)',em:[],mo:'u'}};HS.forEach(h=>HSM[h.id]=h);
let HC={skin:'h0',owned:[],house:null,shop:null,car:null},HV=null;
async function lhc(){if(!me)return;const r=await sb.rpc('get_home_cfg',{p_username:me.username});if(r.data)HC=Object.assign({skin:'h0',owned:[],house:null,shop:null,car:null},r.data)}
const ldB=ld;ld=async function(){await ldB();await lhc()};
// 商城：家园皮肤
const s0=V.s;
V.s=()=>s0()+`<div class=c style="margin-top:10px"><b>🏡 家园背景皮肤</b><p class=m>装饰你的信息家园，来访的玩家也能看到。每款都有对应的漂浮装饰。</p></div><div class=g>${HS.map(h=>{const own=(HC.owned||[]).includes(h.id);return `<div class=c><div style="--H:76px;height:76px;border-radius:10px;position:relative;overflow:hidden;background:${h.bg};margin-bottom:6px">${fxh(h,7,14)}</div><b>${h.n}</b><br><span class=m>💎${h.p}</span><br>${own?(HC.skin==h.id?'<button disabled>使用中</button>':`<button onclick="hsUse('${h.id}')">使用</button>`):`<button onclick="hsBuy('${h.id}')">购买</button>`}</div>`}).join('')}</div>`;
window.hsBuy=k=>rp('buy_home_skin',{p_skin:k},'购买成功');
window.hsUse=k=>rp('set_home',{p_skin:k,p_house:nz(HC.house),p_shop:nz(HC.shop),p_car:nz(HC.car)},'已应用');
// ---- 信息家园：背景皮肤 + 汽车/房子/商铺各装备一件，人物固定在左边 ----
const home0=home;
const nb=s=>{let n=0;return s.replace(/<polygon[^>]*\/>/g,m=>++n<=3?'':m)};   // 去掉资产自带的草地底座
const SLOT={house:'left:33%;bottom:20%;width:36%;z-index:1',shop:'left:66%;bottom:18%;width:31%;z-index:1',car:'left:42%;bottom:2%;width:30%;z-index:3'};
function sceneH(d,cfg){const sk=HSM[cfg.skin]||HSM.h0;
return `<div style="--H:280px;position:relative;height:280px;border-radius:16px;overflow:hidden;background:${sk.bg}">${fxh(sk,14,18)}<div style="position:absolute;left:3%;bottom:10px;width:30%;z-index:2">${d.char?chr(d.char):''}</div>${['house','shop','car'].map(k=>{const c=CAT.find(x=>x.id==cfg[k]);return c?`<div style="position:absolute;${SLOT[k]};filter:drop-shadow(0 6px 4px #0005)">${nb(art(c))}</div>`:''}).join('')}</div>`}
home=async function(n){const m=$('hm');m.style.display='block';m.innerHTML='<div class=c>加载中…</div>';
const [a,b]=await Promise.all([sb.rpc('get_home',{p_username:n}),sb.rpc('get_home_cfg',{p_username:n})]);
if(a.error||!a.data)return home0(n);
const d=a.data,cfg=Object.assign({skin:'h0',owned:[],house:null,shop:null,car:null},b.data||{});
if(!d.char&&n==me.username){cr();return}
HV={n,d,cfg};rh()};
function rh(){const {n,d,cfg}=HV,mine=n==me.username,A2=d.assets||[],cnt=A2.reduce((s,a)=>s+a.n,0),own=['h0'].concat(cfg.owned||[]),
kinds=[['car','🚗 汽车'],['house','🏠 房子'],['shop','🏪 商铺']],item=a=>CAT.find(x=>x.id==a.item_id);
$('hm').innerHTML=`<div class=r style="margin-bottom:6px"><b class=big style="flex:1">🏡 ${esc(n)} 的家园</b><button class=off style="flex:none" onclick=hx()>✕ 关闭</button></div>${sceneH(d,cfg)}
<div class=c style="margin-top:8px"><b>${esc(n)}</b> · 资产 ${cnt} 件${mine?' <button style="padding:5px 10px" onclick="hChar()">修改角色</button>':''}</div>`+
(mine?`<div class=c><b>🖼️ 家园背景</b><div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px">${own.map(k=>`<button class="${cfg.skin==k?'on':'off'}" style="margin:0" onclick="hSet({skin:'${k}'})">${(HSM[k]||{n:k}).n}</button>`).join('')}</div><p class=m>想要更多背景？到「商城」用钻石购买家园皮肤。</p></div>
<div class=c><b>🎨 装扮家园</b><p class=m>点击你的资产放进家园，每种类型放一件；人物固定在左边，资产在中右侧。</p>${kinds.map(([k,t])=>{const items=A2.filter(a=>{const c=item(a);return c&&c.kind==k});return `<div style="margin:8px 0"><b>${t}</b>${cfg[k]?` <button class=off style="padding:3px 8px;margin:0 0 0 6px" onclick="hSet({${k}:null})">卸下</button>`:''}<div style="display:flex;gap:6px;overflow-x:auto;padding:4px 0">${items.map(a=>{const c=item(a);return `<div onclick="hSet({${k}:${a.item_id}})" style="flex:none;width:92px;text-align:center;padding:4px;border-radius:10px;border:2px solid ${cfg[k]==a.item_id?'var(--ac)':'transparent'};background:#8881">${art(c)}<div class=m>${esc(c.name)}${a.n>1?' ×'+a.n:''}</div></div>`}).join('')||'<span class=m>还没有这类资产，去「资产」页购买</span>'}</div></div>`}).join('')}</div>`
:`<div class=g>${A2.map(a=>{const c=item(a);return c?`<div class=c style="padding:6px">${art(c)}<b>${esc(c.name)}</b>${a.n>1?' ×'+a.n:''}</div>`:''}).join('')||'<div class=c>还没有资产</div>'}</div>`)}
window.hSet=ch=>{const c=Object.assign({},HV.cfg,ch);return rp('set_home',{p_skin:c.skin||'h0',p_house:nz(c.house),p_shop:nz(c.shop),p_car:nz(c.car)},'已更新').then(()=>home(me.username))};
window.hChar=()=>{Object.assign(CH,HV.d.char||{});cr()};
rfx();
})();
