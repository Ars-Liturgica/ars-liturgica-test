import React, { useEffect, useState } from 'react';

export const TAGLIE_TUNICHE = ['100','103','105','108','110','113','115','118','120','123','125','128','130','133','135','138'];
const arr = x => Array.isArray(x) ? x : [];
export function testoCatalogo(value) {
  const doc = new DOMParser().parseFromString(String(value || ''), 'text/html');
  doc.querySelectorAll('script,style,iframe').forEach(x=>x.remove());
  doc.querySelectorAll('a').forEach(x=>{if(/clicca|scarica|modulo|acquista/i.test(x.textContent||''))x.remove();});
  doc.querySelectorAll('br,p,li,div').forEach(x=>x.append('\n'));
  return (doc.body.textContent || '').replace(/https?:\/\/[^\s]+/gi,'').replace(/(?:www\.)?genesiartesacra\.it/gi,'').replace(/Genesi Arte Sacra/gi,'').replace(/CLICCA QUI PER SCARICARE IL MODULO[^\n]*/gi,'').trim();
}
async function caricaCategorie(signal) {
  const res = await fetch('/api/categorie', {signal,cache:'no-store'});
  if(!res.ok) throw new Error('Categorie non disponibili ('+res.status+').');
  const items = await res.json();
  if(!Array.isArray(items)) throw new Error('Risposta delle categorie non valida.');
  return items;
}
async function pagine(params, signal) {
  const result = new Map();
  for(let page=1; page<=100; page++) {
    const query = new URLSearchParams({...params,per_page:'100',page:String(page)});
    const res = await fetch('/api/prodotti?'+query.toString(),{signal,cache:'no-store'});
    if(!res.ok) {
      const d = await res.json().catch(()=>null);
      throw new Error(d?.messaggio || 'Catalogo non disponibile ('+res.status+').');
    }
    const items = await res.json();
    if(!Array.isArray(items)) throw new Error('Risposta del catalogo non valida.');
    let added=0;
    for(const item of items) if(!result.has(item.id)){result.set(item.id,item);added++;}
    const pages = Number(res.headers.get('X-WP-TotalPages') || 0);
    if(!items.length || (pages && page>=pages) || items.length<100) return [...result.values()];
    if(!added) throw new Error('Il catalogo non consente di scorrere tutte le pagine.');
  }
  throw new Error('Il catalogo è troppo esteso per il caricamento completo.');
}
function discendenti(cats, id) {
  const ids = new Set([Number(id)]);
  let change=true;
  while(change){change=false; for(const c of cats) if(ids.has(Number(c.parent))&&!ids.has(Number(c.id))){ids.add(Number(c.id));change=true;}}
  return ids;
}
function categoriaProdotto(p){
  const s=arr(p.categories).map(c=>`${c.name} ${c.slug}`).join(' ').toLowerCase();
  const nome=testoCatalogo(p.name).toLowerCase();
  if(/\b(tunic[ae]|tunichett[ae]|vestin[aeo])\b/.test(nome)) return 'tunichette';
  if(/\b(croc[ei]|crocifiss[oi]|cingol[oi]|braccial[ei]|accessor[io])\b/.test(nome)) return 'accessori';
  if(/accessor|cingol|croc/.test(s)) return 'accessori';
  if(/ricord/.test(s)) return 'ricordi';
  return 'altro';
}
export function codiceCatalogo(p){return String(p.sku||'').trim() || (testoCatalogo(p.name).match(/\bart\.?\s*([A-Z0-9][A-Z0-9._/-]*)/i)?.[1]||'').replace(/[.,;]+$/,'');}
function taglieProdotto(p){
  if(categoriaProdotto(p)==='tunichette') return [...TAGLIE_TUNICHE];
  const names=[];
  const isSize = categoriaProdotto(p)==='tunichette' ? /tagli|misur|lunghezz|size/i : /tagli|size/i;
  for(const a of arr(p.attributes)) if(isSize.test(`${a.name} ${a.taxonomy}`)) for(const t of arr(a.terms)) names.push(t.name);
  for(const v of arr(p.variations)) for(const a of arr(v.attributes)) if(isSize.test(a.name||a.attribute||'')) names.push(a.value);
  return [...new Set(names.map(n=>String(n||'').trim().replace(/^(\d{2,3})\s*cm$/i,'$1')).filter(n=>n&&!/fuori[ -]?misura/i.test(n)))].sort((a,b)=>a.localeCompare(b,'it',{numeric:true}));
}
function indirizzoFoto(value) {
  const u = new URL(value);
  if (u.protocol === 'https:' && ['www.genesiartesacra.it','genesiartesacra.it'].includes(u.hostname)) {
    return '/api/prodotti?'+new URLSearchParams({foto:u.href}).toString();
  }
  return value;
}
export function immagineNeutra(fileOrUrl, signal){
  // Re-encode pixels, not original file or URL. No supplier metadata in the stored image.
  return (async()=>{
    const blob = typeof fileOrUrl==='string' ? await (async()=>{const r=await fetch(indirizzoFoto(fileOrUrl),{credentials:'same-origin',signal});if(!r.ok)throw new Error('Foto non disponibile.');return r.blob();})() : fileOrUrl;
    if(!blob || !/^image\/(jpeg|png|webp)$/i.test(blob.type) || blob.size>15*1024*1024) throw new Error('Scegli una foto JPG, PNG o WebP fino a 15 MB.');
    const url=URL.createObjectURL(blob);
    try{
      const img=new Image();img.src=url;await img.decode();
      const scale=Math.min(1,850/Math.max(img.naturalWidth,img.naturalHeight));
      const c=document.createElement('canvas');c.width=Math.max(1,Math.round(img.naturalWidth*scale));c.height=Math.max(1,Math.round(img.naturalHeight*scale));
      const ctx=c.getContext('2d');if(!ctx)throw new Error('Immagine non elaborabile.');ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(img,0,0,c.width,c.height);
      let out=c.toDataURL('image/jpeg',.82);if(out.length>400000)out=c.toDataURL('image/jpeg',.60);
      if(out.length>400000)throw new Error('Foto troppo grande dopo la conversione.');
      return out;
    }finally{URL.revokeObjectURL(url);}
  })();
}
export default function CatalogoGenesi({categoriaSlug='prima-comunione',onSelect,onClose}){
  const [cats,setCats]=useState([]),[root,setRoot]=useState(null),[selected,setSelected]=useState(null),[products,setProducts]=useState([]),[search,setSearch]=useState(''),[loading,setLoading]=useState(true),[error,setError]=useState(''),[revision,setRevision]=useState(0);
  useEffect(()=>{
    const controller=new AbortController();setLoading(true);setError('');setRoot(null);setSelected(null);setCats([]);setProducts([]);
    (async()=>{try{const all=await caricaCategorie(controller.signal);const r=all.find(c=>c.slug===categoriaSlug);if(!r)throw new Error('Categoria del sacramento non trovata.');if(controller.signal.aborted)return;setCats(all.filter(c=>discendenti(all,r.id).has(Number(c.id))));setRoot(r);setSelected(r.id);}catch(e){if(!controller.signal.aborted){setError(e.message||'Catalogo non disponibile.');setLoading(false);}}})();
    return()=>controller.abort();
  },[categoriaSlug,revision]);
  useEffect(()=>{
    if(!root || selected===null)return;
    const controller=new AbortController();setLoading(true);setError('');setProducts([]);
    const ids=discendenti(cats,selected);
    (async()=>{try{const items=await pagine({category:[...ids].join(',')},controller.signal);if(!controller.signal.aborted)setProducts(items.filter(p=>arr(p.categories).some(c=>ids.has(Number(c.id)))));}catch(e){if(!controller.signal.aborted)setError(e.message||'Catalogo non disponibile.');}finally{if(!controller.signal.aborted)setLoading(false);}})();
    return()=>controller.abort();
  },[cats,root,selected]);
  const filtered=products.filter(p=>`${testoCatalogo(p.name)} ${p.sku||''}`.toLowerCase().includes(search.toLowerCase().trim()));
  const parent=cats.find(c=>Number(c.id)===Number(selected));
  return <section className="vpc-panel"><div className="vpc-toolbar"><h3>Catalogo {root?testoCatalogo(root.name):'Genesi Arte Sacra'}</h3>{onClose&&<button type="button" onClick={onClose}>Chiudi catalogo</button>}</div>
    {root&&<div className="vpc-actions"><button type="button" disabled={Number(selected)===Number(root.id)} onClick={()=>setSelected(root.id)}>Tutte le categorie</button>{Number(selected)!==Number(root.id)&&<button type="button" onClick={()=>setSelected(parent?.parent||root.id)}>Indietro</button>}{cats.filter(c=>Number(c.parent)===Number(selected)).map(c=><button type="button" key={c.id} onClick={()=>{setSearch('');setSelected(c.id);}}>{testoCatalogo(c.name)}</button>)}</div>}
    <label>Cerca nel catalogo<input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Nome o codice articolo"/></label>
    {loading&&<p role="status">Caricamento catalogo…</p>}{error&&<p role="alert" className="vpc-error">{error} <button type="button" onClick={()=>setRevision(v=>v+1)}>Riprova</button></p>}
    {!loading&&!error&&!filtered.length&&<p>Nessun articolo trovato.</p>}
    <div className="if-articoli">{filtered.map(p=><article key={p.id} className="vpc-panel">{p.images?.[0]?.src&&<img src={p.images[0].src} loading="lazy" referrerPolicy="no-referrer" alt={testoCatalogo(p.name)}/>}<h4>{testoCatalogo(p.name)}</h4>{p.sku&&<small>Art. {p.sku}</small>}<div><button type="button" className="vpc-primary" onClick={()=>onSelect({id:null,nome:testoCatalogo(p.name),descrizione:testoCatalogo(p.short_description||p.description),codice_articolo:codiceCatalogo(p),categoria:categoriaProdotto(p),immagine_url:'',fotoCatalogo:p.images?.[0]?.src||'',prodotto_url:p.permalink||null,taglie_disponibili:taglieProdotto(p),prezzo_unitario:'',ordinabile:true,obbligatorio:false,scadenza_ordini:'',note:'',ordine:0,pubblicato:false})}>Seleziona</button></div></article>)}</div>
  </section>;
}
