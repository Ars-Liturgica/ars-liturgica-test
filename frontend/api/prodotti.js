const BASE = 'https://www.genesiartesacra.it';
const MAX_FOTO = 4 * 1024 * 1024;
const HOSTS = new Set(['www.genesiartesacra.it', 'genesiartesacra.it']);

function urlFoto(value) {
  const u = new URL(value);
  if (u.protocol !== 'https:' || !HOSTS.has(u.hostname) || u.port || u.username || u.password || !u.pathname.startsWith('/wp-content/uploads/')) {
    throw new Error('Indirizzo della foto non consentito.');
  }
  return u;
}

async function scaricaFoto(value) {
  let u = urlFoto(value);
  for (let i = 0; i < 4; i++) {
    const r = await fetch(u, { redirect: 'manual', signal: AbortSignal.timeout(12000) });
    if ([301, 302, 303, 307, 308].includes(r.status)) {
      const next = r.headers.get('location');
      await r.body?.cancel();
      if (!next) throw new Error('Reindirizzamento foto non valido.');
      u = urlFoto(new URL(next, u).href);
      continue;
    }
    if (!r.ok) throw new Error('Foto non disponibile (' + r.status + ').');
    const type = (r.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(type)) {
      await r.body?.cancel();
      throw new Error('Formato foto non supportato.');
    }
    if (Number(r.headers.get('content-length')) > MAX_FOTO) {
      await r.body?.cancel();
      throw new Error('Foto troppo grande per il trasferimento automatico.');
    }
    const reader = r.body.getReader();
    const chunks = [];
    let size = 0;
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.byteLength;
        if (size > MAX_FOTO) throw new Error('Foto troppo grande per il trasferimento automatico.');
        chunks.push(Buffer.from(value));
      }
    } catch (e) {
      await reader.cancel().catch(() => {});
      throw e;
    } finally { reader.releaseLock(); }
    return { type, buffer: Buffer.concat(chunks, size) };
  }
  throw new Error('Troppi reindirizzamenti della foto.');
}

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ messaggio: 'Metodo non consentito.' });
  }
  res.setHeader('Cache-Control', 'no-store');
  try {
    const { foto, category, page = '1', per_page = '100' } = req.query || {};
    if (foto !== undefined) {
      if (typeof foto !== 'string') return res.status(400).json({ messaggio: 'Foto non valida.' });
      const { type, buffer } = await scaricaFoto(foto);
      res.setHeader('Content-Type', type);
      res.setHeader('X-Content-Type-Options', 'nosniff');
      return res.status(200).send(buffer);
    }
    if (typeof category !== 'string' || !/^\d+(,\d+)*$/.test(category) || category.length > 2000 || !/^\d+$/.test(String(page)) || !/^\d+$/.test(String(per_page)) || Number(page) < 1 || Number(page) > 100 || Number(per_page) < 1 || Number(per_page) > 100) {
      return res.status(400).json({ messaggio: 'Parametri del catalogo non validi.' });
    }
    const url = new URL('/wp-json/wc/store/v1/products', BASE);
    url.searchParams.set('category', category);
    url.searchParams.set('category_operator', 'in');
    url.searchParams.set('page', String(page));
    url.searchParams.set('per_page', String(per_page));
    const response = await fetch(url, { signal: AbortSignal.timeout(15000) });
    if (!response.ok) return res.status(502).json({ messaggio: 'Catalogo Genesi non disponibile (' + response.status + ').' });
    const prodotti = await response.json();
    if (!Array.isArray(prodotti)) throw new Error('Risposta del catalogo non valida.');
    for (const header of ['X-WP-TotalPages', 'X-WP-Total']) {
      const value = response.headers.get(header);
      if (value !== null) res.setHeader(header, value);
    }
    return res.status(200).json(prodotti);
  } catch (error) {
    return res.status(502).json({ messaggio: error.message || 'Catalogo non disponibile.' });
  }
}
