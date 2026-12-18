const db=supabase.createClient(URL_,KEY), admin=PAGE!="menu", barista=PAGE=="barista";
const $=id=>document.getElementById(id), esc=s=>String(s??"").replace(/[&<>"']/g,c=>"&#"+c.charCodeAt(0)+";");
const money=v=>Number(v).toFixed(3)+" ر.ع";
const when=t=>new Date(t).toLocaleString("ar-OM",{timeZone:"Asia/Muscat",weekday:"long",hour:"2-digit",minute:"2-digit"});
const DAYS=["الأحد","الاثنين","الثلاثاء","الأربعاء","الخميس","الجمعة","السبت"];
let P=[],S,shop={},orders=[],cart={},form={name:"",phone:"",service:"",note:""},tab="orders",ctx;
const off=p=>p.off_until&&new Date(p.off_until)>new Date();
async function q(r){const{data,error}=await r;if(error){alert(error.message);throw error}return data}
async function load(){
 [P,S,shop]=await Promise.all([q(db.from("products").select().order("id")),q(db.from("settings").select().single()),q(db.rpc("shop_status"))]);
 $("st").innerHTML=shop.open?"<b>OPEN مفتوح</b>":"<b>CLOSED مغلق</b>"+(shop.next?"<br>نفتح "+when(shop.next):"");
}
function menu(){
 let h="",cats=[...new Set(P.filter(p=>p.active).map(p=>p.cat))];
 for(const c of cats){h+=`<h2>${esc(c)}</h2>`;for(const p of P.filter(p=>p.cat==c&&p.active)){const n=cart[p.id]||0;
  h+=`<div class="r">${p.img?`<img src="${esc(p.img)}" alt="">`:""}<span>${esc(p.name)}<br><small>${money(p.price)}</small></span>${off(p)?"غير متوفر":`${n?`<button data-a="dec" data-i="${p.id}">−</button><b>${n}</b>`:""}<button data-a="inc" data-i="${p.id}">+</button>`}</div>`}}
 const L=P.filter(p=>cart[p.id]&&p.active&&!off(p)),t=L.reduce((s,p)=>s+p.price*cart[p.id],0);
 if(!S.services.includes(form.service))form.service=S.services[0];
 h+=`<div class="box"><b>السلة</b>${L.map(p=>`<div>${cart[p.id]} × ${esc(p.name)}</div>`).join("")}
 <input class="w" data-f="name" placeholder="الاسم أو رقم الطاولة" value="${esc(form.name)}"><input class="w" data-f="phone" type="tel" placeholder="الهاتف (للتوصيل)" value="${esc(form.phone)}">
 <select class="w" data-f="service">${S.services.map(s=>`<option ${s==form.service?"selected":""}>${esc(s)}</option>`).join("")}</select>
 <input class="w" data-f="note" placeholder="ملاحظات / العنوان للتوصيل" value="${esc(form.note)}"><button class="w" data-a="send" ${shop.open&&L.length?"":"disabled"}>تأكيد الطلب: ${money(t)}</button></div>`;
 $("app").innerHTML=h;
}
function panel(){
 let h=(barista?["orders:الطلبات"]:["orders:الطلبات","products:المنتجات","hours:الدوام"]).map(x=>{const[k,v]=x.split(":");return`<button data-a="tab" data-i="${k}">${v}</button>`}).join(" ")+` <button data-a="snd">${ctx?"الصوت يعمل":"تشغيل الصوت"}</button> <button data-a="out">خروج</button>`;
 if(tab=="orders"){
  const today=d=>new Date(d).toLocaleDateString("en-CA",{timeZone:"Asia/Muscat"});
  const sales=orders.filter(o=>o.status=="done"&&today(o.created_at)==today(Date.now())).reduce((s,o)=>s+ +o.total,0);
  h+=(barista?"":`<p>مبيعات اليوم: <b>${money(sales)}</b></p>`)+orders.map(o=>`<div class="box ${o.status=="new"?"new":""}"><b>#${o.id} ${esc(o.name)}</b> (${esc(o.service)}) ${esc(o.phone)}<br>${o.items.map(i=>i.qty+" × "+esc(i.name)).join("<br>")}<br>${esc(o.note)}<br>${money(o.total)}<br><small>وصل ${when(o.created_at)}${o.ready_at?"، جهز "+when(o.ready_at):""}</small><br>${o.status=="new"?`<button data-a="got" data-i="${o.id}">استلمت</button> ${barista?"":`<button data-a="no" data-i="${o.id}">إلغاء</button>`}`:o.status=="making"?`<button data-a="done" data-i="${o.id}">جاهز</button>`:o.status=="done"?"مكتمل":"ملغي"}</div>`).join("");
 }
 if(tab=="products"){
  h+=`<div class="box"><b>صنف جديد</b><input class="w" id="nc" placeholder="التصنيف"><input class="w" id="nn" placeholder="الاسم"><input class="w" id="np" type="number" step="0.1" placeholder="السعر"><button data-a="add">إضافة</button></div>`+
  P.map(p=>`<div class="r"><span>${esc(p.name)}<br><small>${esc(p.cat)}، ${money(p.price)}${off(p)?"، موقوف":""}${p.active?"":"، مخفي"}</small></span>
  <button data-a="edit" data-i="${p.id}">تعديل</button><select data-off="${p.id}"><option value="">التوفر</option><option value="0">متوفر</option><option value="1">موقوف ساعة</option><option value="3">موقوف 3 ساعات</option><option value="24">موقوف 24 ساعة</option><option value="x">لين أرجعه</option></select><button data-a="del" data-i="${p.id}">حذف</button><label>صورة <input type="file" accept="image/*" data-img="${p.id}"></label></div>`).join("");
 }
 if(tab=="hours"){
  h+=DAYS.map((d,i)=>{const x=S.days[i];return`<div class="r"><span>${d}</span><input type="time" id="o${i}" value="${x.o}"><input type="time" id="c${i}" value="${x.c}"><label><input type="checkbox" id="f${i}" ${x.off?"checked":""}> إجازة</label></div>`}).join("")+
  `<p><button data-a="hours">حفظ الدوام</button></p><p><button data-a="close">إغلاق يدوي</button> <button data-a="temp">إغلاق ساعة</button> <button data-a="open">إعادة الفتح</button></p>
  <p>الخدمات: ${["Dine In","Takeaway","Delivery"].map(s=>`<label><input type="checkbox" data-s="${s}" ${S.services.includes(s)?"checked":""}> ${s}</label>`).join(" ")}</p>`;
 }
 $("app").innerHTML=h;
}
function login(){$("app").innerHTML=`<h2>دخول المدير</h2><input class="w" id="em" type="email" placeholder="البريد"><input class="w" id="pw" type="password" placeholder="كلمة السر"><button data-a="in">دخول</button>`}
async function getOrders(){orders=await q(db.from("orders").select().order("id",{ascending:false}).limit(200))}
async function refresh(){await load();if(!admin)return menu();const{data}=await db.auth.getSession();if(!data.session)return login();await getOrders();panel()}
function beep(){[0,.25,.5].forEach(d=>{const o=ctx.createOscillator(),s=ctx.currentTime+d;o.type="square";o.frequency.value=988;o.connect(ctx.destination);o.start(s);o.stop(s+.15)})}
const upd=(t,v,id)=>q(db.from(t).update(v).eq("id",id));
document.onclick=async e=>{const b=e.target.closest("button[data-a]");if(!b)return;const{a,i}=b.dataset,p=P.find(x=>x.id==i);
 if(a=="inc"){cart[i]=Math.min((cart[i]||0)+1,20);return menu()}
 if(a=="dec"){if(!--cart[i])delete cart[i];return menu()}
 if(a=="send"){b.disabled=true;const items=P.filter(x=>cart[x.id]&&x.active&&!off(x)).map(x=>({id:x.id,qty:cart[x.id]}));
  try{const n=await q(db.rpc("place_order",{p_name:form.name,p_phone:form.phone,p_service:form.service,p_note:form.note,p_items:items}));cart={};alert("وصل طلبك رقم "+n)}finally{await refresh()}return}
 if(a=="in"){await q(db.auth.signInWithPassword({email:$("em").value,password:$("pw").value}))}
 if(a=="out")await db.auth.signOut();
 if(a=="tab")tab=i;
 if(a=="snd"){ctx=ctx||new AudioContext();await ctx.resume();beep()}
 if(a=="got")await q(db.rpc("set_status",{p_id:i,p_status:"making"}));
 if(a=="done")await q(db.rpc("set_status",{p_id:i,p_status:"done"}));
 if(a=="no"&&confirm("إلغاء الطلب؟"))await upd("orders",{status:"cancelled"},i);
 if(a=="add")await q(db.from("products").insert({cat:$("nc").value.trim(),name:$("nn").value.trim(),price:$("np").value}));
 if(a=="edit"){const n=prompt("الاسم",p.name);if(n===null)return;const c=prompt("التصنيف",p.cat);if(c===null)return;const pr=prompt("السعر",p.price);if(pr===null)return;await upd("products",{name:n,cat:c,price:pr},i)}
 if(a=="del"&&confirm("حذف "+p.name+"؟"))await q(db.from("products").delete().eq("id",i));
 if(a=="hours")await upd("settings",{days:Object.fromEntries(DAYS.map((_,d)=>[d,{o:$("o"+d).value,c:$("c"+d).value,off:$("f"+d).checked}]))},1);
 if(a=="close")await upd("settings",{closed:true},1);
 if(a=="temp")await upd("settings",{closed_until:new Date(Date.now()+36e5).toISOString()},1);
 if(a=="open")await upd("settings",{closed:false,closed_until:null},1);
 await refresh()};
document.oninput=e=>{const f=e.target.dataset.f;if(f)form[f]=e.target.value};
document.onchange=async e=>{const t=e.target,d=t.dataset;
 if(d.off&&t.value){const v=t.value;await upd("products",{off_until:v=="x"?"2099-01-01":v=="0"?null:new Date(Date.now()+v*36e5).toISOString()},d.off)}
 else if(d.img&&t.files[0]){const f=t.files[0],path=d.img+"-"+Date.now();await q(db.storage.from("img").upload(path,f));await upd("products",{img:db.storage.from("img").getPublicUrl(path).data.publicUrl},d.img)}
 else if(d.s)await upd("settings",{services:[...document.querySelectorAll("[data-s]:checked")].map(x=>x.dataset.s)},1);
 else return;
 await refresh()};
setInterval(async()=>{const typing=/INPUT|SELECT/.test(document.activeElement.tagName);
 if(admin){if(!$("em")){await getOrders();if(tab=="orders"&&!typing)panel();if(ctx&&orders.some(o=>o.status=="new"))beep()}}
 else if(!typing){await load();menu()}},5000);
refresh();
