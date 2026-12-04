// Native AI subtitle generation settings.
const aiSubtitles: Record<string, string> = {
  Generation: "Generierung",
  "Subtitle generation": "Untertitelerzeugung",
  "Native AI subtitle generation runs in the Harbor desktop app on Windows, macOS, and Linux.":
    "Die native KI-Untertitelerzeugung läuft in der Harbor-Desktop-App unter Windows, macOS und Linux.",
  "Open Harbor on a desktop computer to configure transcription providers, test audio clips, and manage your subtitle save folder.":
    "Öffnen Sie Harbor auf einem Desktop-Computer, um Transkriptionsanbieter einzurichten, Audioclips zu testen und Ihren Untertitel-Speicherordner zu verwalten.",
  "Generate synchronized subtitles natively using your own transcription API provider. API keys are stored separately in Harbor's local secure vault.":
    "Erzeugen Sie synchronisierte Untertitel nativ über Ihren eigenen Transkriptions-API-Anbieter. API-Schlüssel werden getrennt im lokalen Tresor von Harbor gespeichert.",
  "Enable AI subtitle generation": "KI-Untertitelerzeugung aktivieren",
  "Turns on Harbor's built-in AI subtitle generation settings and prepares the feature for playback.":
    "Aktiviert Harbors integrierte Einstellungen zur KI-Untertitelerzeugung und bereitet die Funktion für die Wiedergabe vor.",
  "Show AI subtitles button in player": "KI-Untertitel-Schaltfläche im Player anzeigen",
  "Display a quick button in the player bar to generate subtitles on demand (activates in the player integration stage).":
    "Zeigt eine Schnellschaltfläche in der Player-Leiste zum Erzeugen von Untertiteln bei Bedarf.",
  "Activate generated subtitle track automatically":
    "Erzeugte Untertitelspur automatisch aktivieren",
  "Select the newly generated subtitle track automatically as soon as it is ready.":
    "Wählt die neu erzeugte Untertitelspur automatisch aus, sobald sie bereit ist.",
  "Automatic generation": "Automatische Erzeugung",
  "Choose whether Harbor should start generating subtitles automatically when playback begins. Automatic modes send audio to your API provider and use API credits.":
    "Legen Sie fest, ob Harbor beim Wiedergabestart automatisch Untertitel erzeugen soll. Automatische Modi senden Audio an Ihren API-Anbieter und verbrauchen API-Guthaben.",
  Off: "Aus",
  "When missing": "Wenn fehlend",
  Always: "Immer",
  "Start delay (seconds)": "Startverzögerung (Sekunden)",
  "Wait this many seconds after playback starts before automatic generation triggers (0–60 seconds).":
    "Wartet nach Wiedergabestart so viele Sekunden, bevor die automatische Erzeugung startet (0–60 Sekunden).",
  "Maximum video length (minutes)": "Maximale Videolänge (Minuten)",
  "Skip automatic generation for videos longer than this limit to avoid unexpected API costs. Set to 0 for no limit (0–600 minutes).":
    "Überspringt die automatische Erzeugung bei längeren Videos, um unerwartete API-Kosten zu vermeiden. 0 bedeutet kein Limit (0–600 Minuten).",
  "Per-series overrides": "Serienspezifische Regeln",
  "Saved series-specific rules override the global automatic generation setting.":
    "Gespeicherte Regeln pro Serie überschreiben die globale Einstellung für die automatische Erzeugung.",
  "No per-series overrides saved yet.": "Noch keine serienspezifischen Regeln gespeichert.",
  Mode: "Modus",
  inherit: "übernehmen",
  always: "immer",
  missing: "wenn fehlend",
  never: "nie",
  "Remove override": "Regel entfernen",
  "AI transcription provider": "KI-Transkriptionsanbieter",
  "Configure your transcription service, model, and optional hints. Harbor validates every setting before sending any audio and never retries or switches providers silently.":
    "Konfigurieren Sie Transkriptionsdienst, Modell und optionale Hinweise. Harbor prüft jede Einstellung vor dem Senden von Audio und wiederholt oder wechselt Anbieter niemals stillschweigend.",
  "Transcription provider": "Transkriptionsanbieter",
  "Each provider keeps its own separate API key in Harbor's secure vault so switching providers never overwrites another key.":
    "Jeder Anbieter speichert seinen eigenen API-Schlüssel getrennt im sicheren Tresor von Harbor, sodass ein Anbieterwechsel keinen anderen Schlüssel überschreibt.",
  "Custom API": "Benutzerdefinierte API",
  "OpenRouter API key": "OpenRouter-API-Schlüssel",
  "Groq API key": "Groq-API-Schlüssel",
  "DeepInfra API key": "DeepInfra-API-Schlüssel",
  "Custom API key": "Benutzerdefinierter API-Schlüssel",
  "Paste your DeepInfra API key": "DeepInfra-API-Schlüssel einfügen",
  "Paste your API key (optional on localhost)": "API-Schlüssel einfügen (auf localhost optional)",
  "OpenRouter keys": "OpenRouter-Schlüssel",
  "Groq Console": "Groq-Konsole",
  "DeepInfra API keys": "DeepInfra-API-Schlüssel",
  "Saved only in Harbor's local secure vault (secrets.json), never in settings.json, browser storage, or backups.":
    "Wird nur in Harbors lokalem sicheren Tresor (secrets.json) gespeichert, niemals in settings.json, Browser-Speicher oder Backups.",
  "Could not save the API key to Harbor's secure vault.":
    "API-Schlüssel konnte nicht im sicheren Tresor von Harbor gespeichert werden.",
  "API base URL": "API-Basis-URL",
  "HTTPS endpoint, or http://127.0.0.1 / http://localhost for a local server (for example https://api.example.com/v1).":
    "HTTPS-Endpunkt oder http://127.0.0.1 / http://localhost für einen lokalen Server (z. B. https://api.example.com/v1).",
  "OpenRouter API mode": "OpenRouter-API-Modus",
  "Audio Transcriptions uses Whisper-compatible endpoints. Chat Completions sends base64 audio to multimodal chat models and supports strict provider pinning.":
    "Audio Transcriptions nutzt Whisper-kompatible Endpunkte. Chat Completions sendet Base64-Audio an multimodale Chat-Modelle und unterstützt striktes Anbieter-Pinning.",
  "Custom API mode": "Benutzerdefinierter API-Modus",
  "Use Audio Transcriptions for OpenAI-compatible /audio/transcriptions endpoints, or Chat Completions for audio-capable chat models.":
    "Nutzen Sie Audio Transcriptions für OpenAI-kompatible /audio/transcriptions-Endpunkte oder Chat Completions für audiofähige Chat-Modelle.",
  "Audio Transcriptions": "Audio-Transkriptionen",
  "Chat Completions": "Chat Completions",
  "Transcription model": "Transkriptionsmodell",
  "Enter a Groq model ID without the openai/ prefix, such as whisper-large-v3-turbo.":
    "Geben Sie eine Groq-Modell-ID ohne das Präfix openai/ ein, z. B. whisper-large-v3-turbo.",
  "Enter a DeepInfra model ID in org/model format, such as openai/whisper-large-v3-turbo.":
    "Geben Sie eine DeepInfra-Modell-ID im Format org/model ein, z. B. openai/whisper-large-v3-turbo.",
  "Enter a model ID or click Fetch models to browse compatible models.":
    "Geben Sie eine Modell-ID ein oder klicken Sie auf Modelle abrufen, um kompatible Modelle zu durchsuchen.",
  "Fetch models": "Modelle abrufen",
  "Fetching models…": "Modelle werden abgerufen…",
  "Choose a discovered model": "Gefundenes Modell wählen",
  "Select a fetched model…": "Abgerufenes Modell auswählen…",
  "Found {count} compatible models.": "{count} kompatible Modelle gefunden.",
  "No compatible models were returned. You can still enter a model ID manually.":
    "Keine kompatiblen Modelle zurückgegeben. Sie können weiterhin eine Modell-ID manuell eingeben.",
  "Pin provider (optional)": "Anbieter festlegen (optional)",
  "Restrict OpenRouter Chat Completions to a specific upstream provider slug (for example deepinfra or google-vertex). Leave empty for default routing.":
    "Beschränkt OpenRouter Chat Completions auf einen bestimmten Upstream-Anbieter-Slug (z. B. deepinfra oder google-vertex). Leer lassen für Standard-Routing.",
  "Optional upstream provider slug sent in the provider field when supported by your endpoint.":
    "Optionaler Upstream-Anbieter-Slug, der im Feld provider gesendet wird, sofern unterstützt.",
  "Strict mode (never fall back)": "Strikter Modus (kein Fallback)",
  "Requires Chat Completions and a pinned provider (or model:provider shorthand). Blocks requests instead of letting OpenRouter fall back to another provider.":
    "Erfordert Chat Completions und einen festgelegten Anbieter (oder model:provider). Blockiert Anfragen, statt OpenRouter auf einen anderen Anbieter ausweichen zu lassen.",
  "Response format": "Antwortformat",
  "verbose_json returns real segment and word timestamps. Plain json is accepted only if the provider includes timestamps.":
    "verbose_json liefert echte Segment- und Wort-Zeitstempel. Einfaches json wird nur akzeptiert, wenn der Anbieter Zeitstempel mitliefert.",
  "Word-level timestamps": "Zeitstempel auf Wortebene",
  "Request word timing in addition to segment timing for cleaner speech-based subtitle breaks.":
    "Fordert zusätzlich zu Segment-Zeitstempeln Wort-Zeitstempel für natürlichere Untertitelumbrüche an.",
  "Endpoint supports /audio/translations": "Endpunkt unterstützt /audio/translations",
  "Enable only if your custom server implements the OpenAI /audio/translations endpoint.":
    "Nur aktivieren, wenn Ihr eigener Server den OpenAI-Endpunkt /audio/translations implementiert.",
  "Translate speech to English": "Sprache ins Englische übersetzen",
  "Send audio to /audio/translations instead of /audio/transcriptions.":
    "Sendet Audio an /audio/translations statt an /audio/transcriptions.",
  "Spoken language (optional)": "Gesprochene Sprache (optional)",
  "Base ISO code without region (for example en, ja, pt). Leave empty to auto-detect.":
    "Basis-ISO-Code ohne Region (z. B. en, ja, de). Leer lassen für automatische Erkennung.",
  "ISO language code (for example en, ja, pt-BR). Leave empty to auto-detect.":
    "ISO-Sprachcode (z. B. en, ja, de-DE). Leer lassen für automatische Erkennung.",
  "Auto-detect": "Automatisch erkennen",
  "Vocabulary prompt (optional)": "Vokabular-Hinweis (optional)",
  "Proper nouns, character names, or terminology hints sent to the model ({used}/{max} characters).":
    "Eigennamen, Charakternamen oder Fachbegriffe, die an das Modell gesendet werden ({used}/{max} Zeichen).",
  "Optional names, places, or domain terms…": "Optionale Namen, Orte oder Fachbegriffe…",
  "Extra headers (JSON, X-* only)": "Zusätzliche Header (JSON, nur X-*)",
  "Optional JSON object with custom X-* headers (single-line, max 1024 chars). Authorization, Host, and Cookie are always blocked.":
    "Optionales JSON-Objekt mit benutzerdefinierten X-*-Headern (einzeilig, max. 1024 Zeichen). Authorization, Host und Cookie sind immer blockiert.",
  "Test with audio file": "Mit Audiodatei testen",
  "Pick a short local audio clip (up to 2 MB) to verify your provider, key, model, and real timestamp output before using it on videos.":
    "Wählen Sie einen kurzen lokalen Audioclip (bis zu 2 MB), um Anbieter, Schlüssel, Modell und echte Zeitstempel vor der Nutzung zu prüfen.",
  "Choose a short audio file (max 2 MB)": "Kurze Audiodatei wählen (max. 2 MB)",
  "Could not open the file picker. Try again.":
    "Dateiauswahl konnte nicht geöffnet werden. Bitte erneut versuchen.",
  "Testing audio…": "Audio wird getestet…",
  "Transcription test succeeded": "Transkriptionstest erfolgreich",
  Language: "Sprache",
  "Not reported": "Nicht gemeldet",
  Segments: "Segmente",
  "Timed words": "Wörter mit Zeitstempel",
  "Generated subtitle layout": "Layout erzeugter Untertitel",
  "Control how generated transcripts are grouped into subtitle cues and wrapped into lines.":
    "Steuern Sie, wie erzeugte Transkripte in Untertitel gruppiert und umgebrochen werden.",
  "Subtitle break style": "Untertitel-Trennungsstil",
  "Speech pauses groups words naturally at pauses and punctuation. Word count splits strictly by word limit. Provider segments keeps the provider's original cues.":
    "Sprechpausen gruppiert Wörter natürlich an Pausen und Satzzeichen. Wortanzahl teilt strikt nach Wortlimit. Anbieter-Segmente behält die Originalblöcke bei.",
  "Speech pauses": "Sprechpausen",
  "Word count": "Wortanzahl",
  "Provider segments": "Anbieter-Segmente",
  "Words per subtitle cue": "Wörter pro Untertitel",
  "Maximum number of words in each subtitle cue (1–40).":
    "Maximale Wortanzahl pro Untertitelblock (1–40).",
  "Maximum words per line": "Maximale Wörter pro Zeile",
  "Wrap cues onto a second line after this many words (0–40). Set to 0 to disable line wrapping.":
    "Bricht nach so vielen Wörtern in eine zweite Zeile um (0–40). 0 deaktiviert den Zeilenumbruch.",
  "Audio & delivery": "Audio & Auslieferung",
  "Advanced audio splitting, upload format, concurrency, and timeout settings for Stage 2 video transcription.":
    "Erweiterte Einstellungen für Audioaufteilung, Upload-Format, Parallelität und Zeitlimits.",
  "Advanced audio and delivery options": "Erweiterte Audio- und Auslieferungsoptionen",
  "Delivery mode, MP3/FLAC format per route profile, chunk duration, parallel requests, upload size limit, and timeout.":
    "Auslieferungsmodus, MP3/FLAC-Format pro Routenprofil, Segmentdauer, parallele Anfragen, Upload-Limit und Zeitlimit.",
  "Subtitle delivery mode": "Untertitel-Auslieferungsmodus",
  "Progressive shows subtitles chunk by chunk as they finish. Complete waits until the entire video is transcribed.":
    "Progressiv zeigt Untertitel Segment für Segment an, sobald sie fertig sind. Vollständig wartet, bis das gesamte Video transkribiert wurde.",
  Progressive: "Progressiv",
  Complete: "Vollständig",
  "Audio format for this route": "Audioformat für diese Route",
  "Saved independently for the current provider, endpoint, mode, model, and pin combination. Default is MP3.":
    "Wird unabhängig für die aktuelle Kombination aus Anbieter, Endpunkt, Modus, Modell und Pinning gespeichert. Standard ist MP3.",
  "({count} custom route profile(s) saved)": "({count} benutzerdefinierte Routenprofile)",
  "Audio upload mode": "Audio-Upload-Modus",
  "Split into chunks is safer for long videos and enables progressive subtitles. Whole audio sends a single request when within the size limit.":
    "In Segmente teilen ist sicherer für lange Videos und ermöglicht progressive Untertitel. Gesamtes Audio sendet eine einzige Anfrage, wenn das Limit eingehalten wird.",
  Chunks: "Segmente",
  "Whole audio": "Gesamtes Audio",
  "Chunk duration (seconds)": "Segmentdauer (Sekunden)",
  "Length of each audio part when sending in chunks (5–1200 seconds).":
    "Länge jedes Audioteils bei segmentiertem Versand (5–1200 Sekunden).",
  "Parallel requests": "Parallele Anfragen",
  "Number of audio chunks transcribed at the same time (1–3). Keep at 1 to avoid rate limits.":
    "Anzahl gleichzeitig transkribierter Segmente (1–3). Bei 1 belassen, um Ratenlimits zu vermeiden.",
  "Maximum upload size (MB)": "Maximale Upload-Größe (MB)",
  "Hard limit per uploaded audio part (1–100 MB).":
    "Festes Limit pro hochgeladenem Audioteil (1–100 MB).",
  "Request timeout (seconds)": "Zeitlimit der Anfrage (Sekunden)",
  "Maximum time to wait for a single transcription request (10–600 seconds). Harbor never retries automatically.":
    "Maximale Wartezeit für eine einzelne Transkriptionsanfrage (10–600 Sekunden). Harbor wiederholt niemals automatisch.",
  "Maximum time to wait for a single transcription request (10–600 seconds). Timeouts are never retried automatically.":
    "Maximale Wartezeit für eine einzelne Transkriptionsanfrage (10–600 Sekunden). Zeitüberschreitungen werden nie automatisch wiederholt.",
  "Auto-retry on rate limit (HTTP 429)": "Bei Ratenlimit automatisch wiederholen (HTTP 429)",
  "Automatically wait and retry only when the provider replies with HTTP 429 (rate limit). Never retries auth errors, timeouts, or network failures.":
    "Wartet und wiederholt automatisch nur, wenn der Anbieter mit HTTP 429 (Ratenlimit) antwortet. Wiederholt niemals Auth-Fehler, Timeouts oder Netzwerkfehler.",
  "Retry delay (seconds)": "Wartezeit vor Wiederholung (Sekunden)",
  "Default wait before retrying after HTTP 429 when the provider does not send a Retry-After time (5–300 seconds). Waits over 5 minutes stop immediately and keep partial progress.":
    "Standardwartezeit nach HTTP 429, wenn kein Retry-After gesendet wird (5–300 Sekunden). Wartezeiten über 5 Minuten stoppen sofort und behalten den Teilfortschritt.",
  "Max retries per part": "Max. Wiederholungen pro Teil",
  "Maximum automatic retries per audio part on HTTP 429 before stopping and saving partial progress (1–10).":
    "Maximale automatische Wiederholungen pro Audioteil bei HTTP 429, bevor gestoppt und Teilfortschritt gespeichert wird (1–10).",
  "Save folder & cache": "Speicherordner & Cache",
  "Choose where generated subtitle files and reusable transcription cache are stored. Keeping the cache inside your save folder lets Google Drive Desktop or OneDrive sync it across computers.":
    "Legen Sie fest, wo erzeugte Untertitel und der wiederverwendbare Cache gespeichert werden. Liegt der Cache im Speicherordner, können Google Drive Desktop oder OneDrive ihn synchronisieren.",
  "Subtitle save folder": "Untertitel-Speicherordner",
  "Harbor app data folder": "Harbor-Anwendungsordner",
  "Store reusable cache in save folder": "Wiederverwendbaren Cache im Speicherordner ablegen",
  "Save the reusable AI transcription cache inside the folder above so cloud tools like Google Drive Desktop or OneDrive can sync it automatically.":
    "Speichert den wiederverwendbaren KI-Transkriptionscache im obigen Ordner zur automatischen Cloud-Synchronisierung.",
  "Export subtitle format": "Exportformat für Untertitel",
  "File format used when saving generated subtitles to disk.":
    "Dateiformat beim Speichern erzeugter Untertitel auf der Festplatte.",
  "Auto-save generated subtitles": "Erzeugte Untertitel automatisch speichern",
  "Automatically write finished subtitles into the save folder above.":
    "Schreibt fertige Untertitel automatisch in den obigen Speicherordner.",
  "Enable transcription cache": "Transkriptions-Cache aktivieren",
  "Reuse previous transcriptions for the same video and model so you do not pay twice for the same audio.":
    "Verwendet frühere Transkriptionen für dasselbe Video und Modell wieder, damit Sie nicht doppelt zahlen.",
  "Cache status": "Cache-Status",
  "Default internal cache folder": "Interner Standard-Cache-Ordner",
  "Reading cache status…": "Cache-Status wird gelesen…",
  "Cache is empty · 0 B": "Cache ist leer · 0 B",
  "{complete} complete, {partial} resumable · {size}":
    "{complete} vollständig, {partial} fortsetzbar · {size}",
  "{complete} cached subtitle(s) · {size}": "{complete} zwischengespeicherte Untertitel · {size}",
  "Clear cache": "Cache leeren",
  "Clear AI subtitle cache?": "KI-Untertitel-Cache leeren?",
  "This removes all cached complete and resumable AI transcriptions inside the cache folder.":
    "Dadurch werden alle vollständigen und fortsetzbaren KI-Transkriptionen im Cache-Ordner entfernt.",
  "Exported .srt and .vtt files already saved in your subtitle save folder will not be deleted.":
    "Bereits in Ihrem Speicherordner gesicherte .srt- und .vtt-Dateien werden nicht gelöscht.",
  "Clearing…": "Wird geleert…",
  "Could not clear the AI subtitle cache.": "KI-Untertitel-Cache konnte nicht geleert werden.",
  "Prefer cached AI subtitles on load": "Zwischengespeicherte KI-Untertitel beim Laden bevorzugen",
  "Automatically load and select a complete cached AI subtitle matching the exact video release and active audio track at zero API cost.":
    "Lädt und wählt automatisch einen vollständigen zwischengespeicherten KI-Untertitel passend zur exakten Videoversion und aktiven Audiospur ohne API-Kosten.",
  "AI Subtitles": "KI-Untertitel",
  "Generate AI subtitles": "KI-Untertitel erzeugen",
  "Resume AI generation": "KI-Erzeugung fortsetzen",
  "Resume AI generation ({done}/{total})": "KI-Erzeugung fortsetzen ({done}/{total})",
  Regenerate: "Neu erzeugen",
  "Unavailable for live streams": "Für Livestreams nicht verfügbar",
  "Set your {provider} API key in Settings → Languages → Subtitle generation.":
    "Hinterlegen Sie Ihren {provider}-API-Schlüssel unter Settings → Languages → Subtitle generation.",
  "Extracting audio…": "Audio wird extrahiert…",
  "Resuming ({done}/{total})…": "Wird fortgesetzt ({done}/{total})…",
  "Transcribing part {current}/{total} ({percent}%)…":
    "Transkribiere Teil {current}/{total} ({percent}%)…",
  "Rate limited — retrying part {current}/{total} in {seconds}s…":
    "Ratenlimit — Teil {current}/{total} in {seconds}s erneut…",
  "Rate limited — retrying in {seconds}s…": "Ratenlimit — neuer Versuch in {seconds}s…",
  "Formatting subtitles…": "Untertitel werden formatiert…",
  "Other release · Auto-Sync recommended": "Andere Version · Auto-Sync empfohlen",
  "AI · {percent}%": "KI · {percent}%",
  "Enable automatic AI subtitle generation?": "Automatische KI-Untertitelerzeugung aktivieren?",
  "This setting can send audio to your configured API provider automatically when videos start playing.":
    "Diese Einstellung kann beim Starten von Videos automatisch Audio an Ihren konfigurierten API-Anbieter senden.",
  "Enable automatic mode": "Automatischen Modus aktivieren",
  "In Always mode, Harbor will request AI transcription even when subtitles already exist, which consumes API credits on every eligible video.":
    "Im Modus Immer fordert Harbor eine KI-Transkription selbst dann an, wenn bereits Untertitel vorhanden sind, was bei jedem geeigneten Video API-Guthaben verbraucht.",
  "In When missing mode, Harbor will request AI transcription whenever no matching subtitle is found, which consumes API credits automatically.":
    "Im Modus Wenn fehlend fordert Harbor automatisch eine KI-Transkription an, sobald kein passender Untertitel gefunden wird, was API-Guthaben verbraucht.",
  "Tip: You can keep the maximum video length limit enabled or leave Automatic generation set to Off to generate subtitles manually.":
    "Tipp: Sie können das maximale Videolängenlimit aktiviert lassen oder Automatische Erzeugung auf Aus lassen, um Untertitel manuell zu erzeugen.",
  "AI subtitles": "KI-Untertitel",
  "AI Extracting…": "KI Extrahiert…",
  "AI Resuming {done}/{total}": "KI Fortsetzen {done}/{total}",
  "AI {percent}% ({done}/{total})": "KI {percent}% ({done}/{total})",
  "AI {percent}%": "KI {percent}%",
  "AI Retry {seconds}s": "KI Neustart {seconds}s",
  "AI Formatting…": "KI Formatiert…",
  "AI subtitles ready": "KI-Untertitel bereit",
  "AI subtitles failed": "KI-Untertitel fehlgeschlagen",
  "AI subtitles ({percent}%) — click for options":
    "KI-Untertitel ({percent}%) — klicken für Optionen",
  "AI subtitles: On (right-click for options)":
    "KI-Untertitel: Ein (Rechtsklick für Optionen)",
  "AI subtitles: Off (click to enable)": "KI-Untertitel: Aus (Klicken zum Aktivieren)",
  "Resume AI subtitles (right-click for options)":
    "KI-Untertitel fortsetzen (Rechtsklick für Optionen)",
  "Generate AI subtitles (right-click for options)":
    "KI-Untertitel erzeugen (Rechtsklick für Optionen)",
  "Turn AI subtitles off": "KI-Untertitel ausschalten",
  "Turn AI subtitles on": "KI-Untertitel einschalten",
  "Cancel generation": "Erzeugung abbrechen",
  "Regenerate from scratch": "Von Grund auf neu erzeugen",
  "Open save folder": "Speicherordner öffnen",
  "Subtitle generation settings": "Einstellungen zur Untertitelerzeugung",
  "Part {current}/{total}": "Teil {current}/{total}",
  "Generate / toggle AI subtitles": "KI-Untertitel erzeugen / umschalten",
  "Start AI subtitle generation (or resume partial progress), or toggle the ready AI subtitle on and off.":
    "Startet die KI-Untertitelerzeugung (oder setzt den Teilfortschritt fort) oder schaltet bereite KI-Untertitel um.",
  "Regenerate AI subtitles": "KI-Untertitel neu erzeugen",
  "Generate AI subtitles from scratch for the current video, ignoring cached results.":
    "Erzeugt KI-Untertitel für das aktuelle Video von Grund auf neu und ignoriert den Cache.",
  "AI subtitle generation is disabled or unavailable here.":
    "KI-Untertitelerzeugung ist hier deaktiviert oder nicht verfügbar.",
  Generating: "Wird erzeugt",
  "Rate limited": "Ratenlimit erreicht",
  "Progress indicator style": "Stil der Fortschrittsanzeige",
  "Choose between the compact floating pill or a minimal icon-and-text label over the video.":
    "Wählen Sie zwischen der kompakten schwebenden Pille oder einem minimalistischen Symbol-Text-Hinweis über dem Video.",
  "Compact pill": "Kompakte Pille",
  "Minimal (icon & text only)": "Minimalistisch (nur Symbol & Text)",
  "Progress indicator visibility": "Sichtbarkeit der Fortschrittsanzeige",
  "Control when the on-screen progress indicator appears during subtitle generation.":
    "Steuern Sie, wann die Fortschrittsanzeige während der Untertitelerzeugung auf dem Bildschirm erscheint.",
  "Always while generating": "Immer während der Erzeugung",
  "Only with player controls": "Nur mit Player-Steuerung",
  Hidden: "Ausgeblendet",
  "Progress indicator opacity": "Deckkraft der Fortschrittsanzeige",
  "Adjust transparency of the on-screen progress indicator (25%–100%).":
    "Transparenz der Fortschrittsanzeige auf dem Bildschirm anpassen (25%–100%).",
  "Prioritize current playback position": "Aktuelle Wiedergabeposition priorisieren",
  "When generating or resuming mid-video, transcribe from your current playback position to the end first, then automatically fill in any earlier missing parts.":
    "Transkribiert beim Starten oder Fortsetzen mitten im Video zuerst von der aktuellen Position bis zum Ende und ergänzt danach automatisch den fehlenden Anfang.",
  Automation: "Automatisierung",
  "Automation rule for this title": "Automatisierungsregel für diesen Titel",
  "Follow global default": "Globaler Standard",
  "Always auto-generate": "Immer automatisch erzeugen",
  "Auto-generate if missing": "Automatisch erzeugen, wenn fehlend",
  "Never auto-generate": "Nie automatisch erzeugen",
  "Auto-generate for this session": "Für diese Sitzung automatisch erzeugen",
  "Auto: Always (series rule)": "Auto: Immer (Serienregel)",
  "Auto: When missing (series rule)": "Auto: Wenn fehlend (Serienregel)",
  "Auto: Never (series rule)": "Auto: Nie (Serienregel)",
  "Auto: Always (global)": "Auto: Immer (global)",
  "Auto: When missing (global)": "Auto: Wenn fehlend (global)",
  "Auto: On for this session": "Auto: Für diese Sitzung aktiv",
  "Auto-AI skipped (subtitle available)": "Auto-KI übersprungen (Untertitel vorhanden)",
  "Auto-AI paused (long video)": "Auto-KI pausiert (langes Video)",
  "Long video ({minutes} min)": "Langes Video ({minutes} Min.)",
  "Automatic AI subtitle generation paused to protect your API credits.":
    "Automatische KI-Untertitelerzeugung zum Schutz Ihres API-Guthabens pausiert.",
  "Generate now": "Jetzt erzeugen",
  "Not now": "Jetzt nicht",
  "Saved override": "Gespeicherte Regel",
  "Mode for {title}": "Modus für {title}",
  Never: "Nie",
  "Auto-generate": "Automatisch erzeugen",
  "Auto-generate AI subtitles": "KI-Untertitel automatisch erzeugen",
  "Automatic modes spend API credits. Manage API keys in desktop Settings.":
    "Automatische Modi verbrauchen API-Guthaben. Verwalten Sie API-Schlüssel in den Desktop-Einstellungen.",
  "You can bind extra player actions (such as Generate / toggle AI subtitles and Regenerate AI subtitles) or button combinations under Hotkeys.":
    "Sie können zusätzliche Player-Aktionen (wie KI-Untertitel erzeugen / umschalten und KI-Untertitel neu erzeugen) oder Tastenkombinationen unter Hotkeys belegen.",
  "Could not open that folder. Check that the folder exists.":
    "Dieser Ordner konnte nicht geöffnet werden. Prüfe, ob der Ordner existiert.",
};

export default aiSubtitles;
