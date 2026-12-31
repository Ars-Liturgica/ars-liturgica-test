import React, { useEffect, useRef, useState } from 'react';
import { supabase } from '../../../supabaseClient';

const arr = x => Array.isArray(x) ? x : [];
const nome = r => [r?.cognome, r?.nome].filter(Boolean).join(' ');
const oggi = () => new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Europe/Rome', year: 'numeric', month: '2-digit', day: '2-digit'
}).format(new Date());
const dataIT = x => x ? String(x).slice(0, 10).split('-').reverse().join('/') : '—';
const dataOra = x => x ? new Date(x).toLocaleString('it-IT', {timeZone: 'Europe/Rome'}) : '—';
const testo = v => v == null || v === '' ? '—' : String(v);
const unisci = (...v) => v.filter(Boolean).join(' – ');
const nominativo = (n,c) => [n,c].filter(Boolean).join(' ');
const vuoto = () => ({});
const filtriVuoti = () => ({n:'',a:''});
const stampaVuota = () => ({dal:'',al:''});

const campi = [
  ['cognome','Cognome'], ['nome','Nome'], ['luogo_nascita','Luogo di nascita'],
  ['data_nascita','Data di nascita','date'],
  ['parrocchia_battesimo','Parrocchia / luogo del Battesimo'], ['data_battesimo','Data del Battesimo','date'],
  ['ministro_nome','Ministro della Cresima'], ['chiesa_cresima','Chiesa della Cresima'],
  ['data_cresima','Data della Cresima','date'],
  ['padrino','Nome e cognome del padrino'], ['madrina','Nome e cognome della madrina'],
  ['annotazioni','Annotazioni','textarea']
];
const etichette = Object.fromEntries(campi.map(([k,t])=>[k,t]));
const necessario = new Set(['nome','cognome','data_cresima']);
const pulito = v => String(v ?? '').trim();
const normalizzaRicerca = v => pulito(v).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('it-IT').replace(/\s+/g,' ');
function cercaCresimati(rows,ricerca) {
  const q=normalizzaRicerca(ricerca);
  if(!q)return [];
  return arr(rows).filter(r=>{
    const cognome=normalizzaRicerca(r.cognome), nome=normalizzaRicerca(r.nome);
    return cognome.startsWith(q)||nome.startsWith(q)||[cognome,nome].join(' ').startsWith(q)||[nome,cognome].join(' ').startsWith(q);
  }).sort((a,b)=>String(a.cognome||'').localeCompare(String(b.cognome||''),'it',{sensitivity:'base'})
    ||String(a.nome||'').localeCompare(String(b.nome||''),'it',{sensitivity:'base'})||(a.numero||0)-(b.numero||0));
}
const unisciLuogo = (a,b) => [...new Set([a,b].map(pulito).filter(Boolean))].join(' – ');
const ministro = r => [r?.ministro_qualifica,r?.ministro_nome].map(pulito).filter(Boolean).join(' ');
const sponsorSlots = r => ['padrino_madrina','secondo_padrino_madrina'].map(prefix=>({
  nome:nominativo(r?.[prefix+'_nome'],r?.[prefix+'_cognome']),
  qualifica:pulito(r?.[prefix+'_qualifica']).toLowerCase()
})).filter(x=>x.nome);
function sponsorForm(r) {
  const x={padrino:'',madrina:'',sponsorDaVerificare:false,sponsorExtra:''};
  const nonClassificati=[];
  for(const a of sponsorSlots(r)){
    const ruolo=a.qualifica==='padrino'?'padrino':a.qualifica==='madrina'?'madrina':null;
    if(ruolo&&!x[ruolo])x[ruolo]=a.nome;
    else nonClassificati.push(a.nome);
  }
  // Nessun ruolo viene attribuito automaticamente a una persona ambigua.
  if(nonClassificati.length){x.sponsorDaVerificare=true;x.sponsorExtra=nonClassificati.join(' · ');}
  return x;
}
function datiVisibili(r) {
  const base=Object.fromEntries(campi.map(([k])=>[k,r?.[k]??'']));
  return {...base,...sponsorForm(r),
    parrocchia_battesimo:unisciLuogo(r?.parrocchia_battesimo,r?.comune_battesimo),
    ministro_nome:ministro(r),
    id:r?.id, numero:r?.numero, pagina:r?.pagina,
    iscrizione_id:r?.iscrizione_id, celebrazione_id:r?.celebrazione_id,
    anno_pastorale:r?.anno_pastorale};
}
function sponsorPayload(f) {
  const persone=[{n:pulito(f.padrino),q:'padrino'},{n:pulito(f.madrina),q:'madrina'}].filter(a=>a.n);
  const a=persone[0], b=persone[1];
  return {padrino_madrina_nome:a?.n||null,padrino_madrina_cognome:null,padrino_madrina_qualifica:a?.q||null,
    secondo_padrino_madrina_nome:b?.n||null,secondo_padrino_madrina_cognome:null,secondo_padrino_madrina_qualifica:b?.q||null};
}
function stampaSponsor(r) {
  return sponsorSlots(r).map(a=>({
    etichetta:a.qualifica==='padrino'?'Padrino':a.qualifica==='madrina'?'Madrina':'Padrino / madrina',
    nome:a.nome
  }));
}

async function rpc(n, p) {
  const {data,error} = await supabase.rpc('ars_cresima_registro_'+n,p);
  if(error) throw error;
  if(data == null) throw new Error('Dati non disponibili.');
  if(data.ok === false && !data.richiede_conferma) throw new Error(data.messaggio || 'Operazione non riuscita.');
  return data;
}

function el(d,tag,v,classe) {
  const e=d.createElement(tag); e.textContent=v??'';
  if(classe)e.className=classe;
  return e;
}
// Timbro grafico facoltativo: dati anagrafici della sola parrocchia corrente.
async function datiTimbro(parrocchiaId, h={}) {
  const campi={nome:h.parrocchia||h.nome,indirizzo:h.indirizzo,cap:h.cap,comune:h.comune};
  if(Object.values(campi).every(v=>pulito(v)))return campi;
  // Stessa lettura anagrafica già usata nell'area sacramenti; nessun nuovo permesso.
  try {
    const {data,error}=await supabase.from('parrocchie').select('nome,indirizzo,cap,comune')
      .eq('id',parrocchiaId).maybeSingle();
    if(!error&&data)for(const k of Object.keys(campi))if(pulito(data[k]))campi[k]=data[k];
  } catch { /* La stampa senza timbro rimane disponibile. */ }
  return campi;
}
let progressivoTimbro=0;
function spazioTimbro(d,h) {
  const spazio=el(d,'div','','spazio-timbro');
  spazio.append(el(d,'span','Timbro parrocchiale','timbro-manuale'));
  if(![h?.nome,h?.indirizzo,h?.cap,h?.comune].every(v=>pulito(v)))return spazio;
  const ns='http://www.w3.org/2000/svg';
  const svg=(tag,attrs={},parent=null)=>{
    const node=d.createElementNS(ns,tag);
    for(const [k,v] of Object.entries(attrs))node.setAttribute(k,String(v));
    if(parent)parent.append(node);
    return node;
  };
  const id='ars-timbro-'+(++progressivoTimbro);
  const radice=svg('svg',{viewBox:'0 0 280 280',width:'40mm',height:'40mm',
    class:'timbro-grafico',role:'img','aria-label':'Timbro grafico della parrocchia '+h.nome},spazio);
  const defs=svg('defs',{},radice);
  svg('path',{id:id+'-alto',d:'M 40,140 A 100,100 0 0,1 240,140'},defs);
  svg('path',{id:id+'-basso',d:'M 40,140 A 100,100 0 0,0 240,140'},defs);
  const g=svg('g',{fill:'#244880',stroke:'#244880'},radice);
  for(const [r,w] of [[127,2.8],[119,1.1],[81,1.2]])svg('circle',{cx:140,cy:140,r,fill:'none','stroke-width':w},g);
  function scritta(val,suffisso,base){
    const value=pulito(val).toLocaleUpperCase('it-IT');
    const t=svg('text',{'font-family':'Georgia, serif','font-size':Math.max(9,Math.min(base,480/value.length)),
      'font-weight':'bold',stroke:'none'},g);
    const tp=svg('textPath',{href:'#'+id+suffisso,startOffset:'50%','text-anchor':'middle'},t);
    tp.textContent=value;
    tp.setAttribute('data-adatta-timbro','true');
  }
  scritta(/^parrocchia\b/i.test(h.nome)?h.nome:'PARROCCHIA '+h.nome,'-alto',16);
  scritta(pulito(h.indirizzo)+' • '+[h.cap,h.comune].map(pulito).join(' '),'-basso',14);
  svg('path',{d:'M133 89 H147 V119 H176 V133 H147 V184 H133 V133 H104 V119 H133 Z',stroke:'none'},g);
  for(const cx of [40,240])svg('circle',{cx,cy:140,r:2.8},g);
  return spazio;
}
function finestra(titolo) {
  const w=window.open('','_blank');
  if(!w)throw new Error('Consenti le finestre popup per stampare.');
  w.opener=null;
  const d=w.document; d.title=titolo; d.body.replaceChildren();
  const st=d.createElement('style');
  st.textContent=`
    @page{size:A4 portrait;margin:13mm}
    *{box-sizing:border-box}
    body{font:11pt Georgia,serif;color:#111;max-width:184mm;margin:12px auto}
    h1,h2{text-align:center} h1{font-size:22pt} h2{font-size:15pt}
    p{margin:2mm 0;overflow-wrap:anywhere}
    .foglio{break-after:page;page-break-after:always}
    .foglio:last-child{break-after:auto;page-break-after:auto}
    .front{padding-top:37mm;text-align:center;min-height:230mm}
    .front h1{margin-top:22mm}.front .periodo{margin-top:22mm;font-size:15pt}
    .pagina{text-align:right;font-size:10pt;font-weight:bold}
    .voce{border:1px solid #444;display:grid;grid-template-columns:48mm 1fr;
          break-inside:avoid;page-break-inside:avoid;margin:3mm 0;min-height:108mm;font-size:11pt}
    .voce>div{padding:4mm;overflow-wrap:anywhere}.voce>div:first-child{border-right:1px solid #444;display:flex;flex-direction:column;justify-content:space-between}
    .voce p{margin:2.5mm 0}.voce strong{font-size:13pt}.atto-numero{font-size:15pt;font-weight:bold}.atto-note{font-size:10pt;min-height:20mm}.atto-corpo{display:flex;flex-direction:column;justify-content:space-between}.atto-corpo p{line-height:1.35}
    .firme{display:flex;justify-content:space-between;align-items:flex-end;gap:4mm;margin-top:3mm;font-size:9pt}
    .indice{border-collapse:collapse;width:100%;font-size:11pt}
    .indice th,.indice td{border-bottom:1px solid #bbb;padding:2mm;text-align:left}
    .indice tr{break-inside:avoid}.indice thead{display:table-header-group}
    .azioni{position:sticky;top:0;z-index:10;padding:10px;background:#f5f1e7;font:13px Arial,sans-serif}
    .azioni .timbro-btn{background:#80602c;color:white;border:1px solid #80602c;border-radius:4px}
    .azioni .timbro-btn:disabled{opacity:.5}
    .spazio-timbro{width:40mm;height:40mm;flex:0 0 40mm;display:flex;align-items:flex-end;justify-content:center;text-align:center;position:relative;font-size:9pt}
    .timbro-grafico{display:none;width:40mm;height:40mm;position:absolute;inset:0;print-color-adjust:exact;-webkit-print-color-adjust:exact}
    body.con-timbro .timbro-grafico{display:block}
    body.con-timbro .spazio-timbro:has(.timbro-grafico) .timbro-manuale{visibility:hidden}
    .cert .indirizzo-parrocchia{text-align:center}
    .azioni button{padding:6px;margin-right:8px}.cert h1{margin:22mm 0 15mm}
    .cert .firma{margin-top:18mm;display:flex;justify-content:space-between;align-items:flex-end;gap:6mm;break-inside:avoid}
    .cert .nominativo{text-align:center;font-size:19pt;font-weight:bold;margin:10mm 0}
    @media print{body{margin:0;max-width:none}.azioni{display:none}}
  `;
  d.head.append(st);
  const bar=el(d,'div','','azioni');
  const stampa=el(d,'button','Stampa / Salva PDF');
  stampa.onclick=()=>w.print();bar.append(stampa);
  const timbro=el(d,'button','Apponi timbro','timbro-btn');
  timbro.hidden=true;timbro.disabled=true;timbro.setAttribute('aria-pressed','false');
  timbro.onclick=()=>{
    const attivo=d.body.classList.toggle('con-timbro');
    timbro.textContent=attivo?'Rimuovi timbro':'Apponi timbro';
    timbro.setAttribute('aria-pressed',String(attivo));
    if(attivo)for(const tp of d.querySelectorAll('[data-adatta-timbro]')){
      if(tp.getComputedTextLength()>285){tp.setAttribute('textLength','285');tp.setAttribute('lengthAdjust','spacingAndGlyphs');}
    }
  };
  bar.append(timbro);
  const chiudi=el(d,'button','Chiudi');chiudi.onclick=()=>w.close();bar.append(chiudi);
  d.body.append(bar);
  // Solo i documenti con firma prevedono un timbro; copertina e indice restano puliti.
  function aggiornaTimbro(){
    const spazi=d.querySelectorAll('.spazio-timbro');
    timbro.hidden=!spazi.length;
    timbro.disabled=!d.querySelector('.timbro-grafico');
    if(spazi.length&&timbro.disabled){
      timbro.title='Completa nome, indirizzo, CAP e comune nell’anagrafica parrocchiale.';
      bar.append(el(d,'span','Timbro digitale non disponibile: verifica i dati della parrocchia.'));
    }
  }
  return {w,d,aggiornaTimbro};
}
function intestazione(d,h,classe=''){
  const f=el(d,'div','',classe);
  const diocesi=String(h?.diocesi||'').replace(/^diocesi(?: di)?\s*/i,'');
  f.append(el(d,'h2',diocesi?'DIOCESI DI '+diocesi.toUpperCase():'DIOCESI'),
    el(d,'h2',h?.parrocchia||h?.nome||'Parrocchia'));
  return f;
}
function frontespizio(d,h) {
  const f=el(d,'section','','foglio front');
  f.append(intestazione(d,h),el(d,'h1','REGISTRO DEGLI ATTI DI CRESIMA'));
  const p=el(d,'p',`DAL ${h.periodo_dal?dataIT(h.periodo_dal):'________________'} AL ${h.periodo_al?dataIT(h.periodo_al):'________________'}`,'periodo');
  f.append(p);d.body.append(f);
}
function attoStampa(d,r,h) {
  const v=el(d,'div','','voce'), lato=el(d,'div',''), b=el(d,'div','','atto-corpo');
  const rif=el(d,'div','');
  rif.append(el(d,'p','ATTO DI CRESIMA'),el(d,'p','N. '+r.numero,'atto-numero'),el(d,'strong',nome(r)));
  const note=el(d,'div','','atto-note');
  note.append(el(d,'p','Annotazioni'),el(d,'p',testo(r.annotazioni)));
  lato.append(rif,note);
  const dati=el(d,'div','');
  dati.append(el(d,'strong',nome(r)),
    el(d,'p',`Nascita: ${testo(r.luogo_nascita)} · ${dataIT(r.data_nascita)}`),
    el(d,'p',`Battesimo: ${testo(unisciLuogo(r.parrocchia_battesimo,r.comune_battesimo))} · ${dataIT(r.data_battesimo)}`),
    el(d,'p','Ministro della Confermazione: '+testo(ministro(r))),
    el(d,'p',`Chiesa: ${testo(r.chiesa_cresima)} · ${dataIT(r.data_cresima)}`));
  const persone=stampaSponsor(r);
  if(persone.length)persone.forEach(a=>dati.append(el(d,'p',a.etichetta+': '+a.nome)));
  else dati.append(el(d,'p','Padrino / madrina: —'));
  const firme=el(d,'div','','firme');
  firme.append(spazioTimbro(d,h),el(d,'span','Il Parroco __________________'));
  b.append(dati,firme);v.append(lato,b);return v;
}
function stampaPagine(d,rows,h) {
  const m=new Map();
  for(const r of rows){
    const k=JSON.stringify([r.volume,r.pagina]);
    if(!m.has(k))m.set(k,[]);
    m.get(k).push(r);
  }
  // Ordine degli atti e dei volumi secondo la numerazione progressiva.
  const pagine=[...m.values()].sort((a,b)=>a[0].numero-b[0].numero);
  for(const righe of pagine){
    righe.sort((a,b)=>a.numero-b.numero);
    const f=el(d,'section','','foglio');
    f.append(el(d,'p',`Pagina ${righe[0].pagina}`,'pagina'));
    righe.forEach(r=>f.append(attoStampa(d,r,h)));
    d.body.append(f);
  }
  if(!pagine.length)d.body.append(el(d,'p','Nessun atto nel periodo selezionato.'));
}
function stampaIndice(d,rows) {
  const f=el(d,'section','','foglio');
  f.append(el(d,'h2','INDICE ALFABETICO DEI CRESIMATI'));
  const t=el(d,'table','','indice'), th=el(d,'thead',''), tr=el(d,'tr','');
  ['Cognome e nome','Pagina','N. atto'].forEach(x=>tr.append(el(d,'th',x)));
  th.append(tr);t.append(th);
  const tb=el(d,'tbody','');
  for(const r of rows){
    const row=el(d,'tr','');
    [nome(r),r.pagina,r.numero].forEach(x=>row.append(el(d,'td',testo(x))));
    tb.append(row);
  }
  t.append(tb);f.append(t);
  if(!rows.length)f.append(el(d,'p','Nessuna registrazione.'));
  d.body.append(f);
}
function stampaRegistro(d,ris,modo,timbro){
  if(modo==='tutto'||modo==='frontespizio')frontespizio(d,ris.copertina||{});
  if(modo==='tutto'||modo==='pagine')stampaPagine(d,arr(ris.atti),timbro);
  if(modo==='indice')stampaIndice(d,arr(ris.indice_alfabetico));
}
function stampaCertificato(d,ris,timbro){
  const r=ris.atto||{},h=ris.parrocchia||{};
  const f=el(d,'section','','cert');
  f.append(intestazione(d,h),el(d,'p',unisci(h.indirizzo||timbro?.indirizzo,[h.cap||timbro?.cap,h.comune||timbro?.comune,h.provincia].filter(Boolean).join(' ')),'indirizzo-parrocchia'),
    el(d,'h1','CERTIFICATO DI CRESIMA'),
    el(d,'p',`Dal Registro delle Cresime — pagina ${testo(r.pagina)}, atto n. ${testo(r.numero)}, risulta che`),
    el(d,'p',nome(r),'nominativo'),
    el(d,'p',`nato/a a ${testo(r.luogo_nascita)} il ${dataIT(r.data_nascita)},`));
  f.append(el(d,'p',`ha ricevuto il Sacramento della Confermazione il giorno ${dataIT(r.data_cresima)}${r.chiesa_cresima?' nella Chiesa di '+r.chiesa_cresima:''}.`));
  if(ministro(r))f.append(el(d,'p','Ministro: '+ministro(r)));
  stampaSponsor(r).forEach(a=>f.append(el(d,'p',a.etichetta+': '+a.nome)));
  f.append(el(d,'p','In fede.'),el(d,'p',`${h.comune||''}, ${dataIT(ris.data_rilascio)}`));
  const firma=el(d,'div','','firma');
  firma.append(spazioTimbro(d,timbro),el(d,'span','Il Parroco __________________'));
  f.append(firma);d.body.append(f);
}
function Campo({k,t,ty,val,onChange,disabled}){
  return <label>{t}{necessario.has(k)?' *':''}
    {ty==='textarea'?<textarea value={val??''} onChange={e=>onChange(k,e.target.value)} disabled={disabled} rows={3}/>
      :<input type={ty||'text'} max={ty==='date'?oggi():undefined} value={val??''}
        onChange={e=>onChange(k,e.target.value)} disabled={disabled} required={necessario.has(k)}/>}
  </label>;
}

export default function RegistroCresime(props) {
  return <RegistroCresimeInterno key={props.parrocchiaId} {...props}/>;
}

function RegistroCresimeInterno({parrocchiaId}) {
  const [sezione,setSezione]=useState('registrazione');
  const [busy,setBusy]=useState(false);
  const [err,setErr]=useState('');
  const [msg,setMsg]=useState('');
  const [impost,setImpost]=useState({});
  const [salto,setSalto]=useState(null);
  const [storicoNum,setStoricoNum]=useState(null);
  const [candidati,setCandidati]=useState([]);
  const [ricercaCand,setRicercaCand]=useState('');
  const [righe,setRighe]=useState([]);
  const [filtri,setFiltri]=useState({});
  const [f,setF]=useState(filtriVuoti);
  const [modo,setModo]=useState('');
  const [form,setForm]=useState(vuoto);
  const [originale,setOriginale]=useState(null);
  const [motivo,setMotivo]=useState('');
  const [storico,setStorico]=useState(null);
  const [stampa,setStampa]=useState(stampaVuota);
  const [ricercaCert,setRicercaCert]=useState('');
  const [certRows,setCertRows]=useState([]);
  const [certCaricato,setCertCaricato]=useState(false);
  const lavoro=useRef(false);
  const p={p_parrocchia_id:parrocchiaId};

  useEffect(()=>{
    if(parrocchiaId)run(()=>Promise.all([caricaImpost(),caricaFiltri(),caricaCandidati('')]));
  },[parrocchiaId]);

  async function run(fn){
    if(lavoro.current)return;
    lavoro.current=true;setBusy(true);setErr('');setMsg('');
    try{await fn();}catch(e){setErr(e?.message||'Operazione non riuscita.');}
    finally{lavoro.current=false;setBusy(false);}
  }
  async function caricaImpost(){const a=await rpc('impostazioni',p);setImpost({...a,prossimo_numero:a.prossimo_numero??1});}
  async function caricaFiltri(){setFiltri(await rpc('filtri',p));}
  async function caricaCandidati(n=ricercaCand){
    setCandidati(arr(await rpc('candidati',{...p,p_celebrazione_id:null,p_nominativo:n||null})));
  }
  async function caricaRegistro(x=f){
    const r=await rpc('elenco',{...p,p_nominativo:x.n||null,p_anno:x.a?Number(x.a):null,p_volume:null});
    setRighe(arr(r));await caricaFiltri();
  }
  function seleziona(s){
    if(s===sezione)return;
    if(modo&&schedaModificata()&&!window.confirm('Chiudere senza salvare le modifiche?'))return;
    setModo('');setSalto(null);setStorico(null);setSezione(s);
    run(async()=>{
      if(s==='registrazione')await Promise.all([caricaImpost(),caricaCandidati()]);
      if(s==='consultazione')await caricaRegistro();
      if(s==='stampe')await Promise.all([caricaFiltri(),caricaCertificati()]);
      if(s==='impostazioni')await caricaImpost();
    });
  }
  function schedaModificata(){return campi.some(([k])=>pulito(form[k])!==pulito(originale?.[k]))||!!motivo.trim();}
  function chiudiConConferma(){if(!schedaModificata()||window.confirm('Chiudere senza salvare le modifiche?'))chiudiScheda();}
  function chiudiScheda(){
    setModo('');setForm(vuoto());setOriginale(null);setMotivo('');setStorico(null);
  }
  function manuale(){
    setForm(vuoto());setOriginale(null);setMotivo('');setStorico(null);setModo('manuale');
  }
  function daCandidato(r){
    if(r.gia_registrato)return;
    run(async()=>{
      const dati=await rpc('dati',{...p,p_iscrizione_id:r.iscrizione_id,p_celebrazione_id:r.celebrazione_id||null});
      setForm(datiVisibili(dati));setOriginale(datiVisibili(dati));setMotivo('');setStorico(null);
      setModo(dati.celebrazione_id?'celebrazione':'certificati');
    });
  }
  function apriScheda(r){
    run(async()=>{
      const x=await rpc('scheda',{...p,p_registrazione_id:r.id});
      if(!x.atto)throw new Error('Scheda non disponibile.');
      setForm(datiVisibili(x.atto));setOriginale(datiVisibili(x.atto));setModo('scheda');setMotivo('');setStorico(null);
    });
  }
  const cambia=(k,v)=>setForm(x=>({...x,[k]:v}));
  const cambiaImp=(k,v)=>{setImpost(x=>({...x,[k]:v}));setSalto(null);};

  const numerazionePronta=!!impost.numerazione_attiva && Number(impost.posti_per_pagina)===2 && Number(impost.posti_preoccupati)===0;
  function salvaAtto(){
    const dati=Object.fromEntries(campi.filter(([k])=>!['padrino','madrina'].includes(k)).map(([k])=>[k,pulito(form[k])||null]));
    if(!dati.nome||!dati.cognome||!dati.data_cresima||dati.data_cresima>oggi()){
      setErr('Completa il nominativo e la data effettiva della Cresima.');return;
    }
    if(modo==='scheda'&&!motivo.trim()){setErr('Indica il motivo della rettifica.');return;}
    if(modo!=='scheda'&&!numerazionePronta){setErr('Configura prima la numerazione nelle impostazioni.');return;}
    const sponsorCambiati=pulito(form.padrino)!==pulito(originale?.padrino)||pulito(form.madrina)!==pulito(originale?.madrina);
    const avvisoSponsor=form.sponsorDaVerificare&&(modo!=='scheda'||sponsorCambiati)
      ? ' I nominativi non assegnati non saranno riportati nell’atto.' : '';
    if(!window.confirm((modo==='scheda'?'Confermare la rettifica dell’atto?':'Registrare definitivamente questo atto?')+avvisoSponsor))return;
    run(async()=>{
      if(modo==='scheda'){
        const patch=Object.fromEntries(Object.entries(dati).filter(([k,v])=>v!==(pulito(originale?.[k])||null)));
        if('parrocchia_battesimo' in patch)patch.comune_battesimo=null;
        if('ministro_nome' in patch)patch.ministro_qualifica=null;
        if(sponsorCambiati){
          Object.assign(patch,sponsorPayload(form),{
            padrino_madrina_parrocchia:null,padrino_madrina_comune:null,
            secondo_padrino_madrina_parrocchia:null,secondo_padrino_madrina_comune:null
          });
        }
        const a=await rpc('rettifica',{...p,p_registrazione_id:form.id,p_dati:patch,p_motivo:motivo.trim()});
        chiudiScheda();await caricaRegistro();setMsg(a.modificato?'Rettifica salvata.':'Nessuna modifica da salvare.');
      }else{
        const payload={...dati,...sponsorPayload(form),anno_pastorale:form.anno_pastorale||null,
          iscrizione_id:form.iscrizione_id||null,celebrazione_id:form.celebrazione_id||null};
        const a=await rpc('inserisci',{...p,p_dati:payload,p_origine:modo});
        chiudiScheda();
        await Promise.all([caricaImpost(),caricaCandidati(),caricaFiltri()]);
        setMsg(a.gia_registrato?'Il nominativo risulta già registrato.':`Atto n. ${a.riferimenti.numero} registrato. Pagina ${a.riferimenti.pagina}.`);
      }
    });
  }
  function richiestaImpost(){
    const prossimo=Number(impost.prossimo_numero);
    if(!Number.isSafeInteger(prossimo)||prossimo<1||prossimo>=2147483647){
      setErr('Inserisci un numero di atto intero e positivo.');return;
    }
    // Il volume è soltanto un riferimento interno. Le pagine proseguono automaticamente.
    return {...p,p_volume:impost.ultimo_numero!=null?(impost.volume||'1'):'1',
      p_pagina:impost.ultimo_numero!=null?(Number(impost.pagina)||1):1,
      p_prossimo_numero:prossimo,p_posti_per_pagina:2,p_posti_preoccupati:0,
      p_conferma_salto:false,p_numero_atteso:null};
  }
  async function eseguiImpost(args){
    const a=await rpc('posizione_salva',args);
    if(a.richiede_conferma){
      setSalto({avviso:a,args});return;
    }
    setSalto(null);setImpost(a);setStoricoNum(null);setMsg('Impostazioni del registro salvate.');
  }
  function salvaImpost(){
    const args=richiestaImpost();
    if(args)run(()=>eseguiImpost(args));
  }
  function confermaSalto(){
    if(!salto)return;
    run(()=>eseguiImpost({...salto.args,p_conferma_salto:true,p_numero_atteso:salto.avviso.numero_atteso}));
  }
  function stampaRegistroUI(m){
    if(stampa.dal&&stampa.al&&stampa.dal>stampa.al){setErr('Il periodo selezionato non è valido.');return;}
    let win;try{win=finestra('Registro delle Cresime');}catch(e){setErr(e.message);return;}
    run(async()=>{
      try{
        const a=await rpc('stampa',{...p,p_volume:null,p_dal:stampa.dal||null,p_al:stampa.al||null});
        const timbro=(m==='tutto'||m==='pagine')&&arr(a.atti).length?await datiTimbro(parrocchiaId,a.copertina||{}):{};
        stampaRegistro(win.d,a,m,timbro);win.aggiornaTimbro();
      }catch(e){win.w.close();throw e;}
    });
  }
  function certificato(r){
    let win;try{win=finestra('Certificato di Cresima');}catch(e){setErr(e.message);return;}
    run(async()=>{
      try{
        const a=await rpc('certificato',{...p,p_registrazione_id:r.id});
        const timbro=await datiTimbro(parrocchiaId,a.parrocchia||{});
        stampaCertificato(win.d,a,timbro);win.aggiornaTimbro();
      }
      catch(e){win.w.close();throw e;}
    });
  }
  async function caricaCertificati(){
    setCertCaricato(false);
    setCertRows(arr(await rpc('elenco',{...p,p_nominativo:null,p_anno:null,p_volume:null})));
    setCertCaricato(true);
  }

  if(!parrocchiaId)return <p>Parrocchia non disponibile.</p>;
  const mostraForm=!!modo;
  const suggerimentiCert=cercaCresimati(certRows,ricercaCert);
  return <section className="ars-registro-cresime">
    <style>{`
      .ars-registro-cresime{color:#303b38;font:inherit}
      .ars-registro-cresime h2,.ars-registro-cresime h3{margin:12px 0}
      .ars-registro-cresime h4{margin:12px 0 4px}
      .ars-registro-cresime label{display:block;margin:4px 0;font-weight:500;min-width:0}
      .ars-registro-cresime input,.ars-registro-cresime select,.ars-registro-cresime textarea{
        display:block;width:100%;box-sizing:border-box;padding:10px;margin-top:5px;border:1px solid #d5ccba;border-radius:7px;background:#fff;color:#303b38;font:inherit}
      .ars-registro-cresime button{font:inherit;cursor:pointer;border:1px solid #d0c4ae;border-radius:8px;padding:9px 13px;background:#fff;color:#795922;margin:3px 4px 3px 0}
      .ars-registro-cresime button.pr,.ars-registro-cresime button[aria-current=page]{background:#805e29;color:#fff;border-color:#805e29}
      .ars-registro-cresime button:disabled{opacity:.55;cursor:default}
      .ars-registro-cresime article,.ars-registro-cresime details{border:1px solid #ddd6c9;border-radius:11px;padding:14px;margin:12px 0;background:#fff}
      .ars-registro-cresime .fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(205px,100%),1fr));gap:10px}
      .ars-registro-cresime .tabs{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(150px,100%),1fr));gap:8px;margin:12px 0 18px}
      .ars-registro-cresime .tabs button{margin:0;padding:13px 10px}
      .ars-registro-cresime .muted{color:#68736e;font-size:.92em}
      .ars-registro-cresime .alert{background:#fff3dd;border:1px solid #c7913c;padding:14px;border-radius:9px;color:#684814}
      .ars-registro-cresime .error{background:#fff0ee;padding:10px;border-radius:8px;color:#912d26}
      .ars-registro-cresime .success{background:#eef6ef;padding:10px;border-radius:8px;color:#235e43}
      .ars-registro-cresime summary{cursor:pointer;font-weight:bold}
      .ars-registro-cresime .riga{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap}
      .ars-registro-cresime .riga p{margin:4px 0}
      .ars-registro-cresime .form-section{border:0;border-top:1px solid #e8e1d6;border-radius:0;padding:12px 0;margin:6px 0}
      .ars-registro-cresime .ref{background:#f7f3e8;padding:10px;border-radius:8px}
      .ars-registro-cresime .hist{overflow-wrap:anywhere}
      .ars-registro-cresime .cert-risultati{border:1px solid #d5ccba;border-radius:8px;margin-top:8px;max-height:340px;overflow:auto;background:#fff}
      .ars-registro-cresime .cert-risultati button{display:flex;align-items:center;justify-content:space-between;text-align:left;width:100%;margin:0;border:0;border-radius:0;border-bottom:1px solid #eee8dd;padding:11px 12px;gap:12px;color:#303b38}
      .ars-registro-cresime .cert-risultati button:last-child{border-bottom:0}
      .ars-registro-cresime .cert-risultati button:hover,.ars-registro-cresime .cert-risultati button:focus-visible{background:#f7f3e8}
      .ars-registro-cresime .cert-risultati .muted{display:block;margin-top:3px}
      .ars-registro-cresime .cert-risultati .azione{color:#805e29;font-weight:600;white-space:nowrap}
    `}</style>
    <nav className="tabs" aria-label="Sezioni del registro">
      {[['registrazione','Registrazione'],['consultazione','Consultazione'],['stampe','Stampe e certificati'],['impostazioni','Impostazioni']].map(([s,t])=>
        <button key={s} type="button" aria-current={sezione===s?'page':undefined} disabled={busy} onClick={()=>seleziona(s)}>{t}</button>)}
    </nav>
    {err&&<p role="alert" className="error">{err}</p>}
    {msg&&<p role="status" className="success">{msg}</p>}
    {busy&&<p role="status">Operazione in corso…</p>}

    {sezione==='registrazione'&&<>
      {!numerazionePronta&&!busy&&<div className="alert">Prima di registrare un atto, configura la numerazione.
        <div><button onClick={()=>seleziona('impostazioni')}>Vai alle impostazioni</button></div></div>}
      {numerazionePronta&&<p className="ref">Numero del prossimo atto <strong>{testo(impost.prossimo_numero)}</strong></p>}
      {!mostraForm&&<>
        <button className="pr" disabled={busy} onClick={manuale}>Aggiungi una registrazione manuale</button>
        <article>
          <h3>Da iscrizioni e celebrazioni</h3>
          <form onSubmit={e=>{e.preventDefault();run(()=>caricaCandidati());}}>
            <label>Cognome e nome<input value={ricercaCand} onChange={e=>setRicercaCand(e.target.value)} placeholder="Cerca un cresimato"/></label>
            <button type="submit" className="pr" disabled={busy}>Cerca</button>
            <button type="button" disabled={busy} onClick={()=>{setRicercaCand('');run(()=>caricaCandidati(''));}}>Mostra tutti</button>
          </form>
        </article>
        <h3>{candidati.length} iscrizioni trovate</h3>
        {!busy&&!candidati.length&&<p className="muted">Nessun nominativo disponibile.</p>}
        {candidati.map(r=><article key={r.iscrizione_id+'-'+(r.celebrazione_id||'senza')}>
          <div className="riga"><div><strong>{nome(r)}</strong>
            <p className="muted">{r.anno_pastorale||'—'} · {r.celebrazione||'Celebrazione non associata'}{r.data_celebrazione?' · '+dataIT(r.data_celebrazione):''}</p></div>
            {r.gia_registrato?<span className="muted">Già registrato — n. {r.numero}</span>:
              <button disabled={busy} onClick={()=>daCandidato(r)}>Precompila atto</button>}
          </div>
        </article>)}
      </>}
    </>}

    {sezione==='consultazione'&&!mostraForm&&<>
      <article><form onSubmit={e=>{e.preventDefault();run(()=>caricaRegistro());}}>
        <div className="fields">
          <label>Cognome e nome<input value={f.n} onChange={e=>setF(x=>({...x,n:e.target.value}))}/></label>
          <label>Anno<select value={f.a} onChange={e=>setF(x=>({...x,a:e.target.value}))}><option value="">Tutti gli anni</option>
            {arr(filtri.anni).map(a=><option key={a} value={a}>{a}</option>)}</select></label>
        </div>
        <button type="submit" className="pr" disabled={busy}>Cerca nel registro</button>
        <button type="button" disabled={busy} onClick={()=>{const x=filtriVuoti();setF(x);run(()=>caricaRegistro(x));}}>Azzera filtri</button>
      </form></article>
      <h3>{righe.length} registrazioni</h3>
      {!busy&&!righe.length&&<p className="muted">Nessuna registrazione trovata.</p>}
      {righe.map(r=><article key={r.id}>
        <strong>{nome(r)}</strong>
        <p>Atto n. {r.numero} · Pagina {r.pagina}</p>
        <p className="muted">Cresima: {dataIT(r.data_cresima)} · {r.chiesa_cresima||'—'}</p>
        <button disabled={busy} onClick={()=>apriScheda(r)}>Apri scheda</button>
        <button disabled={busy} onClick={()=>certificato(r)}>Stampa certificato</button>
      </article>)}
    </>}

    {mostraForm&&<article>
      <h3>{modo==='scheda'?'Atto: '+nome(form):'Nuova registrazione'}</h3>
      {modo==='scheda'?<p className="ref">Atto n. {form.numero} · Pagina {form.pagina}</p>:
        <p className="muted">Verifica i dati prima della registrazione definitiva. Il numero sarà assegnato automaticamente.</p>}
      <form onSubmit={e=>{e.preventDefault();salvaAtto();}}>
        {form.sponsorDaVerificare&&<p className="alert">Nominativi da verificare: {form.sponsorExtra}. Inseriscili nei campi appropriati se devono comparire nell'atto.</p>}
        <div className="fields">{campi.filter(([k])=>k!=='annotazioni').map(([k,t,ty])=>
          <Campo key={k} k={k} t={t} ty={ty} val={form[k]} onChange={cambia} disabled={busy}/>
        )}</div>
        <Campo k="annotazioni" t="Annotazioni" ty="textarea" val={form.annotazioni} onChange={cambia} disabled={busy}/>
        {modo==='scheda'&&<label>Motivo della rettifica *<textarea rows={2} value={motivo} onChange={e=>setMotivo(e.target.value)}/></label>}
        <button type="submit" className="pr" disabled={busy}>{modo==='scheda'?'Salva rettifica':'Registra definitivamente'}</button>
        {modo==='scheda'&&<button type="button" disabled={busy} onClick={()=>certificato(form)}>Stampa certificato registrato</button>}
        <button type="button" disabled={busy} onClick={chiudiConConferma}>Chiudi</button>
      </form>
      {modo==='scheda'&&<details onToggle={e=>{if(e.currentTarget.open&&!storico)run(async()=>setStorico(arr(await rpc('rettifiche_elenco',{...p,p_registrazione_id:form.id}))));}}>
        <summary>Storico delle rettifiche</summary>
        {storico&&storico.length===0&&<p>Nessuna rettifica.</p>}
        {storico?.map(r=><article className="hist" key={r.id}>
          <strong>{dataOra(r.creato_il)}</strong><p>{r.motivo}</p>
          <p className="muted">Identificativo operatore: {testo(r.operatore_id)}</p>
          {campi.filter(([k])=>datiVisibili(r.dati_precedenti)[k]!==datiVisibili(r.dati_successivi)[k]).map(([k])=>
            <p key={k}><strong>{etichette[k]}:</strong> {testo(datiVisibili(r.dati_precedenti)[k])} → {testo(datiVisibili(r.dati_successivi)[k])}</p>)}
        </article>)}
      </details>}
    </article>}

    {sezione==='stampe'&&<>
      <article>
        <h3>Registro delle Cresime</h3>
        <div className="fields">
          <label>Dal<input type="date" value={stampa.dal} onChange={e=>setStampa(x=>({...x,dal:e.target.value}))}/></label>
          <label>Al<input type="date" value={stampa.al} onChange={e=>setStampa(x=>({...x,al:e.target.value}))}/></label>
        </div>
        <p className="muted">Il periodo viene riportato sulla copertina. Lascia i campi vuoti per stampare tutti gli atti disponibili.</p>
        <button className="pr" disabled={busy} onClick={()=>stampaRegistroUI('tutto')}>Stampa registro completo</button>
        <button disabled={busy} onClick={()=>stampaRegistroUI('frontespizio')}>Solo copertina</button>
        <button disabled={busy} onClick={()=>stampaRegistroUI('pagine')}>Pagine degli atti</button>
        <button disabled={busy} onClick={()=>stampaRegistroUI('indice')}>Indice alfabetico dei cresimati</button>
      </article>
      <article>
        <h3>Certificati di Cresima</h3>
        <label>Cerca il cresimato
          <input value={ricercaCert} onChange={e=>setRicercaCert(e.target.value)}
            placeholder="Inizia a digitare il cognome o il nome" autoComplete="off"/>
        </label>
        {!certCaricato&&!busy&&<button type="button" onClick={()=>run(caricaCertificati)}>Carica nominativi</button>}
        {pulito(ricercaCert)&&certCaricato&&<>
          {!suggerimentiCert.length?<p className="muted" role="status">Nessun nominativo trovato.</p>:
            <>
              <div className="cert-risultati" aria-label="Nominativi corrispondenti">
                {suggerimentiCert.slice(0,30).map(r=><button type="button" key={r.id} disabled={busy} onClick={()=>certificato(r)}>
                  <span><strong>{nome(r)}</strong><span className="muted">Atto n. {r.numero} · {dataIT(r.data_cresima)}</span></span>
                  <span className="azione">Stampa ›</span>
                </button>)}
              </div>
              {suggerimentiCert.length>30&&<p className="muted">Continua a digitare per restringere la ricerca ({suggerimentiCert.length} risultati).</p>}
            </>}
        </>}
      </article>
    </>}

    {sezione==='impostazioni'&&<>
      <article>
        <h3>Numerazione del registro</h3>
        <p className="ref">Ultimo atto registrato: <strong>{impost.ultimo_numero??'Nessuno'}</strong></p>
        <form onSubmit={e=>{e.preventDefault();salvaImpost();}}>
          <label style={{maxWidth:360}}>Numero del prossimo atto
            <input required type="number" min="1" step="1" value={impost.prossimo_numero??1}
              disabled={busy} onChange={e=>cambiaImp('prossimo_numero',e.target.value)}/>
          </label>
          <p className="muted">Se l'ultimo atto sul registro cartaceo è il n. 347, inserisci 348. Per iniziare da zero, lascia 1.</p>
          <button type="submit" className="pr" disabled={busy}>Salva impostazione</button>
        </form>
        {salto&&<div className="alert" role="alert">
          <h4>Attenzione: numerazione non consecutiva</h4>
          <p>Il numero atteso è <strong>{salto.avviso.numero_atteso}</strong>, mentre hai inserito <strong>{salto.avviso.numero_proposto}</strong>.</p>
          <p>I numeri da {salto.avviso.salto_da} a {salto.avviso.salto_a} non saranno utilizzati nella sequenza digitale.</p>
          <button className="pr" disabled={busy} onClick={confermaSalto}>Conferma modifica</button>
          <button disabled={busy} onClick={()=>setSalto(null)}>Annulla</button>
        </div>}
      </article>
      <details onToggle={e=>{if(e.currentTarget.open)run(async()=>setStoricoNum(arr(await rpc('numerazione_elenco',p))));}}>
        <summary>Storico delle variazioni della numerazione</summary>
        {storicoNum&&storicoNum.length===0&&<p>Nessuna variazione.</p>}
        {storicoNum?.map(r=><article key={r.id} className="hist">
          <strong>{dataOra(r.creato_il)}</strong>
          <p>Numero precedente: {testo(r.numero_precedente)} → Nuovo numero: {r.numero_nuovo}</p>
          {r.salto_numerico&&<p>Salto confermato dal n. {r.numero_atteso} al n. {r.numero_nuovo-1}.</p>}
          <p className="muted">Identificativo operatore: {testo(r.operatore_id)}</p>
        </article>)}
      </details>
    </>}
  </section>;
}
