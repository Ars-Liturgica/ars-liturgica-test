import { createClient } from "@supabase/supabase-js";

const supabaseUrl = "https://uahqsdvlekcadxszyznl.supabase.co";
const supabaseAnonKey = "sb_publishable_PrG0vxDkfgq8VWzWi6cF9Q_Y-0330Gq";

const origineSupabase = new URL(supabaseUrl).origin;

function credenzialeSacramenti() {
  try {
    if (typeof window === "undefined") return null;

    const utenteCorrente = localStorage.getItem("ars_utente_id");
    const dispositivo = JSON.parse(
      localStorage.getItem("ars_dispositivo_fedele") || "null",
    );

    if (
      !utenteCorrente ||
      dispositivo?.utente_id !== utenteCorrente ||
      typeof dispositivo?.token !== "string" ||
      !/^[0-9a-f]{64}$/.test(dispositivo.token)
    ) {
      return null;
    }

    return dispositivo.token;
  } catch {
    return null;
  }
}

// SOLO COLLAUDO: trasporta la sessione ordinaria, non ne crea una nuova.
// Rimuovere questo ramo insieme al fallback C179 prima di usare dati reali.
function sessioneCollaudoSacramenti() {
  try {
    if (typeof window === "undefined") return null;
    const sessione = sessionStorage.getItem("ars_sessione_chat");
    const uuid = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
    const formato = new RegExp("^" + uuid + uuid + "$", "i");
    return typeof sessione === "string" && formato.test(sessione)
      ? sessione
      : null;
  } catch {
    return null;
  }
}

function richiestaSacramenti(input) {
  try {
    const indirizzo =
      typeof input === "string" || input instanceof URL
        ? input
        : input.url;
    const url = new URL(indirizzo);

    if (url.origin !== origineSupabase) return false;

    const rpc = url.pathname.match(/^\/rest\/v1\/rpc\/([a-z0-9_]+)\/?$/i);
    if (!rpc) return false;

    return (
      rpc[1] === "ars_sacramenti_deleghe_fedele" ||
      rpc[1] === "ars_puo_gestire_prima_comunione" ||
      rpc[1] === "ars_puo_gestire_cresima" ||
      rpc[1] === "ars_firme_imposta_modalita" ||
      rpc[1].startsWith("ars_comunione_") ||
      rpc[1].startsWith("ars_cresima_")
    );
  } catch {
    return false;
  }
}

function fetchArs(input, init) {
  // Nessun cambiamento alle richieste generali, Auth, Storage o siti esterni.
  if (!richiestaSacramenti(input)) {
    return globalThis.fetch(input, init);
  }

  const token = credenzialeSacramenti();
  const sessione = sessioneCollaudoSacramenti();
  if (!token && !sessione) {
    return globalThis.fetch(input, init);
  }

  const headers = new Headers(
    init?.headers ?? (input instanceof Request ? input.headers : undefined),
  );
  if (token) headers.set("x-ars-dispositivo", token);
  if (sessione) headers.set("x-ars-sessione-collaudo", sessione);

  return globalThis.fetch(input, {
    ...init,
    headers,
    redirect: "error",
  });
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  global: { fetch: fetchArs },
});
