// 股市大亨 v1.14 扩展（含 v1.12、v1.13）：VIP情报分级新闻 / VIP每日钻石 / 公司控股与大股东权限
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
TB=[['v','VIP'],['m','📈 行情',1],['p','💼 持仓',1],['l','⚡ 合约',1],['a','🏠 资产',1],['c','🏢 公司',1],['k','🎒 背包'+gdot(),1],['e','🔄 交易所'],['n','新闻'],['t','自动'],['b','排行'+bad],['h','历史'],['s','商城'],['u','账号'],['x','转账'],['o','设置']],o=document.querySelector('.sc'),st=o?o.scrollTop:0,tb0=document.querySelector('.tabs'),sl=tb0?tb0.scrollLeft:0;
if(tab=='c'&&hldFor!=csym){hldFor=csym;lh().then(()=>{if(tab=='c')R()})}
$('app').innerHTML=`<div class=tabs>${TB.map(([k,n,h])=>`<button class="${k==tab?'on':''} ${h?'hi':'lo'}" onclick="go('${k}')">${n}</button>`).join('')}</div>`+(V[tab]||V.m)();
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
const [a,b,vp]=await Promise.all([sb.rpc('get_home',{p_username:n}),sb.rpc('get_home_cfg',{p_username:n}),sb.rpc('get_vip',{p_username:n})]);
if(a.error||!a.data)return home0(n);
const d=a.data,cfg=Object.assign({skin:'h0',owned:[],house:null,shop:null,car:null},b.data||{});
if(!d.char&&n==me.username){cr();return}
HV={n,d,cfg,vip:Math.max(0,Math.min(10,+(vp&&vp.data)||0))};rh()};
function rh(){const {n,d,cfg,vip}=HV,mine=n==me.username,A2=d.assets||[],cnt=A2.reduce((s,a)=>s+a.n,0),own=['h0'].concat(cfg.owned||[]),
kinds=[['car','🚗 汽车'],['house','🏠 房子'],['shop','🏪 商铺']],item=a=>CAT.find(x=>x.id==a.item_id);
$('hm').innerHTML=`<div class=r style="margin-bottom:6px"><b class=big style="flex:1">🏡 ${esc(n)} 的家园</b><button class=off style="flex:none" onclick=hx()>✕ 关闭</button></div>${sceneH(d,cfg)}
<div class=c style="margin-top:8px"><div class=r><div style="flex:none;width:72px">${vipb(vip,72)}</div><div style="flex:1"><b class=big>${esc(n)}</b><br><b>${vn(vip)}</b> <span class=m>· 资产 ${cnt} 件</span></div>${mine?'<button style="flex:none;padding:5px 10px" onclick="hChar()">修改角色</button>':''}</div></div>`+
(mine?`<div class=c><b>🖼️ 家园背景</b><div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px">${own.map(k=>`<button class="${cfg.skin==k?'on':'off'}" style="margin:0" onclick="hSet({skin:'${k}'})">${(HSM[k]||{n:k}).n}</button>`).join('')}</div><p class=m>想要更多背景？到「商城」用钻石购买家园皮肤。</p></div>
<div class=c><b>🎨 装扮家园</b><p class=m>点击你的资产放进家园，每种类型放一件；人物固定在左边，资产在中右侧。</p>${kinds.map(([k,t])=>{const items=A2.filter(a=>{const c=item(a);return c&&c.kind==k});return `<div style="margin:8px 0"><b>${t}</b>${cfg[k]?` <button class=off style="padding:3px 8px;margin:0 0 0 6px" onclick="hSet({${k}:null})">卸下</button>`:''}<div style="display:flex;gap:6px;overflow-x:auto;padding:4px 0">${items.map(a=>{const c=item(a);return `<div onclick="hSet({${k}:${a.item_id}})" style="flex:none;width:92px;text-align:center;padding:4px;border-radius:10px;border:2px solid ${cfg[k]==a.item_id?'var(--ac)':'transparent'};background:#8881">${art(c)}<div class=m>${esc(c.name)}${a.n>1?' ×'+a.n:''}</div></div>`}).join('')||'<span class=m>还没有这类资产，去「资产」页购买</span>'}</div></div>`}).join('')}</div>`
:`<div class=g>${A2.map(a=>{const c=item(a);return c?`<div class=c style="padding:6px">${art(c)}<b>${esc(c.name)}</b>${a.n>1?' ×'+a.n:''}</div>`:''}).join('')||'<div class=c>还没有资产</div>'}</div>`)}
window.hSet=ch=>{const c=Object.assign({},HV.cfg,ch);return rp('set_home',{p_skin:c.skin||'h0',p_house:nz(c.house),p_shop:nz(c.shop),p_car:nz(c.car)},'已更新').then(()=>home(me.username))};
window.hChar=()=>{Object.assign(CH,HV.d.char||{});cr()};
rfx();
})();

// ===== v1.14：碎片分级合成 / 交易所 / 排行榜VIP / 重点标签 =====
(function(){
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const TNm=['普通','高级','豪华'],KN={car:['汽车','🚗'],house:['房子','🏠'],shop:['商铺','🏪']},FAMS=['car1','car2','car3','house1','house2','house3','shop1','shop2','shop3'];
const fl=fam=>TNm[+fam.slice(-1)-1]+KN[fam.slice(0,-1)][0],fic=fam=>KN[fam.slice(0,-1)][1];
const own=(fam,no)=>(typeof FR!=='undefined'&&FR[fam+no])||0;
TN[1]='高级';TN[2]='豪华';   // VIP物品显示名：普通 / 高级 / 豪华
Object.assign(SFX_MAP,{ex_list:'sell',ex_buy:'buy',ex_cancel:'ok'});
document.head.insertAdjacentHTML('beforeend',`<style>
.tabs{padding:4px 2px}
.tabs button.hi{font-size:15px;font-weight:800;padding:11px 14px;border:2px solid var(--ac);box-shadow:0 2px 8px #0003}
.tabs button.hi.on{background:var(--ac);color:#fff}
.tabs button.lo{opacity:.85;font-size:13px}
.chip{flex:none;margin:0 6px 6px 0;padding:7px 12px}
.xrow{display:flex;gap:8px;align-items:center;border-top:1px solid #8882;padding:8px 0}
.xrow>div:first-child{flex:1;min-width:0}
</style>`);
document.body.insertAdjacentHTML('beforeend','<div id=exs style="position:fixed;inset:0;z-index:7;background:#000a;display:none;align-items:flex-end;justify-content:center"></div>');
// ---------- 碎片：9种（3类×3等级），每种集齐1-3号 ----------
const pr2=(v,f)=>Math.min(.95,.30+Math.min(v,10)*.04+Math.min(f,5)*.05),DR=[35,30,25];
const kOld=V.k;
V.k=()=>{const s=kOld(),i=s.indexOf('<div class=c><b>🧩 碎片合成</b>');return (i>=0?s.slice(0,i):s)+fragUI()};
function fragUI(){const v=+me.vip||0;
return `<div class=c><b>🧩 碎片合成</b><p class=m>购买资产有机会掉落<b>同等级</b>的碎片（普通资产掉普通碎片，高级掉高级，豪华掉豪华，1-3号随机）。每种需要集齐自己的 1-3 号各一张，合成成功得到对应VIP物品：普通 +${XPV[0]} / 高级 +${XPV[1]} / 豪华 +${XPV[2]} 经验。失败会损失随机1张碎片。缺碎片可以去「🔄交易所」买。</p></div>`+
[1,2,3].map(t=>`<div class=c><b style="font-size:16px">${['🥉','🥈','🥇'][t-1]} ${TNm[t-1]}级</b> <span class=m>掉落率 ${DR[t-1]}% · 合成得 +${XPV[t-1]} 经验</span>${['car','house','shop'].map(k=>{const fam=k+t,fl2=(typeof PT!=='undefined'&&PT[fam])||0,p=pr2(v,fl2),miss=[1,2,3].filter(i=>!own(fam,i));
return `<div style="border-top:1px solid #8882;margin-top:8px;padding-top:8px"><b>${fic(fam)} ${fl(fam)}</b><div class=r style="margin:6px 0">${[1,2,3].map(i=>{const c=own(fam,i);return `<div class=c style="margin:0;padding:6px;text-align:center;${c?'':'opacity:.45'}">🧩<br><b>${i}号</b><br>${c?'✅ ×'+c:'❌'}</div>`}).join('')}</div><p class=m>成功率 ${f(p*100,0)}%（30% + VIP${v}×4% + 保底${Math.min(fl2,5)}×5%）</p><button class="${miss.length?'off':'bu'}" style="width:100%" ${miss.length?'disabled':''} onclick="sy('${fam}')">${miss.length?'缺少 '+miss.join('、')+' 号':'🧩 合成'}</button></div>`}).join('')}</div>`).join('')}
const vOld=V.v;V.v=()=>vOld().replace('稀有+','高级+').replace('传说+','豪华+');
// ---------- 交易所 ----------
let EXO=[],EXM=[],EXR=[],exT='b',exF='all',exBusy=false,exB=null,exSel={item:'frag',fam:'car1',fno:1,cur:'gold',qty:'',price:''};
window.exSel=exSel;
const typing=()=>{const a=document.activeElement;return !!(a&&/INPUT|SELECT|TEXTAREA/.test(a.tagName))};
const iname=x=>x.item=='gold'?'💰 金币（1手=1万）':x.item=='dia'?'💎 钻石':`🧩 ${fic(x.fam)}${fl(x.fam)} ${x.fno}号碎片`;
const cname=c=>c=='gold'?'金币':'💎';
const uname=x=>x.item=='gold'?'每手':x.item=='dia'?'每个':'每张';
async function lex(){const [a,b,c]=await Promise.all([sb.from('exchange_open').select('*'),sb.from('exchange_mine').select('*'),sb.from('exchange_recent').select('*')]);
if(!a.error)EXO=a.data||[];if(!b.error)EXM=b.data||[];if(!c.error)EXR=c.data||[]}
const ft0=ft;ft=async function(){await ft0();if(tab=='e')await lex()};
const ld9=ld;ld=async function(){await ld9();if(me&&tab=='e'){await lex();if(!typing())R()}};
async function exCall(fn,args,ok){if(exBusy)return false;exBusy=true;try{await rp(fn,args,ok)}finally{exBusy=false}return true}
window.exTab=t=>{exT=t;R()};
window.exFil=f2=>{exF=f2;R()};
window.exSet=(k,v)=>{exSel[k]=v;if(k=='item'){exSel.cur=v=='gold'?'dia':v=='dia'?'gold':exSel.cur}R()};
window.exPrev=()=>{const q=Math.floor(+exSel.qty)||0,p=Math.floor(+exSel.price)||0,t=q*p,el=$('exTot'),cur=exSel.item=='gold'?'dia':exSel.item=='dia'?'gold':exSel.cur;if(el)el.textContent=t?`总价 ${f(t)} ${cname(cur)}，成交后你实得 ${f(t-Math.floor(t*.02))}（扣2%手续费）`:'填写数量和单价后显示总价'};
window.exList=()=>{const s=exSel,q=Math.floor(+s.qty),p=Math.floor(+s.price),cur=s.item=='gold'?'dia':s.item=='dia'?'gold':s.cur;
if(!(q>=1))return msg('请输入数量');if(!(p>=1))return msg('请输入单价');if(p>1e11||q>1e6)return msg('数量或价格太大');
if(s.item=='frag'&&own(s.fam,s.fno)<q)return msg('碎片数量不足');
if(s.item=='dia'&&me.diamonds<q)return msg('钻石不足');
if(s.item=='gold'&&me.cash<q*1e4)return msg('金币不足（1手=1万金币）');
exCall('ex_list',{p_item:s.item,p_fam:s.item=='frag'?s.fam:null,p_fno:s.item=='frag'?s.fno:null,p_qty:q,p_price:p,p_cur:cur},'挂单成功').then(ok=>{if(ok){exSel.qty='';exSel.price='';exT='m';R()}})};
window.exCancel=id=>exCall('ex_cancel',{p_id:id},'已撤单');
// 购买弹窗
window.exOpen=id=>{const x=EXO.find(l=>l.id==id);if(!x)return msg('这个挂单已经结束了');exB={id,q:1};exDraw()};
window.exX=()=>{exB=null;$('exs').style.display='none'};
window.exQ=q=>{const x=EXO.find(l=>l.id==exB.id);if(!x)return exX();exB.q=Math.max(1,Math.min(x.qty,Math.floor(+q)||1));exDraw()};
function exDraw(){const x=EXO.find(l=>l.id==(exB||{}).id),b=$('exs');if(!x){exX();return}
const tot=exB.q*x.price,have=x.cur=='gold'?me.cash:me.diamonds,ok=have>=tot,mine=x.seller==me.username;
b.style.display='flex';b.innerHTML=`<div class=sheet><div class=r><b style="flex:1">${iname(x)}</b><button onclick=exX() style="flex:none;background:#8886">✕</button></div><p class=m>卖家 ${esc(x.seller)} · 剩余 ${f(x.qty)} · ${uname(x)} ${f(x.price)} ${cname(x.cur)}</p>
<div class=r><button onclick="exQ(${exB.q-1})">−</button><input id=exq type=number min=1 max=${x.qty} value="${exB.q}" onchange="exQ(this.value)"><button onclick="exQ(${exB.q+1})">+</button><button class=off onclick="exQ(${x.qty})">最大</button></div>
<p><b>总价 ${f(tot)} ${cname(x.cur)}</b> <span class=m>你有 ${f(have)}</span></p>
<button class="${ok&&!mine?'bu':'off'}" style="width:100%" ${ok&&!mine?'':'disabled'} onclick="exGo()">${mine?'不能买自己的':ok?'确认购买':(x.cur=='gold'?'金币不足':'钻石不足')}</button></div>`}
window.exGo=async()=>{if(!exB)return;const id=exB.id,q=exB.q,r=await exCall('ex_buy',{p_id:id,p_qty:q},'购买成功');if(r)exX()};
function listRows(arr){return arr.map(x=>`<div class=xrow><div><b>${iname(x)}</b><br><span class=m>${esc(x.seller||'')} · 剩 ${f(x.qty)} · ${uname(x)} <b>${f(x.price)} ${cname(x.cur)}</b></span></div>${x.seller==me.username?'<span class=m>我的</span>':`<button style="flex:none;margin:0" onclick="exOpen(${x.id})">购买</button>`}</div>`).join('')}
V.e=()=>{const sub=[['b','🛒 市场'],['s','🏷️ 我要卖'],['m','📋 我的挂单'],['r','🧾 成交']];
let body='';
if(exT=='b'){const fl2=[['all','全部'],['frag','🧩碎片'],['dia','💎钻石'],['gold','💰金币']],arr=EXO.filter(x=>exF=='all'||x.item==exF).slice().sort((a,b)=>a.item<b.item?-1:a.item>b.item?1:(a.fam||'')<(b.fam||'')?-1:(a.fam||'')>(b.fam||'')?1:(a.fno||0)-(b.fno||0)||a.price-b.price);
body=`<div class=c><div style="display:flex;flex-wrap:wrap">${fl2.map(([k,n])=>`<button class="chip ${exF==k?'on':'off'}" onclick="exFil('${k}')">${n}</button>`).join('')}</div>${listRows(arr)||'<p class=m>暂时没有挂单，去「我要卖」发布第一个吧</p>'}</div>`}
else if(exT=='s'){const s=exSel,cur=s.item=='gold'?'dia':s.item=='dia'?'gold':s.cur,ownN=s.item=='frag'?own(s.fam,s.fno):s.item=='dia'?me.diamonds:Math.floor(me.cash/1e4);
body=`<div class=c><b>发布挂单</b><p class=m>挂单后物品会先托管，成交前可随时撤单退回。成交时你收入的 2% 作为手续费。最多同时挂 20 个单。</p>
<div style="display:flex;flex-wrap:wrap">${[['frag','🧩 碎片'],['dia','💎 钻石'],['gold','💰 金币']].map(([k,n])=>`<button class="chip ${s.item==k?'on':'off'}" onclick="exSet('item','${k}')">${n}</button>`).join('')}</div>
${s.item=='frag'?`<select onchange="exSet('fam',this.value)" style="width:100%;padding:9px;border-radius:8px;margin:4px 0">${FAMS.map(fm=>`<option value="${fm}" ${fm==s.fam?'selected':''}>${fic(fm)} ${fl(fm)}</option>`).join('')}</select><div style="display:flex;flex-wrap:wrap">${[1,2,3].map(i=>`<button class="chip ${s.fno==i?'on':'off'}" onclick="exSet('fno',${i})">${i}号 ×${own(s.fam,i)}</button>`).join('')}</div>`:''}
<p class=m>你可卖：${f(ownN)} ${s.item=='gold'?'手（1手=10,000金币）':s.item=='dia'?'个钻石':'张'}</p>
<input id=exq type=number inputmode=numeric min=1 placeholder="数量${s.item=='gold'?'（手）':''}" value="${esc(s.qty)}" oninput="exSel.qty=this.value;exPrev()">
<input id=exp type=number inputmode=numeric min=1 placeholder="单价（${uname({item:s.item})}多少${cname(cur)}）" value="${esc(s.price)}" oninput="exSel.price=this.value;exPrev()">
${s.item=='frag'?`<div style="display:flex;flex-wrap:wrap"><span class=m style="margin-right:8px;align-self:center">收款方式</span>${[['gold','金币'],['dia','💎钻石']].map(([k,n])=>`<button class="chip ${s.cur==k?'on':'off'}" onclick="exSet('cur','${k}')">${n}</button>`).join('')}</div>`:`<p class=m>${s.item=='gold'?'金币只能换钻石':'钻石只能换金币'}</p>`}
<p id=exTot class=m>填写数量和单价后显示总价</p><button class=bu style="width:100%" onclick="exList()">发布挂单</button></div>`}
else if(exT=='m'){body=`<div class=c><b>我的挂单</b>${EXM.map(x=>`<div class=xrow><div><b>${iname(x)}</b><br><span class=m>${x.status=='open'?'剩 '+f(x.qty):x.status=='sold'?'✅ 已售完':'已撤单'} · ${uname(x)} ${f(x.price)} ${cname(x.cur)}</span></div>${x.status=='open'?`<button class=off style="flex:none;margin:0" onclick="exCancel(${x.id})">撤单</button>`:''}</div>`).join('')||'<p class=m>你还没有挂单</p>'}</div>`}
else{body=`<div class=c><b>最近成交</b>${EXR.map(x=>`<div class=xrow><div><b>${iname(x)}</b> ×${f(x.qty)}<br><span class=m>${uname(x)} ${f(x.price)} ${cname(x.cur)} · ${tm(x.created_at)}</span></div>${x.bought?'<span class=u>买入</span>':x.sold?'<span class=d>卖出</span>':''}</div>`).join('')||'<p class=m>暂无成交</p>'}</div>`}
return `<div class=c><b>🔄 交易所</b> <span class=m>💵 $${f(me.cash)} · 💎 ${f(me.diamonds)}</span><div style="display:flex;flex-wrap:wrap;margin-top:6px">${sub.map(([k,n])=>`<button class="chip ${exT==k?'on':'off'}" onclick="exTab('${k}')">${n}</button>`).join('')}</div></div>`+body};
// ---------- 排行榜：显示VIP等级，点击玩家查看家园和VIP ----------
const bOld=V.b;
V.b=()=>{const L=bd=='w'?WK:GL,vm={};L.forEach(x=>{if(x.vip!=null)vm[x.username]=+x.vip});
return bOld().replace(/onclick="home\('([^']*)'\)">(<td>[^<]*<td>)([^<]*)/g,(m,n,mid,txt)=>{const l=vm[n],rest=txt.startsWith(n)?txt.slice(n.length):'';return `onclick="home('${n}')">${mid}${n} ${l==null?'':`<span style="font-size:11px;padding:1px 7px;border-radius:9px;background:var(--ac);color:#fff;white-space:nowrap">${vn(l)}</span>`}${rest}`}).replace('</table></div><div class=c><b>🎁','</table><p class=m>👆 点击玩家，查看 VIP 等级和他的家园</p></div><div class=c><b>🎁')};
// ---------- 交易面板：显示这笔交易对股价的影响 ----------
const TM0=TM;TM=function(full){TM0(full);const el=$('tinfo');if(!el||!(tq>0))return;const S=ST.find(a=>a.symbol==sel);if(!S||!S.total_shares)return;
const imp=Math.min(.08,2*tq/(S.total_shares*.7));el.textContent+=` · 预计推动股价 ${tmode?'+':'−'}${f(imp*100,2)}%`};
})();
