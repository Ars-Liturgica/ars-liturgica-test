import moduloIdoneitaStandard from "./idoneita-Padrini-e-Madrine.pdf";
import React, { useEffect, useState } from "react";
import { supabase } from "../../../supabaseClient";

// Card 03 — componente comune, con RPC distinte per operatore e fedele.
const DOCS = [
  ["domanda_firmata", "Domanda firmata"],
  ["certificato_battesimo", "Certificato di Battesimo del cresimando"],
  ["certificato_prima_comunione", "Certificato di Prima Comunione"],
  ["idoneita_padrino_madrina", "Modulo di idoneità – Padrini e madrine"],
];
const ANAGRAFICA = [["nome","Nome","text",true],["cognome","Cognome","text",true],["dataNascita","Data di nascita","date",true],["luogoNascita","Luogo di nascita"],["indirizzo","Indirizzo"],["comune","Comune"],["cap","CAP"]];
const GENITORE = [["genitore1Qualifica","Qualifica","genitore",true],["genitore1Nome","Nome","text",true],["genitore1Cognome","Cognome","text",true],["genitore1Telefono","Telefono","tel",true],["genitore1Email","Email","email"]];
const SECONDO = [["genitore2Qualifica","Qualifica","genitore"],["genitore2Nome","Nome"],["genitore2Cognome","Cognome"],["genitore2Telefono","Telefono","tel"],["genitore2Email","Email","email"]];
const ADULTO = [["telefonoCresimando","Telefono","tel",true],["emailCresimando","Email","email"]];
const BATTESIMO = [["parrocchiaBattesimo","Parrocchia del Battesimo"],["comuneBattesimo","Comune del Battesimo"],["dataBattesimo","Data del Battesimo","date"]];
const COMUNIONE = [["parrocchiaPrimaComunione","Parrocchia della Prima Comunione"],["comunePrimaComunione","Comune della Prima Comunione"],["dataPrimaComunione","Data della Prima Comunione","date"]];
const IDONEITA_PRIMO = "idoneita_padrino_madrina";
const IDONEITA_SECONDO = "supplementare_69646f6e65697461327365636f6e646f";
const PREF_PRIMO = "padrinoMadrina";
const PREF_SECONDO = "secondoPadrinoMadrina";
const CAMPI_PERSONA = [["Nome","Nome"],["Cognome","Cognome"],["Parrocchia","Parrocchia di appartenenza"],["Comune","Comune"]];
const campiPersona = prefisso => CAMPI_PERSONA.map(([k,l])=>[prefisso+k,l]);
const campiPadrini = prefisso => [[prefisso+"Qualifica","Padrino o madrina"],...campiPersona(prefisso)];
const INTEGRABILI_BASE = [["luogoNascita","Luogo di nascita"],...BATTESIMO,...COMUNIONE];
const INTEGRABILI = [...INTEGRABILI_BASE,...campiPadrini(PREF_PRIMO),...campiPadrini(PREF_SECONDO)];
const ruoloValido = v=>["padrino","madrina"].includes(v);
const nomeRuolo = v=>v==="padrino"?"Padrino":v==="madrina"?"Madrina":"Padrino o madrina";
const secondoPresente = d=>ruoloValido(d?.[PREF_PRIMO+"Qualifica"])&&ruoloValido(d?.[PREF_SECONDO+"Qualifica"])&&d[PREF_PRIMO+"Qualifica"]!==d[PREF_SECONDO+"Qualifica"];
const sceltaPadrini = d=>secondoPresente(d)?"entrambi":ruoloValido(d?.[PREF_PRIMO+"Qualifica"])?d[PREF_PRIMO+"Qualifica"]:"dopo";
const tipoIdoneita = t=>t===IDONEITA_PRIMO||t===IDONEITA_SECONDO;
const descrizioneIdoneita = (d,t)=>"Modulo di idoneità – "+nomeRuolo(d?.[(t===IDONEITA_SECONDO?PREF_SECONDO:PREF_PRIMO)+"Qualifica"]);
function documentiPer(d){
 const docs=DOCS.map(([t,l])=>[t,t===IDONEITA_PRIMO&&ruoloValido(d?.[PREF_PRIMO+"Qualifica"])?descrizioneIdoneita(d,t):l]);
 if(secondoPresente(d))docs.push([IDONEITA_SECONDO,descrizioneIdoneita(d,IDONEITA_SECONDO)]);
 return docs;
}
function sezioniPadrini(d){
 const sezioni=[];
 if(ruoloValido(d?.[PREF_PRIMO+"Qualifica"]))sezioni.push([nomeRuolo(d[PREF_PRIMO+"Qualifica"]),campiPersona(PREF_PRIMO)]);
 if(secondoPresente(d))sezioni.push([nomeRuolo(d[PREF_SECONDO+"Qualifica"]),campiPersona(PREF_SECONDO)]);
 return sezioni;
}
const campiPadriniRiepilogo = d=>sezioniPadrini(d).flatMap(([titolo,campi])=>campi.map(([k,l])=>[k,titolo+" – "+l]));
function cambioSceltaPadrini(d,scelta){
 const prima=d?.[PREF_PRIMO+"Qualifica"];
 const seconda=d?.[PREF_SECONDO+"Qualifica"];
 const leggi=ruolo=>{
   const pref=prima===ruolo?PREF_PRIMO:seconda===ruolo?PREF_SECONDO:null;
   return Object.fromEntries(CAMPI_PERSONA.map(([k])=>[k,pref?(d[pref+k]??""):""]));
 };
 const nuovaPrima=scelta==="entrambi"?(ruoloValido(prima)?prima:"padrino"):ruoloValido(scelta)?scelta:"";
 const nuovaSeconda=scelta==="entrambi"?(nuovaPrima==="padrino"?"madrina":"padrino"):"";
 const prossimi={...d};
 for(const [pref,ruolo] of [[PREF_PRIMO,nuovaPrima],[PREF_SECONDO,nuovaSeconda]]){
   prossimi[pref+"Qualifica"]=ruolo;
   const persona=ruolo?leggi(ruolo):{};
   for(const [k] of CAMPI_PERSONA)prossimi[pref+k]=persona[k]??"";
 }
 return prossimi;
}
const INPUT={width:"100%",boxSizing:"border-box",minHeight:40,padding:8,border:"1px solid #b6c7c3",borderRadius:7,background:"white",color:"#243c40"};
const PANEL={border:"1px solid #d5dfdc",borderRadius:10,padding:14,margin:"12px 0",background:"#fff"};
const ROW={display:"flex",flexWrap:"wrap",gap:9,alignItems:"center"};
const oggi=()=>new Intl.DateTimeFormat("sv-SE",{timeZone:"Europe/Rome",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
const adulto=d=>{if(!d.dataNascita)return false;const t=oggi();let a=Number(t.slice(0,4))-Number(d.dataNascita.slice(0,4));if(t.slice(5)<d.dataNascita.slice(5))a--;return a>=18;};
const nomeRichiedente=d=>adulto(d)?[d.nome,d.cognome].filter(Boolean).join(" "):[d.genitore1Nome,d.genitore1Cognome].filter(Boolean).join(" ");
const labelDoc=t=>t===IDONEITA_SECONDO?"Modulo di idoneità della seconda persona":DOCS.find(x=>x[0]===t)?.[1]||t;
const lista=d=>Array.isArray(d)?d:[];
async function rpc(nome,parametri){const {data,error}=await supabase.rpc(nome,parametri);if(error)throw error;return data;}
// V5 — riutilizzo delle RPC C115/C118/C119, senza modifiche alla Prima Comunione.
function profiloFedele(parrocchiaId){
 const id=localStorage.getItem("ars_utente_id");
 if(!id||localStorage.getItem("ars_parrocchia_id")!==parrocchiaId)throw new Error("Riapri la tua parrocchia per continuare.");
 return id;
}
let rinnovoInCorso=null;
async function rinnovaSessione(parrocchiaId,utenteId){
 const identificativo=localStorage.getItem("ars_identificativo");
 if(!identificativo)throw new Error("Riapri la tua parrocchia per continuare.");
 if(!rinnovoInCorso){rinnovoInCorso=rpc("entra_fedele",{p_identificativo:identificativo}).finally(()=>{rinnovoInCorso=null;});}
 const data=await rinnovoInCorso;
 if(data?.utente_id!==utenteId||data?.parrocchia_id!==parrocchiaId||!data?.sessione_chat)throw new Error("Riapri la tua parrocchia per continuare.");
 sessionStorage.setItem("ars_sessione_chat",data.sessione_chat);
 return data.sessione_chat;
}
async function rpcFedele(nome,p){
 const utente=profiloFedele(p.p_parrocchia_id);
 let token=sessionStorage.getItem("ars_sessione_chat");
 if(!token)token=await rinnovaSessione(p.p_parrocchia_id,utente);
 const invia=()=>rpc(nome,{...p,p_utente_id:utente,p_sessione:token});
 try{return await invia();}catch(e){if(!/Sessione non disponibile/i.test(e.message||""))throw e;token=await rinnovaSessione(p.p_parrocchia_id,utente);return invia();}
}
const EST={"image/jpeg":"jpg","image/png":"png","image/webp":"webp","application/pdf":"pdf"};
function verificaFile(file){if(!EST[file.type]||file.size>5*1024*1024)throw new Error("Scegli un PDF, JPG, PNG o WebP fino a 5 MB.");}
async function inviaDocumento({parrocchiaId,iscrizioneId,gestore,tipo,file,descrizione}){
 verificaFile(file);
 const base={p_parrocchia_id:parrocchiaId,p_iscrizione_id:iscrizioneId};
 if(gestore){const percorso=`${parrocchiaId}/${iscrizioneId}/${tipo}/${crypto.randomUUID()}.${EST[file.type]}`;
 const {error}=await supabase.storage.from("ars-cresima-documenti").upload(percorso,file,{contentType:file.type,upsert:false,cacheControl:"0"});if(error)throw error;
 return controlloOk(await rpc("ars_cresima_salva_documento",{...base,p_tipo:tipo,p_percorso:percorso,...(tipo.startsWith("supplementare_")?{p_descrizione:descrizione}: {})}));}
 const utente=profiloFedele(parrocchiaId);
 for(let tentativo=0;tentativo<2;tentativo++){
  const t=controlloOk(await rpcFedele("ars_cresima_prepara_documento",{...base,p_tipo:tipo,p_estensione:EST[file.type]}));
  const {error}=await supabase.storage.from("ars-cresima-documenti").upload(t.percorso,file,{contentType:file.type,upsert:false,cacheControl:"0"});
  if(error){if(tentativo===0)continue;throw error;}
  try{return controlloOk(await rpc("ars_cresima_conferma_documento",{...base,p_utente_id:utente,p_token:t.token,...(tipo.startsWith("supplementare_")?{p_descrizione:descrizione}: {})}));}
  catch(e){if(tentativo===0&&/Caricamento scaduto/i.test(e.message||""))continue;throw e;}
 }
}
function indicazioneErrore(e){return /sessione|token|autenticazione|utente non identificato/i.test(e?.message||"")?"Non siamo riusciti a completare l'operazione. Riprova.":(e?.message||"Operazione non riuscita.");}
export async function leggiConfigurazioneCresima(parrocchiaId, gestore=false){
 if(!parrocchiaId) throw new Error("Parrocchia non disponibile.");
 const data=await rpc("ars_cresima_configurazione_fedele",{p_parrocchia_id:parrocchiaId});
 if(!data?.anno_pastorale) throw new Error("Nessuna configurazione Cresima disponibile. La parrocchia deve salvare le impostazioni del percorso.");
 return data;
}
function controlloOk(data){if(!data?.ok)throw new Error(data?.messaggio||"Operazione non confermata dal server.");return data;}
// I dati del padrino e la relativa idoneità possono essere integrati più avanti.
// Non considerare automaticamente completo un fascicolo senza righe documentali.
export function statoPraticaCresima(r,config){
  const dati=[...lista(r.dati_mancanti)], documenti=lista(r.documenti);
  for(const [k,l] of [["comunePrimaComunione","Comune della Prima Comunione"]]) if(!String(r.dati_modulo?.[k]??"").trim()&&!dati.includes(l))dati.push(l);
  const rinviabili=dati.filter(x=>/padrino|madrina/i.test(x));
  const immediati=dati.filter(x=>!/padrino|madrina/i.test(x));
  for(const [tipo,nome] of documentiPer(r.dati_modulo)){
    const doc=documenti.find(x=>x.tipo===tipo);
    if(doc && ["ricevuto","non_necessario"].includes(doc.stato))continue;
    if(tipoIdoneita(tipo)){
      if(config?.anno_pastorale===r.anno_pastorale && config.modulo_idoneita?.pubblicato===true && config.modulo_idoneita.modalita==="nessuno")continue;
      rinviabili.push(nome);
    }else if(tipo==="certificato_battesimo" && config?.anno_pastorale===r.anno_pastorale && r.dati_modulo?.battesimoInQuestaParrocchia===true && config.certificato_battesimo_interno_obbligatorio===false){
      continue;
    }else immediati.push(nome);
  }
  return {immediati,rinviabili,incompleta:immediati.length+rinviabili.length>0,daIntegrare:rinviabili.length>0};
}
function Btn({children,...props}){return <button type="button" className="ars-sac-azione" {...props}>{children}</button>;}
function AllegaFile({onChange,disabled=false,children="Allega documento"}){
 const ref=React.useRef(null);
 return <><input ref={ref} type="file" accept="application/pdf,image/jpeg,image/png,image/webp" hidden disabled={disabled} onChange={onChange}/><Btn disabled={disabled} onClick={()=>ref.current?.click()}><span aria-hidden="true">↑ </span>{children}</Btn></>;
}
const nuovoTipo=()=>"supplementare_"+crypto.randomUUID().replace(/-/g,"");
const supplementare=t=>String(t).startsWith("supplementare_")&&t!==IDONEITA_SECONDO;
function AggiungiSupplementare({onAggiungi,disabled}){
 const [nome,setNome]=useState("");
 const [file,setFile]=useState(null);
 const [errore,setErrore]=useState("");
 function seleziona(e){
  const f=e.target.files?.[0];e.target.value="";
  if(!f)return;
  try{verificaFile(f);setFile(f);setNome(f.name.replace(/\.[^.]+$/, "").trim()||f.name);setErrore("");}
  catch(err){setErrore(indicazioneErrore(err));}
 }
 function aggiungi(){
  if(disabled||!file)return;
  const descrizione=nome.trim()||file.name.replace(/\.[^.]+$/, "").trim()||file.name;
  onAggiungi(nuovoTipo(),descrizione,file);
  setFile(null);setNome("");setErrore("");
 }
 return <div style={{...PANEL,border:"1px dashed #a67a29"}}>
  <AllegaFile disabled={disabled} onChange={seleziona}>{file?"Cambia file":"Aggiungi documento"}</AllegaFile>
  {file&&<><p>{file.name}</p><label>Nome o descrizione del documento<input style={INPUT} value={nome} onChange={e=>setNome(e.target.value)} disabled={disabled}/></label><p>Il nome è compilato automaticamente. Puoi modificarlo, se lo desideri.</p><Btn disabled={disabled} onClick={aggiungi}>Allega documento</Btn>{" "}<Btn disabled={disabled} onClick={()=>{setFile(null);setNome("");setErrore("");}}>Annulla</Btn></>}
  {errore&&<p role="alert" style={{color:"#a42b2b"}}>{errore}</p>}
 </div>;
}
function ModuloIdoneita({config,parrocchiaId,gestore}){
 const v=config?.modulo_idoneita;
 if(v?.pubblicato===true && v.modalita==="nessuno")return null;
 const percorso=`${parrocchiaId}/modulo-idoneita-cresima.pdf`;
 const personalizzato=v?.pubblicato===true && ["attestazione","dichiarazione"].includes(v.modalita) && v.pdf_percorso===percorso;
 const url=personalizzato ? supabase.storage.from("ars-comunione-moduli-pubblici").getPublicUrl(percorso).data.publicUrl+(v.pdf_aggiornato_il?"?v="+encodeURIComponent(v.pdf_aggiornato_il):"") : moduloIdoneitaStandard;
 return <>
   <p>{gestore?"Il modulo attesta l’idoneità del padrino o della madrina. Stampalo per consegnarlo al richiedente e acquisisci il documento compilato e firmato quando sarà disponibile.":"Il padrino o la madrina scelti per la Cresima devono presentare il documento di idoneità richiesto dalla parrocchia. Scarica e stampa il modulo, fallo compilare e firmare secondo le indicazioni riportate. Potrai consegnarlo anche successivamente."}</p>
   <p><a className="ars-cresima-modulo-link" href={url} target="_blank" rel="noopener noreferrer">Scarica e stampa il modulo</a></p>
 </>;
}
function RichiestaDocumentiSupplementari({config,gestore}){
 const richiesta=config?.modulo_idoneita?.pubblicato===true ? config.modulo_idoneita.ulteriori_documenti?.trim() : "";
 return <>
   <h4>{richiesta?"Ulteriore documentazione richiesta dalla parrocchia":"Ulteriori documenti"}</h4>
   {gestore&&<p>Per richiedere alle famiglie altri documenti riguardanti il cresimando, il padrino o la madrina (ad esempio certificati di Battesimo o Prima Comunione), compila il campo «Ulteriore documentazione richiesta» nelle impostazioni della Cresima (Card 01). Qui puoi acquisire i documenti consegnati.</p>}
   {richiesta&&<p style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{richiesta}</p>}
 </>;
}
async function scaricaFedele(base,tipo){
 const utente=profiloFedele(base.p_parrocchia_id);
 let sessione=sessionStorage.getItem("ars_sessione_chat")||await rinnovaSessione(base.p_parrocchia_id,utente);
 for(let i=0;i<2;i++){
 const response=await fetch("/api/cresima-documento",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({...base,p_tipo:tipo,p_utente_id:utente,p_sessione:sessione})});
 if(response.ok)return response.blob();
 if(response.status===401&&i===0){sessione=await rinnovaSessione(base.p_parrocchia_id,utente);continue;}
 throw new Error("Documento non disponibile. Riprova o rivolgiti alla parrocchia.");
 }
}
function Campi({titolo,campi,valori,cambia,disabled}){return <fieldset style={PANEL}><legend><strong>{titolo}</strong></legend><div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(210px,1fr))",gap:10}}>{campi.map(([k,label,tipo="text",required=false])=><label key={k} style={{display:"grid",gap:4}}>{label}{required?" *":""}{tipo==="genitore"||tipo==="padrino"?<select style={INPUT} required={required} value={valori[k]??""} onChange={e=>cambia(k,e.target.value)} disabled={disabled}><option value="">Seleziona</option>{(tipo==="genitore"?["padre","madre","tutore"]:["padrino","madrina"]).map(v=><option key={v} value={v}>{v[0].toUpperCase()+v.slice(1)}</option>)}</select>:<input style={INPUT} required={required} type={tipo} value={valori[k]??""} onChange={e=>cambia(k,e.target.value)} disabled={disabled} max={k==="dataNascita"?oggi():undefined}/>}</label>)}</div></fieldset>;}
function Avviso({errore,messaggio}){return <>{errore&&<p role="alert" style={{color:"#a52727",fontWeight:600}}>{errore}</p>}{messaggio&&<p role="status" style={{color:"#176248"}}>{messaggio}</p>}</>;}
function CampiPadrini({valori,cambia,onScelta,disabled}){
 const selezione=sceltaPadrini(valori);
 return <fieldset style={PANEL}>
  <legend><strong>Padrini e madrine</strong></legend>
  <p>Il nominativo e i documenti di idoneità possono essere comunicati successivamente.</p>
  <label>Chi accompagnerà il cresimando?
   <select style={INPUT} value={selezione} disabled={disabled} onChange={e=>onScelta(cambioSceltaPadrini(valori,e.target.value))}>
    <option value="dopo">Da comunicare successivamente</option>
    <option value="padrino">Padrino</option><option value="madrina">Madrina</option>
    <option value="entrambi">Padrino e madrina</option>
   </select>
  </label>
  {ruoloValido(valori[PREF_PRIMO+"Qualifica"])&&<Campi titolo={nomeRuolo(valori[PREF_PRIMO+"Qualifica"])} campi={campiPersona(PREF_PRIMO)} valori={valori} cambia={cambia} disabled={disabled}/>}
  {secondoPresente(valori)&&<Campi titolo={nomeRuolo(valori[PREF_SECONDO+"Qualifica"])} campi={campiPersona(PREF_SECONDO)} valori={valori} cambia={cambia} disabled={disabled}/>}
 </fieldset>;
}
function StampaDomanda({r,nomeParrocchia}){function stampa(){const w=window.open("","_blank","width=850,height=900");if(!w){window.alert("Consenti l'apertura della finestra di stampa.");return;}w.opener=null;const d=w.document;d.title="Domanda di Cresima";const css=d.createElement("style");css.textContent="@page{size:A4;margin:16mm}body{font:11pt Arial;color:#111}h1{font-size:18pt}h2{font-size:13pt;margin-top:18px}p{margin:5px 0}section{break-inside:avoid}";d.head.append(css);const add=(tag,t,parent=d.body)=>{const e=d.createElement(tag);e.textContent=t;parent.append(e);return e;};add("h1",nomeParrocchia||"Parrocchia");const giaFirmata=lista(r.documenti).some(x=>x.tipo==="domanda_firmata"&&x.stato==="ricevuto");add("h2",(giaFirmata?"Riepilogo iscrizione alla Cresima — ":"Domanda di iscrizione alla Cresima — ")+r.anno_pastorale);add("p","Anno del percorso: "+r.anno_percorso);const dati=r.dati_modulo||{};for(const [titolo,campi] of [["Cresimando",ANAGRAFICA],["Richiedente",adulto(dati)?ADULTO:GENITORE],["Secondo genitore",adulto(dati)?[]:SECONDO],["Battesimo",BATTESIMO],["Prima Comunione",COMUNIONE],...sezioniPadrini(dati)]){const sezione=add("section","");add("h2",titolo,sezione);for(const [k,l] of campi)if(dati[k])add("p",l+": "+dati[k],sezione);}if(giaFirmata)add("p","Riepilogo dei dati attuali. Non sostituisce la domanda originale sottoscritta.");else{add("p","Luogo e data: ______________________________");add("p","Firma del richiedente: ______________________________");}w.focus();w.print();}return <Btn onClick={stampa}>Stampa domanda</Btn>;}
function NuovaDomanda({parrocchiaId,nomeParrocchia,config,gestore,onSalvata,onChiudi}){
 const [d,setD]=useState({}),[anno,setAnno]=useState(1),[privacy,setPrivacy]=useState(false),[modalita,setModalita]=useState(gestore?"senza":""),[firma,setFirma]=useState(false),[firme,setFirme]=useState(null),[account,setAccount]=useState(""),[profili,setProfili]=useState([]),[busy,setBusy]=useState(false),[errore,setErrore]=useState(""),[msg,setMsg]=useState("");
 const [precedenti,setPrecedenti]=useState([]),[ricercaPC,setRicercaPC]=useState(""),[collegamento,setCollegamento]=useState(null),[allegati,setAllegati]=useState({}),[errorePC,setErrorePC]=useState("");
 const [registrata,setRegistrata]=useState(null);
 const [descrizioni,setDescrizioni]=useState({});
 useEffect(()=>{if(gestore)return;let vivo=true;rpcFedele("ars_cresima_recupera_dati_comunione",{p_parrocchia_id:parrocchiaId}).then(x=>{if(vivo)setPrecedenti(lista(x));}).catch(()=>{if(vivo)setErrorePC("Non siamo riusciti a recuperare le iscrizioni precedenti. Puoi compilare una nuova domanda.");});return()=>{vivo=false;};},[parrocchiaId,gestore]);
 async function cercaPC(){setErrorePC("");try{setPrecedenti(lista(await rpc("ars_cresima_recupera_comunione_parroco",{p_parrocchia_id:parrocchiaId,p_ricerca:ricercaPC})));}catch(e){setErrorePC(indicazioneErrore(e));}}
 function scegliPC(id){const x=precedenti.find(v=>v.comunione_bambino_id===id);setCollegamento(x||null);setFirma(false);setAllegati({});setDescrizioni({});setAccount("");setProfili([]);setD(x?{...x.dati_modulo,nome:x.nome,cognome:x.cognome,dataNascita:x.dataNascita}:{});}
 function scegliPadrini(prossimi){
  setAllegati(old=>{
    const copia={...old};
    if(d[PREF_PRIMO+"Qualifica"]!==prossimi[PREF_PRIMO+"Qualifica"])delete copia[IDONEITA_PRIMO];
    if(d[PREF_SECONDO+"Qualifica"]!==prossimi[PREF_SECONDO+"Qualifica"])delete copia[IDONEITA_SECONDO];
    return copia;
  });
  setD(prossimi);setFirma(false);
 }
 function scegliAllegato(tipo,e){const file=e.target.files?.[0];if(!file)return;try{verificaFile(file);setAllegati(o=>({...o,[tipo]:file}));setErrore("");}catch(err){setErrore(indicazioneErrore(err));}e.target.value="";}
 async function acquisisciAllegati(id,files){let rimasti={};for(const [tipo,file] of Object.entries(files)){try{await inviaDocumento({parrocchiaId,iscrizioneId:id,gestore,tipo,file,descrizione:tipo===IDONEITA_SECONDO?descrizioneIdoneita(d,tipo):descrizioni[tipo]});}catch(e){rimasti[tipo]=file;}}setAllegati(rimasti);return rimasti;}
 async function riprendi(){if(busy||!registrata)return;setBusy(true);try{const rimasti=await acquisisciAllegati(registrata,allegati);if(!Object.keys(rimasti).length)onSalvata("Iscrizione avvenuta con successo. I documenti sono stati acquisiti. Non occorre presentare una nuova domanda.");else setMsg("Alcuni documenti non sono ancora acquisiti. Puoi riprendere l'invio o completarli in seguito.");}finally{setBusy(false);}}
 useEffect(()=>{if(gestore)return;let vivo=true;rpc("ars_firme_leggi_modalita",{p_parrocchia_id:parrocchiaId,p_ambito:"cresima"}).then(x=>{if(!vivo)return;if(!["app","cartacea","entrambe"].includes(x?.modalita))throw new Error("Modalità di firma non disponibile.");setFirme(x.modalita);setModalita(x.modalita==="cartacea"?"cartacea":"app");}).catch(e=>{if(vivo)setErrore(indicazioneErrore(e));});return()=>{vivo=false;};},[parrocchiaId,gestore]);
 function cambia(k,v){setD(old=>({...old,[k]:v}));setFirma(false);if(["nome","cognome","dataNascita"].includes(k))setCollegamento(null);if(["nome","cognome","dataNascita","genitore1Nome","genitore1Cognome"].includes(k)){setAccount("");setProfili([]);}}
 async function cercaAccount(){setBusy(true);setErrore("");setAccount("");setProfili([]);try{const x=await rpc("ars_comunione_cerca_genitori_segreteria",{p_parrocchia_id:parrocchiaId,p_ricerca:nomeRichiedente(d)});setProfili(lista(x));if(!lista(x).length)setMsg("Nessun account trovato.");}catch(e){setErrore(indicazioneErrore(e));}finally{setBusy(false);}}
 async function salva(e){e.preventDefault();if(busy||registrata)return;setErrore("");setMsg("");if(!privacy||!config?.informativa_privacy_versione||!config?.informativa_privacy_testo){setErrore("Informativa privacy non disponibile o presa visione non confermata.");return;}if(gestore&&modalita==="con"&&!account){setErrore("Seleziona l'account del richiedente.");return;}if(!gestore&&(!firme||!modalita||(modalita==="app"&&!firma))){setErrore("Completa la modalità di sottoscrizione.");return;}setBusy(true);try{const dati=Object.fromEntries(Object.entries(d).map(([k,v])=>[k,typeof v==="string"?v.trim():v]));const p={p_parrocchia_id:parrocchiaId,p_anno_pastorale:config.anno_pastorale,p_anno_percorso:Number(anno),p_dati:dati,p_privacy_presa_visione:true,p_comunione_bambino_id:collegamento?.comunione_bambino_id||null};const x=controlloOk(await (gestore?rpc:rpcFedele)(gestore?(modalita==="con"?"ars_cresima_presenta_domanda_segreteria_con_account":"ars_cresima_presenta_domanda_segreteria"):"ars_cresima_presenta_domanda_firmata",{...p,...(gestore?(modalita==="con"?{p_utente_id:account}:{}):{p_modalita_firma:modalita,p_nominativo_firma:nomeRichiedente(d),p_conferma_firma:modalita==="app"&&firma})}));setRegistrata(x.iscrizione_id);let daInviare={...allegati};try{const pratiche=gestore?await rpc("ars_cresima_elenco_domande_parroco",{p_parrocchia_id:parrocchiaId,p_anno_pastorale:config.anno_pastorale}):await rpcFedele("ars_cresima_mie_domande",{p_parrocchia_id:parrocchiaId});const pratica=lista(pratiche).find(v=>v.iscrizione_id===x.iscrizione_id);for(const doc of lista(pratica?.documenti)){if(["ricevuto","non_necessario"].includes(doc.stato))delete daInviare[doc.tipo];}}catch(e){/* la domanda rimane registrata; gli allegati possono essere ripresi */}const rimasti=await acquisisciAllegati(x.iscrizione_id,daInviare);if(Object.keys(rimasti).length){setMsg("Domanda registrata. Alcuni documenti non sono ancora acquisiti: riprendi l'invio oppure completali in seguito.");return;}onSalvata("Iscrizione avvenuta con successo. La domanda è stata acquisita dalla parrocchia. Puoi completare la documentazione dalla tua scheda anche successivamente. Non occorre presentare una nuova domanda.");}catch(err){setErrore(indicazioneErrore(err));}finally{setBusy(false);}}
 if(registrata)return <section style={PANEL}><h3>Domanda registrata</h3><p>I dati della tua iscrizione sono conservati.</p>{Object.entries(allegati).map(([tipo,file])=><p key={tipo}>{descrizioni[tipo]||labelDoc(tipo)} — {file.name}</p>)}<Avviso errore={errore} messaggio={msg}/><div style={ROW}><Btn disabled={busy} onClick={riprendi}>{busy?"Invio in corso…":"Riprendi invio"}</Btn><Btn disabled={busy} onClick={()=>onSalvata("Domanda registrata. Puoi completare i documenti in seguito.")}>Completa in seguito</Btn></div></section>;
 const adultoNow=adulto(d);
 return <section style={PANEL}><h3>Nuova iscrizione alla Cresima</h3><p>Anno pastorale {config.anno_pastorale}</p><p>Compila i dati del cresimando e del richiedente. I dati contrassegnati con * sono necessari per identificare la persona e poterla contattare. Le informazioni sui Sacramenti e sul padrino o la madrina possono essere completate in seguito.</p>
 <form onSubmit={salva}><fieldset disabled={busy} style={{border:0,padding:0,margin:0}}>{Number(config.durata)>1&&<label>Anno del percorso <input style={INPUT} type="number" min="1" max={config.durata} required value={anno} onChange={e=>setAnno(e.target.value)}/></label>}{gestore&&<label>Modalità di iscrizione <select style={INPUT} value={modalita} onChange={e=>{setModalita(e.target.value);setFirma(false);setAccount("");}}><option value="senza">Richiedente senza account</option><option value="con">Richiedente con account</option></select></label>}
 <div style={PANEL}><h4>Recupera dalla Prima Comunione (facoltativo)</h4>{gestore&&<div style={ROW}><input style={INPUT} placeholder="Nome e cognome" value={ricercaPC} onChange={e=>setRicercaPC(e.target.value)}/><Btn disabled={ricercaPC.trim().length<2} onClick={cercaPC}>Cerca</Btn></div>}{precedenti.length>0&&<select style={INPUT} value={collegamento?.comunione_bambino_id||""} onChange={e=>scegliPC(e.target.value)}><option value="">Nuovo cresimando</option>{precedenti.map(x=><option key={x.comunione_bambino_id} value={x.comunione_bambino_id}>{x.nome} {x.cognome} — {x.dataNascita}</option>)}</select>}<p>Se il nominativo non è presente, compila normalmente la domanda.</p>{errorePC&&<p>{errorePC}</p>}</div>
 <Campi titolo="Dati del cresimando" campi={ANAGRAFICA} valori={d} cambia={cambia}/>{adultoNow?<Campi titolo="Recapiti del cresimando adulto" campi={ADULTO} valori={d} cambia={cambia}/>:<><Campi titolo="Genitore o tutore richiedente" campi={GENITORE} valori={d} cambia={cambia}/><Campi titolo="Secondo genitore (facoltativo)" campi={SECONDO} valori={d} cambia={cambia}/></>}
 {gestore&&modalita==="con"&&<div style={PANEL}><Btn disabled={!nomeRichiedente(d).trim()} onClick={cercaAccount}>Cerca account del richiedente</Btn>{profili.map(p=><label key={p.utente_id} style={{display:"block",margin:8}}><input type="radio" name="accountCresima" checked={account===p.utente_id} onChange={()=>setAccount(p.utente_id)}/> {p.nome} {p.cognome} · Identificativo: {p.identificativo||"—"}</label>)}</div>}
 <label>Il Battesimo è avvenuto in questa parrocchia? <select style={INPUT} value={typeof d.battesimoInQuestaParrocchia==="boolean"?String(d.battesimoInQuestaParrocchia):""} onChange={e=>{const v=e.target.value===""?null:e.target.value==="true";setD(o=>({...o,battesimoInQuestaParrocchia:v,...(v===true?{parrocchiaBattesimo:nomeParrocchia||o.parrocchiaBattesimo}: {})}));setFirma(false);}}><option value="">Da chiarire</option><option value="true">Sì</option><option value="false">No</option></select></label><Campi titolo="Battesimo" campi={BATTESIMO} valori={d} cambia={cambia}/><Campi titolo="Prima Comunione" campi={COMUNIONE} valori={d} cambia={cambia}/><CampiPadrini valori={d} cambia={cambia} onScelta={scegliPadrini} disabled={busy}/>
 <div style={PANEL}><h4>Documentazione da presentare</h4><p>{gestore?"I documenti richiesti devono essere consegnati alla parrocchia. Puoi registrare la domanda anche se non sono ancora disponibili tutti i documenti e acquisirli successivamente.":"I documenti richiesti devono essere consegnati alla parrocchia. Se non ne sei ancora in possesso, puoi completare l’iscrizione e presentarli successivamente, tramite l’app oppure direttamente in parrocchia."}</p>{documentiPer(d).filter(([tipo])=>tipo!=="domanda_firmata"&&!(tipoIdoneita(tipo)&&config.modulo_idoneita?.pubblicato&&config.modulo_idoneita.modalita==="nessuno")&&!(tipo==="certificato_battesimo"&&d.battesimoInQuestaParrocchia===true&&config.certificato_battesimo_interno_obbligatorio===false)).map(([tipo,nome])=><div key={tipo} style={{...PANEL,background:"#fffdf7"}}><strong>{nome}</strong>{tipoIdoneita(tipo)&&<ModuloIdoneita config={config} parrocchiaId={parrocchiaId} gestore={gestore}/>}{allegati[tipo]&&<p style={{color:"#176248"}}>Pronto per l’invio: {allegati[tipo].name}</p>}<div style={{marginTop:10}}><AllegaFile disabled={busy} onChange={e=>scegliAllegato(tipo,e)}>{allegati[tipo]?"Cambia allegato":tipoIdoneita(tipo)?"Allega il modulo compilato e firmato":"Allega documento"}</AllegaFile></div>{allegati[tipo]&&<p><Btn onClick={()=>setAllegati(o=>{const n={...o};delete n[tipo];return n;})}>Rimuovi</Btn></p>}</div>)}</div>
 <div style={PANEL}><RichiestaDocumentiSupplementari config={config} gestore={gestore}/>{Object.entries(allegati).filter(([t])=>supplementare(t)).map(([t,f])=><div key={t} style={PANEL}><strong>{descrizioni[t]}</strong><p>{f.name}</p><Btn onClick={()=>setAllegati(o=>{const n={...o};delete n[t];return n;})}>Rimuovi</Btn></div>)}<AggiungiSupplementare disabled={busy} onAggiungi={(t,n,f)=>{try{verificaFile(f);setDescrizioni(o=>({...o,[t]:n}));setAllegati(o=>({...o,[t]:f}));}catch(e){setErrore(indicazioneErrore(e));}}}/></div>
 <div style={PANEL}><h4>Informativa privacy</h4>{config.informativa_privacy_testo?<details><summary>Leggi l'informativa (versione {config.informativa_privacy_versione})</summary><p style={{whiteSpace:"pre-wrap"}}>{config.informativa_privacy_testo}</p></details>:<p>La parrocchia non ha ancora pubblicato l’informativa della Cresima. La registrazione sarà disponibile dopo la pubblicazione.</p>}<label><input type="checkbox" required disabled={!config.informativa_privacy_testo||!config.informativa_privacy_versione} checked={privacy} onChange={e=>setPrivacy(e.target.checked)}/> {gestore?"Confermo di aver consegnato l'informativa e raccolto la presa visione.":"Dichiaro di aver letto l'informativa privacy."}</label></div>
 <div style={PANEL}><h4>Firma della domanda</h4>{gestore?<p>Dopo la registrazione puoi stampare la domanda, raccogliere la firma cartacea e acquisire il documento dalla scheda.</p>:<>{firme==="entrambe"&&<label>Modalità <select style={INPUT} value={modalita} onChange={e=>{setModalita(e.target.value);setFirma(false);}}><option value="app">Conferma nell'app</option><option value="cartacea">Firma cartacea</option></select></label>}{modalita==="app"&&<label><input type="checkbox" required checked={firma} onChange={e=>setFirma(e.target.checked)}/> Confermo di aver letto il documento e sottoscrivo la domanda di iscrizione alla Cresima.{nomeRichiedente(d).trim()? " ("+nomeRichiedente(d).trim()+")":""}</label>}{modalita==="cartacea"&&<p>Stampa la domanda dopo la registrazione, firmala e consegnala alla parrocchia.</p>}</>}</div>
 <div style={ROW}><Btn onClick={onChiudi}>Annulla</Btn><button type="submit" className="ars-sac-azione" disabled={busy||!config.informativa_privacy_testo||!config.informativa_privacy_versione||(!gestore&&!firme)}>{busy?"Registrazione…":"Registra domanda"}</button></div></fieldset></form><Avviso errore={errore} messaggio={msg}/></section>;
}

function Scheda({r,config,gestore,puoAnnullare,parrocchiaId,nomeParrocchia,onRefresh}){
 const [confermaAnnullamento,setConfermaAnnullamento]=useState(false),[motivo,setMotivo]=useState(""),[edit,setEdit]=useState(false),[bozza,setBozza]=useState({}),[busy,setBusy]=useState(false),[errore,setErrore]=useState(""),[msg,setMsg]=useState("");
 const stato=statoPraticaCresima(r,config),d=r.dati_modulo||{},base={p_parrocchia_id:parrocchiaId,p_iscrizione_id:r.iscrizione_id};
 async function azione(fn,messaggio,refresh=true){if(busy)return;setBusy(true);setErrore("");setMsg("");try{await fn();if(messaggio)setMsg(messaggio);if(refresh)await onRefresh();}catch(e){setErrore(indicazioneErrore(e));}finally{setBusy(false);}}
 async function annulla(){await azione(async()=>{controlloOk(await rpc("ars_cresima_annulla_iscrizione_parroco",{...base,p_motivo:motivo.trim()||null}));setConfermaAnnullamento(false);},"Iscrizione annullata.");}
 async function sollecita(){await azione(()=>rpc("ars_cresima_sollecito_parroco",base).then(controlloOk),"Sollecito inviato al richiedente.",false);}
 async function salva(e){e.preventDefault();const patch={};for(const [k] of INTEGRABILI){if(String(bozza[k]??"").trim()!==String(d[k]??"").trim())patch[k]=String(bozza[k]??"").trim();}if(!Object.keys(patch).length){setEdit(false);return;}await azione(async()=>{controlloOk(await (gestore?rpc:rpcFedele)("ars_cresima_integra_domanda",{...base,p_dati_patch:patch,p_aggiornata_il_attesa:r.aggiornata_il}));setFileSospesi(old=>{
  const copia={...old};
  if(campiPadrini(PREF_PRIMO).some(([k])=>String(bozza[k]??"")!==String(d[k]??"")))delete copia[IDONEITA_PRIMO];
  if(campiPadrini(PREF_SECONDO).some(([k])=>String(bozza[k]??"")!==String(d[k]??"")))delete copia[IDONEITA_SECONDO];
  return copia;
 });setEdit(false);},"Dati aggiornati.");}
 function aggiornaDoc(tipo,nuovo){if(!["ricevuto","da_consegnare","non_necessario"].includes(nuovo))return;azione(()=>rpc("ars_cresima_registra_documento",{...base,p_tipo:tipo,p_stato:nuovo}).then(controlloOk),"Stato del documento aggiornato.");}
 const [fileSospesi,setFileSospesi]=useState({});
 const [descrizioniSospese,setDescrizioniSospese]=useState({});
 async function caricaFile(tipo,file,descrizione=tipo===IDONEITA_SECONDO?descrizioneIdoneita(d,tipo):descrizioniSospese[tipo]||lista(r.documenti).find(x=>x.tipo===tipo)?.descrizione){try{verificaFile(file);}catch(e){setErrore(indicazioneErrore(e));return;}setFileSospesi(o=>({...o,[tipo]:file}));setDescrizioniSospese(o=>({...o,[tipo]:descrizione}));await azione(async()=>{try{await inviaDocumento({parrocchiaId,iscrizioneId:r.iscrizione_id,gestore,tipo,file,descrizione});setFileSospesi(o=>{const n={...o};delete n[tipo];return n;});}catch(e){throw new Error("Invio interrotto. I dati della domanda sono conservati. Premi Riprendi invio.");}},"Documento acquisito.");}
 async function carica(tipo,event){const file=event.target.files?.[0];event.target.value="";if(file)await caricaFile(tipo,file);}
 async function apri(tipo){const w=window.open("","_blank");if(!w){setErrore("Consenti l'apertura della finestra nel browser.");return;}w.opener=null;try{const x=await (gestore?rpc:rpcFedele)("ars_cresima_apri_documento",{...base,p_tipo:tipo});if(!x?.ok)throw new Error(x?.messaggio||"File non disponibile.");if(x.origine==="firma_app"||x.origine==="prima_comunione"){w.close();setMsg(x.origine==="firma_app"?"Sottoscrizione nell'app registrata. Non è una scansione.":"Documento già acquisito dalla Prima Comunione. Per consultare l'originale rivolgiti alla parrocchia.");return;}if(x.origine!=="cresima"||x.bucket!=="ars-cresima-documenti"||!x.percorso)throw new Error("Documento non disponibile.");if(!gestore){const blob=await scaricaFedele(base,tipo);const url=URL.createObjectURL(blob);w.location.replace(url);setTimeout(()=>URL.revokeObjectURL(url),120000);return;}const {data,error}=await supabase.storage.from(x.bucket).createSignedUrl(x.percorso,60);if(error||!data?.signedUrl)throw error||new Error("Impossibile aprire il file.");w.location.replace(data.signedUrl);}catch(e){w.close();setErrore(indicazioneErrore(e));}}
 return <div style={PANEL}><div style={ROW}><strong>{r.nome} {r.cognome}</strong><span>· {r.data_nascita} · {r.anno_pastorale}</span>{Number(config?.durata)>1&&<span>· {r.anno_percorso}° anno</span>}</div><p style={{fontWeight:650,color:stato.incompleta?"#a52727":stato.daIntegrare?"#805915":"#176248"}}>{stato.incompleta?"Iscrizione attiva — da completare":"Pratica completa"}</p>{stato.immediati.length>0&&<p style={{color:"#a52727"}}>Da completare: {stato.immediati.join(" · ")}</p>}{stato.rinviabili.length>0&&<p style={{color:"#805915"}}>Da integrare successivamente: {stato.rinviabili.join(" · ")}</p>}
 <details><summary style={{cursor:"pointer",fontWeight:600}}>Apri domanda e documenti</summary><dl style={{display:"grid",gridTemplateColumns:"minmax(120px,1fr) 2fr",gap:5}}>{[...ANAGRAFICA,...(adulto(d)?ADULTO:[...GENITORE,...SECONDO]),...BATTESIMO,...COMUNIONE,...campiPadriniRiepilogo(d)].filter(([k])=>d[k]).map(([k,l])=><React.Fragment key={k}><dt>{l}</dt><dd style={{margin:0,overflowWrap:"anywhere"}}>{String(d[k])}</dd></React.Fragment>)}</dl>
 <div style={ROW}><StampaDomanda r={r} nomeParrocchia={nomeParrocchia}/><Btn disabled={busy} onClick={()=>{setBozza({...d});setEdit(true);setErrore("");}}>Integra i dati</Btn></div>
 {edit&&<form onSubmit={salva}><Campi titolo="Dati integrabili" campi={INTEGRABILI_BASE} valori={bozza} cambia={(k,v)=>setBozza(o=>({...o,[k]:v}))} disabled={busy}/><CampiPadrini valori={bozza} cambia={(k,v)=>setBozza(o=>({...o,[k]:v}))} onScelta={setBozza} disabled={busy}/><div style={ROW}><Btn disabled={busy} onClick={()=>setEdit(false)}>Annulla</Btn><button type="submit" disabled={busy} className="ars-sac-azione">Salva integrazioni</button></div></form>}
 <h4>Documentazione</h4>{documentiPer(d).map(([tipo,nome])=>{const doc=lista(r.documenti).find(x=>x.tipo===tipo);const attuale=doc?.stato||"da_consegnare";const esente=attuale==="non_necessario"||(attuale==="da_consegnare"&&config?.anno_pastorale===r.anno_pastorale&&((tipo==="certificato_battesimo"&&d.battesimoInQuestaParrocchia===true&&config.certificato_battesimo_interno_obbligatorio===false)||(tipoIdoneita(tipo)&&config.modulo_idoneita?.pubblicato===true&&config.modulo_idoneita.modalita==="nessuno")));return <div key={tipo} style={{borderTop:"1px solid #e4e9e7",padding:"12px 0"}}><strong>{nome}</strong>{tipoIdoneita(tipo)&&!esente&&<ModuloIdoneita config={config} parrocchiaId={parrocchiaId} gestore={gestore}/>}<p style={{margin:"5px 0"}}>{esente?"Non richiesto":attuale==="ricevuto"?"Ricevuto":"Da consegnare"}</p><div style={ROW}>{attuale==="ricevuto"&&<Btn disabled={busy} onClick={()=>apri(tipo)}>Apri documento</Btn>}{!esente&&(attuale==="da_consegnare"||attuale==="ricevuto")&&<AllegaFile disabled={busy} onChange={e=>carica(tipo,e)}>{attuale==="ricevuto"?"Sostituisci documento":tipoIdoneita(tipo)?"Allega il modulo compilato e firmato":"Allega documento"}</AllegaFile>}{fileSospesi[tipo]&&<Btn disabled={busy} onClick={()=>caricaFile(tipo,fileSospesi[tipo])}>Riprendi invio</Btn>}{gestore&&tipo!==IDONEITA_SECONDO&&<select aria-label={'Stato '+nome} style={{...INPUT,maxWidth:260}} value={attuale} disabled={busy} onChange={e=>aggiornaDoc(tipo,e.target.value)}><option value="da_consegnare">Da consegnare</option>{attuale==="ricevuto"&&<option value="ricevuto">Acquisito</option>}{tipo!=="domanda_firmata"&&<option value="non_necessario">Non necessario</option>}</select>}</div></div>;})}
 <div style={PANEL}><RichiestaDocumentiSupplementari config={config} gestore={gestore}/>{lista(r.documenti).filter(x=>supplementare(x.tipo)).map(x=><div key={x.tipo} style={PANEL}><strong>{x.descrizione||"Documento supplementare"}</strong><p>{x.stato==="ricevuto"?"Acquisito":"Da consegnare"}</p>{x.stato==="ricevuto"&&<Btn disabled={busy} onClick={()=>apri(x.tipo)}>Apri documento</Btn>}<AllegaFile disabled={busy} onChange={e=>carica(x.tipo,e)}>{x.stato==="ricevuto"?"Sostituisci documento":"Allega documento"}</AllegaFile></div>)}<AggiungiSupplementare disabled={busy} onAggiungi={(t,n,f)=>caricaFile(t,f,n)}/>{Object.entries(fileSospesi).filter(([t])=>supplementare(t)).map(([t,f])=><div key={t}><p>{descrizioniSospese[t]||"Documento supplementare"} — {f.name}</p><Btn disabled={busy} onClick={()=>caricaFile(t,f)}>Riprendi invio</Btn></div>)}</div>
 {puoAnnullare&&<div style={{...PANEL,background:"#fffaf7"}}><h4>Decisioni del parroco</h4><p>Non è necessario approvare o confermare questa iscrizione: rimane attiva anche se incompleta. Se necessario, puoi annullarla. Lo storico e gli eventuali versamenti sono conservati.</p>{stato.incompleta&&r.richiedente_utente_id&&<Btn disabled={busy} onClick={sollecita}>Invia sollecito alla famiglia</Btn>}{stato.incompleta&&!r.richiedente_utente_id&&<p>Il richiedente non ha un account collegato. Puoi contattarlo utilizzando i recapiti della domanda.</p>}<div style={{marginTop:10}}><Btn disabled={busy} onClick={()=>setConfermaAnnullamento(true)}>Annulla iscrizione</Btn></div>{confermaAnnullamento&&<div style={PANEL}><p><strong>Vuoi annullare l'iscrizione di {r.nome} {r.cognome}?</strong> L'iscrizione non sarà più attiva. Gli eventuali rimborsi saranno gestiti nella sezione Quote.</p><label>Motivo (facoltativo)<textarea style={INPUT} value={motivo} onChange={e=>setMotivo(e.target.value)} disabled={busy}/></label><div style={ROW}><Btn disabled={busy} onClick={()=>setConfermaAnnullamento(false)}>Mantieni iscrizione</Btn><Btn disabled={busy} onClick={annulla}>Conferma annullamento</Btn></div></div>}</div>}
 <Avviso errore={errore} messaggio={msg}/></details></div>;
}

export default function IscrizioniCresima({parrocchiaId,nomeParrocchia,annoAttivo,gestore=false}){
 const [config,setConfig]=useState(null),[righe,setRighe]=useState([]),[loading,setLoading]=useState(true),[errore,setErrore]=useState(""),[msg,setMsg]=useState(""),[nuova,setNuova]=useState(false),[ricerca,setRicerca]=useState(""),[filtro,setFiltro]=useState("tutte"),[puoAnnullare,setPuoAnnullare]=useState(false);
 async function aggiorna(){const cfg=await leggiConfigurazioneCresima(parrocchiaId,gestore);const anno=cfg?.anno_pastorale;const x=gestore?(anno?await rpc("ars_cresima_elenco_domande_parroco",{p_parrocchia_id:parrocchiaId,p_anno_pastorale:anno}):[]):await rpcFedele("ars_cresima_mie_domande",{p_parrocchia_id:parrocchiaId});setConfig(cfg);setRighe(lista(x));}
 useEffect(()=>{let vivo=true;setConfig(null);setRighe([]);setPuoAnnullare(false);setLoading(true);setErrore("");setNuova(false);(async()=>{try{const cfg=await leggiConfigurazioneCresima(parrocchiaId,gestore);const anno=cfg?.anno_pastorale;const x=gestore?(anno?await rpc("ars_cresima_elenco_domande_parroco",{p_parrocchia_id:parrocchiaId,p_anno_pastorale:anno}):[]):await rpcFedele("ars_cresima_mie_domande",{p_parrocchia_id:parrocchiaId});if(vivo){setConfig(cfg);setRighe(lista(x));}if(gestore){try{const perm=await rpc("ars_cresima_puo_annullare",{p_parrocchia_id:parrocchiaId});if(vivo)setPuoAnnullare(perm===true);}catch(e){if(vivo)setErrore("Controllo funzione annullamento non disponibile: "+e.message);}}}catch(e){if(vivo)setErrore(indicazioneErrore(e));}finally{if(vivo)setLoading(false);}})();return()=>{vivo=false;};},[parrocchiaId,annoAttivo,gestore]);
 useEffect(()=>{if(!parrocchiaId)return;let vivo=true;let seriale=0;async function focus(){const n=++seriale;try{const cfg=await leggiConfigurazioneCresima(parrocchiaId,gestore);const x=await (gestore?rpc:rpcFedele)(gestore?"ars_cresima_elenco_domande_parroco":"ars_cresima_mie_domande",{p_parrocchia_id:parrocchiaId,...(gestore?{p_anno_pastorale:cfg.anno_pastorale}:{})});if(vivo&&n===seriale){setConfig(cfg);setRighe(lista(x));}}catch(e){if(vivo&&n===seriale)setErrore(indicazioneErrore(e));}}window.addEventListener("focus",focus);return()=>{vivo=false;window.removeEventListener("focus",focus);};},[parrocchiaId,gestore]);
 const incomplete=righe.filter(r=>statoPraticaCresima(r,config).incompleta).length,rinviabili=righe.filter(r=>statoPraticaCresima(r,config).daIntegrare).length;
 const visibili=righe.filter(r=>{const s=statoPraticaCresima(r,config);return `${r.nome} ${r.cognome} ${r.cognome} ${r.nome}`.toLocaleLowerCase("it").includes(ricerca.trim().toLocaleLowerCase("it"))&&(filtro==="tutte"||(filtro==="incomplete"&&s.incompleta)||(filtro==="rinviabili"&&s.daIntegrare)||(filtro==="complete"&&!s.incompleta&&!s.daIntegrare));});
 return <section className="ars-sac-pannello ars-cresima-iscrizioni" style={{textAlign:"left",marginTop:16}}><style>{`
 .ars-cresima-iscrizioni button.ars-sac-azione{border:1px solid #a67a29;border-radius:9px;background:#a67a29;color:white;padding:10px 16px;font:inherit;font-weight:600;cursor:pointer;line-height:1.35;}
 .ars-cresima-iscrizioni a.ars-cresima-modulo-link{display:inline-block;box-sizing:border-box;max-width:100%;border:1px solid #a67a29;border-radius:9px;background:#fff;color:#8b651e;padding:10px 16px;font:inherit;font-weight:600;line-height:1.35;text-decoration:none;}
 .ars-cresima-iscrizioni a.ars-cresima-modulo-link:hover{background:#fff5df;}
 .ars-cresima-iscrizioni a.ars-cresima-modulo-link:focus-visible{outline:2px solid #a67a29;outline-offset:3px;}
 .ars-cresima-iscrizioni button.ars-sac-azione:disabled{opacity:.5;cursor:not-allowed;}
 .ars-cresima-iscrizioni button.ars-sac-azione:focus-visible,.ars-cresima-iscrizioni summary:focus-visible{outline:2px solid #a67a29;outline-offset:3px;}
 .ars-cresima-iscrizioni summary{cursor:pointer;color:#243c40;font-weight:600;}
 .ars-cresima-iscrizioni input,.ars-cresima-iscrizioni select,.ars-cresima-iscrizioni textarea{font:inherit;}
 `}</style><h3>{gestore?"Iscrizioni e documentazione":"Le mie iscrizioni alla Cresima"}</h3><details open style={PANEL}><summary>Come utilizzare questa pagina</summary>{gestore?<ol style={{lineHeight:1.55,paddingLeft:22}}><li><strong>Consulta le iscrizioni ricevute.</strong> Le domande inviate dalle famiglie compaiono automaticamente nell'elenco. Non devi approvarle. Puoi recuperare i dati dalla Prima Comunione quando presenti.</li><li><strong>Iscrizione in segreteria.</strong> Usa il pulsante qui sotto quando una famiglia presenta la domanda direttamente in parrocchia. Puoi registrare anche chi non possiede un account.</li><li><strong>Controlla le segnalazioni.</strong> Il numero delle iscrizioni incomplete comprende anche quelle con dati o documenti da integrare durante il percorso. Apri la scheda per sapere cosa manca. La partecipazione al catechismo non viene bloccata.</li><li><strong>Registra la consegna.</strong> Apri la domanda, individua il documento e carica la scansione o la fotografia del documento consegnato in parrocchia. Le famiglie possono anche caricare PDF o foto.</li><li><strong>Sollecito e annullamento.</strong> Il parroco può sollecitare le famiglie con account e, se necessario, annullare un'iscrizione. In assenza di interventi, l'iscrizione rimane attiva.</li></ol>:<ol style={{lineHeight:1.55,paddingLeft:22}}><li><strong>Presenta la domanda.</strong> Premi «Nuova iscrizione» e inserisci i dati del cresimando e i recapiti del richiedente.</li><li><strong>Indica i Sacramenti ricevuti.</strong> Inserisci le informazioni sul Battesimo e sulla Prima Comunione che conosci. Potrai completare quelle mancanti.</li><li><strong>Padrino o madrina.</strong> Puoi indicare il nominativo e consegnare l'eventuale idoneità anche in seguito. Consulta le indicazioni della parrocchia.</li><li><strong>Invia la domanda.</strong> Leggi l'informativa privacy e segui le indicazioni sulla firma. Non occorre avere già tutti i documenti.</li><li><strong>Completa la pratica.</strong> Dopo l'invio, apri la domanda per integrare i dati e caricare i documenti. Se preferisci, consegnali in segreteria. L'iscrizione al catechismo rimane attiva anche se incompleta.</li></ol>}</details>
 {loading&&<p role="status">Caricamento…</p>}<Avviso errore={errore} messaggio={msg}/><div style={ROW}><Btn disabled={loading||nuova} onClick={()=>{if(!config?.anno_pastorale){setErrore("Le impostazioni non sono disponibili: verifica l'anno pastorale e le impostazioni della Cresima.");return;}setNuova(true);setMsg("");}}>{gestore?"+ Iscrizione in segreteria":"+ Nuova iscrizione"}</Btn></div>{!loading&&!config?.anno_pastorale&&<p>Le impostazioni delle iscrizioni non sono ancora disponibili.</p>}
 {config?.informazioni&&<p style={{whiteSpace:"pre-wrap"}}>{config.informazioni}</p>}{nuova&&config&&<NuovaDomanda key={parrocchiaId} parrocchiaId={parrocchiaId} nomeParrocchia={nomeParrocchia} config={config} gestore={gestore} onChiudi={()=>setNuova(false)} onSalvata={async m=>{setNuova(false);setMsg(m);try{await aggiorna();}catch(e){setErrore("Domanda registrata; impossibile aggiornare l'elenco: "+e.message);}}}/>}
 {gestore&&!loading&&config?.anno_pastorale&&<div style={PANEL}><div style={ROW}><strong>{righe.length} iscrizioni</strong><span style={{color:"#176248"}}>{righe.length-incomplete} complete</span><strong style={{color:incomplete?"#a52727":"#176248"}}>{incomplete} incomplete</strong><span style={{color:"#805915"}}>{rinviabili} da integrare</span></div>{incomplete>0&&<p role="alert" style={{color:"#a52727"}}>Sono presenti iscrizioni incomplete. Rimangono attive: apri le schede per verificare i dati o documenti mancanti.</p>}<div style={ROW}><input style={{...INPUT,maxWidth:270}} value={ricerca} onChange={e=>setRicerca(e.target.value)} placeholder="Cerca nome e cognome"/><select aria-label="Filtra iscrizioni" style={{...INPUT,maxWidth:220}} value={filtro} onChange={e=>setFiltro(e.target.value)}><option value="tutte">Tutte</option><option value="incomplete">Incomplete</option><option value="rinviabili">Da integrare durante il percorso</option><option value="complete">Complete</option></select></div></div>}
 {!loading&&config?.anno_pastorale&&!visibili.length&&!errore&&<p>Nessuna iscrizione da visualizzare.</p>}{visibili.map(r=><Scheda key={r.iscrizione_id} r={r} config={config} gestore={gestore} puoAnnullare={puoAnnullare} parrocchiaId={parrocchiaId} nomeParrocchia={nomeParrocchia} onRefresh={aggiorna}/>)}
 </section>;
}