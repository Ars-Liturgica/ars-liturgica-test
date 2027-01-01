import BattesimoParroco from "./BattesimoParroco";
import moduloIdoneitaStandard from "./idoneita-Padrini-e-Madrine.pdf";
import IscrizioniCresima, { statoPraticaCresima, leggiConfigurazioneCresima } from "./IscrizioniCresima";
import RegistroPresenze from "./RegistroPresenze";
import RegistroPresenzeCresima from "./RegistroPresenzeCresima";
import VersoCresima from "./VersoCresima";
import CalendarioCatechismo from "./CalendarioCatechismo";
import CalendarioCresima from "./CalendarioCresima";
import VersoPrimaComunione from "./VersoPrimaComunione";
import RegistroPrimeComunioni from "./RegistroPrimeComunioni";
import RegistroCresime from "./RegistroCresime";
import React, { useEffect, useRef, useState } from "react";
import { supabase } from "../../../supabaseClient";
import { useGestioneChatGruppo, GestioneChatGruppo } from "./SacramentiFedele";
import AttivitaGruppiParroco from "../AttivitaGruppi/AttivitaGruppiParroco";
import { GestioneEconomicaComunione, intestazioneStampaArs, STILI_INTESTAZIONE_STAMPA_ARS } from "../PagamentiParrocchia/PagamentiParrocchia";

const sacramenti = [
  { id: "battesimo", nome: "Battesimo", descrizione: "Richieste e celebrazioni" },
  { id: "comunione", nome: "Prima Comunione", descrizione: "Catechismo e celebrazioni" },
  { id: "cresima", nome: "Cresima", descrizione: "Preparazione e celebrazioni" },
  { id: "matrimonio", nome: "Matrimonio", descrizione: "Pratiche e celebrazioni" },
];

const sezioniComunione = [
  { id: "impostazioni", nome: "Impostazioni anno catechistico", descrizione: "Anno pastorale, durata e iscrizioni" },
  { id: "quote", nome: "Quote e iscrizioni", descrizione: "Quote annuali, iscritti e rimborsi" },
  { id: "iscrizioni", nome: "Iscrizioni e rinnovi", descrizione: "Nuove iscrizioni e rinnovi annuali" },
  { id: "catechisti", nome: "Catechisti", descrizione: "Responsabili e assegnazioni" },
  { id: "gruppi", nome: "Gruppi di catechismo e chat", descrizione: "Organizza i gruppi, assegna i catechisti e comunica con ragazzi e famiglie" },
  { id: "incontri", nome: "Calendario incontri", descrizione: "Date e appuntamenti" },
  { id: "presenze", nome: "Presenze", descrizione: "Registro degli incontri" },
  { id: "comunicazioni", nome: "Attività del catechismo", descrizione: "Sondaggi, adesioni e Fabbrica delle idee" },
  { id: "celebrazioni", nome: "Verso la Prima Comunione", descrizione: "Preparazione, organizzazione e celebrazione del sacramento" },
  { id: "registro", nome: "Registro Prime Comunioni", descrizione: "Consultazione, archivio e stampa delle Prime Comunioni" },
];

function Simbolo({ tipo }) {
  const comuni = { fill: "none", stroke: "currentColor", strokeWidth: 2.5, strokeLinecap: "round", strokeLinejoin: "round" };
  return (
    <svg viewBox="0 0 96 96" width="80" height="80" aria-hidden="true" {...comuni}>
      {tipo === "battesimo" && <>
        <path d="M21 38Q48 8 75 38Q48 51 21 38Z" />
        <path d="M48 18v24M35 24l13 18 13-18M29 32l19 10 19-10" strokeWidth="1.7" />
        <path d="M48 45C42 55 37 62 37 69a11 11 0 0 0 22 0c0-7-5-14-11-24Z" fill="#d8eef0" />
        <path d="M21 81q13-7 27 0t27 0" />
      </>}
      {tipo === "comunione" && <>
        <circle cx="48" cy="21" r="15" fill="#fffaf0" />
        <path d="M48 11v20M40 19h16" strokeWidth="2.5" />
        <path d="M22 40h52c0 19-11 28-26 28S22 59 22 40Z" fill="#f5e3b6" />
        <path d="M48 68v12M33 82h30M42 80h12" strokeWidth="4" />
      </>}
      {tipo === "cresima" && <>
        <path d="M48 34 C44 28 38 26 34 29 C31 31 31 36 34 39 L28 40 C18 35 12 27 9 17 C22 19 33 23 43 32 L48 37 L53 32 C63 23 74 19 87 17 C84 27 78 35 68 40 L62 39 C65 36 65 31 62 29 C58 26 52 28 48 34Z" fill="#fffdf8" />
        <path d="M48 37 C42 44 39 52 42 60 L48 55 L54 60 C57 52 54 44 48 37Z" fill="#fffdf8" />
        <path d="M42 59 L34 72 L43 69 L48 79 L53 69 L62 72 L54 59" fill="#fffdf8" />
        <circle cx="45" cy="34" r="1.5" fill="#b98a31" stroke="none" />
        <path d="M42 36 L35 38 L42 40" fill="#dba94b" strokeWidth="1.5" />
        <path d="M48 6 C40 15 41 22 48 27 C55 22 56 15 48 6Z" fill="#f2c86a" />
      </>}
      {tipo === "matrimonio" && <>
        <circle cx="36" cy="55" r="20" fill="none" strokeWidth="6" />
        <circle cx="60" cy="55" r="20" fill="none" strokeWidth="6" />
        <path d="M48 13v19M38.5 22.5h19" />
        <path d="M28 32l-5-7M68 32l5-7" strokeWidth="1.5" />
      </>}
    </svg>
  );
}


// Il modello è una bozza da completare: non viene pubblicato automaticamente.
function modelloPrivacyComunione(parrocchia, nomeParrocchia, anno) {
  const valore = (x, segnaposto) => String(x || "").trim() || `[${segnaposto}]`;
  const nome = valore(parrocchia?.nome || nomeParrocchia, "Denominazione completa della parrocchia");
  const indirizzo = valore(parrocchia?.indirizzo, "Indirizzo completo e sede della parrocchia");
  const email = valore(parrocchia?.email, "Email della parrocchia");
  const telefono = valore(parrocchia?.telefono, "Telefono della parrocchia");
  return `${nome}
${indirizzo} • ${telefono} • ${email}

INFORMATIVA SUL TRATTAMENTO DEI DATI PERSONALI
Iscrizioni al percorso di preparazione alla Prima Comunione
Anno catechistico ${anno}

1. TITOLARE DEL TRATTAMENTO
Il titolare del trattamento è ${nome}, con sede in ${indirizzo}, contattabile tramite ${email} e ${telefono}.
Responsabile della protezione dei dati, se nominato: [Indicare il contatto o specificare se non nominato].

2. DATI TRATTATI E FINALITÀ
La parrocchia utilizza i dati anagrafici e i recapiti della famiglia e del minore per gestire la domanda, i rinnovi, i gruppi di catechismo, gli incontri e le comunicazioni relative al percorso. Eventuali ulteriori trattamenti: [Descrivere eventuali finalità ulteriori, oppure scrivere “Nessuna”].
I dati sanitari, se necessari, sono raccolti con una procedura separata e riservata.

3. BASE GIURIDICA E CONFERIMENTO
[Indicare la base giuridica e, ove pertinente, la condizione applicabile al trattamento di categorie particolari di dati].
I dati necessari all'iscrizione sono: [Specificare].
Il mancato conferimento dei dati necessari comporta: [Specificare].
I dati facoltativi sono: [Specificare].

4. DESTINATARI E MODALITÀ DEL TRATTAMENTO
I dati sono trattati dal personale e dai collaboratori autorizzati della parrocchia e dagli eventuali fornitori incaricati.
[Indicare categorie di destinatari, fornitori pertinenti e trasferimenti fuori dallo Spazio economico europeo, oppure specificare che non sono previsti].

5. CONSERVAZIONE
[Indicare i tempi di conservazione o i criteri utilizzati, distinguendo ove necessario i registri sacramentali dalla documentazione delle iscrizioni].

6. DIRITTI DEGLI INTERESSATI
Nei casi previsti dalla normativa applicabile è possibile richiedere accesso, rettifica, cancellazione, limitazione, opposizione e, ove applicabile, portabilità. Il consenso, quando costituisce la base giuridica del trattamento, può essere revocato. È possibile proporre reclamo al Garante per la protezione dei dati personali.
Per esercitare i diritti: ${email}.

7. DECISIONI AUTOMATIZZATE
[Specificare se sono previste decisioni automatizzate o profilazione].

PRESA VISIONE E FIRMA
Dichiaro di avere ricevuto e letto questa informativa. Gli eventuali consensi facoltativi per l'account personale del minore e per la chat del gruppo catechistico sono richiesti separatamente.

Luogo e data: __________________________________
Firma del genitore o tutore: ________________________________
Firma dell'altro genitore, se richiesta: ________________________________`;
}

function prossimaVersionePrivacy(versione) {
  const v = String(versione || "").trim();
  if (!v) return "1";
  const m = v.match(/^(.*?)(\d+)$/);
  return m ? `${m[1]}${Number(m[2]) + 1}` : `${v}-2`;
}

const annoCorrente = new Date().getFullYear();
const impostazioniIniziali = {
  anno: `${annoCorrente}/${annoCorrente + 1}`,
  durata: "2",
  informazioni: "",
  certificatoBattesimoInternoObbligatorio: false,
  date: { 1: { apertura: "", chiusura: "" }, 2: { apertura: "", chiusura: "" }, 3: { apertura: "", chiusura: "" } },
};

// CARD 03 - Iscrizioni e rinnovi: consulta le domande gia' registrate.
// I gruppi vengono formati esclusivamente nella card 05.
const SEZIONI_DOMANDA = [
  ["Dati del bambino", [
    ["Nome", "nome"], ["Cognome", "cognome"], ["Data di nascita", "dataNascita"],
    ["Luogo di nascita", "luogoNascita"], ["Indirizzo di residenza", "indirizzo"], ["Comune", "comune"], ["CAP", "cap"],
    ["Battesimo in questa parrocchia", "battesimoInQuestaParrocchia"],
    ["Parrocchia del Battesimo", "parrocchiaBattesimo"], ["Comune del Battesimo", "comuneBattesimo"], ["Data del Battesimo", "dataBattesimo"],
  ]],
  ["Genitore o tutore richiedente", [
    ["Qualifica", "genitore1Qualifica"], ["Nome", "genitore1Nome"], ["Cognome", "genitore1Cognome"],
    ["Recapito telefonico", "genitore1Telefono"],
    ["Email", "genitore1Email"], ]],
  ["Secondo genitore", [
    ["Qualifica", "genitore2Qualifica"], ["Nome", "genitore2Nome"], ["Cognome", "genitore2Cognome"],
    ["Recapito telefonico", "genitore2Telefono"], ["Email", "genitore2Email"],
  ]],
  ["Deleghe", [["Persone delegate al ritiro", "delegati"]]],
];

const DOCUMENTI_COMUNIONE = [
  { tipo: "certificato_battesimo", nome: "Certificato di Battesimo" },
];

function mostraDataComunione(valore, dataOra = false) {
  if (!valore) return "—";
  const s = String(valore);
  if (!dataOra && /^\d{4}-\d{2}-\d{2}$/.test(s)) {
    const [a, m, g] = s.split("-"); return `${g}/${m}/${a}`;
  }
  const d = new Date(s);
  if (Number.isNaN(d.getTime())) return s;
  return dataOra ? d.toLocaleString("it-IT", { dateStyle: "short", timeStyle: "short" }) : d.toLocaleDateString("it-IT");
}

function documentoRicevuto(riga, tipo) {
  return (riga?.documenti || []).some(d => d.tipo === tipo && (d.stato === "ricevuto" || d.stato === "non_necessario"));
}

// Determinazione unica delle pratiche incomplete.
const DATI_OBBLIGATORI_COMUNIONE = [
  ["nome", "Nome del bambino"], ["cognome", "Cognome del bambino"],
  ["dataNascita", "Data di nascita"], ["luogoNascita", "Luogo di nascita"],
  ["indirizzo", "Indirizzo di residenza"], ["comune", "Comune di residenza"],
  ["genitore1Qualifica", "Qualifica del richiedente"],
  ["genitore1Nome", "Nome del genitore"], ["genitore1Cognome", "Cognome del genitore"],
];
const CAMPI_INTEGRAZIONE = [
  ["luogoNascita", "Luogo di nascita", "text"],
  ["indirizzo", "Indirizzo di residenza", "text"], ["comune", "Comune", "text"],
  ["cap", "CAP", "text"], ["parrocchiaBattesimo", "Parrocchia del Battesimo", "text"],
    ["comuneBattesimo", "Comune del Battesimo", "text"],
  ["dataBattesimo", "Data del Battesimo", "date"],
  ["genitore1Telefono", "Recapito telefonico del richiedente", "tel"],
  ["genitore1Email", "Email del genitore", "email"],
  ["genitore2Nome", "Secondo genitore - nome", "text"],
  ["genitore2Cognome", "Secondo genitore - cognome", "text"],
  ["genitore2Telefono", "Secondo genitore - telefono", "tel"],
  ["genitore2Email", "Secondo genitore - email", "email"],
  ["delegati", "Persone delegate", "text"],
];
function necessitaCertificatoComunione(riga, internoObbligatorio) {
  const scelta = riga?.dati_modulo?.battesimoInQuestaParrocchia;
  if (scelta === false) return true;
  if (scelta === true) return internoObbligatorio === true;
  // Domande antecedenti la nuova domanda Sì/No: non indovinare dal nome scritto.
  return false;
}
function mancanzeDomanda(riga, internoObbligatorio = false) {
  const d = riga.dati_modulo || {};
  const dati = DATI_OBBLIGATORI_COMUNIONE
    .filter(([chiave]) => !String(d[chiave] ?? "").trim())
    .map(([, etichetta]) => etichetta);
  if (!String(d.genitore1Telefono || "").trim()) dati.push("Recapito telefonico del richiedente");
  for (const [k, label] of [["parrocchiaBattesimo", "Parrocchia del Battesimo"], ["comuneBattesimo", "Comune del Battesimo"], ["dataBattesimo", "Data del Battesimo"]]) {
    if (!String(d[k] ?? "").trim()) dati.push(label);
  }
  if (!riga.privacy_presa_visione_il) dati.push("Presa visione dell'informativa privacy");
  if (["segreteria_con_account","rinnovo_segreteria_con_account"].includes(d.modalitaPresentazione) && !documentoRicevuto(riga,"domanda_firmata"))
    dati.push("Conferma semplice del genitore nell'app");
  const certGiaRicevuto = documentoRicevuto(riga, "certificato_battesimo");
  if (typeof d.battesimoInQuestaParrocchia !== "boolean" && !certGiaRicevuto)
    dati.push("Domanda precedente: chiarire dove è avvenuto il Battesimo (oppure segnare il certificato come non necessario)");
  const documenti = DOCUMENTI_COMUNIONE.filter(doc =>
    necessitaCertificatoComunione(riga, internoObbligatorio) && !documentoRicevuto(riga, doc.tipo));
  return { dati, documenti, tutto: [...dati, ...documenti.map(doc => doc.nome)] };
}

const DICHIARAZIONE_PRESA_VISIONE_DOMANDA = "Dichiaro di aver preso visione della domanda di iscrizione e di confermarne il contenuto.";

function DomandaComunioneDettaglio({ riga, nomeParrocchia, perStampa = false, attestazioneDomanda = null }) {
  const d = riga.dati_modulo || {};
  const confermaApp = attestazioneDomanda?.stato === "pronta" && attestazioneDomanda?.presente === true;
  const nomeFirmatario = String(attestazioneDomanda?.firmatario || "").trim();
  const righeUtili = (campi) => campi.filter(([, chiave]) => String(d[chiave] ?? "").trim().length);
  return <div className={perStampa ? "ars-com-domanda-foglio" : "ars-com-domanda-dettaglio"}>
    <header className="ars-com-intestazione-domanda">
      <h3>{nomeParrocchia || "Parrocchia"}</h3>
      <h4>Domanda di iscrizione o rinnovo — Prima Comunione</h4>
      <p>Anno catechistico {riga.anno_pastorale} · {riga.anno_percorso}° anno del percorso</p>
      <p>Domanda presentata il {mostraDataComunione(riga.presentata_il, true)}</p>
    </header>
    {SEZIONI_DOMANDA.map(([titolo, campi]) => {
      const presenti = righeUtili(campi);
      if (!presenti.length) return null;
      return <section className="ars-com-sezione-domanda" key={titolo}>
        <h5>{titolo}</h5>
        <dl>{presenti.map(([etichetta, chiave]) =>
          <div key={chiave}><dt>{etichetta}</dt><dd>{chiave === "battesimoInQuestaParrocchia"
            ? (d[chiave] === true ? "Sì" : d[chiave] === false ? "No" : "Da chiarire")
            : (chiave.startsWith("data") || chiave === "dataBattesimo"
              ? mostraDataComunione(d[chiave]) : String(d[chiave]))}</dd></div>
        )}</dl>
      </section>;
    })}
    <section className="ars-com-sezione-domanda ars-com-prese-visione">
      <h5>Privacy e prese visione</h5>
      <div className="ars-com-prese-blocco">
        <h6>1. Presa visione dell'informativa privacy</h6>
        <dl>
          <div><dt>Informativa</dt><dd>Versione {riga.privacy_versione || "—"}</dd></div>
          <div><dt>Presa visione</dt><dd>{riga.privacy_presa_visione_il ? "Confermata" : "Non registrata"}</dd></div>
          {riga.privacy_presa_visione_il && <div><dt>Data e ora</dt><dd>{mostraDataComunione(riga.privacy_presa_visione_il, true)}</dd></div>}
        </dl>
      </div>
      <div className="ars-com-prese-blocco">
        <h6>2. Presa visione e conferma della domanda di iscrizione</h6>
        <p className="ars-com-prese-dichiarazione">«{DICHIARAZIONE_PRESA_VISIONE_DOMANDA}»</p>
        {confermaApp ? <dl>
          <div><dt>Stato</dt><dd className="ars-com-stato-ok">Confermata nell'app</dd></div>
          {nomeFirmatario && <div><dt>Genitore o tutore</dt><dd>{nomeFirmatario}</dd></div>}
          {attestazioneDomanda?.confermata_il && <div><dt>Data e ora</dt><dd>{mostraDataComunione(attestazioneDomanda.confermata_il, true)}</dd></div>}
        </dl> : <p className="ars-com-prese-stato" role="status">
          {attestazioneDomanda?.stato === "errore"
            ? "Non è stato possibile verificare la conferma nell'app. Riapri la domanda per riprovare."
            : attestazioneDomanda?.stato === "pronta"
              ? "Nessuna conferma nell'app registrata per questa domanda. Verifica l'eventuale firma cartacea."
              : "Verifica della conferma nell'app in corso…"}
        </p>}
      </div>
      <div className="ars-com-prese-blocco">
        <h6>3. Autorizzazioni</h6>
        <dl>
          <div><dt>Account del ragazzo</dt><dd>{d.autorizzaAccount ? "Autorizzato" : "Non autorizzato"}</dd></div>
          <div><dt>Chat del Catechismo</dt><dd>{d.autorizzaChat ? "Autorizzata" : "Non autorizzata"}</dd></div>
        </dl>
      </div>
    </section>
    <section className="ars-com-sezione-domanda">
      <h5>Documenti</h5>
      <p>Non occorrono fotografie della domanda o dell'informativa privacy.</p>
      <dl>{DOCUMENTI_COMUNIONE.map(doc => <div key={doc.tipo}>
        <dt>{doc.nome}</dt>
        <dd>{documentoRicevuto(riga, doc.tipo) ? "Ricevuto" : "Consulta lo stato nella scheda"}</dd>
      </div>)}</dl>
    </section>
    {perStampa && <>
      {!confermaApp && <div className="ars-com-firme-domanda">
        <p>Luogo e data: _______________________________________</p>
        <p>Firma del genitore/tutore: _____________________________</p>
        <p>Firma del secondo genitore, se richiesta: ________________</p>
      </div>}
      {!riga.privacy_presa_visione_il && riga.privacy_testo && <section className="ars-com-informativa-stampa">
        <h4>Informativa privacy — versione {riga.privacy_versione || "—"}</h4>
        <div>{riga.privacy_testo}</div>
      </section>}
    </>}
  </div>;
}

// Prima iscrizione presentata in segreteria per un genitore senza account.
// La funzione Supabase applica i permessi assegnati dal parroco.
const DATI_SEGRETERIA_INIZIALI = {
  nome: "", cognome: "", dataNascita: "", luogoNascita: "", indirizzo: "", comune: "", cap: "", parrocchiaBattesimo: "", comuneBattesimo: "", dataBattesimo: "",
  battesimoInQuestaParrocchia: null,
  genitore1Qualifica: "", genitore1Nome: "", genitore1Cognome: "", genitore1Telefono: "", genitore1Email: "", genitore2Qualifica: "", genitore2Nome: "", genitore2Cognome: "", genitore2Telefono: "", genitore2Email: "",
  delegati: "",
};

const CAMPI_SEGRETERIA = [
  ["Dati del bambino", [
    ["nome", "Nome", "text", true],
    ["cognome", "Cognome", "text", true],
    ["dataNascita", "Data di nascita", "date", true],
    ["luogoNascita", "Luogo di nascita", "text", true],
    ["indirizzo", "Indirizzo di residenza", "text", true],
    ["comune", "Comune di residenza", "text", true],
    ["cap", "CAP", "text", false],
  ]],
  ["Genitore o tutore richiedente", [
    ["genitore1Qualifica", "Qualifica", "qualifica", true],
    ["genitore1Nome", "Nome", "text", true],
    ["genitore1Cognome", "Cognome", "text", true],
    ["genitore1Telefono", "Recapito telefonico", "tel", true],
    ["genitore1Email", "Email", "email", false],
    ]],
  ["Secondo genitore", [
    ["genitore2Qualifica", "Qualifica", "qualifica", false],
    ["genitore2Nome", "Nome", "text", false],
    ["genitore2Cognome", "Cognome", "text", false],
    ["genitore2Telefono", "Recapito telefonico", "tel", false],
    ["genitore2Email", "Email", "email", false],
  ]],
];

function NuovaIscrizioneComunioneSegreteria({ parrocchiaId, nomeParrocchia, onSalvata, onAnnulla }) {
  const [valori, setValori] = useState({ ...DATI_SEGRETERIA_INIZIALI });
  const [privacyConfermata, setPrivacyConfermata] = useState(false);
  const [firmaRaccolta, setFirmaRaccolta] = useState(false);
  const [modalita, setModalita] = useState("senza");
  const [candidati, setCandidati] = useState([]);
  const [genitoreSelezionato, setGenitoreSelezionato] = useState("");
  const [ricercaInCorso, setRicercaInCorso] = useState(false);
  const [messaggioRicerca, setMessaggioRicerca] = useState("");
  const [salvataggio, setSalvataggio] = useState(false);
  const [errore, setErrore] = useState("");
  const cambia = (chiave, valore) => {
    setValori(precedenti => ({ ...precedenti, [chiave]: valore,
      ...(chiave === "battesimoInQuestaParrocchia" && precedenti[chiave] !== valore ? {parrocchiaBattesimo: valore === true ? (nomeParrocchia || "") : "", comuneBattesimo: ""} : {}) }));
    if (["genitore1Nome", "genitore1Cognome"].includes(chiave)) {
      setGenitoreSelezionato(""); setCandidati([]); setMessaggioRicerca("");
    }
    if (errore) setErrore("");
  };

  async function cercaGenitore() {
    const testo = [valori.genitore1Nome, valori.genitore1Cognome].filter(Boolean).join(" ").trim();
    if (testo.length < 3) { setMessaggioRicerca("Inserisci nome e cognome del genitore."); return; }
    setRicercaInCorso(true); setMessaggioRicerca(""); setGenitoreSelezionato("");
    const { data, error } = await supabase.rpc("ars_comunione_cerca_genitori_segreteria", {
      p_parrocchia_id: parrocchiaId, p_ricerca: testo,
    });
    setRicercaInCorso(false);
    if (error) { setMessaggioRicerca(error.message); setCandidati([]); return; }
    setCandidati(Array.isArray(data) ? data : []);
    setMessaggioRicerca(data?.length ? "Seleziona il profilo corretto; verifica l'identificativo con il genitore." :
      "Nessun profilo trovato. Usa «Genitore senza account» se confermato.");
  }

  async function invia(evento) {
    evento.preventDefault();
    if (salvataggio) return;
    if (!valori.genitore1Telefono.trim()) {
      setErrore("Inserisci il recapito telefonico del genitore o tutore.");
      return;
    }
    if (modalita === "con" && !genitoreSelezionato) {
      setErrore("Cerca e seleziona l'account esatto del genitore prima di registrare."); return;
    }
    if (modalita === "senza" && !firmaRaccolta) {
      setErrore("Prima di registrare, conferma di aver raccolto la firma del genitore sulla domanda.");
      return;
    }
    if (typeof valori.battesimoInQuestaParrocchia !== "boolean") {
      setErrore("Indica se il Battesimo è avvenuto in questa parrocchia.");
      return;
    }
    if (valori.battesimoInQuestaParrocchia === false && !valori.parrocchiaBattesimo.trim()) {
      setErrore("Indica la parrocchia dove è avvenuto il Battesimo.");
      return;
    }
    if (!privacyConfermata) {
      setErrore("Conferma la consegna e la presa visione dell'informativa privacy.");
      return;
    }
    if (!parrocchiaId) {
      setErrore("Parrocchia non disponibile. Rientra dalla dashboard.");
      return;
    }
    setErrore("");
    setSalvataggio(true);
    try {
      // Primo anno soltanto: il rinnovo senza account richiede un percorso distinto.
      const dati = Object.fromEntries(
        Object.entries(valori).map(([chiave, valore]) =>
          [chiave, typeof valore === "string" ? valore.trim() : valore])
      );
      const { data, error } = await supabase.rpc(
        modalita === "con" ? "ars_comunione_presenta_domanda_segreteria_con_account"
          : "ars_comunione_presenta_domanda_segreteria", {
          p_parrocchia_id: parrocchiaId,
          ...(modalita === "con" ? { p_genitore_utente_id: genitoreSelezionato } : {}),
          p_dati: dati, p_privacy_presa_visione: true,
        });
      if (error) throw error;
      if (!data?.ok || !data.iscrizione_id) {
        throw new Error("Non è arrivata la conferma dell'iscrizione.");
      }
      // La firma cartacea raccolta viene attestata nel registro già esistente.
      // Non è un documento fotografico: è una registrazione amministrativa.
      const {error: firmaErrore} = modalita === "senza"
        ? await supabase.rpc("ars_comunione_segna_documento_parroco", {
        p_parrocchia_id: parrocchiaId,
        p_iscrizione_id: data.iscrizione_id,
        p_tipo: "domanda_firmata",
        p_stato: "ricevuto",
      }) : {error:null};
      if (firmaErrore) {
        setSalvataggio(false);
        setErrore("La domanda è stata registrata, ma non è stato possibile conservare l'attestazione della firma. " +
          "Non ripetere l'iscrizione: annota il nome e chiedi di verificare la pratica.");
        // La pratica è già stata creata; nessun nuovo invio deve duplicarla.
        onSalvata(data);
        return;
      }
      onSalvata(data);
    } catch (err) {
      setErrore(err?.message || "Impossibile registrare la domanda. Riprova.");
    } finally {
      setSalvataggio(false);
    }
  }

  return <form className="ars-com-segreteria" onSubmit={invia} aria-label="Prima iscrizione dalla segreteria">
    <div className="ars-com-segreteria-testa">
      <h4>Nuova iscrizione in segreteria — 1° anno</h4>
      <p>La segreteria autorizzata inserisce una prima iscrizione per conto del genitore, con o senza account.</p>
      <div className="ars-com-modalita" role="group" aria-label="Tipo di iscrizione assistita">
        <button type="button" className={modalita === "con" ? "ars-com-scelta-attiva" : ""}
          disabled={salvataggio} onClick={() => { setModalita("con"); setErrore(""); }}>
          Genitore con account
        </button>
        <button type="button" className={modalita === "senza" ? "ars-com-scelta-attiva" : ""}
          disabled={salvataggio} onClick={() => { setModalita("senza"); setErrore(""); }}>
          Genitore senza account
        </button>
      </div>
      <div className="ars-com-avviso-firma" role="note">
        {modalita === "senza" ? <>
          <strong>Firma e privacy: una sola registrazione</strong>
          <p>Raccogli la firma del genitore sulla domanda cartacea e consegna l'informativa privacy.
            Spunta le due attestazioni in fondo al modulo. Non servono fotografie delle firme.</p>
        </> : <>
          <strong>Conferma nell'app</strong>
          <p>Registra la domanda e consegna l'informativa al genitore. Dopo l'invio,
            il genitore confermerà la domanda con la firma semplice nella propria area personale.</p>
        </>}
      </div>
      {modalita === "con" && <div className="ars-com-ricerca-genitore">
        <p>Compila il nome e cognome del genitore nel modulo, poi cerca e conferma il suo account. Non viene creato un secondo profilo.</p>
        <button className="ars-sac-stampa" type="button" disabled={ricercaInCorso || salvataggio}
          onClick={cercaGenitore}>{ricercaInCorso ? "Ricerca…" : "Cerca account del genitore"}</button>
        {messaggioRicerca && <p role="status">{messaggioRicerca}</p>}
        {candidati.map(c => <label className="ars-com-candidato" key={c.utente_id}>
          <input type="radio" name="genitoreAccountSegreteria" checked={genitoreSelezionato === c.utente_id}
            onChange={() => setGenitoreSelezionato(c.utente_id)} />
          <span><strong>{c.nome} {c.cognome}</strong> · Identificativo: {c.identificativo || "—"}</span>
        </label>)}
      </div>}
      <p>La registrazione è possibile nel periodo di apertura delle iscrizioni al primo anno configurato dalla parrocchia.</p>
      <p>I campi contrassegnati con * sono obbligatori per inviare la domanda.</p>
    </div>
    {CAMPI_SEGRETERIA.map(([titolo, campi]) => <fieldset key={titolo}>
      <legend>{titolo}</legend>
      <div className="ars-com-segreteria-campi">
        {campi.map(([chiave, etichetta, tipo, obbligatorio]) => <label key={chiave}>
          <span>{etichetta}{obbligatorio ? " *" : ""}</span>
          {tipo === "qualifica" ? <select value={valori[chiave]} required={obbligatorio} disabled={salvataggio} onChange={e => cambia(chiave,e.target.value)}>
            <option value="">Seleziona</option><option value="padre">Padre</option><option value="madre">Madre</option>{chiave === "genitore1Qualifica" && <option value="tutore">Tutore</option>}
          </select> : <input type={tipo} value={valori[chiave]}
            onChange={e => cambia(chiave, e.target.value)}
            required={obbligatorio} disabled={salvataggio}
            maxLength={tipo === "date" ? undefined : 240}
            autoComplete="off" />}
        </label>)}
      </div>
      {titolo === "Genitore o tutore richiedente" &&
        <p className="ars-com-segreteria-nota">Indica il recapito telefonico del richiedente.</p>}
    </fieldset>)}
    <fieldset>
      <legend>Battesimo e certificato</legend>
      <label className="ars-com-segreteria-deleghe">Il bambino è stato battezzato in questa parrocchia? *
        <select value={valori.battesimoInQuestaParrocchia === null ? "" : String(valori.battesimoInQuestaParrocchia)}
          disabled={salvataggio}
          onChange={e => cambia("battesimoInQuestaParrocchia", e.target.value === "" ? null : e.target.value === "true")} required>
          <option value="">Seleziona una risposta</option>
          <option value="true">Sì</option>
          <option value="false">No, in un'altra parrocchia</option>
        </select>
      </label>
      {typeof valori.battesimoInQuestaParrocchia === "boolean" && <div className="ars-com-segreteria-campi">
        <label><span>Parrocchia del Battesimo{valori.battesimoInQuestaParrocchia === false ? " *" : ""}</span><input value={valori.parrocchiaBattesimo} required={valori.battesimoInQuestaParrocchia === false} disabled={salvataggio} onChange={e => cambia("parrocchiaBattesimo",e.target.value)} /></label>
        <label><span>Comune del Battesimo</span><input value={valori.comuneBattesimo} disabled={salvataggio} onChange={e => cambia("comuneBattesimo",e.target.value)} /></label>
        <label><span>Data del Battesimo</span><input type="date" value={valori.dataBattesimo} disabled={salvataggio} onChange={e => cambia("dataBattesimo",e.target.value)} /></label>
      </div>}
      <p>Comune e data del Battesimo sono necessari per completare la pratica. Se non sono conosciuti, potranno essere inseriti successivamente. Se il Battesimo è avvenuto altrove, occorre anche il certificato.</p>
    </fieldset>
    <fieldset>
      <legend>Deleghe</legend>
      <label className="ars-com-segreteria-deleghe">Persone delegate al ritiro (se previste)
        <textarea value={valori.delegati} rows={3} disabled={salvataggio}
          onChange={e => cambia("delegati", e.target.value)} />
      </label>
    </fieldset>
    <fieldset className="ars-com-segreteria-privacy">
      <legend>Informativa privacy</legend>
      <p>Conferma la consegna dell'informativa. Senza account registra anche la firma cartacea; con account il genitore firmerà nell'app.</p>
      {modalita === "senza" && <label className="ars-com-segreteria-spunta">
        <input type="checkbox" checked={firmaRaccolta}
          disabled={salvataggio} required
          onChange={e => setFirmaRaccolta(e.target.checked)} />
        <span>Confermo che il genitore o tutore ha firmato la domanda cartacea.</span>
      </label>}
      <label className="ars-com-segreteria-spunta">
        <input type="checkbox" checked={privacyConfermata}
          disabled={salvataggio} required
          onChange={e => setPrivacyConfermata(e.target.checked)} />
        <span>Confermo che il genitore o tutore ha ricevuto e preso visione dell'informativa privacy.</span>
      </label>
    </fieldset>
    {errore && <p role="alert" className="ars-com-errore-iscrizioni">{errore}</p>}
    <div className="ars-com-segreteria-azioni">
      <button type="button" className="ars-sac-stampa" disabled={salvataggio} onClick={onAnnulla}>Annulla</button>
      <button type="submit" className="ars-sac-conferma" disabled={salvataggio || !privacyConfermata || (modalita === "senza" && !firmaRaccolta)}>
        {salvataggio ? "Registrazione in corso…" : "Registra la prima iscrizione"}
      </button>
    </div>
  </form>;
}

// Modifica una domanda ESISTENTE: stessa pratica, stessi pagamenti e gruppi.
// La lettura dei consensi avviene dal server, non dal JSON della vecchia domanda.
const CAMPI_MODIFICA_ISCRIZIONE = [
  ["Dati del bambino", [
    ["nome", "Nome del bambino", "text"], ["cognome", "Cognome del bambino", "text"],
    ["dataNascita", "Data di nascita", "date"], ["luogoNascita", "Luogo di nascita", "text"],
    ["indirizzo", "Indirizzo", "text"], ["comune", "Comune", "text"],
    ["cap", "CAP", "text"], ["dataBattesimo", "Data del Battesimo", "date"],
    ["parrocchiaBattesimo", "Parrocchia del Battesimo", "text"],
    ["comuneBattesimo", "Comune del Battesimo", "text"],
  ]],
  ["Genitori e recapiti", [
    ["genitore1Qualifica", "Qualifica del richiedente", "qualifica"],
    ["genitore1Nome", "Nome del genitore richiedente", "text"],
    ["genitore1Cognome", "Cognome del genitore richiedente", "text"],
    ["genitore1Telefono", "Recapito telefonico del richiedente", "tel"],
    ["genitore1Email", "Email del genitore", "email"],
    ["genitore2Qualifica", "Secondo genitore: qualifica", "qualifica"],
    ["genitore2Nome", "Secondo genitore: nome", "text"],
    ["genitore2Cognome", "Secondo genitore: cognome", "text"],
    ["genitore2Telefono", "Secondo genitore: recapito telefonico", "tel"],
    ["genitore2Email", "Secondo genitore: email", "email"],
    ["delegati", "Delegati al ritiro", "text"],
  ]],
];

function ModificaIscrizioneComunione({ parrocchiaId, iscrizioneId, operatoreParrocchia = false, onAnnulla, onSalvata }) {
  const [originale, setOriginale] = useState(null);
  const [bozza, setBozza] = useState({});
  const [account, setAccount] = useState(false);
  const [chat, setChat] = useState(false);
  const [consensiRaccolti, setConsensiRaccolti] = useState(false);
  const [caricamento, setCaricamento] = useState(true);
  const [occupato, setOccupato] = useState(false);
  const [errore, setErrore] = useState("");
  const [messaggio, setMessaggio] = useState("");

  useEffect(() => {
    let attivo = true;
    setCaricamento(true); setErrore(""); setMessaggio("");
    (async () => {
      const {data,error} = await supabase.rpc("ars_comunione_leggi_modifica_iscrizione", {
        p_parrocchia_id:parrocchiaId, p_iscrizione_id:iscrizioneId,
      });
      if (!attivo) return;
      setCaricamento(false);
      if (error || !data?.id) { setErrore(error?.message || "Impossibile aprire la domanda."); return; }
      setOriginale(data);
      setBozza(data.dati_modulo || {});
      setAccount(data.consenso_account === true);
      setChat(data.consenso_chat === true);
    })();
    return () => { attivo = false; };
  }, [parrocchiaId,iscrizioneId]);

  function cambia(campo, valore) {
    setBozza(precedente => ({ ...precedente, [campo]: valore,
      ...(campo === "battesimoInQuestaParrocchia" && precedente[campo] !== valore ? {parrocchiaBattesimo: "", comuneBattesimo: ""} : {}) }));
    setMessaggio("");
  }
  async function salva(e) {
    e.preventDefault();
    if (!originale || occupato) return;
    const confronto = originale.dati_modulo || {};
    const campi = CAMPI_MODIFICA_ISCRIZIONE.flatMap(([, items]) => items.map(([key]) => key))
      .concat(["battesimoInQuestaParrocchia", "telefonoRagazzo"]);
    const patch = {};
    for (const chiave of campi) {
      const nuovo = chiave === "battesimoInQuestaParrocchia" ? bozza[chiave] : String(bozza[chiave] ?? "").trim();
      if (chiave === "battesimoInQuestaParrocchia" && typeof nuovo !== "boolean") continue;
      if (JSON.stringify(nuovo) !== JSON.stringify(confronto[chiave] ?? (chiave === "battesimoInQuestaParrocchia" ? null : "")))
        patch[chiave] = nuovo;
    }
    const modificaAccount = account !== (originale.consenso_account === true);
    const modificaChat = chat !== (originale.consenso_chat === true);
    if (!Object.keys(patch).length && !modificaAccount && !modificaChat) {
      setMessaggio("Nessuna modifica da salvare."); return;
    }
    if (operatoreParrocchia && (modificaAccount || modificaChat) && !consensiRaccolti) {
      setErrore("Conferma di aver raccolto i consensi del genitore prima di registrarli.");return;
    }
    setOccupato(true);setErrore("");setMessaggio("");
    const {data,error} = await supabase.rpc("ars_comunione_modifica_iscrizione", {
      p_parrocchia_id:parrocchiaId,
      p_iscrizione_id:iscrizioneId,
      p_dati_patch:patch,
      p_consenso_account:modificaAccount ? account : null,
      p_consenso_chat:modificaChat ? chat : null,
      p_consensi_raccolti_in_parrocchia:operatoreParrocchia && consensiRaccolti,
      p_aggiornata_il_attesa:originale.aggiornata_il,
    });
    setOccupato(false);
    if (error || !data?.ok) {setErrore(error?.message || "Non è stato possibile salvare le modifiche.");return;}
    const statoAccount = data.account_ragazzo?.account_stato;
    setMessaggio(statoAccount === "creato" ? "Modifiche salvate. L'account del ragazzo è stato creato." :
      "Modifiche salvate nella domanda esistente.");
    onSalvata?.(data);
  }
  return <section className="ars-com-modifica-esistente" aria-label="Modifica iscrizione"
    style={{border:"1px solid #c8d8d5",borderRadius:12,padding:18,marginTop:16,background:"#fcfefd"}}>
    <h4>Modifica iscrizione</h4>
    <p>Correggi i dati o aggiorna i consensi. L'iscrizione, i documenti, il gruppo assegnato e i pagamenti restano gli stessi.</p>
    {caricamento && <p role="status">Apertura della domanda…</p>}
    {errore && <p role="alert" style={{color:"#ad2929",fontWeight:600}}>{errore}</p>}
    {messaggio && <p role="status" style={{color:"#136145",fontWeight:600}}>{messaggio}</p>}
    {originale && <form onSubmit={salva}>
      {CAMPI_MODIFICA_ISCRIZIONE.map(([titolo, campi]) => <fieldset key={titolo}
        style={{border:"1px solid #e0e7e5",borderRadius:9,margin:"14px 0",padding:12}}>
        <legend style={{fontWeight:700}}>{titolo}</legend>
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(220px,1fr))",gap:12}}>
          {campi.map(([key,etichetta,tipo]) => <label key={key} style={{display:"flex",flexDirection:"column",gap:5}}>
            <span>{etichetta}</span>
            {tipo === "qualifica" ? <select value={String(bozza[key] ?? "")} required={key === "genitore1Qualifica"}
              onChange={e => cambia(key,e.target.value)} disabled={occupato}>
              <option value="">Seleziona</option><option value="padre">Padre</option><option value="madre">Madre</option>{key === "genitore1Qualifica" && <option value="tutore">Tutore</option>}
            </select> : <input type={tipo} value={String(bozza[key] ?? "")}
              required={key === "genitore1Telefono"}
              onChange={e => cambia(key,e.target.value)} disabled={occupato}
              style={{width:"100%",minHeight:38,padding:7,border:"1px solid #b6c7c3",borderRadius:6}} />}
          </label>)}
        </div>
      </fieldset>)}
      <fieldset style={{border:"1px solid #e0e7e5",borderRadius:9,margin:"14px 0",padding:12}}>
        <legend style={{fontWeight:700}}>Battesimo</legend>
        <label style={{display:"flex",flexDirection:"column",gap:6}}>
          <span>Il bambino è stato battezzato in questa parrocchia?</span>
          <select value={typeof bozza.battesimoInQuestaParrocchia === "boolean" ? String(bozza.battesimoInQuestaParrocchia) : ""}
            disabled={occupato} onChange={e => cambia("battesimoInQuestaParrocchia",e.target.value === "" ? null : e.target.value === "true")}
            style={{minHeight:40,border:"1px solid #b6c7c3",borderRadius:6}}>
            <option value="">Da chiarire</option><option value="true">Sì</option><option value="false">No</option>
          </select>
        </label>
        {bozza.battesimoInQuestaParrocchia === false &&
          <p>Se battezzato in un'altra parrocchia, il certificato rimane obbligatorio.</p>}
      </fieldset>
      <fieldset style={{border:"1px solid #e0e7e5",borderRadius:9,margin:"14px 0",padding:12}}>
        <legend style={{fontWeight:700}}>Account del ragazzo e chat</legend>
        <label style={{display:"flex",alignItems:"flex-start",gap:9,margin:"9px 0"}}>
          <input type="checkbox" checked={account} disabled={occupato}
            onChange={e => {setAccount(e.target.checked);if (!e.target.checked) setChat(false);}} />
          <span>Autorizzo l'utilizzo o la creazione dell'account Ars Liturgica per il ragazzo.</span>
        </label>
        <label style={{display:"flex",alignItems:"flex-start",gap:9,margin:"9px 0"}}>
          <input type="checkbox" checked={chat} disabled={occupato || !account}
            onChange={e => setChat(e.target.checked)} />
          <span>Autorizzo separatamente il ragazzo a partecipare alla chat del gruppo di catechismo.</span>
        </label>
        {account && <label style={{display:"flex",flexDirection:"column",gap:5,marginTop:12}}>
          <span>Cellulare del ragazzo (facoltativo)</span>
          <input type="tel" value={String(bozza.telefonoRagazzo ?? "")}
            onChange={e => cambia("telefonoRagazzo",e.target.value)} disabled={occupato}
            style={{minHeight:38,padding:7,border:"1px solid #b6c7c3",borderRadius:6}} />
        </label>}
        <p>Stato account: <strong>{originale.account_ragazzo_stato === "attivo" ? "già attivo" :
          originale.account_ragazzo_stato === "da_verificare" ? "da verificare" : "non autorizzato"}</strong>.</p>
        {operatoreParrocchia &&
          <label style={{display:"flex",alignItems:"flex-start",gap:9,marginTop:12}}>
            <input type="checkbox" checked={consensiRaccolti} disabled={occupato}
              onChange={e => setConsensiRaccolti(e.target.checked)} />
            <span>Confermo di aver raccolto dal genitore i consensi che sto modificando.</span>
          </label>}
      </fieldset>
      <div style={{display:"flex",gap:10,flexWrap:"wrap",marginTop:14}}>
        <button type="button" disabled={occupato} onClick={onAnnulla} className="ars-sac-azione ars-sac-azione-chiara">Annulla</button>
        <button type="submit" disabled={occupato} className="ars-sac-conferma">
          {occupato ? "Salvataggio…" : "Salva modifiche"}
        </button>
      </div>
    </form>}
  </section>;
}


// Gestione delle associazioni aggiuntive per la chat del catechismo.
function GenitoriChatCatechismo({ parrocchiaId, riga }) {
  const [elenco, setElenco] = useState(null);
  const [aperto, setAperto] = useState(false);
  const [ricerca, setRicerca] = useState("");
  const [risultati, setRisultati] = useState(null);
  const [scelto, setScelto] = useState(null);
  const [qualifica, setQualifica] = useState("genitore");
  const [occupato, setOccupato] = useState(false);
  const [errore, setErrore] = useState("");
  const [messaggio, setMessaggio] = useState("");
  const [rev, setRev] = useState(0);
  const [bambinoId, setBambinoId] = useState(riga.bambino_id || null);
  const blocco = useRef(false);
  const nomeBambino = [riga.dati_modulo?.nome, riga.dati_modulo?.cognome].filter(Boolean).join(" ") || "questo ragazzo";
  useEffect(() => {
    let vivo = true;
    setElenco(null); setErrore("");
    async function carica() {
      try {
        let id = riga.bambino_id;
        if (!id) {
          const { data, error } = await supabase.rpc("ars_comunione_leggi_modifica_iscrizione", {
            p_parrocchia_id: parrocchiaId, p_iscrizione_id: riga.id,
          });
          if (error) throw error;
          id = data?.bambino_id;
        }
        if (!id) throw new Error("Identificativo del bambino non disponibile. La scheda non può essere collegata alla chat.");
        if (!vivo) return;
        setBambinoId(id);
        const { data, error } = await supabase.rpc("ars_comunione_genitori_elenco", {
          p_parrocchia_id: parrocchiaId, p_bambino_id: id,
        });
        if (error) throw error;
        if (!Array.isArray(data)) throw new Error("Elenco dei genitori non disponibile.");
        if (vivo) setElenco(data);
      } catch (e) { if (vivo) setErrore(e?.message || "Impossibile caricare i genitori associati."); }
    }
    carica();
    return () => { vivo = false; };
  }, [parrocchiaId, riga.id, riga.bambino_id, rev]);
  async function cerca() {
    if (blocco.current || ricerca.trim().length < 3) return;
    blocco.current = true; setOccupato(true); setErrore(""); setMessaggio(""); setScelto(null); setRisultati(null);
    try {
      const { data, error } = await supabase.rpc("ars_comunione_cerca_genitori_segreteria", {
        p_parrocchia_id: parrocchiaId, p_ricerca: ricerca.trim(),
      });
      if (error) throw error;
      if (!Array.isArray(data)) throw new Error("Ricerca non disponibile.");
      setRisultati(data.filter(x => !elenco.some(g => g.utente_id === x.utente_id)));
    } catch (e) { setErrore(e?.message || "Ricerca non riuscita."); }
    finally { blocco.current = false; setOccupato(false); }
  }
  async function modifica(persona, rimuovi = false) {
    if (blocco.current || !bambinoId || !persona?.utente_id) return;
    if (rimuovi && (!persona.rimovibile || !window.confirm(`Rimuovere ${persona.nome} ${persona.cognome} dalle associazioni alla chat di ${nomeBambino}?`))) return;
    blocco.current = true; setOccupato(true); setErrore(""); setMessaggio("");
    try {
      const { data, error } = await supabase.rpc(rimuovi ? "ars_comunione_genitore_rimuovi" : "ars_comunione_genitore_associa", {
        p_parrocchia_id: parrocchiaId, p_bambino_id: bambinoId, p_utente_id: persona.utente_id,
        ...(rimuovi ? {} : { p_qualifica: qualifica }),
      });
      if (error || !data?.ok) throw error || new Error("Operazione non confermata.");
      setMessaggio(data.messaggio || "Operazione completata.");
      setAperto(false); setScelto(null); setRicerca(""); setRisultati(null); setQualifica("genitore");
      setRev(v => v + 1);
    } catch (e) { setErrore(e?.message || "Operazione non riuscita."); }
    finally { blocco.current = false; setOccupato(false); }
  }
  return <section className="ars-com-gestione-documenti" style={{border:"1px solid #d6dedd",borderRadius:10,padding:14,margin:"16px 0"}}>
    <h4>Genitori e tutori associati alla chat del catechismo</h4>
    <p>Il genitore richiedente con account viene associato automaticamente. Il parroco o la segreteria possono aggiungere un altro genitore o tutore già registrato nella parrocchia.</p>
    {errore && <p role="alert" className="ars-com-errore-iscrizioni">{errore}</p>}
    {messaggio && <p role="status" className="ars-com-stato-ok">{messaggio}</p>}
    {elenco === null && !errore && <p role="status">Caricamento…</p>}
    {elenco === null && errore && <button type="button" className="ars-sac-stampa" onClick={() => setRev(v => v + 1)}>Riprova</button>}
    {elenco !== null && <>
      {!elenco.length && <p>Nessun genitore con account associato.</p>}
      {elenco.map(g => <div key={g.utente_id} style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:10,flexWrap:"wrap",padding:"10px 0",borderBottom:"1px solid #e0e7e5"}}>
        <div><strong>{g.nome} {g.cognome}</strong><br/><small>{g.qualifica === "tutore" ? "Tutore" : "Genitore"} · {g.rimovibile ? "Associato dalla parrocchia" : "Collegamento originario"}{g.attivo ? "" : " · Account non attivo"}</small></div>
        {g.rimovibile && <button type="button" className="ars-com-annulla-iscrizione" disabled={occupato} onClick={() => modifica(g, true)}>Rimuovi</button>}
      </div>)}
      <button type="button" className="ars-sac-conferma" style={{marginTop:12}} disabled={occupato} onClick={() => {setAperto(v => !v);setScelto(null);setRisultati(null);setRicerca("");setErrore("");setMessaggio("");setQualifica("genitore");}}>{aperto ? "Chiudi ricerca" : "+ Aggiungi genitore o tutore alla chat del catechismo"}</button>
      {aperto && <div className="ars-com-ricerca-genitore" style={{marginTop:12}}>
        <p>Il genitore aggiunto potrà accedere alla chat del gruppo di catechismo del figlio quando è assegnato a un gruppo. L'associazione non modifica la domanda di iscrizione.</p>
        <label className="ars-sac-campo">Nome o cognome del genitore<input type="search" value={ricerca} disabled={occupato} onChange={e => {setRicerca(e.target.value);setRisultati(null);setScelto(null);}} placeholder="Almeno 3 caratteri" /></label>
        <button type="button" className="ars-sac-stampa" disabled={occupato || ricerca.trim().length < 3} onClick={cerca}>Cerca</button>
        {risultati?.length === 0 && <p>Nessun altro profilo trovato.</p>}
        {risultati?.map(c => <label key={c.utente_id} className="ars-com-candidato"><input type="radio" name={`genitore-chat-${riga.id}`} checked={scelto?.utente_id === c.utente_id} disabled={occupato} onChange={() => setScelto(c)} /><span><strong>{c.nome} {c.cognome}</strong> · Identificativo: {c.identificativo || "—"}</span></label>)}
        {scelto && <><label className="ars-sac-campo">Qualifica<select value={qualifica} disabled={occupato} onChange={e => setQualifica(e.target.value)}><option value="genitore">Genitore</option><option value="tutore">Tutore</option></select></label><p>Associa <strong>{scelto.nome} {scelto.cognome}</strong> a <strong>{nomeBambino}</strong>.</p><button type="button" className="ars-sac-conferma" disabled={occupato} onClick={() => modifica(scelto)}>Conferma aggiunta alla chat del catechismo</button></>}
      </div>}
    </>}
  </section>;
}

function RinnoviComunioneSegreteria({ parrocchiaId, revisione, onSalvata, onAnnulla }) {
  const [elenco, setElenco] = useState(null);
  const [ricerca, setRicerca] = useState("");
  const [preparata, setPreparata] = useState(null);
  const [patch, setPatch] = useState({});
  const [privacy, setPrivacy] = useState(false);
  const [firma, setFirma] = useState(false);
  const [modalita, setModalita] = useState(null);
  const [occupato, setOccupato] = useState(false);
  const [errore, setErrore] = useState("");
  const [esito, setEsito] = useState(null);
  const blocco = useRef(false);
  useEffect(() => {
    let vivo = true;
    setElenco(null); setErrore("");
    Promise.all([
      supabase.rpc("ars_comunione_rinnovi_elenco", {p_parrocchia_id:parrocchiaId}),
      supabase.rpc("ars_firme_leggi_modalita", {p_parrocchia_id:parrocchiaId,p_ambito:"prima_comunione"})
    ]).then(([a,b]) => {
      if (!vivo) return;
      if (a.error || !a.data?.ok) setErrore(a.error?.message || "Elenco non disponibile.");
      else setElenco(a.data);
      if (!b.error && ["app","cartacea","entrambe"].includes(b.data?.modalita)) setModalita(b.data.modalita);
      else setErrore("Modalità di firma non disponibile. Aggiorna l’elenco.");
    }).catch(e => {if(vivo) setErrore(e.message);});
    return () => {vivo=false;};
  }, [parrocchiaId,revisione]);
  async function apri(r) {
    if(blocco.current) return;
    blocco.current=true; setOccupato(true); setErrore(""); setPreparata(null); setPatch({}); setPrivacy(false); setFirma(false); setEsito(null);
    try {
      const {data,error}=await supabase.rpc("ars_comunione_rinnovo_prepara", {p_parrocchia_id:parrocchiaId,p_iscrizione_precedente_id:r.iscrizione_precedente_id});
      if(error || !data?.ok) throw error || new Error("Rinnovo non disponibile.");
      setPreparata(data);
    } catch(e) {setErrore(e.message);} finally {blocco.current=false;setOccupato(false);}
  }
  const cartacea = preparata && (!preparata.genitore_utente_id || modalita === "cartacea");
  async function registra(e) {
    e.preventDefault();
    if(blocco.current || !preparata || !privacy || !modalita || (cartacea && !firma) || esito) return;
    blocco.current=true;setOccupato(true);setErrore("");
    try {
      const {data,error}=await supabase.rpc("ars_comunione_rinnovo_registra", {p_parrocchia_id:parrocchiaId,p_iscrizione_precedente_id:preparata.iscrizione_precedente_id,p_dati_patch:patch,p_privacy_presa_visione:true});
      if(error || !data?.ok || !data.iscrizione_id) throw error || new Error("Registrazione non confermata: verifica l’elenco prima di riprovare.");
      setEsito(data);
      if(cartacea) {
        const {error:err}=await supabase.rpc("ars_comunione_segna_documento_parroco", {p_parrocchia_id:parrocchiaId,p_iscrizione_id:data.iscrizione_id,p_tipo:"domanda_firmata",p_stato:"ricevuto"});
        if(err) {setErrore("Rinnovo registrato, ma attestazione della firma non salvata. Non ripetere il rinnovo; verifica la pratica.");return;}
      }
      onSalvata(data);
    } catch(e) {setErrore(e.message || "Operazione non riuscita.");} finally {blocco.current=false;setOccupato(false);}
  }
  const campi=[["indirizzo","Indirizzo","text"],["comune","Comune","text"],["cap","CAP","text"],["genitore1Telefono","Telefono del genitore","tel"],["genitore1Email","Email del genitore","email"],["genitore2Telefono","Telefono secondo genitore","tel"],["genitore2Email","Email secondo genitore","email"]];
  const d=preparata?.dati_modulo || {};
  return <section className="ars-com-segreteria">
    <h4>Rinnovi in segreteria</h4>
    <p>Seleziona il ragazzo e verifica i dati insieme al genitore. Nessun rinnovo viene effettuato automaticamente.</p>
    {errore && <p role="alert" className="ars-com-errore-iscrizioni">{errore}</p>}
    {esito && <p role="status">Rinnovo registrato. <button type="button" className="ars-sac-stampa" onClick={()=>onSalvata(esito)}>Vai alle iscrizioni</button></p>}
    {!elenco && !errore && <p>Caricamento…</p>}
    {elenco && !preparata && <>
      <p>Anno pastorale {elenco.anno_pastorale} · Provenienza {elenco.anno_precedente}</p>
      <label className="ars-sac-campo">Cerca ragazzo<input type="search" value={ricerca} onChange={e=>setRicerca(e.target.value)} /></label>
      {!elenco.ragazzi?.length && <p>Nessun ragazzo da proporre per questo anno pastorale.</p>}
      {(elenco.ragazzi || []).filter(r=>`${r.nome} ${r.cognome}`.toLocaleLowerCase("it").includes(ricerca.trim().toLocaleLowerCase("it"))).map(r=><article key={r.bambino_id} className="ars-com-riga-iscrizione">
        <div><strong>{r.nome} {r.cognome}</strong><p>{r.anno_frequentato}° → {r.anno_da_frequentare}° anno · {r.con_account ? "Con account" : "Senza account"}</p></div>
        {r.situazione === "da_rinnovare" ? <button type="button" className="ars-sac-conferma" disabled={occupato || !modalita} onClick={()=>apri(r)}>Apri rinnovo</button> : <strong>{r.situazione === "rinnovato" ? "Già rinnovato" : "Pratica da verificare"}</strong>}
      </article>)}
    </>}
    {preparata && !esito && <form onSubmit={registra}>
      <h5>{d.nome} {d.cognome} — {preparata.anno_percorso}° anno · {preparata.anno_pastorale}</h5>
      <p>Genitore: {d.genitore1Nome} {d.genitore1Cognome}</p>
      <fieldset><legend>Recapiti e residenza</legend><div className="ars-com-segreteria-campi">{campi.map(([k,label,tipo])=><label key={k}>{label}<input type={tipo} value={patch[k] ?? d[k] ?? ""} disabled={occupato} onChange={e=>setPatch(v=>({...v,[k]:e.target.value}))}/></label>)}</div></fieldset>
      <p>I consensi account e chat rimangono invariati. I documenti precedentemente acquisiti vengono recuperati dal sistema.</p>
      <fieldset><legend>Informativa privacy</legend><details><summary>Leggi informativa — versione {preparata.privacy_versione}</summary><p style={{whiteSpace:"pre-wrap"}}>{preparata.informativa_privacy}</p></details>
      <label className="ars-com-segreteria-spunta"><input type="checkbox" required checked={privacy} disabled={occupato} onChange={e=>setPrivacy(e.target.checked)}/>Il genitore ha ricevuto e preso visione dell’informativa.</label></fieldset>
      {cartacea ? <label className="ars-com-segreteria-spunta"><input type="checkbox" required checked={firma} disabled={occupato} onChange={e=>setFirma(e.target.checked)}/>Il genitore ha firmato la domanda cartacea.</label> : <p>Il genitore confermerà la domanda nella propria area personale.</p>}
      <div className="ars-com-segreteria-azioni"><button type="button" className="ars-sac-stampa" disabled={occupato} onClick={()=>setPreparata(null)}>Torna all’elenco</button><button type="submit" className="ars-sac-conferma" disabled={occupato || !privacy || !modalita || (cartacea && !firma)}>{occupato ? "Registrazione…" : "Registra rinnovo"}</button></div>
    </form>}
    {!preparata && <button type="button" className="ars-sac-stampa" disabled={occupato} onClick={onAnnulla}>Torna alle iscrizioni</button>}
  </section>;
}

function IscrizioniComunioneParroco({ parrocchiaId, nomeParrocchia, annoAttivo }) {
  const [domande, setDomande] = useState([]);
  const [caricamento, setCaricamento] = useState(true);
  const [errore, setErrore] = useState("");
  const [sezioneCard, setSezioneCard] = useState("incomplete");
  const [ricerca, setRicerca] = useState("");
  const [annoFiltro, setAnnoFiltro] = useState("corrente");
  const [limite, setLimite] = useState(20);
  const [pagina, setPagina] = useState(1);
  const [apertaId, setApertaId] = useState(null);
  const [stampaId, setStampaId] = useState(null);
  const [aggiorna, setAggiorna] = useState(0);
  const [occupato, setOccupato] = useState("");
  const [messaggio, setMessaggio] = useState("");
  const [modificaId, setModificaId] = useState(null);
  const [modificaDomandaId, setModificaDomandaId] = useState(null);
  const [correzioni, setCorrezioni] = useState({});
  const [ricevutaSegreteria, setRicevutaSegreteria] = useState(null);
  const [internoObbligatorio, setInternoObbligatorio] = useState(null);
  // La conferma nell'app si legge dalla sottoscrizione effettivamente salvata,
  // non si deduce dallo stato «Pratica completa».
  const [attestazioniDomanda, setAttestazioniDomanda] = useState({});
  const [annullamento, setAnnullamento] = useState(null);
  const [motivoAnnullamento, setMotivoAnnullamento] = useState("");
  const [erroreAnnullamento, setErroreAnnullamento] = useState("");
  const annullaInCorso = useRef(false);
  const dialogoAnnullamento = useRef(null);
  useEffect(() => {
    if (!annullamento || !dialogoAnnullamento.current) return;
    const dialogo = dialogoAnnullamento.current;
    if (!dialogo.open) dialogo.showModal();
    return () => { if (dialogo.open) dialogo.close(); };
  }, [annullamento]);

  function apriAnnullamento(riga) {
    if (occupato || annullaInCorso.current) return;
    setMotivoAnnullamento(""); setErroreAnnullamento("");
    setAnnullamento(riga);
  }
  function chiudiAnnullamento() {
    if (!annullaInCorso.current) setAnnullamento(null);
  }
  async function confermaAnnullamento() {
    if (!annullamento || occupato || annullaInCorso.current) return;
    const id = annullamento.id;
    annullaInCorso.current = true;
    setOccupato(`annulla:${id}`); setErroreAnnullamento("");
    try {
      const { data, error } = await supabase.rpc("ars_comunione_annulla_iscrizione_parroco", {
        p_parrocchia_id: parrocchiaId, p_iscrizione_id: id,
        p_motivo: motivoAnnullamento.trim() || null,
      });
      if (error || !data?.ok) throw error || new Error("Annullamento non confermato dal sistema.");
      setDomande(prev => prev.filter(r => r.id !== id));
      setApertaId(null); setModificaId(null); setAnnullamento(null);
      setMessaggio("Iscrizione annullata. Consulta «Iscrizioni annullate e rimborsi» in Quote e iscrizioni.");
      setAggiorna(n => n + 1);
    } catch (err) {
      setErroreAnnullamento(err?.message || "Non è stato possibile annullare l'iscrizione.");
    } finally {
      annullaInCorso.current = false; setOccupato("");
    }
  }

  useEffect(() => {
    if (!apertaId || !parrocchiaId) return undefined;
    let attivo = true;
    const id = apertaId;
    setAttestazioniDomanda(prev => ({ ...prev, [id]: { stato: "caricamento" } }));
    (async () => {
      const { data, error } = await supabase.rpc("ars_comunione_leggi_conferma_parroco", {
        p_parrocchia_id: parrocchiaId,
        p_iscrizione_id: id,
      });
      if (!attivo) return;
      setAttestazioniDomanda(prev => ({ ...prev, [id]: error
        ? { stato: "errore" }
        : { stato: "pronta", presente: data?.presente === true,
            firmatario: data?.firmatario || "", confermata_il: data?.confermata_il || null } }));
    })();
    return () => { attivo = false; };
  }, [apertaId, parrocchiaId, aggiorna]);

  useEffect(() => {
    let attivo = true;
    setCaricamento(true); setErrore("");
    if (!parrocchiaId) {
      setErrore("Parrocchia non disponibile. Rientra dalla dashboard.");
      setCaricamento(false); return undefined;
    }
    (async () => {
      const [elenco, configurazione] = await Promise.all([
        supabase.rpc("ars_comunione_elenco_domande_parroco_con_foto", { p_parrocchia_id: parrocchiaId }),
        supabase.rpc("ars_comunione_configurazione_fedele", { p_parrocchia_id: parrocchiaId }),
      ]);
      const {data, error} = elenco;
      if (!attivo) return;
      setCaricamento(false);
      if (!configurazione.error && configurazione.data)
        setInternoObbligatorio(configurazione.data.certificato_battesimo_interno_obbligatorio === true);
      else setInternoObbligatorio(null);
      if (error || !Array.isArray(data)) {
        setErrore(error?.message || "Impossibile caricare le domande della Card 03.");
        setDomande([]);
      } else setDomande(data);
    })();
    return () => { attivo = false; };
  }, [parrocchiaId, aggiorna]);
  useEffect(() => {
    const ricaricaAlRitorno = () => setAggiorna(v => v + 1);
    window.addEventListener("focus", ricaricaAlRitorno);
    return () => window.removeEventListener("focus", ricaricaAlRitorno);
  }, []);

  useEffect(() => {
    if (!stampaId) return undefined;
    const classe = "ars-com-stampa-iscrizione";
    const termina = () => { document.body.classList.remove(classe); setStampaId(null); };
    document.body.classList.add(classe);
    window.addEventListener("afterprint", termina);
    const timer = window.setTimeout(() => {
      try { window.print(); } catch (_errore) { termina(); }
    }, 150);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("afterprint", termina);
      document.body.classList.remove(classe);
    };
  }, [stampaId]);

  const anni = [...new Set(domande.map(d => d.anno_pastorale).filter(Boolean))]
    .sort((a, b) => b.localeCompare(a));
  const annoCorrenteParrocchia = annoAttivo || anni[0] || "";
  const incomplete = domande.filter(d => internoObbligatorio === null || mancanzeDomanda(d, internoObbligatorio).tutto.length > 0);
  const complete = domande.filter(d => internoObbligatorio !== null && mancanzeDomanda(d, internoObbligatorio).tutto.length === 0);
  const base = sezioneCard === "incomplete" ? incomplete : complete;
  const filtrate = base.filter(r => {
    const d = r.dati_modulo || {};
    const testo = [d.nome, d.cognome, d.genitore1Nome, d.genitore1Cognome]
      .map(s => String(s || "")).join(" ").toLocaleLowerCase("it");
    return (annoFiltro === "tutti" || r.anno_pastorale === (annoFiltro === "corrente" ? annoCorrenteParrocchia : annoFiltro))
      && testo.includes(ricerca.trim().toLocaleLowerCase("it"));
  });
  const pagine = Math.max(1, Math.ceil(filtrate.length / limite));
  const paginaAttiva = Math.min(pagina, pagine);
  const visualizzate = filtrate.slice((paginaAttiva - 1) * limite, paginaAttiva * limite);
  const daStampare = domande.find(r => r.id === stampaId);
  const cambiaSezione = (nuova) => {
    setSezioneCard(nuova); setPagina(1); setApertaId(null);
    setModificaId(null); setModificaDomandaId(null); setMessaggio("");
  };

  function iscrizioneRegistrata(risultato) {
    setRicevutaSegreteria(risultato?.ricevuta ? String(risultato.ricevuta) : null);
    setSezioneCard("incomplete"); setAnnoFiltro("corrente");
    setRicerca(""); setPagina(1); setApertaId(risultato.iscrizione_id);
    setMessaggio("Iscrizione registrata. La domanda diventa completa quando sono presenti gli elementi richiesti.");
    setAggiorna(n => n + 1);
  }

  async function apriFotoParroco(riga, tipo) {
    const percorso = (riga.foto || []).find(f => f.tipo===tipo)?.percorso_privato;
    if (!percorso) {setMessaggio("Fotografia non presente per questo documento.");return;}
    // La scheda viene aperta con il click, prima di avviare la richiesta asincrona.
    const finestra = window.open("about:blank","_blank");
    if (finestra) { finestra.opener = null; finestra.document.title = "Fotografia documento — Ars Liturgica"; }
    const {data,error} = await supabase.storage.from("ars-comunione-documenti")
      .createSignedUrl(percorso,90);
    if (error || !data?.signedUrl) {
      if (finestra) finestra.close();
      setMessaggio("Non è stato possibile aprire la foto: " + (error?.message || "riprova"));
      return;
    }
    if (finestra) finestra.location.replace(data.signedUrl);
    else setMessaggio("Il browser ha bloccato la nuova scheda. Consenti le finestre per questo sito e riprova.");
  }

  async function cambiaDocumento(riga, tipo, nuovoStato) {
    if (occupato) return;
    setMessaggio(""); setOccupato(`${riga.id}:${tipo}`);
    const { data, error } = await supabase.rpc("ars_comunione_segna_documento_parroco", {
      p_parrocchia_id: parrocchiaId, p_iscrizione_id: riga.id,
      p_tipo: tipo, p_stato: nuovoStato,
    });
    setOccupato("");
    if (error || !data) { setMessaggio("Documento non aggiornato: " + (error?.message || "errore")); return; }
    const aggiornati = { ...riga, documenti: [...(riga.documenti || []).filter(x => x.tipo !== tipo), data] };
    setDomande(precedenti => precedenti.map(d => d.id === riga.id ? aggiornati : d));
    if (!mancanzeDomanda(aggiornati, internoObbligatorio).tutto.length) {
      setApertaId(null);
      setMessaggio("Pratica completa: ora è consultabile nella sottocard «Archivio iscrizioni».");
    } else setMessaggio("Stato del documento aggiornato.");
  }

  function apriIntegrazione(riga) {
    setModificaId(riga.id); setCorrezioni(Object.fromEntries(CAMPI_INTEGRAZIONE.map(
      ([chiave]) => [chiave, String(riga.dati_modulo?.[chiave] || "")])));
    setMessaggio("");
  }

  async function salvaDati(riga) {
    if (occupato) return;
    const datiPatch = Object.fromEntries(Object.entries(correzioni).filter(
      ([chiave, valore]) => String(riga.dati_modulo?.[chiave] || "") !== valore
    ));
    if (!Object.keys(datiPatch).length) { setModificaId(null); return; }
    setOccupato(riga.id); setMessaggio("");
    const { data, error } = await supabase.rpc("ars_comunione_completa_dati_parroco", {
      p_parrocchia_id: parrocchiaId, p_iscrizione_id: riga.id, p_dati_patch: datiPatch,
    });
    setOccupato("");
    if (error || !data?.ok) { setMessaggio("Dati non salvati: " + (error?.message || "errore")); return; }
    const aggiornata = { ...riga, dati_modulo: data.dati_modulo };
    setDomande(prev => prev.map(x => x.id === riga.id ? aggiornata : x));
    setModificaId(null);
    if (!mancanzeDomanda(aggiornata, internoObbligatorio).tutto.length) {
      setApertaId(null);
      setMessaggio("Pratica completata. È ora nell'Archivio iscrizioni.");
    } else setMessaggio("Dati integrati nella domanda originale, senza creare duplicati.");
  }

  // Non esiste più una verifica manuale: ogni documento ricevuto aggiorna subito l'elenco.

  async function inviaSollecito(riga) {
    if (occupato) return;
    setOccupato(riga.id); setMessaggio("");
    const { data, error } = await supabase.rpc("ars_comunione_invia_sollecito_parroco", {
      p_parrocchia_id: parrocchiaId, p_iscrizione_id: riga.id,
    });
    setOccupato("");
    if (error || !data?.ok) { setMessaggio("Sollecito non inviato: " + (error?.message || "errore")); return; }
    setMessaggio("Sollecito registrato nella domanda. Non viene inviata una notifica in dashboard.");
    setAggiorna(n => n + 1);
  }

  return <section className="ars-sac-pannello ars-com-iscrizioni-pannello">
    <h3>Iscrizioni e rinnovi</h3>
    <p>Ogni domanda passa automaticamente da «Incomplete» a «Complete» quando sono presenti tutti i dati e i documenti richiesti. Non occorre approvarla o archiviare manualmente. I gruppi si formano nella card 05.</p>
    {internoObbligatorio === null && !caricamento && <p className="ars-com-errore-iscrizioni" role="alert">Impossibile leggere la regola dei certificati. Aggiorna l'elenco prima di considerare complete le domande.</p>}
    <button type="button" className="ars-sac-stampa" onClick={() => setAggiorna(v => v + 1)} disabled={caricamento}>Aggiorna elenco</button>
    <div className="ars-com-sottocard-grid" role="group" aria-label="Sezioni delle iscrizioni" style={{gridTemplateColumns:"repeat(auto-fit,minmax(210px,1fr))"}}>
      <button type="button" onClick={() => cambiaSezione("incomplete")}
        className={`ars-com-sottocard ${sezioneCard === "incomplete" ? "ars-com-sottocard-attiva" : ""}`}>
        <strong>Domande incomplete</strong><span>{incomplete.length} pratiche da completare</span>
      </button>
      <button type="button" onClick={() => cambiaSezione("archivio")}
        className={`ars-com-sottocard ${sezioneCard === "archivio" ? "ars-com-sottocard-attiva" : ""}`}>
        <strong>Archivio iscrizioni</strong><span>{complete.length} pratiche complete</span>
      </button>
      <button type="button" onClick={() => cambiaSezione("segreteria")}
        className={`ars-com-sottocard ${sezioneCard === "rinnovi" ? <RinnoviComunioneSegreteria key={parrocchiaId} parrocchiaId={parrocchiaId} revisione={aggiorna} onSalvata={iscrizioneRegistrata} onAnnulla={()=>cambiaSezione("incomplete")} /> : sezioneCard === "segreteria" ? "ars-com-sottocard-attiva" : ""}`}>
        <strong>Nuova iscrizione in segreteria</strong><span>Con account o senza account</span>
      </button>
      <button type="button" onClick={() => cambiaSezione("rinnovi")} className={`ars-com-sottocard ${sezioneCard === "rinnovi" ? "ars-com-sottocard-attiva" : ""}`}><strong>Rinnovi in segreteria</strong><span>Ragazzi già frequentanti</span></button>
    </div>
    {messaggio && <p className="ars-com-messaggio-documenti" role="status">{messaggio}</p>}
    {ricevutaSegreteria && <section className="ars-com-ricevuta-nuova" aria-label="Ricevuta iscrizione da consegnare">
      <h4>Codice ricevuta della nuova domanda</h4>
      <p>Consegnalo al genitore. È necessario per ritrovare questa domanda e consultare gli eventuali solleciti su un altro dispositivo. Non pubblicarlo in bacheca.</p>
      <input aria-label="Codice ricevuta" readOnly value={ricevutaSegreteria}
        onFocus={e => e.target.select()} />
      <button type="button" className="ars-sac-stampa" onClick={() => setRicevutaSegreteria(null)}>
        Ho annotato e consegnato il codice</button>
    </section>}
    {sezioneCard === "segreteria" ?
      <NuovaIscrizioneComunioneSegreteria key={parrocchiaId}
        parrocchiaId={parrocchiaId} nomeParrocchia={nomeParrocchia} onSalvata={iscrizioneRegistrata}
        onAnnulla={() => cambiaSezione("incomplete")} /> : <>
      <h4 className="ars-com-titolo-lista">{sezioneCard === "incomplete" ? "Domande incomplete" : "Archivio delle domande complete"}</h4>
      {sezioneCard === "incomplete" &&
        <p>Le informazioni e i documenti mancanti sono indicati in rosso.</p>}
      <div className="ars-com-filtri-iscrizioni">
        <label>Anno catechistico
          <select value={annoFiltro} onChange={e => { setAnnoFiltro(e.target.value); setPagina(1); setApertaId(null); }}>
            <option value="corrente">{annoCorrenteParrocchia ? `${annoCorrenteParrocchia} — anno corrente` : "Anno corrente"}</option>
            <option value="tutti">Tutti gli anni</option>
            {anni.filter(a => a !== annoCorrenteParrocchia).map(a => <option value={a} key={a}>{a}</option>)}
          </select>
        </label>
        <label>Cerca ragazzo o genitore
          <input type="search" value={ricerca} onChange={e => { setRicerca(e.target.value); setPagina(1); }} placeholder="Nome o cognome" />
        </label>
      </div>
      <div className="ars-com-riepilogo-iscrizioni">
        <span><strong>{filtrate.length}</strong> {sezioneCard === "incomplete" ? "domande incomplete" : "domande complete"}</span>
        <span><strong>{filtrate.filter(r => Number(r.anno_percorso) === 1).length}</strong> prime iscrizioni</span>
        <span><strong>{filtrate.filter(r => Number(r.anno_percorso) > 1).length}</strong> rinnovi</span>
      </div>
      {caricamento ? <p role="status">Caricamento iscrizioni…</p> : errore ?
        <p className="ars-com-errore-iscrizioni" role="alert">{errore}</p> :
        visualizzate.length ? <div className="ars-com-elenco-iscrizioni">
        {visualizzate.map(r => { const d = r.dati_modulo || {};
          const mancanze = mancanzeDomanda(r, internoObbligatorio);
          return <article className="ars-com-riga-iscrizione" key={r.id}>
            <div className="ars-com-anagrafica-iscrizione">
              <strong>{[d.nome, d.cognome].filter(Boolean).join(" ") || "Ragazzo"}</strong>
              <span>{r.anno_percorso}° anno · {r.anno_pastorale} · {mostraDataComunione(r.presentata_il)}</span>
              {(d.modalitaPresentazione?.startsWith("segreteria_") || d.modalitaPresentazione?.startsWith("rinnovo_segreteria_")) && <small>Registrata in segreteria</small>}
              <small>Genitore: {[d.genitore1Nome, d.genitore1Cognome].filter(Boolean).join(" ") || "—"}</small>
              {mancanze.tutto.length > 0 ?
                <div className="ars-com-mancanze" role="status">
                  <strong>Pratica incompleta</strong>
                  {mancanze.dati.length > 0 && <><p>Dati da completare:</p><ul>{mancanze.dati.map(x => <li key={x}>{x}</li>)}</ul></>}
                  {mancanze.documenti.length > 0 && <><p>Documenti ancora da consegnare:</p>
                    <ul>{mancanze.documenti.map(doc => <li key={doc.tipo}>{doc.nome}</li>)}</ul></>}
                </div> : <small className="ars-com-stato-ok">Pratica completa</small>}
            </div>
            <div className="ars-com-azioni-domanda">
              <button type="button" className="ars-sac-stampa"
                onClick={() => { setApertaId(v => v === r.id ? null : r.id); setModificaId(null); setMessaggio(""); }}>
                {apertaId === r.id ? "Chiudi" : "Apri domanda"}
              </button>
              {r.stato === "presentata" && <button type="button" className="ars-com-annulla-iscrizione"
                onClick={() => apriAnnullamento(r)} disabled={Boolean(occupato)}>
                Annulla iscrizione
              </button>}
            </div>
            {apertaId === r.id && <div className="ars-com-scheda-iscrizione">
              <DomandaComunioneDettaglio riga={r} nomeParrocchia={nomeParrocchia} attestazioneDomanda={attestazioniDomanda[r.id]} />
              {r.stato === "presentata" && <GenitoriChatCatechismo key={`${parrocchiaId}:${r.id}`} parrocchiaId={parrocchiaId} riga={r} />}
              <button type="button" className="ars-sac-stampa" disabled={Boolean(occupato)}
                onClick={() => {setModificaDomandaId(v=>v === r.id ? null:r.id);setMessaggio("");}}>
                {modificaDomandaId === r.id ? "Chiudi modifica" : "Modifica iscrizione"}
              </button>
              {modificaDomandaId === r.id && <ModificaIscrizioneComunione
                parrocchiaId={parrocchiaId} iscrizioneId={r.id} operatoreParrocchia
                onAnnulla={() => setModificaDomandaId(null)}
                onSalvata={(esito) => {
                  setModificaDomandaId(null);setAggiorna(v=>v+1);
                  setMessaggio(esito?.account_ragazzo?.account_stato === "creato" ?
                    "Modifiche salvate e account del ragazzo creato." : "Modifiche salvate nella stessa iscrizione.");
                }} />}

              {sezioneCard === "incomplete" && <>
                <div className="ars-com-gestione-documenti">
                  <h4>Certificato di Battesimo</h4>
                  <p>Se consegnato di persona, basta un clic su «Segna ricevuto». Se inviato online, è già acquisito automaticamente.</p>
                  {DOCUMENTI_COMUNIONE.map(doc => { const ricevuto = documentoRicevuto(r, doc.tipo);
                    const richiesto = necessitaCertificatoComunione(r, internoObbligatorio);
                    return <div className="ars-com-riga-documento" key={doc.tipo}>
                      <span>{doc.nome}</span>
                      <strong className={ricevuto ? "ars-com-stato-ok" : "ars-com-stato-attesa"}>
                        {ricevuto ? "Ricevuto" : richiesto ? "Da consegnare" : "Non richiesto / da chiarire"}</strong>
                      {(r.foto || []).some(f => f.tipo===doc.tipo) && <button type="button"
                        className="ars-sac-stampa" disabled={Boolean(occupato)}
                        onClick={() => apriFotoParroco(r,doc.tipo)}>Apri documento</button>}
                      {richiesto && !ricevuto && <button type="button" className="ars-sac-stampa"
                        disabled={Boolean(occupato)} onClick={() => cambiaDocumento(r, doc.tipo, "ricevuto") }>
                        {occupato === `${r.id}:${doc.tipo}` ? "Salvataggio…" : "Segna ricevuto in segreteria"}
                      </button>}
                      {internoObbligatorio === false && typeof r.dati_modulo?.battesimoInQuestaParrocchia !== "boolean" && !ricevuto &&
                        <button type="button" className="ars-sac-stampa" disabled={Boolean(occupato)}
                          onClick={() => cambiaDocumento(r,doc.tipo,"non_necessario")}>
                          Confermo: Battesimo in questa parrocchia, certificato non richiesto
                        </button>}
                    </div>;
                  })}
                </div>
                {mancanze.documenti.length > 0 && <div className="ars-com-solleciti">
                  <h4>Promemoria per il certificato mancante</h4>
                  {r.richiedente_utente_id ? <>
                    <p>Il sollecito resterà dentro la domanda del genitore, non nelle notifiche della dashboard.</p>
                    <button type="button" className="ars-sac-conferma" disabled={Boolean(occupato)}
                      onClick={() => inviaSollecito(r)}>Invia sollecito al genitore</button>
                  </> : <p>Genitore senza account collegato: contattarlo tramite i recapiti indicati nella domanda.</p>}
                  {(r.solleciti || []).length > 0 && <div className="ars-com-storico-solleciti">
                    <strong>Storico solleciti</strong>
                    {r.solleciti.map(s => <p key={s.id}>
                      {mostraDataComunione(s.creato_il, true)} · {(s.documenti_mancanti || []).join(", ")}
                    </p>)}
                  </div>}
                </div>}
              </>}
              {sezioneCard === "archivio" && <div className="ars-com-gestione-documenti">
                <h4>Documentazione disponibile</h4>
                <p>La domanda è completa. I certificati eventualmente ricevuti rimangono consultabili.</p>
                {DOCUMENTI_COMUNIONE.map(doc => <div className="ars-com-riga-documento" key={doc.tipo}>
                  <span>{doc.nome}</span>
                  <strong className="ars-com-stato-ok">{documentoRicevuto(r,doc.tipo) ? "Ricevuto" : "Non richiesto"}</strong>
                  {(r.foto || []).some(f => f.tipo===doc.tipo) && <button type="button"
                    className="ars-sac-stampa" onClick={() => apriFotoParroco(r, doc.tipo)}>Apri documento</button>}
                  {documentoRicevuto(r,doc.tipo) && <button type="button" className="ars-sac-stampa"
                    disabled={Boolean(occupato)} onClick={() => cambiaDocumento(r,doc.tipo,"da_consegnare")}>
                      Segnala documento da sostituire
                    </button>}
                </div>)}
              </div>}
              <button type="button" className="ars-sac-conferma" onClick={async () => {
                if (attestazioniDomanda[r.id]?.stato !== "pronta") {
                  const { data, error } = await supabase.rpc("ars_comunione_leggi_conferma_parroco", {
                    p_parrocchia_id: parrocchiaId, p_iscrizione_id: r.id,
                  });
                  if (error) {
                    setMessaggio("Impossibile verificare la conferma della domanda per la stampa. Riprova.");
                    return;
                  }
                  setAttestazioniDomanda(prev => ({ ...prev, [r.id]: {
                    stato: "pronta", presente: data?.presente === true,
                    firmatario: data?.firmatario || "", confermata_il: data?.confermata_il || null,
                  } }));
                }
                setStampaId(r.id);
              }}>
                {r.privacy_presa_visione_il ? "Stampa domanda" : "Stampa domanda e informativa"}</button>
            </div>}
          </article>;
        })}</div> : <p className="ars-com-vuoto-iscrizioni">Nessuna domanda per l'anno e la ricerca selezionati.</p>}
      <div className="ars-com-piede-iscrizioni ars-com-paginazione">
        <label>Domande per pagina
          <select value={limite} onChange={e => { setLimite(Number(e.target.value)); setPagina(1); }}>
            {[20,50,100].map(n => <option value={n} key={n}>{n}</option>)}
          </select>
        </label>
        <button type="button" className="ars-sac-stampa" disabled={paginaAttiva <= 1}
          onClick={() => setPagina(p => Math.max(1,p-1))}>Precedenti</button>
        <span>Pagina {paginaAttiva} di {pagine}</span>
        <button type="button" className="ars-sac-stampa" disabled={paginaAttiva >= pagine}
          onClick={() => setPagina(p => Math.min(pagine,p+1))}>Successive</button>
        <button type="button" className="ars-sac-stampa" disabled={caricamento}
          onClick={() => {setAggiorna(n=>n+1);setMessaggio("");}}>Aggiorna elenco</button>
      </div>
    </>}
    {annullamento && <dialog ref={dialogoAnnullamento} className="ars-com-dialogo-annulla"
      aria-labelledby="ars-com-annulla-titolo" onCancel={e => { e.preventDefault(); chiudiAnnullamento(); }}>
      <h3 id="ars-com-annulla-titolo">Annullamento iscrizione</h3>
      <p>Sei sicuro di voler annullare l'iscrizione di <strong>{[annullamento.dati_modulo?.nome, annullamento.dati_modulo?.cognome].filter(Boolean).join(" ") || "questo bambino"}</strong> alla Prima Comunione?</p>
      <label className="ars-com-segreteria-deleghe">Motivo dell'annullamento (facoltativo)
        <textarea rows={3} value={motivoAnnullamento} disabled={Boolean(occupato)} onChange={e => setMotivoAnnullamento(e.target.value)} />
      </label>
      <p>Le eventuali somme versate saranno gestite in «Iscrizioni annullate e rimborsi».</p>
      {erroreAnnullamento && <p role="alert" className="ars-com-errore-iscrizioni">{erroreAnnullamento}</p>}
      <div className="ars-sac-conferma-pulsanti">
        <button type="button" autoFocus className="ars-sac-stampa" disabled={Boolean(occupato)} onClick={chiudiAnnullamento}>Torna indietro</button>
        <button type="button" className="ars-com-annulla-iscrizione" disabled={Boolean(occupato)} onClick={confermaAnnullamento}>{occupato ? "Annullamento…" : "Conferma annullamento"}</button>
      </div>
    </dialog>}
    {daStampare && <div className="ars-com-solo-stampa">
      <DomandaComunioneDettaglio riga={daStampare} nomeParrocchia={nomeParrocchia} attestazioneDomanda={attestazioniDomanda[daStampare.id]} perStampa />
    </div>}
  </section>;
}


const METODI_RIMBORSO_COMUNIONE = [
  ["consegna_diretta", "Consegna diretta"], ["bonifico", "Bonifico"],
  ["paypal", "PayPal"], ["link_pagamento", "Link di pagamento"],
];
const euroComunione = (v) => new Intl.NumberFormat("it-IT", {style:"currency",currency:"EUR"}).format(Number(v || 0));
// Consultazione delle posizioni annuali: usa la contabilità esistente, senza scritture.
function SituazioneEconomicaComunione({ parrocchiaId, anno, nomeParrocchia, onGestisciPagamenti, tornaDashboard, gestioneCondivisa = false }) {
  const [riepilogo, setRiepilogo] = useState(null);
  const [caricamento, setCaricamento] = useState(true);
  const [errore, setErrore] = useState("");
  const [erroreStampa, setErroreStampa] = useState("");
  const [tentativo, setTentativo] = useState(0);
  useEffect(() => {
    let vivo = true;
    setRiepilogo(null); setCaricamento(true); setErrore(""); setErroreStampa("");
    (async () => {
      try {
        if (!parrocchiaId || !anno) throw new Error("Anno catechistico o parrocchia non disponibile.");
        const {data, error} = await supabase.rpc("ars_comunione_situazione_economica", {
          p_parrocchia_id: parrocchiaId, p_anno_pastorale: anno,
        });
        if (error) throw error;
        if (!data || !Array.isArray(data.iscritti) || data.numero_iscritti == null || data.totale_incassato == null)
          throw new Error("Riepilogo economico non disponibile.");
        if (vivo) setRiepilogo(data);
      } catch (err) {
        if (vivo) setErrore(err?.message || "Impossibile caricare la situazione economica.");
      } finally { if (vivo) setCaricamento(false); }
    })();
    return () => {vivo = false;};
  }, [parrocchiaId, anno, tentativo]);

  const nomeIscritto = r => [r.nome, r.cognome].filter(Boolean).join(" ");
  // La RPC comunica la modalità per anno pastorale nel riepilogo, non per ogni iscritto.
  const offertaLibera = riepilogo?.modalita_contribuzione === "offerta_libera";
  const quotaIscritto = r => offertaLibera ? "Offerta libera" : r.esente ? "Esente" : r.quota == null ? "Da definire" : euroComunione(r.quota);
  const residuoIscritto = r => offertaLibera ? "Non previsto" : r.residuo == null ? "—" : euroComunione(r.residuo);
  const iscritti = riepilogo?.iscritti || [];

  function stampaElenco() {
    if (!riepilogo || caricamento) return;
    setErroreStampa("");
    // Finestra di stampa isolata: nessuna informazione personale nell'URL,
    // intestazione comune con dati escapati, righe create con textContent, nessuna scrittura contabile.
    let finestra;
    try {
      finestra = window.open("about:blank", "_blank");
      if (!finestra) throw new Error("Il browser ha bloccato la stampa. Consenti le finestre per questo sito e riprova.");
      finestra.opener = null;
      const doc = finestra.document;
      doc.title = `Situazione economica Prima Comunione ${anno}`;
      doc.documentElement.lang = "it";
      const crea = (tag, testo, parent, classe) => {
        const nodo = doc.createElement(tag);
        if (testo != null) nodo.textContent = String(testo);
        if (classe) nodo.className = classe;
        parent.appendChild(nodo);
        return nodo;
      };
      const stile = crea("style", null, doc.head);
      stile.textContent = `${STILI_INTESTAZIONE_STAMPA_ARS}@page{size:A4 portrait;margin:15mm}body{margin:24px;color:#222;font:10.5pt/1.35 Arial,sans-serif}h1{font:700 17pt Georgia,serif;text-align:center;margin:0 0 9px}h2{font:700 13pt Georgia,serif;text-align:center;margin:0 0 9px}p{margin:5px 0}table{border-collapse:collapse;width:100%;margin-top:14px}th,td{padding:5px 7px;border-bottom:1px solid #bbb;text-align:left;vertical-align:top}th{border-top:1px solid #888;background:#f2f2f2;font-weight:700}th:not(:first-child),td:not(:first-child){text-align:right;white-space:nowrap}thead{display:table-header-group}tr{break-inside:avoid;page-break-inside:avoid}button{margin:18px 0;padding:8px 14px;cursor:pointer}@media print{body{margin:0}button{display:none}}`;
      const corpo = doc.body;
      corpo.replaceChildren();
      corpo.insertAdjacentHTML("afterbegin", intestazioneStampaArs(nomeParrocchia));
      crea("h1", `Prima Comunione ${anno} – Situazione economica degli iscritti`, corpo);
      crea("p", `Elenco al ${mostraDataComunione(new Date().toISOString(), true)}`, corpo);
      crea("p", `Numero iscritti: ${riepilogo.numero_iscritti}   ·   ${riepilogo.modalita_contribuzione === "offerta_libera" ? "Offerte incassate" : "Totale quote incassate"}: ${euroComunione(riepilogo.totale_incassato)}`, corpo);
      const tabella = crea("table", null, corpo);
      const testa = crea("tr", null, crea("thead", null, tabella));
      ["Nome e cognome", offertaLibera ? "Contributo" : "Quota", "Versato", offertaLibera ? "Obbligo residuo" : "Residuo"].forEach(t => crea("th", t, testa));
      const righe = crea("tbody", null, tabella);
      iscritti.forEach(r => {
        const tr = crea("tr", null, righe);
        [nomeIscritto(r), quotaIscritto(r), euroComunione(r.versato), residuoIscritto(r)].forEach(t => crea("td", t, tr));
      });
      if (!iscritti.length) crea("p", "Nessun iscritto per questo anno catechistico.", corpo);
      const pulsante = crea("button", "Stampa elenco", corpo);
      pulsante.addEventListener("click", () => finestra.print());
      finestra.focus();
      finestra.print();
    } catch (err) {
      setErroreStampa(err?.message || "Non è stato possibile avviare la stampa.");
    }
  }

  return <section className="ars-com-situazione-economica">
    <h4>Situazione economica degli iscritti</h4>
    <details className="ars-com-istruzioni-quote">
      <summary>? Come utilizzare questa pagina</summary>
      <p>Consulta i contributi registrati per ogni iscritto e per l'anno pastorale indicato.</p>
      <p>Con «Quota stabilita» leggi quota, versato e residuo. Con «Offerta libera» non esistono importi obbligatori né morosità.</p>
      <p>«Stampa elenco» prepara una copia per la parrocchia; «Gestisci i pagamenti» apre la contabilità dell'attività.</p>
    </details>
    {caricamento ? <p role="status">Caricamento situazione economica…</p> : errore ? <>
      <p className="ars-com-errore-iscrizioni" role="alert">{errore}</p>
      <button type="button" className="ars-sac-stampa" onClick={() => setTentativo(n => n + 1)}>Riprova</button>
    </> : riepilogo && <>
      <div className="ars-com-economica-indicatori">
        <div><span>Numero iscritti</span><strong>{riepilogo.numero_iscritti}</strong></div>
        <div><span>{riepilogo.modalita_contribuzione === "offerta_libera" ? "Offerte incassate" : "Totale quote incassate"}</span><strong className="ars-com-stato-ok">{euroComunione(riepilogo.totale_incassato)}</strong></div>
      </div>
      <div className="ars-com-economica-testa-elenco">
        <h5>Elenco degli iscritti</h5>
        <button type="button" className="ars-sac-stampa" onClick={stampaElenco}>Stampa elenco</button>
      </div>
      {erroreStampa && <p role="alert" className="ars-com-errore-iscrizioni">{erroreStampa}</p>}
      {iscritti.length ? <div className="ars-com-economica-scroll" tabIndex={0} role="region" aria-label="Elenco economico degli iscritti">
        <table className="ars-com-economica-tabella">
          <thead><tr><th scope="col">Nome e cognome</th><th scope="col">{offertaLibera ? "Contributo" : "Quota"}</th><th scope="col">Versato</th><th scope="col">{offertaLibera ? "Obbligo residuo" : "Residuo"}</th></tr></thead>
          <tbody>{iscritti.map(r => <tr key={r.iscrizione_id}>
            <td>{nomeIscritto(r)}</td>
            <td>{quotaIscritto(r)}</td>
            <td>{euroComunione(r.versato)}</td>
            <td className={offertaLibera || r.residuo == null ? "" : Number(r.residuo) > 0 ? "ars-com-residuo-aperto" : "ars-com-stato-ok"}>{residuoIscritto(r)}</td>
          </tr>)}</tbody>
        </table>
      </div> : <p>Nessun iscritto per questo anno catechistico.</p>}
    </>}
    {!gestioneCondivisa && <div className="ars-com-economica-collegamento">
      <p>Registra gli incassi e consulta il bilancio di <strong>«Prima Comunione {anno}»</strong> direttamente dalla gestione economica dell’attività.</p>
      <p>Gli incassi, le spese e i rimborsi di questa attività confluiscono nel bilancio generale della parrocchia.</p>
      {typeof onGestisciPagamenti === "function" ?
        <button type="button" className="ars-sac-conferma" onClick={() => onGestisciPagamenti(anno)}>Gestisci i pagamenti</button>
        : typeof tornaDashboard === "function" ?
          <button type="button" className="ars-sac-conferma" onClick={() => tornaDashboard()}>Vai alla dashboard del parroco</button>
          : null}
    </div>}
  </section>;
}

function QuoteComunioneParroco({ parrocchiaId, annoAttivo, nomeParrocchia, onGestisciPagamenti, tornaDashboard, sezioneIniziale = "quote", gestioneCondivisa = false }) {
  const [config, setConfig] = useState(null);
  const [quote, setQuote] = useState({});
  const [modalitaScelta, setModalitaScelta] = useState("quota_stabilita");
  const [motivi, setMotivi] = useState({});
  const [rimborsi, setRimborsi] = useState([]);
  const [metodi, setMetodi] = useState({});
  const [sezione, setSezione] = useState(sezioneIniziale);
  const [caricamento, setCaricamento] = useState(true);
  const [errore, setErrore] = useState("");
  const [erroreRimborsi, setErroreRimborsi] = useState("");
  const [messaggio, setMessaggio] = useState("");
  const [occupato, setOccupato] = useState("");
  const blocco = useRef(false);
  const [aggiorna, setAggiorna] = useState(0);
  const [daStampare, setDaStampare] = useState(null);
  const [documentiRecenti, setDocumentiRecenti] = useState({});
  useEffect(() => {
    let vivo = true;
    setCaricamento(true); setErrore(""); setErroreRimborsi("");
    setConfig(null); setRimborsi([]);
    (async () => {
      try {
        const {data, error} = gestioneCondivisa
          ? await supabase.rpc("ars_comunione_impostazioni_gestione", {p_parrocchia_id:parrocchiaId,p_operazione:"leggi"})
          : await supabase.from("ars_comunione_impostazioni")
          .select("anno_pastorale,durata,quota_anno_1,quota_anno_2,quota_anno_3,modalita_contribuzione")
          .eq("parrocchia_id", parrocchiaId).maybeSingle();
        if (!vivo) return;
        if (error || !data) throw error || new Error("Salva prima le impostazioni dell'anno catechistico.");
        setConfig(data);
        setModalitaScelta(data.modalita_contribuzione || "quota_stabilita");
        setQuote(Object.fromEntries([1,2,3].map(n => [n, data[`quota_anno_${n}`] == null ? "" : String(data[`quota_anno_${n}`])])));
        setMotivi({});
        if (gestioneCondivisa) return;
        const elenco = await supabase.rpc("ars_comunione_elenco_rimborsi", {p_parrocchia_id:parrocchiaId,p_anno_pastorale:data.anno_pastorale});
        if (!vivo) return;
        if (elenco.error || !Array.isArray(elenco.data)) setErroreRimborsi(elenco.error?.message || "Elenco rimborsi non disponibile.");
        else setRimborsi(elenco.data);
      } catch (err) { if (vivo) setErrore(err?.message || "Dati non disponibili."); }
      finally { if (vivo) setCaricamento(false); }
    })();
    return () => { vivo = false; };
  }, [parrocchiaId, annoAttivo, aggiorna, gestioneCondivisa]);

  async function salvaModalitaContribuzione() {
    if (blocco.current || !config ||
       modalitaScelta === (config.modalita_contribuzione || "quota_stabilita")) return;
    blocco.current = true; setOccupato("modalita"); setMessaggio("");
    try {
      const {data,error} = await supabase.rpc("ars_comunione_imposta_modalita_contribuzione", {
        p_parrocchia_id:parrocchiaId,
        p_anno_pastorale:config.anno_pastorale,
        p_modalita:modalitaScelta,
      });
      if(error || data?.ok !== true) throw error || new Error("Modalità non aggiornata.");
      setConfig(prev => ({...prev,modalita_contribuzione:modalitaScelta}));
      setMessaggio(modalitaScelta === "offerta_libera"
        ? "Offerta libera attivata. Le famiglie non hanno alcuna quota obbligatoria da saldare."
        : "Quota stabilita attivata per l’anno pastorale selezionato.");
      setAggiorna(n=>n+1);
    }catch(err){setMessaggio("Impossibile salvare la modalità: "+(err?.message||"riprova"));}
    finally{blocco.current=false;setOccupato("");}
  }

  function valoreQuota(n) {
    const s = String(quote[n] ?? "").trim().replace(",", ".");
    return /^\d+(\.\d{1,2})?$/.test(s) && Number.isFinite(Number(s)) ? Number(s) : null;
  }
  async function salvaQuota(n) {
    if (blocco.current || !config) return;
    const importo = valoreQuota(n);
    if (importo === null) {setMessaggio("Inserisci un importo valido, anche 0 se non è prevista una quota.");return;}
    blocco.current = true; setOccupato(`quota:${n}`); setMessaggio("");
    try {
      const {data,error} = await supabase.rpc("ars_comunione_imposta_quota", {
        p_parrocchia_id:parrocchiaId, p_anno_pastorale:config.anno_pastorale,
        p_anno_percorso:n, p_nuova_quota:importo, p_motivo:motivi[n]?.trim() || null,
      });
      if (error) throw error;
      if (data?.ok === false) throw new Error(data?.messaggio || "Quota non salvata.");
      setConfig(prev => ({...prev,[`quota_anno_${n}`]:importo}));
      setQuote(prev => ({...prev,[n]:String(importo)})); setMotivi(prev=>({...prev,[n]:""}));
      setMessaggio(`Quota del ${n}° anno salvata.`);
    } catch (err) {setMessaggio("Quota non salvata: " + (err?.message || "riprova"));}
    finally {blocco.current=false;setOccupato("");}
  }
  function avviaStampa(riga, documenti) {
    if (!Array.isArray(documenti) || !documenti.length) {setMessaggio("Rimborso registrato, ma il documento non è disponibile per la stampa.");return;}
    setDaStampare({riga, documenti});
  }
  useEffect(() => {
    if (!daStampare) return;
    const classe="ars-com-stampa-rimborso";
    const fine=()=>{document.body.classList.remove(classe);setDaStampare(null);};
    document.body.classList.add(classe);
    window.addEventListener("afterprint",fine);
    const timer=window.setTimeout(()=>{try{window.print();}catch{fine();setMessaggio("Stampa non avviata. Il rimborso resta registrato.");}},180);
    return ()=>{window.clearTimeout(timer);window.removeEventListener("afterprint",fine);document.body.classList.remove(classe);};
  },[daStampare]);
  async function rimborsa(riga) {
    if (blocco.current || !(Number(riga.da_restituire)>0)) return;
    blocco.current=true;setOccupato(riga.iscrizione_id);setMessaggio("");
    try {
      const {data,error}=await supabase.rpc("ars_comunione_rimborsa_iscrizione",{
        p_parrocchia_id:parrocchiaId,p_iscrizione_id:riga.iscrizione_id,
        p_metodo:metodi[riga.iscrizione_id] || "consegna_diretta",
      });
      if(error || !data?.ok) throw error || new Error("Rimborso non confermato.");
      const documenti=Array.isArray(data.documenti)?data.documenti:[];
      setDocumentiRecenti(prev=>({...prev,[riga.iscrizione_id]:documenti}));
      setRimborsi(prev=>prev.map(x=>x.iscrizione_id!==riga.iscrizione_id?x:{...x,
        totale_rimborsato:Number(x.totale_rimborsato||0)+Number(data.rimborsato_ora||0),
        da_restituire:data.da_restituire,pagamenti_in_attesa:data.pagamenti_in_attesa,
        stato_rimborso:data.pratica_conclusa?"rimborsato":"incassi_da_verificare"}));
      setMessaggio(Number(data.rimborsato_ora)>0 ? `Rimborso registrato: ${euroComunione(data.rimborsato_ora)}.` : "Nessuna nuova somma da rimborsare.");
      if (Number(data.rimborsato_ora)>0) {
        const precedenti = new Set([
          ...(documentiRecenti[riga.iscrizione_id] || []).map(d=>d.id),
          ...(riga.versamenti || []).flatMap(p=>(p.regolazioni || []).map(q=>q.documento_id).filter(Boolean)),
        ]);
        const nuovi = documenti.filter(d=>!precedenti.has(d.id));
        const somma = nuovi.reduce((tot,d)=>tot+Math.round(Number(d.importo||0)*100),0);
        if (somma === Math.round(Number(data.rimborsato_ora)*100)) avviaStampa(riga,nuovi);
        else setMessaggio("Rimborso registrato. I documenti sono disponibili con «Ristampa ricevuta».");
      }
      // Rileggi lo stato effettivo anche se un altro operatore ha già registrato il rimborso.
      setAggiorna(n=>n+1);
    }catch(err){setMessaggio("Non è stato possibile confermare il rimborso: "+(err?.message||"riprova"));}
    finally{blocco.current=false;setOccupato("");}
  }
  async function ristampa(riga) {
    if (blocco.current) return;
    // Una ristampa non deve MAI invocare una funzione che registra denaro.
    const memorizzati=documentiRecenti[riga.iscrizione_id];
    if(memorizzati?.length){avviaStampa(riga,memorizzati);return;}
    const ids=[...new Set((riga.versamenti||[]).flatMap(p=>(p.regolazioni||[]).filter(q=>q.tipo==="rimborso" && q.documento_id).map(q=>q.documento_id)))];
    if(!ids.length){setMessaggio("Nessuna ricevuta disponibile per la ristampa.");return;}
    blocco.current=true;setOccupato(`stampa:${riga.iscrizione_id}`);
    try{
      const {data,error}=await supabase.from("ars_documenti_economici")
        .select("id,anno,numero,data_documento,nominativo,causale,importo,valuta,dati_documento,tipo_documento")
        .eq("parrocchia_id",parrocchiaId).eq("tipo_documento","rimborso").in("id",ids).order("anno").order("numero");
      if(error||!Array.isArray(data)||data.length!==ids.length)throw error||new Error("Documenti non accessibili o incompleti.");
      avviaStampa(riga,data);
    }catch(err){setMessaggio("Ristampa non disponibile: "+(err?.message||"riprova"));}
    finally{blocco.current=false;setOccupato("");}
  }
  return <section className="ars-sac-pannello ars-com-quote-pannello">
    <h3>Quote e iscrizioni</h3>
    <p>Prima Comunione {config?.anno_pastorale || annoAttivo}</p>
    <div className="ars-com-sottocard-grid ars-com-quote-sottocard" role="group" aria-label="Gestione economica">
      {[["quote","Quote annuali","Definisci la quota per ogni anno"],["situazione","Situazione economica degli iscritti","Versamenti, acconti, saldi e quote da pagare"],["rimborsi","Iscrizioni annullate e rimborsi","Restituzioni e ricevute"]].filter(([id]) => !gestioneCondivisa || id !== "rimborsi").map(([id,titolo,descrizione])=><button key={id} type="button" disabled={Boolean(occupato)} className={`ars-com-sottocard ${sezione===id?"ars-com-sottocard-attiva":""}`} onClick={()=>{setSezione(id);setMessaggio("");}}><strong>{titolo}</strong><span>{descrizione}</span></button>)}
    </div>
    {messaggio&&<p role="status" className="ars-com-messaggio-documenti">{messaggio}</p>}
    {caricamento?<p role="status">Caricamento…</p>:errore?<p role="alert" className="ars-com-errore-iscrizioni">{errore}</p>:sezione==="quote"?<>
      <details className="ars-com-istruzioni-quote">
        <summary>? Come utilizzare questa pagina</summary>
        <p>Seleziona la modalità di contribuzione per l’anno pastorale visualizzato.</p>
        <p>Con «Quota stabilita» puoi definire importi differenti per anno di Catechismo. Con «Offerta libera» ogni famiglia sceglie se e quanto contribuire, senza risultare morosa.</p>
        <p>La scelta non cancella i versamenti o le ricevute già registrati.</p>
      </details>
      <fieldset className="ars-com-quota-anno" disabled={Boolean(occupato)}>
        <legend>Modalità di contribuzione</legend>
        <p className="ars-com-modalita-intro">Contributo richiesto alle famiglie</p>
        <div className="ars-com-modalita-scelte" role="radiogroup" aria-label="Contributo richiesto alle famiglie">
          <label className={`ars-com-modalita-opzione ${modalitaScelta === "quota_stabilita" ? "ars-com-modalita-selezionata" : ""}`}>
            <input type="radio" name="ars-com-modalita-contribuzione" value="quota_stabilita"
              checked={modalitaScelta === "quota_stabilita"}
              onChange={() => setModalitaScelta("quota_stabilita")} />
            <span className="ars-com-modalita-testo">
              <strong>Quota stabilita dalla parrocchia</strong>
              <small>La parrocchia definisce l'importo annuale.</small>
            </span>
          </label>
          <label className={`ars-com-modalita-opzione ${modalitaScelta === "offerta_libera" ? "ars-com-modalita-selezionata" : ""}`}>
            <input type="radio" name="ars-com-modalita-contribuzione" value="offerta_libera"
              checked={modalitaScelta === "offerta_libera"}
              onChange={() => setModalitaScelta("offerta_libera")} />
            <span className="ars-com-modalita-testo">
              <strong>Offerta libera</strong>
              <small>Ogni famiglia decide liberamente quanto versare.</small>
            </span>
          </label>
        </div>
        <p>Questa scelta riguarda la Prima Comunione dell’anno {config.anno_pastorale}.</p>
        <button type="button" className="ars-sac-conferma" onClick={salvaModalitaContribuzione}
          disabled={Boolean(occupato) || modalitaScelta === (config.modalita_contribuzione || "quota_stabilita")}>
          {occupato==="modalita" ? "Salvataggio…" : "Salva modalità"}
        </button>
      </fieldset>
      {modalitaScelta !== (config.modalita_contribuzione || "quota_stabilita") &&
        <p className="ars-com-quote-libera">La nuova scelta non è ancora attiva: premi «Salva modalità» per applicarla.</p>}
      {(config.modalita_contribuzione || "quota_stabilita") === "offerta_libera" ?
        <p className="ars-com-quote-libera">Offerta libera attiva: nessuna quota obbligatoria. Le famiglie potranno decidere autonomamente quanto versare nella sezione «Quote e pagamenti».</p>
        : Array.from({length:Number(config.durata)||2},(_,i)=>i+1).map(n=>{
        const precedente=config[`quota_anno_${n}`]; const importo=valoreQuota(n);
        const variazione=precedente!=null&&importo!==null&&Number(precedente)!==importo;
        return <fieldset className="ars-com-quota-anno" key={n} disabled={Boolean(occupato)}>
          <legend>{n}° anno del percorso</legend>
          <p>{precedente==null?"Quota da definire":`Quota attuale: ${euroComunione(precedente)}`}</p>
          <label>Quota annuale (€)<input inputMode="decimal" value={quote[n]??""} onChange={e=>setQuote(p=>({...p,[n]:e.target.value}))} placeholder="Da definire"/></label>
          {variazione&&<label>Motivo della variazione (facoltativo)<textarea rows={2} value={motivi[n]||""} onChange={e=>setMotivi(p=>({...p,[n]:e.target.value}))}/></label>}
          <button type="button" className="ars-sac-conferma" disabled={importo===null||(precedente!=null&&Number(precedente)===importo)||Boolean(occupato)} onClick={()=>salvaQuota(n)}>{occupato===`quota:${n}`?"Salvataggio…":"Salva quota"}</button>
        </fieldset>;
      })}
    </>:sezione==="situazione"?<SituazioneEconomicaComunione key={`${parrocchiaId}:${config.anno_pastorale}`}
      parrocchiaId={parrocchiaId} anno={config.anno_pastorale} nomeParrocchia={nomeParrocchia}
      onGestisciPagamenti={onGestisciPagamenti} tornaDashboard={tornaDashboard} gestioneCondivisa={gestioneCondivisa} />:<>
      <h4>Iscrizioni annullate e rimborsi</h4>
      <p>Al momento della restituzione del denaro, premi «Rimborsa e stampa ricevuta».</p>
      {erroreRimborsi?<p role="alert" className="ars-com-errore-iscrizioni">{erroreRimborsi}</p>:!rimborsi.length?<p>Nessuna iscrizione annullata per questo anno.</p>:
        [...rimborsi].sort((a,b)=>Number(Number(b.da_restituire)>0)-Number(Number(a.da_restituire)>0)).map(r=>{
          const residuo=Number(r.da_restituire||0), attesa=Number(r.pagamenti_in_attesa||0);
          return <article className="ars-com-rimborso-riga" key={r.iscrizione_id}>
            <h4>{r.nome} {r.cognome}</h4>
            <p>{r.anno_percorso}° anno · {r.anno_pastorale}{r.genitore?` · Genitore: ${r.genitore}`:""}</p>
            <p>Versato: <strong>{euroComunione(r.totale_versato)}</strong> · Rimborsato: <strong>{euroComunione(r.totale_rimborsato)}</strong></p>
            {residuo>0?<><strong className="ars-com-rimborso-importo">Da restituire: {euroComunione(residuo)}</strong>
              <label>Modalità di restituzione<select value={metodi[r.iscrizione_id]||"consegna_diretta"} disabled={Boolean(occupato)} onChange={e=>setMetodi(p=>({...p,[r.iscrizione_id]:e.target.value}))}>{METODI_RIMBORSO_COMUNIONE.map(([v,t])=><option key={v} value={v}>{t}</option>)}</select></label>
              <button type="button" className="ars-sac-conferma" disabled={Boolean(occupato)} onClick={()=>rimborsa(r)}>{occupato===r.iscrizione_id?"Registrazione…":"Rimborsa e stampa ricevuta"}</button>
            </>:attesa<=0?<p className="ars-com-stato-ok">{Number(r.totale_rimborsato)>0?"Rimborso completato":Number(r.totale_donato)>0?"Pratica regolata":"Nessun rimborso necessario"}</p>:null}
            {attesa>0&&<p className="ars-com-stato-attesa">Incassi da verificare: {euroComunione(attesa)}</p>}
            {Number(r.totale_rimborsato)>0&&<button type="button" className="ars-sac-stampa" disabled={Boolean(occupato)} onClick={()=>ristampa(r)}>Ristampa ricevuta</button>}
          </article>;
        })}
    </>}
    {erroreRimborsi&&sezione==="rimborsi"&&<button type="button" className="ars-sac-stampa" onClick={()=>setAggiorna(n=>n+1)}>Riprova</button>}
    {daStampare&&<div className="ars-com-rimborso-stampa"><RicevutaRimborsoComunione riga={daStampare.riga} documenti={daStampare.documenti}/></div>}
  </section>;
}
function RicevutaRimborsoComunione({riga,documenti}) {
  // Ogni documento conserva la propria intestazione emessa (nessuna sostituzione con dati odierni).
  return <article><style>{STILI_INTESTAZIONE_STAMPA_ARS}</style><h2>{documenti.length>1?"Prospetto delle ricevute di rimborso":"Ricevuta di rimborso"}</h2>
    <p>Prima Comunione · {riga.anno_pastorale} · {riga.nome} {riga.cognome}</p>
    {documenti.map(d=>{
      const dati=d.dati_documento||{}, h=dati.intestazione_parrocchia||{};
      const metodo=METODI_RIMBORSO_COMUNIONE.find(([v])=>v===dati.metodo_rimborso)?.[1]||dati.metodo_rimborso;
      return <section className="ars-com-documento-rimborso" key={d.id}>
        <div dangerouslySetInnerHTML={{__html:intestazioneStampaArs(h.nome || "Intestazione non disponibile nel documento storico", [
          [h.indirizzo,[h.cap,h.comune,h.provincia].filter(Boolean).join(" ")].filter(Boolean).join(" · "),
          h.diocesi ? `Diocesi: ${h.diocesi}` : "", h.codice_fiscale ? `Codice fiscale: ${h.codice_fiscale}` : "",
          [h.telefono,h.email,h.sito_web].filter(Boolean).join(" · ")
        ])}} />
        <p><strong>Documento n. {d.numero}/{d.anno}</strong> · {mostraDataComunione(d.data_documento)}</p>
        <p>Intestatario del documento: {d.nominativo||dati.genitore||"—"}</p>
        <p>Iscritto: {dati.iscritto||[riga.nome,riga.cognome].filter(Boolean).join(" ")}</p>
        <p>{d.causale||"Rimborso quota"}{metodo?` · ${metodo}`:""}</p>
        <p>Importo: <strong>{euroComunione(d.importo)}</strong></p>
      </section>;
    })}
    <h3>Totale dei rimborsi riportati: {euroComunione(documenti.reduce((s,d)=>s+Number(d.importo||0),0))}</h3>
    <p>Il sottoscritto conferma di aver ricevuto le somme sopra indicate.</p>
    <p>Nome e cognome di chi riceve: __________________________________</p>
    <p>Luogo e data: _______________________</p>
    <p>Firma del genitore o tutore: ____________________________________</p>
  </article>;
}


function SituazioneEconomicaCresima({ parrocchiaId, anno, nomeParrocchia, onGestisciPagamenti, tornaDashboard, gestioneCondivisa = false }) {
  const [riepilogo, setRiepilogo] = useState(null);
  const [caricamento, setCaricamento] = useState(true);
  const [errore, setErrore] = useState("");
  const [erroreStampa, setErroreStampa] = useState("");
  const [tentativo, setTentativo] = useState(0);
  useEffect(() => {
    let vivo = true;
    setRiepilogo(null); setCaricamento(true); setErrore(""); setErroreStampa("");
    (async () => {
      try {
        if (!parrocchiaId || !anno) throw new Error("Anno catechistico o parrocchia non disponibile.");
        const {data, error} = await supabase.rpc("ars_cresima_situazione_economica", {
          p_parrocchia_id: parrocchiaId, p_anno_pastorale: anno,
        });
        if (error) throw error;
        if (!data || !Array.isArray(data.iscritti) || data.numero_iscritti == null || data.totale_incassato == null)
          throw new Error("Riepilogo economico non disponibile.");
        if (vivo) setRiepilogo(data);
      } catch (err) {
        if (vivo) setErrore(err?.message || "Impossibile caricare la situazione economica.");
      } finally { if (vivo) setCaricamento(false); }
    })();
    return () => {vivo = false;};
  }, [parrocchiaId, anno, tentativo]);

  const nomeIscritto = r => [r.nome, r.cognome].filter(Boolean).join(" ");
  // La RPC comunica la modalità per anno pastorale nel riepilogo, non per ogni iscritto.
  const offertaLibera = riepilogo?.modalita_contribuzione === "offerta_libera";
  const quotaIscritto = r => offertaLibera ? "Offerta libera" : r.esente ? "Esente" : r.quota == null ? "Da definire" : euroComunione(r.quota);
  const residuoIscritto = r => offertaLibera ? "Non previsto" : r.residuo == null ? "—" : euroComunione(r.residuo);
  const iscritti = riepilogo?.iscritti || [];

  function stampaElenco() {
    if (!riepilogo || caricamento) return;
    setErroreStampa("");
    // Finestra di stampa isolata: nessuna informazione personale nell'URL,
    // intestazione comune con dati escapati, righe create con textContent, nessuna scrittura contabile.
    let finestra;
    try {
      finestra = window.open("about:blank", "_blank");
      if (!finestra) throw new Error("Il browser ha bloccato la stampa. Consenti le finestre per questo sito e riprova.");
      finestra.opener = null;
      const doc = finestra.document;
      doc.title = `Situazione economica Cresima ${anno}`;
      doc.documentElement.lang = "it";
      const crea = (tag, testo, parent, classe) => {
        const nodo = doc.createElement(tag);
        if (testo != null) nodo.textContent = String(testo);
        if (classe) nodo.className = classe;
        parent.appendChild(nodo);
        return nodo;
      };
      const stile = crea("style", null, doc.head);
      stile.textContent = `${STILI_INTESTAZIONE_STAMPA_ARS}@page{size:A4 portrait;margin:15mm}body{margin:24px;color:#222;font:10.5pt/1.35 Arial,sans-serif}h1{font:700 17pt Georgia,serif;text-align:center;margin:0 0 9px}h2{font:700 13pt Georgia,serif;text-align:center;margin:0 0 9px}p{margin:5px 0}table{border-collapse:collapse;width:100%;margin-top:14px}th,td{padding:5px 7px;border-bottom:1px solid #bbb;text-align:left;vertical-align:top}th{border-top:1px solid #888;background:#f2f2f2;font-weight:700}th:not(:first-child),td:not(:first-child){text-align:right;white-space:nowrap}thead{display:table-header-group}tr{break-inside:avoid;page-break-inside:avoid}button{margin:18px 0;padding:8px 14px;cursor:pointer}@media print{body{margin:0}button{display:none}}`;
      const corpo = doc.body;
      corpo.replaceChildren();
      corpo.insertAdjacentHTML("afterbegin", intestazioneStampaArs(nomeParrocchia));
      crea("h1", `Cresima ${anno} – Situazione economica degli iscritti`, corpo);
      crea("p", `Elenco al ${mostraDataComunione(new Date().toISOString(), true)}`, corpo);
      crea("p", `Numero iscritti: ${riepilogo.numero_iscritti}   ·   ${riepilogo.modalita_contribuzione === "offerta_libera" ? "Offerte incassate" : "Totale quote incassate"}: ${euroComunione(riepilogo.totale_incassato)}`, corpo);
      const tabella = crea("table", null, corpo);
      const testa = crea("tr", null, crea("thead", null, tabella));
      ["Nome e cognome", offertaLibera ? "Contributo" : "Quota", "Versato", offertaLibera ? "Obbligo residuo" : "Residuo"].forEach(t => crea("th", t, testa));
      const righe = crea("tbody", null, tabella);
      iscritti.forEach(r => {
        const tr = crea("tr", null, righe);
        [nomeIscritto(r), quotaIscritto(r), euroComunione(r.versato), residuoIscritto(r)].forEach(t => crea("td", t, tr));
      });
      if (!iscritti.length) crea("p", "Nessun iscritto per questo anno catechistico.", corpo);
      const pulsante = crea("button", "Stampa elenco", corpo);
      pulsante.addEventListener("click", () => finestra.print());
      finestra.focus();
      finestra.print();
    } catch (err) {
      setErroreStampa(err?.message || "Non è stato possibile avviare la stampa.");
    }
  }

  return <section className="ars-com-situazione-economica">
    <h4>Situazione economica degli iscritti</h4>
    <details className="ars-com-istruzioni-quote">
      <summary>? Come utilizzare questa pagina</summary>
      <p>Consulta i contributi registrati per ogni iscritto e per l'anno pastorale indicato.</p>
      <p>Con «Quota stabilita» leggi quota, versato e residuo. Con «Offerta libera» non esistono importi obbligatori né morosità.</p>
      <p>«Stampa elenco» prepara una copia per la parrocchia.</p>
    </details>
    {caricamento ? <p role="status">Caricamento situazione economica…</p> : errore ? <>
      <p className="ars-com-errore-iscrizioni" role="alert">{errore}</p>
      <button type="button" className="ars-sac-stampa" onClick={() => setTentativo(n => n + 1)}>Riprova</button>
    </> : riepilogo && <>
      <div className="ars-com-economica-indicatori">
        <div><span>Numero iscritti</span><strong>{riepilogo.numero_iscritti}</strong></div>
        <div><span>{riepilogo.modalita_contribuzione === "offerta_libera" ? "Offerte incassate" : "Totale quote incassate"}</span><strong className="ars-com-stato-ok">{euroComunione(riepilogo.totale_incassato)}</strong></div>
      </div>
      <div className="ars-com-economica-testa-elenco">
        <h5>Elenco degli iscritti</h5>
        <button type="button" className="ars-sac-stampa" onClick={stampaElenco}>Stampa elenco</button>
      </div>
      {erroreStampa && <p role="alert" className="ars-com-errore-iscrizioni">{erroreStampa}</p>}
      {iscritti.length ? <div className="ars-com-economica-scroll" tabIndex={0} role="region" aria-label="Elenco economico degli iscritti">
        <table className="ars-com-economica-tabella">
          <thead><tr><th scope="col">Nome e cognome</th><th scope="col">{offertaLibera ? "Contributo" : "Quota"}</th><th scope="col">Versato</th><th scope="col">{offertaLibera ? "Obbligo residuo" : "Residuo"}</th></tr></thead>
          <tbody>{iscritti.map(r => <tr key={r.iscrizione_id}>
            <td>{nomeIscritto(r)}</td>
            <td>{quotaIscritto(r)}</td>
            <td>{euroComunione(r.versato)}</td>
            <td className={offertaLibera || r.residuo == null ? "" : Number(r.residuo) > 0 ? "ars-com-residuo-aperto" : "ars-com-stato-ok"}>{residuoIscritto(r)}</td>
          </tr>)}</tbody>
        </table>
      </div> : <p>Nessun iscritto per questo anno catechistico.</p>}
    </>}
    {!gestioneCondivisa && <div className="ars-com-economica-collegamento">
      <p>Registra gli incassi e consulta il bilancio di <strong>«Cresima {anno}»</strong> direttamente dalla gestione economica dell’attività.</p>
      <p>Gli incassi, le spese e i rimborsi di questa attività confluiscono nel bilancio generale della parrocchia.</p>
      <p>Il collegamento diretto alla gestione dei pagamenti Cresima sarà attivato dopo l’adattamento della pagina contabile generale.</p>
    </div>}
  </section>;
}

function QuoteCresimaParroco({ parrocchiaId, annoAttivo, nomeParrocchia, onGestisciPagamenti, tornaDashboard, sezioneIniziale = "quote", gestioneCondivisa = false }) {
  const [config, setConfig] = useState(null);
  const [quote, setQuote] = useState({});
  const [modalitaScelta, setModalitaScelta] = useState("quota_stabilita");
  const [motivi, setMotivi] = useState({});
  const [rimborsi, setRimborsi] = useState([]);
  const [metodi, setMetodi] = useState({});
  const [sezione, setSezione] = useState(sezioneIniziale);
  const [caricamento, setCaricamento] = useState(true);
  const [errore, setErrore] = useState("");
  const [erroreRimborsi, setErroreRimborsi] = useState("");
  const [messaggio, setMessaggio] = useState("");
  const [occupato, setOccupato] = useState("");
  const blocco = useRef(false);
  const [aggiorna, setAggiorna] = useState(0);
  const [daStampare, setDaStampare] = useState(null);
  const [documentiRecenti, setDocumentiRecenti] = useState({});
  useEffect(() => {
    let vivo = true;
    setCaricamento(true); setErrore(""); setErroreRimborsi("");
    setConfig(null); setRimborsi([]);
    (async () => {
      try {
        const {data, error} = gestioneCondivisa
          ? await supabase.rpc("ars_cresima_impostazioni_gestione", {p_parrocchia_id:parrocchiaId,p_operazione:"leggi"})
          : await supabase.from("ars_cresima_impostazioni")
          .select("anno_pastorale,durata,quote_per_anno,modalita_contribuzione")
          .eq("parrocchia_id", parrocchiaId).maybeSingle();
        if (!vivo) return;
        if (error || !data) throw error || new Error("Salva prima le impostazioni dell'anno catechistico.");
        setConfig(data);
        setModalitaScelta(data.modalita_contribuzione || "quota_stabilita");
        setQuote(Object.fromEntries(Array.from({length:Number(data.durata)},(_,i)=>i+1).map(n => [n, data.quote_per_anno?.[n] == null ? "" : String(data.quote_per_anno[n])])));
        setMotivi({});
        if (gestioneCondivisa) return;
        const elenco = await supabase.rpc("ars_cresima_elenco_rimborsi", {p_parrocchia_id:parrocchiaId,p_anno_pastorale:data.anno_pastorale});
        if (!vivo) return;
        if (elenco.error || !Array.isArray(elenco.data)) setErroreRimborsi(elenco.error?.message || "Elenco rimborsi non disponibile.");
        else setRimborsi(elenco.data);
      } catch (err) { if (vivo) setErrore(err?.message || "Dati non disponibili."); }
      finally { if (vivo) setCaricamento(false); }
    })();
    return () => { vivo = false; };
  }, [parrocchiaId, annoAttivo, aggiorna, gestioneCondivisa]);

  async function salvaModalitaContribuzione() {
    if (blocco.current || !config ||
       modalitaScelta === (config.modalita_contribuzione || "quota_stabilita")) return;
    blocco.current = true; setOccupato("modalita"); setMessaggio("");
    try {
      const {data,error} = await supabase.rpc("ars_cresima_imposta_modalita_contribuzione", {
        p_parrocchia_id:parrocchiaId,
        p_anno_pastorale:config.anno_pastorale,
        p_modalita:modalitaScelta,
      });
      if(error || data?.ok !== true) throw error || new Error("Modalità non aggiornata.");
      setConfig(prev => ({...prev,modalita_contribuzione:modalitaScelta}));
      setMessaggio(modalitaScelta === "offerta_libera"
        ? "Offerta libera attivata. Gli iscritti e le famiglie non hanno alcuna quota obbligatoria da saldare."
        : "Quota stabilita attivata per l’anno pastorale selezionato.");
      setAggiorna(n=>n+1);
    }catch(err){setMessaggio("Impossibile salvare la modalità: "+(err?.message||"riprova"));}
    finally{blocco.current=false;setOccupato("");}
  }

  function valoreQuota(n) {
    const s = String(quote[n] ?? "").trim().replace(",", ".");
    return /^\d+(\.\d{1,2})?$/.test(s) && Number.isFinite(Number(s)) ? Number(s) : null;
  }
  async function salvaQuota(n) {
    if (blocco.current || !config) return;
    const importo = valoreQuota(n);
    if (importo === null) {setMessaggio("Inserisci un importo valido, anche 0 se non è prevista una quota.");return;}
    blocco.current = true; setOccupato(`quota:${n}`); setMessaggio("");
    try {
      const {data,error} = await supabase.rpc("ars_cresima_imposta_quota", {
        p_parrocchia_id:parrocchiaId, p_anno_pastorale:config.anno_pastorale,
        p_anno_percorso:n, p_nuova_quota:importo, p_motivo:motivi[n]?.trim() || null,
      });
      if (error) throw error;
      if (data?.ok === false) throw new Error(data?.messaggio || "Quota non salvata.");
      setConfig(prev => ({...prev,quote_per_anno:{...prev.quote_per_anno,[n]:importo}}));
      setQuote(prev => ({...prev,[n]:String(importo)})); setMotivi(prev=>({...prev,[n]:""}));
      setMessaggio(Number(config.durata)>1 ? `Quota del ${n}° anno salvata.` : "Quota del percorso salvata.");
    } catch (err) {setMessaggio("Quota non salvata: " + (err?.message || "riprova"));}
    finally {blocco.current=false;setOccupato("");}
  }
  function avviaStampa(riga, documenti) {
    if (!Array.isArray(documenti) || !documenti.length) {setMessaggio("Rimborso registrato, ma il documento non è disponibile per la stampa.");return;}
    setDaStampare({riga, documenti});
  }
  useEffect(() => {
    if (!daStampare) return;
    const classe="ars-com-stampa-rimborso";
    const fine=()=>{document.body.classList.remove(classe);setDaStampare(null);};
    document.body.classList.add(classe);
    window.addEventListener("afterprint",fine);
    const timer=window.setTimeout(()=>{try{window.print();}catch{fine();setMessaggio("Stampa non avviata. Il rimborso resta registrato.");}},180);
    return ()=>{window.clearTimeout(timer);window.removeEventListener("afterprint",fine);document.body.classList.remove(classe);};
  },[daStampare]);
  async function rimborsa(riga) {
    if (blocco.current || !(Number(riga.da_restituire)>0)) return;
    blocco.current=true;setOccupato(riga.iscrizione_id);setMessaggio("");
    try {
      const {data,error}=await supabase.rpc("ars_cresima_rimborsa_iscrizione",{
        p_parrocchia_id:parrocchiaId,p_iscrizione_id:riga.iscrizione_id,
        p_metodo:metodi[riga.iscrizione_id] || "consegna_diretta",
      });
      if(error || !data?.ok) throw error || new Error("Rimborso non confermato.");
      const documenti=Array.isArray(data.documenti)?data.documenti:[];
      setDocumentiRecenti(prev=>({...prev,[riga.iscrizione_id]:documenti}));
      setRimborsi(prev=>prev.map(x=>x.iscrizione_id!==riga.iscrizione_id?x:{...x,
        totale_rimborsato:Number(x.totale_rimborsato||0)+Number(data.rimborsato_ora||0),
        da_restituire:data.da_restituire,pagamenti_in_attesa:data.pagamenti_in_attesa,
        stato_rimborso:data.pratica_conclusa?"rimborsato":"incassi_da_verificare"}));
      setMessaggio(Number(data.rimborsato_ora)>0 ? `Rimborso registrato: ${euroComunione(data.rimborsato_ora)}.` : "Nessuna nuova somma da rimborsare.");
      if (Number(data.rimborsato_ora)>0) {
        const precedenti = new Set([
          ...(documentiRecenti[riga.iscrizione_id] || []).map(d=>d.id),
          ...(riga.versamenti || []).flatMap(p=>(p.regolazioni || []).map(q=>q.documento_id).filter(Boolean)),
        ]);
        const nuovi = documenti.filter(d=>!precedenti.has(d.id));
        const somma = nuovi.reduce((tot,d)=>tot+Math.round(Number(d.importo||0)*100),0);
        if (somma === Math.round(Number(data.rimborsato_ora)*100)) avviaStampa(riga,nuovi);
        else setMessaggio("Rimborso registrato. I documenti sono disponibili con «Ristampa ricevuta».");
      }
      // Rileggi lo stato effettivo anche se un altro operatore ha già registrato il rimborso.
      setAggiorna(n=>n+1);
    }catch(err){setMessaggio("Non è stato possibile confermare il rimborso: "+(err?.message||"riprova"));}
    finally{blocco.current=false;setOccupato("");}
  }
  async function ristampa(riga) {
    if (blocco.current) return;
    // Una ristampa non deve MAI invocare una funzione che registra denaro.
    const memorizzati=documentiRecenti[riga.iscrizione_id];
    if(memorizzati?.length){avviaStampa(riga,memorizzati);return;}
    const ids=[...new Set((riga.versamenti||[]).flatMap(p=>(p.regolazioni||[]).filter(q=>q.tipo==="rimborso" && q.documento_id).map(q=>q.documento_id)))];
    if(!ids.length){setMessaggio("Nessuna ricevuta disponibile per la ristampa.");return;}
    blocco.current=true;setOccupato(`stampa:${riga.iscrizione_id}`);
    try{
      const {data,error}=await supabase.from("ars_documenti_economici")
        .select("id,anno,numero,data_documento,nominativo,causale,importo,valuta,dati_documento,tipo_documento")
        .eq("parrocchia_id",parrocchiaId).eq("tipo_documento","rimborso").in("id",ids).order("anno").order("numero");
      if(error||!Array.isArray(data)||data.length!==ids.length)throw error||new Error("Documenti non accessibili o incompleti.");
      avviaStampa(riga,data);
    }catch(err){setMessaggio("Ristampa non disponibile: "+(err?.message||"riprova"));}
    finally{blocco.current=false;setOccupato("");}
  }
  return <section className="ars-sac-pannello ars-com-quote-pannello">
    <h3>Quote e iscrizioni</h3>
    <p>Cresima {config?.anno_pastorale || annoAttivo}</p>
    <div className="ars-com-sottocard-grid ars-com-quote-sottocard" role="group" aria-label="Gestione economica">
      {[["quote",Number(config?.durata)>1?"Quote annuali":"Quota del percorso",Number(config?.durata)>1?"Definisci la quota per ogni anno":"Definisci la contribuzione per la Cresima"],["situazione","Situazione economica degli iscritti","Versamenti, acconti, saldi e quote da pagare"],["rimborsi","Iscrizioni annullate e rimborsi","Restituzioni e ricevute"]].filter(([id]) => !gestioneCondivisa || id !== "rimborsi").map(([id,titolo,descrizione])=><button key={id} type="button" disabled={Boolean(occupato)} className={`ars-com-sottocard ${sezione===id?"ars-com-sottocard-attiva":""}`} onClick={()=>{setSezione(id);setMessaggio("");}}><strong>{titolo}</strong><span>{descrizione}</span></button>)}
    </div>
    {messaggio&&<p role="status" className="ars-com-messaggio-documenti">{messaggio}</p>}
    {caricamento?<p role="status">Caricamento…</p>:errore?<p role="alert" className="ars-com-errore-iscrizioni">{errore}</p>:sezione==="quote"?<>
      <details className="ars-com-istruzioni-quote">
        <summary>? Come utilizzare questa pagina</summary>
        <p>Seleziona la modalità di contribuzione per l’anno pastorale visualizzato.</p>
        <p>Con «Quota stabilita» puoi definire {Number(config.durata)>1?"importi differenti per anno di catechismo":"la quota del percorso"}. Con «Offerta libera» ogni iscritto o famiglia sceglie se e quanto contribuire, senza risultare morosa.</p>
        <p>La scelta non cancella i versamenti o le ricevute già registrati.</p>
      </details>
      <fieldset className="ars-com-quota-anno" disabled={Boolean(occupato)}>
        <legend>Modalità di contribuzione</legend>
        <p className="ars-com-modalita-intro">Contributo richiesto agli iscritti</p>
        <div className="ars-com-modalita-scelte" role="radiogroup" aria-label="Contributo richiesto agli iscritti">
          <label className={`ars-com-modalita-opzione ${modalitaScelta === "quota_stabilita" ? "ars-com-modalita-selezionata" : ""}`}>
            <input type="radio" name="ars-com-modalita-contribuzione" value="quota_stabilita"
              checked={modalitaScelta === "quota_stabilita"}
              onChange={() => setModalitaScelta("quota_stabilita")} />
            <span className="ars-com-modalita-testo">
              <strong>Quota stabilita dalla parrocchia</strong>
              <small>La parrocchia definisce l'importo annuale.</small>
            </span>
          </label>
          <label className={`ars-com-modalita-opzione ${modalitaScelta === "offerta_libera" ? "ars-com-modalita-selezionata" : ""}`}>
            <input type="radio" name="ars-com-modalita-contribuzione" value="offerta_libera"
              checked={modalitaScelta === "offerta_libera"}
              onChange={() => setModalitaScelta("offerta_libera")} />
            <span className="ars-com-modalita-testo">
              <strong>Offerta libera</strong>
              <small>Ogni iscritto o famiglia decide liberamente quanto versare.</small>
            </span>
          </label>
        </div>
        <p>Questa scelta riguarda la Cresima dell’anno {config.anno_pastorale}.</p>
        <button type="button" className="ars-sac-conferma" onClick={salvaModalitaContribuzione}
          disabled={Boolean(occupato) || modalitaScelta === (config.modalita_contribuzione || "quota_stabilita")}>
          {occupato==="modalita" ? "Salvataggio…" : "Salva modalità"}
        </button>
      </fieldset>
      {modalitaScelta !== (config.modalita_contribuzione || "quota_stabilita") &&
        <p className="ars-com-quote-libera">La nuova scelta non è ancora attiva: premi «Salva modalità» per applicarla.</p>}
      {(config.modalita_contribuzione || "quota_stabilita") === "offerta_libera" ?
        <p className="ars-com-quote-libera">Offerta libera attiva: nessuna quota obbligatoria. Gli iscritti e le famiglie potranno decidere autonomamente quanto versare nella sezione «Quote e pagamenti».</p>
        : Array.from({length:Number(config.durata)||1},(_,i)=>i+1).map(n=>{
        const precedente=config.quote_per_anno?.[n]; const importo=valoreQuota(n);
        const variazione=precedente!=null&&importo!==null&&Number(precedente)!==importo;
        return <fieldset className="ars-com-quota-anno" key={n} disabled={Boolean(occupato)}>
          <legend>{Number(config.durata)>1?`${n}° anno del percorso`:"Quota del percorso"}</legend>
          <p>{precedente==null?"Quota da definire":`Quota attuale: ${euroComunione(precedente)}`}</p>
          <label>{Number(config.durata)>1?"Quota annuale (€)":"Quota (€)"}<input inputMode="decimal" value={quote[n]??""} onChange={e=>setQuote(p=>({...p,[n]:e.target.value}))} placeholder="Da definire"/></label>
          {variazione&&<label>Motivo della variazione (facoltativo)<textarea rows={2} value={motivi[n]||""} onChange={e=>setMotivi(p=>({...p,[n]:e.target.value}))}/></label>}
          <button type="button" className="ars-sac-conferma" disabled={importo===null||(precedente!=null&&Number(precedente)===importo)||Boolean(occupato)} onClick={()=>salvaQuota(n)}>{occupato===`quota:${n}`?"Salvataggio…":"Salva quota"}</button>
        </fieldset>;
      })}
    </>:sezione==="situazione"?<SituazioneEconomicaCresima key={`${parrocchiaId}:${config.anno_pastorale}`}
      parrocchiaId={parrocchiaId} anno={config.anno_pastorale} nomeParrocchia={nomeParrocchia}
      onGestisciPagamenti={onGestisciPagamenti} tornaDashboard={tornaDashboard} gestioneCondivisa={gestioneCondivisa} />:<>
      <h4>Iscrizioni annullate e rimborsi</h4>
      <p>Al momento della restituzione del denaro, premi «Rimborsa e stampa ricevuta».</p>
      {erroreRimborsi?<p role="alert" className="ars-com-errore-iscrizioni">{erroreRimborsi}</p>:!rimborsi.length?<p>Nessuna iscrizione annullata per questo anno.</p>:
        [...rimborsi].sort((a,b)=>Number(Number(b.da_restituire)>0)-Number(Number(a.da_restituire)>0)).map(r=>{
          const residuo=Number(r.da_restituire||0), attesa=Number(r.pagamenti_in_attesa||0);
          return <article className="ars-com-rimborso-riga" key={r.iscrizione_id}>
            <h4>{r.nome} {r.cognome}</h4>
            <p>{Number(config.durata)>1?`${r.anno_percorso}° anno · `:""}{r.anno_pastorale}{r.genitore?` · Richiedente: ${r.genitore}`:""}</p>
            <p>Versato: <strong>{euroComunione(r.totale_versato)}</strong> · Rimborsato: <strong>{euroComunione(r.totale_rimborsato)}</strong></p>
            {residuo>0?<><strong className="ars-com-rimborso-importo">Da restituire: {euroComunione(residuo)}</strong>
              <label>Modalità di restituzione<select value={metodi[r.iscrizione_id]||"consegna_diretta"} disabled={Boolean(occupato)} onChange={e=>setMetodi(p=>({...p,[r.iscrizione_id]:e.target.value}))}>{METODI_RIMBORSO_COMUNIONE.map(([v,t])=><option key={v} value={v}>{t}</option>)}</select></label>
              <button type="button" className="ars-sac-conferma" disabled={Boolean(occupato)} onClick={()=>rimborsa(r)}>{occupato===r.iscrizione_id?"Registrazione…":"Rimborsa e stampa ricevuta"}</button>
            </>:attesa<=0?<p className="ars-com-stato-ok">{Number(r.totale_rimborsato)>0?"Rimborso completato":Number(r.totale_donato)>0?"Pratica regolata":"Nessun rimborso necessario"}</p>:null}
            {attesa>0&&<p className="ars-com-stato-attesa">Incassi da verificare: {euroComunione(attesa)}</p>}
            {Number(r.totale_rimborsato)>0&&<button type="button" className="ars-sac-stampa" disabled={Boolean(occupato)} onClick={()=>ristampa(r)}>Ristampa ricevuta</button>}
          </article>;
        })}
    </>}
    {erroreRimborsi&&sezione==="rimborsi"&&<button type="button" className="ars-sac-stampa" onClick={()=>setAggiorna(n=>n+1)}>Riprova</button>}
    {daStampare&&<div className="ars-com-rimborso-stampa"><RicevutaRimborsoCresima riga={daStampare.riga} documenti={daStampare.documenti}/></div>}
  </section>;
}
function RicevutaRimborsoCresima({riga,documenti}) {
  // Ogni documento conserva la propria intestazione emessa (nessuna sostituzione con dati odierni).
  return <article><style>{STILI_INTESTAZIONE_STAMPA_ARS}</style><h2>{documenti.length>1?"Prospetto delle ricevute di rimborso":"Ricevuta di rimborso"}</h2>
    <p>Cresima · {riga.anno_pastorale} · {riga.nome} {riga.cognome}</p>
    {documenti.map(d=>{
      const dati=d.dati_documento||{}, h=dati.intestazione_parrocchia||{};
      const metodo=METODI_RIMBORSO_COMUNIONE.find(([v])=>v===dati.metodo_rimborso)?.[1]||dati.metodo_rimborso;
      return <section className="ars-com-documento-rimborso" key={d.id}>
        <div dangerouslySetInnerHTML={{__html:intestazioneStampaArs(h.nome || "Intestazione non disponibile nel documento storico", [
          [h.indirizzo,[h.cap,h.comune,h.provincia].filter(Boolean).join(" ")].filter(Boolean).join(" · "),
          h.diocesi ? `Diocesi: ${h.diocesi}` : "", h.codice_fiscale ? `Codice fiscale: ${h.codice_fiscale}` : "",
          [h.telefono,h.email,h.sito_web].filter(Boolean).join(" · ")
        ])}} />
        <p><strong>Documento n. {d.numero}/{d.anno}</strong> · {mostraDataComunione(d.data_documento)}</p>
        <p>Intestatario del documento: {d.nominativo||dati.genitore||"—"}</p>
        <p>Iscritto: {dati.iscritto||[riga.nome,riga.cognome].filter(Boolean).join(" ")}</p>
        <p>{d.causale||"Rimborso quota"}{metodo?` · ${metodo}`:""}</p>
        <p>Importo: <strong>{euroComunione(d.importo)}</strong></p>
      </section>;
    })}
    <h3>Totale dei rimborsi riportati: {euroComunione(documenti.reduce((s,d)=>s+Number(d.importo||0),0))}</h3>
    <p>Il sottoscritto conferma di aver ricevuto le somme sopra indicate.</p>
    <p>Nome e cognome di chi riceve: __________________________________</p>
    <p>Luogo e data: _______________________</p>
    <p>Firma di chi riceve: ____________________________________</p>
  </article>;
}


// La fabbrica delle idee e i sondaggi usano le stesse RPC per parroco e fedeli.
// Le adesioni sono solo positive: nessun voto "No" e nessuna nuova procedura di accesso.
function BachecaIdeeComunione({ gruppo, parrocchiaId = null, utenteId = null, gestore = false }) {
  const [dati, setDati] = useState(null);
  const [errore, setErrore] = useState("");
  const [avviso, setAvviso] = useState("");
  const [occupato, setOccupato] = useState(false);
  const [nuova, setNuova] = useState(false);
  const [titolo, setTitolo] = useState("");
  const [descrizione, setDescrizione] = useState("");
  const [destinatari, setDestinatari] = useState("ragazzi");
  const [perRagazzo, setPerRagazzo] = useState({});
  const [ricarica, setRicarica] = useState(0);
  const blocco = useRef(false);
  const parametri = {
    p_gruppo_id: gruppo.gruppo_id,
    ...(gestore ? {} : { p_parrocchia_id: parrocchiaId, p_utente_id: utenteId })
  };
  useEffect(() => {
    let attivo = true;
    setDati(null);
    setErrore("");
    (async () => {
      try {
        const { data, error } = await supabase.rpc("ars_comunione_idee_elenco", parametri);
        if (error) throw error;
        if (attivo) setDati(data);
      } catch (e) {
        if (attivo) setErrore(e.message || "Non è stato possibile caricare le iniziative.");
      }
    })();
    return () => { attivo = false; };
  }, [gruppo.gruppo_id, gruppo.gruppo_annuale_id, parrocchiaId, utenteId, gestore, ricarica]);

  async function operazione(nome, args, dopo) {
    if (blocco.current) return;
    blocco.current = true;
    setOccupato(true);
    setErrore("");
    setAvviso("");
    try {
      const { error } = await supabase.rpc(nome, { ...parametri, ...args });
      if (error) throw error;
      dopo?.();
      setRicarica(n => n + 1);
    } catch (e) {
      setErrore(e.message || "Operazione non riuscita.");
    } finally {
      blocco.current = false;
      setOccupato(false);
    }
  }

  async function crea(e) {
    e.preventDefault();
    const tipo = gestore ? "sondaggio" : "idea";
    if (titolo.trim().length < 3) return;
    await operazione("ars_comunione_idee_crea", {
      p_tipo: tipo,
      p_titolo: titolo.trim(),
      p_descrizione: descrizione.trim(),
      p_destinatari: gestore ? destinatari : "ragazzi"
    }, () => {
      setTitolo("");
      setDescrizione("");
      setNuova(false);
      setAvviso(tipo === "sondaggio" ? "Sondaggio pubblicato." : "La tua idea è stata pubblicata! 🌈");
    });
  }

  const opzioni = Array.isArray(dati?.opzioni_ragazzi) ? dati.opzioni_ragazzi : [];
  const iniziative = Array.isArray(dati?.iniziative) ? dati.iniziative : [];
  const puoProporre = !gestore && dati?.ruolo === "ragazzo" && dati?.fabbrica_aperta;
  const raggruppa = (tipo) => iniziative.filter(i => i.tipo === tipo);
  function renderIniziativa(item) {
    const adesioni = Array.isArray(item.adesioni) ? item.adesioni : [];
    const ragazzi = item.destinatari === "ragazzi";
    const soggetto = ragazzi
      ? (opzioni.length === 1 ? opzioni[0].bambino_id : perRagazzo[item.id] || "")
      : utenteId;
    const soggettoId = ragazzi ? (soggetto ? `ragazzo:${soggetto}` : "") : (utenteId ? `adulto:${utenteId}` : "");
    const aderito = !!soggettoId && adesioni.some(x => x.soggetto_id === soggettoId);
    const puoRispondere = !gestore && !item.chiusa &&
      (ragazzi ? !!soggetto : dati?.ruolo === "genitore");
    return <article className={`ars-idee-proposta ars-idee-proposta--${item.tipo}`} key={item.id}>
      <div className="ars-idee-proposta-capo">
        <span aria-hidden="true">{item.tipo === "idea" ? "💡" : "📋"}</span>
        <div>
          <strong>{item.titolo}</strong>
          <small>{item.tipo === "idea" ? `Proposta di ${item.proponente || "un ragazzo"}`
            : `Sondaggio del parroco · ${ragazzi ? "Ragazzi" : "Genitori e tutori"}`}</small>
        </div>
      </div>
      {item.descrizione && <p className="ars-idee-descrizione">{item.descrizione}</p>}
      {!gestore && ragazzi && opzioni.length > 1 && <label className="ars-idee-scelta">
        Per chi rispondi?
        <select value={perRagazzo[item.id] || ""} onChange={e => setPerRagazzo(v => ({ ...v, [item.id]: e.target.value }))}>
          <option value="">Seleziona il ragazzo</option>
          {opzioni.map(b => <option key={b.bambino_id} value={b.bambino_id}>{b.nome}</option>)}
        </select>
      </label>}
      <div className="ars-idee-adesioni">
        {!gestore && (ragazzi ? opzioni.length > 0 : dati?.ruolo === "genitore") && <button
          type="button" disabled={occupato || !puoRispondere}
          className={`ars-idee-aderisci ${aderito ? "ars-idee-aderisci--attivo" : ""}`}
          onClick={() => operazione("ars_comunione_idee_adesione", {
            p_idea_id: item.id,
            p_aderisco: !aderito,
            p_bambino_id: ragazzi ? soggetto : null
          })}>
          {aderito ? "✓ Hai aderito · ritira" : "❤️ Sì, ci sarò!"}
        </button>}
        <details className="ars-idee-nomi">
          <summary>👥 {adesioni.length} {adesioni.length === 1 ? "adesione" : "adesioni"} ▾</summary>
          <div className="ars-idee-nomi-lista">
            {adesioni.length ? adesioni.map((a, index) => <div key={`${a.soggetto_id}-${index}`}>{a.nome}</div>)
              : <span>Non ci sono ancora adesioni.</span>}
          </div>
        </details>
      </div>
      {item.chiusa && <small>Adesioni chiuse</small>}
    </article>;
  }
  return <div className="ars-idee-sezione">
    <div className="ars-idee-intestazione">
      <div className="ars-idee-arcobaleno" aria-hidden="true">🌈 ✨ 💡</div>
      <h4>Attività e idee · {gruppo.nome}</h4>
      <p>Qui le idee possono diventare occasioni per stare insieme!</p>
    </div>
    <details className="ars-idee-guida">
      <summary>Come utilizzare questa pagina</summary>
      {gestore ? <p>Scrivi un sondaggio e scegli se rivolgerlo ai ragazzi o ai genitori. Ogni persona può aderire con «Sì, ci sarò!». Apri il numero delle adesioni per leggere i nomi. Puoi anche vedere le proposte dei ragazzi e sospenderne temporaneamente l'invio.</p>
        : <p>Leggi i sondaggi e le proposte del gruppo. Per partecipare premi «Sì, ci sarò!». Puoi ritirare l'adesione fino alla chiusura. Se hai più figli, seleziona prima il ragazzo interessato. Se sei un ragazzo, puoi proporre una nuova idea!</p>}
    </details>
    {gestore && dati && <div className="ars-idee-gestione">
      <button type="button" disabled={occupato} className="ars-idee-pulsante"
        onClick={() => { setNuova(v => !v); setTitolo(""); setDescrizione(""); }}>📋 {nuova ? "Chiudi modulo sondaggio" : "Crea un sondaggio"}</button>
      <button type="button" disabled={occupato} className="ars-idee-pulsante ars-idee-pulsante--secondario"
        onClick={() => operazione("ars_comunione_idee_apertura", { p_aperta: !dati.fabbrica_aperta })}>
        {dati.fabbrica_aperta ? "Sospendi nuove idee" : "Riapri la fabbrica delle idee"}
      </button>
    </div>}
    {puoProporre && <button type="button" disabled={occupato} className="ars-idee-pulsante"
      onClick={() => { setNuova(v => !v); setTitolo(""); setDescrizione(""); }}>
      {nuova ? "Chiudi modulo" : "🌟 Proponi un'idea"}
    </button>}
    {!gestore && dati && dati.ruolo === "ragazzo" && !dati.fabbrica_aperta &&
      <p className="ars-idee-avviso">La fabbrica delle idee è temporaneamente chiusa. Puoi leggere le proposte già pubblicate.</p>}
    {nuova && (gestore || puoProporre) && <form className="ars-idee-modulo" onSubmit={crea}>
      <label>{gestore ? "Domanda del sondaggio" : "Come si chiama la tua idea?"}
        <input value={titolo} maxLength={180} minLength={3} required disabled={occupato}
          onChange={e => setTitolo(e.target.value)} placeholder={gestore ? "Parteciperai alla visita di domenica?" : "Una festa dei compleanni! 🎂"} />
      </label>
      <label>{gestore ? "Dettagli (facoltativi)" : "Raccontaci la tua proposta"}
        <textarea value={descrizione} maxLength={2000} rows={3} disabled={occupato}
          onChange={e => setDescrizione(e.target.value)} placeholder="Scrivi qui qualche dettaglio…" />
      </label>
      {gestore && <label>Il sondaggio è rivolto a
        <select value={destinatari} disabled={occupato} onChange={e => setDestinatari(e.target.value)}>
          <option value="ragazzi">Ragazzi (adesione per ciascun figlio)</option>
          <option value="genitori">Genitori e tutori (adesione personale)</option>
        </select>
      </label>}
      <button type="submit" className="ars-idee-pulsante" disabled={occupato || titolo.trim().length < 3}>
        {gestore ? "Pubblica sondaggio" : "Invia la tua idea"}
      </button>
    </form>}
    {errore && <p className="ars-idee-errore" role="alert">{errore}</p>}
    {avviso && <p className="ars-idee-avviso" role="status">{avviso}</p>}
    {!dati && !errore && <p>Caricamento delle iniziative…</p>}
    {dati && <>
      <div className="ars-idee-aggiorna"><button type="button" disabled={occupato}
        onClick={() => setRicarica(n => n + 1)}>Aggiorna le adesioni</button></div>
      <section className="ars-idee-blocco">
        <h5>📋 Sondaggi del parroco</h5>
        {raggruppa("sondaggio").length ? raggruppa("sondaggio").map(renderIniziativa)
          : <p>Non ci sono ancora sondaggi per questo gruppo.</p>}
      </section>
      <section className="ars-idee-blocco">
        <h5>🌈 La fabbrica delle idee</h5>
        <p className="ars-idee-sottotitolo">Gite, giochi, feste, compleanni, piccole grandi idee: ogni proposta conta!</p>
        {raggruppa("idea").length ? raggruppa("idea").map(renderIniziativa)
          : <p>Ancora nessuna proposta. La prossima bella idea potrebbe essere la tua!</p>}
      </section>
    </>}
  </div>;
}


function AttivitaCatechismoParroco({ parrocchiaId, annoPastorale, durata }) {
  const [gestioneAttivita, setGestioneAttivita] = useState(null);
  const [gruppi, setGruppi] = useState([]);
  const [gruppoId, setGruppoId] = useState("");
  const [errore, setErrore] = useState("");
  const [carica, setCarica] = useState(true);
  useEffect(() => {
    let attivo = true;
    setGruppi([]); setCarica(true); setErrore("");
    (async () => {
      try {
        const risposta = await Promise.all(
          Array.from({ length: Number(durata) || 2 }, (_, i) =>
            supabase.rpc("ars_comunione_quadro_gruppi", {
              p_parrocchia_id: parrocchiaId,
              p_anno_pastorale: annoPastorale,
              p_anno_percorso: i + 1
            })
          )
        );
        const erroreRisposta = risposta.find(r => r.error)?.error;
        if (erroreRisposta) throw erroreRisposta;
        const elenco = risposta.flatMap(r => r.data?.gruppi || []);
        if (attivo) {
          setGruppi(elenco);
          setGruppoId(corrente => elenco.some(g => g.gruppo_annuale_id === corrente)
            ? corrente : (elenco[0]?.gruppo_annuale_id || ""));
        }
      } catch (e) { if (attivo) setErrore(e.message || "Impossibile leggere i gruppi."); }
      finally { if (attivo) setCarica(false); }
    })();
    return () => { attivo = false; };
  }, [parrocchiaId, annoPastorale, durata]);
  const gruppo = gruppi.find(g => g.gruppo_annuale_id === gruppoId);
  if (gestioneAttivita) return <AttivitaGruppiParroco
    parrocchiaId={parrocchiaId}
    tornaDashboard={() => setGestioneAttivita(null)}
    modalitaCatechismo
    gruppiCatechismo={gruppi}
    annoCatechismo={annoPastorale}
    avvioNuova={gestioneAttivita === "nuova"}
  />;
  return <section className="ars-sac-dettaglio">
    <h3>Attività del catechismo</h3>
    <p>Scegli un gruppo per consultare le idee dei ragazzi e pubblicare un sondaggio con adesione «Sì, ci sarò!».</p>
    <p>Le attività organizzate qui restano riservate ai gruppi selezionati; iscrizioni, quote, pagamenti e bilancini seguono la stessa gestione economica delle altre attività.</p>
    <button type="button" className="ars-idee-pulsante" disabled={carica || !gruppi.length}
      onClick={() => setGestioneAttivita("nuova")}>+ Nuova attività</button>{" "}
    <button type="button" className="ars-idee-pulsante ars-idee-pulsante--secondario"
      disabled={carica || !gruppi.length} onClick={() => setGestioneAttivita("elenco")}>Gestisci attività</button>
    {carica && <p>Caricamento dei gruppi…</p>}
    {errore && <p role="alert">{errore}</p>}
    {!carica && !errore && !gruppi.length && <p>Non ci sono ancora gruppi assegnati per questo anno pastorale.</p>}
    {!!gruppi.length && <label className="ars-idee-scelta">Gruppo di catechismo
      <select value={gruppoId} onChange={e => setGruppoId(e.target.value)}>
        {gruppi.map(g => <option key={g.gruppo_annuale_id} value={g.gruppo_annuale_id}>
          {g.nome} · {g.anno_percorso}° anno
        </option>)}
      </select>
    </label>}
    {gruppo && <BachecaIdeeComunione key={gruppo.gruppo_annuale_id}
      gruppo={gruppo} gestore />}
  </section>;
}

// CARD 04 — Catechisti: gli stessi collegamenti usati dalla Card 05.
function CatechistiComunioneParroco({ parrocchiaId, annoPastorale, gestioneCondivisa = false }) {
  const [condivisioni, setCondivisioni] = useState(null);
  const [erroreCondivisione, setErroreCondivisione] = useState("");
  const [salvaCondivisione, setSalvaCondivisione] = useState(false);
  const bloccoCondivisione = useRef(false);
  useEffect(() => {
    let vivo = true;
    setCondivisioni(null); setErroreCondivisione("");
    if (gestioneCondivisa || !parrocchiaId) return;
    (async () => {
      try {
        const {data,error} = await supabase.rpc("ars_comunione_condivisioni_elenco", {p_parrocchia_id:parrocchiaId});
        if(error || !Array.isArray(data)) throw error || new Error("Elenco non disponibile.");
        if(vivo) setCondivisioni(Object.fromEntries(data.map(x=>[x.persona_parrocchia_id,x.gestione_condivisa===true])));
      } catch(e) {if(vivo) setErroreCondivisione(e.message || "Impossibile leggere le autorizzazioni.");}
    })();
    return () => {vivo=false;};
  }, [parrocchiaId, gestioneCondivisa]);
  async function cambiaCondivisione(id, consentito) {
    if(gestioneCondivisa || condivisioni===null || bloccoCondivisione.current) return;
    bloccoCondivisione.current=true; setSalvaCondivisione(true); setErroreCondivisione("");
    try {
      const {data,error}=await supabase.rpc("ars_comunione_condividi_gestione", {p_parrocchia_id:parrocchiaId,p_persona_parrocchia_id:id,p_consentito:consentito});
      if(error || !data?.ok) throw error || new Error("Operazione non confermata.");
      setCondivisioni(v=>({...v,[id]:data.gestione_condivisa===true}));
    } catch(e) {setErroreCondivisione(e.message || "Operazione non riuscita.");}
    finally {bloccoCondivisione.current=false;setSalvaCondivisione(false);}
  }
  const [quadro, setQuadro] = useState(null);
  const [persone, setPersone] = useState([]);
  const [selezionato, setSelezionato] = useState("");
  const [gruppiScelti, setGruppiScelti] = useState([]);
  const [ricerca, setRicerca] = useState("");
  const [ricercaPersona, setRicercaPersona] = useState("");
  const [mostraAggiunta, setMostraAggiunta] = useState(false);
  const [ricarica, setRicarica] = useState(0);
  const [caricamento, setCaricamento] = useState(true);
  const [occupato, setOccupato] = useState(false);
  const [errore, setErrore] = useState("");
  const [avviso, setAvviso] = useState("");
  const salvataggioInCorso = useRef(false);

  useEffect(() => {
    let attivo = true;
    setCaricamento(true); setErrore("");
    (async () => {
      try {
        if (!parrocchiaId || !annoPastorale) throw new Error("Configura prima l'anno catechistico.");
        const [elenco, anagrafica] = await Promise.all([
          supabase.rpc("ars_comunione_catechisti_quadro", {
            p_parrocchia_id: parrocchiaId, p_anno_pastorale: annoPastorale
          }),
          supabase.rpc("ars_comunione_persone_per_gruppi", {
            p_parrocchia_id: parrocchiaId, p_ricerca: ""
          })
        ]);
        if (elenco.error) throw elenco.error;
        if (anagrafica.error) throw anagrafica.error;
        if (!attivo) return;
        const dati = elenco.data || {};
        const catechisti = Array.isArray(dati.catechisti) ? dati.catechisti : [];
        setQuadro({
          catechisti,
          gruppi: Array.isArray(dati.gruppi) ? dati.gruppi : []
        });
        setPersone(Array.isArray(anagrafica.data) ? anagrafica.data : []);
        setSelezionato(id => id && (catechisti.some(p => p.persona_parrocchia_id === id) ||
          (Array.isArray(anagrafica.data) && anagrafica.data.some(p => p.persona_parrocchia_id === id)))
          ? id : (catechisti[0]?.persona_parrocchia_id || ""));
      } catch (err) {
        if (attivo) { setErrore(err?.message || "Impossibile caricare i catechisti."); setQuadro(null); }
      } finally { if (attivo) setCaricamento(false); }
    })();
    return () => { attivo = false; };
  }, [parrocchiaId, annoPastorale, ricarica]);

  const catechisti = quadro?.catechisti || [];
  const gruppi = quadro?.gruppi || [];
  const persona = catechisti.find(p => p.persona_parrocchia_id === selezionato) ||
    persone.find(p => p.persona_parrocchia_id === selezionato);
  const gruppiPrecedenti = (catechisti.find(p => p.persona_parrocchia_id === selezionato)?.gruppi || [])
    .map(g => g.gruppo_annuale_id);
  const firmaGruppi = ids => [...new Set(ids)].sort().join("|");
  const modificato = firmaGruppi(gruppiPrecedenti) !== firmaGruppi(gruppiScelti);
  const nomeCompleto = p => [p?.cognome, p?.nome].filter(Boolean).join(" ");
  const normalizza = testo => String(testo || "").toLocaleLowerCase("it-IT");
  const filtrati = catechisti.filter(p => normalizza(nomeCompleto(p)).includes(normalizza(ricerca.trim())));
  const idsCatechisti = new Set(catechisti.map(p => p.persona_parrocchia_id));
  // La disponibilità arriva dalla pagina fedele «Il tuo posto nella Comunità».
  // Una disponibilità NON è una nomina e non crea automaticamente un incarico.
  const disponibiliComunita = persone.filter(p => p.disponibilita_catechismo === true &&
    !idsCatechisti.has(p.persona_parrocchia_id));
  const candidati = persone.filter(p => !idsCatechisti.has(p.persona_parrocchia_id) &&
    p.disponibilita_catechismo !== true &&
    normalizza(nomeCompleto(p)).includes(normalizza(ricercaPersona.trim()))).slice(0, 35);
  function scegliPersona(id) {
    setSelezionato(id);
    setMostraAggiunta(false);
    setAvviso(""); setErrore("");
  }

  useEffect(() => {
    const presenti = quadro?.catechisti?.find(p => p.persona_parrocchia_id === selezionato)?.gruppi || [];
    setGruppiScelti(presenti.map(g => g.gruppo_annuale_id));
  }, [quadro, selezionato]);

  async function salva(evento) {
    evento.preventDefault();
    if (salvataggioInCorso.current || !persona || !modificato) return;
    salvataggioInCorso.current = true;
    setOccupato(true); setErrore(""); setAvviso("");
    try {
      const { data, error } = await supabase.rpc("ars_comunione_catechisti_salva_gruppi", {
        p_parrocchia_id: parrocchiaId,
        p_persona_parrocchia_id: selezionato,
        p_anno_pastorale: annoPastorale,
        p_gruppi_precedenti: gruppiPrecedenti,
        p_gruppi_nuovi: gruppiScelti
      });
      if (error) throw error;
      if (!data?.ok) throw new Error("Il salvataggio non è stato confermato.");
      setAvviso("Assegnazioni di " + nomeCompleto(persona) + " salvate. La Card 05 mostrerà gli stessi gruppi.");
      setMostraAggiunta(false);
      setRicercaPersona("");
      setRicarica(v => v + 1);
    } catch (err) {
      setErrore(err?.message || "Impossibile salvare. Aggiorna la pagina e riprova.");
    } finally { salvataggioInCorso.current = false; setOccupato(false); }
  }

  return <section className="ars-sac-pannello ars-com-catechisti" aria-label="Gestione catechisti">
    <h3>Catechisti</h3>
    <p>Consulta i catechisti già incaricati e le persone disponibili per il catechismo nella Comunità.
      Scegli chi seguirà uno o più gruppi: le assegnazioni sono condivise con la Card 05.</p>
    <details className="ars-com-cat-guida"><summary>Come utilizzare questa pagina</summary>
      <p>Le persone che hanno scelto «Catechismo» nella pagina «Il tuo posto nella Comunità»
        compaiono sotto «Disponibilità dalla Comunità». La disponibilità non assegna un incarico.
        Scegli una persona, seleziona uno o più gruppi e premi «Salva assegnazioni».
        Puoi scegliere anche altre persone della parrocchia e affidare più catechisti allo stesso gruppo.</p>
      {!gestioneCondivisa && <>
        <p><strong>Come condividere la gestione della Prima Comunione</strong></p>
        <p>Seleziona un catechista di tua fiducia e premi «Condividi la gestione della Prima Comunione».</p>
        <p>Nella sua area personale, dentro Sacramenti → Prima Comunione, comparirà la card «Gestione Prima Comunione». Da quel momento il catechista potrà collaborare con te in tutte le attività di preparazione, organizzazione e celebrazione delle Prime Comunioni: iscrizioni, rinnovi, quote e pagamenti, catechisti, gruppi, incontri, presenze e celebrazioni. Potrà consultare, inserire e modificare i dati utilizzando le tue stesse funzioni, senza dover chiedere ogni volta il tuo intervento.</p>
        <p>Puoi scegliere di condividere la gestione della Prima Comunione con un solo catechista, ad esempio il coordinatore del catechismo, oppure con più catechisti di tua fiducia. Sei tu a decidere con chi condividere il lavoro e puoi modificare la tua scelta in qualsiasi momento.</p>
        <p>Tutti lavorerete sugli stessi dati della parrocchia: le modifiche saranno visibili anche a te e agli altri catechisti autorizzati.</p>
        <p>Per interrompere la collaborazione, seleziona il catechista e premi «Revoca la condivisione della gestione». La card gestionale non sarà più disponibile per lui; potrà continuare normalmente le sue attività di catechista. Il lavoro già svolto rimarrà nella parrocchia.</p>
        <p><strong>Ricorda:</strong> questa autorizzazione attribuisce pieni poteri operativi nella gestione della Prima Comunione. Affidala soltanto a persone di fiducia. La scelta di autorizzare o revocare resta riservata alla gestione della parrocchia.</p>
      </>}
    </details>
    <div className="ars-com-cat-intestazione">
      <strong>Anno pastorale {annoPastorale || "—"}</strong>
      <button type="button" className="ars-sac-stampa" disabled={occupato || caricamento}
        onClick={() => { setAvviso(""); setRicarica(v => v + 1); }}>Aggiorna elenco</button>
    </div>
    {caricamento && <p role="status">Caricamento dei catechisti…</p>}
    {errore && <p className="ars-com-cat-errore" role="alert">{errore}</p>}
    {avviso && <p className="ars-com-cat-successo" role="status">{avviso}</p>}
    {quadro && <div className="ars-com-cat-colonne">
      <aside className="ars-com-cat-elenco" aria-label="Elenco catechisti">
        <label className="ars-com-cat-campo">Cerca catechista
          <input type="search" value={ricerca} onChange={e => setRicerca(e.target.value)}
            placeholder="Nome o cognome" disabled={occupato} />
        </label>
        <div className="ars-com-cat-persone">
          {filtrati.map(p => <button type="button" key={p.persona_parrocchia_id}
            disabled={occupato} className={selezionato === p.persona_parrocchia_id ? "ars-com-cat-persona ars-com-cat-persona-attiva" : "ars-com-cat-persona"}
            onClick={() => { setSelezionato(p.persona_parrocchia_id); setAvviso(""); setErrore(""); }}>
            <strong>{nomeCompleto(p)}</strong>
            <small>{(p.gruppi || []).length} {(p.gruppi || []).length === 1 ? "gruppo assegnato" : "gruppi assegnati"}</small>
          </button>)}
          {!filtrati.length && <p>{ricerca ? "Nessun nominativo trovato." : "Nessun catechista ancora incaricato."}</p>}
        </div>
        <section aria-label="Disponibilità dalla Comunità"
          style={{borderTop:"1px solid #dfebe5", marginTop:18, paddingTop:16}}>
          <h4 style={{fontSize:"1.08rem",margin:"0 0 6px"}}>Disponibilità dalla Comunità</h4>
          <p style={{fontSize:"0.93rem",margin:"0 0 12px"}}>
            Persone che hanno scelto «Catechismo» in «Il tuo posto nella Comunità».
          </p>
          {disponibiliComunita.length ? <div className="ars-com-cat-risultati">
            {disponibiliComunita.map(p => <button type="button" key={p.persona_parrocchia_id}
              disabled={occupato} onClick={() => scegliPersona(p.persona_parrocchia_id)}>
              {nomeCompleto(p)}{selezionato === p.persona_parrocchia_id ? " · Selezionato" : ""}
            </button>)}
          </div> : <p style={{fontSize:"0.92rem"}}>Nessuna disponibilità per il catechismo registrata al momento.</p>}
        </section>
        <button type="button" className="ars-com-cat-aggiungi" disabled={occupato}
          onClick={() => { setMostraAggiunta(v => !v); setRicercaPersona(""); }}>
          {mostraAggiunta ? "Chiudi ricerca" : "Cerca un'altra persona"}
        </button>
        {mostraAggiunta && <div className="ars-com-cat-candidati">
          <label className="ars-com-cat-campo">Altre persone della parrocchia
            <input type="search" value={ricercaPersona} onChange={e => setRicercaPersona(e.target.value)}
              placeholder="Nome o cognome" disabled={occupato} />
          </label>
          <div className="ars-com-cat-risultati">
            {candidati.map(p => <button type="button" key={p.persona_parrocchia_id}
              disabled={occupato} onClick={() => scegliPersona(p.persona_parrocchia_id)}>
              {nomeCompleto(p)}</button>)}
            {!candidati.length && <p>Nessun altro nominativo trovato.</p>}
          </div>
          {persone.length - disponibiliComunita.length - catechisti.length > 35 && !ricercaPersona.trim() &&
            <small>Per trovare altri nominativi, scrivi nella ricerca.</small>}
        </div>}
      </aside>
      <div className="ars-com-cat-dettaglio">
        {persona ? <form onSubmit={salva}>
          <h4>{nomeCompleto(persona)}</h4>
          {!gestioneCondivisa && idsCatechisti.has(selezionato) && <div style={{border:"1px solid #d6c6a0",borderRadius:12,padding:14,margin:"12px 0"}}>
            <p>Autorizza il catechista a collaborare con te in tutte le attività di preparazione, organizzazione e celebrazione delle Prime Comunioni.</p>
            {condivisioni!==null && <>
              <p role="status"><strong>{condivisioni[selezionato] ? "Gestione condivisa attiva" : "Gestione condivisa non attiva"}</strong></p>
              <button type="button" className={condivisioni[selezionato]?"ars-sac-stampa":"ars-sac-conferma"} disabled={salvaCondivisione || occupato} onClick={()=>cambiaCondivisione(selezionato,!condivisioni[selezionato])}>{salvaCondivisione ? "Salvataggio…" : condivisioni[selezionato] ? "Revoca la condivisione della gestione" : "Condividi la gestione della Prima Comunione"}</button>
            </>}
            {condivisioni===null && !erroreCondivisione && <p>Caricamento della condivisione…</p>}
            {erroreCondivisione && <p role="alert" className="ars-com-cat-errore">{erroreCondivisione}</p>}
          </div>}
          <p>Seleziona i gruppi affidati a questo catechista.</p>
          {!gruppi.length ? <p>Non sono ancora stati creati gruppi per questo anno pastorale. Puoi crearli nella Card 05.</p> :
            [...new Set(gruppi.map(g => g.anno_percorso))].sort((a,b) => a-b).map(anno =>
              <fieldset key={anno} disabled={occupato}>
                <legend>{anno}° anno del percorso</legend>
                {gruppi.filter(g => g.anno_percorso === anno).map(g => <label key={g.gruppo_annuale_id}
                  className="ars-com-cat-spunta">
                  <input type="checkbox" checked={gruppiScelti.includes(g.gruppo_annuale_id)}
                    onChange={e => setGruppiScelti(v => e.target.checked
                      ? [...v, g.gruppo_annuale_id] : v.filter(id => id !== g.gruppo_annuale_id))} />
                  <span>{g.nome}</span>
                </label>)}
              </fieldset>)}
          <p className="ars-com-cat-contatore">{gruppiScelti.length} {gruppiScelti.length === 1 ? "gruppo selezionato" : "gruppi selezionati"}</p>
          <div className="ars-sac-azioni">
            <button type="submit" className="ars-sac-conferma" disabled={!modificato || occupato || !gruppi.length}>
              {occupato ? "Salvataggio…" : "Salva assegnazioni"}
            </button>
            <button type="button" className="ars-sac-stampa" disabled={!modificato || occupato}
              onClick={() => setGruppiScelti(gruppiPrecedenti)}>Annulla modifiche</button>
          </div>
        </form> : <p>Seleziona un catechista incaricato, una disponibilità dalla Comunità oppure un'altra persona.</p>}
      </div>
    </div>}
  </section>;
}

function GruppiChatComunione({ parrocchiaId, annoPastorale, durata }) {
  const [anno, setAnno] = useState(1);
  const [quadro, setQuadro] = useState(null);
  const [errore, setErrore] = useState("");
  const [aperto, setAperto] = useState(null);
  const [ricarica, setRicarica] = useState(0);
  const [gruppoDaRinominare, setGruppoDaRinominare] = useState(null);
  const [nomeGruppo, setNomeGruppo] = useState("");
  const [modificaCatechisti, setModificaCatechisti] = useState(null);
  const [catechistiScelti, setCatechistiScelti] = useState([]);
  const [personeCatechisti, setPersoneCatechisti] = useState([]);
  const [ricercaCatechisti, setRicercaCatechisti] = useState("");
  const [erroreCatechisti, setErroreCatechisti] = useState("");
  const [caricaCatechisti, setCaricaCatechisti] = useState(false);

  useEffect(() => {
    let corrente = true;
    setQuadro(null);
    setErrore("");
    async function carica() {
      try {
        const parametri = {
          p_parrocchia_id: parrocchiaId, p_anno_pastorale: annoPastorale, p_anno_percorso: anno
        };
        const [quadroRisposta, propostaRisposta] = await Promise.all([
          supabase.rpc("ars_comunione_quadro_gruppi", parametri),
          supabase.rpc("ars_comunione_proponi_gruppi", { ...parametri, p_ragazzi_per_gruppo: 2147483647 })
        ]);
        if (quadroRisposta.error) throw quadroRisposta.error;
        if (propostaRisposta.error) throw propostaRisposta.error;
        const data = quadroRisposta.data;
        const disponibili = (propostaRisposta.data?.gruppi || []).flatMap(g => g.ragazzi || []);
        const presenti = new Set((data?.ragazzi || []).map(r => r.iscrizione_id));
        const daAggiungere = disponibili
          .filter(r => !presenti.has(r.iscrizione_id))
          .map(r => ({ ...r, gruppo_annuale_id: null, nome_gruppo: null }));
        if (corrente) setQuadro({
          ...data,
          totale_da_assegnare: disponibili.length,
          ragazzi: [...(data?.ragazzi || []), ...daAggiungere]
        });
      } catch (e) {
        if (corrente) setErrore(e.message || "Impossibile caricare i gruppi.");
      }
    }
    if (parrocchiaId && annoPastorale) carica();
    return () => { corrente = false; };
  }, [anno, annoPastorale, parrocchiaId, ricarica]);

  const [massimo, setMassimo] = useState("");
  const [catechisti, setCatechisti] = useState("");
  const disponibili = Number(quadro?.totale_da_assegnare || 0);
  const capienza = Number(massimo);
  const educatori = Number(catechisti);
  const gruppiPrevisti = Number.isInteger(capienza) && capienza > 0 && capienza <= 2147483647
    ? Math.ceil(disponibili / capienza) : 0;
  const conteggioValido = catechisti !== "" && Number.isSafeInteger(educatori) && educatori >= 0;
  const taglio = gruppiPrevisti ? Math.floor(disponibili / gruppiPrevisti) : 0;
  const grandi = gruppiPrevisti ? disponibili % gruppiPrevisti : 0;
  function descrivi(numero, dimensione) {
    return numero + (numero === 1 ? " gruppo da " : " gruppi da ") + dimensione +
      (dimensione === 1 ? " ragazzo" : " ragazzi");
  }
  const [selezione, setSelezione] = useState([]);
  const [destinazione, setDestinazione] = useState("");
  const [avviso, setAvviso] = useState("");
  const [occupato, setOccupato] = useState(false);
  const operazione = useRef(false);

  async function aggiornaGruppi(genera) {
    if (operazione.current) return;
    operazione.current = true;
    setOccupato(true);
    setAvviso("");
    try {
      const base = { p_parrocchia_id: parrocchiaId, p_anno_pastorale: annoPastorale, p_anno_percorso: anno };
      const risposta = genera
        ? await supabase.rpc("ars_comunione_genera_gruppi", { ...base, p_massimo: Number(massimo) })
        : await supabase.rpc("ars_comunione_assegna_ragazzi", {
            ...base, p_gruppo_destinazione: destinazione === "liberi" ? null : destinazione,
            p_selezione: quadro.ragazzi.filter(r => selezione.includes(r.iscrizione_id)).map(r => ({
              iscrizione_id: r.iscrizione_id, gruppo_annuale_id: r.gruppo_annuale_id
            }))
          });
      if (risposta.error) throw risposta.error;
      setAvviso(genera ? "Gruppi creati: " + risposta.data.numero_gruppi : "Assegnazioni aggiornate.");
    } catch (e) {
      setAvviso(e.message || "Operazione non riuscita. Controlla l’elenco aggiornato.");
    } finally {
      operazione.current = false; setOccupato(false);
      setSelezione([]); setDestinazione(""); setQuadro(null); setRicarica(n => n + 1);
    }
  }

  function iniziaRinomina(gruppo) {
    setGruppoDaRinominare(gruppo.gruppo_annuale_id);
    setNomeGruppo(gruppo.nome || "");
    setAvviso("");
  }

  function annullaRinomina() {
    setGruppoDaRinominare(null);
    setNomeGruppo("");
  }

  async function rinominaGruppo(evento, gruppo) {
    evento.preventDefault();
    const nome = nomeGruppo.trim();
    if (!nome || occupato || operazione.current) return;
    operazione.current = true;
    setOccupato(true);
    setAvviso("");
    try {
      const { data, error } = await supabase.rpc("ars_comunione_rinomina_gruppo", {
        p_parrocchia_id: parrocchiaId,
        p_gruppo_annuale_id: gruppo.gruppo_annuale_id,
        p_nuovo_nome: nome
      });
      if (error) throw error;
      if (!data?.ok) throw new Error("Il nome del gruppo non è stato aggiornato.");
      annullaRinomina();
      setAvviso("Nome del gruppo aggiornato: " + data.nome);
      setQuadro(null);
      setRicarica(n => n + 1);
    } catch (e) {
      setAvviso(e.message || "Impossibile rinominare il gruppo.");
    } finally {
      operazione.current = false;
      setOccupato(false);
    }
  }

  function annullaModificaCatechisti() {
    setModificaCatechisti(null);
    setCatechistiScelti([]);
    setRicercaCatechisti("");
    setErroreCatechisti("");
  }

  async function apriModificaCatechisti(gruppo) {
    if (occupato || caricaCatechisti) return;
    if (modificaCatechisti === gruppo.gruppo_annuale_id) { annullaModificaCatechisti(); return; }
    setCaricaCatechisti(true);
    setErroreCatechisti("");
    try {
      const {data, error} = await supabase.rpc("ars_comunione_persone_per_gruppi", {
        p_parrocchia_id: parrocchiaId, p_ricerca: ""
      });
      if (error) throw error;
      setPersoneCatechisti(Array.isArray(data) ? data : []);
      setCatechistiScelti((gruppo.catechisti || []).map(p => p.persona_parrocchia_id));
      setRicercaCatechisti("");
      setModificaCatechisti(gruppo.gruppo_annuale_id);
    } catch (err) { setErroreCatechisti(err?.message || "Impossibile leggere le persone."); }
    finally { setCaricaCatechisti(false); }
  }

  async function salvaCatechistiGruppo(evento, gruppo) {
    evento.preventDefault();
    if (occupato || operazione.current) return;
    operazione.current = true;
    setOccupato(true); setErroreCatechisti(""); setAvviso("");
    try {
      const {data, error} = await supabase.rpc("ars_comunione_modifica_gruppo", {
        p_parrocchia_id: parrocchiaId,
        p_gruppo_annuale_id: gruppo.gruppo_annuale_id,
        p_nome_precedente: gruppo.nome,
        p_catechisti_precedenti: (gruppo.catechisti || []).map(p => p.persona_parrocchia_id),
        p_nome: gruppo.nome,
        p_catechisti: catechistiScelti
      });
      if (error) throw error;
      if (!data?.ok) throw new Error("Salvataggio non confermato.");
      setAvviso("Catechisti del gruppo aggiornati. Troverai le stesse assegnazioni nella Card 04.");
      annullaModificaCatechisti();
      setQuadro(null);
      setRicarica(v => v + 1);
    } catch (err) { setErroreCatechisti(err?.message || "Impossibile salvare i catechisti."); }
    finally { operazione.current = false; setOccupato(false); }
  }

  if (aperto) return <ChatGruppoComunione key={aperto.gruppo_annuale_id} gruppo={aperto} parrocchiaId={parrocchiaId}
    indietro={() => { setAperto(null); setRicarica(n => n + 1); }} />;

  return <section className="ars-sac-dettaglio ars-gruppi-chat">
    <h3>Gruppi di catechismo e chat</h3>
    <p><strong>Ogni gruppo di catechismo ha una propria chat.</strong> Ragazzi, genitori, catechisti e sacerdoti comunicano con i partecipanti del proprio gruppo. Per entrare nella conversazione, apri il gruppo desiderato.</p>
    <details><summary>Come utilizzare questa pagina</summary>
      <p>Scegli l’anno e indica i catechisti disponibili e il massimo di ragazzi per gruppo. Controlla la proposta prima di salvare. Usa «Rinomina gruppo» per dare a un gruppo un nome personalizzato senza cambiare iscritti o messaggi della chat. Per cambiare le assegnazioni, seleziona i ragazzi e il gruppo di destinazione. I ragazzi con domanda presentata possono essere inseriti nei gruppi anche se mancano documenti: la segreteria continuerà a seguirli nella Card 03.</p>
    </details>
    <label>Anno di percorso <select disabled={occupato} value={anno} onChange={e => {
      setSelezione([]); setAvviso(""); setCatechisti(""); setMassimo(""); setDestinazione(""); annullaRinomina(); annullaModificaCatechisti(); setQuadro(null); setAnno(Number(e.target.value));
    }}>{[1, 2, 3].filter(n => n <= Number(durata)).map(n =>
      <option key={n} value={n}>{n}° anno</option>)}</select></label>
    {avviso && <p role="status">{avviso}</p>}
    {caricaCatechisti && <p role="status">Caricamento dei nominativi…</p>}
    {erroreCatechisti && modificaCatechisti === null && <p role="alert">{erroreCatechisti}</p>}
    {quadro && <form onSubmit={e => { e.preventDefault(); aggiornaGruppi(true); }}>
      <p>{quadro.totale_da_assegnare} ragazzi con domanda presentata da assegnare (anche con documenti da completare).</p>
      <label>Catechisti disponibili per questi ragazzi <input type="number" min="0" step="1" required
        value={catechisti} disabled={occupato} onChange={e => setCatechisti(e.target.value)} /></label>
      <label>Numero massimo di ragazzi per gruppo <input type="number" min="1" max="2147483647" step="1"
        required value={massimo} disabled={occupato} onChange={e => setMassimo(e.target.value)} /></label>
      {gruppiPrevisti > 0 && <div aria-live="polite">
        <p><strong>Distribuzione proposta</strong><br />
          {[grandi > 0 && descrivi(grandi, taglio + 1), descrivi(gruppiPrevisti - grandi, taglio)].filter(Boolean).join(" e ")}.
        </p>
        {conteggioValido && <p>{educatori === 0
          ? "Non hai indicato catechisti disponibili. Puoi comunque salvare i gruppi."
          : educatori < gruppiPrevisti
          ? "Per coprire tutti i gruppi, almeno un catechista dovrà seguirne più di uno. Per avere un solo gruppo per catechista, imposta il massimo ad almeno " + Math.ceil(disponibili / educatori) + " ragazzi."
          : "I catechisti disponibili bastano per affidare ogni gruppo a una persona diversa."}</p>}
      </div>}
      <button type="submit" disabled={occupato || !gruppiPrevisti || !conteggioValido}>
        {gruppiPrevisti === 1 ? "Salva il gruppo" : gruppiPrevisti ? "Salva i " + gruppiPrevisti + " gruppi" : "Salva gruppi"}
      </button>
    </form>}
    {errore ? <p role="alert">{errore} <button onClick={() => setRicarica(n => n + 1)}>Riprova</button></p>
      : !quadro ? <p>Caricamento gruppi…</p>
      : !quadro.gruppi.length ? <p>Nessun gruppo per questo anno di percorso.</p>
      : quadro.gruppi.map(g => <article key={g.gruppo_annuale_id}>
        <h4>{g.nome}</h4><p>Ragazzi assegnati: {g.numero_ragazzi}</p>
        <p className="ars-gruppi-cat-nomi"><strong>Catechisti: </strong>
          {(g.catechisti || []).length
            ? g.catechisti.map(c => [c.nome, c.cognome].filter(Boolean).join(" ")).join(", ")
            : "Da assegnare"}</p>
        <div className="ars-sac-azioni">
          <button type="button" disabled={occupato} onClick={() => setAperto(g)}>Apri chat</button>
          <button type="button" className="ars-sac-stampa" disabled={occupato}
            onClick={() => gruppoDaRinominare === g.gruppo_annuale_id ? annullaRinomina() : iniziaRinomina(g)}>
            {gruppoDaRinominare === g.gruppo_annuale_id ? "Chiudi modifica nome" : "Rinomina gruppo"}
          </button>
          <button type="button" className="ars-sac-stampa" disabled={occupato || caricaCatechisti}
            onClick={() => apriModificaCatechisti(g)}>
            {modificaCatechisti === g.gruppo_annuale_id ? "Chiudi catechisti" : "Gestisci catechisti"}
          </button>
        </div>
        {modificaCatechisti === g.gruppo_annuale_id && <form
          onSubmit={e => salvaCatechistiGruppo(e, g)} className="ars-com-cat-gruppo-form">
          <p>Seleziona i catechisti di questo gruppo. Le assegnazioni saranno visibili anche nella Card 04.</p>
          <label className="ars-com-cat-campo">Cerca tra le persone della parrocchia
            <input type="search" value={ricercaCatechisti} disabled={occupato}
              onChange={e => setRicercaCatechisti(e.target.value)} placeholder="Nome o cognome" />
          </label>
          <div className="ars-com-cat-scelte-gruppo">
            {personeCatechisti.filter(p => catechistiScelti.includes(p.persona_parrocchia_id) ||
              [p.nome,p.cognome].join(" ").toLocaleLowerCase("it-IT").includes(ricercaCatechisti.trim().toLocaleLowerCase("it-IT")) ||
              [p.cognome,p.nome].join(" ").toLocaleLowerCase("it-IT").includes(ricercaCatechisti.trim().toLocaleLowerCase("it-IT")))
              .slice(0, ricercaCatechisti.trim() ? 80 : 35).map(p => <label key={p.persona_parrocchia_id}
                className="ars-com-cat-spunta">
                <input type="checkbox" disabled={occupato}
                  checked={catechistiScelti.includes(p.persona_parrocchia_id)}
                  onChange={e => setCatechistiScelti(ids => e.target.checked
                    ? [...ids, p.persona_parrocchia_id] : ids.filter(id => id !== p.persona_parrocchia_id))} />
                <span>{p.cognome} {p.nome}</span>
              </label>)}
          </div>
          {personeCatechisti.length > 35 && !ricercaCatechisti.trim() && <small>Per altri nominativi usa la ricerca.</small>}
          <p>{catechistiScelti.length} selezionati</p>
          {erroreCatechisti && <p role="alert" className="ars-com-cat-errore">{erroreCatechisti}</p>}
          <div className="ars-sac-azioni">
            <button type="submit" className="ars-sac-conferma" disabled={occupato ||
              [...catechistiScelti].sort().join("|") ===
              (g.catechisti || []).map(p => p.persona_parrocchia_id).sort().join("|")}>
              {occupato ? "Salvataggio…" : "Salva catechisti"}
            </button>
            <button type="button" className="ars-sac-stampa" disabled={occupato}
              onClick={annullaModificaCatechisti}>Annulla</button>
          </div>
        </form>}
        {gruppoDaRinominare === g.gruppo_annuale_id && <form
          onSubmit={e => rinominaGruppo(e, g)} className="ars-sac-form">
          <label>Nuovo nome del gruppo
            <input type="text" required value={nomeGruppo} disabled={occupato}
              onChange={e => setNomeGruppo(e.target.value)} />
          </label>
          <div className="ars-sac-azioni">
            <button type="submit" className="ars-sac-conferma"
              disabled={occupato || !nomeGruppo.trim() || nomeGruppo.trim() === g.nome}>
              {occupato ? "Salvataggio…" : "Salva nome"}
            </button>
            <button type="button" disabled={occupato} onClick={annullaRinomina}>Annulla</button>
          </div>
        </form>}
      </article>)}
    {quadro?.gruppi.length > 0 && quadro.ragazzi.length > 0 && <details>
      <summary>Modifica assegnazioni</summary>
      <fieldset disabled={occupato}><legend>Seleziona i ragazzi da spostare</legend>
        {quadro.ragazzi.map(r => <label key={r.iscrizione_id} style={{display:"block", textAlign:"left"}}>
          <input type="checkbox" checked={selezione.includes(r.iscrizione_id)} onChange={e =>
            setSelezione(e.target.checked ? [...selezione, r.iscrizione_id] : selezione.filter(id => id !== r.iscrizione_id))} />
          {" "}{r.cognome} {r.nome} · {r.nome_gruppo || "Da assegnare"}
        </label>)}
        <label>Destinazione <select value={destinazione} onChange={e => setDestinazione(e.target.value)}>
          <option value="">Scegli la destinazione</option>
          {quadro.gruppi.map(g => <option key={g.gruppo_annuale_id} value={g.gruppo_annuale_id}>{g.nome}</option>)}
          <option value="liberi">Da assegnare</option>
        </select></label>
        <button disabled={!selezione.length || !destinazione} onClick={() => aggiornaGruppi(false)}>Sposta selezionati</button>
      </fieldset>
    </details>}
  </section>;
}


// Presentazione della chat: il ruolo proviene dal database quando disponibile.
// Se la risposta RPC non include ancora il ruolo, manteniamo una tonalità neutra:
// non attribuiamo mai a un partecipante un ruolo per supposizione.
function arsChatRuolo(messaggio, ruoloProfilo = "") {
  const valore = String(
    messaggio?.mittente_ruolo || messaggio?.autore_ruolo || messaggio?.ruolo_autore ||
    messaggio?.ruolo || (messaggio?.mio ? ruoloProfilo : "") || ""
  ).trim().toLowerCase();
  if (valore === "parroco") return "parroco";
  if (/(viceparroco|sacerdot|catechist|presbiter)/.test(valore)) return "operatori";
  if (/(ragazz|bambin|minore)/.test(valore)) return "ragazzi";
  if (/(genitor|tutor|familiare)/.test(valore)) return "genitori";
  return "neutro";
}

function arsChatNome(messaggio, ruoloProfilo = "") {
  if (messaggio?.mio) return "Tu";
  const nome = messaggio?.mittente_nome || messaggio?.autore_nome ||
    messaggio?.nome_autore || messaggio?.autore_nome_completo ||
    messaggio?.nome_visualizzato || "";
  const pulito = String(nome).trim();
  if (pulito) return pulito;
  const ruolo = arsChatRuolo(messaggio, ruoloProfilo);
  return ({ parroco: "Parroco", operatori: "Operatore del catechismo",
    ragazzi: "Ragazzo", genitori: "Genitore" })[ruolo] || "Membro del gruppo";
}

function arsChatOra(valore) {
  const data = new Date(valore);
  return Number.isNaN(data.getTime()) ? "" : data.toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" });
}


// Rubrica del catechismo: legge soltanto i nominativi autorizzati dall'RPC.
// La ricerca include il collegamento reciproco tra genitori e figli.
const ARS_CHAT_CATEGORIE = [
  { ruolo: "parroco", titolo: "Parroco" },
  { ruolo: "viceparroco", titolo: "Viceparroco" },
  { ruolo: "sacerdote", titolo: "Sacerdoti" },
  { ruolo: "catechista", titolo: "Catechisti" },
  { ruolo: "ragazzo", titolo: "Ragazzi" },
  { ruolo: "genitore", titolo: "Genitori e tutori" },
];

function arsChatNormalizza(testo) {
  return String(testo || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("it-IT").trim();
}

function RubricaChatComunione({ partecipanti, ricerca, onRicerca, onChiudi, caricamento, errore, scrivibili=[], onScrivi }) {
  useEffect(() => {
    function chiudiConEsc(evento) { if (evento.key === "Escape") onChiudi(); }
    document.addEventListener("keydown", chiudiConEsc);
    return () => document.removeEventListener("keydown", chiudiConEsc);
  }, [onChiudi]);

  const filtro = arsChatNormalizza(ricerca);
  const elenco = Array.isArray(partecipanti) ? partecipanti : [];
  const gruppi = ARS_CHAT_CATEGORIE.map(cat => ({
    ...cat,
    voci: elenco.filter(voce => {
      if (voce?.ruolo !== cat.ruolo) return false;
      if (!filtro) return true;
      const nomiCollegati = [...(Array.isArray(voce.genitori) ? voce.genitori : []),
        ...(Array.isArray(voce.figli) ? voce.figli : [])];
      return arsChatNormalizza(voce.nome).includes(filtro) ||
        nomiCollegati.some(persona => arsChatNormalizza(persona?.nome).includes(filtro));
    }),
  }));
  const risultati = gruppi.reduce((somma, cat) => somma + cat.voci.length, 0);

  return <div className="ars-chat-rubrica-sfondo" role="presentation"
    onMouseDown={evento => { if (evento.target === evento.currentTarget) onChiudi(); }}>
    <section className="ars-chat-rubrica-finestra" role="dialog" aria-modal="true"
      aria-label="Partecipanti del gruppo">
      <div className="ars-chat-rubrica-testata">
        <div><strong>Partecipanti del gruppo</strong>
          <small>{caricamento ? "Caricamento..." : `${elenco.length} nominativi`}</small>
        </div>
        <button type="button" className="ars-chat-rubrica-chiudi"
          aria-label="Chiudi partecipanti" onClick={onChiudi}>✕</button>
      </div>
      <label className="ars-chat-rubrica-ricerca">Cerca per nome del partecipante o di un familiare
        <input type="search" value={ricerca} onChange={e => onRicerca(e.target.value)}
          placeholder="Es. Genoveffa o Maria Rossi" autoFocus />
      </label>
      {errore && <p className="ars-chat-rubrica-errore" role="alert">{errore}</p>}
      {caricamento && <p role="status">Caricamento dei partecipanti...</p>}
      {!caricamento && !errore && risultati === 0 &&
        <p className="ars-chat-rubrica-vuota">Nessun partecipante corrisponde alla ricerca.</p>}
      {!caricamento && !errore && <div className="ars-chat-rubrica-elenco">
        {gruppi.map(cat => <details key={cat.ruolo} className="ars-chat-rubrica-gruppo"
          open={filtro ? true : undefined}>
          <summary>{cat.titolo} <span className="ars-chat-rubrica-numero">{cat.voci.length}</span></summary>
          {cat.voci.length === 0 &&
            <p className="ars-chat-rubrica-vuota">Nessun nominativo</p>}
          {cat.voci.map(persona => {
            const parenti = Array.isArray(persona.genitori) ? persona.genitori : [];
            const figli = Array.isArray(persona.figli) ? persona.figli : [];
            return <div className="ars-chat-rubrica-persona" key={persona.id}>
              <div className="ars-chat-rubrica-identita">
                <strong>{persona.nome}</strong>
                {parenti.length > 0 && <small>{parenti.map(p =>
                  `${p.rapporto === "tutore" ? "Tutore" : "Genitore"}: ${p.nome}${p.rapporto === "tutore" && p.qualita_tutore ? ` (${p.qualita_tutore})` : ""}`
                ).join(" · ")}</small>}
                {figli.length > 0 && <small>{figli.map(f =>
                  `${f.rapporto === "tutore" ? "Tutore di" : "Genitore di"} ${f.nome}${f.rapporto === "tutore" && f.qualita_tutore ? ` (${f.qualita_tutore})` : ""}`
                ).join(" · ")}</small>}
              </div>
              {scrivibili.includes(persona.utente_id) && <button type="button" className="ars-chat-rubrica-apri" onClick={()=>onScrivi(persona)}>Scrivi</button>}
            </div>;
          })}
        </details>)}
      </div>}
      <div className="ars-chat-rubrica-nota">Scegli una persona per aprire una conversazione individuale.</div>
    </section>
  </div>;
}

function ChatIndividualeParroco({ parrocchiaId, annualeId, utenteId, persona, onPersona,  puoScrivere=true }) {
  const [elenco, setElenco] = useState([]);
  const [messaggi, setMessaggi] = useState([]);
  const [testo, setTesto] = useState("");
  const [errore, setErrore] = useState("");
  const [pronto, setPronto] = useState(false);
  const [invio, setInvio] = useState(false);
  const occupato = useRef(false);
  const invioId = useRef(null);
  const id = persona?.utente_id;
  const base = {p_parrocchia_id:parrocchiaId,p_gruppo_annuale_id:annualeId};
  async function rpc(nome, args) {
    const {data,error} = await supabase.rpc(`ars_chat_individuale_${nome}`, {...base,...args});
    if (error) throw error;
    return data;
  }
  useEffect(() => {
    let attivo = true, lettura = false, bloccato = false;
    setPronto(false); setErrore(""); setMessaggi([]);
    async function aggiorna() {
      if (lettura || bloccato || !attivo || document.visibilityState !== "visible") return;
      lettura = true;
      try {
        if (id) {
          const args = {p_utente_id:utenteId,p_interlocutore_id:id};
          const dati = await rpc("conversazione",args);
          if (!attivo) return;
          setMessaggi(Array.isArray(dati)?dati:[]);
          await rpc("segna_letti",args);
        }
        if (!attivo) return;
        const dati = await rpc("elenco",{p_utente_id:utenteId});
        if (attivo) {setElenco(Array.isArray(dati)?dati:[]);setPronto(true);setErrore("");}
      } catch (err) {bloccato=true;if(attivo) {setPronto(false);setErrore(err?.message || "Non è stato possibile aggiornare i messaggi. Riapri la conversazione.");}}
      finally {lettura=false;}
    }
    aggiorna(); const timer = setInterval(aggiorna,4000);
    return () => {attivo=false;clearInterval(timer);};
  },[parrocchiaId,annualeId,utenteId,id]);
  async function manda(e) {
    e.preventDefault(); if (!id || !puoScrivere || !testo.trim() || occupato.current || !pronto) return;
    occupato.current=true;setInvio(true);setErrore("");
    try {
      if (!invioId.current) invioId.current=crypto.randomUUID();
      const esito=await rpc("registra",{p_mittente_id:utenteId,p_destinatario_id:id,p_invio_id:invioId.current,p_testo:testo.trim()});
      if(!esito?.ok) throw new Error();
      setTesto("");invioId.current=null;
      const dati=await rpc("conversazione",{p_utente_id:utenteId,p_interlocutore_id:id});
      setMessaggi(Array.isArray(dati)?dati:[]);
    } catch(e) {setErrore(e?.message || "Non è stato possibile completare l'operazione. Riprova.");}
    finally {occupato.current=false;setInvio(false);}
  }
  return <section className="ars-com-chat-fedele">
    {id && <button type="button" disabled={invio} onClick={()=>onPersona(null)}>← Conversazioni</button>}
    <h4>{id?persona.nome:"Messaggi individuali"}</h4>
    <p>Le conversazioni individuali possono essere consultate dal parroco.</p>
    {errore && <p role="alert" className="ars-sac-errore">{errore}</p>}
    {!pronto && !errore && <p>Caricamento…</p>}
    {!id && pronto && <div>{!elenco.length && <p>Nessuna conversazione. Scegli una persona dalla rubrica del gruppo per scrivere.</p>}
      {elenco.map(c=><button type="button" key={c.utente_id} className="ars-chat-rubrica-apri" style={{display:"flex",width:"100%",textAlign:"left",flexDirection:"column",alignItems:"flex-start"}} onClick={()=>onPersona(c)}><strong>{c.nome}{Number(c.non_letti)>0?` · ${c.non_letti} nuovi`:""}</strong><span>{c.ultimo_messaggio}</span><small>{arsChatOra(c.ultimo_invio)}</small></button>)}
    </div>}
    {id && <><div className="ars-chat-messaggi" role="log" aria-label="Messaggi individuali">
      {pronto && !messaggi.length && <p>Nessun messaggio. Inizia la conversazione.</p>}
      {messaggi.map(m=><div key={m.id} className={`ars-chat-riga${m.mio?" ars-chat-riga--mia":""}`}><article className="ars-chat-bolla" style={{background:m.mio?"#d9f3dd":"#e5effb"}}><span className="ars-chat-mittente">{m.mio?"Tu":persona.nome}</span><p className="ars-chat-testo">{m.testo}</p><div className="ars-chat-meta">{arsChatOra(m.inviato_il)} {m.mio?(m.letto_il?"✓✓":"✓"):""}</div></article></div>)}
    </div>{puoScrivere ? <form className="ars-chat-scrittura" onSubmit={manda}><label className="ars-sac-campo">Scrivi un messaggio<textarea rows={2} value={testo} disabled={invio||!pronto} onChange={e=>{invioId.current=null;setTesto(e.target.value);}} /></label><button type="submit" className="ars-sac-azione" disabled={invio||!pronto||!testo.trim()}>Invia</button></form> : <p className="ars-com-chat-avviso">Puoi leggere questa conversazione, ma non scrivere a questa persona.</p>}</>}
  </section>;
}

function SupervisioneChatParroco({parrocchiaId,annualeId}){
  const [dati,setDati]=useState(null),[errore,setErrore]=useState(""),[ricerca,setRicerca]=useState(""),[rev,setRev]=useState(0);
  useEffect(()=>{let vivo=true;setErrore("");supabase.rpc("ars_chat_individuale_supervisione",{p_parrocchia_id:parrocchiaId,p_gruppo_annuale_id:annualeId}).then(({data,error})=>{if(!vivo)return;if(error){setErrore(error.message);setDati(null);}else setDati(Array.isArray(data)?data:[]);});return()=>{vivo=false;};},[parrocchiaId,annualeId,rev]);
  const filtro=arsChatNormalizza(ricerca);
  const visibili=(dati||[]).filter(m=>arsChatNormalizza(`${m.mittente} ${m.destinatario} ${m.testo}`).includes(filtro));
  return <section><h4>Supervisione delle conversazioni individuali</h4><p>Consulta i messaggi del gruppo. La consultazione non modifica le conferme di lettura dei destinatari.</p><button type="button" onClick={()=>setRev(v=>v+1)}>Aggiorna</button><label>Cerca per nome o testo <input value={ricerca} onChange={e=>setRicerca(e.target.value)}/></label>{errore && <p role="alert">{errore}</p>}{!dati&&!errore&&<p>Caricamento…</p>}{dati&&!visibili.length&&<p>Nessun messaggio da mostrare.</p>}<div className="ars-chat-messaggi">{visibili.map(m=><article key={m.id} className="ars-chat-bolla" style={{margin:"8px 0",maxWidth:"100%",background:"#f1f6fa"}}><strong>{m.mittente} → {m.destinatario}</strong><p className="ars-chat-testo">{m.testo}</p><small>{mostraDataComunione(m.inviato_il,true)} · {m.letto_il?"Letto":"Non letto"}</small></article>)}</div></section>;
}

function ChatGruppoComunione({ gruppo, parrocchiaId, indietro }) {
  const [utenteChat,setUtenteChat]=useState(null);
  const [erroreIndividuali,setErroreIndividuali]=useState("");
  const [modalita,setModalita]=useState("gruppo");
  const [persona,setPersona]=useState(null);
  const [nonLetti,setNonLetti]=useState(0);
  const gestione=useGestioneChatGruppo({parrocchiaId,annualeId:gruppo.gruppo_annuale_id,utenteId:utenteChat});
  useEffect(()=>{
    let vivo=true;
    supabase.rpc("ars_chat_parroco_profilo",{p_parrocchia_id:parrocchiaId,p_gruppo_annuale_id:gruppo.gruppo_annuale_id}).then(({data,error})=>{
      if(!vivo)return;
      if(error||!data)setErroreIndividuali(error?.message||"Profilo chat non disponibile.");else setUtenteChat(data);
    });
    return ()=>{vivo=false;};
  },[parrocchiaId,gruppo.gruppo_annuale_id]);
  useEffect(()=>{
    if(!utenteChat)return;
    let vivo=true,occupato=false,fermo=false;
    async function aggiorna(){
      if(!vivo||occupato||fermo||document.visibilityState!=="visible")return;
      occupato=true;
      try{const {data,error}=await supabase.rpc("ars_chat_individuale_non_letti",{p_parrocchia_id:parrocchiaId,p_gruppo_annuale_id:gruppo.gruppo_annuale_id,p_utente_id:utenteChat});if(error)throw error;if(vivo)setNonLetti(Number(data)||0);}
      catch(e){fermo=true;if(vivo)setErroreIndividuali(e.message||"Messaggi individuali non disponibili.");}finally{occupato=false;}
    }
    aggiorna();const t=setInterval(aggiorna,4000);return()=>{vivo=false;clearInterval(t);};
  },[parrocchiaId,gruppo.gruppo_annuale_id,utenteChat]);
  const [rubricaAperta, setRubricaAperta] = useState(false);
  const [rubrica, setRubrica] = useState(null);
  const [ricercaRubrica, setRicercaRubrica] = useState("");
  const [erroreRubrica, setErroreRubrica] = useState("");
  const [caricamentoRubrica, setCaricamentoRubrica] = useState(false);
  const [pagina, setPagina] = useState(null);
  const [testo, setTesto] = useState("");
  const [errore, setErrore] = useState("");
  const [busy, setBusy] = useState(false);
  const blocco = useRef(false);
  const invio = useRef(null);
  const parametri = { p_gruppo_id: gruppo.gruppo_id };

  async function rpc(nome, extra = {}) {
    const { data, error } = await supabase.rpc("ars_comunione_chat_" + nome, { ...parametri, ...extra });
    if (error) throw error;
    return data;
  }
  async function leggi(extra) {
    const data = await rpc("leggi", extra);
    if (data.accesso.gruppo_annuale_id !== gruppo.gruppo_annuale_id)
      throw new Error("Il gruppo annuale è cambiato. Torna ai gruppi.");
    return data;
  }

  useEffect(() => {
    let attiva = true;
    leggi().then(data => { if (attiva) setPagina(data); })
      .catch(e => { if (attiva) setErrore(e.message || "Lettura non riuscita."); });
    return () => { attiva = false; };
  }, [gruppo.gruppo_annuale_id, gruppo.gruppo_id]);

  async function esegui(azione) {
    if (blocco.current) return;
    blocco.current = true; setBusy(true); setErrore("");
    try { await azione(); }
    catch (e) { setErrore(e.message || "Operazione non riuscita. Riprova."); }
    finally { blocco.current = false; setBusy(false); }
  }

  async function invia() {
    if (!testo.trim()) return;
    if (!invio.current) invio.current = crypto.randomUUID();
    await rpc("invia", { p_gruppo_annuale_id: gruppo.gruppo_annuale_id,
      p_invio_id: invio.current, p_testo: testo });
    setTesto(""); invio.current = null;
    setPagina(await leggi());
  }

  async function precedenti() {
    const primo = pagina.messaggi[0];
    const prima = await leggi({ p_prima_del: primo.inviato_il, p_prima_id: primo.id });
    setPagina({ ...prima, messaggi: [...prima.messaggi, ...pagina.messaggi] });
  }

  async function apriRubrica() {
    setRubricaAperta(true);
    if (caricamentoRubrica) return;
    setCaricamentoRubrica(true);
    setErroreRubrica("");
    try {
      const { data, error } = await supabase.rpc("ars_comunione_chat_rubrica", {
        p_gruppo_id: gruppo.gruppo_id,
      });
      if (error) throw error;
      if (!Array.isArray(data?.partecipanti) || data.gruppo_annuale_id !== gruppo.gruppo_annuale_id)
        throw new Error("La rubrica del gruppo non è disponibile. Riapri la chat.");
      setRubrica(data.partecipanti);
    } catch (e) { setErroreRubrica(e.message || "Impossibile caricare la rubrica."); }
    finally { setCaricamentoRubrica(false); }
  }
  return <section className="ars-sac-dettaglio ars-gruppi-chat">
    <button disabled={busy} onClick={indietro}>Torna ai gruppi</button>
    <h3>Chat · {gruppo.nome}</h3>
    <button type="button" className="ars-chat-rubrica-apri" onClick={apriRubrica}>
      👥 Partecipanti {rubrica ? `(${rubrica.length})` : ""}
    </button>
    {rubricaAperta && <RubricaChatComunione partecipanti={rubrica} ricerca={ricercaRubrica}
      onRicerca={setRicercaRubrica} onChiudi={() => setRubricaAperta(false)}
      caricamento={caricamentoRubrica} errore={erroreRubrica} scrivibili={gestione.stato?.scrivibili||[]} onScrivi={p=>{setPersona(p);setModalita("individuali");setRubricaAperta(false);}} />}
    <button type="button" className="ars-chat-rubrica-apri" disabled={!utenteChat} onClick={()=>{setPersona(null);setModalita("individuali");}}>💬 Messaggi individuali {nonLetti>0?`(${nonLetti})`:""}</button>
    <button type="button" className="ars-chat-rubrica-apri" onClick={()=>setModalita("supervisione")}>Supervisione conversazioni</button>
    {modalita!=="gruppo" && <button type="button" onClick={()=>{setModalita("gruppo");setPersona(null);}}>← Chat del gruppo</button>}
    {erroreIndividuali && <p role="alert">{erroreIndividuali}</p>}
    {gestione.errore && <p role="alert">{gestione.errore}</p>}
    <GestioneChatGruppo stato={gestione.stato} errore={gestione.errore} occupato={gestione.occupato} onImposta={gestione.imposta}/>
    {modalita==="individuali" && utenteChat && <ChatIndividualeParroco key={persona?.utente_id||"elenco"} parrocchiaId={parrocchiaId} annualeId={gruppo.gruppo_annuale_id} utenteId={utenteChat} persona={persona} onPersona={setPersona} puoScrivere={!!pagina?.accesso?.puo_scrivere_individuale && (gestione.stato?.scrivibili||[]).includes(persona?.utente_id)}/>}
    {modalita==="supervisione" && <SupervisioneChatParroco parrocchiaId={parrocchiaId} annualeId={gruppo.gruppo_annuale_id}/>}
    {modalita==="gruppo" && <>

    <details><summary>Come utilizzare questa pagina</summary>
      <p>Scrivi il messaggio e premi Invia. Usa «Aggiorna messaggi» per leggere le risposte.</p>
      <p>I genitori leggono la chat collettiva e possono scrivere privatamente ai propri figli e ai catechisti di riferimento, non direttamente al parroco. I ragazzi possono scrivere ai compagni, ai propri genitori e al gruppo educativo.</p>
      <p>Apri «Partecipanti» per iniziare una conversazione individuale, «Messaggi individuali» per leggere e rispondere, oppure «Supervisione conversazioni» per consultare i messaggi individuali del gruppo. Usa «Gestisci la chat del gruppo» per sospendere tutti i genitori o un singolo ragazzo e riattivarli. I blocchi valgono solo per questo gruppo; il parroco può revocare anche quelli dei catechisti.</p>
      {pagina?.accesso.puo_moderare && <p>Puoi rimuovere un messaggio oppure chiudere e riaprire la chat del gruppo.</p>}
    </details>
    {errore && <p role="alert">{errore}</p>}
    {(pagina || errore) && <button disabled={busy} onClick={() => esegui(async () => setPagina(await leggi()))}>Aggiorna messaggi</button>}
    {!pagina && !errore && <p>Caricamento messaggi…</p>}
    {pagina && <>
      {pagina.accesso.puo_moderare && <button disabled={busy} onClick={() => esegui(async () => {
        await rpc("imposta_chiusura", { p_chiusa: !pagina.accesso.chat_chiusa });
        setPagina(await leggi());
      })}>{pagina.accesso.chat_chiusa ? "Riapri chat" : "Chiudi chat"}</button>}
      {pagina.accesso.chat_chiusa && <p>Chat chiusa. I messaggi restano leggibili.</p>}
      {pagina.altri_precedenti && <button disabled={busy} onClick={() => esegui(precedenti)}>Carica messaggi precedenti</button>}
      {!pagina.messaggi.length && <p>In questo gruppo non ci sono ancora messaggi.</p>}
      <div className="ars-chat-messaggi" aria-label="Messaggi del gruppo" role="log" aria-live="polite">
        {pagina.messaggi.map(m => <div className={`ars-chat-riga${m.mio ? " ars-chat-riga--mia" : ""}`} key={m.id}>
          <article className="ars-chat-bolla" data-ruolo={arsChatRuolo(m, pagina.accesso?.ruolo)}>
            <span className="ars-chat-mittente">{arsChatNome(m, pagina.accesso?.ruolo)}</span>
            <p className="ars-chat-testo">{m.rimosso ? "Messaggio rimosso" : m.testo}</p>
            <div className="ars-chat-meta">
              <time dateTime={m.inviato_il}>{arsChatOra(m.inviato_il)}</time>
              {pagina.accesso.puo_moderare && !m.rimosso && <details className="ars-chat-opzioni">
                <summary title="Opzioni messaggio" aria-label="Opzioni messaggio">⋯</summary>
                <button type="button" disabled={busy} onClick={() => esegui(async () => {
                  await rpc("rimuovi_messaggio", { p_messaggio_id: m.id });
                  setPagina(p => ({ ...p, messaggi: p.messaggi.map(x => x.id === m.id ? { ...x, rimosso: true, testo: null } : x) }));
                })}>Rimuovi messaggio</button>
              </details>}
            </div>
          </article>
        </div>)}
      </div>
      {pagina.accesso.puo_scrivere && <form className="ars-chat-scrittura" onSubmit={e => { e.preventDefault(); esegui(invia); }}>
        <label>Messaggio<textarea disabled={busy} value={testo} onChange={e => {
          invio.current = null; setTesto(e.target.value);
        }} rows={2} /></label>
        <button disabled={busy || !testo.trim()} type="submit">Invia</button>
      </form>}
    </>}
    </>}
  </section>;
}

const TITOLO_IDONEITA_CRESIMA = "Modulo di idoneità – Padrini e madrine";
const IDONEITA_INIZIALE = {
  modalita: "da_configurare", titolo: TITOLO_IDONEITA_CRESIMA, testo: "",
  firma_interessato: true, firma_parroco: true, pdf_percorso: null, pubblicato: false,
  ulteriori_documenti: "",
};

function ModuloIdoneitaCresima({ valore, onChange, disabilitato, parrocchiaId, pdfScelto, setPdfScelto }) {
  const [errore, setErrore] = useState("");
  const v = valore || IDONEITA_INIZIALE;
  const percorso = `${parrocchiaId}/modulo-idoneita-cresima.pdf`;
  const nonRichiesto = v.pubblicato === true && v.modalita === "nessuno";
  const personalizzato = v.pubblicato === true && ["attestazione", "dichiarazione"].includes(v.modalita) && v.pdf_percorso === percorso;
  const pdfUrl = personalizzato
    ? supabase.storage.from("ars-comunione-moduli-pubblici").getPublicUrl(percorso).data.publicUrl + (v.pdf_aggiornato_il ? "?v=" + encodeURIComponent(v.pdf_aggiornato_il) : "")
    : moduloIdoneitaStandard;
  function scegliPdf(e) {
    const file = e.target.files?.[0]; e.target.value = "";
    if (!file) return;
    if (file.type !== "application/pdf" || !file.size || file.size > 10 * 1024 * 1024) {setErrore("Scegli un PDF valido di massimo 10 MB."); return;}
    setErrore(""); setPdfScelto(file);
    onChange({...v,modalita:"attestazione",titolo:TITOLO_IDONEITA_CRESIMA,pubblicato:true});
  }
  function usaStandard(nonServe = false) {
    setPdfScelto(null); setErrore("");
    onChange({...v,modalita:nonServe?"nessuno":"attestazione",titolo:TITOLO_IDONEITA_CRESIMA,pdf_percorso:null,pdf_aggiornato_il:null,pubblicato:true});
  }
  function cambiaIndicazioni(testo) {
    onChange({...v,ulteriori_documenti:testo,
      ...(!v.pubblicato ? {modalita:"attestazione",titolo:TITOLO_IDONEITA_CRESIMA,pdf_percorso:null,pdf_aggiornato_il:null,pubblicato:true} : {})});
  }
  return <section className="ars-sac-intera" style={{border:"1px solid #d7c39e",borderRadius:12,padding:16,margin:"12px 0"}}>
    <h4>{TITOLO_IDONEITA_CRESIMA}</h4>
    <p>{nonRichiesto?"La parrocchia non richiede questo documento.":pdfScelto?"Il nuovo modulo sostituirà quello attuale al salvataggio.":personalizzato?"È in uso il modulo della parrocchia.":"Il modulo è già disponibile alle famiglie."}</p>
    {!nonRichiesto && !pdfScelto && <p><a className="ars-sac-stampa" href={pdfUrl} target="_blank" rel="noopener noreferrer" style={{display:"inline-block",textDecoration:"none"}}>Scarica e stampa il modulo</a></p>}
    <fieldset className="ars-sac-anno" disabled={disabilitato}>
      <legend>Impostazioni del modulo</legend>
      <label className="ars-com-segreteria-spunta"><input type="checkbox" checked={nonRichiesto} onChange={e=>usaStandard(e.target.checked)}/> Documento non richiesto</label>
      {!nonRichiesto && <>
        <label>Sostituisci il modulo con un altro PDF<input type="file" accept="application/pdf,.pdf" onChange={scegliPdf}/></label>
        <p>Carica soltanto un modulo in bianco, senza dati personali o firme. Al salvataggio le famiglie vedranno unicamente il nuovo modulo.</p>
        {pdfScelto && <p>File selezionato: {pdfScelto.name}</p>}
        {(personalizzato || pdfScelto) && <button type="button" className="ars-sac-stampa" onClick={()=>usaStandard(false)}>Ripristina il modulo iniziale</button>}
      </>}
      <label>Ulteriore documentazione richiesta</label>
      <p>Se ritieni necessario acquisire ulteriori documenti riguardanti il cresimando, il padrino o la madrina, ad esempio certificati di Battesimo o di Prima Comunione, utilizza lo spazio sottostante per indicare quali documenti richiedere.</p>
      <textarea aria-label="Ulteriore documentazione richiesta" rows={5} value={v.ulteriori_documenti || ""} onChange={e=>cambiaIndicazioni(e.target.value)} placeholder="Indica qui i documenti richiesti…" />
      <p>Campo facoltativo. Le richieste saranno visibili alle famiglie dopo il salvataggio e non bloccano l'iscrizione.</p>
    </fieldset>
    {errore && <p role="alert">{errore}</p>}
  </section>;
}

// CARD 04 — Cresima: nomine annuali e condivisione della gestione, indipendenti dalla Comunione.
function CatechistiCresimaParroco({ parrocchiaId, gestioneCondivisa = false }) {
  const [anno, setAnno] = useState("");
  const [testoRicerca, setTestoRicerca] = useState("");
  const [testoResponsabile, setTestoResponsabile] = useState("");
  const [tipoRicerca, setTipoRicerca] = useState("");
  const [ricerca, setRicerca] = useState("");
  const [quadro, setQuadro] = useState(null);
  const [deleghe, setDeleghe] = useState(null);
  const [aggiornamento, setAggiornamento] = useState(0);
  const [caricamento, setCaricamento] = useState(true);
  const [occupato, setOccupato] = useState(false);
  const blocco = useRef(false);
  const [errore, setErrore] = useState("");
  const [erroreDeleghe, setErroreDeleghe] = useState("");
  const [avviso, setAvviso] = useState("");

  useEffect(() => {
    let attivo = true;
    setCaricamento(true);
    (async () => {
      try {
        const cfg = await leggiConfigurazioneCresima(parrocchiaId, true);
        if (!cfg?.anno_pastorale) throw new Error("Configura prima l’anno pastorale della Cresima.");
        if (attivo) setAnno(cfg.anno_pastorale);
      } catch (e) {
        if (attivo) {
          setErrore(e?.message || "Impossibile leggere l’anno pastorale.");
          setCaricamento(false);
        }
      }
    })();
    return () => { attivo = false; };
  }, [parrocchiaId]);

  useEffect(() => {
    if (!parrocchiaId || !anno) return;
    let attivo = true;
    setCaricamento(true);
    setErrore("");
    (async () => {
      try {
        const { data, error } = await supabase.rpc("ars_cresima_catechisti_quadro", {
          p_parrocchia_id: parrocchiaId, p_anno_pastorale: anno, p_ricerca: ricerca
        });
        if (error) throw error;
        if (attivo) setQuadro({
          catechisti: Array.isArray(data?.catechisti) ? data.catechisti : [],
          candidati: Array.isArray(data?.candidati) ? data.candidati : []
        });
      } catch (e) {
        if (attivo) { setErrore(e?.message || "Impossibile leggere i catechisti."); setQuadro(null); }
      } finally {
        if (attivo) setCaricamento(false);
      }
    })();
    return () => { attivo = false; };
  }, [parrocchiaId, anno, ricerca, aggiornamento]);

  useEffect(() => {
    if (!parrocchiaId || gestioneCondivisa) return;
    let attivo = true;
    setErroreDeleghe("");
    (async () => {
      try {
        const { data, error } = await supabase.rpc("ars_cresima_condivisioni_elenco", {
          p_parrocchia_id: parrocchiaId
        });
        if (error) throw error;
        if (attivo) setDeleghe(Array.isArray(data) ? data : []);
      } catch (e) {
        if (attivo) {
          setDeleghe(null);
          setErroreDeleghe(e?.message || "Impossibile leggere le deleghe.");
        }
      }
    })();
    return () => { attivo = false; };
  }, [parrocchiaId, gestioneCondivisa, aggiornamento]);

  const nomeCompleto = p => [p?.cognome, p?.nome].filter(Boolean).join(" ");
  const normalizza = s => String(s || "").trim().toLocaleLowerCase("it-IT");
  const catechisti = quadro?.catechisti || [];
  const candidati = quadro?.candidati || [];
  const nominati = new Set(catechisti.map(p => p.persona_parrocchia_id));
  const conDeleghe = new Set((deleghe || []).filter(p => p.gestione_condivisa === true).map(p => p.persona_parrocchia_id));
  const puoCondividere = !gestioneCondivisa && deleghe !== null;
  const disabilitato = caricamento || occupato;

  function cerca(e, tipo) {
    e.preventDefault();
    const testo = (tipo === "catechisti" ? testoRicerca : testoResponsabile).trim();
    if (!testo || disabilitato) return;
    setAvviso("");
    setCaricamento(true);
    setTipoRicerca(tipo);
    setRicerca(testo);
    setAggiornamento(v => v + 1);
  }

  function svuotaRicerca(tipo) {
    if (tipo === "catechisti") setTestoRicerca("");
    else setTestoResponsabile("");
    if (tipoRicerca === tipo) {
      setTipoRicerca("");
      setRicerca("");
    }
  }

  async function nomina(persona, operazione) {
    if (disabilitato || blocco.current) return;
    blocco.current = true;
    setOccupato(true); setErrore(""); setAvviso("");
    try {
      const { data, error } = await supabase.rpc("ars_cresima_catechisti_salva", {
        p_parrocchia_id: parrocchiaId,
        p_anno_pastorale: anno,
        p_persona_parrocchia_id: persona.persona_parrocchia_id,
        p_operazione: operazione
      });
      if (error || !data?.ok) throw error || new Error("Operazione non completata.");
      setAvviso(operazione === "nomina" ? "Nomina registrata." : "Nomina revocata.");
      setAggiornamento(v => v + 1);
    } catch (e) { setErrore(e?.message || "Impossibile completare l’operazione."); }
    finally { blocco.current = false; setOccupato(false); }
  }

  async function cambiaDelega(persona, consentito) {
    if (disabilitato || !puoCondividere || blocco.current) return;
    blocco.current = true;
    setOccupato(true); setErroreDeleghe(""); setAvviso("");
    try {
      const { data, error } = await supabase.rpc("ars_cresima_condividi_gestione", {
        p_parrocchia_id: parrocchiaId,
        p_persona_parrocchia_id: persona.persona_parrocchia_id,
        p_consentito: consentito
      });
      if (error || !data?.ok) throw error || new Error("Delega non aggiornata.");
      setAvviso(consentito ? "Delega alla gestione della Cresima conferita." : "Delega revocata.");
      setAggiornamento(v => v + 1);
    } catch (e) { setErroreDeleghe(e?.message || "Impossibile aggiornare la delega."); }
    finally { blocco.current = false; setOccupato(false); }
  }

  const azioni = {display:"flex", gap:8, flexWrap:"wrap", marginTop:8};
  const elencoRiga = {border:"1px solid #e4d8c6", background:"#fffdf8", borderRadius:9, padding:10, margin:"8px 0"};
  const delegaAttiva = p => conDeleghe.has(p.persona_parrocchia_id);
  const risultatiVisibili = tipo => tipoRicerca === tipo && ricerca && !caricamento && !errore && quadro;
  const responsabili = (deleghe || []).filter(p => p.gestione_condivisa === true);

  return <section className="ars-sac-pannello ars-com-catechisti ars-cres-cat" aria-label="Catechisti e responsabili della Cresima">
    <h3>Catechisti e responsabili della Cresima</h3>
    {anno && <p>Anno pastorale: <strong>{anno}</strong></p>}
    {caricamento && <p role="status">Caricamento…</p>}
    {errore && <p role="alert" className="ars-com-cat-errore">{errore}{anno && <button type="button" disabled={disabilitato} onClick={() => setAggiornamento(v => v + 1)}>Riprova</button>}</p>}
    {avviso && <p role="status" className="ars-com-cat-successo">{avviso}</p>}

    {anno && <div className="ars-cres-cat-sezioni">
      <section className="ars-cres-cat-area" aria-label="Nomina e gestione dei catechisti">
        <h4>Nomina e gestione dei catechisti</h4>
        <p>Individua nella comunità parrocchiale le persone alle quali desideri affidare il cammino catechistico dei cresimandi.</p>
        <div className="ars-cres-cat-guida">
          <h5>Il catechista si occuperà di:</h5>
          <ul>
            <li>Accompagnare i cresimandi nella preparazione spirituale al Sacramento, aiutandoli a comprenderne il significato e a viverlo con consapevolezza.</li>
            <li>Organizzare i gruppi di catechismo e i cresimandi.</li>
            <li>Programmare incontri, ritiri e attività, utilizzando il calendario.</li>
            <li>Registrare e consultare le presenze.</li>
            <li>Collaborare alla preparazione delle celebrazioni.</li>
            <li>Comunicare alle famiglie le informazioni utili al percorso.</li>
          </ul>
        </div>
        <h5>Nomina un catechista</h5>
        <form onSubmit={e => cerca(e, "catechisti")}>
          <label className="ars-com-cat-campo">Cerca per nome o cognome nella comunità
            <input type="search" value={testoRicerca} onChange={e => setTestoRicerca(e.target.value)} placeholder="Nome o cognome del catechista" disabled={occupato} />
          </label>
          <div style={azioni}>
            <button type="submit" className="ars-sac-azione" disabled={disabilitato || !testoRicerca.trim()}>Cerca</button>
            {testoRicerca && <button type="button" className="ars-sac-azione ars-sac-azione-chiara" disabled={disabilitato} onClick={() => svuotaRicerca("catechisti")}>Svuota ricerca</button>}
          </div>
        </form>
        {risultatiVisibili("catechisti") && <div>
          {!candidati.length && <p>Nessun nominativo trovato.</p>}
          {candidati.map(p => <div key={p.persona_parrocchia_id} style={elencoRiga}>
            <strong>{nomeCompleto(p)}</strong>
            <div style={azioni}>
              {nominati.has(p.persona_parrocchia_id)
                ? <span>Catechista già nominato</span>
                : <button type="button" className="ars-sac-azione" disabled={disabilitato} onClick={() => nomina(p, "nomina")}>Nomina catechista</button>}
            </div>
          </div>)}
        </div>}
        <div className="ars-cres-cat-lista">
          <h5>Elenco dei catechisti in servizio</h5>
          {quadro && !catechisti.length && <p>Nessun catechista ancora nominato.</p>}
          {catechisti.map(p => <div key={p.persona_parrocchia_id} style={elencoRiga}>
            <strong>{nomeCompleto(p)}</strong>
            <div style={azioni}>
              <button type="button" className="ars-sac-azione ars-sac-azione-chiara" disabled={disabilitato} onClick={() => nomina(p, "revoca")}>Revoca nomina</button>
            </div>
          </div>)}
        </div>
      </section>

      {!gestioneCondivisa && <section className="ars-cres-cat-area ars-cres-cat-area-responsabili" aria-label="Nomina dei responsabili della Cresima">
        <h4>Nomina dei responsabili della Cresima</h4>
        <p>Puoi affidare a una o più persone di tua fiducia la gestione organizzativa e amministrativa della Cresima, per condividere con loro il lavoro di preparazione del Sacramento.</p>
        <div className="ars-cres-cat-guida">
          <h5>Il responsabile potrà occuparsi di:</h5>
          <ul>
            <li>Configurare le impostazioni del percorso catechistico.</li>
            <li>Gestire iscrizioni e documentazione, senza annullare le iscrizioni.</li>
            <li>Gestire quote e pagamenti.</li>
            <li>Nominare e coordinare i catechisti.</li>
            <li>Organizzare gruppi, calendario, incontri e presenze.</li>
            <li>Programmare e organizzare le celebrazioni e le comunicazioni alle famiglie.</li>
          </ul>
          <p>La persona nominata troverà la card «Gestione Cresima» nella propria area dell’app. Puoi revocare la delega in qualsiasi momento. Le deleghe generali già conferite nella parrocchia restano valide e non devono essere ripetute.</p>
        </div>
        {erroreDeleghe && <p role="alert" className="ars-com-cat-errore">{erroreDeleghe}</p>}
        {puoCondividere && <>
          <h5>Nomina un responsabile</h5>
          <form onSubmit={e => cerca(e, "responsabili")}>
            <label className="ars-com-cat-campo">Cerca per nome o cognome nella comunità
              <input type="search" value={testoResponsabile} onChange={e => setTestoResponsabile(e.target.value)} placeholder="Nome o cognome del responsabile" disabled={occupato} />
            </label>
            <div style={azioni}>
              <button type="submit" className="ars-sac-azione" disabled={disabilitato || !testoResponsabile.trim()}>Cerca</button>
              {testoResponsabile && <button type="button" className="ars-sac-azione ars-sac-azione-chiara" disabled={disabilitato} onClick={() => svuotaRicerca("responsabili")}>Svuota ricerca</button>}
            </div>
          </form>
          {risultatiVisibili("responsabili") && <div>
            {!candidati.length && <p>Nessun nominativo trovato.</p>}
            {candidati.map(p => <div key={p.persona_parrocchia_id} style={elencoRiga}>
              <strong>{nomeCompleto(p)}</strong>
              <div style={azioni}>
                {delegaAttiva(p)
                  ? <span>Responsabile già nominato</span>
                  : p.account_associato
                    ? <button type="button" className="ars-sac-azione" disabled={disabilitato} onClick={() => cambiaDelega(p, true)}>Nomina responsabile</button>
                    : <span>Account non associato</span>}
              </div>
            </div>)}
          </div>}
          <div className="ars-cres-cat-lista">
            <h5>Elenco dei responsabili nominati</h5>
            {!responsabili.length && <p>Nessun responsabile ancora nominato.</p>}
            {responsabili.map(p => <div key={p.persona_parrocchia_id} style={elencoRiga}>
              <strong>{nomeCompleto(p)}</strong>
              <div style={azioni}>
                <button type="button" className="ars-sac-azione ars-sac-azione-chiara" disabled={disabilitato} onClick={() => cambiaDelega(p, false)}>Revoca delega</button>
              </div>
            </div>)}
          </div>
        </>}
      </section>}
    </div>}
  </section>;
}

// CARD 05 — Cresima: gruppi annuali, senza chat.
function GruppiCresimaParroco({ parrocchiaId }) {
  const [config, setConfig] = useState(null);
  const [anno, setAnno] = useState(1);
  const [quadro, setQuadro] = useState(null);
  const [versione, setVersione] = useState(0);
  const [errore, setErrore] = useState("");
  const [avviso, setAvviso] = useState("");
  const [occupato, setOccupato] = useState(false);
  const [caricamento, setCaricamento] = useState(true);
  const [nome, setNome] = useState("");
  const [selezione, setSelezione] = useState([]);
  const [destinazione, setDestinazione] = useState("");
  const [ricerca, setRicerca] = useState("");
  const [modifica, setModifica] = useState(null);
  const [nuovoNome, setNuovoNome] = useState("");
  const [catechistiScelti, setCatechistiScelti] = useState([]);
  const blocco = useRef(false);
  const durata = Math.max(1, Number(config?.durata) || 1);
  const nomePersona = p => [p?.cognome, p?.nome].filter(Boolean).join(" ");

  useEffect(() => {
    let vivo = true;
    setCaricamento(true); setErrore(""); setQuadro(null); setConfig(null);
    leggiConfigurazioneCresima(parrocchiaId, true).then(cfg => {
      if (vivo) { setConfig(cfg); setAnno(1); }
    }).catch(e => { if (vivo) {setErrore(e?.message || "Configurazione non disponibile."); setCaricamento(false);} });
    return () => { vivo = false; };
  }, [parrocchiaId]);

  useEffect(() => {
    if (!config?.anno_pastorale) return;
    let vivo = true;
    setCaricamento(true); setErrore(""); setQuadro(null);
    supabase.rpc("ars_cresima_quadro_gruppi", {
      p_parrocchia_id: parrocchiaId, p_anno_pastorale: config.anno_pastorale, p_anno_percorso: anno
    }).then(({data,error}) => {
      if (error) throw error;
      if (!data || !Array.isArray(data.gruppi) || !Array.isArray(data.ragazzi) || !Array.isArray(data.catechisti)) throw new Error("Quadro dei gruppi non disponibile.");
      if (vivo) setQuadro(data);
    }).catch(e => {if (vivo) setErrore(e?.message || "Impossibile caricare i gruppi.");})
      .finally(() => {if (vivo) setCaricamento(false);});
    return () => {vivo = false;};
  }, [config, parrocchiaId, anno, versione]);

  async function operazione(tipo, gruppoId = null, valore = null, nominativi = []) {
    if (blocco.current || !config || caricamento) return;
    blocco.current = true; setOccupato(true); setErrore(""); setAvviso("");
    try {
      const {data,error} = await supabase.rpc("ars_cresima_gestisci_gruppi", {
        p_parrocchia_id: parrocchiaId, p_anno_pastorale: config.anno_pastorale,
        p_anno_percorso: anno, p_operazione: tipo, p_gruppo_id: gruppoId,
        p_nome: valore, p_nominativi: nominativi
      });
      if (error) throw error;
      if (!data?.ok) throw new Error("Operazione non confermata.");
      setAvviso(({crea:"Gruppo creato.",rinomina:"Nome aggiornato.",catechisti:"Catechisti assegnati.",assegna:"Cresimandi assegnati.",libera:"Cresimandi rimossi dal gruppo."})[tipo]);
      setNome(""); setModifica(null); setSelezione([]); setDestinazione(""); setQuadro(null); setVersione(v => v + 1);
    } catch (e) {setErrore(e?.message || "Operazione non riuscita.");}
    finally {blocco.current = false; setOccupato(false);}
  }
  const gruppi = quadro?.gruppi || [];
  const ragazzi = quadro?.ragazzi || [];
  const catechisti = quadro?.catechisti || [];
  const nomiCatechisti = new Map(catechisti.map(c => [c.persona_parrocchia_id,nomePersona(c)]));
  const disabilitato = occupato || caricamento || !quadro;
  const visibili = ragazzi.filter(r => nomePersona(r).toLocaleLowerCase("it").includes(ricerca.trim().toLocaleLowerCase("it")));
  const liberi = ragazzi.filter(r => !r.gruppo_id).length;
  function cambiaAnno(n) {setAnno(n); setQuadro(null); setSelezione([]); setDestinazione(""); setModifica(null); setNome(""); setRicerca(""); setAvviso("");}
  function spunta(id, checked, setter) {setter(v => checked ? [...new Set([...v,id])] : v.filter(x => x !== id));}
  function apriModifica(g,tipo) {setModifica({id:g.id,tipo}); setNuovoNome(g.nome); setCatechistiScelti((g.catechisti || []).filter(id => nomiCatechisti.has(id))); setAvviso("");}

  return <section className="ars-sac-pannello ars-cres-gruppi" aria-label="Gruppi di catechismo della Cresima">
    <h3>Gruppi di catechismo</h3>
    <p>Organizza i cresimandi e assegna i catechisti già nominati per la Cresima. Le iscrizioni presentate possono essere assegnate anche se mancano documenti.</p>
    {config && <p><strong>Anno pastorale {config.anno_pastorale}</strong></p>}
    {config && durata > 1 && <label className="ars-cres-gruppi-campo">Anno di percorso<select value={anno} disabled={occupato || caricamento} onChange={e=>cambiaAnno(Number(e.target.value))}>{Array.from({length:durata},(_,i)=><option key={i+1} value={i+1}>{i+1}° anno</option>)}</select></label>}
    {caricamento && <p role="status">Caricamento dei gruppi…</p>}
    {errore && <p role="alert" className="ars-com-cat-errore">{errore} {config && <button type="button" className="ars-cres-gruppi-secondario" disabled={occupato || caricamento} onClick={()=>setVersione(v=>v+1)}>Riprova</button>}</p>}
    {avviso && <p role="status" className="ars-com-cat-successo">{avviso}</p>}
    {quadro && <>
      <div className="ars-cres-gruppi-riepilogo"><span><strong>{gruppi.length}</strong> gruppi</span><span><strong>{ragazzi.length}</strong> cresimandi</span><span><strong>{liberi}</strong> da assegnare</span></div>
      <form className="ars-cres-gruppi-box" onSubmit={e=>{e.preventDefault();operazione("crea",null,nome.trim());}}>
        <h4>Crea un gruppo</h4>
        <label className="ars-cres-gruppi-campo">Nome del gruppo<input value={nome} maxLength={120} required onChange={e=>setNome(e.target.value)} disabled={disabilitato}/></label>
        <button type="submit" className="ars-sac-conferma" disabled={disabilitato || !nome.trim()}>Crea gruppo</button>
      </form>
      <h4>Gruppi creati</h4>
      {!gruppi.length && <p>Non sono ancora stati creati gruppi.</p>}
      {gruppi.map(g => {const membri = ragazzi.filter(r=>r.gruppo_id===g.id); return <article className="ars-cres-gruppi-box" key={g.id}>
        <h4>{g.nome}</h4>
        <p><strong>Catechisti:</strong> {(g.catechisti || []).map(id=>nomiCatechisti.get(id)).filter(Boolean).join(", ") || "Da assegnare"}</p>
        <p><strong>{membri.length} cresimandi</strong></p>
        {membri.length>0 && <ul>{membri.map(r=><li key={r.iscrizione_id}>{nomePersona(r)}</li>)}</ul>}
        <div className="ars-sac-azioni"><button type="button" className="ars-cres-gruppi-secondario" disabled={disabilitato} onClick={()=>apriModifica(g,"nome")}>Rinomina gruppo</button><button type="button" className="ars-cres-gruppi-secondario" disabled={disabilitato} onClick={()=>apriModifica(g,"catechisti")}>Assegna catechisti</button></div>
        {modifica?.id===g.id && modifica.tipo==="nome" && <form onSubmit={e=>{e.preventDefault();operazione("rinomina",g.id,nuovoNome.trim());}}><label className="ars-cres-gruppi-campo">Nuovo nome<input required maxLength={120} value={nuovoNome} onChange={e=>setNuovoNome(e.target.value)} disabled={disabilitato}/></label><div className="ars-sac-azioni"><button type="submit" className="ars-sac-conferma" disabled={disabilitato || !nuovoNome.trim()}>Salva nome</button><button type="button" className="ars-cres-gruppi-secondario" disabled={occupato} onClick={()=>setModifica(null)}>Annulla</button></div></form>}
        {modifica?.id===g.id && modifica.tipo==="catechisti" && <form onSubmit={e=>{e.preventDefault();operazione("catechisti",g.id,null,catechistiScelti);}}><fieldset><legend>Catechisti della Cresima</legend>{!catechisti.length && <p>Nessun catechista nominato. Utilizza la Card 04.</p>}{catechisti.map(c=><label className="ars-cres-gruppi-spunta" key={c.persona_parrocchia_id}><input type="checkbox" checked={catechistiScelti.includes(c.persona_parrocchia_id)} disabled={disabilitato} onChange={e=>spunta(c.persona_parrocchia_id,e.target.checked,setCatechistiScelti)}/>{nomePersona(c)}</label>)}</fieldset><div className="ars-sac-azioni"><button type="submit" className="ars-sac-conferma" disabled={disabilitato}>Salva catechisti</button><button type="button" className="ars-cres-gruppi-secondario" disabled={occupato} onClick={()=>setModifica(null)}>Annulla</button></div></form>}
      </article>;})}
      <div className="ars-cres-gruppi-box">
        <h4>Assegna o trasferisci cresimandi</h4>
        {ragazzi.length===0 ? <p>Non risultano domande presentate per questo anno.</p> : <>
          <label className="ars-cres-gruppi-campo">Cerca cresimando<input type="search" value={ricerca} onChange={e=>setRicerca(e.target.value)} disabled={disabilitato}/></label>
          {!visibili.length && <p>Nessun risultato.</p>}
          {visibili.map(r=><label className="ars-cres-gruppi-spunta" key={r.iscrizione_id}><input type="checkbox" checked={selezione.includes(r.iscrizione_id)} disabled={disabilitato} onChange={e=>spunta(r.iscrizione_id,e.target.checked,setSelezione)}/><span>{nomePersona(r)} <small>— {gruppi.find(g=>g.id===r.gruppo_id)?.nome || "Da assegnare"}</small></span></label>)}
          <p>{selezione.length} selezionati {selezione.length>0 && <button type="button" className="ars-cres-gruppi-secondario" disabled={disabilitato} onClick={()=>setSelezione([])}>Deseleziona tutti</button>}</p>
          <label className="ars-cres-gruppi-campo">Destinazione<select value={destinazione} onChange={e=>setDestinazione(e.target.value)} disabled={disabilitato}><option value="">Scegli un gruppo</option>{gruppi.map(g=><option key={g.id} value={g.id}>{g.nome}</option>)}<option value="liberi">Nessun gruppo (rimuovi assegnazione)</option></select></label>
          <button type="button" className="ars-sac-conferma" disabled={disabilitato || !selezione.length || !destinazione} onClick={()=>operazione(destinazione==="liberi"?"libera":"assegna",destinazione==="liberi"?null:destinazione,null,selezione)}>Salva assegnazioni</button>
        </>}
      </div>
    </>}
  </section>;
}

const sezioniCresima = sezioniComunione.filter(s => s.id !== "comunicazioni").map(s => ({ ...s,
  ...(s.id === "celebrazioni" ? {nome:"Verso la Cresima"} : {}),
  ...(s.id === "catechisti" ? {descrizione:"Nomine e deleghe alla gestione"} : {}),
  ...(s.id === "gruppi" ? {nome:"Gruppi di catechismo",descrizione:"Organizza i gruppi e assegna catechisti e cresimandi"} : {}),
  ...(s.id === "registro" ? {nome:"Registro delle Cresime",descrizione:"Consultazione, archivio e stampa delle Cresime"} : {}),
  ...(s.id === "iscrizioni" ? {nome:"Iscrizioni e documentazione",descrizione:"Nuove iscrizioni, rinnovi e prosecuzione del cammino di fede"} : {})
}));

export default function SacramentiParroco({ tornaDashboard, nomeParrocchia = "", parrocchiaId, onGestisciPagamentiComunione, gestioneCondivisa = false, modalitaCresima = false }) {
  const [scelto, setScelto] = useState(modalitaCresima ? "cresima" : gestioneCondivisa ? "comunione" : null);
  const tabellaImpostazioni = modalitaCresima ? "ars_cresima_impostazioni" : "ars_comunione_impostazioni";
  const rpcImpostazioni = modalitaCresima ? "ars_cresima_impostazioni_gestione" : "ars_comunione_impostazioni_gestione";
  const ambitoFirme = modalitaCresima ? "cresima" : "prima_comunione";
  const nomeSacramento = modalitaCresima ? "Cresima" : "Prima Comunione";

  const [sezione, setSezione] = useState(null);
  const [alertCresima, setAlertCresima] = useState(null);
  const [annoGestioneEconomica, setAnnoGestioneEconomica] = useState(null);
  const [ripresaSituazioneEconomica, setRipresaSituazioneEconomica] = useState(false);
  const [impostazioni, setImpostazioni] = useState(() => modalitaCresima ? {...impostazioniIniziali,durata:"1",date:{1:{apertura:"",chiusura:""}}} : impostazioniIniziali);
  const [moduloIdoneita, setModuloIdoneita] = useState(null);
  const [pdfIdoneitaScelto, setPdfIdoneitaScelto] = useState(null);
  const durataNumero = Number(impostazioni.durata);
  const durataValida = Number.isInteger(durataNumero) && durataNumero >= 1 && durataNumero <= 32767;
  const anniCresima = modalitaCresima && durataValida ? Array.from({length:durataNumero},(_,i)=>i+1) : [];
  const pluriennale = modalitaCresima && durataNumero > 1;
  useEffect(() => {
    if (!modalitaCresima || !parrocchiaId || sezione) return;
    let vivo = true;
    let richiesta = 0;
    async function aggiornaAlert() {
      const sequenza=++richiesta;
      try {
        const cfg=await leggiConfigurazioneCresima(parrocchiaId,true);
        if(!cfg?.anno_pastorale) {if(vivo&&sequenza===richiesta)setAlertCresima(null);return;}
        const {data,error}=await supabase.rpc("ars_cresima_elenco_domande_parroco",{p_parrocchia_id:parrocchiaId,p_anno_pastorale:cfg.anno_pastorale});
        if(error) throw error;
        if(vivo && sequenza===richiesta) {
          const stati=(Array.isArray(data)?data:[]).map(r=>statoPraticaCresima(r,cfg));
          setAlertCresima({incomplete:stati.filter(s=>s.incompleta).length,rinviabili:stati.filter(s=>s.daIntegrare).length});
        }
      } catch(e) { if(vivo&&sequenza===richiesta) setAlertCresima({errore:true}); }
    }
    setAlertCresima(null); aggiornaAlert(); window.addEventListener("focus",aggiornaAlert);
    return ()=>{vivo=false;window.removeEventListener("focus",aggiornaAlert);};
  },[modalitaCresima,parrocchiaId,sezione,impostazioni.anno]);

  const sezioni = modalitaCresima ? sezioniCresima.map(s=>s.id==="iscrizioni"&&!pluriennale?{...s,nome:"Iscrizioni e documentazione",descrizione:"Nuove iscrizioni e prosecuzione del cammino di fede"}:s.id==="quote"&&!pluriennale?{...s,descrizione:"Quota del percorso, iscritti e rimborsi"}:s) : sezioniComunione;
  // Orari per anno pastorale e anno di percorso: i gruppi si formano nella card 05.
  const [modalitaFirme, setModalitaFirme] = useState("cartacea");
  const [modalitaFirmeSalva, setModalitaFirmeSalva] = useState(false);
  const [modalitaFirmeMessaggio, setModalitaFirmeMessaggio] = useState("");
  const [orariCatechismo, setOrariCatechismo] = useState({});
  const [messaggio, setMessaggio] = useState("");
  const [salvato, setSalvato] = useState(false);
  const [modifica, setModifica] = useState(true);
  const [anteprima, setAnteprima] = useState(false);
  const [caricamento, setCaricamento] = useState(false);
  const [operazione, setOperazione] = useState(false);
  const modificaRichiesta = useRef(false);
  const annoConfiguratoPrecedente = useRef("");
  // Privacy Prima Comunione: gestione distinta dalle impostazioni già operative.
  const [privacyTesto, setPrivacyTesto] = useState("");
  const [privacyScelta, setPrivacyScelta] = useState(""); // "modello" oppure "personale"
  const [privacyVersione, setPrivacyVersione] = useState("");
  const [privacyModifica, setPrivacyModifica] = useState(true);
  const [privacyAnteprima, setPrivacyAnteprima] = useState(false);
  const [privacyStampa, setPrivacyStampa] = useState(false);
  const [privacyOperazione, setPrivacyOperazione] = useState(false);
  const [privacyMessaggio, setPrivacyMessaggio] = useState("");
  const [parrocchiaPrivacy, setParrocchiaPrivacy] = useState(null);
  const privacyPubblicata = useRef({ testo: "", versione: "" });
  const privacyModificaRichiesta = useRef(false);
  // Finestra di conferma in stile Ars Liturgica: sostituisce l'avviso del browser.
  const [confermaCambioInformativa, setConfermaCambioInformativa] = useState(null);
  const pulsanteAnnullaConferma = useRef(null);
  const finestraConferma = useRef(null);

  useEffect(() => {
    if (!confermaCambioInformativa) return undefined;
    const elementoPrecedente = document.activeElement;
    pulsanteAnnullaConferma.current?.focus();

    const tastoFinestra = (evento) => {
      if (evento.key === "Escape") {
        evento.preventDefault();
        setConfermaCambioInformativa(null);
      }
      if (evento.key !== "Tab" || !finestraConferma.current) return;
      const pulsanti = Array.from(
        finestraConferma.current.querySelectorAll('button:not([disabled])')
      );
      if (!pulsanti.length) return;
      const primo = pulsanti[0];
      const ultimo = pulsanti[pulsanti.length - 1];
      if (evento.shiftKey && document.activeElement === primo) {
        evento.preventDefault();
        ultimo.focus();
      } else if (!evento.shiftKey && document.activeElement === ultimo) {
        evento.preventDefault();
        primo.focus();
      }
    };
    document.addEventListener("keydown", tastoFinestra);
    return () => {
      document.removeEventListener("keydown", tastoFinestra);
      elementoPrecedente?.focus?.();
    };
  }, [confermaCambioInformativa]);

  useEffect(() => {
    let attivo = true;
    modificaRichiesta.current = false;
    annoConfiguratoPrecedente.current = "";
    setSalvato(false);
    setModifica(true);
    setAnteprima(false);
    setOrariCatechismo({});
    setModuloIdoneita(null);
    setPdfIdoneitaScelto(null);
    setImpostazioni(modalitaCresima ? {...impostazioniIniziali,durata:"1",date:{1:{apertura:"",chiusura:""}}} : { ...impostazioniIniziali, date: { 1: { apertura: "", chiusura: "" }, 2: { apertura: "", chiusura: "" }, 3: { apertura: "", chiusura: "" } } });
    privacyModificaRichiesta.current = false;
    privacyPubblicata.current = { testo: "", versione: "" };
    setPrivacyTesto("");
    setPrivacyScelta("");
    setPrivacyVersione("");
    setPrivacyModifica(true);
    setPrivacyAnteprima(false);
    setPrivacyStampa(false);
    setPrivacyMessaggio("");
    setParrocchiaPrivacy(null);
    setConfermaCambioInformativa(null);
    if (!parrocchiaId) return;
    async function carica() {
      setCaricamento(true);
      const { data, error } = gestioneCondivisa
        ? await supabase.rpc(rpcImpostazioni, {p_parrocchia_id:parrocchiaId,p_operazione:"leggi"})
        : await supabase.from(tabellaImpostazioni)
        .select("anno_pastorale, durata, date_iscrizioni, informazioni, orari_catechismo, certificato_battesimo_interno_obbligatorio, informativa_privacy_testo, informativa_privacy_versione" + (modalitaCresima ? ", modulo_idoneita" : ""))
        .eq("parrocchia_id", parrocchiaId).maybeSingle();
      if (!attivo) return;
      setCaricamento(false);
      if (error) { setMessaggio("Impossibile caricare le impostazioni: " + error.message); return; }
      if (modalitaCresima) setModuloIdoneita({...IDONEITA_INIZIALE, ...(data?.modulo_idoneita || {})});
      if (data && !modificaRichiesta.current) {
        annoConfiguratoPrecedente.current = data.anno_pastorale;
        setOrariCatechismo(data.orari_catechismo && typeof data.orari_catechismo === "object"
          ? data.orari_catechismo : {});
        setImpostazioni({ anno: data.anno_pastorale, durata: String(data.durata),
          informazioni: data.informazioni || "",
          certificatoBattesimoInternoObbligatorio: data.certificato_battesimo_interno_obbligatorio === true,
          date: modalitaCresima ? (data.date_iscrizioni || {}) : { 1: { apertura: "", chiusura: "", ...(data.date_iscrizioni?.[1] || {}) },
            2: { apertura: "", chiusura: "", ...(data.date_iscrizioni?.[2] || {}) },
            3: { apertura: "", chiusura: "", ...(data.date_iscrizioni?.[3] || {}) } } });
        setSalvato(true);
        setModifica(false);
      }
      if (data && !privacyModificaRichiesta.current) {
        const testo = data.informativa_privacy_testo || "";
        const versione = data.informativa_privacy_versione || "";
        privacyPubblicata.current = { testo, versione };
        setPrivacyTesto(testo);
        setPrivacyVersione(versione);
        setPrivacyModifica(!testo.trim());
      }
    }
    async function caricaParrocchia() {
      // Campi richiesti solo per completare l'intestazione del modello.
      const { data, error } = await supabase.from("parrocchie")
        .select("nome, indirizzo, telefono, email")
        .eq("id", parrocchiaId).maybeSingle();
      if (!attivo) return;
      if (!error && data) setParrocchiaPrivacy(data);
    }
    caricaParrocchia();
    carica();
    return () => { attivo = false; };
  }, [parrocchiaId]);
  useEffect(() => {
    let attivo=true;
    setModalitaFirme("cartacea"); setModalitaFirmeMessaggio("");
    if (!parrocchiaId) return undefined;
    (async () => {
      const {data,error} = await supabase.rpc("ars_firme_leggi_modalita", {
        p_parrocchia_id:parrocchiaId,p_ambito:ambitoFirme,
      });
      if (!attivo) return;
      if (error) setModalitaFirmeMessaggio("Impostazioni della firma non disponibili: " + error.message);
      else setModalitaFirme(["app","cartacea","entrambe"].includes(data?.modalita) ? data.modalita : "cartacea");
    })();
    return () => {attivo=false;};
  },[parrocchiaId]);

  async function salvaModalitaFirme() {
    if (modalitaFirmeSalva || !parrocchiaId) return;
    setModalitaFirmeSalva(true); setModalitaFirmeMessaggio("");
    const {data,error} = await supabase.rpc("ars_firme_imposta_modalita", {
      p_parrocchia_id:parrocchiaId,p_ambito:ambitoFirme,p_modalita:modalitaFirme,
    });
    setModalitaFirmeSalva(false);
    setModalitaFirmeMessaggio(error || !data?.ok
      ? "Modalità non salvata: " + (error?.message || "riprova")
      : `Modalità di conferma salvata per la ${nomeSacramento}.`);
  }

  const sacramento = sacramenti.find((s) => s.id === scelto);
  const sezioneAttiva = sezioni.find((s) => s.id === sezione);

  function indietro() {
    if (sezione) { setSezione(null); setMessaggio(""); setRipresaSituazioneEconomica(false); }
    else if (modalitaCresima || gestioneCondivisa) tornaDashboard?.();
    else if (sacramento) setScelto(null);
    else tornaDashboard?.();
  }

  function aggiorna(campo, valore) {
    setImpostazioni((precedenti) => ({ ...precedenti, [campo]: valore }));
    setMessaggio("");
  }

  function aggiornaData(anno, campo, valore) {
    setImpostazioni((precedenti) => ({
      ...precedenti,
      date: { ...precedenti.date, [anno]: { ...precedenti.date[anno], [campo]: valore } },
    }));
    setMessaggio("");
  }

  // Orari generali pubblicabili alle famiglie; la decisione dei gruppi resta al parroco.
  const orarioVuoto = () => ({ giorno: "", inizio: "", fine: "" });
  const orariAnno = (anno) =>
    orariCatechismo[impostazioni.anno]?.[String(anno)] || { stato: "da_definire", fasce: [] };

  function modificaOrari(anno, trasformazione) {
    setOrariCatechismo((precedenti) => {
      const annoPastorale = impostazioni.anno;
      const periodo = precedenti[annoPastorale] || {};
      const corrente = periodo[String(anno)] || { stato: "da_definire", fasce: [] };
      return {
        ...precedenti,
        [annoPastorale]: { ...periodo, [String(anno)]: trasformazione(corrente) },
      };
    });
    setMessaggio("");
  }

  function cambiaStatoOrari(anno, stato) {
    modificaOrari(anno, (attuale) => ({
      ...attuale, stato,
      fasce: stato === "definiti" && !(attuale.fasce || []).length
        ? [orarioVuoto()] : (attuale.fasce || []),
    }));
  }

  function aggiornaFascia(anno, indice, campo, valore) {
    modificaOrari(anno, (attuale) => ({
      ...attuale,
      fasce: (attuale.fasce || []).map((fascia, i) =>
        i === indice ? { ...fascia, [campo]: valore } : fascia),
    }));
  }

  function aggiungiFascia(anno) {
    modificaOrari(anno, (attuale) => ({
      ...attuale, fasce: [...(attuale.fasce || []), orarioVuoto()],
    }));
  }

  function eliminaFascia(anno, indice) {
    modificaOrari(anno, (attuale) => ({
      ...attuale, fasce: (attuale.fasce || []).filter((_, i) => i !== indice),
    }));
  }

  function controllaImpostazioni() {
    if (!/^\d{4}\/\d{4}$/.test(impostazioni.anno)) return "Inserisci l'anno pastorale nel formato 2026/2027.";
    const [inizio, fine] = impostazioni.anno.split("/").map(Number);
    if (fine !== inizio + 1) return "L'anno pastorale deve comprendere due anni consecutivi.";
    if (modalitaCresima && !durataValida) return "Inserisci una durata intera positiva (massimo tecnico 32767).";
    for (let anno = 1; anno <= Number(impostazioni.durata); anno++) {
      const { apertura, chiusura } = impostazioni.date[anno] || {};
      if (apertura && chiusura && chiusura < apertura) return `Per il ${anno}° anno la chiusura precede l'apertura.`;
      const orari = orariAnno(anno);
      if (orari.stato === "definiti") {
        if (!Array.isArray(orari.fasce) || !orari.fasce.length)
          return `Inserisci almeno un giorno e un orario per il ${anno}° anno.`;
        for (const fascia of orari.fasce) {
          if (!fascia.giorno || !fascia.inizio || !fascia.fine || fascia.fine <= fascia.inizio)
            return `Controlla il giorno e gli orari del ${anno}° anno: l'ora finale deve essere successiva all'inizio.`;
        }
      }
    }
    return "";
  }

  async function salvaImpostazioni(e) {
    e.preventDefault();
    if (!modifica || operazione || caricamento) return;
    const errore = controllaImpostazioni();
    if (errore) { setMessaggio(errore); return; }
    if (!parrocchiaId) { setMessaggio("Parrocchia non disponibile: torna alla dashboard e riprova."); return; }
    const nuovoAnno = Boolean(annoConfiguratoPrecedente.current &&
      annoConfiguratoPrecedente.current !== impostazioni.anno);
    setOperazione(true);
    let idoneitaDaSalvare = moduloIdoneita;
    if (modalitaCresima && pdfIdoneitaScelto && ["attestazione","dichiarazione"].includes(moduloIdoneita?.modalita)) {
      const percorso = `${parrocchiaId}/modulo-idoneita-cresima.pdf`;
      try {
        const firma = await pdfIdoneitaScelto.slice(0,5).text();
        if (firma !== "%PDF-") throw new Error("Il file selezionato non è un PDF valido.");
        const {error: uploadError} = await supabase.storage.from("ars-comunione-moduli-pubblici").upload(percorso,pdfIdoneitaScelto,{upsert:true,contentType:"application/pdf",cacheControl:"0"});
        if (uploadError) throw uploadError;
        idoneitaDaSalvare = {...moduloIdoneita,pdf_percorso:percorso,pdf_aggiornato_il:new Date().toISOString()};
        setModuloIdoneita(idoneitaDaSalvare); setPdfIdoneitaScelto(null);
      } catch (err) {setOperazione(false);setMessaggio("Caricamento PDF non riuscito: " + (err.message || "Errore sconosciuto"));return;}
    }
    const datiDaSalvare = {
      parrocchia_id: parrocchiaId,
      anno_pastorale: impostazioni.anno,
      durata: Number(impostazioni.durata),
      date_iscrizioni: modalitaCresima ? Object.fromEntries(anniCresima.map(n=>[n,{apertura:"",chiusura:"",...impostazioni.date[n]}])) : impostazioni.date,
      informazioni: impostazioni.informazioni,
      certificato_battesimo_interno_obbligatorio: impostazioni.certificatoBattesimoInternoObbligatorio,
      orari_catechismo: orariCatechismo,
      ...(modalitaCresima && moduloIdoneita ? {modulo_idoneita: idoneitaDaSalvare} : {}),
      aggiornato_il: new Date().toISOString(),
      // L'inizio di un nuovo anno pastorale non eredita automaticamente la
      // modalita' e le quote dell'anno precedente.
      ...(nuovoAnno ? {modalita_contribuzione:"quota_stabilita",
        quota_anno_1:null,quota_anno_2:null,quota_anno_3:null,...(modalitaCresima?{quote_per_anno:{}}:{})} : {}),
    };
    const { error } = gestioneCondivisa
      ? await supabase.rpc(rpcImpostazioni, {p_parrocchia_id:parrocchiaId,p_operazione:"salva",p_dati:datiDaSalvare})
      : await supabase.from(tabellaImpostazioni).upsert(datiDaSalvare, { onConflict: "parrocchia_id" });
    setOperazione(false);
    if (error) { setMessaggio("Salvataggio non riuscito: " + error.message); return; }
    modificaRichiesta.current = false;
    annoConfiguratoPrecedente.current = impostazioni.anno;
    setSalvato(true);
    setModifica(false);
    setMessaggio("Impostazioni salvate correttamente.");
  }

  // Due percorsi chiari: modello Ars Liturgica oppure testo libero della parrocchia.
  // Il testo pubblicato resta sempre invariato fino a una nuova pubblicazione.
  function applicaSceltaInformativa(tipo) {
    privacyModificaRichiesta.current = true;
    setPrivacyScelta(tipo);
    setPrivacyTesto(tipo === "modello"
      ? (modalitaCresima ? modelloPrivacyComunione(parrocchiaPrivacy, nomeParrocchia, impostazioni.anno).replaceAll("Prima Comunione", "Cresima").replace("della famiglia e del minore", "del cresimando e, se minorenne, della famiglia").replace("Firma del genitore o tutore:", "Firma del cresimando adulto o del genitore/tutore:") : modelloPrivacyComunione(parrocchiaPrivacy, nomeParrocchia, impostazioni.anno))
      : "");
    setPrivacyModifica(true);
    setPrivacyAnteprima(false);
    setPrivacyMessaggio(tipo === "modello"
      ? (modalitaCresima ? "Modello inserito. Puoi completare, modificare o eliminare liberamente i campi proposti." : "Modello inserito. Completa i campi tra parentesi quadre prima della pubblicazione.")
      : "Scrivi qui il testo della parrocchia oppure incolla quello fornito dalla Diocesi."
    );
  }

  function scegliInformativa(tipo) {
    if (caricamento || privacyOperazione || confermaCambioInformativa) return;
    if (privacyScelta === tipo && privacyModifica) return;
    if (privacyTesto.trim()) {
      setConfermaCambioInformativa({ tipo });
      return;
    }
    applicaSceltaInformativa(tipo);
  }

  function confermaSceltaInformativa() {
    if (!confermaCambioInformativa || caricamento || privacyOperazione) return;
    const tipo = confermaCambioInformativa.tipo;
    setConfermaCambioInformativa(null);
    applicaSceltaInformativa(tipo);
  }

  async function pubblicaPrivacy() {
    if (!parrocchiaId) {
      setPrivacyMessaggio("Parrocchia non disponibile: torna alla dashboard e riprova.");
      return;
    }
    if (!privacyModifica || privacyOperazione || caricamento) return;
    const testo = privacyTesto.trim();
    if (modalitaCresima && !testo) {
      setPrivacyMessaggio("Inserisci il testo dell’informativa prima di pubblicarla.");
      return;
    }
    if (!modalitaCresima && testo.length < 300) {
      setPrivacyMessaggio("Il testo è incompleto: compila l'informativa prima di pubblicarla.");
      return;
    }
    if (!modalitaCresima && /\[[^\]\r\n]+\]/.test(testo)) {
      setPrivacyMessaggio("Completa o rimuovi tutti i campi tra parentesi quadre prima di pubblicare.");
      return;
    }
    const precedente = privacyPubblicata.current;
    if (testo === precedente.testo.trim()) {
      setPrivacyMessaggio("Il testo coincide con la versione già pubblicata.");
      setPrivacyModifica(false);
      return;
    }
    const versione = prossimaVersionePrivacy(precedente.versione);
    setPrivacyOperazione(true);
    setPrivacyMessaggio("");
    // Controllo versione: evita di sovrascrivere una revisione pubblicata altrove.
    let risultato;
    if (gestioneCondivisa) {
      risultato = await supabase.rpc(rpcImpostazioni, {
        p_parrocchia_id:parrocchiaId,p_operazione:"privacy",
        p_dati:{informativa_privacy_testo:testo,informativa_privacy_versione:versione},
        p_versione_precedente:precedente.versione || null
      });
    } else {
      let query = supabase.from(tabellaImpostazioni)
        .update({ informativa_privacy_testo: testo,
                  informativa_privacy_versione: versione,
                  aggiornato_il: new Date().toISOString() })
        .eq("parrocchia_id", parrocchiaId);
      if (precedente.versione) query = query.eq("informativa_privacy_versione", precedente.versione);
      else query = query.is("informativa_privacy_versione", null);
      risultato = await query.select("informativa_privacy_versione").maybeSingle();
    }
    const { data, error } = risultato;
    setPrivacyOperazione(false);
    if (error) {
      setPrivacyMessaggio("Pubblicazione non riuscita: " + error.message);
      return;
    }
    if (!data || data.informativa_privacy_versione !== versione) {
      setPrivacyMessaggio("Informativa non aggiornata. Potrebbe essere stata modificata da un altro operatore: ricarica la pagina prima di riprovare.");
      return;
    }
    privacyPubblicata.current = { testo, versione };
    setPrivacyTesto(testo);
    setPrivacyVersione(versione);
    privacyModificaRichiesta.current = false;
    setPrivacyModifica(false);
    setPrivacyMessaggio(`Informativa versione ${versione} pubblicata correttamente.`);
  }

  function stampaInformativa() {
    if (!privacyTesto.trim()) {
      setPrivacyMessaggio("Inserisci prima il testo dell'informativa.");
      return;
    }
    setPrivacyStampa(true);
    setPrivacyAnteprima(true);
    setPrivacyMessaggio("");
    // Il layout di stampa cambia soltanto per l'informativa.
    window.setTimeout(() => {
      window.print();
      setPrivacyStampa(false);
    }, 80);
  }

  function stampaVolantino() {
    const errore = controllaImpostazioni();
    if (errore) { setMessaggio(errore); return; }
    if (!nomeParrocchia.trim()) {
      setMessaggio("Nome della parrocchia non disponibile. Riprova dalla dashboard.");
      return;
    }
    setAnteprima(true);
    setMessaggio("");
    window.setTimeout(() => window.print(), 50);
  }

  function formattaData(valore) {
    if (!valore) return "Da definire";
    const [anno, mese, giorno] = valore.split("-");
    return `${giorno}/${mese}/${anno}`;
  }

  if (!modalitaCresima && scelto === "battesimo") return <BattesimoParroco key={`battesimo:${parrocchiaId}`} parrocchiaId={parrocchiaId} nomeParrocchia={nomeParrocchia} stile={STILE} tornaDashboard={() => {setScelto(null);setSezione(null);}} />;

  if (!modalitaCresima && scelto === "cresima") return <SacramentiParroco key={`cresima:${parrocchiaId}`} modalitaCresima parrocchiaId={parrocchiaId} nomeParrocchia={nomeParrocchia} tornaDashboard={() => {setScelto(null);setSezione(null);}} />;

  if (annoGestioneEconomica) return <GestioneEconomicaComunione
    key={`${parrocchiaId}:${annoGestioneEconomica}`} parrocchiaId={parrocchiaId}
    nomeParrocchia={nomeParrocchia} anno={annoGestioneEconomica}
    onIndietro={() => { setRipresaSituazioneEconomica(true); setAnnoGestioneEconomica(null); }} />;

  return (
    <main className={`ars-sacramenti-parroco ${gestioneCondivisa ? "ars-sacramenti-condivisa" : ""} ${privacyStampa ? "ars-privacy-stampa-attiva" : ""}`}>
      <style>{STILE}</style>
      {confermaCambioInformativa && (
        <div className="ars-sac-conferma-sfondo">
          <section
            className="ars-sac-conferma-finestra"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="ars-sac-conferma-titolo"
            aria-describedby="ars-sac-conferma-descrizione"
            ref={finestraConferma}
          >
            <div className="ars-sac-conferma-simbolo" aria-hidden="true">!</div>
            <h3 id="ars-sac-conferma-titolo">Vuoi sostituire il testo?</h3>
            <p id="ars-sac-conferma-descrizione">
              {confermaCambioInformativa.tipo === "modello"
                ? "Il testo nell'editor verrà sostituito con il modello Ars Liturgica."
                : "Il testo nell'editor verrà cancellato, così potrai scrivere o incollare la tua informativa."}
            </p>
            <p className="ars-sac-conferma-nota">
              {privacyPubblicata.current.testo.trim()
                ? "L'informativa già pubblicata resterà invariata fino a una nuova pubblicazione."
                : "Il testo attuale non è stato pubblicato e andrà perso se continui."}
            </p>
            <div className="ars-sac-conferma-pulsanti">
              <button type="button" className="ars-sac-conferma-annulla"
                ref={pulsanteAnnullaConferma}
                onClick={() => setConfermaCambioInformativa(null)}>
                Annulla
              </button>
              <button type="button" className="ars-sac-conferma-continua"
                onClick={confermaSceltaInformativa}>
                {confermaCambioInformativa.tipo === "modello" ? "Usa il modello" : "Svuota l'editor"}
              </button>
            </div>
          </section>
        </div>
      )}
      <button type="button" className="ars-sac-indietro" onClick={indietro}>
        ← {sezione ? nomeSacramento : gestioneCondivisa ? (modalitaCresima ? "Torna alla Cresima" : "Torna alla Prima Comunione") : sacramento ? "Tutti i Sacramenti" : "Torna alla dashboard"}
      </button>
      <header className="ars-sac-header">
        <h2>{modalitaCresima && sezione === "registro" ? "Registro delle Cresime" : sacramento ? sacramento.nome : "Sacramenti"}</h2>
        <p>{modalitaCresima && sezione === "registro" ? "Registrazione, consultazione, stampe e certificati" : sacramento ? sacramento.descrizione : "Battesimo, Prima Comunione, Cresima e Matrimonio"}</p>
      </header>
      {!sacramento ? (
        <div className="ars-sac-griglia">
          {sacramenti.map((s) => (
            <button type="button" className="ars-sac-card" key={s.id}
              onClick={() => { setScelto(s.id); setSezione(null); }} aria-label={`${s.nome} — ${s.descrizione}`}>
              <span className="ars-sac-simbolo" aria-hidden="true"><Simbolo tipo={s.id} /></span>
              <strong>{s.nome}</strong>
              <span className="ars-sac-descrizione">{s.descrizione}</span>
            </button>
          ))}
        </div>
      ) : sacramento.id !== "comunione" && !modalitaCresima ? (
        <section className="ars-sac-dettaglio">
          <span className="ars-sac-simbolo ars-sac-simbolo-grande" aria-hidden="true"><Simbolo tipo={sacramento.id} /></span>
          <h3>{sacramento.nome}</h3>
          <p>La gestione di questo Sacramento sarà disponibile prossimamente.</p>
        </section>
      ) : !sezioneAttiva ? (
        <>
        {modalitaCresima && <section className="ars-sac-dettaglio" style={{background:"#fffaf0",border:"1px solid #d7c39e",borderRadius:16,padding:24,marginBottom:16,textAlign:"center"}}><span className="ars-sac-simbolo"><Simbolo tipo="cresima" /></span><h3>Il Sacramento della Cresima</h3><h4>Prosecuzione del cammino di fede</h4><div style={{borderTop:"1px solid #d7c39e",margin:"18px auto 0",paddingTop:18,maxWidth:760}}>
          <h4 style={{fontStyle:"italic"}}>Il dono dello Spirito Santo</h4>
          <p style={{fontStyle:"italic",fontWeight:600}}>«La fede non la viviamo da soli, la viviamo insieme.»</p>
          <p>La Cresima non rappresenta la conclusione del cammino cristiano, ma una nuova tappa nella vita di fede. Attraverso il dono dello Spirito Santo riceviamo la forza e il coraggio di seguire Gesù, di testimoniare il Vangelo e di perseverare nella fede.</p>
          <p>Il Santo Padre Leone XIV invita i cresimandi a custodire la gioia dell'incontro con Cristo, a continuare a partecipare alla vita della comunità parrocchiale e a diventare testimoni dell'amore di Dio nelle proprie famiglie, tra gli amici e nella vita quotidiana.</p>
          <div style={{borderTop:"1px solid #d7c39e",marginTop:18,paddingTop:14}}>
            <strong>Papa Leone XIV</strong>
            <p style={{fontSize:"0.9em"}}>Citazione e riflessione dal saluto ai cresimandi dell'Arcidiocesi Metropolitana di Genova — 16 maggio 2026.</p>
            <a href="https://www.vatican.va/content/leo-xiv/it/speeches/2026/may/documents/20260516-cresimandi-genova.html" target="_blank" rel="noopener noreferrer" style={{color:"#705219",textDecoration:"underline"}}>Leggi il discorso integrale del Santo Padre</a>
          </div>
        </div></section>}
        <div className="ars-sac-griglia ars-sac-griglia-sezioni">
          {sezioni.map((s, i) => (
            <button type="button" key={s.id} className="ars-sac-card ars-sac-card-sezione"
              disabled={modalitaCresima && !["impostazioni", "quote", "iscrizioni", "catechisti", "gruppi", "incontri", "presenze", "celebrazioni", "registro"].includes(s.id)} onClick={() => { setSezione(s.id); setMessaggio(""); }}>
              <span className="ars-sac-numero">{String(i + 1).padStart(2, "0")}</span>
              {!modalitaCresima && s.id === "registro" && <img src="/registro-prime-comunioni.webp" alt="" style={{width:100,maxWidth:"100%",height:132,objectFit:"contain",borderRadius:5}} />}
              <strong>{s.nome}</strong>
              <span className="ars-sac-descrizione">{s.descrizione}</span>
              {modalitaCresima && s.id === "iscrizioni" && alertCresima?.incomplete > 0 && <span role="status" style={{color:"#a52727",fontWeight:700}}>{alertCresima.incomplete} {alertCresima.incomplete===1?"iscrizione incompleta":"iscrizioni incomplete"}</span>}
              {modalitaCresima && s.id === "iscrizioni" && alertCresima?.rinviabili > 0 && <span style={{color:"#805915",fontWeight:600}}>{alertCresima.rinviabili} da integrare durante il percorso</span>}
              {modalitaCresima && s.id === "iscrizioni" && alertCresima?.errore && <span style={{color:"#805915"}}>Contatore non disponibile</span>}
              {s.id === "impostazioni" && <span className="ars-sac-etichetta">Prima fase</span>}
              {modalitaCresima && !["impostazioni", "quote", "iscrizioni", "catechisti", "gruppi", "incontri", "presenze", "celebrazioni", "registro"].includes(s.id) && <span className="ars-sac-etichetta">In preparazione</span>}
            </button>
          ))}
        </div></>
      ) : sezione === "impostazioni" ? (
        <section className="ars-sac-pannello">
          <h3>Impostazioni anno catechistico</h3>
          <p>Definisci l'anno pastorale, le iscrizioni e gli eventuali giorni e orari del Catechismo.</p>
          {modalitaCresima && <details className="ars-com-istruzioni-quote"><summary>? Come utilizzare questa pagina</summary><h4>Durata del percorso catechistico</h4><p>Indica il numero di anni previsto per il percorso di preparazione al Sacramento della Cresima, secondo le disposizioni ecclesiastiche applicabili alla tua parrocchia.</p><p>Ars Liturgica è predisposta anche per la gestione di percorsi catechistici di durata superiore a un anno.</p><p>Qualora fosse necessario adottare un percorso pluriennale, sarà sufficiente indicare il numero di anni desiderato. Il sistema attiverà automaticamente tutte le funzionalità relative agli anni successivi, comprese le procedure di rinnovo delle iscrizioni, la gestione delle quote, dei gruppi, dei calendari e dei registri delle presenze.</p><p>Impostando la durata di un solo anno, tali funzionalità non saranno attivate né visualizzate.</p><p role="status">Nota di sviluppo: le procedure di iscrizione, rinnovo e gestione dei gruppi sono ancora in preparazione.</p></details>}
          <form className="ars-sac-form" onSubmit={salvaImpostazioni}>
            <>
            <label>Anno pastorale
              <input type="text" value={impostazioni.anno} placeholder="2026/2027"
                onChange={(e) => aggiorna("anno", e.target.value)} disabled={!modifica || caricamento || operazione} required />
            </label>
            <label>Durata del percorso
              {modalitaCresima ? <input type="number" min="1" max="32767" step="1" required value={impostazioni.durata} onChange={e=>aggiorna("durata",e.target.value)} disabled={!modifica || caricamento || operazione}/> : <select value={impostazioni.durata} onChange={(e) => aggiorna("durata", e.target.value)} disabled={!modifica || caricamento || operazione}>
                <option value="2">2 anni</option>
                <option value="3">3 anni</option>
              </select>}
            </label>
            {(modalitaCresima?anniCresima:[1, 2, 3]).map((anno) => (
              <fieldset className={`ars-sac-anno ${anno > Number(impostazioni.durata) ? "ars-sac-anno-non-previsto" : ""}`} key={anno} disabled={!modifica || caricamento || operazione || anno > Number(impostazioni.durata)}>
                <legend>{modalitaCresima&&!pluriennale?"Periodo di iscrizione":`${anno}° anno ${anno > Number(impostazioni.durata) ? "(non previsto)" : ""}`}</legend>
                <div className="ars-sac-date">
                  <label>Apertura iscrizioni
                    <input type="date" value={(impostazioni.date[anno]?.apertura || "")}
                      onChange={(e) => aggiornaData(anno, "apertura", e.target.value)} />
                  </label>
                  <label>Chiusura iscrizioni
                    <input type="date" value={(impostazioni.date[anno]?.chiusura || "")}
                      onChange={(e) => aggiornaData(anno, "chiusura", e.target.value)} />
                  </label>
                </div>
              </fieldset>
            ))}
            <fieldset className="ars-sac-anno ars-sac-orari-sezione" disabled={!modifica || caricamento || operazione}>
              <legend>Giorni e orari del Catechismo</legend>
              <p className="ars-sac-orari-intro">Puoi indicare gli orari già stabiliti, oppure comunicarli alle famiglie in seguito. I gruppi e le assegnazioni saranno organizzati nella card «{modalitaCresima ? "Gruppi di catechismo" : "Gruppi di catechismo e chat"}».</p>
              {(modalitaCresima?anniCresima:[1, 2, 3].filter((anno) => anno <= Number(impostazioni.durata))).map((anno) => {
                const configOrari = orariAnno(anno);
                const definiti = configOrari.stato === "definiti";
                return <div className="ars-sac-orari-anno" key={anno}>
                  {(!modalitaCresima||pluriennale)&&<h4>{anno}° anno</h4>}
                  <label className="ars-sac-orari-stato">Disponibilità degli orari
                    <select value={definiti ? "definiti" : "da_definire"}
                      onChange={(e) => cambiaStatoOrari(anno, e.target.value)}>
                      <option value="da_definire">Giorni e orari da definire</option>
                      <option value="definiti">Giorni e orari già stabiliti</option>
                    </select>
                  </label>
                  {definiti ? <>
                    {(configOrari.fasce || []).map((fascia, indice) => <div className="ars-sac-orari-fascia" key={indice}>
                      <label>Giorno
                        <select value={fascia.giorno} onChange={(e) => aggiornaFascia(anno, indice, "giorno", e.target.value)}>
                          <option value="">Seleziona il giorno</option>
                          {["Lunedì", "Martedì", "Mercoledì", "Giovedì", "Venerdì", "Sabato", "Domenica"].map(giorno =>
                            <option value={giorno} key={giorno}>{giorno}</option>)}
                        </select>
                      </label>
                      <label>Dalle
                        <input type="time" value={fascia.inizio || ""}
                          onChange={(e) => aggiornaFascia(anno, indice, "inizio", e.target.value)} />
                      </label>
                      <label>Alle
                        <input type="time" value={fascia.fine || ""}
                          onChange={(e) => aggiornaFascia(anno, indice, "fine", e.target.value)} />
                      </label>
                      <button type="button" className="ars-sac-orari-rimuovi"
                        onClick={() => eliminaFascia(anno, indice)}>Rimuovi</button>
                    </div>)}
                    <button type="button" className="ars-sac-stampa" onClick={() => aggiungiFascia(anno)}>
                      + Aggiungi giorno e orario
                    </button>
                  </> : <p className="ars-sac-orari-avviso">I giorni e gli orari del Catechismo saranno comunicati dalla Parrocchia non appena definiti. Le famiglie potranno consultarli nel Calendario del Catechismo e riceveranno un avviso nelle Comunicazioni.</p>}
                </div>;
              })}
            </fieldset>
            <fieldset className="ars-sac-anno" disabled={!modifica || caricamento || operazione}>
              <legend>Certificato di Battesimo</legend>
              <p>Se {modalitaCresima ? "il cresimando" : "il bambino"} è stato battezzato in un'altra parrocchia, il certificato è sempre richiesto.</p>
              <label className="ars-com-segreteria-spunta">
                <input type="checkbox" checked={impostazioni.certificatoBattesimoInternoObbligatorio}
                  onChange={e => aggiorna("certificatoBattesimoInternoObbligatorio", e.target.checked)} />
                <span>Richiedi il certificato anche ai {modalitaCresima ? "cresimandi" : "bambini"} battezzati in questa parrocchia.</span>
              </label>
              <p>Se non selezioni questa opzione, il certificato interno non è necessario.</p>
            </fieldset>
            {modalitaCresima && moduloIdoneita && <ModuloIdoneitaCresima valore={moduloIdoneita} onChange={setModuloIdoneita} disabilitato={!modifica || caricamento || operazione} nomeParrocchia={nomeParrocchia} anno={impostazioni.anno} parrocchiaId={parrocchiaId} pdfScelto={pdfIdoneitaScelto} setPdfScelto={setPdfIdoneitaScelto} />}
            <label className="ars-sac-intera">Informazioni e istruzioni per le famiglie
              <textarea rows="6" value={impostazioni.informazioni}
                placeholder="Orari, documenti necessari, incontri informativi e altre comunicazioni..."
                onChange={(e) => aggiorna("informazioni", e.target.value)} disabled={!modifica || caricamento || operazione} />
            </label>
            </>
            <div className="ars-sac-form-footer">
              <div className="ars-sac-azioni">
                {modifica ? <button key="salva-impostazioni" type="submit" className="ars-sac-conferma" disabled={caricamento || operazione}>{operazione ? "Salvataggio..." : salvato ? "Salva modifiche" : "Salva impostazioni"}</button>
                  : <button key="modifica-impostazioni" type="button" className="ars-sac-conferma" onClick={(e) => { e.preventDefault(); modificaRichiesta.current = true; setModifica(true); setMessaggio(""); }}>Modifica impostazioni</button>}
                <button type="button" className="ars-sac-stampa" onClick={() => setAnteprima((v) => !v)}>{anteprima ? "Chiudi anteprima" : "Anteprima volantino"}</button>
                {anteprima && <button type="button" className="ars-sac-stampa" onClick={stampaVolantino}>Stampa volantino</button>}
              </div>
            </div>
          </form>
          {messaggio && <p className="ars-sac-messaggio" role="status">{messaggio}</p>}
          <div className={`ars-sac-volantino ${anteprima ? "" : "ars-sac-volantino-nascosto"}`} aria-label="Volantino per le famiglie">
            <div className="ars-sac-volantino-interno">
              <div className="ars-sac-volantino-parrocchia">{nomeParrocchia ? `Parrocchia ${nomeParrocchia.replace(/^parrocchia\s+/i, "")}` : "Parrocchia"}</div>
              <div className="ars-sac-volantino-simbolo"><Simbolo tipo={modalitaCresima ? "cresima" : "comunione"} /></div>
              <h1>{nomeSacramento}</h1>
              <h2>Anno catechistico {impostazioni.anno}</h2>
              <div className="ars-sac-volantino-linea" />
              <h3>Iscrizioni al catechismo</h3>
              {(modalitaCresima?anniCresima:[1, 2, 3].filter((anno) => anno <= Number(impostazioni.durata))).map((anno) => (
                <div className="ars-sac-volantino-anno" key={anno}>
                  {(!modalitaCresima||pluriennale)&&<strong>{anno}° anno</strong>}
                  <span>Apertura: {formattaData((impostazioni.date[anno]?.apertura || ""))}</span>
                  <span>Chiusura: {formattaData((impostazioni.date[anno]?.chiusura || ""))}</span>
                </div>
              ))}
              <div className="ars-sac-volantino-info">
                <h3>Giorni e orari del Catechismo</h3>
                {(modalitaCresima?anniCresima:[1, 2, 3].filter((anno) => anno <= Number(impostazioni.durata))).map((anno) => {
                  const configOrari = orariAnno(anno);
                  const fasce = configOrari.stato === "definiti" ? (configOrari.fasce || []) : [];
                  return <p key={anno}>{(!modalitaCresima||pluriennale)&&<strong>{anno}° anno:</strong>} {fasce.length
                    ? fasce.map((f) => `${f.giorno}, ${f.inizio}–${f.fine}`).join("; ")
                    : "Giorni e orari saranno comunicati dalla Parrocchia."}</p>;
                })}
              </div>
              {impostazioni.informazioni.trim() && <div className="ars-sac-volantino-info">
                <h3>Informazioni per le famiglie</h3>
                <p>{impostazioni.informazioni}</p>
              </div>}
              <div className="ars-sac-volantino-fine">La comunità parrocchiale vi aspetta</div>
            </div>
          </div>

          <div className="ars-sac-privacy-pannello" aria-label={`Modalità di firma ${nomeSacramento}`}>
            <h3>Firma e conferma della domanda</h3>
            <p>{modalitaCresima ? "Scegli come il cresimando adulto o il genitore/tutore può sottoscrivere la domanda. Senza account si usa la firma cartacea." : "Scegli come i genitori possono sottoscrivere la domanda. La segreteria usa sempre la firma cartacea quando il genitore non ha un account."}</p>
            <div className="ars-com-scelta-firma" role="radiogroup" aria-label="Modalità di conferma consentita">
              {[
                {id:"app",titolo:"Conferma nell'app",nota:modalitaCresima ? "Il richiedente legge e conferma la domanda online." : "Il genitore legge e conferma la domanda direttamente online."},
                {id:"cartacea",titolo:"Firma su carta",nota:modalitaCresima ? "Il richiedente stampa e firma la domanda." : "Il genitore stampa e firma la domanda."},
                {id:"entrambe",titolo:"Entrambe le modalità",nota:modalitaCresima ? "Il richiedente sceglie come confermare la domanda." : "Il genitore sceglie come confermare la domanda."},
              ].map(opzione => <label key={opzione.id}
                className={`ars-com-firma-opzione ${modalitaFirme === opzione.id ? "ars-com-firma-opzione-attiva" : ""}`}>
                <input type="radio" name="modalita-firma-parroco" value={opzione.id}
                  checked={modalitaFirme === opzione.id} disabled={modalitaFirmeSalva}
                  onChange={() => {setModalitaFirme(opzione.id);setModalitaFirmeMessaggio("");}} />
                <span><strong>{opzione.titolo}</strong><small>{opzione.nota}</small></span>
              </label>)}
            </div>
            <div className="ars-sac-privacy-azioni"><button type="button"
              className="ars-sac-conferma" disabled={modalitaFirmeSalva}
              onClick={salvaModalitaFirme}>{modalitaFirmeSalva ? "Salvataggio…" : "Salva modalità di firma"}</button></div>
            {modalitaFirmeMessaggio && <p role="status" className="ars-sac-privacy-stato">{modalitaFirmeMessaggio}</p>}
            <p className="ars-sac-privacy-nota">La conferma nell'app permette {modalitaCresima ? "al richiedente" : "al genitore"} di sottoscrivere la domanda di iscrizione,
              dichiarando di averne letto e accettato il contenuto. Il sistema registra la conferma e la conserva insieme alla domanda.</p>
          </div>

          <div className="ars-sac-privacy-pannello" aria-label={`Informativa privacy ${nomeSacramento}`}>
            <h3>Informativa privacy per le iscrizioni</h3>
            <p>Scegli come preparare l'informativa della tua parrocchia:</p>
            <div className="ars-sac-privacy-scelte" role="group" aria-label="Come preparare l'informativa">
              <button type="button"
                className={`ars-sac-privacy-scelta ${privacyScelta === "modello" ? "ars-sac-privacy-scelta-attiva" : ""}`}
                aria-pressed={privacyScelta === "modello"}
                onClick={() => scegliInformativa("modello")}
                disabled={caricamento || privacyOperazione}>
                <strong>Usa l'informativa Ars Liturgica</strong>
                <span>Un modello con i dati della parrocchia, che puoi modificare.</span>
              </button>
              <button type="button"
                className={`ars-sac-privacy-scelta ${privacyScelta === "personale" ? "ars-sac-privacy-scelta-attiva" : ""}`}
                aria-pressed={privacyScelta === "personale"}
                onClick={() => scegliInformativa("personale")}
                disabled={caricamento || privacyOperazione}>
                <strong>Scrivi o incolla la tua informativa</strong>
                <span>Puoi anche incollare il testo fornito dalla tua Diocesi.</span>
              </button>
            </div>
            <p className="ars-sac-privacy-stato">
              {privacyVersione ? `Versione pubblicata: ${privacyVersione}` : "Nessuna informativa ancora pubblicata"}
            </p>
            {!privacyModifica && <div className="ars-sac-privacy-azioni">
              <button type="button" className="ars-sac-stampa"
                onClick={() => { privacyModificaRichiesta.current = true; setPrivacyModifica(true); setPrivacyMessaggio(""); }}>
                Modifica il testo già pubblicato
              </button>
            </div>}
            {(privacyScelta || privacyTesto.trim()) ? <>
              <label className="ars-sac-privacy-etichetta">Testo dell'informativa
                <textarea value={privacyTesto} rows={16} maxLength={30000}
                  disabled={!privacyModifica || caricamento || privacyOperazione}
                  onChange={(e) => { privacyModificaRichiesta.current = true; setPrivacyTesto(e.target.value); setPrivacyMessaggio(""); }}
                  placeholder="Scrivi qui la tua informativa oppure incolla quella della Diocesi" />
              </label>
              <p className="ars-sac-privacy-nota">{modalitaCresima ? "Prima di pubblicare l’informativa, verifica che il testo sia adeguato alle esigenze della tua parrocchia. Puoi completare, modificare o eliminare liberamente i campi proposti. La responsabilità del contenuto pubblicato è della parrocchia. Le iscrizioni già presentate conserveranno la versione letta al momento dell’invio." : "Prima di pubblicare, controlla che il testo sia completo e adatto alla tua parrocchia. Se utilizzi il modello Ars Liturgica, completa i campi tra parentesi quadre. Le iscrizioni già presentate conserveranno la versione letta al momento dell'invio."}</p>
              <div className="ars-sac-privacy-azioni">
                {privacyModifica && <button type="button" className="ars-sac-conferma"
                  onClick={pubblicaPrivacy} disabled={caricamento || privacyOperazione}>
                  {privacyOperazione ? "Pubblicazione..." : "Pubblica informativa"}
                </button>}
                <button type="button" className="ars-sac-stampa"
                  onClick={() => setPrivacyAnteprima((v) => !v)} disabled={!privacyTesto.trim()}>
                  {privacyAnteprima ? "Chiudi anteprima" : "Anteprima informativa"}
                </button>
                <button type="button" className="ars-sac-stampa"
                  onClick={stampaInformativa} disabled={!privacyTesto.trim()}>Stampa informativa</button>
              </div>
            </> : <p className="ars-sac-privacy-nota">Seleziona una delle due possibilità per iniziare.</p>}
            {privacyMessaggio && <p className="ars-sac-messaggio" role="status">{privacyMessaggio}</p>}
            {privacyAnteprima && <div className="ars-sac-privacy-stampa" aria-label="Anteprima informativa privacy">
              <p className="ars-sac-privacy-marcatura">
                {privacyTesto.trim() === privacyPubblicata.current.testo.trim() && privacyVersione
                  ? `Informativa pubblicata — versione ${privacyVersione}`
                  : "BOZZA DA COMPLETARE — NON PUBBLICATA"}
              </p>
              <div className="ars-sac-privacy-testo">{privacyTesto}</div>
            </div>}
          </div>
        </section>
      ) : modalitaCresima && sezione === "quote" ? (
        <QuoteCresimaParroco gestioneCondivisa={gestioneCondivisa} key={`cresima:${parrocchiaId}`} parrocchiaId={parrocchiaId} annoAttivo={impostazioni.anno} nomeParrocchia={nomeParrocchia} />
      ) : modalitaCresima && sezione === "iscrizioni" ? (
        <IscrizioniCresima key={`cresima-iscrizioni:${parrocchiaId}`} gestore parrocchiaId={parrocchiaId} nomeParrocchia={nomeParrocchia} annoAttivo={impostazioni.anno} />
      ) : modalitaCresima && sezione === "catechisti" ? (
        <CatechistiCresimaParroco key={`catechisti-cresima:${parrocchiaId}`} parrocchiaId={parrocchiaId} gestioneCondivisa={gestioneCondivisa} />
      ) : modalitaCresima && sezione === "gruppi" ? (
        <GruppiCresimaParroco key={`gruppi-cresima:${parrocchiaId}`} parrocchiaId={parrocchiaId} />
      ) : modalitaCresima && sezione === "incontri" ? (
        <CalendarioCresima key={`calendario-cresima:${parrocchiaId}`} parrocchiaId={parrocchiaId} />
      ) : modalitaCresima && sezione === "presenze" ? (
        <RegistroPresenzeCresima key={`presenze-cresima:${parrocchiaId}`} parrocchiaId={parrocchiaId} nomeParrocchia={nomeParrocchia} />
      ) : modalitaCresima && sezione === "celebrazioni" ? (
        <VersoCresima key={`verso-cresima:${parrocchiaId}:${impostazioni.anno}`} parrocchiaId={parrocchiaId} annoPastorale={impostazioni.anno} nomeParrocchia={nomeParrocchia} />
      ) : modalitaCresima && sezione === "registro" ? (
        <RegistroCresime key={`registro-cresima:${parrocchiaId}`} parrocchiaId={parrocchiaId} onIndietro={() => setSezione(null)} />
      ) : modalitaCresima ? (
        <section className="ars-sac-dettaglio"><p>Questa funzione della Cresima è in preparazione.</p></section>
      ) : sezione === "catechisti" ? (
        <CatechistiComunioneParroco key={[parrocchiaId, impostazioni.anno].join("-")}
          parrocchiaId={parrocchiaId} annoPastorale={impostazioni.anno} gestioneCondivisa={gestioneCondivisa} />
      ) : sezione === "gruppi" ? (
        <GruppiChatComunione key={[parrocchiaId, impostazioni.anno, impostazioni.durata].join("-")}
          parrocchiaId={parrocchiaId} annoPastorale={impostazioni.anno} durata={impostazioni.durata} />
      ) : sezione === "incontri" ? (
        <CalendarioCatechismo key={[parrocchiaId, impostazioni.anno].join("-")} parrocchiaId={parrocchiaId} annoPastorale={impostazioni.anno} />
      ) : sezione === "presenze" ? (
        <RegistroPresenze key={[parrocchiaId, impostazioni.anno].join("-")} parrocchiaId={parrocchiaId} annoPastorale={impostazioni.anno} nomeParrocchia={nomeParrocchia} />
      ) : sezione === "comunicazioni" ? (
        <AttivitaCatechismoParroco parrocchiaId={parrocchiaId}
          annoPastorale={impostazioni.anno} durata={impostazioni.durata} />
      ) : sezione === "celebrazioni" ? (
        <VersoPrimaComunione key={[parrocchiaId, impostazioni.anno].join("-")} parrocchiaId={parrocchiaId} annoPastorale={impostazioni.anno} />
      ) : sezione === "registro" ? (
        <RegistroPrimeComunioni key={parrocchiaId} parrocchiaId={parrocchiaId} onIndietro={() => setSezione(null)} />
      ) : sezione === "quote" ? (
        <QuoteComunioneParroco gestioneCondivisa={gestioneCondivisa} key={parrocchiaId} parrocchiaId={parrocchiaId} annoAttivo={impostazioni.anno} nomeParrocchia={nomeParrocchia} onGestisciPagamenti={gestioneCondivisa ? undefined : onGestisciPagamentiComunione || setAnnoGestioneEconomica} tornaDashboard={tornaDashboard} sezioneIniziale={ripresaSituazioneEconomica ? "situazione" : "quote"} />
      ) : sezione === "iscrizioni" ? (
        <IscrizioniComunioneParroco parrocchiaId={parrocchiaId}
          nomeParrocchia={nomeParrocchia} annoAttivo={impostazioni.anno} />
      ) : (
        <section className="ars-sac-dettaglio">
          <h3>{sezioneAttiva.nome}</h3>
          <p>Questa funzione sarà attivata nelle prossime fasi.</p>
        </section>
      )}
    </main>
  );
}

const STILE = `
/* Card 04 Cresima: pulsanti coerenti con le schede esistenti. */
.ars-cres-cat .ars-sac-azione{border:1px solid #a67a29;border-radius:9px;background:#a67a29;color:white;padding:9px 12px;font:inherit;font-weight:650;cursor:pointer}
.ars-cres-cat .ars-sac-azione-chiara{background:#fffdf8;color:#795a24}
.ars-cres-cat .ars-sac-azione:disabled{opacity:.55;cursor:not-allowed}
.ars-cres-cat .ars-com-cat-elenco h4{margin:0 0 12px;font:700 1.18rem Georgia,serif;color:#274d59}
.ars-cres-cat-sezioni{display:grid;gap:22px;margin-top:18px}
.ars-cres-cat-area{border:1px solid #d5dfd6;border-radius:14px;padding:20px;background:#fff}
.ars-cres-cat-area-responsabili{border-color:#e2d2b3}
.ars-cres-cat-area h4{font:700 1.35rem Georgia,serif;color:#274d59;margin:0 0 10px}
.ars-cres-cat-area h5{font:700 1.08rem Georgia,serif;color:#274d59;margin:16px 0 8px}
.ars-cres-cat-area p,.ars-cres-cat-area li{line-height:1.55}
.ars-cres-cat-guida{background:#f4f8f5;border:1px solid #d5e0d7;border-radius:10px;padding:12px 16px;margin:12px 0 18px}
.ars-cres-cat-area-responsabili .ars-cres-cat-guida{background:#fbf6eb;border-color:#e7d6b7}
.ars-cres-cat-guida h5{margin:0 0 8px}
.ars-cres-cat-guida ul{padding-left:22px;margin:8px 0}
.ars-cres-cat-guida p{margin:12px 0 0}
.ars-cres-cat-lista{border-top:1px solid #e4d8c6;padding-top:8px;margin-top:20px}
@media(max-width:540px){.ars-cres-cat-area{padding:14px}.ars-cres-cat-guida{padding:10px 12px}}



/* Attività del catechismo: schede compatte e allegre senza appesantire la chat. */
.ars-idee-sezione{max-width:960px;margin:12px auto;color:#2f3c4a}
.ars-idee-intestazione{border-radius:18px;padding:19px 20px;background:linear-gradient(120deg,#f7e6ff,#ddf6fa 55%,#fff1ca);border:1px solid #e6d7df;margin:16px 0}
.ars-idee-intestazione h4{font:700 1.5rem Georgia,serif;color:#4d3b78;margin:3px 0 7px}
.ars-idee-intestazione p{margin:0!important;color:#415e69}.ars-idee-arcobaleno{font-size:1.6rem;letter-spacing:5px}
.ars-idee-guida{border:1px solid #ded9d1;border-radius:10px;padding:10px 14px;margin:10px 0;background:#fffdf8}
.ars-idee-guida summary{cursor:pointer;font-weight:700;color:#3c5870}.ars-idee-guida p{margin:8px 0!important}
.ars-idee-blocco{margin:19px 0 24px}.ars-idee-blocco h5{font-size:1.22rem;color:#4d3b78;margin:0 0 8px}
.ars-idee-sottotitolo{font-size:.94rem;color:#48606d;margin:0 0 11px!important}
.ars-idee-gestione{display:flex;gap:9px;flex-wrap:wrap;margin:12px 0}
.ars-idee-pulsante{border:1px solid #7653be!important;background:#7653be!important;color:white!important;border-radius:10px!important;padding:10px 15px!important;font-weight:700!important;cursor:pointer}
.ars-idee-pulsante--secondario{border-color:#cda9d2!important;background:#f7eafb!important;color:#5d447d!important}
.ars-idee-pulsante:disabled{opacity:.55;cursor:not-allowed}
.ars-idee-modulo{background:#fff9e9;border:1px solid #ecd5a0;border-radius:14px;padding:15px;margin:12px 0;display:grid;gap:10px}
.ars-idee-modulo label,.ars-idee-scelta{display:grid;gap:5px;font-weight:650;color:#3b4b59}
.ars-idee-modulo input,.ars-idee-modulo textarea,.ars-idee-modulo select,.ars-idee-scelta select{box-sizing:border-box;width:100%;padding:10px;border:1px solid #cbbfd2;border-radius:8px;background:white;color:#253643;font:inherit}
.ars-idee-proposta{border:1px solid #ddd5ea;border-radius:14px;padding:14px 16px;margin:10px 0;background:#fcf8ff;box-shadow:0 2px 9px #32125908}
.ars-idee-proposta--sondaggio{background:#f2fbf9;border-color:#bae4dd}
.ars-idee-proposta-capo{display:flex;align-items:flex-start;gap:10px}
.ars-idee-proposta-capo>span{font-size:1.5rem}.ars-idee-proposta-capo strong{display:block;font-size:1.04rem;color:#2a3950;overflow-wrap:anywhere}
.ars-idee-proposta-capo small{display:block;color:#657080;margin-top:3px;font-size:.82rem}
.ars-idee-descrizione{margin:9px 0!important;white-space:pre-wrap;overflow-wrap:anywhere}
.ars-idee-adesioni{display:flex;align-items:center;justify-content:flex-start;flex-wrap:wrap;gap:10px;margin-top:10px}
.ars-idee-aderisci{border:1px solid #328c5a!important;border-radius:11px!important;background:#dbf3e2!important;color:#1d6742!important;padding:9px 13px!important;font-weight:750;cursor:pointer}
.ars-idee-aderisci--attivo{background:#abdcbc!important}
.ars-idee-aderisci:disabled{cursor:not-allowed;opacity:.6}
.ars-idee-nomi{border:1px solid #d3ccd9;border-radius:9px;background:white;padding:8px 11px;font-size:.9rem;max-width:100%}
.ars-idee-nomi summary{cursor:pointer;color:#45536c;font-weight:650}
.ars-idee-nomi-lista{padding-top:8px;display:grid;gap:5px;color:#435166}
.ars-idee-errore{color:#a32a38!important;background:#fff2f0;border:1px solid #f0bdb8;border-radius:8px;padding:10px}
.ars-idee-avviso{color:#2f674d!important;background:#eef9ed;border:1px solid #bbddbe;border-radius:8px;padding:10px}
.ars-idee-aggiorna{display:flex;justify-content:flex-end;margin:8px 0}.ars-idee-aggiorna button{font-size:.85rem;background:none;border:0;text-decoration:underline;color:#52658b;cursor:pointer}
@media(max-width:540px){.ars-idee-intestazione{padding:14px}.ars-idee-proposta{padding:11px}.ars-idee-adesioni{gap:7px}}

/* Aiuto alle quote: discreto e specifico della pagina. */
.ars-com-istruzioni-quote{padding:12px 16px;margin:12px 0;background:#fffaf1;border:1px solid #dfcba6;border-radius:10px}
.ars-com-istruzioni-quote summary{cursor:pointer;color:#173955;font-weight:700}
.ars-com-istruzioni-quote p{line-height:1.5;margin:8px 0 0}
.ars-com-quote-libera{padding:12px 16px;border-radius:10px;background:#f7f5ec;color:#173955;line-height:1.55}
/* Card 03 — Iscrizioni e rinnovi. Stili confinati alla card. */
/* Avvisi brevi per le iscrizioni assistite: leggibili anche da telefono */
.ars-com-avviso-firma{margin:12px 0;padding:12px 14px;background:#fff9ea;border:1px solid #e5cf9b;border-left:4px solid #9f772e;border-radius:9px;color:#493a1e;line-height:1.48;font-size:.92rem}
.ars-com-avviso-firma>strong{display:block;margin-bottom:3px;font-size:1rem}
.ars-com-avviso-firma p{margin:5px 0}
.ars-com-segreteria-apri{display:flex;align-items:center;gap:13px;flex-wrap:wrap;margin:16px 0}
.ars-com-segreteria-apri>p{flex:1;min-width:210px;font-size:.9rem;color:#63706e;margin:0}
.ars-com-segreteria{border:1px solid #d6bd88;border-radius:13px;background:#fffaf0;padding:18px;margin:16px 0 24px}
.ars-com-segreteria-testa h4{font:700 1.25rem Georgia,serif;color:#243c40;margin:0 0 10px}
.ars-com-segreteria-testa p{font-size:.94rem;line-height:1.5;color:#5b6663;margin:6px 0}
.ars-com-segreteria fieldset{border:1px solid #e6d7b9;border-radius:10px;padding:15px;margin:16px 0;background:#fffdf8;min-width:0}
.ars-com-segreteria legend{font:700 1.06rem Georgia,serif;color:#79551f;padding:0 8px}
.ars-com-segreteria-campi{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:13px}
.ars-com-segreteria-campi label,.ars-com-segreteria-deleghe{display:flex;flex-direction:column;gap:6px;font-weight:600;font-size:.91rem;min-width:0}
.ars-com-segreteria-campi input,.ars-com-segreteria-deleghe textarea{box-sizing:border-box;width:100%;min-height:43px;background:#fff;border:1px solid #d8c9a8;border-radius:8px;color:#243c40;padding:9px;font:inherit}
.ars-com-segreteria-deleghe textarea{resize:vertical}
.ars-com-segreteria-nota{margin:12px 0 0;color:#5b6663;font-size:.9rem}
.ars-com-segreteria-privacy p{font-size:.92rem;line-height:1.5;color:#5b6663;margin:0 0 13px}
.ars-com-segreteria-spunta{display:flex;gap:10px;align-items:flex-start;font-weight:600;line-height:1.45;cursor:pointer}
.ars-com-segreteria-spunta input{width:18px;height:18px;flex:none;margin-top:3px;accent-color:#926b27}
.ars-com-segreteria-azioni{display:flex;justify-content:flex-end;gap:12px;flex-wrap:wrap}
.ars-com-segreteria-azioni button,.ars-com-segreteria-apri button{min-height:43px}
.ars-com-segreteria-successo{padding:13px;border:1px solid #b5d7bf;background:#eff8f0;color:#265b38;border-radius:9px;line-height:1.55}
@media(max-width:650px){.ars-com-segreteria-campi{grid-template-columns:1fr}.ars-com-segreteria{padding:12px}}

.ars-com-iscrizioni-pannello{max-width:900px}
.ars-com-filtri-iscrizioni{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin:18px 0}
.ars-com-filtri-iscrizioni label{display:flex;flex-direction:column;gap:6px;font-weight:600}
.ars-com-filtri-iscrizioni :is(input,select){min-height:44px;width:100%;padding:9px;border:1px solid #d8c9a8;border-radius:8px;background:white;color:#243c40;font:inherit}
.ars-com-riepilogo-iscrizioni{display:flex;gap:10px;flex-wrap:wrap;margin:16px 0}
.ars-com-riepilogo-iscrizioni span{border:1px solid #e5d4b2;border-radius:9px;padding:10px 13px;background:#fff8eb}
.ars-com-riepilogo-iscrizioni strong{color:#926b27;font-size:1.2rem}
.ars-com-elenco-iscrizioni{display:flex;flex-direction:column;gap:12px}
.ars-com-riga-iscrizione{border:1px solid #e5d4b2;border-radius:12px;padding:16px;background:#fffefa;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:12px;align-items:center}
.ars-com-anagrafica-iscrizione{display:flex;flex-direction:column;gap:5px;min-width:0}
.ars-com-anagrafica-iscrizione strong{font:700 1.12rem Georgia,serif;color:#243c40}
.ars-com-anagrafica-iscrizione span,.ars-com-anagrafica-iscrizione small{color:#65716f}
.ars-com-stato-ok{color:#276445!important}
.ars-com-stato-attesa{color:#8b642b!important}
.ars-com-scheda-iscrizione{grid-column:1/-1;border-top:1px solid #e5d4b2;padding-top:15px}
.ars-com-intestazione-domanda h3{font:700 1.38rem Georgia,serif;margin:0 0 7px;color:#243c40}
.ars-com-intestazione-domanda h4{font:700 1.07rem Georgia,serif;margin:0 0 8px;color:#243c40}
.ars-com-intestazione-domanda p{margin:0 0 6px;color:#5f6d70}
.ars-com-sezione-domanda{margin:17px 0}
.ars-com-sezione-domanda h5{font:700 1rem Georgia,serif;margin:0 0 9px;color:#795a24}
.ars-com-sezione-domanda dl{display:grid;grid-template-columns:1fr 1fr;gap:9px 14px;margin:0}
.ars-com-sezione-domanda dl>div{border-bottom:1px solid #eee4d2;padding:5px 0;overflow-wrap:anywhere}
.ars-com-sezione-domanda dt{font-size:.83rem;font-weight:600;color:#617072}
.ars-com-sezione-domanda dd{margin:3px 0 0;color:#243c40}
.ars-com-prese-blocco{padding:13px 0;border-top:1px solid #e7d9c2}
.ars-com-prese-blocco:first-of-type{border-top:0;padding-top:0}
.ars-com-prese-blocco h6{font:700 .99rem Georgia,serif;color:#795a24;margin:0 0 10px}
.ars-com-prese-dichiarazione{margin:0 0 12px;color:#243c40;line-height:1.5}
.ars-com-prese-stato{color:#795a24;margin:7px 0}
.ars-com-gestione-documenti{margin:20px 0;border:1px solid #e6d5b4;background:#fffaf1;border-radius:11px;padding:15px}
.ars-com-gestione-documenti h4{font:700 1.05rem Georgia,serif;margin:0 0 12px}
.ars-com-riga-documento{display:flex;gap:10px;align-items:center;justify-content:space-between;flex-wrap:wrap;padding:10px 0;border-bottom:1px solid #eee1c9}
.ars-com-riga-documento:last-of-type{border-bottom:none}
.ars-com-riga-documento>span{font-weight:600;flex:1;min-width:140px}
.ars-com-riga-documento button{padding:8px 13px}
.ars-com-messaggio-documenti{margin:12px 0 0;color:#365d4a}
.ars-com-errore-iscrizioni{color:#a32424!important}
.ars-com-vuoto-iscrizioni{padding:20px;background:#fff8eb;border-radius:8px}
.ars-com-piede-iscrizioni{margin-top:18px}
.ars-com-solo-stampa{display:none}
.ars-com-firme-domanda{margin-top:24px}
.ars-com-firme-domanda p{margin:7px 0}
.ars-com-informativa-stampa{margin-top:25px;padding-top:20px;border-top:1px solid #aaa;break-before:page}
.ars-com-informativa-stampa>div{white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.5;font-size:10pt}
@media(max-width:650px){.ars-com-filtri-iscrizioni{grid-template-columns:1fr}.ars-com-riga-iscrizione{grid-template-columns:1fr}.ars-com-sezione-domanda dl{grid-template-columns:1fr}}
@media print{
  body.ars-com-stampa-iscrizione .ars-sac-volantino,body.ars-com-stampa-iscrizione .ars-sac-privacy-stampa{display:none!important;visibility:hidden!important}
  body.ars-com-stampa-iscrizione *,body.ars-com-stampa-iscrizione .ars-sac-volantino *{visibility:hidden!important}
  body.ars-com-stampa-iscrizione .ars-com-solo-stampa,body.ars-com-stampa-iscrizione .ars-com-solo-stampa *{visibility:visible!important}
  body.ars-com-stampa-iscrizione .ars-com-solo-stampa{display:block!important;position:absolute!important;left:0!important;top:0!important;width:100%!important;box-sizing:border-box!important;background:#fff!important;color:#111!important;margin:0!important;padding:0!important;font:11pt/1.4 Arial,sans-serif!important}
  body.ars-com-stampa-iscrizione .ars-com-sezione-domanda{break-inside:avoid}
  body.ars-com-stampa-iscrizione .ars-com-sezione-domanda dl{grid-template-columns:1fr 1fr}
  body.ars-com-stampa-iscrizione .ars-com-informativa-stampa{break-before:page}
}


.ars-sacramenti-parroco.ars-sacramenti-condivisa{box-sizing:border-box;width:100%;min-height:100vh;max-width:none;margin:0;padding:32px max(18px,calc((100% - 960px)/2));background:#f7f3ed;color:#243c40}
.ars-cres-gruppi{max-width:900px;text-align:left;color:#243c40}
.ars-cres-gruppi *{box-sizing:border-box}
.ars-cres-gruppi h4{font:700 1.18rem Georgia,serif;margin:12px 0;color:#624c2e}
.ars-cres-gruppi-box{padding:16px;margin:14px 0;background:#fffaf0;border:1px solid #e2d2b3;border-radius:12px}
.ars-cres-gruppi-box p{margin:8px 0;color:#3c5154;line-height:1.45}
.ars-cres-gruppi-riepilogo{display:flex;flex-wrap:wrap;gap:12px;margin:12px 0}.ars-cres-gruppi-riepilogo span{flex:1;min-width:105px;background:#f5eddb;border-radius:9px;padding:12px;text-align:center}.ars-cres-gruppi-riepilogo strong{display:block;color:#a67a29;font-size:1.3rem}
.ars-cres-gruppi-campo{display:flex;flex-direction:column;gap:6px;margin:12px 0;font-weight:600}.ars-cres-gruppi-campo input,.ars-cres-gruppi-campo select{width:100%;min-height:42px;padding:9px 12px;border:1px solid #c8b991;border-radius:8px;background:#fffefa;color:#243c40;font:inherit}
.ars-cres-gruppi-spunta{display:flex;gap:10px;align-items:center;padding:9px 8px;margin:5px 0;border:1px solid #e6decb;border-radius:7px;background:#fffefa;cursor:pointer}.ars-cres-gruppi-spunta input{flex:0 0 auto;width:18px;height:18px}.ars-cres-gruppi-spunta small{color:#667679}
.ars-cres-gruppi-secondario{padding:9px 12px;border:1px solid #c4a66a;background:#fffefa;color:#75541e;border-radius:8px;cursor:pointer;font:inherit;font-weight:600}.ars-cres-gruppi button:disabled{opacity:.55;cursor:not-allowed}.ars-cres-gruppi fieldset{margin:12px 0;border:1px solid #e2d2b3;border-radius:9px;padding:10px}

.ars-sacramenti-parroco{max-width:960px;margin:0 auto;padding:18px;color:#243c40}
.ars-sac-header{text-align:center;margin:14px 0 25px}
.ars-sac-header h2{font-family:Georgia,serif;font-size:2rem;color:#243c40;margin:0 0 8px}
.ars-sac-header p{color:#5f6d70;margin:0}
.ars-sac-indietro{border:1px solid #d8c9a8;background:#fffdf8;color:#594c36;border-radius:9px;padding:10px 15px;cursor:pointer}
.ars-sac-griglia{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px;max-width:680px;margin:0 auto}
.ars-sac-card{min-width:0;min-height:205px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:9px;padding:19px 12px;border:1px solid #ddc99f;border-top:3px solid #c69a45;border-radius:15px;background:linear-gradient(155deg,#fffefa 0%,#fff8ea 100%);color:#243c40;cursor:pointer;box-shadow:0 4px 13px #4b39151c;transition:transform .15s ease,box-shadow .15s ease}
.ars-sac-card:hover{transform:translateY(-2px);box-shadow:0 7px 20px #4b39152b}
.ars-sac-card strong{font:700 1.28rem Georgia,serif;text-align:center}
.ars-sac-descrizione{font-size:.9rem;color:#687477;text-align:center;line-height:1.4}
.ars-sac-simbolo{display:flex;align-items:center;justify-content:center;width:90px;height:90px;border-radius:50%;background:radial-gradient(circle,#fffdf7 35%,#f7ecd5 100%);border:1px solid #ead7ad;color:#b98a31}
.ars-sac-simbolo svg{width:72px;height:72px}
.ars-sac-dettaglio{max-width:560px;margin:0 auto;text-align:center;background:#fffdf8;border:1px solid #e2d2b3;border-radius:16px;padding:30px 20px}
.ars-sac-simbolo-grande{width:110px;height:110px;margin:0 auto 16px}
.ars-sac-simbolo-grande svg{width:90px;height:90px}
.ars-sac-dettaglio h3{font:700 1.5rem Georgia,serif;margin:0 0 12px}
.ars-sac-dettaglio p{color:#5f6d70;margin:0}
.ars-sac-card:focus-visible,.ars-sac-indietro:focus-visible,.ars-sac-conferma:focus-visible{outline:3px solid #c58928;outline-offset:3px}
.ars-sac-griglia-sezioni{max-width:850px;grid-template-columns:repeat(3,minmax(0,1fr));gap:15px}
.ars-sac-card-sezione{min-height:166px;padding:18px 12px;gap:9px}
.ars-sac-card-sezione strong{font-size:1.1rem}
.ars-sac-numero{font:700 1.1rem Georgia,serif;color:#b98a31}
.ars-sac-etichetta{font-size:.75rem;color:#866222;border:1px solid #e6d5b4;border-radius:30px;padding:3px 10px}
.ars-sac-pannello{max-width:700px;margin:0 auto;padding:26px;background:#fffdf8;border:1px solid #e2d2b3;border-radius:16px}
.ars-sac-pannello h3{font:700 1.5rem Georgia,serif;margin:0 0 8px}
.ars-sac-pannello>p{color:#5f6d70;margin:0 0 22px;line-height:1.5}
.ars-sac-form{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px}
.ars-sac-form input:disabled,.ars-sac-form select:disabled,.ars-sac-form textarea:disabled{background:#fff;color:#243c40;opacity:1;cursor:default}
.ars-sac-form label{display:flex;flex-direction:column;gap:7px;font-weight:600;font-size:.95rem}
/* Caselle di spunta: testo e checkbox affiancati nelle impostazioni. */
.ars-sac-form label.ars-com-segreteria-spunta{flex-direction:row;align-items:center;gap:10px}
.ars-sac-form label.ars-com-segreteria-spunta input[type="checkbox"]{width:18px;height:18px;min-height:18px;flex:0 0 18px;margin:0;padding:0}

.ars-sac-form input,.ars-sac-form select,.ars-sac-form textarea{box-sizing:border-box;width:100%;min-height:44px;border:1px solid #d8c9a8;border-radius:9px;background:white;color:#243c40;padding:10px;font:inherit}
.ars-sac-form textarea{resize:vertical;line-height:1.5}
.ars-sac-intera{grid-column:1/-1}
.ars-sac-anno{grid-column:1/-1;min-width:0;border:1px solid #e2d2b3;border-radius:11px;padding:14px;margin:0}
.ars-sac-anno legend{font-weight:700;color:#594c36;padding:0 7px}
.ars-sac-anno:disabled{opacity:1;color:#243c40}.ars-sac-anno:disabled label{color:#243c40}.ars-sac-anno.ars-sac-anno-non-previsto{opacity:.48}
.ars-sac-date{display:grid;grid-template-columns:1fr 1fr;gap:15px}
.ars-sac-azioni{display:flex;gap:10px;flex-wrap:wrap}
.ars-sac-stampa{border:1px solid #a67a29;border-radius:9px;background:white;color:#795a24;padding:12px 18px;font-weight:700;cursor:pointer}
.ars-sac-volantino{margin:28px auto 0;max-width:560px;background:#fff;color:#111;padding:12px;box-shadow:0 2px 12px #00000016}
.ars-sac-volantino-nascosto{display:none}
.ars-sac-volantino-interno{border:1px solid #777;padding:26px 30px;text-align:center;font-family:Georgia,serif;background:#fff}
.ars-sac-volantino-parrocchia{font-size:1.35rem;font-weight:bold;margin:4px 0 12px;overflow-wrap:anywhere}
.ars-sac-volantino-simbolo{color:#222;display:flex;justify-content:center}
.ars-sac-volantino-simbolo svg{width:75px;height:75px}
.ars-sac-volantino h1{font-size:2rem;margin:7px 0;color:#111}
.ars-sac-volantino h2{font-size:1.12rem;margin:0 0 16px;color:#222}
.ars-sac-volantino h3{font-size:1.15rem;margin:14px 0;color:#111}
.ars-sac-volantino-linea{height:1px;background:#999;margin:12px 0}
.ars-sac-volantino-anno{display:grid;grid-template-columns:90px 1fr 1fr;gap:6px;text-align:left;border-bottom:1px solid #ddd;padding:10px 0;font:14px Arial,sans-serif}
.ars-sac-volantino-info{text-align:left;margin-top:20px;overflow-wrap:anywhere}
.ars-sac-volantino-info p{white-space:pre-wrap;line-height:1.5;font:14px/1.5 Arial,sans-serif;color:#111}
.ars-sac-volantino-fine{margin-top:25px;font-style:italic;font-size:13px}
.ars-sac-form-footer{grid-column:1/-1;display:flex;flex-direction:column;align-items:flex-start;gap:10px}
.ars-sac-conferma{border:0;border-radius:9px;background:#a67a29;color:white;padding:12px 18px;font-weight:700;cursor:pointer}
.ars-sac-form-footer small{color:#687477}
.ars-sac-messaggio{margin-top:16px!important;color:#5c4825!important;font-weight:600}
 .ars-sac-privacy-pannello{margin:34px 0 0;padding:23px;background:#fffdf8;border:1px solid #e2d2b3;border-radius:13px}
 .ars-sac-privacy-pannello h3{font:700 1.28rem Georgia,serif;color:#243c40;margin:0 0 8px}
 .ars-sac-privacy-pannello>p{line-height:1.55;color:#5f6d70}
 .ars-sac-privacy-stato{font-weight:700;color:#785a22!important}
 .ars-sac-privacy-scelte{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin:18px 0 15px}
 .ars-sac-privacy-scelta{display:flex;flex-direction:column;text-align:left;align-items:flex-start;gap:7px;padding:17px 16px;border:1px solid #d8c9a8;border-radius:12px;background:#fff;color:#243c40;cursor:pointer;font:inherit;line-height:1.4;min-width:0}
 .ars-sac-privacy-scelta strong{font:700 1.03rem Georgia,serif;color:#77551f}
 .ars-sac-privacy-scelta span{font-size:.9rem;color:#5f6d70}
 .ars-sac-privacy-scelta:hover{border-color:#a67a29;background:#fffaf0}
 .ars-sac-privacy-scelta-attiva{border:2px solid #a67a29;background:#fff8eb;padding:16px 15px}
 .ars-sac-privacy-scelta:focus-visible{outline:3px solid #c58928;outline-offset:3px}
 .ars-sac-privacy-scelta:disabled{opacity:.6;cursor:default}
 .ars-sac-privacy-azioni{display:flex;gap:10px;flex-wrap:wrap;margin:15px 0}
 .ars-sac-privacy-azioni button:disabled{opacity:.6;cursor:default}
 .ars-sac-privacy-etichetta{display:flex;flex-direction:column;gap:8px;font-weight:700}
 .ars-sac-privacy-etichetta textarea{width:100%;box-sizing:border-box;min-height:260px;border:1px solid #d8c9a8;border-radius:9px;padding:12px;line-height:1.6;font:inherit;background:white;color:#243c40;resize:vertical}
 .ars-sac-privacy-etichetta textarea:disabled{background:#fff;color:#243c40;opacity:1}
 .ars-sac-privacy-nota{font-size:.9rem;line-height:1.5}
/* Conferma domanda: tre scelte semplici al posto della tendina. */
.ars-com-scelta-firma{display:grid;grid-template-columns:1fr;gap:10px;margin:17px 0}
.ars-com-firma-opzione{display:flex;align-items:flex-start;gap:12px;padding:14px 16px;border:1px solid #dcc8a0;border-radius:11px;background:#fff;color:#243c40;cursor:pointer}
.ars-com-firma-opzione input{margin:5px 2px 0 0;flex:0 0 auto;accent-color:#a67a29;width:18px;height:18px}
.ars-com-firma-opzione strong{display:block;font:700 1.04rem Georgia,serif;color:#77551f;margin-bottom:5px}
.ars-com-firma-opzione small{display:block;font-size:.93rem;line-height:1.45;color:#566863}
.ars-com-firma-opzione:hover{background:#fffaf0;border-color:#b58d42}
.ars-com-firma-opzione-attiva{background:#fff8e9;border:2px solid #a67a29;padding:13px 15px}
.ars-com-firma-opzione:focus-within{outline:2px solid #c58928;outline-offset:2px}

 .ars-sac-privacy-stampa{background:#fff;color:#111;border:1px solid #bbb;padding:26px;margin:16px 0 0;font:14px/1.6 Arial,sans-serif}
 .ars-sac-privacy-marcatura{font-weight:bold;color:#6b5127;border-bottom:1px solid #ccc;padding-bottom:8px}
 .ars-sac-privacy-testo{white-space:pre-wrap;overflow-wrap:anywhere;color:#111}
/* Conferma discreta in stile crema e oro: non modifica l'editor o la stampa. */
.ars-sac-conferma-sfondo{position:fixed;inset:0;z-index:10000;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(27,34,34,.56);box-sizing:border-box}
.ars-sac-conferma-finestra{box-sizing:border-box;width:min(100%,470px);max-height:calc(100dvh - 40px);overflow-y:auto;padding:28px 30px 24px;background:linear-gradient(165deg,#fffefa,#fff8eb);border:1px solid #d8bc82;border-top:4px solid #b58c43;border-radius:17px;box-shadow:0 20px 70px rgba(20,26,27,.26);color:#243c40;text-align:center}
.ars-sac-conferma-simbolo{display:flex;align-items:center;justify-content:center;margin:0 auto 14px;width:44px;height:44px;border-radius:50%;border:1px solid #e3cf9e;background:#fff0d1;color:#8d6728;font:700 1.45rem Georgia,serif}
.ars-sac-conferma-finestra h3{font:700 1.5rem Georgia,serif;color:#334746;margin:0 0 12px}
.ars-sac-conferma-finestra p{font-size:1rem;line-height:1.55;margin:0 0 13px;color:#3e5554}
.ars-sac-conferma-finestra .ars-sac-conferma-nota{font-size:.91rem;color:#735c35;background:#fff3dc;padding:11px 13px;border:1px solid #eddbb9;border-radius:9px;margin:15px 0 23px}
.ars-sac-conferma-pulsanti{display:flex;justify-content:center;gap:11px;flex-wrap:wrap}
.ars-sac-conferma-pulsanti button{min-width:145px;min-height:44px;padding:10px 17px;border-radius:9px;font-family:inherit;font-size:.96rem;font-weight:700;cursor:pointer;transition:background .15s,border-color .15s}
.ars-sac-conferma-annulla{background:white;border:1px solid #bea675;color:#73551f}
.ars-sac-conferma-annulla:hover{background:#fcf2df}
.ars-sac-conferma-continua{background:#a67a29;border:1px solid #a67a29;color:white}
.ars-sac-conferma-continua:hover{background:#8e661d}
.ars-sac-conferma-pulsanti button:focus-visible{outline:3px solid #ae8a42;outline-offset:3px}
@media print{
  .ars-sac-conferma-sfondo{display:none!important}
  @page{size:A4;margin:12mm}
  body *{visibility:hidden!important}
   .ars-privacy-stampa-attiva .ars-sac-volantino{display:none!important}
   .ars-privacy-stampa-attiva .ars-sac-privacy-stampa,.ars-privacy-stampa-attiva .ars-sac-privacy-stampa *{visibility:visible!important}
   .ars-privacy-stampa-attiva .ars-sac-privacy-stampa{display:block!important;position:absolute;left:0;top:0;width:100%;max-width:none;box-sizing:border-box;margin:0;padding:10mm;border:0!important;box-shadow:none!important;background:white!important;color:black!important}
   .ars-privacy-stampa-attiva .ars-sac-privacy-testo{white-space:pre-wrap;font:11pt/1.45 Arial,sans-serif}
   .ars-sacramenti-parroco:not(.ars-privacy-stampa-attiva) .ars-sac-privacy-stampa{display:none!important}
  .ars-sac-volantino,.ars-sac-volantino *{visibility:visible!important}
  .ars-sac-volantino-nascosto{display:none!important}
  .ars-sac-volantino{position:absolute;left:0;top:0;width:100%;max-width:none;box-sizing:border-box;margin:0;padding:0;box-shadow:none!important;background:#fff!important;color:#111!important}
  .ars-sac-volantino-interno{min-height:255mm;box-sizing:border-box;border:1px solid #777;padding:18mm 15mm;break-inside:avoid}
  .ars-sac-volantino-anno,.ars-sac-volantino-info{break-inside:avoid}
}
@media(max-width:650px){.ars-sac-privacy-scelte{grid-template-columns:1fr}.ars-sacramenti-parroco{padding:12px}.ars-sac-griglia{gap:12px}.ars-sac-card{min-height:185px;padding:15px 8px}.ars-sac-card strong{font-size:1.08rem}.ars-sac-descrizione{font-size:.83rem}.ars-sac-header h2{font-size:1.65rem}.ars-sac-simbolo{width:78px;height:78px}.ars-sac-simbolo svg{width:65px;height:65px}.ars-sac-griglia-sezioni{grid-template-columns:repeat(2,minmax(0,1fr))}.ars-sac-card-sezione{min-height:150px}.ars-sac-pannello{padding:18px}.ars-sac-form{grid-template-columns:1fr}.ars-sac-date{grid-template-columns:1fr}.ars-sac-volantino-interno{padding:15px}.ars-sac-volantino-anno{grid-template-columns:1fr;gap:4px}}
@media(max-width:380px){.ars-sac-griglia{grid-template-columns:1fr}.ars-sac-card{min-height:165px}}

.ars-sac-orari-sezione{background:#fffdf8}
.ars-sac-orari-intro{font-size:.93rem;line-height:1.6;color:#5f6d70;margin:7px 0 16px}
.ars-sac-orari-anno{padding:15px 0;border-top:1px solid #e9dcc1}
.ars-sac-orari-anno h4{font:700 1.12rem Georgia,serif;color:#79551f;margin:0 0 13px}
.ars-sac-orari-stato{max-width:420px;margin:0 0 13px}
.ars-sac-orari-fascia{display:grid;grid-template-columns:minmax(145px,1.3fr) minmax(110px,1fr) minmax(110px,1fr) auto;gap:9px;align-items:end;padding:10px 0}
.ars-sac-orari-rimuovi{min-height:44px;border:1px solid #dcc7a1;border-radius:9px;background:#fffaf0;color:#795a24;padding:9px 12px;cursor:pointer;font-weight:600}
.ars-sac-orari-avviso{border:1px solid #e8d7b4;border-radius:9px;padding:13px 14px;background:#fff8ea;color:#645235;line-height:1.6;font-size:.92rem}
@media(max-width:650px){.ars-sac-orari-fascia{grid-template-columns:1fr 1fr}.ars-sac-orari-fascia label:first-child{grid-column:1/-1}.ars-sac-orari-rimuovi{grid-column:1/-1}}

/* Card 03 completa: sottocard, mancanze, collegamento account, solleciti nella pratica. */
.ars-com-sottocard-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin:17px 0 23px}
.ars-com-sottocard{display:flex;flex-direction:column;text-align:left;gap:9px;border:1px solid #d5bf91;background:#fffaf0;color:#243c40;min-height:105px;border-radius:13px;padding:15px;font:inherit;cursor:pointer}
.ars-com-sottocard strong{font:700 1.07rem Georgia,serif;color:#77551f}
.ars-com-sottocard span{font-size:.88rem;color:#5f6d70}
.ars-com-sottocard-attiva{background:#f6e9cf;border:2px solid #9b7328;padding:14px}
.ars-com-titolo-lista{font:700 1.23rem Georgia,serif;color:#243c40;margin:12px 0 8px}
.ars-com-mancanze{background:#fff3f2;border-left:4px solid #af3d36;border-radius:7px;padding:10px 12px;color:#922a28;margin:9px 0}
.ars-com-mancanze strong{font:700 .92rem sans-serif!important;color:#922a28!important}
.ars-com-mancanze ul{margin:7px 0 0 20px;padding:0;line-height:1.6}
.ars-com-correzioni,.ars-com-solleciti{background:#fffaf2;border:1px solid #e3d1ad;border-radius:10px;padding:14px;margin:13px 0}
.ars-com-correzioni h4,.ars-com-solleciti h4{font:700 1.03rem Georgia,serif;color:#79551f;margin:0 0 10px}
.ars-com-correzioni .ars-com-segreteria-azioni{margin-top:15px}
.ars-com-solleciti p{font-size:.93rem;line-height:1.5}
.ars-com-storico-solleciti{border-top:1px solid #ded0b9;margin-top:15px;padding-top:12px}
.ars-com-storico-solleciti p{margin:6px 0}
.ars-com-modalita{display:flex;flex-wrap:wrap;gap:9px;margin:16px 0}
.ars-com-modalita button{background:#fff;border:1px solid #c4ac81;color:#79551f;padding:11px 15px;font-weight:bold;border-radius:9px;cursor:pointer}
.ars-com-modalita button.ars-com-scelta-attiva{background:#f8e9ca;border:2px solid #916b2b}
.ars-com-ricerca-genitore{background:#fffaf0;border:1px solid #e2ceae;border-radius:9px;padding:12px;margin-bottom:16px}
.ars-com-candidato{display:flex;align-items:center;gap:9px;padding:8px 3px}
.ars-com-candidato input{width:18px;height:18px}
.ars-com-paginazione{display:flex;align-items:center;gap:9px;flex-wrap:wrap}
.ars-com-paginazione label{display:flex;align-items:center;gap:8px}
.ars-com-paginazione select{background:white;border:1px solid #d8c9a8;border-radius:7px;padding:9px}
@media(max-width:750px){.ars-com-sottocard-grid{grid-template-columns:1fr}}

.ars-com-domanda-dettaglio .ars-com-sezione-domanda dl{display:grid;grid-template-columns:repeat(auto-fit,minmax(215px,1fr));gap:10px 16px;margin:12px 0}
.ars-com-domanda-dettaglio .ars-com-sezione-domanda dl>div{padding:10px 12px;background:#fffdf8;border:1px solid #ece1cc;border-radius:8px;min-width:0}
.ars-com-domanda-dettaglio .ars-com-sezione-domanda dt{font-size:.78rem;font-weight:600;color:#64716b;margin-bottom:4px}
.ars-com-domanda-dettaglio .ars-com-sezione-domanda dd{font-size:.97rem;margin:0;line-height:1.45;overflow-wrap:anywhere;font-weight:500;color:#263d41}
.ars-com-verifica-manuale{background:#fdfaf3;border:1px solid #c9b58d;border-radius:10px;margin:15px 0;padding:15px}
.ars-com-verifica-manuale h4{font:700 1.03rem Georgia,serif;color:#79551f;margin:0 0 9px}
.ars-com-verifica-manuale p{line-height:1.5}
.ars-com-verifica-spunta{display:flex;gap:10px;align-items:center;margin:9px 0}
.ars-com-verifica-spunta input{width:18px;height:18px;flex:0 0 auto}

.ars-com-ricevuta-nuova{border:2px solid #a78439;background:#fff7df;border-radius:12px;padding:18px;margin:16px 0;display:flex;flex-direction:column;align-items:flex-start;gap:10px}
.ars-com-ricevuta-nuova h4{font:700 1.1rem Georgia,serif;margin:0;color:#55391b}
.ars-com-ricevuta-nuova p{margin:0}
.ars-com-ricevuta-nuova input{width:100%;max-width:450px;padding:10px;border:1px solid #c0a672;border-radius:7px;font:600 1rem monospace;background:white}

/* Annullamento e gestione economica Prima Comunione */
.ars-com-azioni-domanda{display:flex;flex-direction:column;align-items:stretch;gap:8px;min-width:0}
@media(max-width:650px){.ars-com-azioni-domanda{flex-direction:row;flex-wrap:wrap}}
.ars-com-annulla-iscrizione{border:1px solid #a13933;background:#fff7f6;color:#942e29;border-radius:9px;padding:10px 14px;font:inherit;font-weight:600;font-size:.94rem;cursor:pointer;min-height:42px}
.ars-com-annulla-iscrizione:hover{background:#fce7e5}.ars-com-annulla-iscrizione:disabled{opacity:.55;cursor:default}
.ars-com-dialogo-annulla{width:min(90vw,470px);max-height:85vh;box-sizing:border-box;border:1px solid #bd746f;border-top:4px solid #a13933;border-radius:14px;background:#fffdf8;color:#243c40;padding:24px;overflow:auto}
.ars-com-dialogo-annulla::backdrop{background:rgba(25,30,30,.55)}.ars-com-dialogo-annulla h3{color:#942e29;margin-top:0}.ars-com-dialogo-annulla p{line-height:1.5}.ars-com-dialogo-annulla .ars-sac-conferma-pulsanti{margin-top:18px}
.ars-com-quote-sottocard{grid-template-columns:repeat(3,minmax(0,1fr))}.ars-com-situazione-economica{border:1px solid #dfcba6;border-radius:12px;background:#fffaf1;padding:20px;margin:16px 0;min-width:0}.ars-com-situazione-economica h4{color:#77551f;font:700 1.15rem Georgia,serif;margin:0 0 10px}.ars-com-situazione-economica p{line-height:1.55;margin:10px 0}.ars-com-situazione-economica button{margin-top:10px}.ars-com-quota-anno,.ars-com-rimborso-riga{border:1px solid #dfcba6;border-radius:12px;background:#fffaf1;padding:16px;margin:12px 0;min-width:0}
.ars-com-quota-anno legend,.ars-com-rimborso-riga h4{color:#77551f;font:700 1.15rem Georgia,serif}.ars-com-rimborso-riga h4{margin:0 0 8px}.ars-com-rimborso-riga p{margin:7px 0}
.ars-com-quota-anno label,.ars-com-rimborso-riga label{display:flex;flex-direction:column;gap:6px;font-weight:600;margin:12px 0;max-width:430px}
.ars-com-quota-anno input,.ars-com-quota-anno textarea,.ars-com-rimborso-riga select{width:100%;box-sizing:border-box;padding:10px;border:1px solid #d8c9a8;border-radius:8px;font:inherit;color:#243c40;background:white}
/* Scelta immediata fra quota stabilita e offerta libera: due opzioni sempre visibili. */
.ars-com-quota-anno .ars-com-modalita-intro{font-weight:700;color:#173955;margin:14px 0 10px}
.ars-com-modalita-scelte{display:grid;grid-template-columns:1fr;gap:10px;max-width:620px;margin-bottom:14px}
.ars-com-quota-anno .ars-com-modalita-opzione{display:flex;flex-direction:row;align-items:center;max-width:none;gap:13px;margin:0;padding:14px 15px;box-sizing:border-box;border:1px solid #d8c9a8;border-radius:11px;background:#fffdf8;color:#173955;cursor:pointer;transition:border-color .14s ease,background-color .14s ease}
.ars-com-quota-anno .ars-com-modalita-opzione:hover{border-color:#af842f;background:#fff9ea}
.ars-com-quota-anno .ars-com-modalita-opzione.ars-com-modalita-selezionata{border:2px solid #aa7a27;background:#f8edda;padding:13px 14px}
.ars-com-quota-anno .ars-com-modalita-opzione input[type="radio"]{width:20px;height:20px;min-width:20px;flex:0 0 20px;margin:0;padding:0;border:0;accent-color:#a47b2d;cursor:pointer}
.ars-com-modalita-testo{display:flex;flex-direction:column;gap:3px;min-width:0}
.ars-com-modalita-testo strong{font-size:1rem;line-height:1.3}
.ars-com-modalita-testo small{font-size:.9rem;line-height:1.4;font-weight:400;color:#455d65}
.ars-com-quota-anno .ars-com-modalita-opzione:focus-within{outline:2px solid #244e68;outline-offset:2px}
.ars-com-quota-anno:disabled .ars-com-modalita-opzione{cursor:default;opacity:.7}
.ars-com-rimborso-importo{display:block;font-size:1.2rem;color:#9c322b;margin-top:12px}.ars-com-rimborso-riga button{margin:8px 8px 0 0}.ars-com-rimborso-stampa{display:none}
@media(max-width:650px){.ars-com-quote-sottocard{grid-template-columns:1fr}}
@media print{
 body.ars-com-stampa-rimborso *{visibility:hidden!important}
 body.ars-com-stampa-rimborso .ars-com-rimborso-stampa,body.ars-com-stampa-rimborso .ars-com-rimborso-stampa *{visibility:visible!important}
 body.ars-com-stampa-rimborso .ars-com-rimborso-stampa{display:block!important;position:absolute;top:0;left:0;width:100%;box-sizing:border-box;margin:0;padding:0;background:#fff;color:#111;font:11pt/1.45 Arial,sans-serif}
 body.ars-com-stampa-rimborso .ars-com-documento-rimborso{break-inside:avoid;border-top:1px solid #777;padding:12px 0}
 body.ars-com-stampa-rimborso .ars-com-documento-rimborso p{margin:4px 0}
}

/* Card 02: consultazione compatta, una riga per iscritto. */
.ars-com-economica-indicatori{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin:15px 0 20px}
.ars-com-economica-indicatori>div{display:flex;flex-direction:column;gap:6px;border:1px solid #dfcba6;border-radius:10px;padding:14px;background:#fffdf8;min-width:0}
.ars-com-economica-indicatori span{font-size:.9rem;color:#596565;line-height:1.35}
.ars-com-economica-indicatori strong{font-size:1.45rem;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
.ars-com-economica-testa-elenco{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:14px 0 8px;flex-wrap:wrap}
.ars-com-economica-testa-elenco h5{margin:0;font:700 1.05rem Georgia,serif;color:#77551f}
.ars-com-situazione-economica .ars-com-economica-testa-elenco button{margin:0}
.ars-com-economica-scroll{width:100%;overflow-x:auto;border:1px solid #e4d7bf;border-radius:8px;background:#fffdf9}
.ars-com-economica-tabella{width:100%;min-width:510px;border-collapse:collapse;font-size:.92rem;line-height:1.4;font-variant-numeric:tabular-nums}
.ars-com-economica-tabella th,.ars-com-economica-tabella td{padding:9px 11px;border-bottom:1px solid #e9dfce;text-align:left;white-space:nowrap}
.ars-com-economica-tabella th{background:#f2e7d1;color:#77551f;font-weight:700}
.ars-com-economica-tabella th:not(:first-child),.ars-com-economica-tabella td:not(:first-child){text-align:right}
.ars-com-economica-tabella tr:last-child td{border-bottom:0}
.ars-com-economica-tabella tbody tr:nth-child(even){background:#faf5ea}
.ars-sacramenti-parroco .ars-com-economica-tabella tbody td{color:#173955!important}
.ars-sacramenti-parroco .ars-com-economica-tabella tbody td.ars-com-residuo-aperto{color:#982f28!important}
.ars-sacramenti-parroco .ars-com-economica-tabella tbody td.ars-com-stato-ok{color:#276445!important}
.ars-com-residuo-aperto{color:#982f28;font-weight:600}
.ars-com-economica-collegamento{border-top:1px solid #dfcba6;margin-top:20px;padding-top:9px}
@media(max-width:430px){.ars-com-economica-indicatori>div{padding:10px}.ars-com-economica-indicatori strong{font-size:1.15rem}.ars-com-economica-indicatori span{font-size:.82rem}}

.ars-gruppi-chat form>label{display:block;margin:12px 0}.ars-gruppi-chat form input[type=number]{width:6em;padding:6px;font:inherit}.ars-gruppi-chat label:has(>select){display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:12px;margin:16px 0;color:#173955;font-weight:600}
.ars-gruppi-chat select{min-height:44px;min-width:10rem;max-width:100%;padding:8px 12px;border:1px solid #b79b66;border-radius:9px;background-color:#fffaf1;color:#173955;font:inherit;cursor:pointer}
.ars-gruppi-chat select:focus-visible{outline:3px solid #295477;outline-offset:2px}
@media(max-width:540px){.ars-gruppi-chat label:has(>select){align-items:stretch;flex-direction:column;text-align:left}.ars-gruppi-chat select{width:100%}}
.ars-gruppi-chat article{margin:12px 0;padding:14px;border:1px solid #dfcba6;border-radius:10px;background:#fffaf1}
.ars-gruppi-chat details{margin:12px 0}.ars-gruppi-chat summary{cursor:pointer}
.ars-gruppi-chat button{font:inherit;margin:4px;padding:8px 12px;cursor:pointer;border:1px solid #bdab89;border-radius:8px;background:#fffaf1;color:#173955}
.ars-gruppi-chat textarea{display:block;box-sizing:border-box;width:100%;padding:10px;font:inherit}


/* CARD 04 Catechisti e gestione condivisa nella CARD 05. */
.ars-com-catechisti{max-width:940px}
.ars-com-catechisti>p{margin-bottom:14px}
.ars-com-cat-guida{padding:10px 13px;border:1px solid #d4dfd8;border-radius:10px;background:#f6fbf7;margin:12px 0}
.ars-com-cat-guida summary{cursor:pointer;color:#275969;font-weight:700}
.ars-com-cat-guida p{margin:9px 0 0}
.ars-com-cat-intestazione{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;margin:14px 0;color:#294959}
.ars-com-cat-colonne{display:grid;grid-template-columns:minmax(220px,290px) minmax(0,1fr);gap:15px;align-items:start}
.ars-com-cat-elenco,.ars-com-cat-dettaglio{border:1px solid #dfd5c4;background:#fff;border-radius:13px;padding:14px;min-width:0}
.ars-com-cat-dettaglio h4{font:700 1.28rem Georgia,serif;margin:0 0 8px;color:#274d59}
.ars-com-cat-dettaglio p{color:#536875}
.ars-com-cat-campo{display:flex;flex-direction:column;gap:6px;font-weight:650;color:#39515d;font-size:.92rem}
.ars-com-cat-campo input{box-sizing:border-box;width:100%;padding:9px 11px;background:#fff;color:#243e4d;border:1px solid #bccdc9;border-radius:9px;font:inherit;min-height:40px}
.ars-com-cat-persone{max-height:420px;overflow:auto;margin:10px 0}
.ars-com-cat-persona{display:flex;flex-direction:column;gap:3px;width:100%;text-align:left;background:#fffdf8;border:1px solid #e4d8c6;border-radius:9px;padding:10px;margin:6px 0;color:#2f4852;cursor:pointer}
.ars-com-cat-persona strong{font-weight:700}
.ars-com-cat-persona small{font-size:.82rem;color:#5d7279}
.ars-com-cat-persona-attiva{background:#e6f5ed;border-color:#43886b;box-shadow:0 0 0 1px #43886b}
.ars-com-cat-aggiungi{background:#eaf3f9;border:1px solid #8aaec4;color:#244f67;border-radius:9px;padding:9px 12px;font-weight:700;cursor:pointer;width:100%}
.ars-com-cat-candidati{margin-top:12px;padding:10px;background:#f7fbfc;border:1px solid #d1e2e9;border-radius:10px}
.ars-com-cat-risultati{max-height:240px;overflow:auto;margin-top:8px}
.ars-com-cat-risultati button{display:block;width:100%;text-align:left;background:#fff;border:1px solid #e3e8ea;border-radius:7px;margin:4px 0;padding:7px;color:#304b58;cursor:pointer}
.ars-com-cat-dettaglio fieldset{margin:14px 0;padding:12px 14px;border:1px solid #d7e0d5;border-radius:11px;background:#f8fcf9}
.ars-com-cat-dettaglio legend{font-weight:700;color:#31674d;padding:0 5px}
.ars-com-cat-spunta{display:flex!important;flex-direction:row!important;align-items:center!important;justify-content:flex-start!important;gap:10px!important;text-align:left!important;margin:8px 0!important;padding:8px 9px;border:1px solid #e1e7e1;background:#fff;border-radius:8px;font-weight:500;cursor:pointer}
.ars-com-cat-spunta input[type=checkbox]{width:19px!important;height:19px!important;min-height:19px;flex:0 0 19px;padding:0;margin:0;accent-color:#2c8160;cursor:pointer}
.ars-com-cat-contatore{font-size:.92rem;margin-bottom:12px!important}
.ars-com-cat-successo{padding:10px 12px;border:1px solid #bcd8bc;border-radius:9px;background:#f2faef;color:#226140!important;margin:12px 0!important}
.ars-com-cat-errore{padding:10px 12px;border:1px solid #edc6c1;border-radius:9px;background:#fff7f5;color:#a02d28!important;margin:12px 0!important}
.ars-com-cat-gruppo-form{margin:12px 0 17px;padding:13px;background:#f8fbf7;border:1px solid #cadfcd;border-radius:11px;text-align:left}
.ars-com-cat-gruppo-form>p{margin:7px 0!important}
.ars-com-cat-scelte-gruppo{margin:9px 0;max-height:260px;overflow:auto}
.ars-gruppi-cat-nomi{line-height:1.45}
@media(max-width:660px){.ars-com-cat-colonne{grid-template-columns:1fr}.ars-com-cat-persone{max-height:230px}.ars-com-catechisti{padding:17px 12px}}

/* Chat di Prima Comunione: bolle compatte, riconoscimento del ruolo e scorrimento. */
.ars-chat-messaggi{display:flex;flex-direction:column;gap:8px;max-height:min(57vh,590px);overflow-y:auto;overscroll-behavior:contain;padding:12px 8px;margin:12px 0;background:#fffcf8;border:1px solid #e5d9c6;border-radius:12px;text-align:left}
.ars-chat-riga{display:flex;justify-content:flex-start;width:100%}
.ars-chat-riga--mia{justify-content:flex-end}
.ars-gruppi-chat .ars-chat-bolla,.ars-com-chat-fedele .ars-chat-bolla{box-sizing:border-box;width:fit-content;max-width:min(88%,560px);margin:0;padding:8px 12px;border:1px solid #d8d9d8;border-radius:13px;background:#f4f5f6;color:#283a41;text-align:left;overflow-wrap:anywhere;font:inherit;line-height:1.4;box-shadow:0 1px 1px #0000000d}
.ars-gruppi-chat .ars-chat-bolla[data-ruolo="parroco"],.ars-com-chat-fedele .ars-chat-bolla[data-ruolo="parroco"]{background:#ffe1ca;border-color:#efb595}
.ars-gruppi-chat .ars-chat-riga--mia .ars-chat-bolla[data-ruolo="parroco"],.ars-com-chat-fedele .ars-chat-riga--mia .ars-chat-bolla[data-ruolo="parroco"]{background:#f8c4a5}
.ars-gruppi-chat .ars-chat-bolla[data-ruolo="operatori"],.ars-com-chat-fedele .ars-chat-bolla[data-ruolo="operatori"]{background:#ddf5f6;border-color:#a9dfe4}
.ars-gruppi-chat .ars-chat-riga--mia .ars-chat-bolla[data-ruolo="operatori"],.ars-com-chat-fedele .ars-chat-riga--mia .ars-chat-bolla[data-ruolo="operatori"]{background:#b6e8ed}
.ars-gruppi-chat .ars-chat-bolla[data-ruolo="ragazzi"],.ars-com-chat-fedele .ars-chat-bolla[data-ruolo="ragazzi"]{background:#eee6fb;border-color:#d5c5f0}
.ars-gruppi-chat .ars-chat-riga--mia .ars-chat-bolla[data-ruolo="ragazzi"],.ars-com-chat-fedele .ars-chat-riga--mia .ars-chat-bolla[data-ruolo="ragazzi"]{background:#ddd0f8}
.ars-gruppi-chat .ars-chat-bolla[data-ruolo="genitori"],.ars-com-chat-fedele .ars-chat-bolla[data-ruolo="genitori"]{background:#e5f2db;border-color:#c1dfb0}
.ars-gruppi-chat .ars-chat-riga--mia .ars-chat-bolla[data-ruolo="genitori"],.ars-com-chat-fedele .ars-chat-riga--mia .ars-chat-bolla[data-ruolo="genitori"]{background:#d2ebc2}
.ars-gruppi-chat .ars-chat-riga--mia .ars-chat-bolla[data-ruolo="neutro"],.ars-com-chat-fedele .ars-chat-riga--mia .ars-chat-bolla[data-ruolo="neutro"]{background:#fbe4bb;border-color:#e8c88c}
.ars-gruppi-chat .ars-chat-mittente,.ars-com-chat-fedele .ars-chat-mittente{display:block;font-size:.78rem;font-weight:700;line-height:1.25;color:#314f5a}
.ars-gruppi-chat .ars-chat-testo,.ars-com-chat-fedele .ars-chat-testo{margin:4px 0 0!important;color:#283a41!important;font-size:.96rem;line-height:1.35;white-space:pre-wrap;overflow-wrap:anywhere;text-align:left}
.ars-gruppi-chat .ars-chat-meta,.ars-com-chat-fedele .ars-chat-meta{display:flex;justify-content:flex-end;align-items:center;gap:8px;margin-top:3px;font-size:.71rem;color:#4e5e65}
.ars-gruppi-chat .ars-chat-opzioni{position:relative;display:inline-block;margin:0}
.ars-gruppi-chat .ars-chat-opzioni summary{list-style:none;display:inline-block;line-height:1;cursor:pointer;font-size:1.2rem;font-weight:bold;min-width:25px;text-align:center}
.ars-gruppi-chat .ars-chat-opzioni summary::-webkit-details-marker{display:none}
.ars-gruppi-chat .ars-chat-opzioni button{display:block;margin:4px 0 0;padding:5px 8px;font-size:.81rem;background:#fff;border:1px solid #cebda3;color:#7a3430;white-space:nowrap}
.ars-gruppi-chat .ars-chat-scrittura textarea,.ars-com-chat-fedele .ars-chat-scrittura textarea{box-sizing:border-box;min-height:58px;width:100%;padding:9px 11px;resize:vertical;font:inherit}
.ars-gruppi-chat .ars-chat-scrittura label,.ars-com-chat-fedele .ars-chat-scrittura label{display:block;margin:8px 0 3px}
@media(max-width:600px){.ars-chat-messaggi{max-height:60vh;padding:9px 5px}.ars-gruppi-chat .ars-chat-bolla,.ars-com-chat-fedele .ars-chat-bolla{max-width:91%;padding:8px 10px}}


/* Rubrica del gruppo: finestra sovrapposta che non sottrae spazio ai messaggi. */
.ars-chat-rubrica-apri{display:inline-flex;align-items:center;gap:6px;max-width:100%;margin:8px 8px 8px 0;padding:8px 13px;border:1px solid #8cb7c0;border-radius:9px;background:#eff9f9;color:#275263;font-size:.88rem;font-weight:650;cursor:pointer}
.ars-chat-rubrica-sfondo{position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;background:#0b223c8c;padding:12px}
.ars-chat-rubrica-finestra{box-sizing:border-box;display:flex;flex-direction:column;gap:12px;width:min(540px,100%);max-height:min(86vh,790px);padding:17px;border-radius:16px;background:#fffdfa;color:#283b41;border:1px solid #d7d0c0;box-shadow:0 18px 50px #0003;overflow:hidden}
.ars-chat-rubrica-testata{display:flex;align-items:flex-start;justify-content:space-between;gap:12px}
.ars-chat-rubrica-testata strong{display:block;font-size:1.06rem;color:#294955}
.ars-chat-rubrica-testata small{display:block;font-size:.78rem;color:#526a73;margin-top:2px}
.ars-chat-rubrica-chiudi{border:1px solid #d9e2e3;border-radius:7px;background:white;color:#344b54;font-size:1.1rem;padding:5px 11px;cursor:pointer}
.ars-chat-rubrica-ricerca{display:flex;flex-direction:column;gap:5px;font-size:.81rem;font-weight:550}
.ars-chat-rubrica-ricerca input{box-sizing:border-box;width:100%;padding:10px 12px;background:#fff;border:1px solid #b5cdd0;border-radius:9px;color:#203843;font-size:.95rem}
.ars-chat-rubrica-elenco{overflow-y:auto;min-height:60px;padding-right:4px;overscroll-behavior:contain}
.ars-chat-rubrica-gruppo{border:1px solid #dce4e0;border-radius:9px;overflow:hidden;margin-bottom:7px;background:#fff}
.ars-chat-rubrica-gruppo>summary{cursor:pointer;background:#f3f8f5;padding:9px 12px;font-weight:680;list-style-position:inside;color:#244c5c}
.ars-chat-rubrica-numero{display:inline-block;background:#e5edeb;border-radius:20px;padding:1px 9px;font-size:.75rem;margin-left:5px}
.ars-chat-rubrica-persona{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:9px 12px;border-top:1px solid #edf1f0}
.ars-chat-rubrica-identita{min-width:0;flex:1}
.ars-chat-rubrica-identita strong{display:block;font-size:.91rem;color:#263e49;overflow-wrap:anywhere}
.ars-chat-rubrica-identita small{display:block;font-size:.78rem;color:#597078;margin-top:2px;overflow-wrap:anywhere}
.ars-chat-rubrica-scrivi{flex:0 0 auto;border:1px solid #b8c6ca;border-radius:8px;padding:6px 10px;font-size:.81rem;background:#f4f6f6;color:#7b8b8f;cursor:not-allowed}
.ars-chat-rubrica-nota{font-size:.76rem;color:#50636c;border-top:1px solid #e6e8e3;padding-top:9px}
.ars-chat-rubrica-vuota{font-size:.82rem;color:#6c777c;margin:9px 12px!important}
.ars-chat-rubrica-errore{color:#aa3029;font-size:.9rem}
@media(max-width:570px){.ars-chat-rubrica-finestra{max-height:94vh;padding:12px}.ars-chat-rubrica-sfondo{padding:5px}.ars-chat-rubrica-persona{padding:9px}}
`;