// Native AI subtitle generation settings.
const aiSubtitles: Record<string, string> = {
  Generation: "التوليد",
  "Subtitle generation": "توليد الترجمة",
  "Native AI subtitle generation runs in the Harbor desktop app on Windows, macOS, and Linux.":
    "يعمل توليد الترجمة الأصلي بالذكاء الاصطناعي في تطبيق Harbor لسطح المكتب على Windows وmacOS وLinux.",
  "Open Harbor on a desktop computer to configure transcription providers, test audio clips, and manage your subtitle save folder.":
    "افتح Harbor على جهاز كمبيوتر مكتبي لإعداد مزوّدي النسخ واختبار المقاطع الصوتية وإدارة مجلد حفظ الترجمة.",
  "Generate synchronized subtitles natively using your own transcription API provider. API keys are stored separately in Harbor's local secure vault.":
    "أنشئ ترجمات متزامنة محليًا باستخدام مزوّد API النسخ الخاص بك. تُحفظ مفاتيح API بشكل منفصل في الخزنة المحلية الآمنة لـ Harbor.",
  "Enable AI subtitle generation": "تفعيل توليد الترجمة بالذكاء الاصطناعي",
  "Turns on Harbor's built-in AI subtitle generation settings and prepares the feature for playback.":
    "يفعّل إعدادات توليد الترجمة المدمجة بالذكاء الاصطناعي في Harbor ويجهز الميزة للتشغيل.",
  "Show AI subtitles button in player": "إظهار زر الترجمة بالذكاء الاصطناعي في المشغل",
  "Display a quick button in the player bar to generate subtitles on demand (activates in the player integration stage).":
    "يعرض زرًا سريعًا في شريط المشغل لتوليد الترجمات عند الطلب.",
  "Activate generated subtitle track automatically": "تفعيل مسار الترجمة المولّد تلقائيًا",
  "Select the newly generated subtitle track automatically as soon as it is ready.":
    "يختار مسار الترجمة المولّد حديثًا تلقائيًا فور جاهزيته.",
  "Automatic generation": "التوليد التلقائي",
  "Choose whether Harbor should start generating subtitles automatically when playback begins. Automatic modes send audio to your API provider and use API credits.":
    "اختر ما إذا كان يجب على Harbor بدء توليد الترجمة تلقائيًا عند بدء التشغيل. ترسل الأوضاع التلقائية الصوت إلى مزوّد API وتستهلك رصيد API.",
  Off: "إيقاف",
  "When missing": "عند عدم توفرها",
  Always: "دائمًا",
  "Start delay (seconds)": "تأخير البدء (بالثواني)",
  "Wait this many seconds after playback starts before automatic generation triggers (0–60 seconds).":
    "ينتظر هذا العدد من الثواني بعد بدء التشغيل قبل تفعيل التوليد التلقائي (0–60 ثانية).",
  "Maximum video length (minutes)": "الحد الأقصى لطول الفيديو (بالدقائق)",
  "Skip automatic generation for videos longer than this limit to avoid unexpected API costs. Set to 0 for no limit (0–600 minutes).":
    "يتخطى التوليد التلقائي لمقاطع الفيديو الأطول من هذا الحد لتجنب تكاليف API غير المتوقعة. اضبطه على 0 لإلغاء الحد (0–600 دقيقة).",
  "Per-series overrides": "استثناءات حسب المسلسل",
  "Saved series-specific rules override the global automatic generation setting.":
    "تتجاوز القواعد المحفوظة لكل مسلسل إعداد التوليد التلقائي العام.",
  "No per-series overrides saved yet.": "لا توجد قواعد محفوظة لمسلسلات بعد.",
  Mode: "الوضع",
  inherit: "وراثة",
  always: "دائمًا",
  missing: "عند النقص",
  never: "أبدًا",
  "Remove override": "إزالة القاعدة",
  "AI transcription provider": "مزود النسخ بالذكاء الاصطناعي",
  "Configure your transcription service, model, and optional hints. Harbor validates every setting before sending any audio and never retries or switches providers silently.":
    "اضبط خدمة النسخ والنموذج والتلميحات الاختيارية. يتحقق Harbor من كل إعداد قبل إرسال أي صوت ولا يعيد المحاولة أو يبدّل المزود بصمت أبدًا.",
  "Transcription provider": "مزوّد النسخ",
  "Each provider keeps its own separate API key in Harbor's secure vault so switching providers never overwrites another key.":
    "يحتفظ كل مزوّد بمفتاح API منفصل في خزنة Harbor الآمنة بحيث لا يؤدي تبديل المزودين إلى الكتابة فوق مفتاح آخر.",
  "Custom API": "API مخصصة",
  "OpenRouter API key": "مفتاح OpenRouter API",
  "Groq API key": "مفتاح Groq API",
  "DeepInfra API key": "مفتاح DeepInfra API",
  "Custom API key": "مفتاح API المخصصة",
  "Paste your DeepInfra API key": "الصق مفتاح DeepInfra API",
  "Paste your API key (optional on localhost)": "الصق مفتاح API (اختياري على localhost)",
  "OpenRouter keys": "مفاتيح OpenRouter",
  "Groq Console": "وحدة تحكم Groq",
  "DeepInfra API keys": "مفاتيح DeepInfra API",
  "Saved only in Harbor's local secure vault (secrets.json), never in settings.json, browser storage, or backups.":
    "يُحفظ فقط في الخزنة الآمنة المحلية لـ Harbor (secrets.json)، وليس أبدًا في settings.json أو تخزين المتصفح أو النسخ الاحتياطية.",
  "Could not save the API key to Harbor's secure vault.":
    "تعذر حفظ مفتاح API في خزنة Harbor الآمنة.",
  "API base URL": "عنوان URL الأساسي للـ API",
  "HTTPS endpoint, or http://127.0.0.1 / http://localhost for a local server (for example https://api.example.com/v1).":
    "نقطة نهاية HTTPS، أو http://127.0.0.1 / http://localhost لخادم محلي (مثل https://api.example.com/v1).",
  "OpenRouter API mode": "وضع OpenRouter API",
  "Audio Transcriptions uses Whisper-compatible endpoints. Chat Completions sends base64 audio to multimodal chat models and supports strict provider pinning.":
    "يستخدم Audio Transcriptions نقاط نهاية متوافقة مع Whisper. ويرسل Chat Completions الصوت بترميز base64 إلى نماذج الدردشة متعددة الوسائط ويدعم التثبيت الصارم للمزود.",
  "Custom API mode": "وضع API المخصصة",
  "Use Audio Transcriptions for OpenAI-compatible /audio/transcriptions endpoints, or Chat Completions for audio-capable chat models.":
    "استخدم Audio Transcriptions لنقاط النهاية المتوافقة مع /audio/transcriptions من OpenAI، أو Chat Completions لنماذج الدردشة الداعمة للصوت.",
  "Audio Transcriptions": "نسخ الصوت",
  "Chat Completions": "Chat Completions",
  "Transcription model": "نموذج النسخ",
  "Enter a Groq model ID without the openai/ prefix, such as whisper-large-v3-turbo.":
    "أدخل معرف نموذج Groq بدون البادئة openai/، مثل whisper-large-v3-turbo.",
  "Enter a DeepInfra model ID in org/model format, such as openai/whisper-large-v3-turbo.":
    "أدخل معرف نموذج DeepInfra بصيغة org/model، مثل openai/whisper-large-v3-turbo.",
  "Enter a model ID or click Fetch models to browse compatible models.":
    "أدخل معرف النموذج أو انقر فوق جلب النماذج لاستعراض النماذج المتوافقة.",
  "Fetch models": "جلب النماذج",
  "Fetching models…": "جارٍ جلب النماذج…",
  "Choose a discovered model": "اختر نموذجًا مكتشفًا",
  "Select a fetched model…": "حدد نموذجًا تم جلبه…",
  "Found {count} compatible models.": "تم العثور على {count} نماذج متوافقة.",
  "No compatible models were returned. You can still enter a model ID manually.":
    "لم يتم إرجاع أي نماذج متوافقة. لا يزال بإمكانك إدخال معرف النموذج يدويًا.",
  "Pin provider (optional)": "تثبيت المزود (اختياري)",
  "Restrict OpenRouter Chat Completions to a specific upstream provider slug (for example deepinfra or google-vertex). Leave empty for default routing.":
    "يقصر OpenRouter Chat Completions على مزوّد محدد (مثل deepinfra أو google-vertex). اتركه فارغًا للتوجيه الافتراضي.",
  "Optional upstream provider slug sent in the provider field when supported by your endpoint.":
    "معرف اختياري للمزوّد يُرسل في حقل provider عندما تدعمه نقطة النهاية.",
  "Strict mode (never fall back)": "الوضع الصارم (بدون بديل)",
  "Requires Chat Completions and a pinned provider (or model:provider shorthand). Blocks requests instead of letting OpenRouter fall back to another provider.":
    "يتطلب Chat Completions ومزوّدًا مثبتًا (أو صيغة model:provider). يحظر الطلبات بدل السماح لـ OpenRouter بالانتقال إلى مزود آخر.",
  "Response format": "تنسيق الاستجابة",
  "verbose_json returns real segment and word timestamps. Plain json is accepted only if the provider includes timestamps.":
    "يعيد verbose_json الطوابع الزمنية الحقيقية للمقاطع والكلمات. ولا يُقبل json البسيط إلا إذا تضمّن المزوّد طوابع زمنية.",
  "Word-level timestamps": "طوابع زمنية على مستوى الكلمة",
  "Request word timing in addition to segment timing for cleaner speech-based subtitle breaks.":
    "يطلب توقيت كل كلمة بالإضافة إلى توقيت المقاطع لتقسيم ترجمة أكثر طبيعية.",
  "Endpoint supports /audio/translations": "نقطة النهاية تدعم /audio/translations",
  "Enable only if your custom server implements the OpenAI /audio/translations endpoint.":
    "فعّل هذا الخيار فقط إذا كان خادمك المخصص ينفذ مسار OpenAI /audio/translations.",
  "Translate speech to English": "ترجمة الكلام إلى الإنجليزية",
  "Send audio to /audio/translations instead of /audio/transcriptions.":
    "يرسل الصوت إلى /audio/translations بدلًا من /audio/transcriptions.",
  "Spoken language (optional)": "اللغة المنطوقة (اختياري)",
  "Base ISO code without region (for example en, ja, pt). Leave empty to auto-detect.":
    "رمز ISO الأساسي بدون منطقة (مثل en أو ja أو ar). اتركه فارغًا للكشف التلقائي.",
  "ISO language code (for example en, ja, pt-BR). Leave empty to auto-detect.":
    "رمز لغة ISO (مثل en أو ja أو ar). اتركه فارغًا للكشف التلقائي.",
  "Auto-detect": "كشف تلقائي",
  "Vocabulary prompt (optional)": "تلميح المفردات (اختياري)",
  "Proper nouns, character names, or terminology hints sent to the model ({used}/{max} characters).":
    "أسماء الأعلام أو الشخصيات أو المصطلحات المرسلة إلى النموذج ({used}/{max} حرفًا).",
  "Optional names, places, or domain terms…": "أسماء أو أماكن أو مصطلحات اختيارية…",
  "Extra headers (JSON, X-* only)": "ترويسات إضافية (JSON، ‏X-* فقط)",
  "Optional JSON object with custom X-* headers (single-line, max 1024 chars). Authorization, Host, and Cookie are always blocked.":
    "كائن JSON اختياري بترويسات X-* مخصصة (سطر واحد، بحد أقصى 1024 حرفًا). يتم دائمًا حظر Authorization وHost وCookie.",
  "Test with audio file": "اختبار بملف صوتي",
  "Pick a short local audio clip (up to 2 MB) to verify your provider, key, model, and real timestamp output before using it on videos.":
    "اختر مقطعًا صوتيًا محليًا قصيرًا (حتى 2 ميجابايت) للتحقق من المزوّد والمفتاح والنموذج والطوابع الزمنية قبل استخدامه مع الفيديو.",
  "Choose a short audio file (max 2 MB)": "اختر ملفًا صوتيًا قصيرًا (الحد الأقصى 2 ميجابايت)",
  "Could not open the file picker. Try again.": "تعذر فتح منتقي الملفات. حاول مرة أخرى.",
  "Testing audio…": "جارٍ اختبار الصوت…",
  "Transcription test succeeded": "نجح اختبار النسخ",
  Language: "اللغة",
  "Not reported": "غير مذكور",
  Segments: "المقاطع",
  "Timed words": "كلمات مؤقتة",
  "Generated subtitle layout": "تخطيط الترجمة المولدة",
  "Control how generated transcripts are grouped into subtitle cues and wrapped into lines.":
    "تحكم في كيفية تجميع النصوص المنسوخة في سطور الترجمة والتفافها.",
  "Subtitle break style": "نمط تقسيم الترجمة",
  "Speech pauses groups words naturally at pauses and punctuation. Word count splits strictly by word limit. Provider segments keeps the provider's original cues.":
    "توقفات الكلام يجمّع الكلمات بشكل طبيعي عند التوقف وعلامات الترقيم. عدد الكلمات يقسّم بصرامة حسب الحد. مقاطع المزوّد يحافظ على تقسيم المزود الأصلي.",
  "Speech pauses": "توقفات الكلام",
  "Word count": "عدد الكلمات",
  "Provider segments": "مقاطع المزوّد",
  "Words per subtitle cue": "الكلمات في كل ترجمة",
  "Maximum number of words in each subtitle cue (1–40).":
    "الحد الأقصى لعدد الكلمات في كل سطر ترجمة (1–40).",
  "Maximum words per line": "الحد الأقصى للكلمات في السطر",
  "Wrap cues onto a second line after this many words (0–40). Set to 0 to disable line wrapping.":
    "يلف الترجمة إلى سطر ثانٍ بعد هذا العدد من الكلمات (0–40). اضبطه على 0 لتعطيل التفاف الأسطر.",
  "Audio & delivery": "الصوت والتسليم",
  "Advanced audio splitting, upload format, concurrency, and timeout settings for Stage 2 video transcription.":
    "إعدادات متقدمة لتقسيم الصوت وصيغة الرفع والتزامن ومهلة الطلب.",
  "Advanced audio and delivery options": "خيارات متقدمة للصوت والتسليم",
  "Delivery mode, MP3/FLAC format per route profile, chunk duration, parallel requests, upload size limit, and timeout.":
    "وضع التسليم وصيغة MP3/FLAC لكل ملف مسار ومدة الجزء والطلبات المتوازية وحد الرفع والمهلة.",
  "Subtitle delivery mode": "وضع تسليم الترجمة",
  "Progressive shows subtitles chunk by chunk as they finish. Complete waits until the entire video is transcribed.":
    "التدريجي يعرض الترجمات جزءًا بجزء فور انتهائها. الكامل ينتظر حتى ينتهي نسخ الفيديو بالكامل.",
  Progressive: "تدريجي",
  Complete: "كامل",
  "Audio format for this route": "صيغة الصوت لهذا المسار",
  "Saved independently for the current provider, endpoint, mode, model, and pin combination. Default is MP3.":
    "يُحفظ بشكل مستقل للمزود ونقطة النهاية والوضع والنموذج والتثبيت الحالي. الافتراضي هو MP3.",
  "({count} custom route profile(s) saved)": "({count} ملف/ملفات مسار مخصصة محفوظة)",
  "Audio upload mode": "وضع رفع الصوت",
  "Split into chunks is safer for long videos and enables progressive subtitles. Whole audio sends a single request when within the size limit.":
    "التقسيم إلى أجزاء أكثر أمانًا لمقاطع الفيديو الطويلة ويفعّل الترجمة التدريجية. الصوت الكامل يرسل طلبًا واحدًا إذا كان ضمن حد الحجم.",
  Chunks: "أجزاء",
  "Whole audio": "الصوت كاملًا",
  "Chunk duration (seconds)": "مدة الجزء (بالثواني)",
  "Length of each audio part when sending in chunks (5–1200 seconds).":
    "طول كل جزء صوتي عند الإرسال على شكل أجزاء (5–1200 ثانية).",
  "Parallel requests": "الطلبات المتوازية",
  "Number of audio chunks transcribed at the same time (1–3). Keep at 1 to avoid rate limits.":
    "عدد الأجزاء الصوتية التي تُنسخ في نفس الوقت (1–3). أبقِهِ على 1 لتجنب حدود المعدل.",
  "Maximum upload size (MB)": "الحد الأقصى لحجم الرفع (ميجابايت)",
  "Hard limit per uploaded audio part (1–100 MB).": "الحد الصارم لكل جزء صوتي مرفوع (1–100 ميجابايت).",
  "Request timeout (seconds)": "مهلة الطلب (بالثواني)",
  "Maximum time to wait for a single transcription request (10–600 seconds). Harbor never retries automatically.":
    "الحد الأقصى للانتظار لطلب نسخ واحد (10–600 ثانية). لا يعيد Harbor المحاولة تلقائيًا أبدًا.",
  "Maximum time to wait for a single transcription request (10–600 seconds). Timeouts are never retried automatically.":
    "الحد الأقصى للانتظار لطلب نسخ واحد (10–600 ثانية). لا تتم إعادة محاولة انتهاء المهلة تلقائيًا أبدًا.",
  "Auto-retry on rate limit (HTTP 429)": "إعادة المحاولة تلقائيًا عند حد المعدل (HTTP 429)",
  "Automatically wait and retry only when the provider replies with HTTP 429 (rate limit). Never retries auth errors, timeouts, or network failures.":
    "الانتظار وإعادة المحاولة تلقائيًا فقط عندما يرد المزود برمز HTTP 429 (حد المعدل). لا يعيد أبدًا محاولة أخطاء المصادقة أو انتهاء المهلة أو فشل الشبكة.",
  "Retry delay (seconds)": "مهلة إعادة المحاولة (بالثواني)",
  "Default wait before retrying after HTTP 429 when the provider does not send a Retry-After time (5–300 seconds). Waits over 5 minutes stop immediately and keep partial progress.":
    "الانتظار الافتراضي قبل إعادة المحاولة بعد HTTP 429 عندما لا يرسل المزود وقت Retry-After (5–300 ثانية). تتوقف فترات الانتظار التي تتجاوز 5 دقائق فورًا مع حفظ التقدم الجزئي.",
  "Max retries per part": "الحد الأقصى لإعادة المحاولة لكل جزء",
  "Maximum automatic retries per audio part on HTTP 429 before stopping and saving partial progress (1–10).":
    "الحد الأقصى لإعادات المحاولة التلقائية لكل جزء صوتي عند HTTP 429 قبل التوقف وحفظ التقدم الجزئي (1–10).",
  "Save folder & cache": "مجلد الحفظ والذاكرة المؤقتة",
  "Choose where generated subtitle files and reusable transcription cache are stored. Keeping the cache inside your save folder lets Google Drive Desktop or OneDrive sync it across computers.":
    "اختر مكان حفظ ملفات الترجمة المولدة وذاكرة النسخ المؤقتة القابلة لإعادة الاستخدام. حفظ الذاكرة المؤقتة داخل مجلد الحفظ يتيح لـ Google Drive Desktop أو OneDrive مزامنتها بين الأجهزة.",
  "Subtitle save folder": "مجلد حفظ الترجمة",
  "Harbor app data folder": "مجلد بيانات Harbor",
  "Store reusable cache in save folder": "حفظ الذاكرة المؤقتة في مجلد الحفظ",
  "Save the reusable AI transcription cache inside the folder above so cloud tools like Google Drive Desktop or OneDrive can sync it automatically.":
    "يحفظ ذاكرة النسخ المؤقتة القابلة لإعادة الاستخدام داخل المجلد أعلاه لمزامنتها تلقائيًا عبر Google Drive Desktop أو OneDrive.",
  "Export subtitle format": "صيغة تصدير الترجمة",
  "File format used when saving generated subtitles to disk.":
    "صيغة الملف المستخدمة عند حفظ الترجمات المولدة على القرص.",
  "Auto-save generated subtitles": "حفظ الترجمات المولدة تلقائيًا",
  "Automatically write finished subtitles into the save folder above.":
    "يكتب الترجمات المكتملة تلقائيًا في مجلد الحفظ أعلاه.",
  "Enable transcription cache": "تفعيل ذاكرة النسخ المؤقتة",
  "Reuse previous transcriptions for the same video and model so you do not pay twice for the same audio.":
    "يعيد استخدام عمليات النسخ السابقة لنفس الفيديو والنموذج حتى لا تدفع مرتين لنفس الصوت.",
  "Cache status": "حالة الذاكرة المؤقتة",
  "Default internal cache folder": "مجلد الذاكرة المؤقتة الداخلي الافتراضي",
  "Reading cache status…": "جارٍ قراءة حالة الذاكرة المؤقتة…",
  "Cache is empty · 0 B": "الذاكرة المؤقتة فارغة · 0 B",
  "{complete} complete, {partial} resumable · {size}":
    "{complete} مكتملة، {partial} قابلة للاستئناف · {size}",
  "{complete} cached subtitle(s) · {size}": "{complete} ترجمة مخزنة مؤقتًا · {size}",
  "Clear cache": "مسح الذاكرة المؤقتة",
  "Clear AI subtitle cache?": "مسح ذاكرة الترجمة بالذكاء الاصطناعي؟",
  "This removes all cached complete and resumable AI transcriptions inside the cache folder.":
    "يزيل هذا جميع عمليات النسخ المكتملة والقابلة للاستئناف المخزنة داخل مجلد الذاكرة المؤقتة.",
  "Exported .srt and .vtt files already saved in your subtitle save folder will not be deleted.":
    "لن يتم حذف ملفات .srt و.vtt المصدرة والمحفوظة مسبقًا في مجلد حفظ الترجمة.",
  "Clearing…": "جارٍ المسح…",
  "Could not clear the AI subtitle cache.": "تعذر مسح ذاكرة الترجمة بالذكاء الاصطناعي.",
  "Prefer cached AI subtitles on load": "تفضيل ترجمات الذكاء الاصطناعي المخزنة عند التحميل",
  "Automatically load and select a complete cached AI subtitle matching the exact video release and active audio track at zero API cost.":
    "يحمل ويحدد تلقائيًا ترجمة ذكاء اصطناعي كاملة مخزنة تطابق نسخة الفيديو ومسار الصوت النشط دون أي تكلفة API.",
  "AI Subtitles": "ترجمات الذكاء الاصطناعي",
  "Generate AI subtitles": "توليد ترجمة بالذكاء الاصطناعي",
  "Resume AI generation": "استئناف التوليد بالذكاء الاصطناعي",
  "Resume AI generation ({done}/{total})": "استئناف التوليد بالذكاء الاصطناعي ({done}/{total})",
  Regenerate: "إعادة التوليد",
  "Unavailable for live streams": "غير متاح للبث المباشر",
  "Set your {provider} API key in Settings → Languages → Subtitle generation.":
    "اضبط مفتاح {provider} API في Settings → Languages → Subtitle generation.",
  "Extracting audio…": "جارٍ استخراج الصوت…",
  "Resuming ({done}/{total})…": "جارٍ الاستئناف ({done}/{total})…",
  "Transcribing part {current}/{total} ({percent}%)…":
    "جارٍ نسخ الجزء {current}/{total} ({percent}%)…",
  "Rate limited — retrying part {current}/{total} in {seconds}s…":
    "تم الوصول لحد المعدل — إعادة محاولة الجزء {current}/{total} خلال {seconds}ث…",
  "Rate limited — retrying in {seconds}s…":
    "تم الوصول لحد المعدل — إعادة المحاولة خلال {seconds}ث…",
  "Formatting subtitles…": "جارٍ تنسيق الترجمة…",
  "Other release · Auto-Sync recommended": "إصدار آخر · يُنصح بـ Auto-Sync",
  "AI · {percent}%": "ذكاء اصطناعي · {percent}%",
  "Enable automatic AI subtitle generation?": "تفعيل التوليد التلقائي للترجمة بالذكاء الاصطناعي؟",
  "This setting can send audio to your configured API provider automatically when videos start playing.":
    "يمكن لهذا الإعداد إرسال الصوت إلى مزوّد API المُعدّ تلقائيًا عند بدء تشغيل الفيديو.",
  "Enable automatic mode": "تفعيل الوضع التلقائي",
  "In Always mode, Harbor will request AI transcription even when subtitles already exist, which consumes API credits on every eligible video.":
    "في وضع دائمًا، سيطلب Harbor النسخ بالذكاء الاصطناعي حتى عند وجود ترجمات مسبقًا، مما يستهلك رصيد API في كل فيديو مؤهل.",
  "In When missing mode, Harbor will request AI transcription whenever no matching subtitle is found, which consumes API credits automatically.":
    "في وضع عند عدم توفرها، سيطلب Harbor النسخ بالذكاء الاصطناعي كلما لم تُوجد ترجمة مطابقة، مما يستهلك رصيد API تلقائيًا.",
  "Tip: You can keep the maximum video length limit enabled or leave Automatic generation set to Off to generate subtitles manually.":
    "نصيحة: يمكنك إبقاء حد الطول الأقصى للفيديو مفعّلًا أو ترك التوليد التلقائي متوقفًا لتوليد الترجمات يدويًا.",
  "AI subtitles": "ترجمات الذكاء الاصطناعي",
  "AI Extracting…": "الذكاء الاصطناعي: استخراج…",
  "AI Resuming {done}/{total}": "الذكاء الاصطناعي: استئناف {done}/{total}",
  "AI {percent}% ({done}/{total})": "ذكاء اصطناعي {percent}% ({done}/{total})",
  "AI {percent}%": "ذكاء اصطناعي {percent}%",
  "AI Retry {seconds}s": "الذكاء الاصطناعي: إعادة خلال {seconds}ث",
  "AI Formatting…": "الذكاء الاصطناعي: تنسيق…",
  "AI subtitles ready": "ترجمة الذكاء الاصطناعي جاهزة",
  "AI subtitles failed": "فشل توليد ترجمة الذكاء الاصطناعي",
  "AI subtitles ({percent}%) — click for options":
    "ترجمة الذكاء الاصطناعي ({percent}%) — انقر للخيارات",
  "AI subtitles: On (right-click for options)":
    "ترجمة الذكاء الاصطناعي: مفعّلة (انقر يمينًا للخيارات)",
  "AI subtitles: Off (click to enable)": "ترجمة الذكاء الاصطناعي: متوقفة (انقر للتفعيل)",
  "Resume AI subtitles (right-click for options)":
    "استئناف ترجمة الذكاء الاصطناعي (انقر يمينًا للخيارات)",
  "Generate AI subtitles (right-click for options)":
    "توليد ترجمة بالذكاء الاصطناعي (انقر يمينًا للخيارات)",
  "Turn AI subtitles off": "إيقاف ترجمة الذكاء الاصطناعي",
  "Turn AI subtitles on": "تشغيل ترجمة الذكاء الاصطناعي",
  "Cancel generation": "إلغاء التوليد",
  "Regenerate from scratch": "إعادة التوليد من البداية",
  "Open save folder": "فتح مجلد الحفظ",
  "Subtitle generation settings": "إعدادات توليد الترجمة",
  "Part {current}/{total}": "الجزء {current}/{total}",
  "Generate / toggle AI subtitles": "توليد / تبديل ترجمة الذكاء الاصطناعي",
  "Start AI subtitle generation (or resume partial progress), or toggle the ready AI subtitle on and off.":
    "يبدأ توليد الترجمة بالذكاء الاصطناعي (أو يستأنف التقدم الجزئي)، أو يشغّل/يوقف الترجمة الجاهزة.",
  "Regenerate AI subtitles": "إعادة توليد ترجمة الذكاء الاصطناعي",
  "Generate AI subtitles from scratch for the current video, ignoring cached results.":
    "يولّد ترجمة بالذكاء الاصطناعي من الصفر للفيديو الحالي متجاهلًا النتائج المخزنة.",
  "AI subtitle generation is disabled or unavailable here.":
    "توليد الترجمة بالذكاء الاصطناعي معطل أو غير متاح هنا.",
  Generating: "جارٍ التوليد",
  "Rate limited": "تم بلوغ الحد",
  "Progress indicator style": "نمط مؤشر التقدم",
  "Choose between the compact floating pill or a minimal icon-and-text label over the video.":
    "اختر بين الشارة العائمة المدمجة أو تسمية بسيطة بأيقونة ونص فوق الفيديو.",
  "Compact pill": "شارة مدمجة",
  "Minimal (icon & text only)": "بسيط (أيقونة ونص فقط)",
  "Progress indicator visibility": "ظهور مؤشر التقدم",
  "Control when the on-screen progress indicator appears during subtitle generation.":
    "تحكم في وقت ظهور مؤشر التقدم على الشاشة أثناء توليد الترجمة.",
  "Always while generating": "دائمًا أثناء التوليد",
  "Only with player controls": "مع عناصر تحكم المشغل فقط",
  Hidden: "مخفي",
  "Progress indicator opacity": "عتامة مؤشر التقدم",
  "Adjust transparency of the on-screen progress indicator (25%–100%).":
    "اضبط شفافية مؤشر التقدم على الشاشة (25%–100%).",
  "Prioritize current playback position": "إعطاء الأولوية لموضع التشغيل الحالي",
  "When generating or resuming mid-video, transcribe from your current playback position to the end first, then automatically fill in any earlier missing parts.":
    "عند التوليد أو الاستئناف من منتصف الفيديو، ينسخ أولًا من موضع التشغيل الحالي حتى النهاية ثم يكمل الأجزاء الأولى الناقصة تلقائيًا.",
  Automation: "الأتمتة",
  "Automation rule for this title": "قاعدة الأتمتة لهذا العنوان",
  "Follow global default": "اتباع الإعداد العام",
  "Always auto-generate": "التوليد التلقائي دائمًا",
  "Auto-generate if missing": "التوليد التلقائي عند النقص",
  "Never auto-generate": "عدم التوليد التلقائي أبدًا",
  "Auto-generate for this session": "التوليد التلقائي لهذه الجلسة",
  "Auto: Always (series rule)": "تلقائي: دائمًا (قاعدة المسلسل)",
  "Auto: When missing (series rule)": "تلقائي: عند النقص (قاعدة المسلسل)",
  "Auto: Never (series rule)": "تلقائي: أبدًا (قاعدة المسلسل)",
  "Auto: Always (global)": "تلقائي: دائمًا (عام)",
  "Auto: When missing (global)": "تلقائي: عند النقص (عام)",
  "Auto: On for this session": "تلقائي: مفعّل لهذه الجلسة",
  "Auto-AI skipped (subtitle available)": "تم تخطي التوليد التلقائي (تتوفر ترجمة)",
  "Auto-AI paused (long video)": "توقف التوليد التلقائي مؤقتًا (فيديو طويل)",
  "Long video ({minutes} min)": "فيديو طويل ({minutes} دقيقة)",
  "Automatic AI subtitle generation paused to protect your API credits.":
    "تم إيقاف التوليد التلقائي للترجمة بالذكاء الاصطناعي لحماية رصيد API الخاص بك.",
  "Generate now": "توليد الآن",
  "Not now": "ليس الآن",
  "Saved override": "قاعدة محفوظة",
  "Mode for {title}": "الوضع لـ {title}",
  Never: "أبدًا",
  "Auto-generate": "توليد تلقائي",
  "Auto-generate AI subtitles": "توليد ترجمة الذكاء الاصطناعي تلقائيًا",
  "Automatic modes spend API credits. Manage API keys in desktop Settings.":
    "تستهلك الأوضاع التلقائية رصيد API. أدر مفاتيح API من إعدادات سطح المكتب.",
  "You can bind extra player actions (such as Generate / toggle AI subtitles and Regenerate AI subtitles) or button combinations under Hotkeys.":
    "يمكنك ربط إجراءات إضافية للمشغل (مثل توليد / تبديل ترجمة الذكاء الاصطناعي وإعادة توليد ترجمة الذكاء الاصطناعي) أو تركيبات الأزرار ضمن Hotkeys.",
  "Could not open that folder. Check that the folder exists.":
    "تعذر فتح هذا المجلد. تحقق من وجود المجلد.",
};

export default aiSubtitles;
