// Native AI subtitle generation settings.
const aiSubtitles: Record<string, string> = {
  Generation: "Generación",
  "Subtitle generation": "Generación de subtítulos",
  "Native AI subtitle generation runs in the Harbor desktop app on Windows, macOS, and Linux.":
    "La generación nativa de subtítulos por IA funciona en la aplicación de escritorio de Harbor en Windows, macOS y Linux.",
  "Open Harbor on a desktop computer to configure transcription providers, test audio clips, and manage your subtitle save folder.":
    "Abre Harbor en un ordenador de escritorio para configurar proveedores de transcripción, probar clips de audio y gestionar tu carpeta de subtítulos.",
  "Generate synchronized subtitles natively using your own transcription API provider. API keys are stored separately in Harbor's local secure vault.":
    "Genera subtítulos sincronizados de forma nativa usando tu propio proveedor de API de transcripción. Las claves de API se guardan por separado en la bóveda segura local de Harbor.",
  "Enable AI subtitle generation": "Activar generación de subtítulos por IA",
  "Turns on Harbor's built-in AI subtitle generation settings and prepares the feature for playback.":
    "Activa los ajustes integrados de generación de subtítulos por IA de Harbor y prepara la función para la reproducción.",
  "Show AI subtitles button in player": "Mostrar botón de subtítulos por IA en el reproductor",
  "Display a quick button in the player bar to generate subtitles on demand (activates in the player integration stage).":
    "Muestra un botón rápido en la barra del reproductor para generar subtítulos bajo demanda.",
  "Activate generated subtitle track automatically":
    "Activar automáticamente la pista de subtítulos generada",
  "Select the newly generated subtitle track automatically as soon as it is ready.":
    "Selecciona automáticamente la pista de subtítulos recién generada en cuanto esté lista.",
  "Automatic generation": "Generación automática",
  "Choose whether Harbor should start generating subtitles automatically when playback begins. Automatic modes send audio to your API provider and use API credits.":
    "Elige si Harbor debe empezar a generar subtítulos automáticamente al iniciar la reproducción. Los modos automáticos envían audio a tu proveedor de API y consumen créditos de API.",
  Off: "Desactivado",
  "When missing": "Cuando falten",
  Always: "Siempre",
  "Start delay (seconds)": "Retraso inicial (segundos)",
  "Wait this many seconds after playback starts before automatic generation triggers (0–60 seconds).":
    "Espera esta cantidad de segundos tras iniciar la reproducción antes de activar la generación automática (0–60 segundos).",
  "Maximum video length (minutes)": "Duración máxima del vídeo (minutos)",
  "Skip automatic generation for videos longer than this limit to avoid unexpected API costs. Set to 0 for no limit (0–600 minutes).":
    "Omite la generación automática en vídeos más largos que este límite para evitar gastos inesperados en la API. Usa 0 para sin límite (0–600 minutos).",
  "Per-series overrides": "Reglas por serie",
  "Saved series-specific rules override the global automatic generation setting.":
    "Las reglas guardadas por serie sustituyen el ajuste global de generación automática.",
  "No per-series overrides saved yet.": "Aún no hay reglas por serie guardadas.",
  Mode: "Modo",
  inherit: "heredar",
  always: "siempre",
  missing: "cuando falten",
  never: "nunca",
  "Remove override": "Eliminar regla",
  "AI transcription provider": "Proveedor de transcripción por IA",
  "Configure your transcription service, model, and optional hints. Harbor validates every setting before sending any audio and never retries or switches providers silently.":
    "Configura tu servicio de transcripción, modelo y pistas opcionales. Harbor valida cada ajuste antes de enviar audio y nunca reintenta ni cambia de proveedor en silencio.",
  "Transcription provider": "Proveedor de transcripción",
  "Each provider keeps its own separate API key in Harbor's secure vault so switching providers never overwrites another key.":
    "Cada proveedor guarda su propia clave de API por separado en la bóveda segura de Harbor, así que cambiar de proveedor nunca sobrescribe otra clave.",
  "Custom API": "API personalizada",
  "OpenRouter API key": "Clave de API de OpenRouter",
  "Groq API key": "Clave de API de Groq",
  "DeepInfra API key": "Clave de API de DeepInfra",
  "Custom API key": "Clave de API personalizada",
  "Paste your DeepInfra API key": "Pega tu clave de API de DeepInfra",
  "Paste your API key (optional on localhost)": "Pega tu clave de API (opcional en localhost)",
  "OpenRouter keys": "Claves de OpenRouter",
  "Groq Console": "Consola de Groq",
  "DeepInfra API keys": "Claves de API de DeepInfra",
  "Saved only in Harbor's local secure vault (secrets.json), never in settings.json, browser storage, or backups.":
    "Se guarda solo en la bóveda segura local de Harbor (secrets.json), nunca en settings.json, almacenamiento del navegador ni copias de seguridad.",
  "Could not save the API key to Harbor's secure vault.":
    "No se pudo guardar la clave de API en la bóveda segura de Harbor.",
  "API base URL": "URL base de la API",
  "HTTPS endpoint, or http://127.0.0.1 / http://localhost for a local server (for example https://api.example.com/v1).":
    "Dirección HTTPS, o http://127.0.0.1 / http://localhost para un servidor local (por ejemplo https://api.example.com/v1).",
  "OpenRouter API mode": "Modo de API de OpenRouter",
  "Audio Transcriptions uses Whisper-compatible endpoints. Chat Completions sends base64 audio to multimodal chat models and supports strict provider pinning.":
    "Transcripciones de audio usa rutas compatibles con Whisper. Chat Completions envía audio en base64 a modelos multimodales y permite fijar un proveedor en modo estricto.",
  "Custom API mode": "Modo de API personalizada",
  "Use Audio Transcriptions for OpenAI-compatible /audio/transcriptions endpoints, or Chat Completions for audio-capable chat models.":
    "Usa Transcripciones de audio para rutas /audio/transcriptions compatibles con OpenAI, o Chat Completions para modelos de chat con soporte de audio.",
  "Audio Transcriptions": "Transcripciones de audio",
  "Chat Completions": "Chat Completions",
  "Transcription model": "Modelo de transcripción",
  "Enter a Groq model ID without the openai/ prefix, such as whisper-large-v3-turbo.":
    "Introduce un ID de modelo de Groq sin el prefijo openai/, como whisper-large-v3-turbo.",
  "Enter a DeepInfra model ID in org/model format, such as openai/whisper-large-v3-turbo.":
    "Introduce un ID de modelo de DeepInfra en formato org/modelo, como openai/whisper-large-v3-turbo.",
  "Enter a model ID or click Fetch models to browse compatible models.":
    "Introduce un ID de modelo o haz clic en Buscar modelos para ver modelos compatibles.",
  "Fetch models": "Buscar modelos",
  "Fetching models…": "Buscando modelos…",
  "Choose a discovered model": "Elegir un modelo encontrado",
  "Select a fetched model…": "Selecciona un modelo encontrado…",
  "Found {count} compatible models.": "Se encontraron {count} modelos compatibles.",
  "No compatible models were returned. You can still enter a model ID manually.":
    "No se devolvieron modelos compatibles. Aún puedes escribir el ID del modelo manualmente.",
  "Pin provider (optional)": "Fijar proveedor (opcional)",
  "Restrict OpenRouter Chat Completions to a specific upstream provider slug (for example deepinfra or google-vertex). Leave empty for default routing.":
    "Restringe OpenRouter Chat Completions a un proveedor específico (por ejemplo deepinfra o google-vertex). Déjalo vacío para el enrutamiento predeterminado.",
  "Optional upstream provider slug sent in the provider field when supported by your endpoint.":
    "Identificador opcional de proveedor enviado en el campo provider cuando tu API lo admita.",
  "Strict mode (never fall back)": "Modo estricto (sin respaldo)",
  "Requires Chat Completions and a pinned provider (or model:provider shorthand). Blocks requests instead of letting OpenRouter fall back to another provider.":
    "Requiere Chat Completions y un proveedor fijado (o la forma modelo:proveedor). Bloquea las solicitudes en lugar de dejar que OpenRouter cambie a otro proveedor.",
  "Response format": "Formato de respuesta",
  "verbose_json returns real segment and word timestamps. Plain json is accepted only if the provider includes timestamps.":
    "verbose_json devuelve marcas de tiempo reales por segmento y palabra. json simple solo se acepta si el proveedor incluye marcas de tiempo.",
  "Word-level timestamps": "Marcas de tiempo por palabra",
  "Request word timing in addition to segment timing for cleaner speech-based subtitle breaks.":
    "Solicita marcas de tiempo por palabra además de por segmento para cortes de subtítulos más naturales.",
  "Endpoint supports /audio/translations": "El servidor admite /audio/translations",
  "Enable only if your custom server implements the OpenAI /audio/translations endpoint.":
    "Actívalo solo si tu servidor personalizado implementa la ruta /audio/translations de OpenAI.",
  "Translate speech to English": "Traducir voz al inglés",
  "Send audio to /audio/translations instead of /audio/transcriptions.":
    "Envía el audio a /audio/translations en lugar de /audio/transcriptions.",
  "Spoken language (optional)": "Idioma hablado (opcional)",
  "Base ISO code without region (for example en, ja, pt). Leave empty to auto-detect.":
    "Código ISO base sin región (por ejemplo en, ja, es). Déjalo vacío para detección automática.",
  "ISO language code (for example en, ja, pt-BR). Leave empty to auto-detect.":
    "Código ISO de idioma (por ejemplo en, ja, es-ES). Déjalo vacío para detección automática.",
  "Auto-detect": "Detectar automáticamente",
  "Vocabulary prompt (optional)": "Vocabulario / prompt (opcional)",
  "Proper nouns, character names, or terminology hints sent to the model ({used}/{max} characters).":
    "Nombres propios, personajes o términos específicos enviados al modelo ({used}/{max} caracteres).",
  "Optional names, places, or domain terms…": "Nombres, lugares o términos opcionales…",
  "Extra headers (JSON, X-* only)": "Cabeceras extra (JSON, solo X-*)",
  "Optional JSON object with custom X-* headers (single-line, max 1024 chars). Authorization, Host, and Cookie are always blocked.":
    "Objeto JSON opcional con cabeceras X-* en una sola línea (máx. 1024 caracteres). Authorization, Host y Cookie siempre están bloqueadas.",
  "Test with audio file": "Probar con archivo de audio",
  "Pick a short local audio clip (up to 2 MB) to verify your provider, key, model, and real timestamp output before using it on videos.":
    "Elige un clip de audio corto local (hasta 2 MB) para verificar tu proveedor, clave, modelo y marcas de tiempo reales antes de usarlo en vídeos.",
  "Choose a short audio file (max 2 MB)": "Elegir un archivo de audio corto (máx. 2 MB)",
  "Could not open the file picker. Try again.":
    "No se pudo abrir el selector de archivos. Inténtalo de nuevo.",
  "Testing audio…": "Probando audio…",
  "Transcription test succeeded": "Prueba de transcripción completada",
  Language: "Idioma",
  "Not reported": "No indicado",
  Segments: "Segmentos",
  "Timed words": "Palabras con tiempo",
  "Generated subtitle layout": "Diseño de subtítulos generados",
  "Control how generated transcripts are grouped into subtitle cues and wrapped into lines.":
    "Controla cómo se agrupan las transcripciones en subtítulos y cómo se dividen las líneas.",
  "Subtitle break style": "Estilo de corte de subtítulos",
  "Speech pauses groups words naturally at pauses and punctuation. Word count splits strictly by word limit. Provider segments keeps the provider's original cues.":
    "Pausas del habla agrupa las palabras de forma natural en pausas y puntuación. Cantidad de palabras divide estrictamente por límite. Segmentos del proveedor conserva los bloques originales.",
  "Speech pauses": "Pausas del habla",
  "Word count": "Cantidad de palabras",
  "Provider segments": "Segmentos del proveedor",
  "Words per subtitle cue": "Palabras por subtítulo",
  "Maximum number of words in each subtitle cue (1–40).":
    "Número máximo de palabras en cada subtítulo (1–40).",
  "Maximum words per line": "Máximo de palabras por línea",
  "Wrap cues onto a second line after this many words (0–40). Set to 0 to disable line wrapping.":
    "Salta a una segunda línea después de esta cantidad de palabras (0–40). Usa 0 para desactivar el salto.",
  "Audio & delivery": "Audio y entrega",
  "Advanced audio splitting, upload format, concurrency, and timeout settings for Stage 2 video transcription.":
    "Ajustes avanzados de división de audio, formato de subida, concurrencia y tiempo de espera.",
  "Advanced audio and delivery options": "Opciones avanzadas de audio y entrega",
  "Delivery mode, MP3/FLAC format per route profile, chunk duration, parallel requests, upload size limit, and timeout.":
    "Modo de entrega, formato MP3/FLAC por perfil de ruta, duración de fragmento, solicitudes paralelas, límite de subida y tiempo de espera.",
  "Subtitle delivery mode": "Modo de entrega de subtítulos",
  "Progressive shows subtitles chunk by chunk as they finish. Complete waits until the entire video is transcribed.":
    "Progresivo muestra los subtítulos fragmento a fragmento según terminan. Completo espera a que se transcriba todo el vídeo.",
  Progressive: "Progresivo",
  Complete: "Completo",
  "Audio format for this route": "Formato de audio para esta ruta",
  "Saved independently for the current provider, endpoint, mode, model, and pin combination. Default is MP3.":
    "Se guarda por separado para la combinación actual de proveedor, dirección, modo, modelo y fijación. Por defecto es MP3.",
  "({count} custom route profile(s) saved)": "({count} perfil(es) de ruta personalizado(s))",
  "Audio upload mode": "Modo de subida de audio",
  "Split into chunks is safer for long videos and enables progressive subtitles. Whole audio sends a single request when within the size limit.":
    "Dividir en fragmentos es más seguro para vídeos largos y activa los subtítulos progresivos. Audio completo envía una sola petición si cabe en el límite.",
  Chunks: "Fragmentos",
  "Whole audio": "Audio completo",
  "Chunk duration (seconds)": "Duración del fragmento (segundos)",
  "Length of each audio part when sending in chunks (5–1200 seconds).":
    "Duración de cada parte de audio al enviar en fragmentos (5–1200 segundos).",
  "Parallel requests": "Solicitudes paralelas",
  "Number of audio chunks transcribed at the same time (1–3). Keep at 1 to avoid rate limits.":
    "Cantidad de fragmentos transcritos a la vez (1–3). Déjalo en 1 para evitar límites de tasa.",
  "Maximum upload size (MB)": "Tamaño máximo de subida (MB)",
  "Hard limit per uploaded audio part (1–100 MB).":
    "Límite estricto por cada parte de audio subida (1–100 MB).",
  "Request timeout (seconds)": "Tiempo límite de solicitud (segundos)",
  "Maximum time to wait for a single transcription request (10–600 seconds). Harbor never retries automatically.":
    "Tiempo máximo de espera para una solicitud de transcripción (10–600 segundos). Harbor nunca reintenta automáticamente.",
  "Maximum time to wait for a single transcription request (10–600 seconds). Timeouts are never retried automatically.":
    "Tiempo máximo de espera para una única solicitud de transcripción (10–600 segundos). Los tiempos agotados nunca se reintentan automáticamente.",
  "Auto-retry on rate limit (HTTP 429)": "Reintento automático ante límite (HTTP 429)",
  "Automatically wait and retry only when the provider replies with HTTP 429 (rate limit). Never retries auth errors, timeouts, or network failures.":
    "Espera y reintenta automáticamente solo cuando el proveedor responde con HTTP 429 (límite de tasa). Nunca reintenta errores de autenticación, tiempos agotados ni fallos de red.",
  "Retry delay (seconds)": "Espera de reintento (segundos)",
  "Default wait before retrying after HTTP 429 when the provider does not send a Retry-After time (5–300 seconds). Waits over 5 minutes stop immediately and keep partial progress.":
    "Espera predeterminada antes de reintentar tras HTTP 429 cuando el proveedor no envía Retry-After (5–300 segundos). Esperas de más de 5 minutos se detienen al instante guardando el progreso parcial.",
  "Max retries per part": "Máximo de reintentos por parte",
  "Maximum automatic retries per audio part on HTTP 429 before stopping and saving partial progress (1–10).":
    "Máximo de reintentos automáticos por parte ante HTTP 429 antes de detenerse y guardar el progreso parcial (1–10).",
  "Save folder & cache": "Carpeta de guardado y caché",
  "Choose where generated subtitle files and reusable transcription cache are stored. Keeping the cache inside your save folder lets Google Drive Desktop or OneDrive sync it across computers.":
    "Elige dónde guardar los archivos de subtítulos generados y la caché reutilizable. Guardar la caché dentro de tu carpeta permite sincronizarla entre ordenadores con Google Drive Desktop o OneDrive.",
  "Subtitle save folder": "Carpeta de guardado de subtítulos",
  "Harbor app data folder": "Carpeta de datos de Harbor",
  "Store reusable cache in save folder": "Guardar caché reutilizable en la carpeta de guardado",
  "Save the reusable AI transcription cache inside the folder above so cloud tools like Google Drive Desktop or OneDrive can sync it automatically.":
    "Guarda la caché reutilizable de transcripciones dentro de la carpeta anterior para que Google Drive Desktop o OneDrive puedan sincronizarla automáticamente.",
  "Export subtitle format": "Formato de exportación de subtítulos",
  "File format used when saving generated subtitles to disk.":
    "Formato de archivo usado al guardar subtítulos generados en disco.",
  "Auto-save generated subtitles": "Guardar automáticamente subtítulos generados",
  "Automatically write finished subtitles into the save folder above.":
    "Escribe automáticamente los subtítulos terminados en la carpeta de guardado anterior.",
  "Enable transcription cache": "Activar caché de transcripciones",
  "Reuse previous transcriptions for the same video and model so you do not pay twice for the same audio.":
    "Reutiliza transcripciones anteriores del mismo vídeo y modelo para no pagar dos veces por el mismo audio.",
  "Cache status": "Estado de la caché",
  "Default internal cache folder": "Carpeta de caché interna predeterminada",
  "Reading cache status…": "Leyendo estado de la caché…",
  "Cache is empty · 0 B": "La caché está vacía · 0 B",
  "{complete} complete, {partial} resumable · {size}":
    "{complete} completa(s), {partial} reanudable(s) · {size}",
  "{complete} cached subtitle(s) · {size}": "{complete} subtítulo(s) en caché · {size}",
  "Clear cache": "Vaciar caché",
  "Clear AI subtitle cache?": "¿Vaciar caché de subtítulos por IA?",
  "This removes all cached complete and resumable AI transcriptions inside the cache folder.":
    "Esto elimina todas las transcripciones completas y reanudables guardadas en la carpeta de caché.",
  "Exported .srt and .vtt files already saved in your subtitle save folder will not be deleted.":
    "Los archivos .srt y .vtt exportados ya guardados en tu carpeta de subtítulos no se borrarán.",
  "Clearing…": "Vaciando…",
  "Could not clear the AI subtitle cache.": "No se pudo vaciar la caché de subtítulos por IA.",
  "Prefer cached AI subtitles on load": "Preferir subtítulos por IA en caché al abrir",
  "Automatically load and select a complete cached AI subtitle matching the exact video release and active audio track at zero API cost.":
    "Carga y selecciona automáticamente un subtítulo por IA completo en caché que coincida exactamente con la versión del vídeo y la pista de audio activa, sin coste de API.",
  "AI Subtitles": "Subtítulos por IA",
  "Generate AI subtitles": "Generar subtítulos por IA",
  "Resume AI generation": "Reanudar generación por IA",
  "Resume AI generation ({done}/{total})": "Reanudar generación por IA ({done}/{total})",
  Regenerate: "Regenerar",
  "Unavailable for live streams": "No disponible para emisiones en directo",
  "Set your {provider} API key in Settings → Languages → Subtitle generation.":
    "Configura tu clave de API de {provider} en Settings → Languages → Subtitle generation.",
  "Extracting audio…": "Extrayendo audio…",
  "Resuming ({done}/{total})…": "Reanudando ({done}/{total})…",
  "Transcribing part {current}/{total} ({percent}%)…":
    "Transcribiendo parte {current}/{total} ({percent}%)…",
  "Rate limited — retrying part {current}/{total} in {seconds}s…":
    "Límite alcanzado — reintentando parte {current}/{total} en {seconds}s…",
  "Rate limited — retrying in {seconds}s…": "Límite alcanzado — reintentando en {seconds}s…",
  "Formatting subtitles…": "Formateando subtítulos…",
  "Other release · Auto-Sync recommended": "Otra versión · Auto-Sync recomendado",
  "AI · {percent}%": "IA · {percent}%",
  "Enable automatic AI subtitle generation?":
    "¿Activar generación automática de subtítulos por IA?",
  "This setting can send audio to your configured API provider automatically when videos start playing.":
    "Este ajuste puede enviar audio automáticamente a tu proveedor de API cuando comiencen a reproducirse vídeos.",
  "Enable automatic mode": "Activar modo automático",
  "In Always mode, Harbor will request AI transcription even when subtitles already exist, which consumes API credits on every eligible video.":
    "En modo Siempre, Harbor solicitará transcripción por IA incluso cuando ya existan subtítulos, consumiendo créditos de API en cada vídeo compatible.",
  "In When missing mode, Harbor will request AI transcription whenever no matching subtitle is found, which consumes API credits automatically.":
    "En modo Cuando falten, Harbor solicitará transcripción por IA siempre que no haya un subtítulo coincidente, consumiendo créditos de API automáticamente.",
  "Tip: You can keep the maximum video length limit enabled or leave Automatic generation set to Off to generate subtitles manually.":
    "Consejo: puedes mantener activo el límite de duración máxima o dejar la Generación automática desactivada para generar subtítulos manualmente.",
  "AI subtitles": "Subtítulos por IA",
  "AI Extracting…": "IA Extrayendo…",
  "AI Resuming {done}/{total}": "IA Reanudando {done}/{total}",
  "AI {percent}% ({done}/{total})": "IA {percent}% ({done}/{total})",
  "AI {percent}%": "IA {percent}%",
  "AI Retry {seconds}s": "IA Reintento {seconds}s",
  "AI Formatting…": "IA Formateando…",
  "AI subtitles ready": "Subtítulos por IA listos",
  "AI subtitles failed": "Error en subtítulos por IA",
  "AI subtitles ({percent}%) — click for options":
    "Subtítulos por IA ({percent}%) — clic para opciones",
  "AI subtitles: On (right-click for options)":
    "Subtítulos por IA: Activados (clic derecho para opciones)",
  "AI subtitles: Off (click to enable)": "Subtítulos por IA: Desactivados (clic para activar)",
  "Resume AI subtitles (right-click for options)":
    "Reanudar subtítulos por IA (clic derecho para opciones)",
  "Generate AI subtitles (right-click for options)":
    "Generar subtítulos por IA (clic derecho para opciones)",
  "Turn AI subtitles off": "Desactivar subtítulos por IA",
  "Turn AI subtitles on": "Activar subtítulos por IA",
  "Cancel generation": "Cancelar generación",
  "Regenerate from scratch": "Regenerar desde cero",
  "Open save folder": "Abrir carpeta de guardado",
  "Subtitle generation settings": "Ajustes de generación de subtítulos",
  "Part {current}/{total}": "Parte {current}/{total}",
  "Generate / toggle AI subtitles": "Generar / alternar subtítulos por IA",
  "Start AI subtitle generation (or resume partial progress), or toggle the ready AI subtitle on and off.":
    "Inicia la generación de subtítulos por IA (o reanuda el progreso parcial), o activa y desactiva el subtítulo por IA listo.",
  "Regenerate AI subtitles": "Regenerar subtítulos por IA",
  "Generate AI subtitles from scratch for the current video, ignoring cached results.":
    "Genera subtítulos por IA desde cero para el vídeo actual, ignorando la caché guardada.",
  "AI subtitle generation is disabled or unavailable here.":
    "La generación de subtítulos por IA está desactivada o no está disponible aquí.",
  Generating: "Generando",
  "Rate limited": "Límite alcanzado",
  "Progress indicator style": "Estilo del indicador de progreso",
  "Choose between the compact floating pill or a minimal icon-and-text label over the video.":
    "Elige entre la píldora flotante compacta o una etiqueta minimalista de icono y texto sobre el vídeo.",
  "Compact pill": "Píldora compacta",
  "Minimal (icon & text only)": "Minimalista (solo icono y texto)",
  "Progress indicator visibility": "Visibilidad del indicador de progreso",
  "Control when the on-screen progress indicator appears during subtitle generation.":
    "Controla cuándo aparece en pantalla el indicador de progreso durante la generación.",
  "Always while generating": "Siempre al generar",
  "Only with player controls": "Solo con los controles del reproductor",
  Hidden: "Oculto",
  "Progress indicator opacity": "Opacidad del indicador de progreso",
  "Adjust transparency of the on-screen progress indicator (25%–100%).":
    "Ajusta la transparencia del indicador de progreso en pantalla (25%–100%).",
  "Prioritize current playback position": "Priorizar posición actual de reproducción",
  "When generating or resuming mid-video, transcribe from your current playback position to the end first, then automatically fill in any earlier missing parts.":
    "Al generar o reanudar con el vídeo avanzado, transcribe primero desde tu posición actual hasta el final y luego rellena automáticamente las partes iniciales restantes.",
  Automation: "Automatización",
  "Automation rule for this title": "Regla de automatización para este título",
  "Follow global default": "Seguir valor global",
  "Always auto-generate": "Generar siempre automáticamente",
  "Auto-generate if missing": "Generar automáticamente si falta",
  "Never auto-generate": "No generar nunca automáticamente",
  "Auto-generate for this session": "Generar automáticamente en esta sesión",
  "Auto: Always (series rule)": "Auto: Siempre (regla de la serie)",
  "Auto: When missing (series rule)": "Auto: Cuando falten (regla de la serie)",
  "Auto: Never (series rule)": "Auto: Nunca (regla de la serie)",
  "Auto: Always (global)": "Auto: Siempre (global)",
  "Auto: When missing (global)": "Auto: Cuando falten (global)",
  "Auto: On for this session": "Auto: Activo para esta sesión",
  "Auto-AI skipped (subtitle available)": "Auto-IA omitida (subtítulo disponible)",
  "Auto-AI paused (long video)": "Auto-IA en pausa (vídeo largo)",
  "Long video ({minutes} min)": "Vídeo largo ({minutes} min)",
  "Automatic AI subtitle generation paused to protect your API credits.":
    "Generación automática por IA en pausa para proteger tus créditos de API.",
  "Generate now": "Generar ahora",
  "Not now": "Ahora no",
  "Saved override": "Regla guardada",
  "Mode for {title}": "Modo para {title}",
  Never: "Nunca",
  "Auto-generate": "Generación automática",
  "Auto-generate AI subtitles": "Generar subtítulos por IA automáticamente",
  "Automatic modes spend API credits. Manage API keys in desktop Settings.":
    "Los modos automáticos consumen créditos de API. Gestiona las claves de API en los Ajustes de escritorio.",
  "You can bind extra player actions (such as Generate / toggle AI subtitles and Regenerate AI subtitles) or button combinations under Hotkeys.":
    "Puedes asignar acciones extra del reproductor (como Generar / alternar subtítulos por IA y Regenerar subtítulos por IA) o combinaciones de botones en Hotkeys.",
  "Could not open that folder. Check that the folder exists.":
    "No se pudo abrir esa carpeta. Comprueba que la carpeta exista.",
};

export default aiSubtitles;
