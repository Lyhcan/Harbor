// Native AI subtitle generation settings.
const aiSubtitles: Record<string, string> = {
  Generation: "Generazione",
  "Subtitle generation": "Generazione sottotitoli",
  "Native AI subtitle generation runs in the Harbor desktop app on Windows, macOS, and Linux.":
    "La generazione nativa dei sottotitoli con IA funziona nell'app desktop di Harbor su Windows, macOS e Linux.",
  "Open Harbor on a desktop computer to configure transcription providers, test audio clips, and manage your subtitle save folder.":
    "Apri Harbor su un computer desktop per configurare i provider di trascrizione, provare clip audio e gestire la cartella dei sottotitoli.",
  "Generate synchronized subtitles natively using your own transcription API provider. API keys are stored separately in Harbor's local secure vault.":
    "Genera sottotitoli sincronizzati in modo nativo usando il tuo provider API di trascrizione. Le chiavi API sono salvate separatamente nel caveau sicuro locale di Harbor.",
  "Enable AI subtitle generation": "Attiva generazione sottotitoli IA",
  "Turns on Harbor's built-in AI subtitle generation settings and prepares the feature for playback.":
    "Attiva le impostazioni integrate per la generazione di sottotitoli con IA e prepara la funzione per la riproduzione.",
  "Show AI subtitles button in player": "Mostra pulsante sottotitoli IA nel lettore",
  "Display a quick button in the player bar to generate subtitles on demand (activates in the player integration stage).":
    "Mostra un pulsante rapido nella barra del lettore per generare sottotitoli su richiesta.",
  "Activate generated subtitle track automatically":
    "Attiva automaticamente la traccia sottotitoli generata",
  "Select the newly generated subtitle track automatically as soon as it is ready.":
    "Seleziona automaticamente la traccia sottotitoli appena generata non appena è pronta.",
  "Automatic generation": "Generazione automatica",
  "Choose whether Harbor should start generating subtitles automatically when playback begins. Automatic modes send audio to your API provider and use API credits.":
    "Scegli se Harbor deve avviare automaticamente la generazione di sottotitoli all'inizio della riproduzione. Le modalità automatiche inviano audio al tuo provider API e consumano crediti API.",
  Off: "Disattivato",
  "When missing": "Se mancanti",
  Always: "Sempre",
  "Start delay (seconds)": "Ritardo iniziale (secondi)",
  "Wait this many seconds after playback starts before automatic generation triggers (0–60 seconds).":
    "Attende questo numero di secondi dopo l'inizio della riproduzione prima di avviare la generazione automatica (0–60 secondi).",
  "Maximum video length (minutes)": "Durata massima video (minuti)",
  "Skip automatic generation for videos longer than this limit to avoid unexpected API costs. Set to 0 for no limit (0–600 minutes).":
    "Salta la generazione automatica per video più lunghi di questo limite per evitare costi API imprevisti. Imposta 0 per nessun limite (0–600 minuti).",
  "Per-series overrides": "Regole per serie",
  "Saved series-specific rules override the global automatic generation setting.":
    "Le regole salvate per singola serie sostituiscono l'impostazione globale di generazione automatica.",
  "No per-series overrides saved yet.": "Nessuna regola per serie salvata finora.",
  Mode: "Modalità",
  inherit: "eredita",
  always: "sempre",
  missing: "se mancanti",
  never: "mai",
  "Remove override": "Rimuovi regola",
  "AI transcription provider": "Provider di trascrizione IA",
  "Configure your transcription service, model, and optional hints. Harbor validates every setting before sending any audio and never retries or switches providers silently.":
    "Configura servizio di trascrizione, modello e suggerimenti facoltativi. Harbor convalida ogni impostazione prima di inviare audio e non riprova né cambia provider in silenzio.",
  "Transcription provider": "Provider di trascrizione",
  "Each provider keeps its own separate API key in Harbor's secure vault so switching providers never overwrites another key.":
    "Ogni provider conserva la propria chiave API separata nel caveau sicuro di Harbor, quindi cambiare provider non sovrascrive mai un'altra chiave.",
  "Custom API": "API personalizzata",
  "OpenRouter API key": "Chiave API OpenRouter",
  "Groq API key": "Chiave API Groq",
  "DeepInfra API key": "Chiave API DeepInfra",
  "Custom API key": "Chiave API personalizzata",
  "Paste your DeepInfra API key": "Incolla la tua chiave API DeepInfra",
  "Paste your API key (optional on localhost)": "Incolla la chiave API (opzionale su localhost)",
  "OpenRouter keys": "Chiavi OpenRouter",
  "Groq Console": "Console Groq",
  "DeepInfra API keys": "Chiavi API DeepInfra",
  "Saved only in Harbor's local secure vault (secrets.json), never in settings.json, browser storage, or backups.":
    "Salvata solo nel caveau sicuro locale di Harbor (secrets.json), mai in settings.json, archiviazione del browser o backup.",
  "Could not save the API key to Harbor's secure vault.":
    "Impossibile salvare la chiave API nel caveau sicuro di Harbor.",
  "API base URL": "URL base API",
  "HTTPS endpoint, or http://127.0.0.1 / http://localhost for a local server (for example https://api.example.com/v1).":
    "Endpoint HTTPS oppure http://127.0.0.1 / http://localhost per un server locale (es. https://api.example.com/v1).",
  "OpenRouter API mode": "Modalità API OpenRouter",
  "Audio Transcriptions uses Whisper-compatible endpoints. Chat Completions sends base64 audio to multimodal chat models and supports strict provider pinning.":
    "Audio Transcriptions usa endpoint compatibili con Whisper. Chat Completions invia audio base64 ai modelli multimodali e supporta il blocco stretto del provider.",
  "Custom API mode": "Modalità API personalizzata",
  "Use Audio Transcriptions for OpenAI-compatible /audio/transcriptions endpoints, or Chat Completions for audio-capable chat models.":
    "Usa Audio Transcriptions per endpoint /audio/transcriptions compatibili con OpenAI oppure Chat Completions per modelli chat con supporto audio.",
  "Audio Transcriptions": "Trascrizioni audio",
  "Chat Completions": "Chat Completions",
  "Transcription model": "Modello di trascrizione",
  "Enter a Groq model ID without the openai/ prefix, such as whisper-large-v3-turbo.":
    "Inserisci un ID modello Groq senza il prefisso openai/, ad esempio whisper-large-v3-turbo.",
  "Enter a DeepInfra model ID in org/model format, such as openai/whisper-large-v3-turbo.":
    "Inserisci un ID modello DeepInfra nel formato org/modello, ad esempio openai/whisper-large-v3-turbo.",
  "Enter a model ID or click Fetch models to browse compatible models.":
    "Inserisci un ID modello o clicca su Recupera modelli per cercare i modelli compatibili.",
  "Fetch models": "Recupera modelli",
  "Fetching models…": "Recupero modelli…",
  "Choose a discovered model": "Scegli un modello trovato",
  "Select a fetched model…": "Seleziona un modello recuperato…",
  "Found {count} compatible models.": "Trovati {count} modelli compatibili.",
  "No compatible models were returned. You can still enter a model ID manually.":
    "Nessun modello compatibile restituito. Puoi comunque inserire un ID modello manualmente.",
  "Pin provider (optional)": "Blocca provider (opzionale)",
  "Restrict OpenRouter Chat Completions to a specific upstream provider slug (for example deepinfra or google-vertex). Leave empty for default routing.":
    "Limita OpenRouter Chat Completions a un provider upstream specifico (es. deepinfra o google-vertex). Lascia vuoto per il routing predefinito.",
  "Optional upstream provider slug sent in the provider field when supported by your endpoint.":
    "Slug opzionale del provider upstream inviato nel campo provider quando supportato dall'endpoint.",
  "Strict mode (never fall back)": "Modalità rigorosa (nessun ripiego)",
  "Requires Chat Completions and a pinned provider (or model:provider shorthand). Blocks requests instead of letting OpenRouter fall back to another provider.":
    "Richiede Chat Completions e un provider bloccato (o la forma modello:provider). Blocca le richieste invece di lasciare che OpenRouter passi a un altro provider.",
  "Response format": "Formato risposta",
  "verbose_json returns real segment and word timestamps. Plain json is accepted only if the provider includes timestamps.":
    "verbose_json restituisce timestamp reali per segmento e parola. json semplice è accettato solo se il provider include i timestamp.",
  "Word-level timestamps": "Timestamp per singola parola",
  "Request word timing in addition to segment timing for cleaner speech-based subtitle breaks.":
    "Richiede la temporizzazione di ogni parola oltre a quella dei segmenti per interruzioni dei sottotitoli più naturali.",
  "Endpoint supports /audio/translations": "L'endpoint supporta /audio/translations",
  "Enable only if your custom server implements the OpenAI /audio/translations endpoint.":
    "Attiva solo se il tuo server personalizzato implementa l'endpoint OpenAI /audio/translations.",
  "Translate speech to English": "Traduci il parlato in inglese",
  "Send audio to /audio/translations instead of /audio/transcriptions.":
    "Invia l'audio a /audio/translations invece che a /audio/transcriptions.",
  "Spoken language (optional)": "Lingua parlata (opzionale)",
  "Base ISO code without region (for example en, ja, pt). Leave empty to auto-detect.":
    "Codice ISO base senza regione (es. en, ja, it). Lascia vuoto per il rilevamento automatico.",
  "ISO language code (for example en, ja, pt-BR). Leave empty to auto-detect.":
    "Codice lingua ISO (es. en, ja, it-IT). Lascia vuoto per il rilevamento automatico.",
  "Auto-detect": "Rileva automaticamente",
  "Vocabulary prompt (optional)": "Vocabolario / prompt (opzionale)",
  "Proper nouns, character names, or terminology hints sent to the model ({used}/{max} characters).":
    "Nomi propri, personaggi o termini specifici inviati al modello ({used}/{max} caratteri).",
  "Optional names, places, or domain terms…": "Nomi, luoghi o termini opzionali…",
  "Extra headers (JSON, X-* only)": "Header extra (JSON, solo X-*)",
  "Optional JSON object with custom X-* headers (single-line, max 1024 chars). Authorization, Host, and Cookie are always blocked.":
    "Oggetto JSON opzionale con header X-* personalizzati (riga singola, max 1024 caratteri). Authorization, Host e Cookie sono sempre bloccati.",
  "Test with audio file": "Prova con file audio",
  "Pick a short local audio clip (up to 2 MB) to verify your provider, key, model, and real timestamp output before using it on videos.":
    "Scegli una breve clip audio locale (fino a 2 MB) per verificare provider, chiave, modello e timestamp reali prima di usarli sui video.",
  "Choose a short audio file (max 2 MB)": "Scegli un breve file audio (max 2 MB)",
  "Could not open the file picker. Try again.":
    "Impossibile aprire il selettore file. Riprova.",
  "Testing audio…": "Test audio in corso…",
  "Transcription test succeeded": "Test di trascrizione riuscito",
  Language: "Lingua",
  "Not reported": "Non segnalata",
  Segments: "Segmenti",
  "Timed words": "Parole temporizzate",
  "Generated subtitle layout": "Layout sottotitoli generati",
  "Control how generated transcripts are grouped into subtitle cues and wrapped into lines.":
    "Controlla come le trascrizioni generate vengono raggruppate in battute e mandate a capo.",
  "Subtitle break style": "Stile di interruzione sottotitoli",
  "Speech pauses groups words naturally at pauses and punctuation. Word count splits strictly by word limit. Provider segments keeps the provider's original cues.":
    "Pause del parlato raggruppa le parole in modo naturale su pause e punteggiatura. Conteggio parole divide al limite esatto. Segmenti provider mantiene i blocchi originali.",
  "Speech pauses": "Pause del parlato",
  "Word count": "Conteggio parole",
  "Provider segments": "Segmenti del provider",
  "Words per subtitle cue": "Parole per sottotitolo",
  "Maximum number of words in each subtitle cue (1–40).":
    "Numero massimo di parole in ciascuna battuta (1–40).",
  "Maximum words per line": "Massimo parole per riga",
  "Wrap cues onto a second line after this many words (0–40). Set to 0 to disable line wrapping.":
    "Manda a capo su una seconda riga dopo questo numero di parole (0–40). Imposta 0 per disattivare l'a capo.",
  "Audio & delivery": "Audio e consegna",
  "Advanced audio splitting, upload format, concurrency, and timeout settings for Stage 2 video transcription.":
    "Impostazioni avanzate di suddivisione audio, formato di caricamento, concorrenza e timeout.",
  "Advanced audio and delivery options": "Opzioni avanzate audio e consegna",
  "Delivery mode, MP3/FLAC format per route profile, chunk duration, parallel requests, upload size limit, and timeout.":
    "Modalità di consegna, formato MP3/FLAC per profilo di rotta, durata parte, richieste parallele, limite di upload e timeout.",
  "Subtitle delivery mode": "Modalità di consegna sottotitoli",
  "Progressive shows subtitles chunk by chunk as they finish. Complete waits until the entire video is transcribed.":
    "Progressivo mostra i sottotitoli blocco per blocco man mano che sono pronti. Completo attende la trascrizione dell'intero video.",
  Progressive: "Progressivo",
  Complete: "Completo",
  "Audio format for this route": "Formato audio per questa rotta",
  "Saved independently for the current provider, endpoint, mode, model, and pin combination. Default is MP3.":
    "Salvato separatamente per l'attuale combinazione di provider, endpoint, modalità, modello e blocco. Predefinito MP3.",
  "({count} custom route profile(s) saved)": "({count} profili di rotta personalizzati)",
  "Audio upload mode": "Modalità invio audio",
  "Split into chunks is safer for long videos and enables progressive subtitles. Whole audio sends a single request when within the size limit.":
    "Dividi in blocchi è più sicuro per video lunghi e attiva i sottotitoli progressivi. Audio intero invia una sola richiesta se entro il limite.",
  Chunks: "Blocchi",
  "Whole audio": "Audio intero",
  "Chunk duration (seconds)": "Durata blocco (secondi)",
  "Length of each audio part when sending in chunks (5–1200 seconds).":
    "Durata di ciascuna parte audio durante l'invio a blocchi (5–1200 secondi).",
  "Parallel requests": "Richieste parallele",
  "Number of audio chunks transcribed at the same time (1–3). Keep at 1 to avoid rate limits.":
    "Numero di blocchi audio trascritti contemporaneamente (1–3). Mantieni 1 per evitare limiti di frequenza.",
  "Maximum upload size (MB)": "Dimensione massima upload (MB)",
  "Hard limit per uploaded audio part (1–100 MB).":
    "Limite rigido per ogni parte audio caricata (1–100 MB).",
  "Request timeout (seconds)": "Timeout richiesta (secondi)",
  "Maximum time to wait for a single transcription request (10–600 seconds). Harbor never retries automatically.":
    "Tempo massimo di attesa per una singola richiesta di trascrizione (10–600 secondi). Harbor non riprova mai automaticamente.",
  "Maximum time to wait for a single transcription request (10–600 seconds). Timeouts are never retried automatically.":
    "Tempo massimo di attesa per una singola richiesta di trascrizione (10–600 secondi). I timeout non vengono mai ritentati automaticamente.",
  "Auto-retry on rate limit (HTTP 429)": "Riprova automaticamente su limite (HTTP 429)",
  "Automatically wait and retry only when the provider replies with HTTP 429 (rate limit). Never retries auth errors, timeouts, or network failures.":
    "Attende e riprova automaticamente solo quando il provider risponde con HTTP 429 (limite richieste). Non riprova mai errori di autenticazione, timeout o errori di rete.",
  "Retry delay (seconds)": "Ritardo tra i tentativi (secondi)",
  "Default wait before retrying after HTTP 429 when the provider does not send a Retry-After time (5–300 seconds). Waits over 5 minutes stop immediately and keep partial progress.":
    "Attesa predefinita prima di riprovare dopo HTTP 429 se il provider non invia Retry-After (5–300 secondi). Attese oltre 5 minuti si fermano subito mantenendo il progresso parziale.",
  "Max retries per part": "Tentativi max per parte",
  "Maximum automatic retries per audio part on HTTP 429 before stopping and saving partial progress (1–10).":
    "Massimo numero di tentativi automatici per parte audio su HTTP 429 prima di fermarsi e salvare i progressi parziali (1–10).",
  "Save folder & cache": "Cartella di salvataggio e cache",
  "Choose where generated subtitle files and reusable transcription cache are stored. Keeping the cache inside your save folder lets Google Drive Desktop or OneDrive sync it across computers.":
    "Scegli dove salvare i file dei sottotitoli generati e la cache riutilizzabile. Tenere la cache nella cartella di salvataggio consente a Google Drive Desktop o OneDrive di sincronizzarla tra computer.",
  "Subtitle save folder": "Cartella salvataggio sottotitoli",
  "Harbor app data folder": "Cartella dati di Harbor",
  "Store reusable cache in save folder": "Salva cache riutilizzabile nella cartella di salvataggio",
  "Save the reusable AI transcription cache inside the folder above so cloud tools like Google Drive Desktop or OneDrive can sync it automatically.":
    "Salva la cache riutilizzabile delle trascrizioni IA nella cartella sopra così che Google Drive Desktop o OneDrive possano sincronizzarla automaticamente.",
  "Export subtitle format": "Formato esportazione sottotitoli",
  "File format used when saving generated subtitles to disk.":
    "Formato file usato per salvare su disco i sottotitoli generati.",
  "Auto-save generated subtitles": "Salva automaticamente i sottotitoli generati",
  "Automatically write finished subtitles into the save folder above.":
    "Scrive automaticamente i sottotitoli completati nella cartella sopra.",
  "Enable transcription cache": "Attiva cache di trascrizione",
  "Reuse previous transcriptions for the same video and model so you do not pay twice for the same audio.":
    "Riutilizza le trascrizioni precedenti per lo stesso video e modello così da non pagare due volte lo stesso audio.",
  "Cache status": "Stato cache",
  "Default internal cache folder": "Cartella cache interna predefinita",
  "Reading cache status…": "Lettura stato cache…",
  "Cache is empty · 0 B": "La cache è vuota · 0 B",
  "{complete} complete, {partial} resumable · {size}":
    "{complete} completi, {partial} riprendibili · {size}",
  "{complete} cached subtitle(s) · {size}": "{complete} sottotitoli in cache · {size}",
  "Clear cache": "Svuota cache",
  "Clear AI subtitle cache?": "Svuotare la cache dei sottotitoli IA?",
  "This removes all cached complete and resumable AI transcriptions inside the cache folder.":
    "Rimuove tutte le trascrizioni IA complete e riprendibili salvate nella cartella cache.",
  "Exported .srt and .vtt files already saved in your subtitle save folder will not be deleted.":
    "I file .srt e .vtt già esportati nella tua cartella di salvataggio non verranno eliminati.",
  "Clearing…": "Svuotamento…",
  "Could not clear the AI subtitle cache.": "Impossibile svuotare la cache dei sottotitoli IA.",
  "Prefer cached AI subtitles on load": "Preferisci sottotitoli IA in cache all'apertura",
  "Automatically load and select a complete cached AI subtitle matching the exact video release and active audio track at zero API cost.":
    "Carica e seleziona automaticamente un sottotitolo IA completo in cache corrispondente esattamente alla versione del video e alla traccia audio attiva senza costi API.",
  "AI Subtitles": "Sottotitoli IA",
  "Generate AI subtitles": "Genera sottotitoli IA",
  "Resume AI generation": "Riprendi generazione IA",
  "Resume AI generation ({done}/{total})": "Riprendi generazione IA ({done}/{total})",
  Regenerate: "Rigenera",
  "Unavailable for live streams": "Non disponibile per dirette live",
  "Set your {provider} API key in Settings → Languages → Subtitle generation.":
    "Imposta la tua chiave API {provider} in Settings → Languages → Subtitle generation.",
  "Extracting audio…": "Estrazione audio…",
  "Resuming ({done}/{total})…": "Ripresa ({done}/{total})…",
  "Transcribing part {current}/{total} ({percent}%)…":
    "Trascrizione parte {current}/{total} ({percent}%)…",
  "Rate limited — retrying part {current}/{total} in {seconds}s…":
    "Limite raggiunto — nuovo tentativo parte {current}/{total} tra {seconds}s…",
  "Rate limited — retrying in {seconds}s…": "Limite raggiunto — nuovo tentativo tra {seconds}s…",
  "Formatting subtitles…": "Formattazione sottotitoli…",
  "Other release · Auto-Sync recommended": "Altra versione · Auto-Sync consigliato",
  "AI · {percent}%": "IA · {percent}%",
  "Enable automatic AI subtitle generation?":
    "Attivare la generazione automatica dei sottotitoli IA?",
  "This setting can send audio to your configured API provider automatically when videos start playing.":
    "Questa opzione può inviare automaticamente l'audio al provider API configurato all'avvio della riproduzione.",
  "Enable automatic mode": "Attiva modalità automatica",
  "In Always mode, Harbor will request AI transcription even when subtitles already exist, which consumes API credits on every eligible video.":
    "In modalità Sempre, Harbor richiederà la trascrizione IA anche se esistono già sottotitoli, consumando crediti API su ogni video compatibile.",
  "In When missing mode, Harbor will request AI transcription whenever no matching subtitle is found, which consumes API credits automatically.":
    "In modalità Se mancanti, Harbor richiederà la trascrizione IA ogni volta che non trova un sottotitolo corrispondente, consumando crediti API automaticamente.",
  "Tip: You can keep the maximum video length limit enabled or leave Automatic generation set to Off to generate subtitles manually.":
    "Suggerimento: puoi mantenere attivo il limite massimo di durata o lasciare Generazione automatica su Disattivato per generare manualmente.",
  "AI subtitles": "Sottotitoli IA",
  "AI Extracting…": "IA Estrazione…",
  "AI Resuming {done}/{total}": "IA Ripresa {done}/{total}",
  "AI {percent}% ({done}/{total})": "IA {percent}% ({done}/{total})",
  "AI {percent}%": "IA {percent}%",
  "AI Retry {seconds}s": "IA Riprova {seconds}s",
  "AI Formatting…": "IA Formattazione…",
  "AI subtitles ready": "Sottotitoli IA pronti",
  "AI subtitles failed": "Errore sottotitoli IA",
  "AI subtitles ({percent}%) — click for options":
    "Sottotitoli IA ({percent}%) — clicca per opzioni",
  "AI subtitles: On (right-click for options)":
    "Sottotitoli IA: Attivi (tasto destro per opzioni)",
  "AI subtitles: Off (click to enable)": "Sottotitoli IA: Disattivati (clicca per attivare)",
  "Resume AI subtitles (right-click for options)":
    "Riprendi sottotitoli IA (tasto destro per opzioni)",
  "Generate AI subtitles (right-click for options)":
    "Genera sottotitoli IA (tasto destro per opzioni)",
  "Turn AI subtitles off": "Disattiva sottotitoli IA",
  "Turn AI subtitles on": "Attiva sottotitoli IA",
  "Cancel generation": "Annulla generazione",
  "Regenerate from scratch": "Rigenera da zero",
  "Open save folder": "Apri cartella salvata",
  "Subtitle generation settings": "Impostazioni generazione sottotitoli",
  "Part {current}/{total}": "Parte {current}/{total}",
  "Generate / toggle AI subtitles": "Genera / attiva-disattiva sottotitoli IA",
  "Start AI subtitle generation (or resume partial progress), or toggle the ready AI subtitle on and off.":
    "Avvia la generazione di sottotitoli IA (o riprende l'avanzamento parziale), oppure attiva e disattiva il sottotitolo IA pronto.",
  "Regenerate AI subtitles": "Rigenera sottotitoli IA",
  "Generate AI subtitles from scratch for the current video, ignoring cached results.":
    "Genera sottotitoli IA da zero per il video corrente, ignorando la cache salvata.",
  "AI subtitle generation is disabled or unavailable here.":
    "La generazione di sottotitoli IA è disattivata o non disponibile qui.",
  Generating: "Generazione",
  "Rate limited": "Limite raggiunto",
  "Progress indicator style": "Stile indicatore di progresso",
  "Choose between the compact floating pill or a minimal icon-and-text label over the video.":
    "Scegli tra la pillola mobile compatta o un'etichetta minimale icona e testo sul video.",
  "Compact pill": "Pillola compatta",
  "Minimal (icon & text only)": "Minimale (solo icona e testo)",
  "Progress indicator visibility": "Visibilità indicatore di progresso",
  "Control when the on-screen progress indicator appears during subtitle generation.":
    "Controlla quando l'indicatore di progresso appare sullo schermo durante la generazione.",
  "Always while generating": "Sempre durante la generazione",
  "Only with player controls": "Solo con i controlli del lettore",
  Hidden: "Nascosto",
  "Progress indicator opacity": "Opacità indicatore di progresso",
  "Adjust transparency of the on-screen progress indicator (25%–100%).":
    "Regola la trasparenza dell'indicatore di progresso su schermo (25%–100%).",
  "Prioritize current playback position": "Dai priorità alla posizione di riproduzione attuale",
  "When generating or resuming mid-video, transcribe from your current playback position to the end first, then automatically fill in any earlier missing parts.":
    "Quando generi o riprendi a metà video, trascrive prima dalla posizione attuale fino alla fine e poi completa automaticamente le parti iniziali mancanti.",
  Automation: "Automazione",
  "Automation rule for this title": "Regola di automazione per questo titolo",
  "Follow global default": "Segui impostazione globale",
  "Always auto-generate": "Genera sempre automaticamente",
  "Auto-generate if missing": "Genera automaticamente se mancanti",
  "Never auto-generate": "Non generare mai automaticamente",
  "Auto-generate for this session": "Genera automaticamente per questa sessione",
  "Auto: Always (series rule)": "Auto: Sempre (regola serie)",
  "Auto: When missing (series rule)": "Auto: Se mancanti (regola serie)",
  "Auto: Never (series rule)": "Auto: Mai (regola serie)",
  "Auto: Always (global)": "Auto: Sempre (globale)",
  "Auto: When missing (global)": "Auto: Se mancanti (globale)",
  "Auto: On for this session": "Auto: Attivo per questa sessione",
  "Auto-AI skipped (subtitle available)": "Auto-IA saltata (sottotitolo disponibile)",
  "Auto-AI paused (long video)": "Auto-IA in pausa (video lungo)",
  "Long video ({minutes} min)": "Video lungo ({minutes} min)",
  "Automatic AI subtitle generation paused to protect your API credits.":
    "Generazione automatica dei sottotitoli IA in pausa per proteggere i tuoi crediti API.",
  "Generate now": "Genera ora",
  "Not now": "Non ora",
  "Saved override": "Regola salvata",
  "Mode for {title}": "Modalità per {title}",
  Never: "Mai",
  "Auto-generate": "Generazione automatica",
  "Auto-generate AI subtitles": "Genera sottotitoli IA automaticamente",
  "Automatic modes spend API credits. Manage API keys in desktop Settings.":
    "Le modalità automatiche consumano crediti API. Gestisci le chiavi API nelle Impostazioni desktop.",
  "You can bind extra player actions (such as Generate / toggle AI subtitles and Regenerate AI subtitles) or button combinations under Hotkeys.":
    "Puoi associare azioni extra del lettore (come Genera / attiva-disattiva sottotitoli IA e Rigenera sottotitoli IA) o combinazioni di tasti in Hotkeys.",
  "Could not open that folder. Check that the folder exists.":
    "Impossibile aprire quella cartella. Verifica che la cartella esista.",
};

export default aiSubtitles;
