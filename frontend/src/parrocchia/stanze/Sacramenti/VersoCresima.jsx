import React, { useEffect, useRef, useState } from 'react';
import { supabase } from '../../../supabaseClient';
import PergameneCresima from './PergameneCresima';
import { recuperaCartaIntestata, inserisciCartaIntestata } from './StampaParrocchiale';

const sezioni=[
  ['celebrazioni','Programmazione celebrazioni','Date, orari e cresimandi'],
  ['preparazione','Preparazione e organizzazione liturgica','Letture, preghiere, canti e incarichi'],
  ['indicazioni','Indicazioni alle famiglie','Comunicazioni e disposizioni'],
  ['elenchi','Elenchi e pergamene','Elenco dei cresimandi e ricordi']
];
const stati={bozza:'Bozza',pubblicata:'Pubblicata',annullata:'Annullata',conclusa:'Conclusa'};
const campi=[['preparazione','Preparazione, prove e ritiri'],['letture','Letture'],['preghiere','Preghiere'],['canti','Canti'],['offertorio','Offertorio'],['incarichi','Incarichi'],['annotazioni','Annotazioni riservate']];
const lista=x=>Array.isArray(x)?x:[];
const giorno=x=>x?String(x).slice(0,10).split('-').reverse().join('/'):'';
const ora=x=>String(x||'').slice(0,5);
const nome=x=>[x?.cognome,x?.nome].filter(Boolean).join(' ');
const vuoto=()=>({id:null,titolo:'Cresima',data_celebrazione:'',ora_celebrazione:'10:30',luogo:'',ministro_nome:'',ministro_qualifica:'',annotazioni:'',stato:'bozza'});
async function rpc(n,p){const {data,error}=await supabase.rpc(n,p);if(error)throw error;if(data?.ok===false)throw new Error(data.messaggio||'Operazione non confermata.');return data;}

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
  const finestra=richiesta&&<dialog ref={dialogo} className={'vc-dialogo'+(richiesta.pericolosa?' vc-dialogo-pericolo':'')} aria-labelledby={titoloId} aria-describedby={testoId} onCancel={e=>{e.preventDefault();chiudi(false);}}>
    <h3 id={titoloId}>{richiesta.titolo}</h3>
    <p id={testoId}>{richiesta.testo}</p>
    <div className="vc-dialogo-azioni">
      <button type="button" autoFocus onClick={()=>chiudi(false)}>Annulla</button>
      <button type="button" className="vc-dialogo-conferma" onClick={()=>chiudi(true)}>{richiesta.pulsante}</button>
    </div>
  </dialog>;
  return [chiediConferma,finestra];
}

export default function VersoCresima({parrocchiaId,annoPastorale,utenteId=null,solaLettura=false,nomeParrocchia=''}){
  return <section className="ars-vc"><style>{CSS}</style><h3>Verso la Cresima</h3>
    {solaLettura?<Fedele key={parrocchiaId+':'+utenteId} {...{parrocchiaId,utenteId}}/>:
      <Gestione key={parrocchiaId+':'+annoPastorale} {...{parrocchiaId,annoPastorale,nomeParrocchia}}/>}
  </section>;
}
function Gestione({parrocchiaId,annoPastorale,nomeParrocchia}){
  const [pagina,setPagina]=useState(null),[quadro,setQuadro]=useState(null),[form,setForm]=useState(null),[scelta,setScelta]=useState(''),[selezionati,setSelezionati]=useState([]),[rimozioni,setRimozioni]=useState([]),[loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[errore,setErrore]=useState(''),[messaggio,setMessaggio]=useState(''),[rev,setRev]=useState(0);
  const lock=useRef(false);
  const [chiediConferma,finestraConferma]=useConfermaCresima();
  const base={p_parrocchia_id:parrocchiaId,p_anno_pastorale:annoPastorale};
  useEffect(()=>{
    let vivo=true;setLoading(true);setErrore('');
    if(!parrocchiaId||!annoPastorale){setLoading(false);setErrore('Anno pastorale non disponibile.');return;}
    (async()=>{try{const d=await rpc('ars_cresima_celebrazioni_quadro',base);if(!d||!Array.isArray(d.celebrazioni)||!Array.isArray(d.ragazzi))throw new Error('Quadro celebrazioni non disponibile.');if(vivo){setQuadro(d);setScelta(s=>d.celebrazioni.some(c=>c.id===s&&c.stato!=='annullata')?s:(d.celebrazioni.find(c=>c.stato!=='annullata')?.id||''));}}
    catch(e){if(vivo)setErrore(e.message||'Caricamento non riuscito.');}
    finally{if(vivo)setLoading(false);}})();
    return()=>{vivo=false;};
  },[parrocchiaId,annoPastorale,rev]);
  const celebrazioni=lista(quadro?.celebrazioni),ragazzi=lista(quadro?.ragazzi),parroco=quadro?.parroco===true;
  const c=celebrazioni.find(c=>c.id===scelta);
  const assegnati=ragazzi.filter(r=>r.celebrazione_id===scelta);
  useEffect(()=>{setSelezionati([]);setRimozioni([]);},[scelta]);
  const cambia=(k,v)=>setForm(f=>f?{...f,[k]:v}:f);
  async function operazione(fn,msg){if(lock.current)return false;lock.current=true;setBusy(true);setErrore('');setMessaggio('');try{await fn();setMessaggio(msg);setRev(v=>v+1);return true;}catch(e){setErrore(e.message||'Operazione non riuscita.');return false;}finally{lock.current=false;setBusy(false);}}
  async function salva(){
    if(!form||lock.current)return;const f=form;
    if(f.stato==='pubblicata'&&f.titolo.trim()&&f.data_celebrazione&&f.ora_celebrazione&&
      !(await chiediConferma('Aggiorna celebrazione','Vuoi aggiornare la celebrazione pubblicata? Le famiglie interessate verranno avvisate delle variazioni.','Conferma modifica')))return;
    const ok=await operazione(async()=>{
      if(!f.titolo.trim()||!f.data_celebrazione||!f.ora_celebrazione)throw new Error('Inserisci titolo, data e ora.');
      await rpc(f.stato==='pubblicata'?'ars_cresima_celebrazioni_modifica_pubblicata':'ars_cresima_celebrazioni_salva',{...base,p_celebrazione_id:f.id||null,p_titolo:f.titolo.trim(),p_data:f.data_celebrazione,p_ora:f.ora_celebrazione,p_luogo:f.luogo?.trim()||null,p_ministro_nome:f.ministro_nome?.trim()||null,p_ministro_qualifica:f.ministro_qualifica?.trim()||null,p_annotazioni:f.annotazioni?.trim()||null});
    },'Celebrazione salvata.');
    if(ok)setForm(null);
  }
  async function stato(cx,a){
    if(lock.current)return;
    const pubblica=a==='pubblica';
    if(!(await chiediConferma(pubblica?'Pubblica celebrazione':'Annulla celebrazione',
      pubblica?'Vuoi pubblicare la celebrazione e avvisare le famiglie dei cresimandi assegnati?':'Vuoi annullare la celebrazione e avvisare le famiglie interessate?',
      pubblica?'Conferma pubblicazione':'Conferma annullamento',!pubblica)))return;
    operazione(()=>rpc('ars_cresima_celebrazioni_stato',{p_parrocchia_id:parrocchiaId,p_celebrazione_id:cx.id,p_operazione:a}),a==='pubblica'?'Celebrazione pubblicata.':'Celebrazione annullata.');
  }
  async function assegna(rimuovi){
    const ids=rimuovi?rimozioni:selezionati;if(!c||!ids.length)return;
    const sposta=!rimuovi&&ragazzi.some(r=>ids.includes(r.iscrizione_id)&&r.celebrazione_id&&r.celebrazione_id!==c.id);
    if(lock.current)return;
    if((sposta||c.stato==='pubblicata')&&!(await chiediConferma(
      rimuovi?'Rimuovi cresimandi':'Assegna cresimandi',
      rimuovi?'Vuoi rimuovere i cresimandi selezionati dalla celebrazione?':sposta?'Confermi le nuove assegnazioni? I cresimandi già assegnati verranno spostati dalla precedente celebrazione.':'Confermi le nuove assegnazioni?',
      rimuovi?'Conferma rimozione':'Conferma assegnazioni',rimuovi)))return;
    if(await operazione(()=>rpc('ars_cresima_celebrazioni_assegna',{p_parrocchia_id:parrocchiaId,p_celebrazione_id:c.id,p_iscrizioni:ids,p_rimuovi:rimuovi}),'Assegnazioni aggiornate.')){setSelezionati([]);setRimozioni([]);}
  }
  function toggle(set,id){set(a=>a.includes(id)?a.filter(x=>x!==id):[...a,id]);}
  const selector=<label>Celebrazione<select value={scelta} disabled={busy} onChange={e=>setScelta(e.target.value)}><option value="">Seleziona</option>{celebrazioni.filter(x=>x.stato!=='annullata').map(x=><option key={x.id} value={x.id}>{x.titolo} — {giorno(x.data_celebrazione)} {ora(x.ora_celebrazione)}</option>)}</select></label>;
  return <>
    {finestraConferma}
    {annoPastorale&&<p>Anno catechistico {annoPastorale}</p>}
    {loading&&<p role="status">Caricamento…</p>}{errore&&<p className="vc-error" role="alert">{errore} <button type="button" disabled={busy} onClick={()=>setRev(v=>v+1)}>Riprova</button></p>}{messaggio&&<p className="vc-ok" role="status">{messaggio}</p>}
    {!pagina?<div className="vc-grid">{sezioni.map(([id,t,d])=><button type="button" key={id} className="vc-card" disabled={!quadro||loading} onClick={()=>setPagina(id)}><strong>{t}</strong><span>{d}</span></button>)}</div>:
    <><button type="button" disabled={busy} onClick={()=>{setPagina(null);setForm(null);setMessaggio('');}}>← Verso la Cresima</button><h4>{sezioni.find(s=>s[0]===pagina)?.[1]}</h4>
    {pagina==='celebrazioni'&&<>
      <p className="vc-guida">Crea la celebrazione con data, ora e ministro. Assegna i cresimandi e pubblicala quando è pronta: le famiglie interessate riceveranno un avviso.</p>
      <button type="button" disabled={busy||!!form} onClick={()=>setForm(vuoto())}>Nuova celebrazione</button>
      {form&&<div className="vc-panel"><h4>{form.id?'Modifica celebrazione':'Nuova celebrazione'}</h4>
        <fieldset disabled={busy}>{[['titolo','Titolo'],['data_celebrazione','Data','date'],['ora_celebrazione','Ora','time'],['luogo','Luogo'],['ministro_nome','Nome del ministro'],['ministro_qualifica','Qualifica del ministro']].map(([k,label,t])=><label key={k}>{label}<input type={t||'text'} value={form[k]||''} onChange={e=>cambia(k,e.target.value)}/></label>)}<label>Annotazioni interne<textarea rows={3} value={form.annotazioni||''} onChange={e=>cambia('annotazioni',e.target.value)}/></label></fieldset>
        <div className="vc-actions"><button disabled={busy} onClick={()=>setForm(null)}>Chiudi senza salvare</button><button disabled={busy} onClick={salva}>Salva celebrazione</button></div></div>}
      {!loading&&!celebrazioni.length&&<p>Nessuna celebrazione programmata.</p>}
      <div className="vc-grid">{celebrazioni.map(x=><article className="vc-panel" key={x.id}><h4>{x.titolo}</h4><p>{giorno(x.data_celebrazione)} · {ora(x.ora_celebrazione)} · {stati[x.stato]||x.stato}</p><p>{x.luogo}</p><p>{[x.ministro_qualifica,x.ministro_nome].filter(Boolean).join(' ')}</p><p>{x.numero_cresimandi??ragazzi.filter(r=>r.celebrazione_id===x.id).length} cresimandi</p>
        <div className="vc-actions">{!['conclusa','annullata'].includes(x.stato)&&<><button disabled={busy||!!form} onClick={()=>setForm({...vuoto(),...x,data_celebrazione:String(x.data_celebrazione||'').slice(0,10),ora_celebrazione:ora(x.ora_celebrazione)})}>Modifica celebrazione</button><button disabled={busy} onClick={()=>setScelta(x.id)}>Assegna cresimandi</button></>}{parroco&&x.stato==='bozza'&&<button disabled={busy} onClick={()=>stato(x,'pubblica')}>Pubblica e avvisa le famiglie</button>}{parroco&&['bozza','pubblicata'].includes(x.stato)&&<button disabled={busy} onClick={()=>stato(x,'annulla')}>Annulla celebrazione</button>}</div>
      </article>)}</div>
      <div className="vc-panel"><h4>Assegnazione dei cresimandi</h4><p className="vc-guida">Scegli la celebrazione, seleziona i cresimandi e premi il pulsante di assegnazione. Puoi rimuovere o spostare i nominativi se necessario.</p>{selector}
        {c&&<><h5>Assegnati ({assegnati.length})</h5>{!assegnati.length&&<p>Nessun cresimando assegnato.</p>}{assegnati.map(r=><label className="vc-check" key={r.iscrizione_id}><input type="checkbox" disabled={busy||c.stato==='conclusa'} checked={rimozioni.includes(r.iscrizione_id)} onChange={()=>toggle(setRimozioni,r.iscrizione_id)}/>{nome(r)} {r.gruppo&&' · '+r.gruppo}</label>)}{c.stato!=='conclusa'&&<><button disabled={busy||!rimozioni.length} onClick={()=>assegna(true)}>Rimuovi selezionati</button><h5>Da assegnare</h5>{ragazzi.filter(r=>r.celebrazione_id!==scelta).map(r=><label className="vc-check" key={r.iscrizione_id}><input type="checkbox" disabled={busy} checked={selezionati.includes(r.iscrizione_id)} onChange={()=>toggle(setSelezionati,r.iscrizione_id)}/>{nome(r)} {r.gruppo&&' · '+r.gruppo}{r.celebrazione_id&&' · già assegnato a un’altra celebrazione'}</label>)}<button disabled={busy||!selezionati.length} onClick={()=>assegna(false)}>Assegna selezionati</button></>}</>}
      </div>
    </>}
    {['preparazione','indicazioni'].includes(pagina)&&<>{selector}{c?<Preparazione key={c.id+':'+pagina} parrocchiaId={parrocchiaId} celebrazione={c} pagina={pagina} parroco={parroco}/>:<p>Programma prima una celebrazione.</p>}</>}
    {pagina==='elenchi'&&<><div className="vc-panel"><h4>Elenco dei cresimandi</h4><p className="vc-guida">Scegli la celebrazione per consultare i nominativi assegnati e stampare l’elenco su carta intestata.</p>{selector}{c&&<><p>{assegnati.length} cresimandi assegnati</p>{assegnati.map((r,i)=><div key={r.iscrizione_id}>{i+1}. {nome(r)} {r.gruppo&&' · '+r.gruppo}</div>)}<button disabled={!assegnati.length} onClick={()=>stampaElenco(parrocchiaId,nomeParrocchia,annoPastorale,c,assegnati).catch(e=>setErrore(e.message))}>Stampa elenco cresimandi A4</button></>}</div><PergameneCresima parrocchiaId={parrocchiaId} annoPastorale={annoPastorale} parroco={parroco} nomeParrocchia={nomeParrocchia}/></>}
  </>}
  </>;
}
function Preparazione({parrocchiaId,celebrazione,pagina,parroco}){
  const [prep,setPrep]=useState({}),[testo,setTesto]=useState(''),[pubblicato,setPubblicato]=useState(''),[loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[errore,setErrore]=useState(''),[messaggio,setMessaggio]=useState(''),[rev,setRev]=useState(0);
  const [chiediConferma,finestraConferma]=useConfermaCresima();
  const lock=useRef(false), base={p_parrocchia_id:parrocchiaId,p_celebrazione_id:celebrazione.id};
  useEffect(()=>{let vivo=true;setLoading(true);setErrore('');(async()=>{try{const d=await rpc('ars_cresima_preparazione_quadro',base);if(vivo){setPrep(d?.preparazione||{});setTesto(d?.indicazioni?.testo_bozza||'');setPubblicato(d?.indicazioni?.testo_pubblicato||'');}}catch(e){if(vivo)setErrore(e.message||'Caricamento non riuscito.');}finally{if(vivo)setLoading(false);}})();return()=>{vivo=false;};},[parrocchiaId,celebrazione.id,rev]);
  const chiusa=['annullata','conclusa'].includes(celebrazione.stato);
  async function salva(pubblica=false){
    if(lock.current||chiusa)return;
    if(pubblica&&!(await chiediConferma('Pubblica indicazioni','Vuoi pubblicare queste indicazioni per le famiglie?','Conferma pubblicazione')))return;
    if(lock.current)return;
    lock.current=true;setBusy(true);setErrore('');setMessaggio('');
    try{
      if(pagina==='preparazione'){await rpc('ars_cresima_preparazione_salva',{...base,p_dati:Object.fromEntries(campi.map(([k])=>[k,prep[k]||'']))});setMessaggio('Preparazione salvata.');}
      else {await rpc('ars_cresima_indicazioni_salva',{...base,p_testo:testo});if(pubblica){await rpc('ars_cresima_indicazioni_pubblica',base);setPubblicato(testo);setMessaggio('Indicazioni pubblicate.');}else setMessaggio('Bozza salvata.');}
    }catch(e){setErrore(e.message||'Operazione non riuscita.');}finally{lock.current=false;setBusy(false);}
  }
  return <div className="vc-panel">
    {finestraConferma}
    {errore&&<p className="vc-error" role="alert">{errore} <button disabled={busy} onClick={()=>setRev(v=>v+1)}>Riprova</button></p>}{messaggio&&<p className="vc-ok" role="status">{messaggio}</p>}
    {loading?<p>Caricamento…</p>:pagina==='preparazione'?<><p>Compila solo le voci utili alla celebrazione e salva. Per fissare date di prove, ritiri e confessioni, utilizza il Calendario incontri.</p><fieldset disabled={busy||chiusa||!!errore}>{campi.map(([k,l])=><label key={k}>{l}<textarea rows={4} value={prep[k]||''} onChange={e=>setPrep(p=>({...p,[k]:e.target.value}))}/></label>)}</fieldset><button disabled={busy||chiusa||!!errore} onClick={()=>salva()}>Salva preparazione</button></>:
    <><p className="vc-guida">Scrivi le informazioni pratiche per le famiglie. Salva senza pubblicare per riprenderle in seguito; pubblicale quando sono definitive.</p><label>Indicazioni per le famiglie<textarea rows={8} disabled={busy||chiusa} value={testo} onChange={e=>setTesto(e.target.value)}/></label><div className="vc-actions"><button disabled={busy||chiusa} onClick={()=>salva()}>Salva senza pubblicare</button>{parroco&&<button disabled={busy||chiusa||celebrazione.stato!=='pubblicata'||!testo.trim()} onClick={()=>salva(true)}>Pubblica indicazioni per le famiglie</button>}</div>{pubblicato&&<><h5>Testo attualmente pubblicato</h5><p className="vc-pre">{pubblicato}</p></>}{celebrazione.stato==='bozza'&&<p>Pubblica prima la celebrazione.</p>}</>}
  </div>;
}
function Fedele({parrocchiaId,utenteId}){
  const [celebrazioni,setCelebrazioni]=useState([]),[sessione,setSessione]=useState(null),[loading,setLoading]=useState(true),[errore,setErrore]=useState(''),[rev,setRev]=useState(0);
  useEffect(()=>{let vivo=true;setLoading(true);setErrore('');setSessione(null);setCelebrazioni([]);
    (async()=>{try{
      if(!parrocchiaId||!utenteId)throw new Error('Profilo non disponibile.');
      let s=sessionStorage.getItem('ars_sessione_chat');
      const rinnova=async()=>{const identificativo=localStorage.getItem('ars_identificativo');if(!identificativo)throw new Error('Riapri la tua parrocchia.');const d=await rpc('entra_fedele',{p_identificativo:identificativo});if(d?.utente_id!==utenteId||d?.parrocchia_id!==parrocchiaId||!d?.sessione_chat)throw new Error('Riapri la tua parrocchia.');sessionStorage.setItem('ars_sessione_chat',d.sessione_chat);return d.sessione_chat;};
      if(!s)s=await rinnova();
      const leggi=()=>rpc('ars_cresima_verso_fedele',{p_parrocchia_id:parrocchiaId,p_utente_id:utenteId,p_sessione:s});
      let d;try{d=await leggi();}catch(e){if(!/sessione non disponibile/i.test(e.message||''))throw e;s=await rinnova();d=await leggi();}
      if(!d||!Array.isArray(d.celebrazioni))throw new Error('Risposta non disponibile.');
      if(vivo){setCelebrazioni(d.celebrazioni);setSessione(s);}
    }catch(e){if(vivo)setErrore(e.message||'Caricamento non riuscito.');}finally{if(vivo)setLoading(false);}})();return()=>{vivo=false;};},[parrocchiaId,utenteId,rev]);
  return <>{loading&&<p role="status">Caricamento…</p>}{errore&&<p role="alert" className="vc-error">{errore} <button onClick={()=>setRev(v=>v+1)}>Riprova</button></p>}{!loading&&!errore&&<>{!celebrazioni.length&&<p>Non ci sono ancora celebrazioni pubblicate per il tuo percorso.</p>}{celebrazioni.map(c=><article className="vc-panel" key={c.celebrazione_id+':'+c.iscrizione_id}><h4>{c.titolo} · {nome(c)}</h4><p>{giorno(c.data||c.data_celebrazione)} · {ora(c.ora||c.ora_celebrazione)}</p><p>{c.luogo}</p><p>{[c.ministro_qualifica,c.ministro_nome].filter(Boolean).join(' ')}</p>{c.indicazioni&&(typeof c.indicazioni==='string'?<><h5>Indicazioni alle famiglie</h5><p className="vc-pre">{c.indicazioni}</p></>:null)}</article>)}{sessione&&<PergameneCresima parrocchiaId={parrocchiaId} utenteId={utenteId} sessione={sessione} solaLettura/>}</>}</>;
}
async function stampaElenco(parrocchiaId,parrocchia,anno,c,ragazzi){
  const w=window.open('','_blank');if(!w)throw new Error('Consenti l’apertura della finestra di stampa.');const d=w.document;d.title='Elenco cresimandi';
  const style=d.createElement('style');style.textContent='@page{size:A4;margin:13mm}body{font:13px Arial;color:#000}table{width:100%;border-collapse:collapse}td,th{border:1px solid #999;padding:7px;text-align:left}';d.head.append(style);
  const el=(tag,v)=>{const a=d.createElement(tag);a.textContent=v??'';return a;};inserisciCartaIntestata(d,await recuperaCartaIntestata(parrocchiaId,parrocchia));if(w.closed)return;d.body.append(el('h3','Elenco cresimandi — '+anno),el('p',c.titolo+' · '+giorno(c.data_celebrazione)+' '+ora(c.ora_celebrazione)),el('p',c.luogo||''));const t=d.createElement('table');const r=vals=>{const tr=d.createElement('tr');vals.forEach(v=>tr.append(el('td',v)));t.append(tr);};r(['N.','Cognome e nome','Gruppo']);ragazzi.forEach((x,i)=>r([String(i+1),nome(x),x.gruppo||'']));d.body.append(t);w.focus();w.print();
}
const CSS=`
.ars-vc{text-align:left;color:#243c40}.ars-vc .vc-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,225px),1fr));gap:12px;margin:12px 0}.ars-vc .vc-card{text-align:left;min-height:110px;display:flex;flex-direction:column;justify-content:center;gap:8px}.ars-vc .vc-card strong{font-size:1.12em;color:#79551f}.ars-vc .vc-panel{padding:16px;border:1px solid #d5c6a9;border-radius:12px;background:#fffdf7;margin:12px 0}.ars-vc button{font:inherit;border:1px solid #c7b38d;border-radius:8px;background:#fffdf8;color:#79551f;padding:8px 12px;cursor:pointer;margin:4px 0}.ars-vc button:disabled{opacity:.5;cursor:default}.ars-vc .vc-actions{display:flex;gap:10px;flex-wrap:wrap;margin:8px 0}.ars-vc label{display:block;margin:10px 0;font-weight:600}.ars-vc .vc-check{display:flex;align-items:center;gap:8px;font-weight:400}.ars-vc input:not([type=checkbox]),.ars-vc textarea,.ars-vc select{display:block;width:100%;max-width:100%;box-sizing:border-box;font:inherit;border:1px solid #c7b38d;background:white;border-radius:6px;padding:8px;color:#243c40;margin-top:5px}.ars-vc fieldset{padding:0;border:0;min-width:0}.ars-vc .vc-error{color:#a12727}.ars-vc .vc-ok{color:#2e6a3e}.ars-vc .vc-pre{white-space:pre-wrap;overflow-wrap:anywhere}
.ars-vc .vc-guida{font-size:.95em;color:#455d65;line-height:1.55;margin:8px 0 14px}
.ars-vc .vc-dialogo{width:min(90vw,470px);max-height:85vh;box-sizing:border-box;border:1px solid #c7b38d;border-top:4px solid #a77b28;border-radius:14px;background:#fffdf8;color:#243c40;padding:24px;overflow:auto;text-align:left;box-shadow:0 12px 40px #243c4033}
.ars-vc .vc-dialogo::backdrop{background:rgba(25,30,30,.55)}
.ars-vc .vc-dialogo h3{margin:0 0 12px;color:#79551f;font-family:Georgia,serif}
.ars-vc .vc-dialogo p{margin:0;line-height:1.5;color:#243c40}
.ars-vc .vc-dialogo-azioni{display:flex;justify-content:flex-end;gap:10px;flex-wrap:wrap;margin-top:18px}
.ars-vc .vc-dialogo-azioni button{min-height:42px}
.ars-vc .vc-dialogo .vc-dialogo-conferma{background:#865b22;border-color:#865b22;color:white;font-weight:600}
.ars-vc .vc-dialogo-pericolo{border-color:#bd746f;border-top-color:#a13933}
.ars-vc .vc-dialogo-pericolo h3{color:#942e29}
.ars-vc .vc-dialogo-pericolo .vc-dialogo-conferma{background:#942e29;border-color:#942e29;color:#fff}
.ars-vc .vc-dialogo button:focus-visible{outline:2px solid #94651b;outline-offset:2px}
`;
