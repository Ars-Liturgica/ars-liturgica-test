import React, { useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "../../../supabaseClient";
import { leggiConfigurazioneCresima } from "./IscrizioniCresima";

// Card 06 — modello visuale del CalendarioCatechismo, archivio Cresima separato.
// Un solo componente per il gestionale e la consultazione delle famiglie.
const dataISO = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
const giorno = d => d.toLocaleDateString("it-IT", {weekday:"long",day:"numeric",month:"long",year:"numeric"});
function partiData(valore, fuso) {
  const parti = new Intl.DateTimeFormat("it-IT", {timeZone:fuso,year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).formatToParts(new Date(valore));
  const p = Object.fromEntries(parti.map(x=>[x.type,x.value]));
  return {data:`${p.year}-${p.month}-${p.day}`,ora:`${p.hour}:${p.minute}`};
}
const daISO = s => new Date(s+"T12:00:00");
const vuoto = (d, gruppi=[]) => ({id:null,titolo:"",data:dataISO(d),ora:"17:00",fine:"",luogo:"",descrizione:"",gruppi,presenze:true,ripeti:false,fino:""});
const nomi = e => (e.gruppi||[]).map(g=>g.nome).filter(Boolean).join(", ");
const normalize = s => (s||"").replace(/\s+/g," ").trim();

export default function CalendarioCresima({parrocchiaId, utenteId=null, sessione=null, solaLettura=false, onRiprovaSessione}) {
  const [vista,setVista]=useState("mese");
  const [periodo,setPeriodo]=useState(new Date());
  const [scelto,setScelto]=useState(new Date());
  const [gruppi,setGruppi]=useState([]);
  const [eventi,setEventi]=useState([]);
  const [anno,setAnno]=useState("");
  const [fuso,setFuso]=useState("Europe/Rome");
  const [filtro,setFiltro]=useState("");
  const [versione,setVersione]=useState(0);
  const [form,setForm]=useState(null);
  const [carica,setCarica]=useState(true);
  const [errore,setErrore]=useState("");
  const [erroreForm,setErroreForm]=useState("");
  const [messaggio,setMessaggio]=useState("");
  const [busy,setBusy]=useState(false);
  const lock=useRef(false);
  const requestId=useRef(0);

  useEffect(()=>{
    let attivo=true;
    setCarica(true);setErrore("");setEventi([]);setGruppi([]);setAnno("");
    async function caricaDati(){
      try {
        if(!parrocchiaId) throw new Error("Parrocchia non disponibile.");
        if(solaLettura){
          if(!utenteId||!sessione)throw new Error("Sessione non disponibile.");
          const {data,error}=await supabase.rpc("ars_cresima_calendario_fedele",{p_parrocchia_id:parrocchiaId,p_utente_id:utenteId,p_sessione:sessione});
          if(error)throw error;
          if(!Array.isArray(data))throw new Error("Risposta del calendario non disponibile.");
          if(attivo){setEventi(data);setFuso("Europe/Rome");}
        }else{
          const cfg=await leggiConfigurazioneCresima(parrocchiaId,true);
          if(!cfg?.anno_pastorale)throw new Error("Imposta prima l’anno pastorale della Cresima.");
          const {data,error}=await supabase.rpc("ars_cresima_calendario_quadro",{p_parrocchia_id:parrocchiaId,p_anno_pastorale:cfg.anno_pastorale});
          if(error)throw error;
          if(!Array.isArray(data?.gruppi)||!Array.isArray(data?.eventi))throw new Error("Risposta del calendario non disponibile.");
          if(attivo){setAnno(data.anno_pastorale);setFuso(data.fuso_orario||"Europe/Rome");setGruppi(data.gruppi);setEventi(data.eventi);setFiltro(f=>data.gruppi.some(g=>g.id===f)?f:"");}
        }
      }catch(e){if(attivo)setErrore(e?.message||"Calendario non disponibile.");}
      finally{if(attivo)setCarica(false);}
    }
    caricaDati();
    return()=>{attivo=false;};
  },[parrocchiaId,utenteId,sessione,solaLettura,versione]);

  useEffect(()=>{
    ++requestId.current;
    setForm(null);setMessaggio("");setErroreForm("");setFiltro("");setBusy(false);
    return()=>{++requestId.current;};
  },[parrocchiaId,utenteId,solaLettura]);

  const giorni=useMemo(()=>{
    const start=vista==="settimana"?new Date(periodo.getFullYear(),periodo.getMonth(),periodo.getDate()):new Date(periodo.getFullYear(),periodo.getMonth(),1);
    if(vista==="agenda")return Array.from({length:new Date(periodo.getFullYear(),periodo.getMonth()+1,0).getDate()},(_,i)=>new Date(periodo.getFullYear(),periodo.getMonth(),i+1));
    start.setDate(start.getDate()-((start.getDay()+6)%7));
    const end=vista==="settimana"?new Date(start.getFullYear(),start.getMonth(),start.getDate()+6):new Date(periodo.getFullYear(),periodo.getMonth()+1,0);
    if(vista==="mese")end.setDate(end.getDate()+6-((end.getDay()+6)%7));
    const a=[];for(let d=new Date(start);d<=end;d.setDate(d.getDate()+1))a.push(new Date(d));
    return a;
  },[periodo,vista]);
  const ultimo=giorni[giorni.length-1];
  const visibili=useMemo(()=>eventi.filter(e=>!filtro||(e.gruppi||[]).some(g=>g.id===filtro)),[eventi,filtro]);
  const perGiorno=useMemo(()=>{
    const m=new Map();
    for(const e of visibili){
      const k=partiData(e.data_ora_inizio,fuso).data;
      if(!m.has(k))m.set(k,[]);
      m.get(k).push(e);
    }
    return m;
  },[visibili,fuso]);
  const delGiorno=d=>perGiorno.get(dataISO(d))||[];
  const oraEvento=e=>partiData(e,fuso).ora;
  const nomePeriodo=vista==="settimana"?`${giorni[0].toLocaleDateString("it-IT")} – ${ultimo.toLocaleDateString("it-IT")}`:periodo.toLocaleDateString("it-IT",{month:"long",year:"numeric"});
  const cambia=(k,v)=>setForm(f=>f?{...f,[k]:v}:f);
  function sposta(n){
    const d=vista==="settimana"?new Date(periodo.getFullYear(),periodo.getMonth(),periodo.getDate()+7*n):new Date(periodo.getFullYear(),periodo.getMonth()+n,1);
    setPeriodo(d);setScelto(d);
  }
  function apri(e){
    setErroreForm("");setMessaggio("");
    if(!e){setForm(vuoto(scelto,filtro?[filtro]:gruppi.length===1?[gruppi[0].id]:[]));return;}
    const p=partiData(e.data_ora_inizio,fuso);
    setForm({...vuoto(daISO(p.data),(e.gruppi||[]).map(g=>g.id)),id:e.id,titolo:e.titolo,ora:p.ora,fine:e.data_ora_fine?oraEvento(e.data_ora_fine):"",luogo:e.luogo||"",descrizione:e.descrizione||"",presenze:e.registra_presenze!==false,serie:!!e.serie_id});
  }
  async function salva(annulla=false){
    if(solaLettura||!form||lock.current||!anno)return;
    const f=form;
    setErroreForm("");setMessaggio("");
    if(!annulla&&(!normalize(f.titolo)||!f.data||!f.ora||!f.gruppi.length||(!f.id&&f.ripeti&&!f.fino))){setErroreForm("Compila titolo, data, ora, gruppi e, se necessario, data finale.");return;}
    if(!annulla&&f.fine&&f.fine<=f.ora){setErroreForm("L’ora di fine deve essere successiva all’inizio.");return;}
    lock.current=true;setBusy(true);
    const id=requestId.current;
    try{
      const args={p_parrocchia_id:parrocchiaId,p_anno_pastorale:anno,p_evento_id:f.id,p_gruppi:f.gruppi,p_titolo:normalize(f.titolo),p_data:f.data,p_ora:f.ora,p_ora_fine:f.fine||null,p_descrizione:f.descrizione||null,p_luogo:normalize(f.luogo)||null,p_registra_presenze:f.presenze,p_ripeti_fino:!f.id&&f.ripeti?f.fino:null,p_annulla:annulla};
      const {data,error}=await supabase.rpc("ars_cresima_calendario_salva",args);
      if(error||!data?.ok)throw error||new Error("Operazione non confermata.");
      if(id===requestId.current){
        const d=daISO(f.data);setPeriodo(d);setScelto(d);setForm(null);setVersione(v=>v+1);setMessaggio(data.messaggio||"Calendario aggiornato.");
      }
    }catch(e){if(id===requestId.current)setErroreForm(e?.message||"Salvataggio non riuscito.");}
    finally{lock.current=false;if(id===requestId.current)setBusy(false);}
  }
  function riprova(){if(solaLettura&&/sessione/i.test(errore)&&onRiprovaSessione){onRiprovaSessione();}else{setVersione(v=>v+1);}}
  const appuntamentiGiorno=delGiorno(scelto);
  return <section className="ars-cc-cresima" aria-label="Calendario incontri della Cresima">
    <style>{CSS}</style>
    <header>
      <div><h3>Calendario incontri</h3><p>{solaLettura?"Gli appuntamenti del tuo gruppo di Cresima":"Programmazione degli incontri della Cresima"}{anno&&` · ${anno}`}</p></div>
      {!solaLettura&&<button type="button" className="cc-primary" disabled={carica||busy||!!errore||!gruppi.length} onClick={()=>apri(null)}>+ Nuovo appuntamento</button>}
    </header>
    <details><summary>Come utilizzare questa pagina</summary><p>{solaLettura?"Scegli un giorno per consultare i tuoi appuntamenti.":"Crea un appuntamento indicando data, orario e gruppi destinatari. Puoi programmare anche incontri settimanali e scegliere per quali incontri registrare le presenze."}</p></details>
    {messaggio&&<p role="status">{messaggio}</p>}
    {!solaLettura&&!carica&&!errore&&!gruppi.length&&<p>Non sono ancora stati creati gruppi di catechismo. Crea un gruppo dalla Card 05.</p>}
    {!solaLettura&&gruppi.length>1&&<label className="cc-filter">Gruppo di catechismo<select value={filtro} disabled={busy} onChange={e=>setFiltro(e.target.value)}><option value="">Tutti i gruppi</option>{gruppi.map(g=><option key={g.id} value={g.id}>{g.nome} · {g.anno_percorso}° anno</option>)}</select></label>}
    {!solaLettura&&form&&<form className="cc-form" onSubmit={e=>{e.preventDefault();salva();}}>
      <h4>{form.id?"Modifica appuntamento":"Nuovo appuntamento"}</h4>
      <fieldset disabled={busy||carica}>
        <label>Titolo<input required maxLength={200} value={form.titolo} onChange={e=>cambia("titolo",e.target.value)}/></label>
        <div className="cc-fields">
          <label>Data<input type="date" required value={form.data} onChange={e=>cambia("data",e.target.value)}/></label>
          <label>Ora di inizio<input type="time" required value={form.ora} onChange={e=>cambia("ora",e.target.value)}/></label>
          <label>Ora di fine (facoltativa)<input type="time" value={form.fine} onChange={e=>cambia("fine",e.target.value)}/></label>
          <label>Luogo (facoltativo)<input value={form.luogo} onChange={e=>cambia("luogo",e.target.value)}/></label>
        </div>
        <label>Descrizione<textarea rows={3} value={form.descrizione} onChange={e=>cambia("descrizione",e.target.value)}/></label>
        <fieldset><legend>Gruppi destinatari</legend>
          <label className="cc-check"><input type="checkbox" checked={gruppi.length>0&&gruppi.every(g=>form.gruppi.includes(g.id))} onChange={e=>cambia("gruppi",e.target.checked?gruppi.map(g=>g.id):[])}/> Tutti i gruppi</label>
          {gruppi.map(g=><label key={g.id} className="cc-check"><input type="checkbox" checked={form.gruppi.includes(g.id)} onChange={e=>cambia("gruppi",e.target.checked?[...form.gruppi,g.id]:form.gruppi.filter(id=>id!==g.id))}/>{g.nome} · {g.anno_percorso}° anno</label>)}
        </fieldset>
        {!form.id&&<><label className="cc-check"><input type="checkbox" checked={form.ripeti} onChange={e=>cambia("ripeti",e.target.checked)}/> Ripeti ogni settimana</label>{form.ripeti&&<label>Ripeti fino al<input type="date" min={form.data} required value={form.fino} onChange={e=>cambia("fino",e.target.value)}/></label>}</>}
        <label className="cc-check"><input type="checkbox" checked={form.presenze} onChange={e=>cambia("presenze",e.target.checked)}/> Registra le presenze per questo incontro</label>
        {form.id&&form.serie&&<p>La modifica riguarda questo singolo appuntamento.</p>}
      </fieldset>
      {erroreForm&&<p role="alert" className="cc-error">{erroreForm}</p>}
      <div className="cc-actions"><button type="button" disabled={busy} onClick={()=>setForm(null)}>Chiudi</button><button type="submit" disabled={busy||carica} className="cc-primary">{busy?"Salvataggio…":"Salva appuntamento"}</button>{form.id&&<button type="button" disabled={busy} className="cc-error" onClick={()=>{if(window.confirm("Annullare questo appuntamento per tutti i gruppi destinatari?"))salva(true);}}>Annulla appuntamento</button>}</div>
    </form>}
    <div className="cc-toolbar">
      <button type="button" onClick={()=>sposta(-1)} aria-label="Periodo precedente">‹</button><strong>{nomePeriodo}</strong><button type="button" onClick={()=>sposta(1)} aria-label="Periodo successivo">›</button>
      <button type="button" onClick={()=>{const d=daISO(partiData(new Date(),fuso).data);setPeriodo(d);setScelto(d);}}>Oggi</button>
      {[["mese","Mese"],["settimana","Settimana"],["agenda","Agenda"]].map(([id,t])=><button type="button" key={id} aria-pressed={vista===id} className={vista===id?"cc-active":""} onClick={()=>{setPeriodo(scelto);setVista(id);}}>{t}</button>)}
    </div>
    {carica?<p role="status">Caricamento calendario…</p>:errore?<p role="alert" className="cc-error">{errore} <button type="button" onClick={riprova}>Riprova</button></p>:
      <div className="cc-layout"><div>
        {vista==="agenda"?<div>{!giorni.some(d=>delGiorno(d).length>0)&&<p>Nessun appuntamento nel periodo.</p>}{giorni.map(d=>delGiorno(d).length>0&&<section key={dataISO(d)}><h4>{giorno(d)}</h4>{delGiorno(d).map(e=><button type="button" key={e.id} className="cc-agenda" onClick={()=>setScelto(d)}>{oraEvento(e.data_ora_inizio)} · {e.titolo} {nomi(e)&&`— ${nomi(e)}`}</button>)}</section>)}</div>:
        <><div className="cc-grid cc-week">{["LUN","MAR","MER","GIO","VEN","SAB","DOM"].map(x=><span key={x}>{x}</span>)}</div><div className="cc-grid">{giorni.map(d=>{const es=delGiorno(d);return <button type="button" key={dataISO(d)} aria-label={giorno(d)} aria-pressed={dataISO(d)===dataISO(scelto)} className={`cc-day ${dataISO(d)===dataISO(scelto)?"cc-selected":""} ${vista==="mese"&&d.getMonth()!==periodo.getMonth()?"cc-muted":""}`} onClick={()=>setScelto(d)}><strong>{d.getDate()}</strong>{es.slice(0,4).map(e=><span className="cc-event" key={e.id}>{oraEvento(e.data_ora_inizio)} {e.titolo}</span>)}{es.length>4&&<small>+ {es.length-4} altri</small>}</button>;})}</div></>}
      </div>
      <aside><h4>{giorno(scelto)}</h4>{!appuntamentiGiorno.length&&<p>Nessun appuntamento previsto.</p>}{appuntamentiGiorno.map(e=><article key={e.id}>
        <strong>{oraEvento(e.data_ora_inizio)}{e.data_ora_fine&&` – ${oraEvento(e.data_ora_fine)}`} · {e.titolo}</strong>
        {nomi(e)&&<p>{nomi(e)}</p>}{e.luogo&&<p>{e.luogo}</p>}{e.descrizione&&<p style={{whiteSpace:"pre-wrap"}}>{e.descrizione}</p>}
        {!solaLettura&&<><p>{e.registra_presenze?"Registro presenze previsto":"Presenze non previste"}</p><button type="button" disabled={busy} onClick={()=>apri(e)}>Modifica / annulla</button></>}
      </article>)}</aside>
      </div>}
  </section>;
}
const CSS=`.ars-cc-cresima{color:#243c40;min-width:0;text-align:left}.ars-cc-cresima header,.ars-cc-cresima .cc-toolbar,.ars-cc-cresima .cc-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap;justify-content:space-between}.ars-cc-cresima h3{font:700 1.65rem Georgia,serif;margin:0}.ars-cc-cresima h4{font:700 1.15rem Georgia,serif;margin:10px 0}.ars-cc-cresima button{font:inherit;cursor:pointer;background:#fffdf8;color:#79551f;border:1px solid #c7b38d;border-radius:8px;padding:8px 12px}.ars-cc-cresima button:disabled{opacity:.55;cursor:default}.ars-cc-cresima button.cc-primary,.ars-cc-cresima button.cc-active{background:#a77b28;color:white;border-color:#a77b28;font-weight:700}.ars-cc-cresima details,.ars-cc-cresima .cc-form,.ars-cc-cresima aside{border:1px solid #ded5c4;background:#fffaf0;border-radius:12px;padding:14px;margin:12px 0}.ars-cc-cresima summary{cursor:pointer;font-weight:700}.ars-cc-cresima label{display:flex;flex-direction:column;gap:5px;margin:8px 0}.ars-cc-cresima input:not([type=checkbox]),.ars-cc-cresima textarea,.ars-cc-cresima select{font:inherit;box-sizing:border-box;width:100%;padding:9px;border:1px solid #c7b38d;border-radius:7px;background:white;color:#243c40}.ars-cc-cresima .cc-filter{max-width:480px}.ars-cc-cresima fieldset{border:0;padding:0;min-width:0}.ars-cc-cresima fieldset fieldset{border:1px solid #ded5c4;border-radius:8px;padding:9px;margin:10px 0}.ars-cc-cresima .cc-check{flex-direction:row;align-items:center;gap:9px}.ars-cc-cresima .cc-fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px}.ars-cc-cresima .cc-toolbar{justify-content:flex-start;margin:16px 0}.ars-cc-cresima .cc-toolbar strong{min-width:120px;text-transform:capitalize}.ars-cc-cresima .cc-layout{display:grid;grid-template-columns:minmax(0,2fr) minmax(210px,1fr);gap:14px}.ars-cc-cresima .cc-grid{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px}.ars-cc-cresima .cc-week{text-align:center;font-size:.75rem;font-weight:bold;margin-bottom:6px}.ars-cc-cresima button.cc-day{min-height:84px;min-width:0;padding:5px;text-align:left;display:flex;flex-direction:column;gap:3px;color:#243c40;overflow:hidden}.ars-cc-cresima .cc-day.cc-selected{outline:2px solid #a77b28;outline-offset:-2px;background:#fff2d6}.ars-cc-cresima .cc-muted{opacity:.55}.ars-cc-cresima .cc-event{display:block;width:100%;box-sizing:border-box;padding:3px;background:#dcece3;border-radius:4px;font-size:.72rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#285d48}.ars-cc-cresima aside{margin:0}.ars-cc-cresima article{border-top:1px solid #ded5c4;padding:12px 0;overflow-wrap:anywhere}.ars-cc-cresima article p{margin:6px 0}.ars-cc-cresima .cc-agenda{display:block;text-align:left;width:100%;margin:5px 0}.ars-cc-cresima .cc-error{color:#a02d28}.ars-cc-cresima .cc-actions{justify-content:flex-end;margin-top:12px}@media(max-width:850px){.ars-cc-cresima .cc-layout{grid-template-columns:1fr}}@media(max-width:520px){.ars-cc-cresima button.cc-day{min-height:62px;padding:3px}.ars-cc-cresima .cc-event{font-size:.64rem}.ars-cc-cresima .cc-grid{gap:2px}}`;

