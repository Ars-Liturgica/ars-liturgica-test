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
    el.style.cssText = principale ? 'font-size:18pt;font-weight:bold;margin-bottom:5pt' : 'font-size:10pt;margin:2pt 0;overflow-wrap:anywhere';
    header.append(el);
  };
  riga(nomeValido(dati.nome), true);
  const comune = [pulisci(dati.cap), pulisci(dati.comune)].filter(Boolean).join(' ');
  const provincia = pulisci(dati.provincia);
  riga([pulisci(dati.indirizzo), [comune, provincia ? `(${provincia})` : ''].filter(Boolean).join(' ')].filter(Boolean).join(' – '));
  riga(pulisci(dati.telefono) ? `Tel. ${pulisci(dati.telefono)}` : '');
  riga(pulisci(dati.email) ? `E-mail: ${pulisci(dati.email)}` : '');
  if (header.childElementCount) doc.body.append(header);
}
