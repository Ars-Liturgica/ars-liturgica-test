import React, { useEffect, useRef, useState } from 'react';
import { supabase } from '../../../supabaseClient';
import CatalogoGenesi, { immagineNeutra, testoCatalogo } from './CatalogoGenesi';
import { recuperaCartaIntestata, inserisciCartaIntestata } from './StampaParrocchiale';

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

function useConfermaCresima(){
  const [richiesta,setRichiesta]=useState(null);
  const risolvi=useRef(null), dialogo=useRef(null);
  const titoloId=React.useId(), testoId=React.useId();
  function chiediConferma(titolo,testo,pulsante='Conferma',pericolosa=false){
    if(risolvi.current)return Promise.resolve(false);
    return new Promise(resolve=>{
      risolvi.current=resolve;
      setRichiesta({titolo,testo,pulsante,pericolosa});
    });
  }
  function chiudi(esito=false){
    const resolve=risolvi.current;
    risolvi.current=null;
    if(dialogo.current?.open)dialogo.current.close();
    setRichiesta(null);
    resolve?.(esito);
  }
  useEffect(()=>{
    if(!richiesta)return;
    const d=dialogo.current;
    if(d&&!d.open)d.showModal();
  },[richiesta]);
  useEffect(()=>()=>{const resolve=risolvi.current;risolvi.current=null;resolve?.(false);},[]);
  const finestra=richiesta&&<dialog ref={dialogo} className={'pg-dialogo'+(richiesta.pericolosa?' pg-dialogo-pericolo':'')} aria-labelledby={titoloId} aria-describedby={testoId} onCancel={e=>{e.preventDefault();chiudi(false);}}>
    <h3 id={titoloId}>{richiesta.titolo}</h3>
    <p id={testoId}>{richiesta.testo}</p>
    <div className="pg-dialogo-azioni">
      <button type="button" autoFocus onClick={()=>chiudi(false)}>Annulla</button>
      <button type="button" className="pg-dialogo-conferma" onClick={()=>chiudi(true)}>{richiesta.pulsante}</button>
    </div>
  </dialog>;
  return [chiediConferma,finestra];
}

async function stampaVolantino(parrocchiaId,nomeParrocchia,a){
  const w=window.open('','_blank');
  if(!w)throw new Error('Consenti l’apertura della finestra di stampa.');
  const d=w.document;d.title='Pergamena ricordo della Cresima';
  const css=d.createElement('style');css.textContent='@page{size:A4 portrait;margin:16mm}body{font:12pt Arial;color:#000;text-align:center}h1{font-size:20pt;margin:12pt 0}h2{font-size:16pt}p{line-height:1.5;white-space:pre-wrap;overflow-wrap:anywhere}img{display:block;max-width:100%;width:auto;max-height:105mm;object-fit:contain;margin:12pt auto}';d.head.append(css);
  inserisciCartaIntestata(d,await recuperaCartaIntestata(parrocchiaId,nomeParrocchia));if(w.closed)return;
  const aggiungi=(tag,testo)=>{const e=d.createElement(tag);e.textContent=testo;d.body.append(e);};
  const pubblico=v=>testoPulito(v,a.codice_articolo).replace(/https?:\/\/[^\s]+/gi,'').trim();
  aggiungi('h1','Pergamena ricordo della Cresima');
  if(fotoNeutra(a.immagine_url)){const im=d.createElement('img');im.alt='Pergamena scelta';im.src=a.immagine_url;d.body.append(im);try{await im.decode();}catch{w.close();throw new Error('Fotografia non disponibile per la stampa.');}}
  aggiungi('h2',pubblico(a.nome));if(a.descrizione)aggiungi('p',pubblico(a.descrizione));
  if(a.ordinabile&&a.prezzo_vendita!=null){aggiungi('p',Number(a.prezzo_vendita)===0?'Pergamena gratuita su ordinazione':'Prezzo per le famiglie: '+euro(a.prezzo_vendita));if(a.scadenza_ordini)aggiungi('p','Termine per gli ordini: '+dataIt(a.scadenza_ordini));aggiungi('p','Per ordinare, rivolgiti alla parrocchia.');}
  if(!w.closed){w.focus();w.print();}
}

export default function PergameneCresima({parrocchiaId,annoPastorale,utenteId=null,sessione=null,solaLettura=false,parroco=false,nomeParrocchia=''}){
  return <section className="ars-pgc"><style>{CSS}</style><h3>Pergamene della Cresima</h3>
    {solaLettura?<Fedele key={parrocchiaId+':'+utenteId} {...{parrocchiaId,utenteId,sessione}}/>:
      parroco?<Parroco key={parrocchiaId+':'+annoPastorale} {...{parrocchiaId,annoPastorale,nomeParrocchia}}/>:
      <p>La scelta delle pergamene e la gestione commerciale sono riservate alla gestione parrocchiale.</p>}
  </section>;
}
function Parroco({parrocchiaId,annoPastorale,nomeParrocchia}){
  const [modelli,setModelli]=useState([]),[ordini,setOrdini]=useState([]),[form,setForm]=useState(null),[vendita,setVendita]=useState(null);
  const [catalogo,setCatalogo]=useState(false),[pagina,setPagina]=useState('modelli'),[busy,setBusy]=useState(false),[fotoBusy,setFotoBusy]=useState(false),[loading,setLoading]=useState(true),[errore,setErrore]=useState(''),[messaggio,setMessaggio]=useState(''),[rev,setRev]=useState(0);
  const lock=useRef(false), fotoSeq=useRef(0);
  const [chiediConferma,finestraConferma]=useConfermaCresima();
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
  async function gestisci(a,azioneNome){
    if(lock.current)return;
    const pub=azioneNome==='pubblica';
    if(!(await chiediConferma(pub?'Pubblica pergamena':'Archivia pergamena',pub?'Vuoi rendere visibile la pergamena e avvisare le famiglie interessate?':'Vuoi archiviare la pergamena? Gli ordini già ricevuti saranno conservati.',pub?'Conferma pubblicazione':'Conferma archiviazione',!pub)))return;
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
  async function ordine(o,a){
    if(lock.current)return;
    const titolo=a==='annulla'?'Annulla ordine':a==='trasmetti'?'Registra ordine trasmesso':'Registra consegna';
    const testo=a==='annulla'?'Vuoi annullare questo ordine?':a==='trasmetti'?'Vuoi registrare che questo ordine è stato trasmesso al fornitore? Non verrà inviato automaticamente.':'Confermi che la pergamena è stata consegnata?';
    if(!(await chiediConferma(titolo,testo,'Conferma',a==='annulla')))return;
    azione(()=>rpc('ars_cresima_pergamene_ordini_gestisci',{p_parrocchia_id:parrocchiaId,p_ordine_id:o.id,p_azione:a},true),'Ordine aggiornato.');
  }
  const attivi=ordini.filter(o=>o.stato!=='annullato');
  const quantita=attivi.reduce((s,o)=>s+Number(o.quantita||0),0);
  const totale=attivi.reduce((s,o)=>s+Number(o.importo_totale||0),0);
  const tabella=async()=>{const w=window.open('','_blank');if(!w){setErrore('Consenti l’apertura della finestra di stampa.');return;}const d=w.document;d.title='Ordini pergamene Cresima';const style=d.createElement('style');style.textContent='@page{size:A4;margin:13mm}body{font:13px Arial;color:#000}table{border-collapse:collapse;width:100%}td,th{padding:7px;border:1px solid #999;text-align:left}';d.head.append(style);inserisciCartaIntestata(d,await recuperaCartaIntestata(parrocchiaId,nomeParrocchia));if(w.closed)return;const h=d.createElement('h2');h.textContent='Ordini pergamene Cresima · '+annoPastorale;d.body.append(h);const table=d.createElement('table');const row=vals=>{const tr=d.createElement('tr');vals.forEach(v=>{const td=d.createElement('td');td.textContent=v??'';tr.append(td);});table.append(tr);};row(['Cresimando','Articolo','Codice','Quantità','Importo','Stato']);attivi.forEach(o=>row([o.cognome_cresimando+' '+o.nome_cresimando,o.nome_articolo,o.codice_articolo,o.quantita,euro(o.importo_totale),stati[o.stato]||o.stato]));d.body.append(table);const p=d.createElement('p');p.textContent='Totale: '+quantita+' copie · '+euro(totale);d.body.append(p);w.focus();w.print();};
  return <>
    {finestraConferma}
    <div className="pg-actions"><button disabled={busy} className={pagina==='modelli'?'pg-attivo':''} aria-pressed={pagina==='modelli'} onClick={()=>setPagina('modelli')}>Catalogo e modelli scelti</button><button disabled={busy} className={pagina==='ordini'?'pg-attivo':''} aria-pressed={pagina==='ordini'} onClick={()=>setPagina('ordini')}>Consulta ordini ricevuti ({attivi.length})</button></div>
    {errore&&<p role="alert" className="pg-error">{errore} <button type="button" disabled={busy} onClick={()=>setRev(v=>v+1)}>Aggiorna</button></p>}
    {messaggio&&<p role="status" className="pg-ok">{messaggio}</p>}
    {loading&&<p role="status">Caricamento…</p>}
    {pagina==='modelli'?<>
      <div className="vpc-panel"><h4>Catalogo pergamene della Cresima</h4><p className="pg-guida">Sfoglia il catalogo nell’app per scegliere un modello da proporre alle famiglie. Apri il sito Genesi se desideri consultare o acquistare gli articoli.</p><div className="pg-actions"><button type="button" disabled={!!form||busy} onClick={()=>setCatalogo(v=>!v)}>{catalogo?'Chiudi catalogo':'Sfoglia le pergamene Genesi'}</button><a className="pg-commerciale" href={CATALOGO} target="_blank" rel="noopener noreferrer">Apri il catalogo Genesi ↗</a></div></div>
      {catalogo&&<CatalogoGenesi categoriaSlug={CATEGORIA} onSelect={seleziona} onClose={()=>setCatalogo(false)}/>}
      {form&&<div className="vpc-panel"><h4>Personalizza la pergamena</h4><p className="pg-guida">Modifica il nome, la descrizione e la fotografia che saranno mostrati alle famiglie.</p>
        {(form.immagine_url||form.fotoCatalogo)&&<img className="pg-preview" src={form.immagine_url||form.fotoCatalogo} alt="Pergamena selezionata" referrerPolicy="no-referrer"/>}
        {fotoBusy&&<p role="status">Acquisizione foto…</p>}
        {!fotoBusy&&!fotoNeutra(form.immagine_url)&&form.fotoCatalogo&&<button type="button" onClick={()=>acquisisci(form.fotoCatalogo)}>Riprova acquisizione</button>}
        <fieldset disabled={busy||fotoBusy}>
          <label>Nome da mostrare alle famiglie<input value={form.nome} onChange={e=>cambia('nome',e.target.value)}/></label>
          <label>Descrizione<textarea rows={3} value={form.descrizione} onChange={e=>cambia('descrizione',e.target.value)}/></label>
          <label>Fotografia alternativa <small className="pg-guida">Facoltativa: carica una foto solo se desideri sostituire quella del catalogo.</small><input type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>{if(e.target.files?.[0])acquisisci(e.target.files[0]);}}/></label>
          {form.codice_articolo&&<p>Codice articolo (riservato): {form.codice_articolo}</p>}
          {linkProdotto(form.prodotto_url)&&<p><a className="pg-commerciale" href={linkProdotto(form.prodotto_url)} target="_blank" rel="noopener noreferrer">Consulta il prezzo del fornitore ↗</a></p>}
          <label>Prezzo fornitore (€) · riservato <small className="pg-guida">Riporta il prezzo di acquisto consultato sul sito Genesi. Le famiglie non vedranno questo importo.</small><input inputMode="decimal" value={form.prezzo_fornitore??''} onChange={e=>cambia('prezzo_fornitore',e.target.value)}/></label>
          <label className="pg-check"><input type="checkbox" checked={!!form.ordinabile} onChange={e=>cambia('ordinabile',e.target.checked)}/> Consenti ordinazioni alle famiglie</label><p className="pg-guida">Attiva questa opzione per raccogliere gli ordini. Se resta disattivata, le famiglie potranno solo vedere la pergamena.</p>
          {form.ordinabile&&<><label>Prezzo per le famiglie (€)<small className="pg-guida">Scegli liberamente il prezzo oppure inserisci 0 per distribuirla gratuitamente.</small><input inputMode="decimal" value={form.prezzo_vendita??''} onChange={e=>cambia('prezzo_vendita',e.target.value)}/></label><label>Scadenza ordini <small className="pg-guida">Facoltativa: indica entro quando le famiglie devono ordinare.</small><input type="date" value={form.scadenza_ordini||''} onChange={e=>cambia('scadenza_ordini',e.target.value)}/></label></>}
        </fieldset>
        <div className="pg-actions"><button disabled={busy} onClick={chiudi}>Chiudi senza salvare</button><button disabled={busy||fotoBusy||!fotoNeutra(form.immagine_url)} onClick={salva}>Salva senza pubblicare</button></div>
      </div>}
      <h4>Modelli della parrocchia</h4><p className="pg-guida">Le bozze sono visibili solo alla gestione. Pubblica il modello per avvisare le famiglie; stampa il volantino per chi non usa l’app.</p>
      {!loading&&!modelli.length&&<p>Nessun modello ancora scelto.</p>}
      <div className="if-articoli">{modelli.map(a=><article key={a.id} className="vpc-panel">
        {fotoNeutra(a.immagine_url)&&<img src={a.immagine_url} alt={a.nome}/>}<h4>{a.nome}</h4><p>{stati[a.stato]||a.stato}</p><p>{a.descrizione}</p>
        {a.codice_articolo&&<p>Codice: {a.codice_articolo}</p>}{a.prezzo_fornitore!=null&&<p>Prezzo fornitore: {euro(a.prezzo_fornitore)}</p>}
        <p>{a.ordinabile&&a.prezzo_vendita!=null?'Vendita: '+euro(a.prezzo_vendita):'Sola consultazione delle famiglie'}</p>
        {linkProdotto(a.prodotto_url)&&<p><a className="pg-commerciale" href={linkProdotto(a.prodotto_url)} target="_blank" rel="noopener noreferrer">Consulta o acquista la pergamena ↗</a></p>}
        <div className="pg-actions">
          {a.stato!=='archiviata'&&fotoNeutra(a.immagine_url)&&<button disabled={busy} onClick={()=>stampaVolantino(parrocchiaId,nomeParrocchia,a).catch(e=>setErrore(e.message))}>Stampa volantino per le famiglie A4</button>}
          {a.stato==='bozza'&&<><button disabled={busy||!!form||!!vendita} onClick={()=>{setCatalogo(false);setForm({...vuoto(),...a});}}>Modifica la proposta</button><button disabled={busy||!!form||!!vendita} onClick={()=>gestisci(a,'pubblica')}>Pubblica e avvisa le famiglie</button></>}
          {a.stato==='pubblicata'&&<button disabled={busy||!!form||!!vendita} onClick={()=>setVendita({...a})}>Modifica prezzo e ordinazioni</button>}
          {a.stato!=='archiviata'&&<button disabled={busy||!!form||!!vendita} onClick={()=>gestisci(a,'archivia')}>Archivia la pergamena</button>}
        </div>
      </article>)}</div>
      {vendita&&<div className="vpc-panel"><h4>Condizioni di vendita: {vendita.nome}</h4><p className="pg-guida">Modifica le condizioni per i prossimi ordini. Gli ordini già ricevuti mantengono le condizioni originarie.</p><label className="pg-check"><input type="checkbox" checked={!!vendita.ordinabile} onChange={e=>setVendita(v=>({...v,ordinabile:e.target.checked}))}/> Consenti ordinazioni alle famiglie</label>{vendita.ordinabile&&<><label>Prezzo per le famiglie (€)<small className="pg-guida">Inserisci 0 per una pergamena gratuita.</small><input inputMode="decimal" value={vendita.prezzo_vendita??''} onChange={e=>setVendita(v=>({...v,prezzo_vendita:e.target.value}))}/></label><label>Scadenza ordini<input type="date" value={vendita.scadenza_ordini||''} onChange={e=>setVendita(v=>({...v,scadenza_ordini:e.target.value}))}/></label></>}<div className="pg-actions"><button disabled={busy} onClick={()=>setVendita(null)}>Chiudi senza salvare</button><button disabled={busy} onClick={salvaVendita}>Salva nuove condizioni</button></div></div>}
    </>:<>
      <div className="vpc-panel"><h4>Riepilogo ordini</h4><p className="pg-guida">Consulta quantità e importi, stampa l’elenco e registra quando hai trasmesso gli ordini al fornitore o consegnato le pergamene. La trasmissione al fornitore non avviene automaticamente.</p><p>{attivi.length} ordini · {quantita} copie · Importo ordinato: {euro(totale)}</p><button disabled={!attivi.length} onClick={()=>tabella().catch(e=>setErrore(e.message))}>Stampa elenco ordini A4</button></div>
      {!loading&&!ordini.length&&<p>Nessun ordine ricevuto.</p>}
      {ordini.map(o=><div className="vpc-panel" key={o.id}><h4>{o.cognome_cresimando} {o.nome_cresimando}</h4><p>{o.nome_articolo} · {o.quantita} copie · {euro(o.importo_totale)}</p><p>{stati[o.stato]||o.stato} · {dataIt(o.ordinato_il)}</p><p>{o.metodo_pagamento==='online'?'Pagamento online':'Consegna diretta'}</p><div className="pg-actions">{o.stato==='ordinato'&&<button disabled={busy} onClick={()=>ordine(o,'trasmetti')}>Registra ordine trasmesso</button>}{['ordinato','trasmesso'].includes(o.stato)&&<><button disabled={busy} onClick={()=>ordine(o,'consegna')}>Registra consegna</button><button disabled={busy} onClick={()=>ordine(o,'annulla')}>Annulla ordine</button></>}</div></div>)}
    </>}
  </>;
}

function Fedele({parrocchiaId,utenteId,sessione}){
  const [dati,setDati]=useState(null),[loading,setLoading]=useState(true),[errore,setErrore]=useState(''),[messaggio,setMessaggio]=useState(''),[busy,setBusy]=useState(false),[rev,setRev]=useState(0),[form,setForm]=useState(null);
  const lock=useRef(false), sess=useRef(sessione);
  const [chiediConferma,finestraConferma]=useConfermaCresima();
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
    if(!(await chiediConferma('Conferma ordine','Vuoi ordinare '+q+' copie per '+euro(q*Number(p.prezzo_vendita))+'?','Conferma ordine')))return;
    if(await azione(()=>personale('ars_cresima_pergamene_ordina',{p_iscrizione_id:form.iscrizione_id,p_pergamena_id:p.id,p_quantita:q,p_prezzo_visualizzato:Number(p.prezzo_vendita),p_metodo_pagamento:form.metodo_pagamento}),'Ordine registrato. Gli importi da pagare sono nella sezione Le mie iscrizioni e pagamenti.'))setForm(null);
  }
  return <>
    {finestraConferma}
    {loading&&<p role="status">Caricamento…</p>}{errore&&<p className="pg-error" role="alert">{errore} <button disabled={busy} onClick={()=>{setForm(null);setRev(v=>v+1);}}>Aggiorna</button></p>}{messaggio&&<p className="pg-ok" role="status">{messaggio}</p>}
    {!loading&&!errore&&!modelli.length&&<p>Non ci sono ancora pergamene pubblicate per il tuo percorso.</p>}
    {modelli.map(p=><article key={p.id} className="vpc-panel">
      {fotoNeutra(p.immagine_url)&&<img className="pg-preview" src={p.immagine_url} alt={p.nome}/>}<h4>{p.nome}</h4><p>{p.descrizione}</p>
      {p.prezzo_vendita!=null&&<p><strong>{euro(p.prezzo_vendita)}</strong></p>}
      {p.scadenza_ordini&&p.prezzo_vendita!=null&&<p>Termine per gli ordini: {dataIt(p.scadenza_ordini)}</p>}
      {p.ordinabile&&ragazzi.filter(r=>r.anno_pastorale===p.anno_pastorale).map(r=>{const fatto=ordini.some(o=>o.pergamena_id===p.id&&o.candidato_id===r.candidato_id&&o.stato!=='annullato');return <div className="pg-actions" key={r.iscrizione_id}><span>{r.nome} {r.cognome}</span><button disabled={busy||fatto} onClick={()=>setForm({pergamena_id:p.id,iscrizione_id:r.iscrizione_id,quantita:1,metodo_pagamento:'consegna_diretta'})}>{fatto?'Già ordinata':'Ordina la pergamena'}</button></div>;})}
      {form?.pergamena_id===p.id&&<div className="vpc-panel"><p className="pg-guida">Indica quante copie desideri e come preferisci pagare, poi conferma l’ordine.</p><label>Quantità<input type="number" min="1" step="1" value={form.quantita} onChange={e=>setForm(f=>({...f,quantita:e.target.value}))}/></label><label>Modalità di pagamento<select value={form.metodo_pagamento} onChange={e=>setForm(f=>({...f,metodo_pagamento:e.target.value}))}><option value="consegna_diretta">Consegna diretta alla parrocchia</option><option value="online">Online</option></select></label><p>Totale: {euro((Number(form.quantita)||0)*Number(p.prezzo_vendita))}</p><div className="pg-actions"><button disabled={busy} onClick={()=>setForm(null)}>Chiudi senza ordinare</button><button disabled={busy} onClick={ordina}>Conferma ordine</button></div></div>}
    </article>)}
    {ordini.length>0&&<><h4>I miei ordini</h4>{ordini.map(o=><article className="vpc-panel" key={o.id}><h4>{o.nome_articolo}</h4><p>{o.quantita} copie · {euro(o.importo_totale)} · {stati[o.stato]||o.stato}</p>{o.stato==='ordinato'&&<button disabled={busy} onClick={async()=>{if(await chiediConferma('Annulla ordine','Vuoi annullare questo ordine?','Conferma annullamento',true))azione(()=>personale('ars_cresima_pergamene_annulla_fedele',{p_ordine_id:o.id}),'Ordine annullato.');}}>Annulla ordine</button>}</article>)}</>}
  </>;
}
const CSS=`
.ars-pgc{color:#243c40;text-align:left}.ars-pgc .vpc-panel{padding:16px;border:1px solid #d5c6a9;border-radius:12px;background:#fffdf7;margin:12px 0}.ars-pgc .vpc-toolbar,.ars-pgc .vpc-actions,.ars-pgc .pg-actions{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:8px 0}.ars-pgc button{font:inherit;border:1px solid #c7b38d;border-radius:8px;background:#fffdf8;color:#79551f;padding:8px 12px;cursor:pointer}.ars-pgc button:disabled{opacity:.5;cursor:default}.ars-pgc .vpc-primary{background:#a67d2b;color:white}.ars-pgc label{display:block;margin:10px 0;font-weight:600}.ars-pgc input:not([type=checkbox]),.ars-pgc textarea,.ars-pgc select{display:block;width:100%;max-width:100%;box-sizing:border-box;font:inherit;border:1px solid #c7b38d;background:white;border-radius:6px;padding:8px;color:#243c40;margin-top:5px}.ars-pgc fieldset{border:0;padding:0;min-width:0}.ars-pgc .pg-check{display:flex;gap:8px;align-items:center}.ars-pgc .if-articoli{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr));gap:10px}.ars-pgc .if-articoli img{width:100%;max-height:200px;object-fit:contain}.ars-pgc .pg-preview{display:block;width:min(100%,340px);max-height:340px;object-fit:contain;margin:10px auto}.ars-pgc .pg-error,.ars-pgc .vpc-error{color:#a12727}.ars-pgc .pg-ok{color:#2e6a3e}.ars-pgc a{color:#79551f;text-decoration:underline}.ars-pgc p{white-space:pre-wrap;overflow-wrap:anywhere}
.ars-pgc .pg-guida{display:block;font-size:.95em;font-weight:400;line-height:1.55;color:#455d65;margin:6px 0 12px}
.ars-pgc a.pg-commerciale{display:inline-flex;align-items:center;justify-content:center;min-height:44px;box-sizing:border-box;padding:10px 16px;border:1px solid #865b22;border-radius:8px;background:#865b22;color:#fff!important;font-weight:700;text-decoration:none}
.ars-pgc a.pg-commerciale:hover{background:#694518;color:#fff}
.ars-pgc a.pg-commerciale:focus-visible,.ars-pgc button:focus-visible{outline:2px solid #94651b;outline-offset:3px}
.ars-pgc button.pg-attivo{background:#865b22;border-color:#865b22;color:#fff;font-weight:700}
.ars-pgc .pg-dialogo{width:min(90vw,470px);max-height:85vh;box-sizing:border-box;border:1px solid #c7b38d;border-top:4px solid #a77b28;border-radius:14px;background:#fffdf8;color:#243c40;padding:24px;overflow:auto;text-align:left;box-shadow:0 12px 40px #243c4033}
.ars-pgc .pg-dialogo::backdrop{background:rgba(25,30,30,.55)}
.ars-pgc .pg-dialogo h3{margin:0 0 12px;color:#79551f;font-family:Georgia,serif}
.ars-pgc .pg-dialogo p{margin:0;line-height:1.5;color:#243c40}
.ars-pgc .pg-dialogo-azioni{display:flex;justify-content:flex-end;gap:10px;flex-wrap:wrap;margin-top:18px}
.ars-pgc .pg-dialogo-azioni button{min-height:42px}
.ars-pgc .pg-dialogo .pg-dialogo-conferma{background:#865b22;border-color:#865b22;color:white;font-weight:600}
.ars-pgc .pg-dialogo-pericolo{border-color:#bd746f;border-top-color:#a13933}
.ars-pgc .pg-dialogo-pericolo h3{color:#942e29}
.ars-pgc .pg-dialogo-pericolo .pg-dialogo-conferma{background:#942e29;border-color:#942e29;color:#fff}
.ars-pgc .pg-dialogo button:focus-visible{outline:2px solid #94651b;outline-offset:2px}

`;
