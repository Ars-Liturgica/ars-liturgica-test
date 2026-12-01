import React, { useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "../../../supabaseClient";

const dataISO = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const ora = d => new Date(d).toLocaleTimeString('it-IT',{hour:'2-digit',minute:'2-digit'});
const giorno = d => new Date(d).toLocaleDateString('it-IT',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
const vuoto = (d,gruppi=[]) => ({titolo:'',data:dataISO(d),ora:'17:00',fine:'',luogo:'',descrizione:'',gruppi,presenze:true,notifica:true,ripeti:false,fino:'',id:null});

// La stessa interfaccia potrà essere montata nell'area Il mio gruppo.
// Senza utenteId usa le RPC degli operatori; in modalità fedele usa solo la RPC di lettura.
export default function CalendarioCatechismo({parrocchiaId, annoPastorale, utenteId=null, gruppoAnnualeId=null, nomeGruppo='', solaLettura=false}) {
  const sessione = utenteId ? sessionStorage.getItem('ars_sessione_chat') : null;
  const [vista,setVista]=useState('mese');
  const [periodo,setPeriodo]=useState(new Date());
  const [scelto,setScelto]=useState(new Date());
  const [gruppi,setGruppi]=useState([]);
  const [filtro,setFiltro]=useState('');
  const [eventi,setEventi]=useState([]);
  const [versione,setVersione]=useState(0);
  const [form,setForm]=useState(null);
  const [carica,setCarica]=useState(true);
  const [errore,setErrore]=useState('');
  const [erroreGruppi,setErroreGruppi]=useState('');
  const [erroreForm,setErroreForm]=useState('');
  const [messaggio,setMessaggio]=useState('');
  const [busy,setBusy]=useState(false);
  const lock=useRef(false);
  const giorni=useMemo(()=>{
    const start=vista==='settimana'?new Date(periodo.getFullYear(),periodo.getMonth(),periodo.getDate()):new Date(periodo.getFullYear(),periodo.getMonth(),1);
    if(vista==='agenda')return Array.from({length:new Date(periodo.getFullYear(),periodo.getMonth()+1,0).getDate()},(_,i)=>new Date(periodo.getFullYear(),periodo.getMonth(),i+1));
    start.setDate(start.getDate()-((start.getDay()+6)%7));
    const end=vista==='settimana'?new Date(start.getFullYear(),start.getMonth(),start.getDate()+6):new Date(periodo.getFullYear(),periodo.getMonth()+1,0);
    if(vista==='mese')end.setDate(end.getDate()+6-((end.getDay()+6)%7));
    const a=[];for(let d=new Date(start);d<=end;d.setDate(d.getDate()+1))a.push(new Date(d));return a;
  },[periodo,vista]);
  const dal=giorni[0].toISOString();
  const ultimo=giorni[giorni.length-1];
  const al=new Date(ultimo.getFullYear(),ultimo.getMonth(),ultimo.getDate()+1).toISOString();
  useEffect(()=>{let attivo=true;setGruppi([]);setFiltro('');setErroreGruppi('');setForm(null);
    if(!solaLettura&&parrocchiaId)(async()=>{try{const {data,error}=await supabase.rpc(utenteId?'ars_comunione_calendario_gruppi_fedele':'ars_comunione_calendario_gruppi',utenteId?{p_parrocchia_id:parrocchiaId,p_utente_id:utenteId,p_sessione:sessione}:{p_parrocchia_id:parrocchiaId});if(error)throw error;if(attivo)setGruppi((data||[]).filter(g=>(!utenteId||g.catechista===true)&&(!annoPastorale||g.anno_pastorale===annoPastorale)));}catch(e){if(attivo)setErroreGruppi(e.message||'Gruppi non disponibili.');}})();
    return()=>{attivo=false;};
  },[parrocchiaId,annoPastorale,solaLettura,utenteId,sessione]);
  useEffect(()=>{let attivo=true;setCarica(true);setErrore('');setEventi([]);
    (async()=>{try{
      if(!parrocchiaId||(solaLettura&&(!utenteId||!gruppoAnnualeId)))throw new Error('Profilo o gruppo non disponibile.');
      const args={p_parrocchia_id:parrocchiaId,p_data_dal:dal,p_data_al:al,p_gruppo_annuale_id:solaLettura?gruppoAnnualeId:(filtro||null)};
      if(utenteId){args.p_utente_id=utenteId;args.p_sessione=sessione;}
      const {data,error}=await supabase.rpc(utenteId?'ars_comunione_calendario_fedele':'ars_comunione_calendario_elenco',args);
      if(error)throw error;if(attivo)setEventi(Array.isArray(data)?data:[]);
    }catch(e){if(attivo)setErrore(e.message||'Calendario non disponibile.');}finally{if(attivo)setCarica(false);}})();return()=>{attivo=false;};
  },[parrocchiaId,utenteId,gruppoAnnualeId,solaLettura,dal,al,filtro,versione,sessione]);
  const visibili=eventi.filter(e=>(!utenteId||solaLettura||(e.gruppi||[]).some(g=>g.catechista===true))&&(solaLettura||!annoPastorale||(e.gruppi||[]).some(g=>g.anno_pastorale===annoPastorale)));
  const delGiorno=d=>{const a=new Date(d.getFullYear(),d.getMonth(),d.getDate());const b=new Date(d.getFullYear(),d.getMonth(),d.getDate()+1);return visibili.filter(e=>new Date(e.data_ora_inizio)<b&&(new Date(e.data_ora_inizio)>=a||(e.data_ora_fine&&new Date(e.data_ora_fine)>a)));};
  function sposta(n){const d=vista==='settimana'?new Date(periodo.getFullYear(),periodo.getMonth(),periodo.getDate()+7*n):new Date(periodo.getFullYear(),periodo.getMonth()+n,1);setPeriodo(d);setScelto(d);}
  const cambia=(k,v)=>setForm(f=>({...f,[k]:v}));
  function apri(e){setErroreForm('');setMessaggio('');if(!e){setForm(vuoto(scelto,filtro?[filtro]:gruppi.length===1?[gruppi[0].id]:[]));return;}const d=new Date(e.data_ora_inizio);setForm({...vuoto(d,(e.gruppi||[]).map(g=>g.id)),id:e.id,titolo:e.titolo,ora:ora(d),fine:e.data_ora_fine?ora(e.data_ora_fine):'',luogo:e.luogo||'',descrizione:e.descrizione||'',presenze:e.registra_presenze,notifica:e.invia_notifica});}
  async function salva(annulla=false){if(!form||lock.current)return;setErroreForm('');setMessaggio('');
    if(!annulla&&(!form.titolo.trim()||!form.data||!form.ora||(!form.id&&!form.gruppi.length)||(!form.id&&form.ripeti&&!form.fino))){setErroreForm('Compila titolo, data, ora, gruppi e, se necessario, data finale.');return;}
    lock.current=true;setBusy(true);
    try{const args={p_parrocchia_id:parrocchiaId,p_titolo:form.titolo.trim(),p_data:form.data,p_ora:form.ora,p_ora_fine:form.fine||null,p_descrizione:form.descrizione||null,p_luogo:form.luogo||null,p_registra_presenze:form.presenze,p_invia_notifica:form.notifica};
      if(form.id){args.p_evento_id=form.id;args.p_annulla=annulla;}else{args.p_gruppi=form.gruppi;args.p_ripeti_fino=form.ripeti?form.fino:null;}
      if(utenteId){args.p_utente_id=utenteId;args.p_sessione=sessione;}
      const rpc=(form.id?'ars_comunione_calendario_modifica_evento':'ars_comunione_calendario_crea_evento')+(utenteId?'_catechista':'');
      const {data,error}=await supabase.rpc(rpc,args);if(error||!data?.ok)throw error||new Error('Operazione non confermata.');
      const d=new Date(form.data+'T12:00:00');setPeriodo(d);setScelto(d);setForm(null);setVersione(v=>v+1);setMessaggio(data.messaggio||'Calendario aggiornato.');
    }catch(e){setErroreForm(e.message||'Salvataggio non riuscito.');}finally{lock.current=false;setBusy(false);}}
  const nomePeriodo=vista==='settimana'?`${dataISO(giorni[0]).split('-').reverse().join('/')} – ${dataISO(ultimo).split('-').reverse().join('/')}`:periodo.toLocaleDateString('it-IT',{month:'long',year:'numeric'});
  const nomi=e=>(e.gruppi||[]).filter(g=>!annoPastorale||g.anno_pastorale===annoPastorale).map(g=>g.nome).join(', ');
  return <section className="ars-cc"><style>{CSS}</style><header><div><h3>Calendario incontri</h3><p>{solaLettura?nomeGruppo:'Appuntamenti dei gruppi di catechismo'} {annoPastorale&&`· ${annoPastorale}`}</p></div>{!solaLettura&&<button className="cc-primary" disabled={busy||!gruppi.length} onClick={()=>apri(null)}>+ Nuovo evento</button>}</header>
    <details><summary>Come utilizzare questa pagina</summary><p>{solaLettura?'Scegli un giorno per leggere gli appuntamenti del tuo gruppo.':'Seleziona un gruppo o consulta tutti quelli disponibili. Inserisci un evento una sola volta, scegliendo i gruppi interessati. Puoi programmare incontri settimanali e indicare se registrare le presenze.'}</p></details>
    {erroreGruppi&&<p role="alert" className="cc-error">{erroreGruppi}</p>}{messaggio&&<p role="status">{messaggio}</p>}
    {!solaLettura&&<label className="cc-filter">Gruppo di catechismo<select value={filtro} disabled={busy} onChange={e=>setFiltro(e.target.value)}><option value="">Tutti i gruppi disponibili</option>{gruppi.map(g=><option key={g.id} value={g.id}>{g.nome} · {g.anno_percorso}° anno</option>)}</select></label>}
    {form&&<form className="cc-form" onSubmit={e=>{e.preventDefault();salva();}}><h4>{form.id?'Modifica appuntamento':'Nuovo evento del catechismo'}</h4><fieldset disabled={busy}><label>Titolo<input required maxLength={200} value={form.titolo} onChange={e=>cambia('titolo',e.target.value)}/></label><div className="cc-fields"><label>Data<input type="date" required value={form.data} onChange={e=>cambia('data',e.target.value)}/></label><label>Ora di inizio<input type="time" required value={form.ora} onChange={e=>cambia('ora',e.target.value)}/></label><label>Ora di fine (facoltativa)<input type="time" value={form.fine} onChange={e=>cambia('fine',e.target.value)}/></label><label>Luogo (facoltativo)<input value={form.luogo} onChange={e=>cambia('luogo',e.target.value)}/></label></div><label>Descrizione<textarea rows={3} value={form.descrizione} onChange={e=>cambia('descrizione',e.target.value)}/></label>
    {!form.id?<fieldset><legend>Gruppi destinatari</legend><label className="cc-check"><input type="checkbox" checked={gruppi.length>0&&gruppi.every(g=>form.gruppi.includes(g.id))} onChange={e=>cambia('gruppi',e.target.checked?gruppi.map(g=>g.id):[])}/> Tutti i gruppi disponibili</label>{gruppi.map(g=><label key={g.id} className="cc-check"><input type="checkbox" checked={form.gruppi.includes(g.id)} onChange={e=>cambia('gruppi',e.target.checked?[...form.gruppi,g.id]:form.gruppi.filter(id=>id!==g.id))}/>{g.nome} · {g.anno_percorso}° anno</label>)}</fieldset>:<p>I gruppi destinatari rimangono invariati. La modifica riguarda questo singolo appuntamento.</p>}
    {!form.id&&<><label className="cc-check"><input type="checkbox" checked={form.ripeti} onChange={e=>cambia('ripeti',e.target.checked)}/> Ripeti ogni settimana</label>{form.ripeti&&<label>Ripeti fino al<input type="date" min={form.data} required value={form.fino} onChange={e=>cambia('fino',e.target.value)}/></label>}</>}
    <label className="cc-check"><input type="checkbox" checked={form.presenze} onChange={e=>cambia('presenze',e.target.checked)}/> Prevede la registrazione delle presenze</label><label className="cc-check"><input type="checkbox" checked={form.notifica} onChange={e=>cambia('notifica',e.target.checked)}/> Invia una notifica ai destinatari</label></fieldset>{erroreForm&&<p role="alert" className="cc-error">{erroreForm}</p>}<div className="cc-actions"><button type="button" disabled={busy} onClick={()=>setForm(null)}>Chiudi</button><button type="submit" disabled={busy} className="cc-primary">{busy?'Salvataggio…':'Salva evento'}</button>{form.id&&<button type="button" disabled={busy} className="cc-error" onClick={()=>{if(window.confirm('Annullare questo appuntamento per tutti i gruppi destinatari?'))salva(true);}}>Annulla appuntamento</button>}</div></form>}
    <div className="cc-toolbar"><button onClick={()=>sposta(-1)} aria-label="Periodo precedente">‹</button><strong>{nomePeriodo}</strong><button onClick={()=>sposta(1)} aria-label="Periodo successivo">›</button><button onClick={()=>{const d=new Date();setPeriodo(d);setScelto(d);}}>Oggi</button>{[['mese','Mese'],['settimana','Settimana'],['agenda','Agenda']].map(([id,t])=><button key={id} aria-pressed={vista===id} className={vista===id?'cc-active':''} onClick={()=>{setPeriodo(scelto);setVista(id);}}>{t}</button>)}</div>
    {carica?<p role="status">Caricamento calendario…</p>:errore?<p role="alert" className="cc-error">{errore} <button onClick={()=>setVersione(v=>v+1)}>Riprova</button></p>:<div className="cc-layout"><div>{vista==='agenda'?<div>{!visibili.length&&<p>Nessun appuntamento nel periodo.</p>}{giorni.map(d=>delGiorno(d).length>0&&<section key={dataISO(d)}><h4>{giorno(d)}</h4>{delGiorno(d).map(e=><button key={e.id} className="cc-agenda" onClick={()=>setScelto(d)}>{ora(e.data_ora_inizio)} · {e.titolo} {nomi(e)&&`— ${nomi(e)}`}</button>)}</section>)}</div>:<><div className="cc-grid cc-week">{['LUN','MAR','MER','GIO','VEN','SAB','DOM'].map(x=><span key={x}>{x}</span>)}</div><div className="cc-grid">{giorni.map(d=>{const es=delGiorno(d);return <button key={dataISO(d)} aria-label={giorno(d)} aria-pressed={dataISO(d)===dataISO(scelto)} className={`cc-day ${dataISO(d)===dataISO(scelto)?'cc-selected':''} ${vista==='mese'&&d.getMonth()!==periodo.getMonth()?'cc-muted':''}`} onClick={()=>setScelto(d)}><strong>{d.getDate()}</strong>{es.slice(0,4).map(e=><span className="cc-event" key={e.id}>{ora(e.data_ora_inizio)} {e.titolo}</span>)}{es.length>4&&<small>+ {es.length-4} altri</small>}</button>;})}</div></>}</div><aside><h4>{giorno(scelto)}</h4>{!delGiorno(scelto).length&&<p>Nessun evento previsto.</p>}{delGiorno(scelto).map(e=><article key={e.id}><strong>{ora(e.data_ora_inizio)}{e.data_ora_fine&&` – ${ora(e.data_ora_fine)}`} · {e.titolo}</strong>{nomi(e)&&<p>{nomi(e)}</p>}{e.luogo&&<p>{e.luogo}</p>}{e.descrizione&&<p style={{whiteSpace:'pre-wrap'}}>{e.descrizione}</p>}{!solaLettura&&e.registra_presenze&&<small>Registrazione presenze prevista</small>}{!solaLettura&&e.modificabile&&e.stato==='programmato'&&<div><button disabled={busy} onClick={()=>apri(e)}>Modifica / annulla</button></div>}</article>)}</aside></div>}
  </section>;
}
const CSS=`.ars-cc{color:#243c40;min-width:0;text-align:left}.ars-cc header,.ars-cc .cc-toolbar,.ars-cc .cc-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap;justify-content:space-between}.ars-cc h3{font:700 1.65rem Georgia,serif;margin:0}.ars-cc h4{font:700 1.15rem Georgia,serif;margin:10px 0}.ars-cc button{font:inherit;cursor:pointer;background:#fffdf8;color:#79551f;border:1px solid #c7b38d;border-radius:8px;padding:8px 12px}.ars-cc button:disabled{opacity:.55;cursor:default}.ars-cc button.cc-primary,.ars-cc button.cc-active{background:#a77b28;color:white;border-color:#a77b28;font-weight:700}.ars-cc details,.ars-cc .cc-form,.ars-cc aside{border:1px solid #ded5c4;background:#fffaf0;border-radius:12px;padding:14px;margin:12px 0}.ars-cc summary{cursor:pointer;font-weight:700}.ars-cc label{display:flex;flex-direction:column;gap:5px;margin:8px 0}.ars-cc input:not([type=checkbox]),.ars-cc textarea,.ars-cc select{font:inherit;box-sizing:border-box;width:100%;padding:9px;border:1px solid #c7b38d;border-radius:7px;background:white;color:#243c40}.ars-cc .cc-filter{max-width:480px}.ars-cc fieldset{border:0;padding:0;min-width:0}.ars-cc fieldset fieldset{border:1px solid #ded5c4;border-radius:8px;padding:9px;margin:10px 0}.ars-cc .cc-check{flex-direction:row;align-items:center;gap:9px}.ars-cc .cc-fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px}.ars-cc .cc-toolbar{justify-content:flex-start;margin:16px 0}.ars-cc .cc-toolbar strong{min-width:120px;text-transform:capitalize}.ars-cc .cc-layout{display:grid;grid-template-columns:minmax(0,2fr) minmax(210px,1fr);gap:14px}.ars-cc .cc-grid{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px}.ars-cc .cc-week{text-align:center;font-size:.75rem;font-weight:bold;margin-bottom:6px}.ars-cc button.cc-day{min-height:84px;min-width:0;padding:5px;text-align:left;display:flex;flex-direction:column;gap:3px;color:#243c40;overflow:hidden}.ars-cc .cc-day.cc-selected{outline:2px solid #a77b28;outline-offset:-2px;background:#fff2d6}.ars-cc .cc-muted{opacity:.55}.ars-cc .cc-event{display:block;width:100%;box-sizing:border-box;padding:3px;background:#dcece3;border-radius:4px;font-size:.72rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#285d48}.ars-cc aside{margin:0}.ars-cc article{border-top:1px solid #ded5c4;padding:12px 0;overflow-wrap:anywhere}.ars-cc article p{margin:6px 0}.ars-cc .cc-agenda{display:block;text-align:left;width:100%;margin:5px 0}.ars-cc .cc-error{color:#a02d28}.ars-cc .cc-actions{justify-content:flex-end;margin-top:12px}@media(max-width:850px){.ars-cc .cc-layout{grid-template-columns:1fr}}@media(max-width:520px){.ars-cc button.cc-day{min-height:62px;padding:3px}.ars-cc .cc-event{font-size:.64rem}.ars-cc .cc-grid{gap:2px}}`;
