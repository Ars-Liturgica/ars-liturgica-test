import { supabase } from '../../../supabaseClient';

const pulisci = v => typeof v === 'string' ? v.trim() : '';
const nomeValido = v => /^(la tua parrocchia|parrocchia)$/i.test(pulisci(v)) ? '' : pulisci(v);

// Lettura con i permessi già disponibili, senza modifiche alla sessione.
export async function recuperaCartaIntestata(parrocchiaId, nomeParrocchia = '') {
  const fallback = { nome: nomeValido(nomeParrocchia) };
  if (!parrocchiaId) return fallback;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const { data, error } = await supabase.from('parrocchie')
      .select('nome,indirizzo,cap,comune,provincia,telefono,email')
      .eq('id', parrocchiaId).abortSignal(controller.signal).maybeSingle();
    if (error || !data) return fallback;
    return { ...data, nome: nomeValido(data.nome) || fallback.nome };
  } catch { return fallback; }
  finally { clearTimeout(timer); }
}

// Aggiunge un'intestazione comune a qualsiasi documento di stampa HTML.
export function inserisciCartaIntestata(doc, dati = {}) {
  const header = doc.createElement('header');
  header.style.cssText = 'text-align:center;border-bottom:1px solid #444;padding:0 0 10pt;margin:0 0 16pt;color:#000;break-inside:avoid;break-after:avoid';
  const riga = (testo, principale = false) => {
    if (!testo) return;
    const el = doc.createElement('div');
    el.textContent = testo;
    el.style.cssText = principale ? 'font:700 18pt Georgia,serif;color:#173955;margin-bottom:5pt' : 'font-size:10pt;margin:2pt 0;overflow-wrap:anywhere';
    header.append(el);
  };
  // Simbolo già adottato nella carta intestata degli avvisi parrocchiali.
  const svg = doc.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 120 90');
  svg.setAttribute('aria-hidden','true');
  svg.setAttribute('fill','none');
  svg.setAttribute('stroke','#b48120');
  svg.setAttribute('stroke-width','2.4');
  svg.setAttribute('stroke-linecap','round');
  svg.setAttribute('stroke-linejoin','round');
  svg.style.cssText='display:block;width:76px;height:auto;margin:0 auto 8px';
  ['M60 7v16','M52 15h16','M18 78h84','M24 78V43l36-24 36 24v35','M34 78V50h16v28','M70 78V50h16v28','M52 78V52c0-8 16-8 16 0v26','M24 43h72'].forEach(d=>{
    const path=doc.createElementNS('http://www.w3.org/2000/svg','path');
    path.setAttribute('d',d);svg.append(path);
  });
  header.append(svg);
  riga(nomeValido(dati.nome) || 'Parrocchia', true);
  const comune = [pulisci(dati.cap), pulisci(dati.comune)].filter(Boolean).join(' ');
  const provincia = pulisci(dati.provincia);
  riga([pulisci(dati.indirizzo), [comune, provincia ? `(${provincia})` : ''].filter(Boolean).join(' ')].filter(Boolean).join(' – '));
  riga(pulisci(dati.telefono) ? `Tel. ${pulisci(dati.telefono)}` : '');
  riga(pulisci(dati.email) ? `E-mail: ${pulisci(dati.email)}` : '');
  if (header.childElementCount) doc.body.append(header);
}
