// Native AI subtitle generation settings.
const aiSubtitles: Record<string, string> = {
  Generation: "Генерация",
  "Subtitle generation": "Генерация субтитров",
  "Native AI subtitle generation runs in the Harbor desktop app on Windows, macOS, and Linux.":
    "Нативная генерация субтитров с помощью ИИ работает в настольном приложении Harbor для Windows, macOS и Linux.",
  "Open Harbor on a desktop computer to configure transcription providers, test audio clips, and manage your subtitle save folder.":
    "Откройте Harbor на настольном компьютере, чтобы настроить провайдеров транскрибации, проверить аудиофрагменты и управлять папкой сохранения субтитров.",
  "Generate synchronized subtitles natively using your own transcription API provider. API keys are stored separately in Harbor's local secure vault.":
    "Создавайте синхронизированные субтитры нативно с помощью собственного провайдера API транскрибации. API-ключи хранятся отдельно в локальном защищённом хранилище Harbor.",
  "Enable AI subtitle generation": "Включить генерацию субтитров ИИ",
  "Turns on Harbor's built-in AI subtitle generation settings and prepares the feature for playback.":
    "Включает встроенные настройки генерации субтитров ИИ в Harbor и подготавливает функцию к воспроизведению.",
  "Show AI subtitles button in player": "Показывать кнопку ИИ-субтитров в плеере",
  "Display a quick button in the player bar to generate subtitles on demand (activates in the player integration stage).":
    "Отображает быструю кнопку на панели плеера для создания субтитров по запросу.",
  "Activate generated subtitle track automatically":
    "Автоматически включать созданную дорожку субтитров",
  "Select the newly generated subtitle track automatically as soon as it is ready.":
    "Автоматически выбирает только что созданную дорожку субтитров сразу после её готовности.",
  "Automatic generation": "Автоматическая генерация",
  "Choose whether Harbor should start generating subtitles automatically when playback begins. Automatic modes send audio to your API provider and use API credits.":
    "Выберите, должен ли Harbor автоматически запускать генерацию субтитров при начале воспроизведения. Автоматические режимы отправляют аудио провайдеру API и расходуют лимиты/средства API.",
  Off: "Выкл.",
  "When missing": "Когда нет субтитров",
  Always: "Всегда",
  "Start delay (seconds)": "Задержка запуска (сек.)",
  "Wait this many seconds after playback starts before automatic generation triggers (0–60 seconds).":
    "Ждать указанное количество секунд после начала воспроизведения перед запуском автогенерации (0–60 секунд).",
  "Maximum video length (minutes)": "Макс. длительность видео (мин.)",
  "Skip automatic generation for videos longer than this limit to avoid unexpected API costs. Set to 0 for no limit (0–600 minutes).":
    "Пропускать автогенерацию для видео длиннее этого порога во избежание лишних расходов API. Укажите 0, чтобы убрать ограничение (0–600 минут).",
  "Per-series overrides": "Правила для сериалов",
  "Saved series-specific rules override the global automatic generation setting.":
    "Сохранённые правила для отдельных сериалов переопределяют глобальную настройку автогенерации.",
  "No per-series overrides saved yet.": "Правил для сериалов пока нет.",
  Mode: "Режим",
  inherit: "по умолчанию",
  always: "всегда",
  missing: "когда нет",
  never: "никогда",
  "Remove override": "Удалить правило",
  "AI transcription provider": "Провайдер ИИ-транскрибации",
  "Configure your transcription service, model, and optional hints. Harbor validates every setting before sending any audio and never retries or switches providers silently.":
    "Настройте сервис транскрибации, модель и необязательные подсказки. Harbor проверяет все параметры до отправки аудио и никогда не повторяет запросы и не переключает провайдера скрытно.",
  "Transcription provider": "Провайдер транскрибации",
  "Each provider keeps its own separate API key in Harbor's secure vault so switching providers never overwrites another key.":
    "Каждый провайдер хранит собственный API-ключ в защищённом хранилище Harbor, поэтому переключение провайдера не затирает другие ключи.",
  "Custom API": "Свой API",
  "OpenRouter API key": "API-ключ OpenRouter",
  "Groq API key": "API-ключ Groq",
  "DeepInfra API key": "API-ключ DeepInfra",
  "Custom API key": "Ключ своего API",
  "Paste your DeepInfra API key": "Вставьте API-ключ DeepInfra",
  "Paste your API key (optional on localhost)": "Вставьте API-ключ (необязательно для localhost)",
  "OpenRouter keys": "Ключи OpenRouter",
  "Groq Console": "Консоль Groq",
  "DeepInfra API keys": "Ключи DeepInfra",
  "Saved only in Harbor's local secure vault (secrets.json), never in settings.json, browser storage, or backups.":
    "Хранится только в локальном защищённом хранилище Harbor (secrets.json), никогда в settings.json, хранилище браузера или резервных копиях.",
  "Could not save the API key to Harbor's secure vault.":
    "Не удалось сохранить API-ключ в защищённом хранилище Harbor.",
  "API base URL": "Базовый URL API",
  "HTTPS endpoint, or http://127.0.0.1 / http://localhost for a local server (for example https://api.example.com/v1).":
    "HTTPS-адрес или http://127.0.0.1 / http://localhost для локального сервера (например, https://api.example.com/v1).",
  "OpenRouter API mode": "Режим OpenRouter API",
  "Audio Transcriptions uses Whisper-compatible endpoints. Chat Completions sends base64 audio to multimodal chat models and supports strict provider pinning.":
    "Audio Transcriptions использует конечные точки, совместимые с Whisper. Chat Completions отправляет аудио в base64 мультимодальным чат-моделям и поддерживает жёсткую фиксацию провайдера.",
  "Custom API mode": "Режим своего API",
  "Use Audio Transcriptions for OpenAI-compatible /audio/transcriptions endpoints, or Chat Completions for audio-capable chat models.":
    "Используйте Audio Transcriptions для конечных точек /audio/transcriptions (совместимых с OpenAI) или Chat Completions для чат-моделей с поддержкой аудио.",
  "Audio Transcriptions": "Транскрибация аудио",
  "Chat Completions": "Chat Completions",
  "Transcription model": "Модель транскрибации",
  "Enter a Groq model ID without the openai/ prefix, such as whisper-large-v3-turbo.":
    "Введите идентификатор модели Groq без префикса openai/, например whisper-large-v3-turbo.",
  "Enter a DeepInfra model ID in org/model format, such as openai/whisper-large-v3-turbo.":
    "Введите идентификатор модели DeepInfra в формате org/model, например openai/whisper-large-v3-turbo.",
  "Enter a model ID or click Fetch models to browse compatible models.":
    "Введите идентификатор модели или нажмите «Загрузить модели» для выбора совместимой модели.",
  "Fetch models": "Загрузить модели",
  "Fetching models…": "Загрузка моделей…",
  "Choose a discovered model": "Выбрать найденную модель",
  "Select a fetched model…": "Выберите загруженную модель…",
  "Found {count} compatible models.": "Найдено совместимых моделей: {count}.",
  "No compatible models were returned. You can still enter a model ID manually.":
    "Совместимые модели не возвращены. Вы всё ещё можете ввести ID модели вручную.",
  "Pin provider (optional)": "Закрепить провайдера (необязательно)",
  "Restrict OpenRouter Chat Completions to a specific upstream provider slug (for example deepinfra or google-vertex). Leave empty for default routing.":
    "Ограничивает OpenRouter Chat Completions указанным провайдером (например, deepinfra или google-vertex). Оставьте пустым для маршрутизации по умолчанию.",
  "Optional upstream provider slug sent in the provider field when supported by your endpoint.":
    "Необязательный идентификатор провайдера, передаваемый в поле provider, если это поддерживается.",
  "Strict mode (never fall back)": "Строгий режим (без резерва)",
  "Requires Chat Completions and a pinned provider (or model:provider shorthand). Blocks requests instead of letting OpenRouter fall back to another provider.":
    "Требует Chat Completions и закреплённого провайдера (или формат model:provider). Блокирует запрос вместо переключения OpenRouter на другого провайдера.",
  "Response format": "Формат ответа",
  "verbose_json returns real segment and word timestamps. Plain json is accepted only if the provider includes timestamps.":
    "verbose_json возвращает реальные временные метки сегментов и слов. Обычный json принимается только при наличии меток времени у провайдера.",
  "Word-level timestamps": "Пословные временные метки",
  "Request word timing in addition to segment timing for cleaner speech-based subtitle breaks.":
    "Запрашивать тайминги каждого слова в дополнение к сегментам для более точной разбивки субтитров по паузам речи.",
  "Endpoint supports /audio/translations": "Конечная точка поддерживает /audio/translations",
  "Enable only if your custom server implements the OpenAI /audio/translations endpoint.":
    "Включайте только если ваш сервер реализует маршрут OpenAI /audio/translations.",
  "Translate speech to English": "Переводить речь на английский",
  "Send audio to /audio/translations instead of /audio/transcriptions.":
    "Отправлять аудио в /audio/translations вместо /audio/transcriptions.",
  "Spoken language (optional)": "Язык речи (необязательно)",
  "Base ISO code without region (for example en, ja, pt). Leave empty to auto-detect.":
    "Базовый код ISO без региона (например, en, ja, ru). Оставьте пустым для автоопределения.",
  "ISO language code (for example en, ja, pt-BR). Leave empty to auto-detect.":
    "Код языка ISO (например, en, ja, ru). Оставьте пустым для автоопределения.",
  "Auto-detect": "Автоопределение",
  "Vocabulary prompt (optional)": "Словарь-подсказка (необязательно)",
  "Proper nouns, character names, or terminology hints sent to the model ({used}/{max} characters).":
    "Имена собственные, имена персонажей или термины, передаваемые модели ({used}/{max} симв.).",
  "Optional names, places, or domain terms…": "Необязательные имена, названия или термины…",
  "Extra headers (JSON, X-* only)": "Доп. заголовки (JSON, только X-*)",
  "Optional JSON object with custom X-* headers (single-line, max 1024 chars). Authorization, Host, and Cookie are always blocked.":
    "Необязательный JSON-объект со своими заголовками X-* (одна строка, макс. 1024 симв.). Authorization, Host и Cookie всегда заблокированы.",
  "Test with audio file": "Проверить на аудиофайле",
  "Pick a short local audio clip (up to 2 MB) to verify your provider, key, model, and real timestamp output before using it on videos.":
    "Выберите короткий локальный аудиофрагмент (до 2 МБ), чтобы проверить провайдера, ключ, модель и реальные тайминги до запуска на видео.",
  "Choose a short audio file (max 2 MB)": "Выберите короткий аудиофайл (макс. 2 МБ)",
  "Could not open the file picker. Try again.":
    "Не удалось открыть окно выбора файла. Попробуйте снова.",
  "Testing audio…": "Проверка аудио…",
  "Transcription test succeeded": "Тест транскрибации успешно выполнен",
  Language: "Язык",
  "Not reported": "Не указан",
  Segments: "Сегменты",
  "Timed words": "Слова с таймингом",
  "Generated subtitle layout": "Разметка создаваемых субтитров",
  "Control how generated transcripts are grouped into subtitle cues and wrapped into lines.":
    "Настройте группировку расшифровки в субтитры и перенос строк.",
  "Subtitle break style": "Стиль разбивки субтитров",
  "Speech pauses groups words naturally at pauses and punctuation. Word count splits strictly by word limit. Provider segments keeps the provider's original cues.":
    "«Паузы речи» естественно группируют слова по паузам и пунктуации. «Количество слов» делит строго по лимиту слов. «Сегменты провайдера» сохраняют исходную разбивку провайдера.",
  "Speech pauses": "Паузы речи",
  "Word count": "Количество слов",
  "Provider segments": "Сегменты провайдера",
  "Words per subtitle cue": "Слов в одном субтитре",
  "Maximum number of words in each subtitle cue (1–40).":
    "Максимальное количество слов в каждом субтитре (1–40).",
  "Maximum words per line": "Макс. слов в строке",
  "Wrap cues onto a second line after this many words (0–40). Set to 0 to disable line wrapping.":
    "Переносить на вторую строку после указанного числа слов (0–40). Укажите 0, чтобы отключить перенос.",
  "Audio & delivery": "Аудио и доставка",
  "Advanced audio splitting, upload format, concurrency, and timeout settings for Stage 2 video transcription.":
    "Расширенные настройки нарезки аудио, формата отправки, параллельности и тайм-аутов.",
  "Advanced audio and delivery options": "Расширенные параметры аудио и доставки",
  "Delivery mode, MP3/FLAC format per route profile, chunk duration, parallel requests, upload size limit, and timeout.":
    "Режим доставки, формат MP3/FLAC для профиля маршрута, длина части, параллельные запросы, размер загрузки и тайм-аут.",
  "Subtitle delivery mode": "Режим доставки субтитров",
  "Progressive shows subtitles chunk by chunk as they finish. Complete waits until the entire video is transcribed.":
    "Прогрессивный показывает субтитры по частям по мере готовности. Полный ждёт завершения транскрибации всего видео.",
  Progressive: "Прогрессивный",
  Complete: "Полный",
  "Audio format for this route": "Формат аудио для этого маршрута",
  "Saved independently for the current provider, endpoint, mode, model, and pin combination. Default is MP3.":
    "Сохраняется отдельно для текущей комбинации провайдера, адреса, режима, модели и фиксации. По умолчанию MP3.",
  "({count} custom route profile(s) saved)": "(сохранено профилей маршрутов: {count})",
  "Audio upload mode": "Режим отправки аудио",
  "Split into chunks is safer for long videos and enables progressive subtitles. Whole audio sends a single request when within the size limit.":
    "Разделение на части надёжнее для длинных видео и включает прогрессивные субтитры. Целое аудио отправляет один запрос, если укладывается в лимит.",
  Chunks: "По частям",
  "Whole audio": "Целое аудио",
  "Chunk duration (seconds)": "Длина части (секунды)",
  "Length of each audio part when sending in chunks (5–1200 seconds).":
    "Длительность каждой части аудио при отправке фрагментами (5–1200 секунд).",
  "Parallel requests": "Параллельные запросы",
  "Number of audio chunks transcribed at the same time (1–3). Keep at 1 to avoid rate limits.":
    "Число фрагментов, обрабатываемых одновременно (1–3). Оставьте 1 во избежание ограничений частоты.",
  "Maximum upload size (MB)": "Макс. размер отправки (МБ)",
  "Hard limit per uploaded audio part (1–100 MB).":
    "Жёсткий лимит на одну отправляемую часть аудио (1–100 МБ).",
  "Request timeout (seconds)": "Тайм-аут запроса (секунды)",
  "Maximum time to wait for a single transcription request (10–600 seconds). Harbor never retries automatically.":
    "Максимальное время ожидания одного запроса транскрибации (10–600 секунд). Harbor никогда не повторяет запрос автоматически.",
  "Maximum time to wait for a single transcription request (10–600 seconds). Timeouts are never retried automatically.":
    "Максимальное время ожидания одного запроса транскрибации (10–600 секунд). Тайм-ауты никогда не повторяются автоматически.",
  "Auto-retry on rate limit (HTTP 429)": "Автоповтор при лимите запросов (HTTP 429)",
  "Automatically wait and retry only when the provider replies with HTTP 429 (rate limit). Never retries auth errors, timeouts, or network failures.":
    "Автоматически ждёт и повторяет запрос только при ответе провайдера HTTP 429 (превышение лимита). Ошибки авторизации, тайм-ауты и сбои сети не повторяются.",
  "Retry delay (seconds)": "Задержка перед повтором (сек.)",
  "Default wait before retrying after HTTP 429 when the provider does not send a Retry-After time (5–300 seconds). Waits over 5 minutes stop immediately and keep partial progress.":
    "Ожидание по умолчанию после HTTP 429, если провайдер не передал Retry-After (5–300 секунд). Паузы более 5 минут прерываются сразу с сохранением частичного прогресса.",
  "Max retries per part": "Макс. повторов на часть",
  "Maximum automatic retries per audio part on HTTP 429 before stopping and saving partial progress (1–10).":
    "Максимум автоповторов на часть аудио при HTTP 429 до остановки и сохранения частичного прогресса (1–10).",
  "Save folder & cache": "Папка сохранения и кэш",
  "Choose where generated subtitle files and reusable transcription cache are stored. Keeping the cache inside your save folder lets Google Drive Desktop or OneDrive sync it across computers.":
    "Выберите, где хранить готовые файлы субтитров и переиспользуемый кэш транскрибации. Хранение кэша в папке сохранения позволяет Google Drive Desktop или OneDrive синхронизировать его между компьютерами.",
  "Subtitle save folder": "Папка сохранения субтитров",
  "Harbor app data folder": "Папка данных Harbor",
  "Store reusable cache in save folder": "Хранить переиспользуемый кэш в папке сохранения",
  "Save the reusable AI transcription cache inside the folder above so cloud tools like Google Drive Desktop or OneDrive can sync it automatically.":
    "Сохраняет кэш ИИ-транскрибации внутри указанной выше папки для автоматической синхронизации через Google Drive Desktop или OneDrive.",
  "Export subtitle format": "Формат экспорта субтитров",
  "File format used when saving generated subtitles to disk.":
    "Формат файла для сохранения созданных субтитров на диск.",
  "Auto-save generated subtitles": "Автосохранение созданных субтитров",
  "Automatically write finished subtitles into the save folder above.":
    "Автоматически записывает готовые субтитры в указанную выше папку сохранения.",
  "Enable transcription cache": "Включить кэш транскрибации",
  "Reuse previous transcriptions for the same video and model so you do not pay twice for the same audio.":
    "Повторно использует прежние расшифровки для того же видео и модели, чтобы не платить дважды за одно аудио.",
  "Cache status": "Состояние кэша",
  "Default internal cache folder": "Внутренняя папка кэша по умолчанию",
  "Reading cache status…": "Чтение состояния кэша…",
  "Cache is empty · 0 B": "Кэш пуст · 0 Б",
  "{complete} complete, {partial} resumable · {size}":
    "{complete} готовых, {partial} возобновляемых · {size}",
  "{complete} cached subtitle(s) · {size}": "Субтитров в кэше: {complete} · {size}",
  "Clear cache": "Очистить кэш",
  "Clear AI subtitle cache?": "Очистить кэш ИИ-субтитров?",
  "This removes all cached complete and resumable AI transcriptions inside the cache folder.":
    "Это удалит все завершённые и возобновляемые ИИ-расшифровки внутри папки кэша.",
  "Exported .srt and .vtt files already saved in your subtitle save folder will not be deleted.":
    "Экспортированные файлы .srt и .vtt в вашей папке сохранения субтитров удалены не будут.",
  "Clearing…": "Очистка…",
  "Could not clear the AI subtitle cache.": "Не удалось очистить кэш ИИ-субтитров.",
  "Prefer cached AI subtitles on load": "Предпочитать ИИ-субтитры из кэша при загрузке",
  "Automatically load and select a complete cached AI subtitle matching the exact video release and active audio track at zero API cost.":
    "Автоматически загружает и выбирает готовые ИИ-субтитры из кэша, точно совпадающие с релизом видео и активной аудиодорожкой, без затрат API.",
  "AI Subtitles": "ИИ-субтитры",
  "Generate AI subtitles": "Создать ИИ-субтитры",
  "Resume AI generation": "Возобновить генерацию ИИ",
  "Resume AI generation ({done}/{total})": "Возобновить генерацию ИИ ({done}/{total})",
  Regenerate: "Пересоздать",
  "Unavailable for live streams": "Недоступно для прямых трансляций",
  "Set your {provider} API key in Settings → Languages → Subtitle generation.":
    "Укажите ваш API-ключ {provider} в Settings → Languages → Subtitle generation.",
  "Extracting audio…": "Извлечение аудио…",
  "Resuming ({done}/{total})…": "Возобновление ({done}/{total})…",
  "Transcribing part {current}/{total} ({percent}%)…":
    "Транскрибация части {current}/{total} ({percent}%)…",
  "Rate limited — retrying part {current}/{total} in {seconds}s…":
    "Лимит запросов — повтор части {current}/{total} через {seconds}с…",
  "Rate limited — retrying in {seconds}s…": "Лимит запросов — повтор через {seconds}с…",
  "Formatting subtitles…": "Форматирование субтитров…",
  "Other release · Auto-Sync recommended": "Другой релиз · рекомендуется Auto-Sync",
  "AI · {percent}%": "ИИ · {percent}%",
  "Enable automatic AI subtitle generation?": "Включить автогенерацию ИИ-субтитров?",
  "This setting can send audio to your configured API provider automatically when videos start playing.":
    "Этот параметр может автоматически отправлять аудио вашему провайдеру API при начале воспроизведения.",
  "Enable automatic mode": "Включить авторежим",
  "In Always mode, Harbor will request AI transcription even when subtitles already exist, which consumes API credits on every eligible video.":
    "В режиме «Всегда» Harbor будет запрашивать ИИ-транскрибацию даже при наличии субтитров, расходуя средства API на каждом подходящем видео.",
  "In When missing mode, Harbor will request AI transcription whenever no matching subtitle is found, which consumes API credits automatically.":
    "В режиме «Когда нет субтитров» Harbor будет запрашивать ИИ-транскрибацию при отсутствии подходящих субтитров, автоматически расходуя средства API.",
  "Tip: You can keep the maximum video length limit enabled or leave Automatic generation set to Off to generate subtitles manually.":
    "Совет: вы можете оставить ограничение длительности видео или выключить автогенерацию, чтобы запускать её вручную.",
  "AI subtitles": "ИИ-субтитры",
  "AI Extracting…": "ИИ: извлечение…",
  "AI Resuming {done}/{total}": "ИИ: возобновление {done}/{total}",
  "AI {percent}% ({done}/{total})": "ИИ {percent}% ({done}/{total})",
  "AI {percent}%": "ИИ {percent}%",
  "AI Retry {seconds}s": "ИИ: повтор {seconds}с",
  "AI Formatting…": "ИИ: форматирование…",
  "AI subtitles ready": "ИИ-субтитры готовы",
  "AI subtitles failed": "Ошибка ИИ-субтитров",
  "AI subtitles ({percent}%) — click for options":
    "ИИ-субтитры ({percent}%) — нажмите для настроек",
  "AI subtitles: On (right-click for options)":
    "ИИ-субтитры: вкл. (правый клик — параметры)",
  "AI subtitles: Off (click to enable)": "ИИ-субтитры: выкл. (нажмите, чтобы включить)",
  "Resume AI subtitles (right-click for options)":
    "Возобновить ИИ-субтитры (правый клик — параметры)",
  "Generate AI subtitles (right-click for options)":
    "Создать ИИ-субтитры (правый клик — параметры)",
  "Turn AI subtitles off": "Выключить ИИ-субтитры",
  "Turn AI subtitles on": "Включить ИИ-субтитры",
  "Cancel generation": "Отменить генерацию",
  "Regenerate from scratch": "Пересоздать с нуля",
  "Open save folder": "Открыть папку сохранения",
  "Subtitle generation settings": "Настройки генерации субтитров",
  "Part {current}/{total}": "Часть {current}/{total}",
  "Generate / toggle AI subtitles": "Создать / переключить ИИ-субтитры",
  "Start AI subtitle generation (or resume partial progress), or toggle the ready AI subtitle on and off.":
    "Запускает генерацию ИИ-субтитров (или продолжает частичный прогресс), либо включает/выключает готовые ИИ-субтитры.",
  "Regenerate AI subtitles": "Пересоздать ИИ-субтитры",
  "Generate AI subtitles from scratch for the current video, ignoring cached results.":
    "Генерирует ИИ-субтитры с нуля для текущего видео, игнорируя кэш.",
  "AI subtitle generation is disabled or unavailable here.":
    "Генерация ИИ-субтитров здесь отключена или недоступна.",
  Generating: "Генерация",
  "Rate limited": "Превышен лимит",
  "Progress indicator style": "Стиль индикатора прогресса",
  "Choose between the compact floating pill or a minimal icon-and-text label over the video.":
    "Выберите компактную плавающую плашку или минималистичную подпись со значком и текстом поверх видео.",
  "Compact pill": "Компактная плашка",
  "Minimal (icon & text only)": "Минималистичный (значок и текст)",
  "Progress indicator visibility": "Видимость индикатора прогресса",
  "Control when the on-screen progress indicator appears during subtitle generation.":
    "Настройте, когда индикатор прогресса отображается на экране во время генерации.",
  "Always while generating": "Всегда при генерации",
  "Only with player controls": "Только с элементами управления плеера",
  Hidden: "Скрыт",
  "Progress indicator opacity": "Непрозрачность индикатора прогресса",
  "Adjust transparency of the on-screen progress indicator (25%–100%).":
    "Настройте прозрачность индикатора прогресса на экране (25%–100%).",
  "Prioritize current playback position": "Приоритет текущей позиции воспроизведения",
  "When generating or resuming mid-video, transcribe from your current playback position to the end first, then automatically fill in any earlier missing parts.":
    "При запуске или возобновлении с середины видео сначала расшифровывает с текущей позиции до конца, а затем автоматически заполняет пропущенное начало.",
  Automation: "Автоматизация",
  "Automation rule for this title": "Правило автоматизации для этого видео",
  "Follow global default": "По глобальному правилу",
  "Always auto-generate": "Всегда создавать автоматически",
  "Auto-generate if missing": "Создавать автоматически при отсутствии",
  "Never auto-generate": "Никогда не создавать автоматически",
  "Auto-generate for this session": "Автогенерация на этот сеанс",
  "Auto: Always (series rule)": "Авто: Всегда (правило сериала)",
  "Auto: When missing (series rule)": "Авто: Когда нет (правило сериала)",
  "Auto: Never (series rule)": "Авто: Никогда (правило сериала)",
  "Auto: Always (global)": "Авто: Всегда (глобально)",
  "Auto: When missing (global)": "Авто: Когда нет (глобально)",
  "Auto: On for this session": "Авто: Включено на этот сеанс",
  "Auto-AI skipped (subtitle available)": "Авто-ИИ пропущено (субтитры есть)",
  "Auto-AI paused (long video)": "Авто-ИИ на паузе (длинное видео)",
  "Long video ({minutes} min)": "Длинное видео ({minutes} мин.)",
  "Automatic AI subtitle generation paused to protect your API credits.":
    "Автоматическая генерация ИИ-субтитров приостановлена для защиты средств API.",
  "Generate now": "Создать сейчас",
  "Not now": "Не сейчас",
  "Saved override": "Сохранённое правило",
  "Mode for {title}": "Режим для «{title}»",
  Never: "Никогда",
  "Auto-generate": "Автогенерация",
  "Auto-generate AI subtitles": "Автогенерация ИИ-субтитров",
  "Automatic modes spend API credits. Manage API keys in desktop Settings.":
    "Автоматические режимы расходуют средства API. Управляйте ключами в настольных настройках.",
  "You can bind extra player actions (such as Generate / toggle AI subtitles and Regenerate AI subtitles) or button combinations under Hotkeys.":
    "Дополнительные действия плеера (например, «Создать / переключить ИИ-субтитры» и «Пересоздать ИИ-субтитры») или комбинации кнопок можно назначить в разделе Hotkeys.",
  "Could not open that folder. Check that the folder exists.":
    "Не удалось открыть эту папку. Проверьте, существует ли она.",
};

export default aiSubtitles;
