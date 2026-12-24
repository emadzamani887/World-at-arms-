(()=>{
const items=[
{key:"uranium",name:"اورانیوم",price:1752240,delta:"۰/۱۳٪",type:"resource",group:"منابع",desc:"منبع کمیاب و گران‌قیمت"},
{key:"iron",name:"آهن",price:317070,delta:"۰/۳۵٪",type:"resource",group:"منابع",desc:"ساخت‌وساز و تولید"},
{key:"oil",name:"نفت",price:204550,delta:"۰/۱٪",type:"resource",group:"منابع",desc:"انرژی و سوخت"},
{key:"food",name:"غذا",price:74890,delta:"۰/۲۵٪",type:"resource",group:"منابع",desc:"مصرف و نگهداری کشور"},
{key:"infantry",name:"پیاده‌نظام",price:25000,type:"unit",group:"نیروی زمینی"},
{key:"tank",name:"تانک",price:150000,type:"unit",group:"نیروی زمینی"},
{key:"artillery",name:"توپخانه",price:95000,type:"unit",group:"نیروی زمینی"},
{key:"air_defense",name:"پدافند",price:600000,type:"unit",group:"نیروی زمینی"},
{key:"naval_ship",name:"ناو دریایی",price:250000,type:"unit",group:"نیروی دریایی"},
{key:"submarine",name:"زیردریایی",price:200000,type:"unit",group:"نیروی دریایی"},
{key:"transport",name:"ناو ترابری",price:350000,type:"unit",group:"نیروی دریایی"},
{key:"aircraft_carrier",name:"ناو هواپیمابر",price:800000,type:"unit",group:"نیروی دریایی"},
{key:"fighter",name:"جنگنده",price:350000,type:"unit",group:"نیروی هوایی"},
{key:"bomber",name:"بمب‌افکن",price:500000,type:"unit",group:"نیروی هوایی"},
{key:"tanker",name:"هواپیمای سوخت‌رسان",price:400000,type:"unit",group:"نیروی هوایی"},
{key:"cruise_missile",name:"موشک کروز",price:700000,type:"unit",group:"موشکی"},
{key:"ballistic_missile",name:"موشک بالستیک",price:1500000,type:"unit",group:"موشکی"},
{key:"icbm",name:"موشک قاره‌پیما",price:2500000,type:"unit",group:"موشکی"}
];
const drawings={
uranium:'<ellipse cx="32" cy="32" rx="22" ry="8"/><ellipse cx="32" cy="32" rx="22" ry="8" transform="rotate(60 32 32)"/><ellipse cx="32" cy="32" rx="22" ry="8" transform="rotate(120 32 32)"/><circle cx="32" cy="32" r="3" fill="currentColor"/>',
iron:'<path d="M12 25h40l-5 23H17z"/><path d="M12 25l8-9h24l8 9"/><path d="M20 16l5 9m14-9-5 9"/>',
oil:'<path d="M32 8C27 18 17 29 17 40a15 15 0 0 0 30 0C47 29 37 18 32 8Z"/><path d="M25 42a7 7 0 0 0 7 7"/>',
food:'<path d="M31 55c2-13 2-27 0-43"/><path d="M30 43c-9 0-13-5-14-12 8 0 13 4 14 12Zm1-10c8-1 13-6 13-13-8 1-12 5-13 13Zm-1-8c-7-1-11-5-12-11 7 0 11 4 12 11Zm2-5c7-1 10-5 10-11-6 1-9 4-10 11Z"/>',
infantry:'<path d="M13 38a19 19 0 0 1 38 0"/><path d="M10 40h44l-4 5H14z"/><path d="M23 20c4-3 14-3 18 0"/>',
tank:'<rect x="10" y="39" width="44" height="13" rx="6"/><path d="M15 38l5-12h24l7 12z"/><path d="M25 25v-7h14v7m0-4h14"/>',
artillery:'<circle cx="24" cy="43" r="9"/><path d="M24 34l22-22 4 4-18 20"/><path d="M35 23l-5-5m10 1 6 6M13 52h31"/>',
air_defense:'<path d="M32 8 51 15v14c0 12-8 21-19 27C21 50 13 41 13 29V15z"/><path d="m23 32 6 6 13-14"/>',
naval_ship:'<path d="M8 39h48l-8 12H18z"/><path d="M17 37V26h17v11m-12-11v-8h8v8m13 13V22h7v15"/><path d="M8 55h48"/>',
submarine:'<path d="M9 39c7-10 37-10 46 0-8 13-39 13-46 0Z"/><path d="M28 29v-9h8v9m-4-9v-5"/><circle cx="20" cy="41" r="2"/>',
transport:'<path d="M7 40h50l-8 12H17z"/><path d="M17 38V28h10v10m3 0V22h10v16m3 0V27h7v11"/><path d="M7 55h50"/>',
aircraft_carrier:'<path d="M6 39h52l-9 13H16z"/><path d="M13 36h38M38 35V20h8v15m-4-15v-5m-8 22V28h-9v7"/><path d="M11 56h42"/>',
fighter:'<path d="m32 7 5 18 17 11v6l-17-4-3 18h-4l-3-18-17 4v-6l17-11z"/><path d="M25 28h14"/>',
bomber:'<path d="m32 9 4 15 22 12v7l-22-5-2 17h-4l-2-17-22 5v-7l22-12z"/><path d="M18 34v7m28-7v7M27 24h10"/>',
tanker:'<path d="M32 7C26 19 17 28 17 40a15 15 0 0 0 30 0C47 28 38 19 32 7Z"/><path d="M25 42c1 4 4 6 7 6"/>',
cruise_missile:'<path d="M6 32 45 26 58 32 45 38 6 32Z"/><path d="m22 29-8-11 16 10m-8 8-8 11 16-10"/><path d="m39 27 5-9 3 8m-8 11 5 9 3-8"/>',
ballistic_missile:'<path d="M32 7c-8 10-11 21-11 37h22c0-16-3-27-11-37Z"/><path d="m21 35-8 12v-8l8-9m22 5 8 12v-8l-8-9M26 44v7h12v-7"/><circle cx="32" cy="27" r="4"/>',
icbm:'<path d="M32 6c-9 11-13 24-13 39h26C45 30 41 17 32 6Z"/><path d="m19 37-8 14v-9l8-10m26 5 8 14v-9l-8-10M26 45v8h12v-8"/><circle cx="32" cy="25" r="4"/>'
};
const $=id=>document.getElementById(id),money=n=>"$"+Number(n||0).toLocaleString("en-US"),fa=n=>Number(n||0).toLocaleString("fa-IR");
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const getGameState=()=>window.state&&typeof window.state==="object"?window.state:null;
let selected=items[0],side="buy",pct=0,book="sell",scope="resource",itemPanelOpen=false,orders=[],trades=[],unitInventory=[];
function iconSVG(key){return '<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">'+(drawings[key]||drawings.iron)+'</svg>';}
function sparkSVG(key){
const paths={uranium:"M3 25 C17 42 23 5 39 15 S64 42 78 21 S98 13 107 29",iron:"M3 23 C17 39 25 36 38 16 S57 2 70 17 S91 34 107 12",oil:"M3 16 C16 0 27 3 39 27 S62 39 75 28 S94 14 107 22",food:"M3 15 C17 35 25 37 38 18 S57 2 69 20 S91 35 107 19"};
return '<svg class="market-spark" viewBox="0 0 110 44" preserveAspectRatio="none" aria-hidden="true"><path d="'+(paths[key]||paths.uranium)+'"/></svg>';
}
function ensure(){
if($("marketPage"))return;
const st=document.createElement("style");
st.textContent=[
"#marketPage{background:#08050f!important;color:#f5efff!important;padding:10px 8px 112px!important;max-width:760px;margin:0 auto!important;min-height:100vh}",
"#marketPage .mp{padding:14px;margin:12px 0;border:1px solid rgba(167,124,201,.24);border-radius:22px;background:linear-gradient(145deg,#1c1228,#120b1c);box-shadow:0 9px 24px rgba(0,0,0,.2),inset 0 1px rgba(255,255,255,.035)}",
"#marketPage .market-top{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:78px;padding:12px 15px}",
"#marketPage .market-balance{direction:ltr;text-align:left;color:#c49aff;font-size:23px;font-weight:900;white-space:nowrap}",
"#marketPage .market-brand{display:flex;align-items:center;gap:10px;min-width:0}",
"#marketPage .market-brand-copy{text-align:right}",
"#marketPage .market-brand-copy b{display:block;color:#f7efff;font-size:19px;font-weight:900}",
"#marketPage .market-brand-copy small{display:block;color:#aa9ab8;font-size:11px;margin-top:3px}",
"#marketPage .market-globe{width:42px;height:42px;display:grid;place-items:center;border-radius:13px;background:#102d3c;border:1px solid #197b92;color:#44d7e9;flex:0 0 auto}",
"#marketPage .market-globe svg{width:24px;height:24px}",
"#marketPage button{font-family:inherit;color:#eee;background:#21152f;border:1px solid #49365c;border-radius:14px;padding:10px;font-weight:800}",
"#marketPage .active{border-color:#b17be8!important;background:linear-gradient(135deg,#673c99,#48296e)!important;color:#fff!important;box-shadow:0 5px 15px rgba(107,62,151,.2)}",
"#marketPage .tabs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px;margin:13px 0}",
"#marketPage .tabs button{min-height:48px;border-radius:17px;font-size:13px;color:#bbaaca;background:#1a1125;border-color:#352640}",
"#marketPage .scope-switch{display:flex;justify-content:flex-start;gap:8px;margin:4px 0 12px;direction:rtl}",
"#marketPage .scope-switch button{min-width:88px;padding:9px 16px;border-radius:22px;background:#100b17;border:1px solid #49365c;color:#bcaacb;font-size:13px}",
"#marketPage .scope-switch button.active{background:#30203f!important;border-color:#9670b7!important;color:#f8ecff!important;box-shadow:none}",
"#marketPage .market-list-head{padding:3px 4px 11px;text-align:right}",
"#marketPage .market-list-head b{display:block;color:#f6edff;font-size:16px}",
"#marketPage .market-list-head small{display:block;color:#a89bb4;font-size:11px;line-height:1.9;margin-top:4px}",
"#marketPage .items{display:grid;gap:9px}",
"#marketPage .market-category{display:flex;align-items:center;gap:12px;padding:13px 4px 7px;margin-top:3px;color:#d9b7fa;font-size:15px;font-weight:900}",
"#marketPage .market-category:before{content:'';width:5px;height:22px;border-radius:8px;background:#c99aff;order:2}",
"#marketPage .market-category:after{content:'';height:1px;background:linear-gradient(90deg,transparent,#52415f);flex:1;order:1}",
"#marketPage .market-item{display:grid;grid-template-columns:62px minmax(0,1fr) minmax(116px,.95fr) 12px;align-items:center;gap:9px;width:100%;min-height:94px;padding:11px 12px!important;border-radius:23px!important;text-align:right!important;direction:rtl;background:linear-gradient(145deg,#1c1228,#130c1d)!important;border:1px solid rgba(172,135,202,.22)!important;box-shadow:0 7px 17px rgba(0,0,0,.18),inset 0 1px rgba(255,255,255,.035);transition:border-color .15s,transform .15s}",
"#marketPage .market-item:active{transform:scale(.99)}",
"#marketPage .market-item.is-selected{border-color:#9c70c7!important;box-shadow:0 0 0 1px rgba(178,132,227,.13),0 7px 20px rgba(0,0,0,.2)}",
"#marketPage .item-visual{grid-column:1;width:62px;height:62px;display:grid;place-items:center;border-radius:19px;background:linear-gradient(145deg,#362149,#241432);border:1px solid rgba(183,139,220,.3);color:#d5b2fb;box-shadow:inset 0 1px rgba(255,255,255,.08)}",
"#marketPage .item-visual svg{width:43px;height:43px;filter:drop-shadow(0 1px 2px rgba(205,167,255,.16))}",
"#marketPage .item-copy{grid-column:2;min-width:0;text-align:right}",
"#marketPage .item-copy b{display:block;color:#faf5ff;font-size:15px;font-weight:900;line-height:1.5;overflow-wrap:anywhere}",
"#marketPage .item-copy small{display:block;color:#a99bb8;font-size:11px;line-height:1.8;margin-top:3px;white-space:normal}",
"#marketPage .item-price{grid-column:3;min-width:0;direction:ltr;text-align:left;align-self:center}",
"#marketPage .item-price strong{display:block;color:#fff;font-size:17px;font-weight:900;white-space:nowrap;letter-spacing:-.3px}",
"#marketPage .item-price small{display:block;color:#a99bb8;font-size:10px;line-height:1.7;margin-top:3px;direction:rtl;text-align:left;white-space:nowrap}",
"#marketPage .market-spark{display:block;width:100%;max-width:108px;height:34px;margin:1px 0 0 auto;overflow:visible}",
"#marketPage .market-spark path{fill:none;stroke:#e8799c;stroke-width:3;stroke-linecap:round;stroke-linejoin:round}",
"#marketPage .item-change{display:block;color:#e88aa7!important;font-size:10px!important;direction:rtl;text-align:left}",
"#marketPage .item-chevron{grid-column:4;color:#bd8be8;font-size:25px;font-weight:500;line-height:1;justify-self:center}",
"#marketPage .order-panel[hidden]{display:none!important}",
"#marketPage .order-panel{margin-top:14px}",
"#marketPage .order-panel[hidden]{display:none!important}",
"#marketPage .order-panel{position:fixed;z-index:10020;top:50%;left:50%;transform:translate(-50%,-50%);width:min(560px,calc(100vw - 24px));max-height: min(86dvh,760px);overflow-y:auto;overscroll-behavior:contain;box-sizing:border-box;margin:0!important;border:1px solid rgba(193,151,232,.55);box-shadow:0 22px 70px rgba(0,0,0,.62),0 0 0 1px rgba(255,255,255,.04) inset}",
"#marketPage #marketBackdrop{position:fixed;inset:0;z-index:10019;background:rgba(5,3,10,.78);backdrop-filter:blur(5px)}",
"#marketPage .panel-head{display:flex;align-items:center;justify-content:space-between;gap:8px}",
"#marketPage .panel-head>b{font-size:15px;color:#f2e8fb}",
"#marketPage .panel-head button{padding:5px 10px;font-size:11px;color:#bba9ca}",
"#marketPage .side,#marketPage .books{display:grid;grid-template-columns:1fr 1fr;gap:7px;margin-top:11px}",
"#marketPage .side button,#marketPage .books button{border-radius:14px}",
"#marketPage label{display:block;margin:12px 0 6px;color:#c5b5d4;font-size:12px}",
"#marketPage input{box-sizing:border-box;width:100%;padding:13px;border-radius:12px;background:#100a18;color:white;border:1px solid #49365c}",
"#marketPage input[type=range]{accent-color:#b17be8;padding:0}",
"#marketPage .quick{display:grid;grid-template-columns:repeat(4,1fr);gap:5px;margin:9px 0}",
"#marketPage .quick button{font-size:10px;padding:8px 2px}",
"#marketPage .summary{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:12px 0}",
"#marketPage .summary div{padding:11px;border-radius:13px;background:#30203f}",
"#marketPage .summary strong{display:block;direction:ltr;margin-top:5px;color:#fff}",
"#marketPage .submit{width:100%;background:#32c69d;color:#06251d;font-size:16px}",
"#marketPage .submit.sell{background:#c95c82;color:white}",
"#marketPage .order{padding:12px;margin:8px 0;border:1px solid #49365c;border-radius:15px;background:#170f23}",
"#marketPage .order .row{display:flex;justify-content:space-between;gap:8px}",
"#marketPage .order small,#marketPage small{color:#aa9ab9}",
"#marketPage .order button{width:100%;margin-top:8px}",
"#marketPage .empty{text-align:center;padding:22px;border:1px dashed #49365c;border-radius:14px;color:#a99ab8}",
"@media(max-width:380px){#marketPage .market-item{grid-template-columns:54px minmax(0,1fr) minmax(103px,.9fr) 10px;gap:7px;padding:10px!important;min-height:86px}#marketPage .item-visual{width:54px;height:54px;border-radius:16px}#marketPage .item-visual svg{width:38px;height:38px}#marketPage .item-copy b{font-size:13px}#marketPage .item-price strong{font-size:15px}#marketPage .market-brand-copy b{font-size:16px}}"
].join("");
document.head.appendChild(st);
const p=document.createElement("section");p.id="marketPage";p.className="page";
p.innerHTML='<div class="mp market-top"><div class="market-balance" id="marketCash">—</div><div class="market-brand"><div class="market-brand-copy"><b>بازار جهانی</b><small>بازار لحظه‌ای • معاملات کشورها</small></div><span class="market-globe"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 4 6 4 9s-1 6-4 9c-3-3-4-6-4-9s1-6 4-9Z"/></svg></span></div></div><div class="tabs"><button class="active" data-tab="market">بازار</button><button data-tab="mine">معاملات من</button><button data-tab="history">تاریخچه</button></div><div id="marketMain"><div class="scope-switch"><button class="active" data-scope="resource">منابع</button><button data-scope="unit">ارتش</button></div><div class="market-list-head"><b id="marketListTitle">بازار لحظه‌ای منابع</b><small id="marketListSubtitle">قیمت هر واحد با تغییر فصل، موجودی و تنش جهانی تغییر می‌کند.</small></div><div class="items" id="marketItems"></div><div id="marketBackdrop" hidden aria-hidden="true"></div><div class="mp order-panel" id="marketOrderPanel" hidden><div class="panel-head"><b id="marketSelectedName">ثبت سفارش</b><button type="button" data-close-details>بستن</button></div><div class="side"><button class="active" data-side="buy">🛒 خرید</button><button data-side="sell">◇ فروش</button></div><label id="qtyLabel">مقدار</label><input id="marketQty" type="number" min="1" value="1"><div class="quick"><button data-qty="100000">۱۰۰ هزار</button><button data-qty="500000">۵۰۰ هزار</button><button data-qty="1000000">۱ میلیون</button><button data-qty="max">حداکثر</button></div><label>قیمت پیشنهادی هر واحد</label><input id="marketRange" type="range" min="-30" max="30" value="0"><small id="pctLabel">قیمت بازار</small><div class="summary"><div><small>قیمت هر واحد</small><strong id="unitPrice">—</strong></div><div><small>ارزش کل سفارش</small><strong id="totalPrice">—</strong></div></div><button id="marketSubmit" class="submit">ثبت سفارش خرید</button><small>مبلغ سفارش خرید یا موجودی سفارش فروش تا زمان معامله یا لغو رزرو می‌شود.</small><div class="mp"><b>سفارش‌های این آیتم</b><div class="books"><button class="active" data-book="sell">فروشندگان</button><button data-book="buy">خریداران</button></div><div id="marketBook"></div></div></div></div><div id="marketMine" hidden></div><div id="marketHistory" hidden></div>';
document.body.insertBefore(p,document.getElementById("bottomNav")||null);
}
function setOrderPanel(open){itemPanelOpen=!!open;const panel=$("marketOrderPanel"),backdrop=$("marketBackdrop");if(panel)panel.hidden=!itemPanelOpen;if(backdrop)backdrop.hidden=!itemPanelOpen;document.body.style.overflow=itemPanelOpen?"hidden":"";}
function price(){return Math.max(1,Math.round(selected.price*(1+pct/100)));}
function stockCount(x){
if(x.type==="unit")return Number(unitInventory.find(v=>v.unit_key===x.key)?.quantity||0);
try{return Number((getCountryData()||{})[x.key]||0);}catch(e){return 0;}
}
function form(){
const q=Math.max(1,Math.floor(Number($("marketQty").value||1)));
$("qtyLabel").textContent="مقدار "+selected.name;
$("marketSelectedName").textContent=selected.name+" • ثبت سفارش";
$("pctLabel").textContent=pct===0?"قیمت بازار":pct+"٪";
$("unitPrice").textContent=money(price());
$("totalPrice").textContent=money(q*price());
$("marketSubmit").textContent="ثبت سفارش "+(side==="buy"?"خرید":"فروش");
$("marketSubmit").classList.toggle("sell",side==="sell");
const vals=selected.type==="unit"?[100,500,1000,"max"]:[100000,500000,1000000,"max"];
const labels=selected.type==="unit"?["۱۰۰ یگان","۵۰۰ یگان","۱۰۰۰ یگان","حداکثر"]:["۱۰۰ هزار","۵۰۰ هزار","۱ میلیون","حداکثر"];
document.querySelectorAll("#marketPage [data-qty]").forEach((b,i)=>{b.dataset.qty=vals[i];b.textContent=labels[i];});
}
async function call(action,extra={}){const gameState=getGameState();if(!gameState?.myCountry?.id)throw Error("کشور انتخاب‌شده پیدا نشد یا بازی هنوز آماده نشده است.");return postFunction("https://hgaliwladnrtfdkwbtzz.supabase.co/functions/v1/world-market",{initData:getTelegramInitData(),country_id:gameState.myCountry.id,action,...extra});}
function itemList(){
let last="";
const shown=items.filter(x=>scope==="resource"?x.type==="resource":x.type==="unit");
$("marketListTitle").textContent=scope==="resource"?"بازار لحظه‌ای منابع":"بازار لحظه‌ای ارتش";
$("marketListSubtitle").textContent=scope==="resource"?"قیمت هر واحد با تغییر فصل، موجودی و تنش جهانی تغییر می‌کند.":"قیمت یگان‌ها ثابت است؛ سفارش‌های خرید و فروش کشورها را مشاهده کنید.";
$("marketItems").innerHTML=shown.map(x=>{
let head="";
if(scope==="unit"&&x.group!==last)head='<div class="market-category">'+x.group+'</div>';
last=x.group;
const priceBlock=x.type==="resource"?'<div class="item-price"><strong>'+money(x.price)+'</strong>'+sparkSVG(x.key)+'<small class="item-change">'+x.delta+'</small></div>':'<div class="item-price"><strong>'+money(x.price)+'</strong><small>هر یگان / قیمت ثابت'+(orders.filter(o=>o.item_key===x.key).length?' • '+fa(orders.filter(o=>o.item_key===x.key).length)+' سفارش':'')+'</small><small>موجودی شما: '+fa(stockCount(x))+' عدد</small></div>';
return head+'<button class="market-item '+(itemPanelOpen&&x.key===selected.key?"is-selected":"")+'" data-item="'+x.key+'"><span class="item-visual">'+iconSVG(x.key)+'</span><span class="item-copy"><b>'+x.name+'</b><small>'+(x.type==="resource"?x.desc:"موجودی شما: "+fa(stockCount(x))+" عدد")+'</small></span>'+priceBlock+'<span class="item-chevron">›</span></button>';
}).join("");
document.querySelectorAll("#marketPage [data-scope]").forEach(b=>b.classList.toggle("active",b.dataset.scope===scope));
}
function orderHTML(o){const own=o.country_id===getGameState()?.myCountry?.id;return '<div class="order"><div class="row"><b>'+(o.flag_emoji||"🏳️")+' '+esc(o.country_name)+'</b><b style="direction:ltr">'+money(o.unit_price)+'</b></div><small>'+(o.side==="buy"?"خریدار":"فروشنده")+' • '+esc(o.item_name)+' • باقی‌مانده '+fa(o.quantity_remaining)+'</small>'+(own?'<button data-cancel="'+o.id+'">لغو و بازگشت وجه / موجودی</button>':'<button data-fill="'+o.id+'" data-max="'+o.quantity_remaining+'">'+(o.side==="sell"?"خرید از این کشور":"فروش به این کشور")+'</button>')+'</div>';}
function render(){
const gameState=getGameState(),countryId=gameState?.myCountry?.id;
const list=orders.filter(o=>o.item_key===selected.key&&o.side===book);
$("marketBook").innerHTML=list.length?list.map(orderHTML).join(""):'<div class="empty">هنوز سفارشی ثبت نشده است.</div>';
const mine=orders.filter(o=>o.country_id===countryId);
$("marketMine").innerHTML='<div class="mp"><b>سفارش‌های کشور شما</b>'+(mine.length?mine.map(orderHTML).join(""):'<div class="empty">سفارشی ندارید.</div>')+'</div>';
const hist=trades.filter(t=>t.buyer_country_id===countryId||t.seller_country_id===countryId);
$("marketHistory").innerHTML='<div class="mp"><b>معاملات انجام‌شده</b>'+(hist.length?hist.map(t=>'<div class="order"><b>'+esc(t.item_name)+' • '+fa(t.quantity)+'</b><small>خریدار: '+esc(t.buyer_name)+' | فروشنده: '+esc(t.seller_name)+' | '+money(t.total_price)+'</small></div>').join(""):'<div class="empty">معامله‌ای انجام نشده است.</div>')+'</div>';
document.querySelectorAll("#marketPage [data-book]").forEach(b=>b.classList.toggle("active",b.dataset.book===book));
itemList();
}
async function refresh(){
const gameState=getGameState();
if(!gameState?.myCountry?.id)throw Error("کشور انتخاب‌شده پیدا نشد یا بازی هنوز آماده نشده است.");
const d=await call("list");orders=d.orders||[];trades=d.trades||[];
try{unitInventory=await dbGet("country_units?select=unit_key,quantity&country_id=eq."+encodeURIComponent(gameState.myCountry.id));}catch(e){unitInventory=[];}
if(d.country?.balance!==undefined){gameState.myCountry={...gameState.myCountry,balance:d.country.balance};if(gameState.snapshot?.country)gameState.snapshot.country={...gameState.snapshot.country,balance:d.country.balance};}
$("marketCash").textContent=money(d.country?.balance??getCountryData().balance??0);
itemList();render();
}
function activeTab(){const t=document.querySelector("#marketPage [data-tab].active")?.dataset.tab||"market";$("marketMain").hidden=t!=="market";$("marketMine").hidden=t!=="mine";$("marketHistory").hidden=t!=="history";}
async function create(){
const q=Math.floor(Number($("marketQty").value)),p=price();
if(!Number.isSafeInteger(q)||q<1||q*p>Number.MAX_SAFE_INTEGER)throw Error("تعداد یا قیمت نامعتبر است.");
const d=await call("create",{side,item_type:selected.type,item_key:selected.key,quantity:q,unit_price:p});
if(!d.success)throw Error(d.error||"ثبت سفارش ناموفق بود.");
await refresh();alert("سفارش ثبت شد.");
}
async function cancel(id){
if(!confirm("سفارش لغو و مبلغ یا موجودی رزروشده بازگردانده شود؟"))return;
const d=await call("cancel",{order_id:id});
if(!d.success)throw Error(d.error||"لغو سفارش ناموفق بود.");
await refresh();
}
async function fill(id,max){
const raw=prompt("تعداد معامله؟ حداکثر "+fa(max),"1");
if(raw===null)return;
const q=Math.floor(Number(raw));
if(!Number.isSafeInteger(q)||q<1||q>Number(max))throw Error("تعداد نامعتبر است.");
const d=await call("fill",{order_id:id,quantity:q});
if(!d.success)throw Error(d.error||"معامله ناموفق بود.");
await refresh();alert("معامله انجام شد.");
}
function bind(){
ensure();const p=$("marketPage");
p.addEventListener("click",async e=>{
const x=e.target.closest("[data-item]");
if(x){selected=items.find(i=>i.key===x.dataset.item)||selected;setOrderPanel(true);itemList();form();render();return;}
const sc=e.target.closest("[data-scope]");
if(sc){scope=sc.dataset.scope;setOrderPanel(false);itemList();return;}
if(e.target.id==="marketBackdrop"){setOrderPanel(false);itemList();return;}
const close=e.target.closest("[data-close-details]");
if(close){setOrderPanel(false);itemList();return;}
const t=e.target.closest("[data-tab]");
if(t){p.querySelectorAll("[data-tab]").forEach(b=>b.classList.toggle("active",b===t));activeTab();return;}
const s=e.target.closest("[data-side]");
if(s){side=s.dataset.side;p.querySelectorAll("[data-side]").forEach(b=>b.classList.toggle("active",b===s));form();return;}
const q=e.target.closest("[data-qty]");
if(q){let n=Number(q.dataset.qty);if(q.dataset.qty==="max"){const c=getCountryData();n=side==="sell"?(selected.type==="unit"?Number(unitInventory.find(v=>v.unit_key===selected.key)?.quantity||1):Number(c[selected.key]||1)):Math.max(1,Math.floor(Number(c.balance||0)/price()));}$("marketQty").value=Math.max(1,n);form();return;}
const b=e.target.closest("[data-book]");
if(b){book=b.dataset.book;render();return;}
const c=e.target.closest("[data-cancel]");
if(c){try{await cancel(c.dataset.cancel);}catch(e){alert(e.message||String(e));}return;}
const f=e.target.closest("[data-fill]");
if(f){try{await fill(f.dataset.fill,f.dataset.max);}catch(e){alert(e.message||String(e));}}
});
$("marketQty").addEventListener("input",form);
$("marketRange").addEventListener("input",e=>{pct=Number(e.target.value);form();});
$("marketSubmit").addEventListener("click",async()=>{try{await create();}catch(e){alert(e.message||String(e));}});
const card=document.querySelector(".market-card-redesign");
if(card&&!card.dataset.marketBound){card.dataset.marketBound="1";card.addEventListener("click",e=>{e.preventDefault();e.stopImmediatePropagation();showPage("marketPage");refresh().catch(e=>$("marketBook").innerHTML='<div class="empty">'+esc(e.message||String(e))+'</div>');},{capture:true});card.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();showPage("marketPage");refresh().catch(e=>alert(e.message||String(e)));}},{capture:true});}
form();itemList();
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",bind,{once:true});else bind();
window.addEventListener("focus",()=>{if(window.state?.currentView==="marketPage")refresh().catch(()=>{});});
})();