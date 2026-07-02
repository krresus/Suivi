'use strict';

/* ============ Stockage ============ */
const DB_KEY = 'scam_suivi_data_v1';
const ZONES = ['Vitrine','Zone caisse','Linéaires','Cabines','Réserve','Autre'];

const seed = {
  chantiers: [
    { id:'c1', name:'Boutique Rivoli', loc:'Prêt-à-porter · Paris 1er', next:'Visite 09/07',
      zones:[{n:'Vitrine',items:'Podium, gondole vitrine',pct:100},{n:'Zone caisse',items:'Comptoir, meuble arrière',pct:80},{n:'Linéaires',items:'12 gondoles murales',pct:55},{n:'Cabines',items:'4 cabines, banquette',pct:30},{n:'Réserve',items:'Rayonnage stock',pct:0}],
      reserves:[{id:'r1',t:'Gondole vitrine rayée',z:'Vitrine',crit:'bloquant',note:'À reprendre avant ouverture',photo:null},{id:'r2',t:'Éclairage LED comptoir manquant',z:'Zone caisse',crit:'bloquant',note:'Fourniture en attente',photo:null},{id:'r3',t:'Joint plinthe linéaire 4',z:'Linéaires',crit:'mineur',note:'Retouche finition',photo:null},{id:'r4',t:'Poignée cabine 2 desserrée',z:'Cabines',crit:'mineur',note:'Serrage simple',photo:null}] },
    { id:'c2', name:'Concept Store Lyon', loc:'Cosmétique · Presqu\u2019île', next:'Visite 04/07',
      zones:[{n:'Vitrine',items:'Habillage façade',pct:100},{n:'Linéaires',items:'Meubles présentoirs',pct:70},{n:'Zone caisse',items:'Comptoir accueil',pct:65}],
      reserves:[{id:'r5',t:'Teinte panneau non conforme',z:'Linéaires',crit:'mineur',note:'Refaire échantillon',photo:null},{id:'r6',t:'Bandeau lumineux à recentrer',z:'Vitrine',crit:'mineur',note:'',photo:null}] },
    { id:'c3', name:'Optique Marceau', loc:'Optique · Paris 16e', next:'Livraison mobilier 07/07',
      zones:[{n:'Vitrine',items:'Présentoir montures',pct:30},{n:'Linéaires',items:'Murs à lunettes',pct:15},{n:'Zone caisse',items:'Comptoir vente',pct:10}],
      reserves:[{id:'r7',t:'Fixations murales absentes',z:'Linéaires',crit:'bloquant',note:'Bloque la pose',photo:null}] },
    { id:'c4', name:'Corner Galeries', loc:'Maroquinerie · Lille', next:'Levée réserves 03/07',
      zones:[{n:'Vitrine',items:'Vitrine centrale',pct:100},{n:'Linéaires',items:'Îlots présentation',pct:95},{n:'Zone caisse',items:'Comptoir',pct:90}],
      reserves:[{id:'r8',t:'Retouche peinture socle',z:'Vitrine',crit:'mineur',note:'',photo:null}] },
    { id:'c5', name:'Épicerie fine Bastide', loc:'Alimentaire · Bordeaux', next:'Pose linéaires 08/07',
      zones:[{n:'Vitrine',items:'Étal façade',pct:60},{n:'Linéaires',items:'Rayonnage bois',pct:40},{n:'Réserve',items:'Stockage arrière',pct:20}],
      reserves:[{id:'r9',t:'Étagère décalée niveau 3',z:'Linéaires',crit:'bloquant',note:'',photo:null},{id:'r10',t:'Joint étal vitrine',z:'Vitrine',crit:'mineur',note:'',photo:null},{id:'r11',t:'Éclairage réserve faible',z:'Réserve',crit:'mineur',note:'',photo:null}] }
  ]
};

function load(){
  try{ const d = localStorage.getItem(DB_KEY); if(d) return JSON.parse(d); }catch(e){}
  save(seed); return JSON.parse(JSON.stringify(seed));
}
function save(d){ try{ localStorage.setItem(DB_KEY, JSON.stringify(d)); }catch(e){} }

let db = load();
let current = null;      // chantier ouvert
let capture = { photo:null, zone:null, crit:null };

/* ============ Helpers ============ */
const $ = s => document.querySelector(s);
const view = $('#view');
const uid = () => 'r'+Date.now()+Math.floor(Math.random()*99);
function avg(zones){ if(!zones.length) return 0; return Math.round(zones.reduce((a,z)=>a+z.pct,0)/zones.length); }
function blocCount(c){ return c.reserves.filter(r=>r.crit==='bloquant').length; }
function esc(s){ return (s||'').replace(/[&<>"]/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[m])); }
function toast(msg){ const t=$('#toast'); t.textContent=msg; t.classList.add('show'); setTimeout(()=>t.classList.remove('show'),2200); }

/* ============ Top bar ============ */
function setTop(mode, title, sub){
  const back=$('#backBtn'), act=$('#topAction'), tt=$('#topTitle');
  if(mode==='home'){
    back.hidden=true; act.hidden=true;
    tt.innerHTML='<img src="icons/logo-blanc.png" alt="SCAM Agencement" class="topbar-logo">';
  } else {
    back.hidden=false;
    tt.innerHTML='<div class="stack"><h1>'+esc(title)+'</h1>'+(sub?'<span class="sub">'+esc(sub)+'</span>':'')+'</div>';
    act.hidden=true;
  }
}

/* ============ Screens ============ */
function renderHome(){
  setTop('home');
  const cs = db.chantiers;
  let h = '<div class="eyebrow">'+cs.length+' chantiers en cours</div>';
  cs.forEach(c=>{
    const pct=avg(c.zones), bloc=blocCount(c), res=c.reserves.length;
    const cls = bloc>0?'has-bloc':(pct>=95?'done':'');
    const pill = bloc>0 ? '<span class="pill red">'+bloc+' bloquant'+(bloc>1?'s':'')+'</span>'
              : (pct>=95?'<span class="pill green">à finaliser</span>':'<span class="pill amber">en cours</span>');
    const pcls = pct>=95?'hi':(pct<=25?'lo':'');
    h+='<div class="chantier '+cls+'" data-open="'+c.id+'">'
      +'<div class="ch-head"><div><div class="ch-name">'+esc(c.name)+'</div><div class="ch-loc">'+esc(c.loc)+'</div></div>'+pill+'</div>'
      +'<div class="progress '+pcls+'"><i style="width:'+pct+'%"></i></div>'
      +'<div class="ch-meta"><span>'+pct+'% · '+res+' réserve'+(res>1?'s':'')+'</span>'
      +'<span class="ch-next"><svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>'+esc(c.next)+'</span></div>'
      +'</div>';
  });
  view.innerHTML=h;
  view.querySelectorAll('[data-open]').forEach(el=>el.onclick=()=>openChantier(el.dataset.open));
}

function openChantier(id){
  current = db.chantiers.find(c=>c.id===id);
  renderDetail();
}

function renderDetail(){
  const c=current; const pct=avg(c.zones), bloc=blocCount(c), res=c.reserves.length, minor=res-bloc;
  setTop('detail', c.name, 'SCAM Agencement · lot mobilier');
  let h='<div class="stats">'
    +'<div class="stat"><div class="lbl">Avancement</div><div class="val">'+pct+'%</div></div>'
    +'<div class="stat"><div class="lbl">Réserves</div><div class="val">'+res+(bloc?' <small>· '+bloc+' bloq.</small>':'')+'</div></div>'
    +'</div>';

  h+='<div class="section-title">Avancement par zone</div>';
  c.zones.forEach(z=>{
    const pcls=z.pct>=95?'hi':(z.pct<=25?'lo':'');
    h+='<div class="zone-row"><div class="zone-head"><div><div class="zone-name">'+esc(z.n)+'</div><div class="zone-items">'+esc(z.items)+'</div></div><div class="zone-pct">'+z.pct+'%</div></div>'
      +'<div class="progress '+pcls+'"><i style="width:'+z.pct+'%"></i></div></div>';
  });

  h+='<div class="section-title">Réserves ouvertes</div>';
  if(!res){ h+='<div class="empty"><svg viewBox="0 0 24 24"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg><p>Aucune réserve. Chantier propre.</p></div>'; }
  c.reserves.forEach(r=>{
    const dot=r.crit==='bloquant'?'red':'amber';
    const thumb = r.photo?'<img src="'+r.photo+'" alt="">':'<svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/></svg>';
    h+='<div class="res-row" data-res="'+r.id+'"><div class="res-thumb">'+thumb+'</div>'
      +'<div class="res-body"><div class="res-t">'+esc(r.t)+'</div><div class="res-z">'+esc(r.z)+(r.note?' · '+esc(r.note):'')+'</div></div>'
      +'<div class="res-dot '+dot+'"></div></div>';
  });

  h+='<div class="btn-row">'
    +'<button class="btn btn-red" id="genCR"><svg viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M12 18v-6M9 15l3 3 3-3"/></svg>Générer le CR PDF</button>'
    +'<button class="btn btn-ghost" id="sendCR"><svg viewBox="0 0 24 24"><path d="M22 2L11 13M22 2l-7 20-4-9-9-4z"/></svg>Envoyer au client</button>'
    +'</div>';
  view.innerHTML=h;
  view.scrollTop=0;
  $('#genCR').onclick=()=>toast('CR PDF généré — '+c.name);
  $('#sendCR').onclick=()=>toast('Ouverture de l\u2019email au client…');
}

function renderCapture(){
  const target = current || db.chantiers[0];
  current = target;
  setTop('detail','Nouvelle réserve','Sur : '+target.name);
  capture={photo:null,zone:null,crit:null};
  let h='<p class="capture-hint">Photo, zone, criticité — puis enregistrer.</p>'
    +'<label class="photo-drop" id="drop"><input type="file" accept="image/*" capture="environment" id="photoInput">'
    +'<svg viewBox="0 0 24 24"><rect x="2" y="6" width="20" height="14" rx="2"/><circle cx="12" cy="13" r="4"/><path d="M7 6l1.5-3h7L17 6"/></svg>'
    +'<span>Prendre la photo</span><span class="hint2">appareil photo ou galerie</span></label>'

    +'<div class="field-label">Chantier</div>'
    +'<select id="selChantier">'+db.chantiers.map(c=>'<option value="'+c.id+'"'+(c.id===target.id?' selected':'')+'>'+esc(c.name)+'</option>').join('')+'</select>'

    +'<div class="field-label">Zone</div><div class="chip-grid" id="zoneGrid">'
    + ZONES.map(z=>'<div class="chip" data-zone="'+z+'">'+z+'</div>').join('')+'</div>'

    +'<div class="field-label">Description</div>'
    +'<input type="text" id="resDesc" placeholder="Ex : gondole vitrine rayée">'

    +'<div class="field-label">Criticité</div><div class="chip-grid">'
    +'<div class="chip chip-crit" data-crit="bloquant">Bloquant</div>'
    +'<div class="chip chip-crit" data-crit="mineur">Mineur</div></div>'

    +'<button class="btn btn-primary" id="saveRes"><svg viewBox="0 0 24 24"><path d="M20 6L9 17l-5-5"/></svg>Enregistrer la réserve</button>';
  view.innerHTML=h; view.scrollTop=0;

  $('#selChantier').onchange=e=>{ current=db.chantiers.find(c=>c.id===e.target.value); $('#topTitle').querySelector('.sub').textContent='Sur : '+current.name; };
  $('#photoInput').onchange=e=>{
    const f=e.target.files[0]; if(!f) return;
    const rd=new FileReader(); rd.onload=()=>{ capture.photo=rd.result; $('#drop').innerHTML='<img src="'+rd.result+'" alt="">'; }; rd.readAsDataURL(f);
  };
  view.querySelectorAll('[data-zone]').forEach(el=>el.onclick=()=>{ view.querySelectorAll('[data-zone]').forEach(x=>x.classList.remove('on')); el.classList.add('on'); capture.zone=el.dataset.zone; });
  view.querySelectorAll('[data-crit]').forEach(el=>el.onclick=()=>{
    view.querySelectorAll('[data-crit]').forEach(x=>{x.classList.remove('on-red','on-amber');});
    capture.crit=el.dataset.crit; el.classList.add(el.dataset.crit==='bloquant'?'on-red':'on-amber');
  });
  $('#saveRes').onclick=saveReserve;
}

function saveReserve(){
  const desc=$('#resDesc').value.trim();
  if(!capture.zone){ toast('Choisis une zone'); return; }
  if(!capture.crit){ toast('Choisis la criticité'); return; }
  if(!desc){ toast('Ajoute une description'); return; }
  current.reserves.push({ id:uid(), t:desc, z:capture.zone, crit:capture.crit, note:'', photo:capture.photo });
  save(db);
  toast('Réserve enregistrée');
  setNav('home');
  renderDetail();
}

function renderAgenda(){
  setTop('detail','Agenda','Prochaines échéances');
  const items = db.chantiers.map(c=>({c:c.name, t:c.next, bloc:blocCount(c)}))
    .sort((a,b)=>a.t.localeCompare(b.t));
  let h='';
  items.forEach(it=>{
    h+='<div class="agenda-item"><div class="ai-t">'+esc(it.t)+'</div><div class="ai-c">'+esc(it.c)+(it.bloc?' · '+it.bloc+' réserve(s) bloquante(s)':'')+'</div></div>';
  });
  view.innerHTML='<div class="eyebrow">À venir</div>'+h;
  view.scrollTop=0;
}

/* ============ Nav ============ */
function setNav(nav){
  document.querySelectorAll('.tab').forEach(t=>t.classList.toggle('active', t.dataset.nav===nav));
}
function $$navMark(nav,on){ const t=document.querySelector('.tab[data-nav="'+nav+'"]'); if(t) t.classList.toggle('active',on); }

function go(nav){
  setNav(nav);
  if(nav==='home'){ current=null; renderHome(); }
  else if(nav==='capture'){ renderCapture(); }
  else if(nav==='agenda'){ renderAgenda(); }
}

document.querySelectorAll('.tab').forEach(t=>t.onclick=()=>go(t.dataset.nav));
$('#backBtn').onclick=()=>{ if(current && view.querySelector('.stats')){ /* détail -> home */ } go('home'); };

/* première vue */
renderHome();

/* ============ Service worker ============ */
if('serviceWorker' in navigator){
  window.addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
}
