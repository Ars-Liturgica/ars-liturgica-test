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

function richiestaSacramenti(input) {
  try {
    const indirizzo =
      typeof input === "string" || input instanceof URL
        ? input
        : input.url;

    const url = new URL(indirizzo);

    if (url.origin !== origineSupabase) return false;

    const rpc = url.pathname.match(
      /^\/rest\/v1\/rpc\/([a-z0-9_]+)\/?$/i
    );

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
  if (!richiestaSacramenti(input)) {
    return globalThis.fetch(input, init);
  }

  const token = credenzialeSacramenti();

  if (!token) {
    return globalThis.fetch(input, init);
  }

  const headers = new Headers(
    init?.headers ??
      (input instanceof Request ? input.headers : undefined),
  );

  headers.set("x-ars-dispositivo", token);

  return globalThis.fetch(input, {
    ...init,
    headers,
    redirect: "error",
  });
}

export const supabase = createClient(
  supabaseUrl,
  supabaseAnonKey,
  {
    global: { fetch: fetchArs },
  },
);
