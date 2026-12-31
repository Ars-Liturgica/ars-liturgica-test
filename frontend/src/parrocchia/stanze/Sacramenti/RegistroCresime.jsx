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
const filtriVuoti = () => ({n:'',a:'',v:''});
const stampaVuota = () => ({v:'',dal:'',al:''});

const gruppi = [
  ['Anagrafica', [
    ['cognome','Cognome'], ['nome','Nome'], ['luogo_nascita','Luogo di nascita'],
    ['data_nascita','Data di nascita','date'],
    ['genitore1','Primo genitore'], ['genitore2','Secondo genitore']
  ]],
  ['Battesimo', [
    ['parrocchia_battesimo','Parrocchia del Battesimo'],
    ['comune_battesimo','Comune del Battesimo'], ['data_battesimo','Data del Battesimo','date']
  ]],
  ['Padrino o madrina', [
    ['padrino_madrina_nome','Nome'], ['padrino_madrina_cognome','Cognome'],
    ['padrino_madrina_qualifica','Qualifica','qualifica'],
    ['padrino_madrina_parrocchia','Parrocchia'], ['padrino_madrina_comune','Comune']
  ]],
  ['Eventuale secondo padrino o madrina', [
    ['secondo_padrino_madrina_nome','Nome'], ['secondo_padrino_madrina_cognome','Cognome'],
    ['secondo_padrino_madrina_qualifica','Qualifica','qualifica'],
    ['secondo_padrino_madrina_parrocchia','Parrocchia'], ['secondo_padrino_madrina_comune','Comune']
  ]],
  ['Celebrazione', [
    ['data_cresima','Data effettiva della Cresima','date'],
    ['chiesa_cresima','Chiesa della Cresima'],
    ['ministro_nome','Nome del ministro'], ['ministro_qualifica','Qualifica del ministro'],
    ['annotazioni','Annotazioni','textarea']
  ]]
];
const campi = gruppi.flatMap(([,c])=>c);
const etichette = Object.fromEntries(campi.map(([k,t])=>[k,t]));
const necessario = new Set(['nome','cognome','data_cresima']);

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
    .voce{border:1px solid #222;display:grid;grid-template-columns:16mm 1fr;
          break-inside:avoid;page-break-inside:avoid;margin:3mm 0;min-height:44mm;font-size:10pt}
    .voce>div{padding:2.4mm;overflow-wrap:anywhere}.voce>div:first-child{border-right:1px solid #222}
    .voce p{margin:1.2mm 0}.voce strong{font-size:12pt}
    .firme{display:flex;justify-content:space-between;gap:4mm;margin-top:3mm;font-size:9pt}
    .indice{border-collapse:collapse;width:100%;font-size:11pt}
    .indice th,.indice td{border-bottom:1px solid #bbb;padding:2mm;text-align:left}
    .indice tr{break-inside:avoid}.indice thead{display:table-header-group}
    .azioni{padding:10px;background:#eee;font:13px Arial,sans-serif}
    .azioni button{padding:6px;margin-right:8px}.cert h1{margin:22mm 0 15mm}
    .cert .firma{margin-top:28mm;display:flex;justify-content:space-between}
    .cert .nominativo{text-align:center;font-size:19pt;font-weight:bold;margin:10mm 0}
    @media print{body{margin:0;max-width:none}.azioni{display:none}}
  `;
  d.head.append(st);
  const bar=el(d,'div','','azioni');
  for(const [t,f] of [['Stampa / Salva PDF',()=>w.print()],['Chiudi',()=>w.close()]]){
    const b=el(d,'button',t);b.onclick=f;bar.append(b);
  }
  d.body.append(bar);
  return {w,d};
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
  f.append(intestazione(d,h),el(d,'h1','REGISTRO DELLE CRESIME'));
  if(h.volume)f.append(el(d,'h2','Volume '+h.volume));
  const p=el(d,'p',`DAL ${h.periodo_dal?dataIT(h.periodo_dal):'________________'} AL ${h.periodo_al?dataIT(h.periodo_al):'________________'}`,'periodo');
  f.append(p);d.body.append(f);
}
function sponsor(r,prefix) {
  const n=nominativo(r[prefix+'_nome'],r[prefix+'_cognome']);
  return [r[prefix+'_qualifica'],n,unisci(r[prefix+'_parrocchia'],r[prefix+'_comune'])].filter(Boolean).join(' · ');
}
function attoStampa(d,r) {
  const v=el(d,'div','','voce'), n=el(d,'div','N. '+r.numero), b=el(d,'div','');
  b.append(
    el(d,'strong',nome(r)),
    el(d,'p',`Nato/a a ${testo(r.luogo_nascita)} il ${dataIT(r.data_nascita)}`),
    el(d,'p',`Figlio/a di ${testo(r.genitore1)} e di ${testo(r.genitore2)}`),
    el(d,'p',`Battesimo: ${testo(unisci(r.parrocchia_battesimo,r.comune_battesimo))} · ${dataIT(r.data_battesimo)}`),
    el(d,'p',`Cresima: ${dataIT(r.data_cresima)} · Chiesa: ${testo(r.chiesa_cresima)}`),
    el(d,'p','Ministro: '+testo([r.ministro_qualifica,r.ministro_nome].filter(Boolean).join(' '))),
    el(d,'p','Padrino o madrina: '+testo(sponsor(r,'padrino_madrina')))
  );
  const secondo=sponsor(r,'secondo_padrino_madrina');
  if(secondo)b.append(el(d,'p','Secondo padrino o madrina: '+secondo));
  b.append(el(d,'p','Annotazioni: '+testo(r.annotazioni)));
  const firme=el(d,'div','','firme');
  firme.append(el(d,'span','Timbro'),el(d,'span','Firma del Parroco __________________'));
  b.append(firme);v.append(n,b);return v;
}
function stampaPagine(d,rows) {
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
    f.append(el(d,'p',`Volume ${righe[0].volume} — Pagina ${righe[0].pagina}`,'pagina'));
    righe.forEach(r=>f.append(attoStampa(d,r)));
    d.body.append(f);
  }
  if(!pagine.length)d.body.append(el(d,'p','Nessun atto nel periodo selezionato.'));
}
function stampaIndice(d,rows) {
  const f=el(d,'section','','foglio');
  f.append(el(d,'h2','INDICE ALFABETICO DELLE CRESIME'));
  const t=el(d,'table','','indice'), th=el(d,'thead',''), tr=el(d,'tr','');
  ['Cognome e nome','Volume','Pagina','N. atto'].forEach(x=>tr.append(el(d,'th',x)));
  th.append(tr);t.append(th);
  const tb=el(d,'tbody','');
  for(const r of rows){
    const row=el(d,'tr','');
    [nome(r),r.volume,r.pagina,r.numero].forEach(x=>row.append(el(d,'td',testo(x))));
    tb.append(row);
  }
  t.append(tb);f.append(t);
  if(!rows.length)f.append(el(d,'p','Nessuna registrazione.'));
  d.body.append(f);
}
function stampaRegistro(d,ris,modo){
  if(modo==='tutto'||modo==='frontespizio')frontespizio(d,ris.copertina||{});
  if(modo==='tutto'||modo==='pagine')stampaPagine(d,arr(ris.atti));
  if(modo==='tutto'||modo==='indice')stampaIndice(d,arr(ris.indice_alfabetico));
}
function stampaCertificato(d,ris){
  const r=ris.atto||{},h=ris.parrocchia||{};
  const f=el(d,'section','','cert');
  f.append(intestazione(d,h),el(d,'p',unisci(h.indirizzo,h.comune,h.provincia)),
    el(d,'h1','CERTIFICATO DI CRESIMA'),
    el(d,'p',`Dal Registro delle Cresime — Volume ${testo(r.volume)}, pagina ${testo(r.pagina)}, atto n. ${testo(r.numero)}, risulta che`),
    el(d,'p',nome(r),'nominativo'),
    el(d,'p',`nato/a a ${testo(r.luogo_nascita)} il ${dataIT(r.data_nascita)},`));
  if(r.genitore1||r.genitore2)f.append(el(d,'p',`figlio/a di ${testo(r.genitore1)} e di ${testo(r.genitore2)},`));
  f.append(el(d,'p',`ha ricevuto il Sacramento della Confermazione il giorno ${dataIT(r.data_cresima)}${r.chiesa_cresima?' nella Chiesa di '+r.chiesa_cresima:''}.`));
  if(r.ministro_nome)f.append(el(d,'p','Ministro: '+[r.ministro_qualifica,r.ministro_nome].filter(Boolean).join(' ')));
  if(sponsor(r,'padrino_madrina'))f.append(el(d,'p','Padrino o madrina: '+sponsor(r,'padrino_madrina')));
  if(sponsor(r,'secondo_padrino_madrina'))f.append(el(d,'p','Secondo padrino o madrina: '+sponsor(r,'secondo_padrino_madrina')));
  f.append(el(d,'p','In fede.'),el(d,'p',`${h.comune||''}, ${dataIT(ris.data_rilascio)}`));
  const firma=el(d,'div','','firma');
  firma.append(el(d,'span','Timbro parrocchiale'),el(d,'span','Il Parroco __________________'));
  f.append(firma);d.body.append(f);
}
function Campo({k,t,ty,val,onChange,disabled}){
  return <label>{t}{necessario.has(k)?' *':''}
    {ty==='textarea'?<textarea value={val??''} onChange={e=>onChange(k,e.target.value)} disabled={disabled} rows={3}/>
      :ty==='qualifica'?<select value={val??''} onChange={e=>onChange(k,e.target.value)} disabled={disabled}>
        <option value="">Seleziona</option>
        {val&&!['padrino','madrina','Padrino','Madrina'].includes(val)&&<option value={val}>{val}</option>}
        <option value="padrino">Padrino</option><option value="madrina">Madrina</option>
        {val==='Padrino'&&<option value="Padrino">Padrino</option>}
        {val==='Madrina'&&<option value="Madrina">Madrina</option>}
      </select>
      :<input type={ty||'text'} max={ty==='date'?oggi():undefined} value={val??''}
        onChange={e=>onChange(k,e.target.value)} disabled={disabled} required={necessario.has(k)}/>}
  </label>;
}

export default function RegistroCresime(props) {
  return <RegistroCresimeInterno key={props.parrocchiaId} {...props}/>;
}

function RegistroCresimeInterno({parrocchiaId,onIndietro}) {
  const [aperto,setAperto]=useState(false);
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
  const [certCercato,setCertCercato]=useState(false);
  const lavoro=useRef(false);
  const p={p_parrocchia_id:parrocchiaId};

  useEffect(()=>{
    setAperto(false);setSezione('registrazione');setBusy(false);lavoro.current=false;
    setModo('');setForm(vuoto());setOriginale(null);setMotivo('');setStorico(null);
    setImpost({});setSalto(null);setStoricoNum(null);setCandidati([]);setRicercaCand('');
    setRighe([]);setFiltri({});setF(filtriVuoti());setStampa(stampaVuota());
    setRicercaCert('');setCertRows([]);setCertCercato(false);setErr('');setMsg('');
  },[parrocchiaId]);

  async function run(fn){
    if(lavoro.current)return;
    lavoro.current=true;setBusy(true);setErr('');setMsg('');
    try{await fn();}catch(e){setErr(e?.message||'Operazione non riuscita.');}
    finally{lavoro.current=false;setBusy(false);}
  }
  async function caricaImpost(){setImpost(await rpc('impostazioni',p));}
  async function caricaFiltri(){setFiltri(await rpc('filtri',p));}
  async function caricaCandidati(n=ricercaCand){
    setCandidati(arr(await rpc('candidati',{...p,p_celebrazione_id:null,p_nominativo:n||null})));
  }
  async function caricaRegistro(x=f){
    const r=await rpc('elenco',{...p,p_nominativo:x.n||null,p_anno:x.a?Number(x.a):null,p_volume:x.v||null});
    setRighe(arr(r));await caricaFiltri();
  }
  function apri(){
    setAperto(true);setSezione('registrazione');setModo('');
    run(()=>Promise.all([caricaImpost(),caricaFiltri(),caricaCandidati('')]));
  }
  function seleziona(s){
    if(modo&&!window.confirm('Chiudere la scheda senza salvare eventuali modifiche?'))return;
    setModo('');setSalto(null);setStorico(null);setSezione(s);
    run(async()=>{
      if(s==='registrazione')await Promise.all([caricaImpost(),caricaCandidati()]);
      if(s==='consultazione')await caricaRegistro();
      if(s==='stampe')await caricaFiltri();
      if(s==='impostazioni')await caricaImpost();
    });
  }
  function chiudiScheda(){
    setModo('');setForm(vuoto());setOriginale(null);setMotivo('');setStorico(null);
  }
  function torna(){
    if(modo&&!window.confirm('Chiudere la scheda senza salvare eventuali modifiche?'))return;
    chiudiScheda();setAperto(false);onIndietro?.();
  }
  function manuale(){
    setForm(vuoto());setOriginale(null);setMotivo('');setStorico(null);setModo('manuale');
  }
  function daCandidato(r){
    if(r.gia_registrato)return;
    run(async()=>{
      const dati=await rpc('dati',{...p,p_iscrizione_id:r.iscrizione_id,p_celebrazione_id:r.celebrazione_id||null});
      setForm(dati);setOriginale(null);setMotivo('');setStorico(null);
      setModo(dati.celebrazione_id?'celebrazione':'certificati');
    });
  }
  function apriScheda(r){
    run(async()=>{
      const x=await rpc('scheda',{...p,p_registrazione_id:r.id});
      if(!x.atto)throw new Error('Scheda non disponibile.');
      setForm(x.atto);setOriginale(x.atto);setModo('scheda');setMotivo('');setStorico(null);
    });
  }
  const cambia=(k,v)=>setForm(x=>({...x,[k]:v}));
  const cambiaImp=(k,v)=>{setImpost(x=>({...x,[k]:v}));setSalto(null);};

  function salvaAtto(){
    const dati=Object.fromEntries(campi.map(([k])=>[k,String(form[k]??'').trim()||null]));
    if(!dati.nome||!dati.cognome||!dati.data_cresima||dati.data_cresima>oggi()){
      setErr('Completa il nominativo e la data effettiva della Cresima.');return;
    }
    if(modo==='scheda'&&!motivo.trim()){setErr('Indica il motivo della rettifica.');return;}
    if(modo!=='scheda'&&!impost.numerazione_attiva){setErr('Configura prima la numerazione nelle impostazioni.');return;}
    if(!window.confirm(modo==='scheda'?'Confermare la rettifica dell’atto?':'Registrare definitivamente questo atto?'))return;
    run(async()=>{
      if(modo==='scheda'){
        const patch=Object.fromEntries(Object.entries(dati).filter(([k,v])=>v!==(String(originale?.[k]??'').trim()||null)));
        const a=await rpc('rettifica',{...p,p_registrazione_id:form.id,p_dati:patch,p_motivo:motivo.trim()});
        chiudiScheda();await caricaRegistro();setMsg(a.modificato?'Rettifica salvata.':'Nessuna modifica da salvare.');
      }else{
        const payload={...dati,anno_pastorale:form.anno_pastorale||null,
          iscrizione_id:form.iscrizione_id||null,celebrazione_id:form.celebrazione_id||null};
        const a=await rpc('inserisci',{...p,p_dati:payload,p_origine:modo});
        chiudiScheda();
        await Promise.all([caricaImpost(),caricaCandidati(),caricaFiltri()]);
        setMsg(a.gia_registrato?'Il nominativo risulta già registrato.':`Atto n. ${a.riferimenti.numero} registrato. Volume ${a.riferimenti.volume}, pagina ${a.riferimenti.pagina}.`);
      }
    });
  }
  function richiestaImpost(){
    const num=k=>impost[k]==null||impost[k]===''?null:Number(impost[k]);
    const args={...p,p_volume:String(impost.volume||'').trim(),p_pagina:num('pagina'),
      p_prossimo_numero:num('prossimo_numero'),p_posti_per_pagina:num('posti_per_pagina'),
      p_posti_preoccupati:num('posti_preoccupati')??0,p_conferma_salto:false,p_numero_atteso:null};
    if(!args.p_volume||![args.p_pagina,args.p_prossimo_numero,args.p_posti_per_pagina].every(n=>Number.isSafeInteger(n)&&n>0)
      ||!Number.isSafeInteger(args.p_posti_preoccupati)||args.p_posti_preoccupati<0||args.p_posti_preoccupati>=args.p_posti_per_pagina){
      setErr('Controlla volume, pagina, prossimo numero e posti per pagina.');return;
    }
    return args;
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
        const a=await rpc('stampa',{...p,p_volume:stampa.v||null,p_dal:stampa.dal||null,p_al:stampa.al||null});
        stampaRegistro(win.d,a,m);
      }catch(e){win.w.close();throw e;}
    });
  }
  function certificato(r){
    let win;try{win=finestra('Certificato di Cresima');}catch(e){setErr(e.message);return;}
    run(async()=>{
      try{stampaCertificato(win.d,await rpc('certificato',{...p,p_registrazione_id:r.id}));}
      catch(e){win.w.close();throw e;}
    });
  }
  function cercaCertificati(){
    run(async()=>{
      setCertRows(arr(await rpc('elenco',{...p,p_nominativo:ricercaCert||null,p_anno:null,p_volume:null})));
      setCertCercato(true);
    });
  }

  if(!parrocchiaId)return <p>Parrocchia non disponibile.</p>;
  if(!aperto)return <div style={{textAlign:'center',padding:'12px 0'}}>
    <button type="button" onClick={apri} style={{padding:'14px 22px',border:'1px solid #a68e62',borderRadius:10,background:'#fffaf0',color:'#735327',font:'inherit',cursor:'pointer'}}>
      📖 <strong>Apri il Registro delle Cresime</strong>
    </button>
  </div>;

  const mostraForm=!!modo;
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
    `}</style>
    <button type="button" onClick={torna} disabled={busy}>‹ Indietro</button>
    <h2>Registro delle Cresime</h2>
    <nav className="tabs" aria-label="Sezioni del registro">
      {[['registrazione','Registrazione'],['consultazione','Consultazione'],['stampe','Stampe e certificati'],['impostazioni','Impostazioni']].map(([s,t])=>
        <button key={s} type="button" aria-current={sezione===s?'page':undefined} disabled={busy} onClick={()=>seleziona(s)}>{t}</button>)}
    </nav>
    {err&&<p role="alert" className="error">{err}</p>}
    {msg&&<p role="status" className="success">{msg}</p>}
    {busy&&<p role="status">Operazione in corso…</p>}

    {sezione==='registrazione'&&<>
      {!impost.numerazione_attiva&&!busy&&<div className="alert">Prima di registrare un atto, configura la numerazione.
        <div><button onClick={()=>seleziona('impostazioni')}>Vai alle impostazioni</button></div></div>}
      {impost.numerazione_attiva&&<p className="ref">Volume {testo(impost.volume)} · Prossimo numero <strong>{testo(impost.prossimo_numero)}</strong></p>}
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
          <label>Volume<select value={f.v} onChange={e=>setF(x=>({...x,v:e.target.value}))}><option value="">Tutti i volumi</option>
            {arr(filtri.volumi).map(v=><option key={v}>{v}</option>)}</select></label>
        </div>
        <button type="submit" className="pr" disabled={busy}>Cerca nel registro</button>
        <button type="button" disabled={busy} onClick={()=>{const x=filtriVuoti();setF(x);run(()=>caricaRegistro(x));}}>Azzera filtri</button>
      </form></article>
      <h3>{righe.length} registrazioni</h3>
      {!busy&&!righe.length&&<p className="muted">Nessuna registrazione trovata.</p>}
      {righe.map(r=><article key={r.id}>
        <strong>{nome(r)}</strong>
        <p>Atto n. {r.numero} · Volume {r.volume} · Pagina {r.pagina}</p>
        <p className="muted">Cresima: {dataIT(r.data_cresima)} · {r.chiesa_cresima||'—'}</p>
        <button disabled={busy} onClick={()=>apriScheda(r)}>Apri scheda</button>
        <button disabled={busy} onClick={()=>certificato(r)}>Stampa certificato</button>
      </article>)}
    </>}

    {mostraForm&&<article>
      <h3>{modo==='scheda'?'Atto: '+nome(form):'Nuova registrazione'}</h3>
      {modo==='scheda'?<p className="ref">Atto n. {form.numero} · Volume {form.volume} · Pagina {form.pagina}</p>:
        <p className="muted">Verifica i dati prima della registrazione definitiva. Il numero sarà assegnato automaticamente.</p>}
      <form onSubmit={e=>{e.preventDefault();salvaAtto();}}>
        {gruppi.map(([titolo,lista])=><div className="form-section" key={titolo}>
          <h4>{titolo}</h4>
          <div className="fields">{lista.map(([k,t,ty])=><Campo key={k} k={k} t={t} ty={ty} val={form[k]} onChange={cambia} disabled={busy}/>)}</div>
        </div>)}
        {modo==='scheda'&&<label>Motivo della rettifica *<textarea rows={2} value={motivo} onChange={e=>setMotivo(e.target.value)}/></label>}
        <button type="submit" className="pr" disabled={busy}>{modo==='scheda'?'Salva rettifica':'Registra definitivamente'}</button>
        {modo==='scheda'&&<button type="button" disabled={busy} onClick={()=>certificato(form)}>Stampa certificato registrato</button>}
        <button type="button" disabled={busy} onClick={chiudiScheda}>Chiudi</button>
      </form>
      {modo==='scheda'&&<details onToggle={e=>{if(e.currentTarget.open&&!storico)run(async()=>setStorico(arr(await rpc('rettifiche_elenco',{...p,p_registrazione_id:form.id}))));}}>
        <summary>Storico delle rettifiche</summary>
        {storico&&storico.length===0&&<p>Nessuna rettifica.</p>}
        {storico?.map(r=><article className="hist" key={r.id}>
          <strong>{dataOra(r.creato_il)}</strong><p>{r.motivo}</p>
          <p className="muted">Identificativo operatore: {testo(r.operatore_id)}</p>
          {campi.filter(([k])=>r.dati_precedenti?.[k]!==r.dati_successivi?.[k]).map(([k])=>
            <p key={k}><strong>{etichette[k]}:</strong> {testo(r.dati_precedenti?.[k])} → {testo(r.dati_successivi?.[k])}</p>)}
        </article>)}
      </details>}
    </article>}

    {sezione==='stampe'&&<>
      <article>
        <h3>Registro delle Cresime</h3>
        <div className="fields">
          <label>Volume<select value={stampa.v} onChange={e=>setStampa(x=>({...x,v:e.target.value}))}>
            <option value="">Tutti i volumi</option>{arr(filtri.volumi).map(v=><option key={v}>{v}</option>)}</select></label>
          <label>Dal<input type="date" value={stampa.dal} onChange={e=>setStampa(x=>({...x,dal:e.target.value}))}/></label>
          <label>Al<input type="date" value={stampa.al} onChange={e=>setStampa(x=>({...x,al:e.target.value}))}/></label>
        </div>
        <p className="muted">Il periodo viene riportato sulla copertina. Lascia i campi vuoti per stampare tutti gli atti disponibili.</p>
        <button className="pr" disabled={busy} onClick={()=>stampaRegistroUI('tutto')}>Stampa registro completo</button>
        <button disabled={busy} onClick={()=>stampaRegistroUI('frontespizio')}>Solo copertina</button>
        <button disabled={busy} onClick={()=>stampaRegistroUI('pagine')}>Pagine degli atti</button>
        <button disabled={busy} onClick={()=>stampaRegistroUI('indice')}>Indice alfabetico</button>
      </article>
      <article>
        <h3>Certificati di Cresima</h3>
        <form onSubmit={e=>{e.preventDefault();cercaCertificati();}}>
          <label>Cognome e nome<input value={ricercaCert} onChange={e=>setRicercaCert(e.target.value)}/></label>
          <button type="submit" className="pr" disabled={busy}>Cerca certificato</button>
        </form>
        {certCercato&&!certRows.length&&<p>Nessun atto trovato.</p>}
        {certRows.map(r=><div className="riga" key={r.id}>
          <p><strong>{nome(r)}</strong><br/><span className="muted">Atto {r.numero} · {dataIT(r.data_cresima)}</span></p>
          <button disabled={busy} onClick={()=>certificato(r)}>Stampa certificato</button>
        </div>)}
      </article>
    </>}

    {sezione==='impostazioni'&&<>
      <article>
        <h3>Numerazione del registro</h3>
        <p className="ref">Ultimo atto registrato: <strong>{impost.ultimo_numero??'Nessuno'}</strong>
          {impost.numero_atteso!=null&&<> · Numero atteso: <strong>{impost.numero_atteso}</strong></>}</p>
        <p className="muted">Imposta il primo numero o modifica il prossimo atto. La numerazione prosegue automaticamente; eventuali salti richiedono conferma.</p>
        <form onSubmit={e=>{e.preventDefault();salvaImpost();}}>
          <div className="fields">
            {[['volume','Volume'],['pagina','Pagina'],['prossimo_numero','Prossimo numero'],['posti_per_pagina','Atti per pagina'],['posti_preoccupati','Posti già occupati sul registro cartaceo']].map(([k,t])=>
              <label key={k}>{t}<input required={k!=='posti_preoccupati'} type={k==='volume'?'text':'number'}
                min={k==='posti_preoccupati'?0:k==='volume'?undefined:1} step={k==='volume'?undefined:1}
                value={impost[k]??''} disabled={busy} onChange={e=>cambiaImp(k,e.target.value)}/></label>)}
          </div>
          <button type="submit" className="pr" disabled={busy}>Salva impostazioni</button>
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
