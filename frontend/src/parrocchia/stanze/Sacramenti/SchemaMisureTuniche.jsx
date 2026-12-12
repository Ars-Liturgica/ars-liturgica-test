import React from 'react';
import schema from './schema-misure-tuniche.webp';
import { recuperaCartaIntestata, inserisciCartaIntestata } from './StampaParrocchiale';
export default function SchemaMisureTuniche({parrocchiaId,nomeParrocchia}) {
  async function stampa(){
    const w=window.open('about:blank','_blank');
    if(!w){window.alert('Consenti le finestre popup per stampare.');return;}
    w.opener=null;
    const d=w.document;d.title='Come prendere le misure';
    const css=d.createElement('style');css.textContent='@page{size:A4 portrait;margin:14mm}body{font:12pt Georgia,serif;color:#111;margin:0}img{display:block;width:100%;max-height:215mm;object-fit:contain;break-inside:avoid}p{margin:8px 0}@media print{button{display:none}}';d.head.append(css);
    try{
      const carta=await recuperaCartaIntestata(parrocchiaId,nomeParrocchia);if(w.closed)return;
      if(!carta.nome){d.body.textContent='Carta intestata non disponibile. Verifica i dati della parrocchia prima di stampare.';return;}
      inserisciCartaIntestata(d,carta);
      const img=d.createElement('img');img.src=new URL(schema,window.location.href).href;img.alt='Schema delle misure delle tunichette';d.body.append(img);await img.decode();
      const b=d.createElement('button');b.textContent='Stampa';b.onclick=()=>w.print();d.body.append(b);w.focus();w.print();
    }catch{if(!w.closed)d.body.textContent='Non è stato possibile preparare la stampa dello schema. Riprova.';}
  }
  return <section className="vpc-panel"><h4>Come prendere le misure</h4><p>Prima di scegliere la taglia della tunichetta, segui attentamente le indicazioni riportate nello schema. La taglia corrisponde alla lunghezza della tunica, misurata dal centro dietro, dall’attaccatura del collo fino alla caviglia.</p><img src={schema} alt="Spalle A-B, manica B-E, lunghezza C-D: schema per prendere le misure delle tunichette" style={{display:'block',width:'100%',maxWidth:650,height:'auto',margin:'12px auto'}}/><button type="button" onClick={stampa}>Stampa schema delle misure</button></section>;
}
