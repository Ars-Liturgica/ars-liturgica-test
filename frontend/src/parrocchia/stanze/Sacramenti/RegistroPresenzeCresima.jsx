import React, { useEffect, useRef, useState } from "react";
import { supabase } from "../../../supabaseClient";
import { recuperaCartaIntestata, inserisciCartaIntestata } from './StampaParrocchiale';
import { leggiConfigurazioneCresima } from "./IscrizioniCresima";

const SCHEDE = [
  ["registra", "01", "Registra presenze", "Appello giornaliero"],
  ["situazione", "02", "Situazione presenze", "Riepiloghi individuali e di gruppo"],
  ["limiti", "03", "Limite assenze", "Impostazioni annuali"],
  ["archivio", "04", "Archivio e stampe", "Storico e registro A4"]
];
const oggi = () => new Intl.DateTimeFormat("sv-SE", {timeZone:"Europe/Rome",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
const dataEvento = e => {
  const d = new Date(e.data_ora_inizio);
  return Number.isNaN(d.getTime()) ? "" : new Intl.DateTimeFormat("sv-SE",{timeZone:"Europe/Rome",year:"numeric",month:"2-digit",day:"2-digit"}).format(d);
};
const nome = r => [r?.cognome,r?.nome].filter(Boolean).join(" ") || "Nominativo non disponibile";
const nomePersona = c => [c?.nome,c?.cognome].filter(Boolean).join(" ");
const messaggioErrore = e => e?.message || "Operazione non riuscita.";
const testoData = d => d ? d.split("-").reverse().join("/") : "";
const nominativi = a => [...a].sort((x,y)=>nome(x).localeCompare(nome(y),"it"));

async function rpc(parrocchiaId, funzione, args={}) {
  const {data,error} = await supabase.rpc(funzione,{p_parrocchia_id:parrocchiaId,...args});
  if(error) throw error;
  return data;
}
function verifica(d) {
  if(!d?.ok) throw new Error("Operazione non confermata.");
  return d;
}
function gruppiEvento(e) {
  const a = e.gruppi ?? e.gruppo_ids ?? e.gruppi_ids ?? e.gruppi_id ?? e.gruppo_id;
  if(!a) return [];
  return (Array.isArray(a)?a:[a]).map(x=>typeof x==="string"?x:x?.gruppo_id??x?.id).filter(Boolean);
}
function nomeGruppo(g) { return g ? g.nome + (g.anno_percorso ? " · "+g.anno_percorso+"° anno" : "") : ""; }

export default function RegistroPresenzeCresima({parrocchiaId,nomeParrocchia=""}) {
  const [pagina,setPagina]=useState("");
  const [config,setConfig]=useState(null);
  const [limite,setLimite]=useState(null);
  const [errore,setErrore]=useState("");
  const [erroreLimite,setErroreLimite]=useState("");
  const [rev,setRev]=useState(0);

  useEffect(()=>{
    let vivo=true;
    setConfig(null);setLimite(null);setErrore("");setErroreLimite("");
    leggiConfigurazioneCresima(parrocchiaId,true).then(c=>{
      if(!c?.anno_pastorale) throw new Error("Configura prima l’anno catechistico della Cresima.");
      if(vivo)setConfig(c);
    }).catch(e=>{if(vivo)setErrore(messaggioErrore(e));});
    return()=>{vivo=false;};
  },[parrocchiaId]);
  useEffect(()=>{
    if(!config?.anno_pastorale)return;
    let vivo=true;
    setErroreLimite("");
    rpc(parrocchiaId,"ars_cresima_leggi_limite_assenze",{p_anno_pastorale:config.anno_pastorale})
      .then(d=>{verifica(d);if(vivo)setLimite(d);})
      .catch(e=>{if(vivo){setLimite(null);setErroreLimite(messaggioErrore(e));}});
    return()=>{vivo=false;};
  },[parrocchiaId,config,rev]);

  return <section className="ars-rcp">
    <style>{CSS}</style>
    <h3>Registro presenze della Cresima</h3>
    {config&&<p>Anno catechistico {config.anno_pastorale}</p>}
    {errore&&<p className="rcp-error" role="alert">{errore}</p>}
    {!config&&!errore&&<p role="status">Caricamento…</p>}
    {config&&(!pagina?<div className="rcp-grid">{SCHEDE.map(([id,n,t,d])=>
      <button key={id} type="button" onClick={()=>setPagina(id)}><strong>{n} – {t}</strong><span>{d}</span></button>
    )}</div>:<>
      <button type="button" onClick={()=>setPagina("")}>← Registro presenze</button>
      <h4>{SCHEDE.find(s=>s[0]===pagina)?.[2]}</h4>
      {erroreLimite&&<p className="rcp-error" role="alert">Limite assenze: {erroreLimite}</p>}
      {pagina==="limiti"?<Limiti parrocchiaId={parrocchiaId} anno={config.anno_pastorale} limite={limite} aggiorna={()=>setRev(v=>v+1)}/>:
       pagina==="archivio"?<Archivio parrocchiaId={parrocchiaId} config={config} nomeParrocchia={nomeParrocchia} />:
       <GruppoPresenze key={pagina} pagina={pagina} parrocchiaId={parrocchiaId} config={config} limite={limite} nomeParrocchia={nomeParrocchia}/>}
    </>)}
  </section>;
}

function GruppoPresenze({pagina,parrocchiaId,config,limite,nomeParrocchia}) {
  const [annoPercorso,setAnnoPercorso]=useState(1);
  const [quadro,setQuadro]=useState(null);
  const [gruppo,setGruppo]=useState("");
  const [errore,setErrore]=useState("");
  const durata=Math.max(1,Number(config.durata)||1);
  useEffect(()=>{
    let vivo=true;setQuadro(null);setGruppo("");setErrore("");
    rpc(parrocchiaId,"ars_cresima_quadro_gruppi",{p_anno_pastorale:config.anno_pastorale,p_anno_percorso:annoPercorso})
      .then(d=>{
        if(!Array.isArray(d?.gruppi)||!Array.isArray(d?.ragazzi))throw new Error("Elenco gruppi non disponibile.");
        if(vivo){setQuadro(d);if(d.gruppi.length===1)setGruppo(d.gruppi[0].id);}
      }).catch(e=>{if(vivo)setErrore(messaggioErrore(e));});
    return()=>{vivo=false;};
  },[parrocchiaId,config.anno_pastorale,annoPercorso]);
  const gs=quadro?.gruppi||[];
  const g=gs.find(x=>x.id===gruppo);
  const assegnati=new Set(g?.catechisti||[]);
  const catechisti=(quadro?.catechisti||[]).filter(c=>assegnati.has(c.persona_parrocchia_id)).map(nomePersona).filter(Boolean);
  return <>
    {durata>1&&<label>Anno del percorso<select value={annoPercorso} onChange={e=>{setGruppo("");setQuadro(null);setAnnoPercorso(Number(e.target.value));}}>{Array.from({length:durata},(_,i)=><option key={i+1} value={i+1}>{i+1}° anno</option>)}</select></label>}
    {errore&&<p className="rcp-error" role="alert">{errore}</p>}
    {!quadro&&!errore&&<p role="status">Caricamento gruppi…</p>}
    {quadro&&(!gs.length?<p>Nessun gruppo disponibile per questo anno.</p>:<label>Gruppo di catechismo<select value={gruppo} onChange={e=>setGruppo(e.target.value)}><option value="">Seleziona gruppo</option>{gs.map(x=><option key={x.id} value={x.id}>{x.nome}</option>)}</select></label>)}
    {g&&(pagina==="registra"?<Appello key={gruppo} parrocchiaId={parrocchiaId} config={config} gruppo={g}/>:
      <Situazione key={gruppo} parrocchiaId={parrocchiaId} anno={config.anno_pastorale} gruppo={{...g,anno_percorso:annoPercorso}} catechisti={catechisti} limite={limite} nomeParrocchia={nomeParrocchia}/>)}
  </>;
}

function Appello({parrocchiaId,config,gruppo}) {
  const [data,setData]=useState(oggi);
  const [evento,setEvento]=useState("");
  const [eventi,setEventi]=useState([]);
  const [calErr,setCalErr]=useState("");
  const [righe,setRighe]=useState(null);
  const [stati,setStati]=useState({});
  const [errore,setErrore]=useState("");
  const [avviso,setAvviso]=useState("");
  const [busy,setBusy]=useState(false);
  const [rev,setRev]=useState(0);
  const lock=useRef(false);
  useEffect(()=>{
    let vivo=true;
    rpc(parrocchiaId,"ars_cresima_calendario_quadro",{p_anno_pastorale:config.anno_pastorale})
      .then(d=>{
        const a=Array.isArray(d)?d:d?.eventi;
        if(!Array.isArray(a))throw new Error("Elenco incontri non disponibile.");
        const filtrati=a.filter(e=>e.id&&e.registra_presenze===true&&e.stato==="programmato"&&gruppiEvento(e).includes(gruppo.id)&&dataEvento(e)&&dataEvento(e)<=oggi());
        if(vivo)setEventi(filtrati.sort((a,b)=>String(b.data_ora_inizio).localeCompare(String(a.data_ora_inizio))));
      }).catch(e=>{if(vivo)setCalErr(messaggioErrore(e));});
    return()=>{vivo=false;};
  },[parrocchiaId,config.anno_pastorale,gruppo.id]);
  useEffect(()=>{
    let vivo=true;setRighe(null);setStati({});setErrore("");
    rpc(parrocchiaId,"ars_cresima_elenco_presenze_giornaliere",{p_gruppo_id:gruppo.id,p_data_presenza:data})
      .then(d=>{verifica(d);if(!Array.isArray(d.ragazzi))throw new Error("Registro non disponibile.");if(vivo){setRighe(d.ragazzi);setStati(Object.fromEntries(d.ragazzi.map(r=>[r.iscrizione_id,["presente","assente"].includes(r.stato)?r.stato:""])));}})
      .catch(e=>{if(vivo)setErrore(messaggioErrore(e));});
    return()=>{vivo=false;};
  },[parrocchiaId,gruppo.id,data,rev]);
  async function salva(){
    if(lock.current||!righe?.length||righe.some(r=>!stati[r.iscrizione_id]))return;
    lock.current=true;setBusy(true);setErrore("");setAvviso("");
    try{
      const d=verifica(await rpc(parrocchiaId,"ars_cresima_registra_presenze_giornaliere",{
        p_gruppo_id:gruppo.id,p_data_presenza:data,p_evento_id:evento||null,
        p_presenze:righe.map(r=>({iscrizione_id:r.iscrizione_id,stato:stati[r.iscrizione_id]}))
      }));
      setAvviso(d.messaggio||"Presenze salvate.");setRev(v=>v+1);
    }catch(e){setErrore(messaggioErrore(e));}finally{lock.current=false;setBusy(false);}
  }
  const scegliData=d=>{if(d){setRighe(null);setData(d);setEvento("");setAvviso("");}};
  return <>
    <details><summary>Come utilizzare questa pagina</summary><p>Scegli un incontro dal calendario oppure la data dell’appello. Indica presente o assente per ogni cresimando e salva. Puoi riaprire una data precedente per correggere le presenze.</p></details>
    <fieldset disabled={busy}>
      {eventi.length>0&&<label>Incontro dal calendario<select value={evento} onChange={e=>{const id=e.target.value;const x=eventi.find(z=>z.id===id);setEvento(id);setAvviso("");if(x&&dataEvento(x)!==data){setRighe(null);setData(dataEvento(x));}}}><option value="">Appello giornaliero senza incontro selezionato</option>{eventi.map(e=><option key={e.id} value={e.id}>{testoData(dataEvento(e))} — {e.titolo}</option>)}</select></label>}
      {calErr&&<p className="rcp-note">Calendario non disponibile: puoi comunque registrare l’appello scegliendo la data.</p>}
      <label>Data dell’appello<input type="date" value={data} max={oggi()} onChange={e=>scegliData(e.target.value)}/></label>
      {errore&&<p className="rcp-error" role="alert">{errore}</p>}
      {avviso&&<p className="rcp-ok" role="status">{avviso}</p>}
      {righe===null&&!errore&&<p role="status">Caricamento registro…</p>}
      {righe&&(!righe.length?<p>Nessun cresimando assegnato al gruppo.</p>:<>
        <p>{righe.length} cresimandi · {righe.filter(r=>stati[r.iscrizione_id]==="presente").length} presenti · {righe.filter(r=>stati[r.iscrizione_id]==="assente").length} assenti</p>
        <button type="button" onClick={()=>{setStati(Object.fromEntries(righe.map(r=>[r.iscrizione_id,"presente"])));setAvviso("");}}>Tutti presenti</button>
        {righe.map(r=><div className="rcp-riga" key={r.iscrizione_id}><strong>{nome(r)}</strong><div className="rcp-scelte">{["presente","assente"].map(s=><button type="button" key={s} aria-pressed={stati[r.iscrizione_id]===s} className={stati[r.iscrizione_id]===s?s:""} onClick={()=>{setStati(v=>({...v,[r.iscrizione_id]:s}));setAvviso("");}}>{s==="presente"?"Presente":"Assente"}</button>)}</div></div>)}
        <button type="button" className="rcp-primary" disabled={busy||righe.some(r=>!stati[r.iscrizione_id])} onClick={salva}>{busy?"Salvataggio…":"Salva presenze"}</button>
      </>)}
    </fieldset>
  </>;
}

function Limiti({parrocchiaId,anno,limite,aggiorna}) {
  const [valore,setValore]=useState("");
  const [busy,setBusy]=useState(false);
  const [errore,setErrore]=useState("");
  const [avviso,setAvviso]=useState("");
  useEffect(()=>{setValore(limite?.massimo_assenze??"");},[limite]);
  async function salva(){
    if(busy||!limite?.modificabile)return;
    setBusy(true);setErrore("");setAvviso("");
    try{const d=verifica(await rpc(parrocchiaId,"ars_cresima_imposta_limite_assenze",{p_anno_pastorale:anno,p_massimo_assenze:valore===""?null:Number(valore)}));setAvviso(d.messaggio);aggiorna();}
    catch(e){setErrore(messaggioErrore(e));}finally{setBusy(false);}
  }
  if(!limite)return <p>Impostazioni del limite non disponibili.</p>;
  return <fieldset disabled={busy}>
    <details><summary>Come utilizzare questa pagina</summary><p>Il limite è facoltativo. Quando viene superato, il parroco e i catechisti del gruppo ricevono una segnalazione; il percorso non viene bloccato.</p></details>
    <label>Massimo assenze annuali (vuoto = nessun limite)<input type="number" min="0" step="1" value={valore} disabled={!limite.modificabile} onChange={e=>setValore(e.target.value)}/></label>
    {limite.modificabile?<button type="button" className="rcp-primary" disabled={busy||(valore!==""&&(!Number.isInteger(Number(valore))||Number(valore)<0))} onClick={salva}>Salva limite</button>:<p>Il limite è impostato dal parroco.</p>}
    {errore&&<p className="rcp-error" role="alert">{errore}</p>}{avviso&&<p className="rcp-ok" role="status">{avviso}</p>}
  </fieldset>;
}

function Situazione({parrocchiaId,anno,gruppo,catechisti,limite,nomeParrocchia}) {
  const [dati,setDati]=useState(null);
  const [righe,setRighe]=useState(null);
  const [errore,setErrore]=useState("");
  const [avviso,setAvviso]=useState("");
  const [busy,setBusy]=useState(false);
  const [rev,setRev]=useState(0);
  useEffect(()=>{
    let vivo=true;setDati(null);setRighe(null);setErrore("");
    Promise.all([
      rpc(parrocchiaId,"ars_cresima_situazione_presenze",{p_gruppo_id:gruppo.id}),
      rpc(parrocchiaId,"ars_cresima_archivio_presenze_giornaliere",{p_anno_pastorale:anno,p_gruppo_id:gruppo.id})
    ]).then(([s,a])=>{verifica(s);verifica(a);if(vivo){setDati(s);setRighe(a.registrazioni||[]);}})
      .catch(e=>{if(vivo)setErrore(messaggioErrore(e));});
    return()=>{vivo=false;};
  },[parrocchiaId,anno,gruppo.id,rev]);
  async function escludi(r){
    if(busy||!limite?.modificabile)return;
    setBusy(true);setErrore("");setAvviso("");
    try{const d=verifica(await rpc(parrocchiaId,"ars_cresima_escludi_assenza",{p_presenza_id:r.id,p_escludi:!r.esclusa_dal_conteggio}));setAvviso(d.messaggio);setRev(v=>v+1);}
    catch(e){setErrore(messaggioErrore(e));}finally{setBusy(false);}
  }
  return <>
    {errore&&<p className="rcp-error" role="alert">{errore}</p>}
    {avviso&&<p className="rcp-ok" role="status">{avviso}</p>}
    {!dati&&!errore&&<p role="status">Caricamento…</p>}
    {dati&&<>
      <h4>Frequenza annuale dei cresimandi</h4>
      <p>Massimo assenze: {dati.massimo_assenze??"non impostato"}. Il riepilogo comprende anche le presenze maturate negli altri gruppi dello stesso anno.</p>
      <div className="rcp-scroll"><table><thead><tr><th>Cognome e nome</th><th>Presenti</th><th>Assenze conteggiate</th><th>Escluse</th><th>Situazione</th></tr></thead><tbody>{(dati.ragazzi||[]).map(r=><tr key={r.iscrizione_id}><td>{nome(r)}</td><td>{r.numero_presenze}</td><td>{r.numero_assenze}</td><td>{r.assenze_escluse}</td><td>{r.limite_superato?<strong className="rcp-error">Limite superato</strong>:"—"}</td></tr>)}</tbody></table></div>
      {limite?.modificabile&&<details><summary>Escludi una singola assenza dal conteggio</summary>{!(righe||[]).some(r=>r.stato==="assente")&&<p>Nessuna assenza registrata.</p>}{(righe||[]).filter(r=>r.stato==="assente").map(r=><div className="rcp-riga" key={r.id}><span>{nome(r)} · {testoData(r.data_presenza)}{r.esclusa_dal_conteggio?" · Esclusa":""}</span><button type="button" disabled={busy} onClick={()=>escludi(r)}>{r.esclusa_dal_conteggio?"Ripristina":"Escludi"}</button></div>)}</details>}
      <FoglioRegistro parrocchiaId={parrocchiaId} righe={righe||[]} personeExtra={dati.ragazzi||[]} gruppo={nomeGruppo(gruppo)} catechisti={catechisti.join(", ")||"Non assegnati"} anno={anno} nomeParrocchia={nomeParrocchia}/>
    </>}
  </>;
}

function Archivio({parrocchiaId,config,nomeParrocchia}) {
  const [anno,setAnno]=useState(config.anno_pastorale);
  const [annoCercato,setAnnoCercato]=useState(config.anno_pastorale);
  const [gruppo,setGruppo]=useState("");
  const [singolo,setSingolo]=useState("");
  const [righe,setRighe]=useState(null);
  const [errore,setErrore]=useState("");
  const [rev,setRev]=useState(0);
  useEffect(()=>{
    let vivo=true;setRighe(null);setGruppo("");setSingolo("");setErrore("");
    rpc(parrocchiaId,"ars_cresima_archivio_presenze_giornaliere",{p_anno_pastorale:annoCercato})
      .then(d=>{verifica(d);if(vivo){const a=d.registrazioni||[];setRighe(a);const ids=[...new Set(a.map(r=>r.gruppo_id))];if(ids.length===1)setGruppo(ids[0]);}})
      .catch(e=>{if(vivo)setErrore(messaggioErrore(e));});
    return()=>{vivo=false;};
  },[parrocchiaId,annoCercato,rev]);
  const gruppi=[...new Map((righe||[]).map(r=>[r.gruppo_id,r.nome_gruppo||"Gruppo non disponibile"])).entries()].sort((a,b)=>a[1].localeCompare(b[1],"it"));
  const delGruppo=(righe||[]).filter(r=>r.gruppo_id===gruppo);
  const persone=nominativi([...new Map(delGruppo.map(r=>[r.candidato_id,r])).values()]);
  return <>
    <details><summary>Come utilizzare questa pagina</summary><p>Indica l’anno pastorale, seleziona un gruppo e, se necessario, un singolo cresimando. Il registro può essere stampato in A4.</p></details>
    <form onSubmit={e=>{e.preventDefault();if(anno.trim()){setAnnoCercato(anno.trim());setRev(v=>v+1);}}}>
      <label>Anno catechistico<input value={anno} onChange={e=>setAnno(e.target.value)} placeholder="Es. 2026/2027" required/></label>
      <button type="submit">Carica archivio</button>
    </form>
    {errore&&<p className="rcp-error" role="alert">{errore}</p>}
    {righe===null&&!errore&&<p role="status">Caricamento archivio…</p>}
    {righe&&(!righe.length?<p>Nessuna presenza registrata per {annoCercato}.</p>:<>
      <label>Gruppo<select value={gruppo} onChange={e=>{setGruppo(e.target.value);setSingolo("");}}><option value="">Seleziona gruppo</option>{gruppi.map(([id,n])=><option key={id} value={id}>{n}</option>)}</select></label>
      {gruppo&&<>
        <label>Cresimando<select value={singolo} onChange={e=>setSingolo(e.target.value)}><option value="">Tutto il gruppo</option>{persone.map(r=><option key={r.candidato_id} value={r.candidato_id}>{nome(r)}</option>)}</select></label>
        <FoglioRegistro parrocchiaId={parrocchiaId} righe={delGruppo.filter(r=>!singolo||r.candidato_id===singolo)} gruppo={gruppi.find(x=>x[0]===gruppo)?.[1]} anno={annoCercato} nomeParrocchia={nomeParrocchia}/>
      </>}
    </>)}
  </>;
}

function FoglioRegistro({righe,personeExtra=[],gruppo,catechisti="",anno,nomeParrocchia,parrocchiaId}) {
  const ref=useRef(null);
  const [errore,setErrore]=useState("");
  const persone=nominativi([...new Map([...personeExtra,...righe].map(r=>[r.candidato_id,r])).values()]);
  const date=[...new Set(righe.map(r=>r.data_presenza).filter(Boolean))].sort();
  const mesi=[...new Set(date.map(d=>d.slice(0,7)))];
  const mappa=new Map(righe.map(r=>[r.candidato_id+"|"+r.data_presenza,r]));
  const stato=(id,d)=>mappa.get(id+"|"+d);
  const conta=(id,ds,s,esclusa=false)=>ds.filter(d=>{const r=stato(id,d);return r?.stato===s&&(s!=="assente"||Boolean(r.esclusa_dal_conteggio)===esclusa);}).length;
  async function stampa(){
    setErrore("");
    if(!ref.current)return;
    const w=window.open("","_blank");
    if(!w){setErrore("Consenti l’apertura della finestra di stampa.");return;}
    w.document.open();
    w.document.write('<!doctype html><html lang="it"><head><meta charset="utf-8"><title>Registro presenze Cresima</title><style>@page{size:A4 portrait;margin:13mm}body{font:11pt Arial;color:#000;background:#fff}h1,h2,h3,p{text-align:center}h1{font-size:16pt}h2,h3{font-size:12pt}table{width:100%;border-collapse:collapse;font-size:9pt;margin-bottom:12px;table-layout:auto}th,td{border:1px solid #000;padding:4px;text-align:center}th:first-child,td:first-child{text-align:left;overflow-wrap:anywhere;min-width:28mm}thead{display:table-header-group}tr{break-inside:avoid}h3{break-after:avoid}.rcp-firma{text-align:left;margin-top:24px}</style></head><body>'+ref.current.innerHTML+'</body></html>');
    w.document.close();const dati=await recuperaCartaIntestata(parrocchiaId,nomeParrocchia);if(w.closed)return;const primo=w.document.body.firstElementChild;if(primo?.tagName==="P")primo.remove();inserisciCartaIntestata(w.document,dati);if(w.document.body.lastElementChild?.tagName==="HEADER")w.document.body.prepend(w.document.body.lastElementChild);w.focus();w.print();
  }
  return <>
    <div className="rcp-foglio" ref={ref}>
      <p>{nomeParrocchia||"Parrocchia"}</p><h1>REGISTRO PRESENZE CATECHISMO</h1><h2>Cresima – {anno}</h2><p><strong>Gruppo:</strong> {gruppo}</p>
      {catechisti&&<p><strong>Catechisti:</strong> {catechisti}</p>}
      {!date.length&&<p>Nessun appello registrato.</p>}
      {mesi.map(m=>{
        const ds=date.filter(d=>d.startsWith(m));const blocchi=[];
        for(let i=0;i<ds.length;i+=7)blocchi.push(ds.slice(i,i+7));
        return <section key={m}><h3>{new Date(m+"-15T12:00:00").toLocaleDateString("it-IT",{month:"long",year:"numeric"})}</h3>{blocchi.map((dd,i)=><div className="rcp-scroll" key={i}><table><thead><tr><th>Cognome e nome</th>{dd.map(d=><th key={d}>{d.slice(8)}/{d.slice(5,7)}</th>)}<th>Pres.</th><th>Ass.</th><th>Escl.</th></tr></thead><tbody>{persone.map(r=><tr key={r.candidato_id}><td>{nome(r)}</td>{dd.map(d=>{const x=stato(r.candidato_id,d);return <td key={d} className={x?.stato||""}>{x?.stato==="presente"?"P":x?.stato==="assente"?(x.esclusa_dal_conteggio?"E":"A"):"—"}</td>;})}<td>{conta(r.candidato_id,dd,"presente")}</td><td>{conta(r.candidato_id,dd,"assente")}</td><td>{conta(r.candidato_id,dd,"assente",true)}</td></tr>)}</tbody></table></div>)}</section>;
      })}
      <h3>Riepilogo del registro</h3><div className="rcp-scroll"><table><thead><tr><th>Cognome e nome</th><th>Presenze</th><th>Assenze conteggiate</th><th>Escluse</th></tr></thead><tbody>{persone.map(r=><tr key={r.candidato_id}><td>{nome(r)}</td><td>{conta(r.candidato_id,date,"presente")}</td><td>{conta(r.candidato_id,date,"assente")}</td><td>{conta(r.candidato_id,date,"assente",true)}</td></tr>)}</tbody></table></div>
      <p>P = Presente · A = Assente · E = Assenza esclusa · — = Non registrato</p><p className="rcp-firma">Firma del catechista ______________________</p><p>ARS LITURGICA</p>
    </div>
    <button type="button" disabled={!date.length} onClick={stampa}>Stampa registro A4</button>
    {errore&&<p role="alert" className="rcp-error">{errore}</p>}
  </>;
}

const CSS=`
.ars-rcp{color:#243c40;text-align:left;min-width:0}
.ars-rcp h3{font:700 1.65rem Georgia,serif;color:#243c40}
.ars-rcp h4{font:700 1.22rem Georgia,serif;color:#243c40;margin-top:18px}
.ars-rcp .rcp-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(210px,100%),1fr));gap:14px}
.ars-rcp button{font:inherit;background:#fffdf8;color:#79551f;border:1px solid #c7b38d;border-radius:8px;padding:10px 14px;cursor:pointer}
.ars-rcp button:disabled{opacity:.55;cursor:default}
.ars-rcp .rcp-grid button{text-align:left;min-height:100px;display:flex;flex-direction:column;justify-content:center;gap:7px}
.ars-rcp .rcp-grid span{color:#53656a}
.ars-rcp details{background:#fffaf0;color:#243c40;border:1px solid #ded5c4;border-radius:10px;padding:12px;margin:12px 0}
.ars-rcp details p,.ars-rcp details summary{color:#243c40}
.ars-rcp summary{cursor:pointer;font-weight:bold}
.ars-rcp fieldset{border:0;padding:0;min-width:0}
.ars-rcp label{display:flex;flex-direction:column;gap:6px;margin:12px 0;max-width:560px}
.ars-rcp select,.ars-rcp input{font:inherit;padding:10px;border:1px solid #c7b38d;border-radius:8px;background:white;color:#243c40;max-width:100%;box-sizing:border-box}
.ars-rcp .rcp-riga{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;border-bottom:1px solid #ded5c4;padding:12px 0}
.ars-rcp .rcp-scelte{display:flex;flex-wrap:wrap;gap:8px}
.ars-rcp button.presente{background:#276749;color:white;border-color:#276749}
.ars-rcp button.assente{background:#a02d28;color:white;border-color:#a02d28}
.ars-rcp button.rcp-primary{background:#a77b28;color:white;font-weight:bold;margin-top:16px}
.ars-rcp .rcp-error{color:#a02d28!important}
.ars-rcp .rcp-ok{color:#276749!important;font-weight:bold}
.ars-rcp .rcp-note{color:#79551f}
.ars-rcp .rcp-foglio{background:#fffaf0;border:1px solid #ded5c4;border-radius:12px;padding:16px;margin:16px 0;min-width:0}
.ars-rcp .rcp-foglio h1,.ars-rcp .rcp-foglio h2,.ars-rcp .rcp-foglio h3,.ars-rcp .rcp-foglio p{text-align:center;color:#243c40!important;text-shadow:none!important}
.ars-rcp .rcp-foglio h1{font-size:1.35rem}
.ars-rcp .rcp-foglio h2{font-size:1.1rem}
.ars-rcp .rcp-scroll{overflow:auto;max-width:100%}
.ars-rcp table{border-collapse:collapse;width:100%;margin-bottom:14px}
.ars-rcp td,.ars-rcp th{border:1px solid #c7b38d;padding:7px;text-align:center;white-space:nowrap;color:#243c40!important}
.ars-rcp th{background:#eee5d3!important}
.ars-rcp td{background:#fffaf0}
.ars-rcp td:first-child,.ars-rcp th:first-child{text-align:left}
.ars-rcp td.presente{color:#215c3d!important;background:#e1efe4}
.ars-rcp td.assente{color:#a02d28!important;background:#f8e3e1}
.ars-rcp .rcp-firma{text-align:left!important}
`;
