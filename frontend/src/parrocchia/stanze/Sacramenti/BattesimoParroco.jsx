import React, { useEffect, useState } from "react";
import { supabase } from "../../../supabaseClient";
import moduloIdoneitaStandard from "./idoneita-Padrini-e-Madrine.pdf";
import { intestazioneStampaArs, STILI_INTESTAZIONE_STAMPA_ARS } from "../PagamentiParrocchia/PagamentiParrocchia";

const RPC = "ars_battesimo_impostazioni_gestione";
const BUCKET = "ars-comunione-moduli-pubblici";
const CARDS = [
  ["impostazioni", "Impostazioni", "Modalità, documenti e preparazione"],
  ["domande", "Domande e documentazione", "Nuove domande, pratiche e archivio"],
  ["padrini", "Padrini e madrine", "Documentazione e verifica dell'idoneità"],
  ["preparazione", "Preparazione e Catecumenato", "Bambini, fanciulli e ragazzi, adulti"],
  ["celebrazioni", "Verso il Battesimo", "Celebrazioni comunitarie e individuali"],
  ["registro", "Registro dei Battesimi", "Atti, certificati e stampe"],
];
const AREE_IMPOSTAZIONI = [
  { id: "generali", titolo: "Impostazioni generali", descrizione: "Celebrazioni, domande, modulistica comune, padrini, offerte e privacy", guida: ["Configura le modalità di celebrazione e i canali per ricevere le domande.", "Indica solo i documenti validi per tutti i percorsi; quelli specifici si impostano nelle tre sottocard.", "Scegli il modulo di idoneità, le informazioni generali e l’eventuale offerta facoltativa. Completa l’informativa privacy separatamente.", "Salva le modifiche. Le stampe utilizzano le impostazioni salvate."] },
  { id: "bambini", titolo: "01.1 — Battesimo dei neonati e dei bambini", descrizione: "Documenti, incontri con genitori e padrini, informazioni per le famiglie", guida: ["Indica i documenti specifici da richiedere ai genitori. Seleziona Obbligatorio oppure Solo se pertinente quando necessario. La domanda può essere avviata anche prima della nascita.", "Configura il coinvolgimento di genitori e padrini e, se utile, il numero indicativo di incontri.", "Scrivi le istruzioni da consegnare alle famiglie. Per i casi fuori parrocchia, richiedi il nulla osta solo quando pertinente.", "Salva e stampa il foglio informativo del percorso. Le singole date e presenze saranno gestite nella card 04."] },
  { id: "ragazzi", titolo: "01.2 — Iniziazione cristiana dei fanciulli e dei ragazzi", descrizione: "Documentazione, preparazione e prosecuzione verso Comunione e Cresima", guida: ["Indica i documenti specifici e le informazioni da consegnare alla famiglia. Non ripetere i documenti già impostati nelle Impostazioni generali.", "Definisci, se utile, la durata orientativa senza imporla al singolo ragazzo.", "Nella card 04 potrai concordare un percorso individuale, affidare il ragazzo a un catechista o a un gruppo attivo. Per Comunione e Cresima si utilizzeranno le rispettive aree già esistenti.", "Salva e stampa le indicazioni specifiche per questo percorso."] },
  { id: "adulti", titolo: "01.3 — Catecumenato degli adulti", descrizione: "Documentazione, accompagnamento e preparazione ai tre sacramenti", guida: ["Indica i documenti specifici dell’interessato e le informazioni utili per iniziare il cammino. Non ripetere i documenti comuni.", "La durata può essere lasciata da definire; il percorso individuale è concordato dal parroco secondo le disposizioni ecclesiastiche.", "La card 04 gestirà catechisti, incontri, tappe del catecumenato e mistagogia. Comunione e Cresima saranno gestite nelle rispettive aree.", "Salva e stampa le indicazioni specifiche per il catecumeno."] },
];
const ambitoDocumento = d => ["bambini", "ragazzi", "adulti"].includes(d?.percorso) ? d.percorso : "generali";
const documentiPer = (d, percorso) => { const m=new Map(); for(const x of d.documenti_richiesti.filter(x=>ambitoDocumento(x)==="generali"))m.set(x.nome.trim().toLocaleLowerCase("it"),x); if(percorso!=="generali")for(const x of d.documenti_richiesti.filter(x=>ambitoDocumento(x)===percorso))m.set(x.nome.trim().toLocaleLowerCase("it"),x); return [...m.values()]; };
function descriviDocumento(d) { return `${d.nome}${d.solo_se_pertinente ? " — solo se pertinente" : ""}${d.obbligatorio ? " — richiesto" : " — facoltativo"}`; }
function righeStampa(d, percorso) {
  const righe = [["Modalità di celebrazione", [d.battesimi_comunitari&&"Comunitaria",d.battesimi_individuali&&"Individuale",d.modalita_da_concordare&&"Da concordare con il parroco"].filter(Boolean).join(" · ") || "Da concordare"],
    ["Presentazione della domanda", [d.domande_online&&"Online",d.domande_segreteria&&"In segreteria"].filter(Boolean).join(" · ")||"Contattare la parrocchia"],
    ["Modulo di domanda",d.modulo_iscrizione_tipo==="personalizzato"?"Modulo della parrocchia.":"Modulo standard Ars Liturgica."],
    ["Preavviso consigliato", d.preavviso_consigliato_giorni == null ? "Non specificato" : `${d.preavviso_consigliato_giorni} giorni (indicativo)`],
    ["Informazioni generali",d.informazioni||"Contattare la segreteria parrocchiale."],
    ["Documenti del battezzando",documentiPer(d,percorso).map(descriviDocumento).join("\n")||"Da concordare con la parrocchia."],
    ["Documenti dei padrini e delle madrine",d.documenti_padrini.filter(x=>x.nome!="Attestazione di idoneità"||d.modulo_idoneita.modalita!=="attestazione").map(descriviDocumento).join("\n")||"Nessun documento aggiuntivo configurato."],
    ["Modulo di idoneità",d.modulo_idoneita.modalita==="attestazione"?"Attestazione di idoneità: disponibile presso la parrocchia.":d.modulo_idoneita.modalita==="nessuno"?"Modulo non richiesto dalla parrocchia.":"Da concordare."],
    ["Offerta facoltativa",d.modalita_contribuzione==="offerta_libera"?"Offerta libera.":d.modalita_contribuzione==="offerta_suggerita"&&Number(d.offerta_suggerita)>0?`Importo suggerito: € ${Number(d.offerta_suggerita).toLocaleString("it-IT",{minimumFractionDigits:2})} — sempre facoltativo.`:"Nessuna richiesta di offerta."],
    ["Battesimo fuori parrocchia o diocesi","Concordare con le parrocchie interessate l’eventuale nulla osta e gli adempimenti applicabili."]];
  if(percorso==="bambini") { const c=d.preparazione_bambini;righe.push(["Preparazione",[c.coinvolgimento_genitori&&"Coinvolgimento dei genitori",c.coinvolgimento_padrini&&"Coinvolgimento dei padrini e delle madrine",c.numero_incontri!=null&&`Numero indicativo di incontri: ${c.numero_incontri}`].filter(Boolean).join("\n")||"Da concordare"],["Indicazioni per le famiglie",c.indicazioni||"Da concordare con il parroco."]); }
  if(percorso==="ragazzi"||percorso==="adulti") {const c=d[`preparazione_${percorso}`];righe.push(["Durata orientativa",c.durata==null?"Da concordare":`${c.durata} ${c.unita_durata||""}`],["Indicazioni per il percorso",c.indicazioni||"Da concordare con il parroco."],["Iniziazione cristiana","Per la preparazione e la registrazione di Prima Comunione e Cresima seguire le indicazioni della parrocchia e utilizzare le rispettive aree dell’app quando previste."]);}
  return righe;
}
function stampaA4(nome, titolo, righe) {
  const w=window.open("about:blank","_blank");if(!w)throw new Error("Il browser ha bloccato la finestra di stampa. Consenti le finestre per questo sito e riprova.");
  w.opener=null;const doc=w.document;doc.title=titolo;doc.documentElement.lang="it";
  const crea=(tag,txt,parent)=>{const n=doc.createElement(tag);if(txt!=null)n.textContent=String(txt);parent.appendChild(n);return n;};
  crea("style",`${STILI_INTESTAZIONE_STAMPA_ARS}@page{size:A4 portrait;margin:15mm}body{margin:24px;color:#222;font:11pt/1.45 Arial,sans-serif}h1{text-align:center;font:700 18pt Georgia,serif}h2{font:700 12pt Georgia,serif;margin:14px 0 5px}p{white-space:pre-wrap;overflow-wrap:anywhere;margin:0 0 8px}section{break-inside:avoid}button{padding:10px 22px;margin-top:18px;cursor:pointer}@media print{body{margin:0}button{display:none}}`,doc.head);
  doc.body.replaceChildren();doc.body.insertAdjacentHTML("afterbegin",intestazioneStampaArs(nome||"Parrocchia"));crea("h1",titolo,doc.body);
  for(const [h,t] of righe){const el=crea("section",null,doc.body);crea("h2",h,el);crea("p",t,el);}
  crea("button","Stampa / Salva PDF",doc.body).addEventListener("click",()=>w.print());w.focus();
}
const IDONEITA = { testo: "", titolo: "Dichiarazione di idoneità del padrino o della madrina", modalita: "da_configurare", pubblicato: false, pdf_percorso: null, firma_parroco: true, firma_interessato: true };
const INIZIALI = {
  battesimi_comunitari: true, battesimi_individuali: true, modalita_da_concordare: true,
  domande_online: false, domande_segreteria: true, preavviso_consigliato_giorni: null,
  informazioni: "", modulo_iscrizione_tipo: "standard", modulo_pdf_percorso: null,
  documenti_richiesti: [], documenti_padrini: [], modulo_idoneita: IDONEITA,
  preparazione_bambini: { numero_incontri: null, coinvolgimento_genitori: true, coinvolgimento_padrini: true, indicazioni: "" },
  preparazione_ragazzi: { durata: null, unita_durata: null, indicazioni: "" },
  preparazione_adulti: { durata: null, unita_durata: null, indicazioni: "" },
  modalita_contribuzione: "nessuna", offerta_suggerita: null,
};
function normalizza(dati = {}) {
  const r = Object.fromEntries(Object.keys(INIZIALI).map(k => [k, dati[k] ?? INIZIALI[k]]));
  for (const k of ["modulo_idoneita", "preparazione_bambini", "preparazione_ragazzi", "preparazione_adulti"]) r[k] = { ...INIZIALI[k], ...(dati[k] || {}) };
  for (const k of ["documenti_richiesti", "documenti_padrini"]) if (!Array.isArray(r[k])) r[k] = [];
  return r;
}
function numeroIntero(v, etichetta, minimo = 0) {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  if (!Number.isSafeInteger(n) || n < minimo || n > 2147483647) throw new Error(`${etichetta}: inserisci un numero intero valido.`);
  return n;
}
function payload(dati) {
  const d = normalizza(dati);
  d.preavviso_consigliato_giorni = numeroIntero(d.preavviso_consigliato_giorni, "Preavviso");
  d.preparazione_bambini.numero_incontri = numeroIntero(d.preparazione_bambini.numero_incontri, "Numero di incontri");
  for (const k of ["preparazione_ragazzi", "preparazione_adulti"]) {
    const r = d[k]; r.durata = numeroIntero(r.durata, "Durata del percorso", 1);
    if (r.durata === null) r.unita_durata = null;
    else if (!["giorni", "settimane", "mesi", "anni"].includes(r.unita_durata)) throw new Error("Se indichi una durata, scegli anche l'unità di tempo.");
  }
  for (const k of ["documenti_richiesti", "documenti_padrini"]) {
    const nomi = new Set();
    d[k] = d[k].map((x) => {
      const nome = String(x.nome || "").trim();
      if (!nome || nome.length > 80) throw new Error("Ogni documento deve avere un nome da 1 a 80 caratteri.");
      const chiave = `${ambitoDocumento(x)}:${nome.toLocaleLowerCase("it")}`;
      if (nomi.has(chiave)) throw new Error(`Documento duplicato: ${nome}`);
      nomi.add(chiave); return { ...x, nome, obbligatorio: x.obbligatorio === true };
    });
  }
  if (d.modalita_contribuzione === "offerta_suggerita") {
    const n = Number(d.offerta_suggerita);
    if (!Number.isFinite(n) || n <= 0 || n > 9999999999.99 || Math.abs(n * 100 - Math.round(n * 100)) > 0.00001) throw new Error("Indica un'offerta suggerita positiva, con massimo due decimali.");
    d.offerta_suggerita = n;
  } else d.offerta_suggerita = null;
  return d;
}
const prossimoNumero = v => { const m = String(v || "").match(/^(.*?)(\d+)$/); return !v ? "1" : m ? `${m[1]}${Number(m[2])+1}` : `${v}-2`; };
function modelloPrivacy(nome, anagrafica) {
  return `INFORMATIVA SUL TRATTAMENTO DEI DATI PERSONALI\nRichiesta di Battesimo e percorso di preparazione\n\n1. Titolare del trattamento: ${nome || "[Denominazione della parrocchia]"}. ${anagrafica?.indirizzo||"[Indirizzo]"} — ${anagrafica?.email||"[Email]"} — ${anagrafica?.telefono||"[Telefono]"}. [Indicare il contatto del DPO, se nominato].\n\n2. Dati e finalità: [Precisare i dati e le finalità della domanda, della preparazione, delle comunicazioni, della gestione dei padrini e del registro sacramentale].\n\n3. Base del trattamento: [Indicare le basi giuridiche, le condizioni applicabili ai dati particolari e quali dati sono necessari o facoltativi].\n\n4. Destinatari, fornitori e trasferimenti: [Completare].\n\n5. Tempi di conservazione: [Distinguere registri sacramentali e documentazione delle pratiche].\n\n6. Diritti degli interessati, reclami e contatti: [Completare].\n\n7. Decisioni automatizzate: [Completare].\n\nPRESA VISIONE\nDichiaro di avere ricevuto e letto l'informativa.\nLuogo e data: __________________\nFirma dell'interessato o del genitore/tutore: __________________`;
}
function Spunta({ checked, onChange, children }) { return <label className="ars-bat-spunta"><input type="checkbox" checked={!!checked} onChange={e=>onChange(e.target.checked)} /> <span>{children}</span></label>; }
function Campo({ titolo, children }) { return <label className="ars-bat-campo"><span>{titolo}</span>{children}</label>; }
function Sezione({ titolo, descrizione, children }) { return <fieldset className="ars-bat-sezione"><legend>{titolo}</legend>{descrizione && <p className="ars-bat-nota">{descrizione}</p>}{children}</fieldset>; }
function Documenti({ titolo, lista, cambia, suggerimenti }) {
  const aggiungi = (nome = "") => cambia([...lista, { nome, obbligatorio: false, solo_se_pertinente: /nulla osta|preparazione svolta altrove/i.test(nome) }]);
  return <div className="ars-bat-documenti"><h4>{titolo}</h4>
    {!lista.length && <p className="ars-bat-nota">Nessun documento aggiuntivo configurato.</p>}
    {lista.map((doc, i)=><div className="ars-bat-doc" key={i}>
      <Campo titolo={`Documento ${i+1}`}><input value={doc.nome || ""} maxLength={80} onChange={e=>cambia(lista.map((x,j)=>j===i?{...x,nome:e.target.value}:x))} /></Campo>
      <Spunta checked={doc.obbligatorio} onChange={v=>cambia(lista.map((x,j)=>j===i?{...x,obbligatorio:v}:x))}>Obbligatorio</Spunta>
      <Spunta checked={doc.solo_se_pertinente} onChange={v=>cambia(lista.map((x,j)=>j===i?{...x,solo_se_pertinente:v}:x))}>Solo se pertinente</Spunta>
      <button type="button" className="ars-sac-stampa" onClick={()=>cambia(lista.filter((_,j)=>j!==i))}>Rimuovi</button>
    </div>)}
    <div className="ars-bat-azioni">{suggerimenti.filter(n=>!lista.some(d=>d.nome?.toLocaleLowerCase("it")===n.toLocaleLowerCase("it"))).map(n=><button type="button" className="ars-sac-stampa" key={n} onClick={()=>aggiungi(n)}>+ {n}</button>)}<button type="button" className="ars-sac-stampa" onClick={()=>aggiungi()}>+ Altro documento</button></div>
  </div>;
}
function Durata({ titolo, valore, cambia }) { return <div className="ars-bat-preparazione"><h4>{titolo}</h4><p className="ars-bat-nota">Indica una durata orientativa solo se utile. Il percorso individuale sarà concordato con il parroco.</p><div className="ars-bat-due"><Campo titolo="Durata orientativa (facoltativa)"><input type="number" min="1" step="1" value={valore.durata ?? ""} onChange={e=>cambia({...valore,durata:e.target.value})} /></Campo><Campo titolo="Unità di tempo"><select value={valore.unita_durata || ""} onChange={e=>cambia({...valore,unita_durata:e.target.value})}><option value="">Da definire</option>{["giorni","settimane","mesi","anni"].map(x=><option key={x} value={x}>{x}</option>)}</select></Campo></div><Campo titolo="Indicazioni per il percorso"><textarea rows={3} value={valore.indicazioni || ""} onChange={e=>cambia({...valore,indicazioni:e.target.value})}/></Campo></div>; }
function urlPdf(path, id) { if (!path || !path.startsWith(`${id}/`) || path.includes("..")) return null; return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl; }
async function caricaPdf(file, id, tipo) {
  if (!file || !file.size || file.size > 10 * 1024 * 1024 || !/\.pdf$/i.test(file.name) || await file.slice(0,5).text() !== "%PDF-") throw new Error("Scegli un PDF valido di massimo 10 MB.");
  const path = `${id}/modulo-${tipo}-battesimo-${crypto.randomUUID()}.pdf`;
  const {error} = await supabase.storage.from(BUCKET).upload(path,file,{upsert:false,contentType:"application/pdf",cacheControl:"0"});
  if (error) throw new Error(`Caricamento PDF non riuscito: ${error.message}`);
  return path;
}
function ImpostazioniBattesimo({parrocchiaId, nomeParrocchia, onIndietro}) {
  const [area,setArea]=useState(null);
  const [configurata,setConfigurata]=useState(false);
  const [anagrafica,setAnagrafica]=useState(null);
  const [dati,setDati]=useState(()=>normalizza());
  const [salvati,setSalvati]=useState(null);
  const [caricamento,setCaricamento]=useState(true);
  const [errore,setErrore]=useState("");
  const [avviso,setAvviso]=useState("");
  const [occupato,setOccupato]=useState(false);
  const [modifica,setModifica]=useState(true);
  const [ricarica,setRicarica]=useState(0);
  const [pdfDomanda,setPdfDomanda]=useState(null);
  const [pdfIdoneita,setPdfIdoneita]=useState(null);
  const [privacy,setPrivacy]=useState("");
  const [privacySalvata,setPrivacySalvata]=useState("");
  const [versione,setVersione]=useState(null);
  const [privacyAnteprima,setPrivacyAnteprima]=useState(false);
  const [anteprima,setAnteprima]=useState(false);
  const [letturaRiuscita,setLetturaRiuscita]=useState(false);
  useEffect(()=>{
    let vivo=true; setCaricamento(true);setLetturaRiuscita(false);setErrore("");setAvviso("");
    (async()=>{try{
      if(!parrocchiaId) throw new Error("Parrocchia non disponibile.");
      const {data,error}=await supabase.rpc(RPC,{p_parrocchia_id:parrocchiaId,p_operazione:"leggi"});
      if(error)throw error;
      if(!vivo)return;
      const n=normalizza(data||{});setConfigurata(Boolean(data?.parrocchia_id));setDati(n);setSalvati(n);setModifica(!data?.parrocchia_id);setPrivacy(data?.informativa_privacy_testo||"");setPrivacySalvata(data?.informativa_privacy_testo||"");setVersione(data?.informativa_privacy_versione||null);setPdfDomanda(null);setPdfIdoneita(null);setLetturaRiuscita(true);
    }catch(e){if(vivo)setErrore(e.message||"Lettura non riuscita.");}finally{if(vivo)setCaricamento(false);}})();
    if(parrocchiaId) supabase.from("parrocchie").select("nome, indirizzo, telefono, email").eq("id",parrocchiaId).maybeSingle().then(({data,error})=>{if(vivo && !error && data)setAnagrafica(data);}).catch(()=>{});
    return()=>{vivo=false;};
  },[parrocchiaId,ricarica]);
  const cambia=(k,v)=>{setDati(d=>({...d,[k]:v}));setAvviso("");setErrore("");};
  const pdf=(e,set)=>{const f=e.target.files?.[0];e.target.value="";if(!f)return;if(!/\.pdf$/i.test(f.name)||!f.size||f.size>10485760){setErrore("Scegli un PDF valido di massimo 10 MB.");return;}set(f);setErrore("");};
  const annulla=()=>{if(salvati)setDati(normalizza(salvati));setPdfDomanda(null);setPdfIdoneita(null);setModifica(false);setErrore("");setAvviso("");};
  const indietro=()=>{if(occupato)return;if((modifica&&JSON.stringify(dati)!==JSON.stringify(salvati))||pdfDomanda||pdfIdoneita||privacy!==privacySalvata){if(!window.confirm("Ci sono modifiche non salvate. Vuoi uscire senza salvarle?"))return;}onIndietro();};
  async function salva(e){e.preventDefault();if(occupato||!letturaRiuscita||!modifica)return;setOccupato(true);setErrore("");setAvviso("");try{
    const d=payload(dati);
    if(d.modulo_iscrizione_tipo==="personalizzato"){
      if(pdfDomanda){d.modulo_pdf_percorso=await caricaPdf(pdfDomanda,parrocchiaId,"iscrizione");setDati(v=>({...v,modulo_pdf_percorso:d.modulo_pdf_percorso}));setPdfDomanda(null);}
      if(!d.modulo_pdf_percorso)throw new Error("Carica il modulo personalizzato prima di salvare.");
    }else d.modulo_pdf_percorso=null;
    if(pdfIdoneita&&d.modulo_idoneita.modalita==="attestazione"){
      d.modulo_idoneita={...d.modulo_idoneita,pdf_percorso:await caricaPdf(pdfIdoneita,parrocchiaId,"idoneita"),pdf_aggiornato_il:new Date().toISOString(),pubblicato:true};setDati(v=>({...v,modulo_idoneita:d.modulo_idoneita}));setPdfIdoneita(null);
    }
    const {data,error}=await supabase.rpc(RPC,{p_parrocchia_id:parrocchiaId,p_operazione:"salva",p_dati:d});if(error)throw error;if(!data?.parrocchia_id)throw new Error("Salvataggio non confermato dal server.");
    const n=normalizza(data);setConfigurata(true);setDati(n);setSalvati(n);setModifica(false);setAvviso("Impostazioni salvate correttamente.");
  }catch(e){setErrore(e.message||"Salvataggio non riuscito.");}finally{setOccupato(false);}}
  async function pubblicaPrivacy(){if(occupato||!letturaRiuscita)return;const testo=privacy.trim();if(!testo||/\[[^\]\r\n]+\]/.test(testo)){setErrore("Completa il testo e tutti i segnaposto prima di salvare l'informativa.");return;}if(testo===privacySalvata.trim()){setAvviso("Il testo è già salvato.");return;}setOccupato(true);setErrore("");setAvviso("");try{const {data,error}=await supabase.rpc(RPC,{p_parrocchia_id:parrocchiaId,p_operazione:"privacy",p_dati:{informativa_privacy_testo:testo,informativa_privacy_versione:prossimoNumero(versione)},p_versione_precedente:versione});if(error)throw error;if(!data?.informativa_privacy_versione)throw new Error("Salvataggio non confermato dal server.");setPrivacy(data.informativa_privacy_testo);setPrivacySalvata(data.informativa_privacy_testo);setVersione(data.informativa_privacy_versione);setAvviso("Informativa salvata. Versione "+data.informativa_privacy_versione+".");}catch(e){setErrore(e.message||"Salvataggio informativa non riuscito.");}finally{setOccupato(false);}}
  const idon=dati.modulo_idoneita;
  const areaAttiva=AREE_IMPOSTAZIONI.find(x=>x.id===area);
  const cambiaDocumenti=(ambito,lista)=>cambia("documenti_richiesti",[...dati.documenti_richiesti.filter(x=>ambitoDocumento(x)!==ambito),...lista.map(x=>({...x,percorso:ambito}))]);
  const apriArea=(a)=>{setArea(a);setAnteprima(false);setPrivacyAnteprima(false);window.scrollTo({top:0,behavior:"auto"});};
  function stampaPercorso(){ try { if(!salvati||!configurata)throw new Error("Salva prima le impostazioni da consegnare.");stampaA4(nomeParrocchia||anagrafica?.nome,`Informazioni — ${areaAttiva?.titolo.replace(/^01\.\d — /,"")||"Battesimo"}`,righeStampa(salvati,area||"generali")); }catch(e){setErrore(e.message);} }
  function stampaGuida(){try{if(areaAttiva)stampaA4(nomeParrocchia||anagrafica?.nome,"Guida operativa — "+areaAttiva.titolo,[["Come utilizzare questa pagina",areaAttiva.guida.map((t,i)=>String(i+1)+". "+t).join("\n\n")]]);}catch(e){setErrore(e.message);}}
  function stampaPrivacy(){try{if(!privacySalvata.trim())throw new Error("Salva prima l'informativa.");stampaA4(nomeParrocchia||anagrafica?.nome,"Informativa sulla privacy",[[`Versione ${versione}`,privacySalvata]]);}catch(e){setErrore(e.message);}}
  return <><button className="ars-sac-indietro" type="button" disabled={occupato} onClick={()=>area?apriArea(null):indietro()}>{area?"← Torna alle Impostazioni":"← Torna al Battesimo"}</button><header className="ars-sac-header"><h2>{areaAttiva?.titolo||"01 — Impostazioni Battesimo"}</h2><p>{nomeParrocchia}</p></header>
    <section className="ars-sac-pannello ars-bat-pannello">
      {!area&&<p>Scegli le impostazioni comuni oppure uno dei tre percorsi. Le modifiche restano nella pagina finché non vengono salvate o annullate.</p>}
      {areaAttiva&&<div className="ars-bat-guida"><h3>Come utilizzare questa pagina</h3><ol>{areaAttiva.guida.map(t=><li key={t}>{t}</li>)}</ol><div className="ars-bat-azioni"><button type="button" className="ars-sac-stampa" onClick={stampaGuida}>Stampa guida operativa</button></div></div>}
      {caricamento&&<p role="status">Caricamento impostazioni…</p>}{errore&&<p className="ars-bat-errore" role="alert">{errore}</p>}{avviso&&<p className="ars-bat-ok" role="status">{avviso}</p>}
      {!caricamento&&!letturaRiuscita&&<button type="button" className="ars-sac-stampa" onClick={()=>setRicarica(x=>x+1)}>Riprova il caricamento</button>}
      {letturaRiuscita&&<>{!area&&<div className="ars-bat-menu">{AREE_IMPOSTAZIONI.map(a=><button type="button" className="ars-sac-card ars-bat-menu-card" key={a.id} onClick={()=>apriArea(a.id)}><strong>{a.titolo}</strong><span className="ars-sac-descrizione">{a.descrizione}</span></button>)}</div>}<form onSubmit={salva}>
        <fieldset className="ars-bat-editor" disabled={occupato||!modifica}>
          {area === "generali" && <>
          <Sezione titolo="Modalità di celebrazione" descrizione="Le date e i posti disponibili si organizzano nella card 05.">
            {[["battesimi_comunitari","Battesimi comunitari"],["battesimi_individuali","Battesimi individuali"],["modalita_da_concordare","Possibilità di concordare la modalità con il parroco"]].map(([k,t])=><Spunta key={k} checked={dati[k]} onChange={v=>cambia(k,v)}>{t}</Spunta>)}
          </Sezione>
          <Sezione titolo="Presentazione delle domande" descrizione="Una domanda è una richiesta da confermare, non una prenotazione definitiva. Si può avviare anche prima della nascita.">
            <Spunta checked={dati.domande_online} onChange={v=>cambia("domande_online",v)}>Ricevi domande online</Spunta><Spunta checked={dati.domande_segreteria} onChange={v=>cambia("domande_segreteria",v)}>Ricevi domande in segreteria</Spunta>
            <Campo titolo="Preavviso consigliato (giorni, facoltativo)"><input type="number" min="0" step="1" value={dati.preavviso_consigliato_giorni??""} onChange={e=>cambia("preavviso_consigliato_giorni",e.target.value)}/></Campo><p className="ars-bat-nota">È un suggerimento alle famiglie, non un blocco alla presentazione.</p>
          </Sezione>
          <Sezione titolo="Modulistica e documentazione" descrizione="Carica esclusivamente moduli in bianco, senza dati personali o firme.">
            <Campo titolo="Modulo di domanda"><select value={dati.modulo_iscrizione_tipo} onChange={e=>{cambia("modulo_iscrizione_tipo",e.target.value);if(e.target.value==="standard")setPdfDomanda(null);}}><option value="standard">Modulo standard Ars Liturgica</option><option value="personalizzato">Modulo PDF della parrocchia</option></select></Campo>
            {dati.modulo_iscrizione_tipo==="personalizzato"&&<><Campo titolo="Carica modulo PDF (max 10 MB)"><input type="file" accept="application/pdf,.pdf" onChange={e=>pdf(e,setPdfDomanda)}/></Campo>{pdfDomanda&&<p>File selezionato: {pdfDomanda.name}</p>}</>}
            {dati.modulo_iscrizione_tipo==="personalizzato"&&urlPdf(dati.modulo_pdf_percorso,parrocchiaId)&&<a href={urlPdf(dati.modulo_pdf_percorso,parrocchiaId)} target="_blank" rel="noopener noreferrer">Apri il modulo salvato</a>}
            {dati.modulo_iscrizione_tipo==="standard"&&<p className="ars-bat-nota">Il modulo online standard sarà completato nella card 02.</p>}
            <Documenti titolo="Documenti comuni ai tre percorsi" lista={dati.documenti_richiesti.filter(x=>ambitoDocumento(x)==="generali")} cambia={v=>cambiaDocumenti("generali",v)} suggerimenti={["Documento o certificato di nascita","Documento di identità","Nulla osta per Battesimo fuori parrocchia","Attestazione di preparazione svolta altrove"]}/><p className="ars-bat-nota">Per celebrazioni fuori della parrocchia di appartenenza o della diocesi, concordare con le parrocchie interessate gli eventuali nulla osta e gli adempimenti locali. Richiedere i relativi documenti soltanto nei casi pertinenti.</p>
            <Documenti titolo="Documenti aggiuntivi dei padrini e delle madrine" lista={dati.documenti_padrini} cambia={v=>cambia("documenti_padrini",v)} suggerimenti={["Certificato di Battesimo","Certificato di Cresima","Documento di identità"]}/>
            <p className="ars-bat-nota">Configura l’attestazione di idoneità nella sezione seguente, senza aggiungerla nuovamente ai documenti.</p>
          </Sezione>
          <Sezione titolo="Modulo di idoneità di padrini e madrine" descrizione="I requisiti sono valutati dalla parrocchia, senza esclusioni automatiche.">
            <Campo titolo="Modalità del documento"><select value={idon.modalita} onChange={e=>{const m=e.target.value;setPdfIdoneita(null);cambia("modulo_idoneita",{...idon,modalita:m,pubblicato:m!=="da_configurare",pdf_percorso:m==="attestazione"?idon.pdf_percorso:null});}}><option value="da_configurare">Da configurare</option><option value="attestazione">Attestazione di idoneità</option><option value="nessuno">Modulo non richiesto</option></select></Campo>
            {idon.modalita==="attestazione"&&<><p><a href={urlPdf(idon.pdf_percorso,parrocchiaId)||moduloIdoneitaStandard} target="_blank" rel="noopener noreferrer">Scarica e stampa il modulo {idon.pdf_percorso?"della parrocchia":"standard"}</a></p><Campo titolo="Sostituisci con un PDF della parrocchia"><input type="file" accept="application/pdf,.pdf" onChange={e=>pdf(e,setPdfIdoneita)}/></Campo>{pdfIdoneita&&<p>File selezionato: {pdfIdoneita.name}</p>}{(idon.pdf_percorso||pdfIdoneita)&&<button type="button" className="ars-sac-stampa" onClick={()=>{setPdfIdoneita(null);cambia("modulo_idoneita",{...idon,pdf_percorso:null,pdf_aggiornato_il:null});}}>Ripristina modulo standard</button>}<Spunta checked={idon.firma_interessato} onChange={v=>cambia("modulo_idoneita",{...idon,firma_interessato:v})}>Firma dell'interessato</Spunta><Spunta checked={idon.firma_parroco} onChange={v=>cambia("modulo_idoneita",{...idon,firma_parroco:v})}>Firma del parroco</Spunta></>}
          </Sezione>
          <Sezione titolo="Informazioni per famiglie e adulti"><Campo titolo="Indicazioni generali"><textarea rows={5} value={dati.informazioni} onChange={e=>cambia("informazioni",e.target.value)} placeholder="Orari della segreteria, modalità di contatto, informazioni utili…"/></Campo></Sezione>
          <Sezione titolo="Offerta alla parrocchia" descrizione="L'offerta è sempre facoltativa e non condiziona la celebrazione del Sacramento."><Campo titolo="Modalità di contribuzione"><select value={dati.modalita_contribuzione} onChange={e=>cambia("modalita_contribuzione",e.target.value)}><option value="nessuna">Nessuna richiesta di offerta</option><option value="offerta_libera">Offerta libera</option><option value="offerta_suggerita">Offerta facoltativa con importo suggerito</option></select></Campo>{dati.modalita_contribuzione==="offerta_suggerita"&&<Campo titolo="Importo suggerito (€)"><input type="number" min="0.01" step="0.01" value={dati.offerta_suggerita??""} onChange={e=>cambia("offerta_suggerita",e.target.value)}/></Campo>}</Sezione>
          </>}
          {area && area!=="generali" && <>
            <Sezione titolo="Documenti specifici del percorso" descrizione="I documenti comuni si aggiungono automaticamente; non occorre ripeterli. Per nulla osta e attestazioni di preparazione svolta altrove, mantieni la voce 'Solo se pertinente'.">
              <Documenti titolo="Documenti da richiedere" lista={dati.documenti_richiesti.filter(x=>ambitoDocumento(x)===area)} cambia={v=>cambiaDocumenti(area,v)} suggerimenti={["Documento o certificato di nascita","Documento di identità","Nulla osta per Battesimo fuori parrocchia","Attestazione di preparazione svolta altrove"]}/>
              {dati.documenti_richiesti.some(x=>ambitoDocumento(x)==="generali")&&<div className="ars-bat-nota"><strong>Documenti comuni già impostati</strong><ul>{dati.documenti_richiesti.filter(x=>ambitoDocumento(x)==="generali").map((x,i)=><li key={i}>{descriviDocumento(x)}</li>)}</ul></div>}
            </Sezione>
            <Sezione titolo="Preparazione e informazioni per il percorso" descrizione="Le indicazioni vengono incluse nel foglio informativo destinato alle famiglie o all'interessato.">
              {area==="bambini"&&<>
            <div className="ars-bat-preparazione"><Spunta checked={dati.preparazione_bambini.coinvolgimento_genitori} onChange={v=>cambia("preparazione_bambini",{...dati.preparazione_bambini,coinvolgimento_genitori:v})}>Coinvolgimento dei genitori</Spunta><Spunta checked={dati.preparazione_bambini.coinvolgimento_padrini} onChange={v=>cambia("preparazione_bambini",{...dati.preparazione_bambini,coinvolgimento_padrini:v})}>Coinvolgimento dei padrini e delle madrine</Spunta><Campo titolo="Numero indicativo di incontri (facoltativo)"><input type="number" min="0" step="1" value={dati.preparazione_bambini.numero_incontri??""} onChange={e=>cambia("preparazione_bambini",{...dati.preparazione_bambini,numero_incontri:e.target.value})}/></Campo><Campo titolo="Indicazioni per le famiglie"><textarea rows={3} value={dati.preparazione_bambini.indicazioni||""} onChange={e=>cambia("preparazione_bambini",{...dati.preparazione_bambini,indicazioni:e.target.value})}/></Campo></div>
              </>}
              {area==="ragazzi"&&<Durata titolo="Iniziazione cristiana" valore={dati.preparazione_ragazzi} cambia={v=>cambia("preparazione_ragazzi",v)}/>}
              {area==="adulti"&&<Durata titolo="Catecumenato" valore={dati.preparazione_adulti} cambia={v=>cambia("preparazione_adulti",v)}/>}
            </Sezione>
          </>}
        </fieldset>
        <div className="ars-bat-azioni ars-bat-salva">{modifica?<><button disabled={occupato} type="submit" className="ars-bat-primario">{occupato?"Salvataggio…":"Salva impostazioni"}</button><button type="button" className="ars-sac-stampa" disabled={occupato} onClick={annulla}>Annulla modifiche</button></>:<button type="button" className="ars-bat-primario" onClick={()=>{setModifica(true);setAvviso("");}}>Modifica impostazioni</button>}{area&&<><button type="button" className="ars-sac-stampa" disabled={occupato} onClick={()=>setAnteprima(x=>!x)}>{anteprima?"Chiudi anteprima":"Anteprima informazioni"}</button><button type="button" className="ars-sac-stampa" disabled={occupato||!configurata} onClick={stampaPercorso}>Stampa informazioni salvate</button></>}</div>
      </form>
      {area&&anteprima&&<section className="ars-bat-sezione ars-bat-anteprima"><h3>Anteprima per il fedele</h3><p className="ars-bat-nota">Anteprima delle impostazioni correnti, anche non salvate. Non è il modulo di domanda.</p>{righeStampa(dati,area).map(([h,t])=><div key={h}><h4>{h}</h4><p style={{whiteSpace:"pre-wrap"}}>{t}</p></div>)}</section>}
      {area==="generali"&&<section className="ars-bat-sezione ars-bat-privacy"><h3>Informativa sulla privacy</h3><p className="ars-bat-nota">Incolla il testo approvato dalla parrocchia o dalla diocesi. Il modello è una bozza da completare e verificare prima del salvataggio.</p><p>{versione?`Versione salvata: ${versione}`:"Nessuna informativa salvata"}</p><div className="ars-bat-azioni"><button type="button" className="ars-sac-stampa" disabled={occupato} onClick={()=>{if(!privacy.trim()||window.confirm("Sostituire il testo nell'editor con la bozza? L'informativa salvata non cambia fino al nuovo salvataggio."))setPrivacy(modelloPrivacy(nomeParrocchia,anagrafica));}}>Usa bozza Ars Liturgica</button><button type="button" className="ars-sac-stampa" disabled={occupato} onClick={()=>setPrivacy(privacySalvata)}>Ripristina testo salvato</button></div><Campo titolo="Testo dell'informativa"><textarea rows={12} value={privacy} disabled={occupato} onChange={e=>setPrivacy(e.target.value)}/></Campo><div className="ars-bat-azioni"><button type="button" className="ars-bat-primario" disabled={occupato||privacy.trim()===privacySalvata.trim()} onClick={pubblicaPrivacy}>Salva nuova versione</button><button type="button" className="ars-sac-stampa" onClick={()=>setPrivacyAnteprima(x=>!x)}>{privacyAnteprima?"Chiudi anteprima":"Anteprima informativa"}</button><button type="button" className="ars-sac-stampa" disabled={!privacySalvata.trim()||occupato} onClick={stampaPrivacy}>Stampa informativa salvata</button></div>{privacyAnteprima&&<div className="ars-bat-anteprima"><strong>{privacy.trim()===privacySalvata.trim()&&versione?`Versione ${versione}`:"BOZZA NON SALVATA"}</strong><p style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{privacy}</p></div>}</section>}
      {(avviso||errore)&&<p className={errore?"ars-bat-errore":"ars-bat-ok"} role={errore?"alert":"status"}>{errore||avviso}</p>}
      </>}
    </section></>;
}

export default function BattesimoParroco({ parrocchiaId, nomeParrocchia="", tornaDashboard, stile="" }) {
  const [sezione,setSezione]=useState(null);
  return <main className="ars-sacramenti-parroco ars-battesimo"><style>{stile}</style><style>{STILE_BATTESIMO}</style>
    {sezione === "impostazioni" ? <ImpostazioniBattesimo key={parrocchiaId} parrocchiaId={parrocchiaId} nomeParrocchia={nomeParrocchia} onIndietro={()=>setSezione(null)}/> : <><button type="button" className="ars-sac-indietro" onClick={tornaDashboard}>← Tutti i Sacramenti</button><header className="ars-sac-header"><h2>Il Sacramento del Battesimo</h2><p>{nomeParrocchia||"Gestione parrocchiale del Battesimo"}</p></header><div className="ars-sac-griglia ars-sac-griglia-sezioni">{CARDS.map(([id,nome,descrizione],i)=><button type="button" className="ars-sac-card ars-sac-card-sezione" key={id} disabled={id!=="impostazioni"} onClick={()=>setSezione(id)}><span className="ars-sac-numero">{String(i+1).padStart(2,"0")}</span><strong>{nome}</strong><span className="ars-sac-descrizione">{descrizione}</span>{id!=="impostazioni"&&<span className="ars-sac-etichetta">In preparazione</span>}</button>)}</div></>}
  </main>;
}
const STILE_BATTESIMO=`
.ars-battesimo .ars-sac-card:disabled{cursor:default;opacity:.72;transform:none;box-shadow:none}
.ars-battesimo .ars-bat-pannello{max-width:850px;padding:24px;text-align:left;min-width:0}
.ars-bat-editor{min-width:0;padding:0;margin:0;border:0}
.ars-bat-sezione{min-width:0;margin:0 0 18px;padding:17px;border:1px solid #e2d2b3;border-radius:12px;background:#fffefa}
.ars-bat-sezione legend{font:700 1.15rem Georgia,serif;color:#795a24;padding:0 8px}
.ars-bat-sezione h4{font:700 1.05rem Georgia,serif;color:#243c40;margin:12px 0}
.ars-bat-sezione p,.ars-bat-nota{color:#5f6d70;line-height:1.55;margin:5px 0 13px}
.ars-bat-campo{display:flex;flex-direction:column;gap:7px;margin:12px 0;font-weight:600;min-width:0}
.ars-bat-campo input,.ars-bat-campo select,.ars-bat-campo textarea{box-sizing:border-box;width:100%;padding:10px;border:1px solid #d8c9a8;border-radius:9px;font:inherit;color:#243c40;background:#fff;min-height:44px}
.ars-bat-campo textarea{resize:vertical;line-height:1.5}
.ars-bat-spunta{display:flex;align-items:flex-start;gap:9px;min-height:36px;padding:5px 0;font-size:.95rem;line-height:1.5}
.ars-bat-spunta input{width:18px;height:18px;flex:none;accent-color:#926b27;margin:3px 0 0}
.ars-bat-due{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:15px}
.ars-bat-preparazione,.ars-bat-documenti{border-top:1px solid #e5d4b2;padding-top:12px;margin-top:12px}
.ars-bat-doc{display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:10px;align-items:end;border-bottom:1px solid #eee4d2;padding:8px 0}
.ars-bat-doc .ars-bat-campo{margin:0}.ars-bat-doc button{min-height:44px}
.ars-bat-azioni{display:flex;flex-wrap:wrap;gap:10px;margin:12px 0;align-items:center}
.ars-bat-primario{background:#926b27;color:white;border:1px solid #926b27;border-radius:9px;min-height:44px;padding:12px 18px;cursor:pointer;font:inherit;font-weight:700}
.ars-bat-primario:disabled,.ars-battesimo button:disabled{opacity:.55;cursor:not-allowed}
.ars-bat-salva{position:sticky;bottom:0;z-index:3;background:#fffdf8;border:1px solid #e2d2b3;padding:10px;border-radius:10px;box-shadow:0 -3px 12px #243c4014}
.ars-bat-menu{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;margin:18px 0}
.ars-bat-menu .ars-bat-menu-card{min-height:135px;text-align:center;padding:12px}
.ars-bat-menu .ars-bat-menu-card strong{font-size:1.04rem}
.ars-bat-guida{background:#f6f0e2;border:1px solid #e2d2b3;border-radius:12px;padding:15px;margin-bottom:18px;font-size:.95rem;line-height:1.5}
.ars-bat-doc .ars-bat-campo{grid-column:1/-1}.ars-bat-guida h3{font-size:1.14rem;margin:0 0 8px;color:#795a24}.ars-bat-guida ol{margin:0;padding-left:22px}.ars-bat-guida li{margin:5px 0}
@media(max-width:650px){.ars-bat-menu{grid-template-columns:1fr}.ars-bat-salva{position:static}.ars-bat-menu .ars-bat-menu-card{min-height:100px}}
.ars-bat-errore,.ars-bat-ok{padding:12px;border-radius:8px;line-height:1.45;overflow-wrap:anywhere}
.ars-bat-errore{background:#fff0ee;color:#8f2424;border:1px solid #e5bcb4}.ars-bat-ok{background:#edf5ee;color:#285d39;border:1px solid #bfd7c2}
.ars-bat-anteprima{background:#fff8eb;padding:15px;border-radius:10px;overflow-wrap:anywhere}
.ars-bat-privacy{margin-top:24px}.ars-battesimo button:focus-visible,.ars-battesimo a:focus-visible,.ars-battesimo input:focus-visible,.ars-battesimo select:focus-visible,.ars-battesimo textarea:focus-visible{outline:2px solid #926b27;outline-offset:3px}
@media(max-width:650px){.ars-battesimo .ars-bat-pannello{padding:12px}.ars-bat-due,.ars-bat-doc{grid-template-columns:1fr}.ars-bat-sezione{padding:12px}.ars-battesimo .ars-sac-griglia-sezioni{grid-template-columns:repeat(2,minmax(0,1fr))}.ars-bat-azioni button{max-width:100%}}
@media(max-width:350px){.ars-battesimo .ars-sac-griglia-sezioni{grid-template-columns:1fr}}
`;
