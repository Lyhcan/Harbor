// Native AI subtitle generation settings.
const aiSubtitles: Record<string, string> = {
  Generation: "Génération",
  "Subtitle generation": "Génération de sous-titres",
  "Native AI subtitle generation runs in the Harbor desktop app on Windows, macOS, and Linux.":
    "La génération native de sous-titres par IA fonctionne dans l'application de bureau Harbor sur Windows, macOS et Linux.",
  "Open Harbor on a desktop computer to configure transcription providers, test audio clips, and manage your subtitle save folder.":
    "Ouvrez Harbor sur un ordinateur de bureau pour configurer les fournisseurs de transcription, tester des extraits audio et gérer votre dossier d'enregistrement de sous-titres.",
  "Generate synchronized subtitles natively using your own transcription API provider. API keys are stored separately in Harbor's local secure vault.":
    "Générez des sous-titres synchronisés nativement avec votre propre fournisseur d'API de transcription. Les clés API sont stockées séparément dans le coffre sécurisé local de Harbor.",
  "Enable AI subtitle generation": "Activer la génération de sous-titres par IA",
  "Turns on Harbor's built-in AI subtitle generation settings and prepares the feature for playback.":
    "Active les réglages intégrés de génération de sous-titres par IA de Harbor et prépare la fonctionnalité pour la lecture.",
  "Show AI subtitles button in player": "Afficher le bouton Sous-titres IA dans le lecteur",
  "Display a quick button in the player bar to generate subtitles on demand (activates in the player integration stage).":
    "Affiche un bouton rapide dans la barre du lecteur pour générer des sous-titres à la demande.",
  "Activate generated subtitle track automatically":
    "Activer automatiquement la piste de sous-titres générée",
  "Select the newly generated subtitle track automatically as soon as it is ready.":
    "Sélectionne automatiquement la piste de sous-titres nouvellement générée dès qu'elle est prête.",
  "Automatic generation": "Génération automatique",
  "Choose whether Harbor should start generating subtitles automatically when playback begins. Automatic modes send audio to your API provider and use API credits.":
    "Choisissez si Harbor doit lancer la génération de sous-titres automatiquement au démarrage d'une vidéo. Les modes automatiques envoient l'audio à votre fournisseur d'API et consomment des crédits API.",
  Off: "Désactivé",
  "When missing": "Si manquant",
  Always: "Toujours",
  "Start delay (seconds)": "Délai initial (secondes)",
  "Wait this many seconds after playback starts before automatic generation triggers (0–60 seconds).":
    "Attend ce nombre de secondes après le début de la lecture avant de déclencher la génération automatique (0–60 secondes).",
  "Maximum video length (minutes)": "Durée maximale de vidéo (minutes)",
  "Skip automatic generation for videos longer than this limit to avoid unexpected API costs. Set to 0 for no limit (0–600 minutes).":
    "Ignore la génération automatique pour les vidéos dépassant cette limite afin d'éviter des coûts d'API imprévus. Réglez sur 0 pour aucune limite (0–600 minutes).",
  "Per-series overrides": "Règles par série",
  "Saved series-specific rules override the global automatic generation setting.":
    "Les règles enregistrées par série remplacent le paramètre global de génération automatique.",
  "No per-series overrides saved yet.": "Aucune règle par série enregistrée pour le moment.",
  Mode: "Mode",
  inherit: "hériter",
  always: "toujours",
  missing: "si manquant",
  never: "jamais",
  "Remove override": "Supprimer la règle",
  "AI transcription provider": "Fournisseur de transcription IA",
  "Configure your transcription service, model, and optional hints. Harbor validates every setting before sending any audio and never retries or switches providers silently.":
    "Configurez votre service de transcription, le modèle et les indications facultatives. Harbor valide chaque paramètre avant d'envoyer l'audio et ne réessaie ni ne change de fournisseur en silence.",
  "Transcription provider": "Fournisseur de transcription",
  "Each provider keeps its own separate API key in Harbor's secure vault so switching providers never overwrites another key.":
    "Chaque fournisseur conserve sa propre clé API séparée dans le coffre sécurisé de Harbor afin que changer de fournisseur n'écrase jamais une autre clé.",
  "Custom API": "API personnalisée",
  "OpenRouter API key": "Clé API OpenRouter",
  "Groq API key": "Clé API Groq",
  "DeepInfra API key": "Clé API DeepInfra",
  "Custom API key": "Clé API personnalisée",
  "Paste your DeepInfra API key": "Collez votre clé API DeepInfra",
  "Paste your API key (optional on localhost)": "Collez votre clé API (facultatif sur localhost)",
  "OpenRouter keys": "Clés OpenRouter",
  "Groq Console": "Console Groq",
  "DeepInfra API keys": "Clés API DeepInfra",
  "Saved only in Harbor's local secure vault (secrets.json), never in settings.json, browser storage, or backups.":
    "Enregistrée uniquement dans le coffre sécurisé local de Harbor (secrets.json), jamais dans settings.json, le stockage du navigateur ou les sauvegardes.",
  "Could not save the API key to Harbor's secure vault.":
    "Impossible d'enregistrer la clé API dans le coffre sécurisé de Harbor.",
  "API base URL": "URL de base de l'API",
  "HTTPS endpoint, or http://127.0.0.1 / http://localhost for a local server (for example https://api.example.com/v1).":
    "Adresse HTTPS, ou http://127.0.0.1 / http://localhost pour un serveur local (par exemple https://api.example.com/v1).",
  "OpenRouter API mode": "Mode d'API OpenRouter",
  "Audio Transcriptions uses Whisper-compatible endpoints. Chat Completions sends base64 audio to multimodal chat models and supports strict provider pinning.":
    "Audio Transcriptions utilise des points de terminaison compatibles Whisper. Chat Completions envoie l'audio en base64 aux modèles multimodaux et prend en charge l'épinglage strict du fournisseur.",
  "Custom API mode": "Mode d'API personnalisée",
  "Use Audio Transcriptions for OpenAI-compatible /audio/transcriptions endpoints, or Chat Completions for audio-capable chat models.":
    "Utilisez Audio Transcriptions pour les points de terminaison /audio/transcriptions compatibles OpenAI, ou Chat Completions pour les modèles de chat compatibles audio.",
  "Audio Transcriptions": "Transcriptions audio",
  "Chat Completions": "Chat Completions",
  "Transcription model": "Modèle de transcription",
  "Enter a Groq model ID without the openai/ prefix, such as whisper-large-v3-turbo.":
    "Saisissez un identifiant de modèle Groq sans le préfixe openai/, tel que whisper-large-v3-turbo.",
  "Enter a DeepInfra model ID in org/model format, such as openai/whisper-large-v3-turbo.":
    "Saisissez un identifiant de modèle DeepInfra au format org/modèle, tel que openai/whisper-large-v3-turbo.",
  "Enter a model ID or click Fetch models to browse compatible models.":
    "Saisissez un identifiant de modèle ou cliquez sur Récupérer les modèles pour parcourir les modèles compatibles.",
  "Fetch models": "Récupérer les modèles",
  "Fetching models…": "Récupération des modèles…",
  "Choose a discovered model": "Choisir un modèle détecté",
  "Select a fetched model…": "Sélectionnez un modèle récupéré…",
  "Found {count} compatible models.": "{count} modèles compatibles trouvés.",
  "No compatible models were returned. You can still enter a model ID manually.":
    "Aucun modèle compatible n'a été renvoyé. Vous pouvez tout de même saisir un identifiant manuellement.",
  "Pin provider (optional)": "Épingler un fournisseur (facultatif)",
  "Restrict OpenRouter Chat Completions to a specific upstream provider slug (for example deepinfra or google-vertex). Leave empty for default routing.":
    "Limite OpenRouter Chat Completions à un fournisseur amont précis (par exemple deepinfra ou google-vertex). Laissez vide pour le routage par défaut.",
  "Optional upstream provider slug sent in the provider field when supported by your endpoint.":
    "Identifiant facultatif du fournisseur amont envoyé dans le champ provider lorsqu'il est pris en charge.",
  "Strict mode (never fall back)": "Mode strict (aucun repli)",
  "Requires Chat Completions and a pinned provider (or model:provider shorthand). Blocks requests instead of letting OpenRouter fall back to another provider.":
    "Nécessite Chat Completions et un fournisseur épinglé (ou la notation modèle:fournisseur). Bloque la requête au lieu de laisser OpenRouter basculer vers un autre fournisseur.",
  "Response format": "Format de réponse",
  "verbose_json returns real segment and word timestamps. Plain json is accepted only if the provider includes timestamps.":
    "verbose_json renvoie de véritables horodatages par segment et par mot. json simple n'est accepté que si le fournisseur inclut les horodatages.",
  "Word-level timestamps": "Horodatage par mot",
  "Request word timing in addition to segment timing for cleaner speech-based subtitle breaks.":
    "Demande la synchronisation de chaque mot en plus des segments pour des découpes de sous-titres plus naturelles.",
  "Endpoint supports /audio/translations": "Le serveur prend en charge /audio/translations",
  "Enable only if your custom server implements the OpenAI /audio/translations endpoint.":
    "Activez uniquement si votre serveur personnalisé implémente le point de terminaison OpenAI /audio/translations.",
  "Translate speech to English": "Traduire la voix en anglais",
  "Send audio to /audio/translations instead of /audio/transcriptions.":
    "Envoie l'audio vers /audio/translations au lieu de /audio/transcriptions.",
  "Spoken language (optional)": "Langue parlée (facultatif)",
  "Base ISO code without region (for example en, ja, pt). Leave empty to auto-detect.":
    "Code ISO de base sans région (par exemple en, ja, fr). Laissez vide pour détecter automatiquement.",
  "ISO language code (for example en, ja, pt-BR). Leave empty to auto-detect.":
    "Code de langue ISO (par exemple en, ja, fr-FR). Laissez vide pour détecter automatiquement.",
  "Auto-detect": "Détection automatique",
  "Vocabulary prompt (optional)": "Vocabulaire / prompt (facultatif)",
  "Proper nouns, character names, or terminology hints sent to the model ({used}/{max} characters).":
    "Noms propres, personnages ou termes spécifiques envoyés au modèle ({used}/{max} caractères).",
  "Optional names, places, or domain terms…": "Noms, lieux ou termes facultatifs…",
  "Extra headers (JSON, X-* only)": "En-têtes supplémentaires (JSON, X-* uniquement)",
  "Optional JSON object with custom X-* headers (single-line, max 1024 chars). Authorization, Host, and Cookie are always blocked.":
    "Objet JSON facultatif contenant des en-têtes X-* personnalisés (une ligne, max 1024 caractères). Authorization, Host et Cookie sont toujours bloqués.",
  "Test with audio file": "Tester avec un fichier audio",
  "Pick a short local audio clip (up to 2 MB) to verify your provider, key, model, and real timestamp output before using it on videos.":
    "Choisissez un court extrait audio local (jusqu'à 2 Mo) pour vérifier votre fournisseur, clé, modèle et les horodatages réels avant utilisation sur vos vidéos.",
  "Choose a short audio file (max 2 MB)": "Choisir un court fichier audio (max 2 Mo)",
  "Could not open the file picker. Try again.":
    "Impossible d'ouvrir le sélecteur de fichiers. Veuillez réessayer.",
  "Testing audio…": "Test audio en cours…",
  "Transcription test succeeded": "Test de transcription réussi",
  Language: "Langue",
  "Not reported": "Non signalé",
  Segments: "Segments",
  "Timed words": "Mots horodatés",
  "Generated subtitle layout": "Disposition des sous-titres générés",
  "Control how generated transcripts are grouped into subtitle cues and wrapped into lines.":
    "Contrôlez comment les transcriptions générées sont regroupées en répliques et réparties sur les lignes.",
  "Subtitle break style": "Style de découpage des sous-titres",
  "Speech pauses groups words naturally at pauses and punctuation. Word count splits strictly by word limit. Provider segments keeps the provider's original cues.":
    "Pauses vocales regroupe naturellement les mots aux pauses et à la ponctuation. Nombre de mots coupe strictement à la limite. Segments du fournisseur conserve le découpage d'origine.",
  "Speech pauses": "Pauses vocales",
  "Word count": "Nombre de mots",
  "Provider segments": "Segments du fournisseur",
  "Words per subtitle cue": "Mots par réplique",
  "Maximum number of words in each subtitle cue (1–40).":
    "Nombre maximal de mots dans chaque réplique (1–40).",
  "Maximum words per line": "Mots max par ligne",
  "Wrap cues onto a second line after this many words (0–40). Set to 0 to disable line wrapping.":
    "Passe à une deuxième ligne après ce nombre de mots (0–40). Réglez sur 0 pour désactiver le retour à la ligne.",
  "Audio & delivery": "Audio et diffusion",
  "Advanced audio splitting, upload format, concurrency, and timeout settings for Stage 2 video transcription.":
    "Paramètres avancés de découpage audio, format d'envoi, concurrence et délai d'expiration.",
  "Advanced audio and delivery options": "Options avancées audio et de diffusion",
  "Delivery mode, MP3/FLAC format per route profile, chunk duration, parallel requests, upload size limit, and timeout.":
    "Mode de diffusion, format MP3/FLAC par profil de route, durée des segments, requêtes parallèles, limite d'envoi et délai.",
  "Subtitle delivery mode": "Mode de diffusion des sous-titres",
  "Progressive shows subtitles chunk by chunk as they finish. Complete waits until the entire video is transcribed.":
    "Progressif affiche les sous-titres segment par segment dès qu'ils sont prêts. Complet attend la transcription de toute la vidéo.",
  Progressive: "Progressif",
  Complete: "Complet",
  "Audio format for this route": "Format audio pour cette route",
  "Saved independently for the current provider, endpoint, mode, model, and pin combination. Default is MP3.":
    "Enregistré séparément pour la combinaison actuelle fournisseur, point de terminaison, mode, modèle et épinglage. MP3 par défaut.",
  "({count} custom route profile(s) saved)": "({count} profil(s) de route personnalisé(s))",
  "Audio upload mode": "Mode d'envoi audio",
  "Split into chunks is safer for long videos and enables progressive subtitles. Whole audio sends a single request when within the size limit.":
    "Découper en segments est plus sûr pour les longues vidéos et active les sous-titres progressifs. Audio complet envoie une seule requête si la taille le permet.",
  Chunks: "Segments",
  "Whole audio": "Audio complet",
  "Chunk duration (seconds)": "Durée d'un segment (secondes)",
  "Length of each audio part when sending in chunks (5–1200 seconds).":
    "Durée de chaque partie audio lors de l'envoi par segments (5–1200 secondes).",
  "Parallel requests": "Requêtes parallèles",
  "Number of audio chunks transcribed at the same time (1–3). Keep at 1 to avoid rate limits.":
    "Nombre de segments audio transcrits en même temps (1–3). Laissez sur 1 pour éviter les limites de débit.",
  "Maximum upload size (MB)": "Taille d'envoi maximale (Mo)",
  "Hard limit per uploaded audio part (1–100 MB).":
    "Limite stricte par segment audio envoyé (1–100 Mo).",
  "Request timeout (seconds)": "Délai d'expiration (secondes)",
  "Maximum time to wait for a single transcription request (10–600 seconds). Harbor never retries automatically.":
    "Temps d'attente maximal pour une requête de transcription (10–600 secondes). Harbor ne réessaie jamais automatiquement.",
  "Maximum time to wait for a single transcription request (10–600 seconds). Timeouts are never retried automatically.":
    "Temps d'attente maximal pour une seule requête de transcription (10–600 secondes). Les expirations ne sont jamais réessayées automatiquement.",
  "Auto-retry on rate limit (HTTP 429)": "Réessayer automatiquement en cas de limite (HTTP 429)",
  "Automatically wait and retry only when the provider replies with HTTP 429 (rate limit). Never retries auth errors, timeouts, or network failures.":
    "Attend et réessaie automatiquement uniquement lorsque le fournisseur répond HTTP 429 (limite de requêtes). Ne réessaie jamais les erreurs d'authentification, expirations ou pannes réseau.",
  "Retry delay (seconds)": "Délai de réessai (secondes)",
  "Default wait before retrying after HTTP 429 when the provider does not send a Retry-After time (5–300 seconds). Waits over 5 minutes stop immediately and keep partial progress.":
    "Attente par défaut avant de réessayer après HTTP 429 si le fournisseur n'indique pas de délai Retry-After (5–300 secondes). Les attentes de plus de 5 minutes s'arrêtent immédiatement en conservant l'avancement partiel.",
  "Max retries per part": "Réessais max par partie",
  "Maximum automatic retries per audio part on HTTP 429 before stopping and saving partial progress (1–10).":
    "Nombre maximal de réessais automatiques par partie audio lors d'un HTTP 429 avant d'arrêter et d'enregistrer la progression partielle (1–10).",
  "Save folder & cache": "Dossier d'enregistrement et cache",
  "Choose where generated subtitle files and reusable transcription cache are stored. Keeping the cache inside your save folder lets Google Drive Desktop or OneDrive sync it across computers.":
    "Choisissez où stocker les sous-titres générés et le cache réutilisable. Garder le cache dans ce dossier permet à Google Drive Desktop ou OneDrive de le synchroniser entre vos ordinateurs.",
  "Subtitle save folder": "Dossier d'enregistrement des sous-titres",
  "Harbor app data folder": "Dossier de données Harbor",
  "Store reusable cache in save folder": "Stocker le cache réutilisable dans le dossier d'enregistrement",
  "Save the reusable AI transcription cache inside the folder above so cloud tools like Google Drive Desktop or OneDrive can sync it automatically.":
    "Enregistre le cache de transcription IA réutilisable dans le dossier ci-dessus pour que Google Drive Desktop ou OneDrive le synchronisent automatiquement.",
  "Export subtitle format": "Format d'exportation",
  "File format used when saving generated subtitles to disk.":
    "Format de fichier utilisé lors de l'enregistrement des sous-titres sur le disque.",
  "Auto-save generated subtitles": "Enregistrer automatiquement les sous-titres générés",
  "Automatically write finished subtitles into the save folder above.":
    "Enregistre automatiquement les sous-titres terminés dans le dossier ci-dessus.",
  "Enable transcription cache": "Activer le cache de transcription",
  "Reuse previous transcriptions for the same video and model so you do not pay twice for the same audio.":
    "Réutilise les transcriptions précédentes pour la même vidéo et le même modèle afin de ne pas payer deux fois le même audio.",
  "Cache status": "État du cache",
  "Default internal cache folder": "Dossier de cache interne par défaut",
  "Reading cache status…": "Lecture de l'état du cache…",
  "Cache is empty · 0 B": "Le cache est vide · 0 o",
  "{complete} complete, {partial} resumable · {size}":
    "{complete} complet(s), {partial} reprenable(s) · {size}",
  "{complete} cached subtitle(s) · {size}": "{complete} sous-titre(s) en cache · {size}",
  "Clear cache": "Vider le cache",
  "Clear AI subtitle cache?": "Vider le cache des sous-titres IA ?",
  "This removes all cached complete and resumable AI transcriptions inside the cache folder.":
    "Cela supprime toutes les transcriptions IA complètes et reprenables conservées dans le dossier de cache.",
  "Exported .srt and .vtt files already saved in your subtitle save folder will not be deleted.":
    "Les fichiers .srt et .vtt déjà exportés dans votre dossier d'enregistrement ne seront pas supprimés.",
  "Clearing…": "Suppression…",
  "Could not clear the AI subtitle cache.": "Impossible de vider le cache des sous-titres IA.",
  "Prefer cached AI subtitles on load": "Préférer les sous-titres IA en cache au chargement",
  "Automatically load and select a complete cached AI subtitle matching the exact video release and active audio track at zero API cost.":
    "Charge et sélectionne automatiquement un sous-titre IA complet en cache correspondant exactement à la version vidéo et à la piste audio active, sans coût API.",
  "AI Subtitles": "Sous-titres IA",
  "Generate AI subtitles": "Générer des sous-titres IA",
  "Resume AI generation": "Reprendre la génération IA",
  "Resume AI generation ({done}/{total})": "Reprendre la génération IA ({done}/{total})",
  Regenerate: "Régénérer",
  "Unavailable for live streams": "Indisponible pour les flux en direct",
  "Set your {provider} API key in Settings → Languages → Subtitle generation.":
    "Définissez votre clé API {provider} dans Settings → Languages → Subtitle generation.",
  "Extracting audio…": "Extraction audio…",
  "Resuming ({done}/{total})…": "Reprise ({done}/{total})…",
  "Transcribing part {current}/{total} ({percent}%)…":
    "Transcription de la partie {current}/{total} ({percent}%)…",
  "Rate limited — retrying part {current}/{total} in {seconds}s…":
    "Limite de débit — nouvel essai partie {current}/{total} dans {seconds}s…",
  "Rate limited — retrying in {seconds}s…": "Limite de débit — nouvel essai dans {seconds}s…",
  "Formatting subtitles…": "Formatage des sous-titres…",
  "Other release · Auto-Sync recommended": "Autre version · Auto-Sync recommandé",
  "AI · {percent}%": "IA · {percent}%",
  "Enable automatic AI subtitle generation?":
    "Activer la génération automatique de sous-titres par IA ?",
  "This setting can send audio to your configured API provider automatically when videos start playing.":
    "Ce réglage peut envoyer l'audio automatiquement à votre fournisseur d'API au démarrage de la lecture.",
  "Enable automatic mode": "Activer le mode automatique",
  "In Always mode, Harbor will request AI transcription even when subtitles already exist, which consumes API credits on every eligible video.":
    "En mode Toujours, Harbor demandera une transcription IA même si des sous-titres existent déjà, consommant des crédits API pour chaque vidéo éligible.",
  "In When missing mode, Harbor will request AI transcription whenever no matching subtitle is found, which consumes API credits automatically.":
    "En mode Si manquant, Harbor demandera une transcription IA lorsqu'aucun sous-titre correspondant n'est trouvé, consommant des crédits API automatiquement.",
  "Tip: You can keep the maximum video length limit enabled or leave Automatic generation set to Off to generate subtitles manually.":
    "Astuce : vous pouvez garder la limite de durée maximale activée ou laisser la Génération automatique désactivée pour générer manuellement.",
  "AI subtitles": "Sous-titres IA",
  "AI Extracting…": "IA Extraction…",
  "AI Resuming {done}/{total}": "IA Reprise {done}/{total}",
  "AI {percent}% ({done}/{total})": "IA {percent}% ({done}/{total})",
  "AI {percent}%": "IA {percent}%",
  "AI Retry {seconds}s": "IA Nouvel essai {seconds}s",
  "AI Formatting…": "IA Formatage…",
  "AI subtitles ready": "Sous-titres IA prêts",
  "AI subtitles failed": "Échec des sous-titres IA",
  "AI subtitles ({percent}%) — click for options":
    "Sous-titres IA ({percent}%) — cliquez pour les options",
  "AI subtitles: On (right-click for options)":
    "Sous-titres IA : Activés (clic droit pour les options)",
  "AI subtitles: Off (click to enable)":
    "Sous-titres IA : Désactivés (cliquez pour activer)",
  "Resume AI subtitles (right-click for options)":
    "Reprendre les sous-titres IA (clic droit pour les options)",
  "Generate AI subtitles (right-click for options)":
    "Générer des sous-titres IA (clic droit pour les options)",
  "Turn AI subtitles off": "Désactiver les sous-titres IA",
  "Turn AI subtitles on": "Activer les sous-titres IA",
  "Cancel generation": "Annuler la génération",
  "Regenerate from scratch": "Régénérer depuis zéro",
  "Open save folder": "Ouvrir le dossier d'enregistrement",
  "Subtitle generation settings": "Paramètres de génération de sous-titres",
  "Part {current}/{total}": "Partie {current}/{total}",
  "Generate / toggle AI subtitles": "Générer / basculer les sous-titres IA",
  "Start AI subtitle generation (or resume partial progress), or toggle the ready AI subtitle on and off.":
    "Lance la génération de sous-titres IA (ou reprend la progression partielle), ou active/désactive le sous-titre IA prêt.",
  "Regenerate AI subtitles": "Régénérer les sous-titres IA",
  "Generate AI subtitles from scratch for the current video, ignoring cached results.":
    "Génère des sous-titres IA depuis zéro pour la vidéo en cours, sans utiliser le cache.",
  "AI subtitle generation is disabled or unavailable here.":
    "La génération de sous-titres IA est désactivée ou indisponible ici.",
  Generating: "Génération",
  "Rate limited": "Limite atteinte",
  "Progress indicator style": "Style de l'indicateur de progression",
  "Choose between the compact floating pill or a minimal icon-and-text label over the video.":
    "Choisissez entre la pastille flottante compacte ou un libellé minimaliste icône et texte sur la vidéo.",
  "Compact pill": "Pastille compacte",
  "Minimal (icon & text only)": "Minimaliste (icône et texte uniquement)",
  "Progress indicator visibility": "Visibilité de l'indicateur de progression",
  "Control when the on-screen progress indicator appears during subtitle generation.":
    "Contrôlez quand l'indicateur de progression s'affiche à l'écran pendant la génération.",
  "Always while generating": "Toujours pendant la génération",
  "Only with player controls": "Uniquement avec les contrôles du lecteur",
  Hidden: "Masqué",
  "Progress indicator opacity": "Opacité de l'indicateur de progression",
  "Adjust transparency of the on-screen progress indicator (25%–100%).":
    "Réglez la transparence de l'indicateur de progression à l'écran (25%–100%).",
  "Prioritize current playback position": "Prioriser la position de lecture actuelle",
  "When generating or resuming mid-video, transcribe from your current playback position to the end first, then automatically fill in any earlier missing parts.":
    "Lors d'une génération ou reprise en milieu de vidéo, transcrit d'abord de votre position actuelle jusqu'à la fin, puis complète automatiquement les parties initiales manquantes.",
  Automation: "Automatisation",
  "Automation rule for this title": "Règle d'automatisation pour ce titre",
  "Follow global default": "Suivre le réglage global",
  "Always auto-generate": "Toujours générer automatiquement",
  "Auto-generate if missing": "Générer automatiquement si manquant",
  "Never auto-generate": "Ne jamais générer automatiquement",
  "Auto-generate for this session": "Générer automatiquement pour cette session",
  "Auto: Always (series rule)": "Auto : Toujours (règle série)",
  "Auto: When missing (series rule)": "Auto : Si manquant (règle série)",
  "Auto: Never (series rule)": "Auto : Jamais (règle série)",
  "Auto: Always (global)": "Auto : Toujours (global)",
  "Auto: When missing (global)": "Auto : Si manquant (global)",
  "Auto: On for this session": "Auto : Activé pour cette session",
  "Auto-AI skipped (subtitle available)": "Auto-IA ignorée (sous-titre disponible)",
  "Auto-AI paused (long video)": "Auto-IA en pause (vidéo longue)",
  "Long video ({minutes} min)": "Vidéo longue ({minutes} min)",
  "Automatic AI subtitle generation paused to protect your API credits.":
    "Génération automatique par IA mise en pause pour protéger vos crédits API.",
  "Generate now": "Générer maintenant",
  "Not now": "Pas maintenant",
  "Saved override": "Règle enregistrée",
  "Mode for {title}": "Mode pour {title}",
  Never: "Jamais",
  "Auto-generate": "Génération automatique",
  "Auto-generate AI subtitles": "Générer automatiquement les sous-titres IA",
  "Automatic modes spend API credits. Manage API keys in desktop Settings.":
    "Les modes automatiques consomment des crédits API. Gérez vos clés API dans les réglages de bureau.",
  "You can bind extra player actions (such as Generate / toggle AI subtitles and Regenerate AI subtitles) or button combinations under Hotkeys.":
    "Vous pouvez associer des actions supplémentaires du lecteur (telles que Générer / basculer les sous-titres IA et Régénérer les sous-titres IA) ou des combinaisons de touches sous Hotkeys.",
  "Could not open that folder. Check that the folder exists.":
    "Impossible d'ouvrir ce dossier. Vérifiez que le dossier existe.",
};

export default aiSubtitles;
