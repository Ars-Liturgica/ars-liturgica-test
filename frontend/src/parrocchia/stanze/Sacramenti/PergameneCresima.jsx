import React, { useEffect, useRef, useState } from 'react';
import { supabase } from '../../../supabaseClient';
import CatalogoGenesi, { immagineNeutra, testoCatalogo } from './CatalogoGenesi';

const CATEGORIA = 'pergamene-per-la-cresima';
const CATALOGO = 'https://www.genesiartesacra.it/product-category/articoli-per-sacramenti/pergamene-per-la-cresima/';
const lista = v => Array.isArray(v) ? v : [];
const fotoNeutra = v => typeof v === 'string' && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(v);
const euro = n => new Intl.NumberFormat('it-IT',{style:'currency',currency:'EUR'}).format(Number(n));
const dataIt = v => v ? String(v).slice(0,10).split('-').reverse().join('/') : '';
const stati = {bozza:'Bozza',pubblicata:'Pubblicata',archiviata:'Archiviata',ordinato:'Ordinato',trasmesso:'Trasmesso',consegnato:'Consegnato',annullato:'Annullato'};
const linkProdotto = v => {try{const u=new URL(v);return u.protocol==='https:'&&u.hostname==='www.genesiartesacra.it'&&/^\/product\/[^/]+\/?$/.test(u.pathname)&&!u.search&&!u.hash?u.href:null;}catch{return null;}};
const testoPulito = (v, codice) => {
  let s=testoCatalogo(v);
  if(codice?.trim().length>=2)s=s.split(codice.trim()).join('');
  return s.replace(/\bart\.?\s*(?=$|[.,;])/gi,'').trim();
};
function prezzo(v){
  const s=String(v??'').trim().replace(',','.');
  if(!s)return null;
  if(!/^\d+(?:\.\d{1,2})?$/.test(s)||Number(s)>9999999999.99)throw new Error('Prezzo non valido.');
  return Number(s);
}
async function rpc(nome,parametri,esito=false){
  const {data,error}=await supabase.rpc(nome,parametri);
  if(error)throw error;
  if(esito && !data?.ok)throw new Error(data?.messaggio||'Operazione non confermata.');
  return data;
}
const vuoto=()=>({id:null,nome:'',descrizione:'',codice_articolo:'',immagine_url:'',fotoCatalogo:'',prodotto_url:null,prezzo_fornitore:'',prezzo_vendita:'',ordinabile:false,scadenza_ordini:'',stato:'bozza'});

export default function PergameneCresima({parrocchiaId,annoPastorale,utenteId=null,sessione=null,solaLettura=false,parroco=false}){
  return <section className="ars-pgc"><style>{CSS}</style><h3>Pergamene della Cresima</h3>
    {solaLettura?<Fedele key={parrocchiaId+':'+utenteId} {...{parrocchiaId,utenteId,sessione}}/>:
      parroco?<Parroco key={parrocchiaId+':'+annoPastorale} {...{parrocchiaId,annoPastorale}}/>:
      <p>La scelta delle pergamene e la gestione commerciale sono riservate alla gestione parrocchiale.</p>}
  </section>;
}
function Parroco({parrocchiaId,annoPastorale}){
  const [modelli,setModelli]=useState([]),[ordini,setOrdini]=useState([]),[form,setForm]=useState(null),[vendita,setVendita]=useState(null);
  const [catalogo,setCatalogo]=useState(false),[pagina,setPagina]=useState('modelli'),[busy,setBusy]=useState(false),[fotoBusy,setFotoBusy]=useState(false),[loading,setLoading]=useState(true),[errore,setErrore]=useState(''),[messaggio,setMessaggio]=useState(''),[rev,setRev]=useState(0);
  const lock=useRef(false), fotoSeq=useRef(0);
  const base={p_parrocchia_id:parrocchiaId,p_anno_pastorale:annoPastorale};
  useEffect(()=>{
    let vivo=true;setLoading(true);setErrore('');
    if(!parrocchiaId||!annoPastorale){setLoading(false);setErrore('Anno pastorale non disponibile.');return;}
    (async()=>{try{
      const [m,o]=await Promise.all([rpc('ars_cresima_pergamene_elenco',base),rpc('ars_cresima_pergamene_ordini_elenco',base)]);
      if(!Array.isArray(m)||!Array.isArray(o))throw new Error('Risposta non disponibile.');
      if(vivo){setModelli(m);setOrdini(o);}
    }catch(e){if(vivo)setErrore(e.message||'Caricamento non riuscito.');}
    finally{if(vivo)setLoading(false);}})();
    return()=>{vivo=false;};
  },[parrocchiaId,annoPastorale,rev]);
  useEffect(()=>()=>{fotoSeq.current++;},[]);
  const cambia=(k,v)=>setForm(f=>f?{...f,[k]:v}:f);
  async function acquisisci(source){
    const seq=++fotoSeq.current;setFotoBusy(true);setErrore('');
    try{const img=await immagineNeutra(source);if(seq===fotoSeq.current)cambia('immagine_url',img);}
    catch(e){if(seq===fotoSeq.current)setErrore(e.message||'Foto non disponibile.');}
    finally{if(seq===fotoSeq.current)setFotoBusy(false);}
  }
  function seleziona(p){
    fotoSeq.current++;setCatalogo(false);setErrore('');setMessaggio('');
    setForm({...vuoto(),nome:testoPulito(p.nome,p.codice_articolo),descrizione:testoPulito(p.descrizione,p.codice_articolo),codice_articolo:p.codice_articolo||'',prodotto_url:p.prodotto_url||null,fotoCatalogo:p.fotoCatalogo||'',prezzo_fornitore:p.prezzo_fornitore??''});
    if(p.fotoCatalogo)acquisisci(p.fotoCatalogo);
  }
  function chiudi(){fotoSeq.current++;setFotoBusy(false);setForm(null);}
  async function azione(fn,msg){
    if(lock.current)return false;lock.current=true;setBusy(true);setErrore('');setMessaggio('');
    try{await fn();setMessaggio(msg);setRev(v=>v+1);return true;}
    catch(e){setErrore(e.message||'Operazione non riuscita.');setRev(v=>v+1);return false;}
    finally{lock.current=false;setBusy(false);}
  }
  async function salva(){
    if(!form||fotoBusy||busy)return;
    const f=form;
    const ok=await azione(async()=>{
      const nome=testoPulito(f.nome,f.codice_articolo);
      if(!nome||!fotoNeutra(f.immagine_url))throw new Error('Inserisci il nome e acquisisci la fotografia.');
      const fornitore=prezzo(f.prezzo_fornitore),vend=prezzo(f.prezzo_vendita);
      if(f.ordinabile&&vend===null)throw new Error('Inserisci il prezzo per le famiglie, anche 0 se gratuito.');
      await rpc('ars_cresima_pergamene_salva',{...base,p_pergamena_id:f.id||null,p_nome:nome,p_codice_articolo:f.codice_articolo?.trim()||null,p_descrizione:testoPulito(f.descrizione,f.codice_articolo),p_immagine_url:f.immagine_url,p_prodotto_url:linkProdotto(f.prodotto_url),p_prezzo_fornitore:fornitore,p_prezzo_vendita:vend,p_ordinabile:!!f.ordinabile,p_scadenza_ordini:f.scadenza_ordini||null},true);
    },'Bozza salvata.');
    if(ok)chiudi();
  }
  function gestisci(a,azioneNome){
    if(azioneNome==='pubblica'&&!window.confirm('Pubblicare la pergamena e avvisare le famiglie?'))return;
    if(azioneNome==='archivia'&&!window.confirm('Archiviare la pergamena? Gli ordini già ricevuti saranno conservati.'))return;
    azione(()=>rpc('ars_cresima_pergamene_gestisci',{p_parrocchia_id:parrocchiaId,p_pergamena_id:a.id,p_azione:azioneNome},true),azioneNome==='pubblica'?'Pergamena pubblicata.':'Pergamena archiviata.');
  }
  async function salvaVendita(){
    const a=vendita;if(!a)return;
    const ok=await azione(async()=>{
      const v=prezzo(a.prezzo_vendita);
      if(a.ordinabile&&v===null)throw new Error('Inserisci il prezzo da proporre alle famiglie.');
      await rpc('ars_cresima_pergamene_gestisci',{p_parrocchia_id:parrocchiaId,p_pergamena_id:a.id,p_azione:'vendita',p_prezzo_vendita:v,p_ordinabile:!!a.ordinabile,p_scadenza_ordini:a.scadenza_ordini||null},true);
    },'Condizioni aggiornate. Gli ordini precedenti restano invariati.');
    if(ok)setVendita(null);
  }
  function ordine(o,a){
    if(!window.confirm((a==='annulla'?'Annullare':a==='trasmetti'?'Segnare come trasmesso':'Segnare come consegnato')+' questo ordine?'))return;
    azione(()=>rpc('ars_cresima_pergamene_ordini_gestisci',{p_parrocchia_id:parrocchiaId,p_ordine_id:o.id,p_azione:a},true),'Ordine aggiornato.');
  }
  const attivi=ordini.filter(o=>o.stato!=='annullato');
  const quantita=attivi.reduce((s,o)=>s+Number(o.quantita||0),0);
  const totale=attivi.reduce((s,o)=>s+Number(o.importo_totale||0),0);
  const tabella=()=>{const w=window.open('','_blank');if(!w){setErrore('Consenti l’apertura della finestra di stampa.');return;}const d=w.document;d.title='Ordini pergamene Cresima';const style=d.createElement('style');style.textContent='@page{size:A4;margin:13mm}body{font:13px Arial;color:#000}table{border-collapse:collapse;width:100%}td,th{padding:7px;border:1px solid #999;text-align:left}';d.head.append(style);const h=d.createElement('h2');h.textContent='Ordini pergamene Cresima · '+annoPastorale;d.body.append(h);const table=d.createElement('table');const row=vals=>{const tr=d.createElement('tr');vals.forEach(v=>{const td=d.createElement('td');td.textContent=v??'';tr.append(td);});table.append(tr);};row(['Cresimando','Articolo','Codice','Quantità','Importo','Stato']);attivi.forEach(o=>row([o.cognome_cresimando+' '+o.nome_cresimando,o.nome_articolo,o.codice_articolo,o.quantita,euro(o.importo_totale),stati[o.stato]||o.stato]));d.body.append(table);const p=d.createElement('p');p.textContent='Totale: '+quantita+' copie · '+euro(totale);d.body.append(p);w.focus();w.print();};
  return <>
    <div className="pg-actions"><button disabled={busy} onClick={()=>setPagina('modelli')}>Scelta pergamena</button><button disabled={busy} onClick={()=>setPagina('ordini')}>Ordini ({attivi.length})</button></div>
    {errore&&<p role="alert" className="pg-error">{errore} <button type="button" disabled={busy} onClick={()=>setRev(v=>v+1)}>Aggiorna</button></p>}
    {messaggio&&<p role="status" className="pg-ok">{messaggio}</p>}
    {loading&&<p role="status">Caricamento…</p>}
    {pagina==='modelli'?<>
      <div className="vpc-panel"><h4>Catalogo pergamene della Cresima</h4><div className="pg-actions"><button type="button" disabled={!!form||busy} onClick={()=>setCatalogo(v=>!v)}>{catalogo?'Chiudi catalogo':'Sfoglia le pergamene Genesi'}</button><a href={CATALOGO} target="_blank" rel="noopener noreferrer">Apri il catalogo commerciale</a></div></div>
      {catalogo&&<CatalogoGenesi categoriaSlug={CATEGORIA} onSelect={seleziona} onClose={()=>setCatalogo(false)}/>}
      {form&&<div className="vpc-panel"><h4>Personalizza la pergamena</h4>
        {(form.immagine_url||form.fotoCatalogo)&&<img className="pg-preview" src={form.immagine_url||form.fotoCatalogo} alt="Pergamena selezionata" referrerPolicy="no-referrer"/>}
        {fotoBusy&&<p role="status">Acquisizione foto…</p>}
        {!fotoBusy&&!fotoNeutra(form.immagine_url)&&form.fotoCatalogo&&<button type="button" onClick={()=>acquisisci(form.fotoCatalogo)}>Riprova acquisizione</button>}
        <fieldset disabled={busy||fotoBusy}>
          <label>Nome da mostrare alle famiglie<input value={form.nome} onChange={e=>cambia('nome',e.target.value)}/></label>
          <label>Descrizione<textarea rows={3} value={form.descrizione} onChange={e=>cambia('descrizione',e.target.value)}/></label>
          <label>Fotografia alternativa<input type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>{if(e.target.files?.[0])acquisisci(e.target.files[0]);}}/></label>
          {form.codice_articolo&&<p>Codice articolo (riservato): {form.codice_articolo}</p>}
          {linkProdotto(form.prodotto_url)&&<p><a href={linkProdotto(form.prodotto_url)} target="_blank" rel="noopener noreferrer">Scheda prodotto e prezzo del fornitore</a></p>}
          <label>Prezzo fornitore (€) · riservato<input inputMode="decimal" value={form.prezzo_fornitore??''} onChange={e=>cambia('prezzo_fornitore',e.target.value)}/></label>
          <label className="pg-check"><input type="checkbox" checked={!!form.ordinabile} onChange={e=>cambia('ordinabile',e.target.checked)}/> Consenti ordinazioni alle famiglie</label>
          {form.ordinabile&&<><label>Prezzo deciso dalla parrocchia (€)<input inputMode="decimal" value={form.prezzo_vendita??''} onChange={e=>cambia('prezzo_vendita',e.target.value)}/></label><label>Scadenza ordini<input type="date" value={form.scadenza_ordini||''} onChange={e=>cambia('scadenza_ordini',e.target.value)}/></label></>}
        </fieldset>
        <div className="pg-actions"><button disabled={busy} onClick={chiudi}>Chiudi</button><button disabled={busy||fotoBusy||!fotoNeutra(form.immagine_url)} onClick={salva}>Salva bozza</button></div>
      </div>}
      <h4>Modelli della parrocchia</h4>
      {!loading&&!modelli.length&&<p>Nessun modello ancora scelto.</p>}
      <div className="if-articoli">{modelli.map(a=><article key={a.id} className="vpc-panel">
        {fotoNeutra(a.immagine_url)&&<img src={a.immagine_url} alt={a.nome}/>}<h4>{a.nome}</h4><p>{stati[a.stato]||a.stato}</p><p>{a.descrizione}</p>
        {a.codice_articolo&&<p>Codice: {a.codice_articolo}</p>}{a.prezzo_fornitore!=null&&<p>Prezzo fornitore: {euro(a.prezzo_fornitore)}</p>}
        <p>{a.ordinabile&&a.prezzo_vendita!=null?'Vendita: '+euro(a.prezzo_vendita):'Sola consultazione delle famiglie'}</p>
        {linkProdotto(a.prodotto_url)&&<p><a href={linkProdotto(a.prodotto_url)} target="_blank" rel="noopener noreferrer">Acquista / consulta il prodotto</a></p>}
        <div className="pg-actions">
          {a.stato==='bozza'&&<><button disabled={busy||!!form||!!vendita} onClick={()=>{setCatalogo(false);setForm({...vuoto(),...a});}}>Modifica</button><button disabled={busy||!!form||!!vendita} onClick={()=>gestisci(a,'pubblica')}>Pubblica e avvisa</button></>}
          {a.stato==='pubblicata'&&<button disabled={busy||!!form||!!vendita} onClick={()=>setVendita({...a})}>Condizioni di vendita</button>}
          {a.stato!=='archiviata'&&<button disabled={busy||!!form||!!vendita} onClick={()=>gestisci(a,'archivia')}>Archivia</button>}
        </div>
      </article>)}</div>
      {vendita&&<div className="vpc-panel"><h4>Condizioni di vendita: {vendita.nome}</h4><label className="pg-check"><input type="checkbox" checked={!!vendita.ordinabile} onChange={e=>setVendita(v=>({...v,ordinabile:e.target.checked}))}/> Ordinabile</label>{vendita.ordinabile&&<><label>Prezzo (€)<input inputMode="decimal" value={vendita.prezzo_vendita??''} onChange={e=>setVendita(v=>({...v,prezzo_vendita:e.target.value}))}/></label><label>Scadenza<input type="date" value={vendita.scadenza_ordini||''} onChange={e=>setVendita(v=>({...v,scadenza_ordini:e.target.value}))}/></label></>}<div className="pg-actions"><button disabled={busy} onClick={()=>setVendita(null)}>Chiudi</button><button disabled={busy} onClick={salvaVendita}>Salva condizioni</button></div></div>}
    </>:<>
      <div className="vpc-panel"><h4>Riepilogo ordini</h4><p>{attivi.length} ordini · {quantita} copie · Importo ordinato: {euro(totale)}</p><button disabled={!attivi.length} onClick={tabella}>Stampa elenco A4</button></div>
      {!loading&&!ordini.length&&<p>Nessun ordine ricevuto.</p>}
      {ordini.map(o=><div className="vpc-panel" key={o.id}><h4>{o.cognome_cresimando} {o.nome_cresimando}</h4><p>{o.nome_articolo} · {o.quantita} copie · {euro(o.importo_totale)}</p><p>{stati[o.stato]||o.stato} · {dataIt(o.ordinato_il)}</p><p>{o.metodo_pagamento==='online'?'Pagamento online':'Consegna diretta'}</p><div className="pg-actions">{o.stato==='ordinato'&&<button disabled={busy} onClick={()=>ordine(o,'trasmetti')}>Segna trasmesso</button>}{['ordinato','trasmesso'].includes(o.stato)&&<><button disabled={busy} onClick={()=>ordine(o,'consegna')}>Segna consegnato</button><button disabled={busy} onClick={()=>ordine(o,'annulla')}>Annulla</button></>}</div></div>)}
    </>}
  </>;
}

function Fedele({parrocchiaId,utenteId,sessione}){
  const [dati,setDati]=useState(null),[loading,setLoading]=useState(true),[errore,setErrore]=useState(''),[messaggio,setMessaggio]=useState(''),[busy,setBusy]=useState(false),[rev,setRev]=useState(0),[form,setForm]=useState(null);
  const lock=useRef(false), sess=useRef(sessione);
  useEffect(()=>{sess.current=sessione||sessionStorage.getItem('ars_sessione_chat');},[sessione,parrocchiaId,utenteId]);
  async function rinnova(){
    const identificativo=localStorage.getItem('ars_identificativo');
    if(!identificativo)throw new Error('Riapri la tua parrocchia per continuare.');
    const d=await rpc('entra_fedele',{p_identificativo:identificativo});
    if(d?.utente_id!==utenteId||d?.parrocchia_id!==parrocchiaId||!d?.sessione_chat)throw new Error('Riapri la tua parrocchia per continuare.');
    sessionStorage.setItem('ars_sessione_chat',d.sessione_chat);sess.current=d.sessione_chat;
  }
  async function personale(nome,parametri={},esito=true){
    if(!parrocchiaId||!utenteId)throw new Error('Profilo non disponibile.');
    if(!sess.current)await rinnova();
    const chiama=()=>rpc(nome,{p_parrocchia_id:parrocchiaId,p_utente_id:utenteId,p_sessione:sess.current,...parametri},esito);
    try{return await chiama();}catch(e){if(!/sessione non disponibile/i.test(e.message||''))throw e;await rinnova();return chiama();}
  }
  useEffect(()=>{let vivo=true;setLoading(true);setErrore('');(async()=>{try{const d=await personale('ars_cresima_pergamene_fedele');if(vivo)setDati(d);}catch(e){if(vivo)setErrore(e.message||'Caricamento non riuscito.');}finally{if(vivo)setLoading(false);}})();return()=>{vivo=false;};},[parrocchiaId,utenteId,sessione,rev]);
  const modelli=lista(dati?.pergamene), ragazzi=lista(dati?.cresimandi), ordini=lista(dati?.ordini);
  async function azione(fn,msg){if(lock.current)return false;lock.current=true;setBusy(true);setErrore('');setMessaggio('');try{await fn();setMessaggio(msg);setRev(v=>v+1);return true;}catch(e){setErrore(e.message||'Operazione non riuscita.');return false;}finally{lock.current=false;setBusy(false);}}
  async function ordina(){
    const p=form&&modelli.find(x=>x.id===form.pergamena_id);if(!p||!p.ordinabile)return;
    const q=Number(form.quantita);if(!Number.isSafeInteger(q)||q<1){setErrore('Inserisci una quantità valida.');return;}
    if(!window.confirm('Confermi '+q+' copie per '+euro(q*Number(p.prezzo_vendita))+'?'))return;
    if(await azione(()=>personale('ars_cresima_pergamene_ordina',{p_iscrizione_id:form.iscrizione_id,p_pergamena_id:p.id,p_quantita:q,p_prezzo_visualizzato:Number(p.prezzo_vendita),p_metodo_pagamento:form.metodo_pagamento}),'Ordine registrato. Gli importi da pagare sono nella sezione Le mie iscrizioni e pagamenti.'))setForm(null);
  }
  return <>
    {loading&&<p role="status">Caricamento…</p>}{errore&&<p className="pg-error" role="alert">{errore} <button disabled={busy} onClick={()=>{setForm(null);setRev(v=>v+1);}}>Aggiorna</button></p>}{messaggio&&<p className="pg-ok" role="status">{messaggio}</p>}
    {!loading&&!errore&&!modelli.length&&<p>Non ci sono ancora pergamene pubblicate per il tuo percorso.</p>}
    {modelli.map(p=><article key={p.id} className="vpc-panel">
      {fotoNeutra(p.immagine_url)&&<img className="pg-preview" src={p.immagine_url} alt={p.nome}/>}<h4>{p.nome}</h4><p>{p.descrizione}</p>
      {p.prezzo_vendita!=null&&<p><strong>{euro(p.prezzo_vendita)}</strong></p>}
      {p.scadenza_ordini&&p.prezzo_vendita!=null&&<p>Termine per gli ordini: {dataIt(p.scadenza_ordini)}</p>}
      {p.ordinabile&&ragazzi.filter(r=>r.anno_pastorale===p.anno_pastorale).map(r=>{const fatto=ordini.some(o=>o.pergamena_id===p.id&&o.candidato_id===r.candidato_id&&o.stato!=='annullato');return <div className="pg-actions" key={r.iscrizione_id}><span>{r.nome} {r.cognome}</span><button disabled={busy||fatto} onClick={()=>setForm({pergamena_id:p.id,iscrizione_id:r.iscrizione_id,quantita:1,metodo_pagamento:'consegna_diretta'})}>{fatto?'Già ordinata':'Ordina'}</button></div>;})}
      {form?.pergamena_id===p.id&&<div className="vpc-panel"><label>Quantità<input type="number" min="1" step="1" value={form.quantita} onChange={e=>setForm(f=>({...f,quantita:e.target.value}))}/></label><label>Modalità di pagamento<select value={form.metodo_pagamento} onChange={e=>setForm(f=>({...f,metodo_pagamento:e.target.value}))}><option value="consegna_diretta">Consegna diretta alla parrocchia</option><option value="online">Online</option></select></label><p>Totale: {euro((Number(form.quantita)||0)*Number(p.prezzo_vendita))}</p><div className="pg-actions"><button disabled={busy} onClick={()=>setForm(null)}>Chiudi</button><button disabled={busy} onClick={ordina}>Conferma ordine</button></div></div>}
    </article>)}
    {ordini.length>0&&<><h4>I miei ordini</h4>{ordini.map(o=><article className="vpc-panel" key={o.id}><h4>{o.nome_articolo}</h4><p>{o.quantita} copie · {euro(o.importo_totale)} · {stati[o.stato]||o.stato}</p>{o.stato==='ordinato'&&<button disabled={busy} onClick={()=>{if(window.confirm('Annullare l’ordine?'))azione(()=>personale('ars_cresima_pergamene_annulla_fedele',{p_ordine_id:o.id}),'Ordine annullato.');}}>Annulla ordine</button>}</article>)}</>}
  </>;
}
const CSS=`
.ars-pgc{color:#243c40;text-align:left}.ars-pgc .vpc-panel{padding:16px;border:1px solid #d5c6a9;border-radius:12px;background:#fffdf7;margin:12px 0}.ars-pgc .vpc-toolbar,.ars-pgc .vpc-actions,.ars-pgc .pg-actions{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:8px 0}.ars-pgc button{font:inherit;border:1px solid #c7b38d;border-radius:8px;background:#fffdf8;color:#79551f;padding:8px 12px;cursor:pointer}.ars-pgc button:disabled{opacity:.5;cursor:default}.ars-pgc .vpc-primary{background:#a67d2b;color:white}.ars-pgc label{display:block;margin:10px 0;font-weight:600}.ars-pgc input:not([type=checkbox]),.ars-pgc textarea,.ars-pgc select{display:block;width:100%;max-width:100%;box-sizing:border-box;font:inherit;border:1px solid #c7b38d;background:white;border-radius:6px;padding:8px;color:#243c40;margin-top:5px}.ars-pgc fieldset{border:0;padding:0;min-width:0}.ars-pgc .pg-check{display:flex;gap:8px;align-items:center}.ars-pgc .if-articoli{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr));gap:10px}.ars-pgc .if-articoli img{width:100%;max-height:200px;object-fit:contain}.ars-pgc .pg-preview{display:block;width:min(100%,340px);max-height:340px;object-fit:contain;margin:10px auto}.ars-pgc .pg-error,.ars-pgc .vpc-error{color:#a12727}.ars-pgc .pg-ok{color:#2e6a3e}.ars-pgc a{color:#79551f;text-decoration:underline}.ars-pgc p{white-space:pre-wrap;overflow-wrap:anywhere}
`;
