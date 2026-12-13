import React from 'react';
import schema from './schema-misure-tuniche.webp';
import { recuperaCartaIntestata, inserisciCartaIntestata } from './StampaParrocchiale';

const INTRO = 'Prima di scegliere la taglia della tunichetta, segui attentamente le indicazioni riportate nello schema. La taglia corrisponde alla lunghezza della tunica, misurata dal centro dietro, dall’attaccatura del collo fino alla caviglia.';
const MISURE = [
  ['Torace', 'Misura la circonferenza del torace nel punto più ampio, passando il metro sotto le ascelle e mantenendolo orizzontale.'],
  ['Addome', 'Misura la circonferenza dell’addome nel punto più sporgente, mantenendo il metro orizzontale.'],
];
const CONSIGLIO = 'Prendi le misure in centimetri, senza stringere il metro e senza aggiungere margini. Per un fuori misura occorrono tutte e cinque le misure: spalle, manica, lunghezza, torace e addome.';

export default function SchemaMisureTuniche({parrocchiaId,nomeParrocchia}) {
  async function stampa(){
    const w=window.open('about:blank','_blank');
    if(!w){window.alert('Consenti le finestre popup per stampare.');return;}
    w.opener=null;
    const d=w.document;d.title='Come prendere le misure';
    const css=d.createElement('style');css.textContent='@page{size:A4 portrait;margin:14mm}body{font:11pt Georgia,serif;color:#111;margin:0}img.schema-misure{display:block;width:100%;max-height:135mm;object-fit:contain;break-inside:avoid}p{margin:5px 0}h2{font-size:16pt;margin:8px 0}h3{font-size:12pt;margin:7px 0}li{margin:4px 0}ul{padding-left:19px;margin:5px 0}.misure-aggiuntive{break-inside:avoid}@media print{button{display:none}}';d.head.append(css);
    const add=(parent,tag,value)=>{const el=d.createElement(tag);el.textContent=value;parent.append(el);return el;};
    try{
      const carta=await recuperaCartaIntestata(parrocchiaId,nomeParrocchia);if(w.closed)return;
      if(!carta.nome){d.body.textContent='Carta intestata non disponibile. Verifica i dati della parrocchia prima di stampare.';return;}
      inserisciCartaIntestata(d,carta);
      add(d.body,'h2','Come prendere le misure');add(d.body,'p',INTRO);
      const img=d.createElement('img');img.className='schema-misure';img.src=new URL(schema,window.location.href).href;img.alt='Schema delle misure delle tunichette';d.body.append(img);await img.decode();
      if(w.closed)return;
      const blocco=d.createElement('section');blocco.className='misure-aggiuntive';d.body.append(blocco);
      add(blocco,'h3','Misure aggiuntive per il fuori misura');const ul=add(blocco,'ul','');
      for(const [nome,testo] of MISURE)add(ul,'li',nome+': '+testo);
      add(blocco,'p',CONSIGLIO);
      const b=add(d.body,'button','Stampa');b.onclick=()=>w.print();w.focus();w.print();
    }catch{if(!w.closed)d.body.textContent='Non è stato possibile preparare la stampa dello schema. Riprova.';}
  }
  return <section className="vpc-panel"><h4>Come prendere le misure</h4><p>{INTRO}</p><img src={schema} alt="Spalle A-B, manica B-E, lunghezza C-D: schema per prendere le misure delle tunichette" style={{display:'block',width:'100%',maxWidth:650,height:'auto',margin:'12px auto'}}/><h4>Misure aggiuntive per il fuori misura</h4><ul>{MISURE.map(([nome,testo])=><li key={nome}><strong>{nome}: </strong>{testo}</li>)}</ul><p>{CONSIGLIO}</p><button type="button" onClick={stampa}>Stampa schema delle misure</button></section>;
}
