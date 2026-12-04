// Native AI subtitle generation settings.
const aiSubtitles: Record<string, string> = {
  Generation: "Oluşturma",
  "Subtitle generation": "Altyazı oluşturma",
  "Native AI subtitle generation runs in the Harbor desktop app on Windows, macOS, and Linux.":
    "Yerel yapay zeka altyazı oluşturma, Windows, macOS ve Linux için Harbor masaüstü uygulamasında çalışır.",
  "Open Harbor on a desktop computer to configure transcription providers, test audio clips, and manage your subtitle save folder.":
    "Transkripsiyon sağlayıcılarını ayarlamak, ses kliplerini test etmek ve altyazı kayıt klasörünüzü yönetmek için Harbor'ı bir masaüstü bilgisayarda açın.",
  "Generate synchronized subtitles natively using your own transcription API provider. API keys are stored separately in Harbor's local secure vault.":
    "Kendi transkripsiyon API sağlayıcınızı kullanarak yerel olarak senkronize altyazılar oluşturun. API anahtarları Harbor'ın yerel güvenli kasasında ayrı olarak saklanır.",
  "Enable AI subtitle generation": "Yapay zeka altyazı oluşturmayı etkinleştir",
  "Turns on Harbor's built-in AI subtitle generation settings and prepares the feature for playback.":
    "Harbor'ın yerleşik yapay zeka altyazı oluşturma ayarlarını açar ve özelliği oynatma için hazırlar.",
  "Show AI subtitles button in player": "Oynatıcıda yapay zeka altyazı düğmesini göster",
  "Display a quick button in the player bar to generate subtitles on demand (activates in the player integration stage).":
    "İsteğe bağlı altyazı oluşturmak için oynatıcı çubuğunda hızlı bir düğme gösterir.",
  "Activate generated subtitle track automatically":
    "Oluşturulan altyazı parçasını otomatik etkinleştir",
  "Select the newly generated subtitle track automatically as soon as it is ready.":
    "Yeni oluşturulan altyazı parçasını hazır olur olmaz otomatik olarak seçer.",
  "Automatic generation": "Otomatik oluşturma",
  "Choose whether Harbor should start generating subtitles automatically when playback begins. Automatic modes send audio to your API provider and use API credits.":
    "Oynatma başladığında Harbor'ın otomatik olarak altyazı oluşturmaya başlayıp başlamayacağını seçin. Otomatik modlar API sağlayıcınıza ses gönderir ve API kredisi kullanır.",
  Off: "Kapalı",
  "When missing": "Eksik olduğunda",
  Always: "Her zaman",
  "Start delay (seconds)": "Başlangıç gecikmesi (saniye)",
  "Wait this many seconds after playback starts before automatic generation triggers (0–60 seconds).":
    "Otomatik oluşturma tetiklenmeden önce oynatma başladıktan sonra bu kadar saniye bekler (0–60 saniye).",
  "Maximum video length (minutes)": "Maksimum video süresi (dakika)",
  "Skip automatic generation for videos longer than this limit to avoid unexpected API costs. Set to 0 for no limit (0–600 minutes).":
    "Beklenmeyen API maliyetlerini önlemek için bu sınırdan uzun videolarda otomatik oluşturmayı atlar. Sınır olmaması için 0 ayarlayın (0–600 dakika).",
  "Per-series overrides": "Diziye özel kurallar",
  "Saved series-specific rules override the global automatic generation setting.":
    "Kaydedilen diziye özel kurallar genel otomatik oluşturma ayarının üzerine yazar.",
  "No per-series overrides saved yet.": "Henüz kaydedilmiş dizi kuralı yok.",
  Mode: "Mod",
  inherit: "geneli izle",
  always: "her zaman",
  missing: "eksikse",
  never: "asla",
  "Remove override": "Kuralı kaldır",
  "AI transcription provider": "Yapay zeka transkripsiyon sağlayıcısı",
  "Configure your transcription service, model, and optional hints. Harbor validates every setting before sending any audio and never retries or switches providers silently.":
    "Transkripsiyon hizmetinizi, modelinizi ve isteğe bağlı ipuçlarını ayarlayın. Harbor ses göndermeden önce her ayarı doğrular ve asla gizlice yeniden denemez veya sağlayıcı değiştirmez.",
  "Transcription provider": "Transkripsiyon sağlayıcısı",
  "Each provider keeps its own separate API key in Harbor's secure vault so switching providers never overwrites another key.":
    "Her sağlayıcı Harbor'ın güvenli kasasında kendi ayrı API anahtarını saklar; böylece sağlayıcı değiştirmek başka bir anahtarın üzerine yazmaz.",
  "Custom API": "Özel API",
  "OpenRouter API key": "OpenRouter API anahtarı",
  "Groq API key": "Groq API anahtarı",
  "DeepInfra API key": "DeepInfra API anahtarı",
  "Custom API key": "Özel API anahtarı",
  "Paste your DeepInfra API key": "DeepInfra API anahtarınızı yapıştırın",
  "Paste your API key (optional on localhost)":
    "API anahtarınızı yapıştırın (localhost üzerinde isteğe bağlı)",
  "OpenRouter keys": "OpenRouter anahtarları",
  "Groq Console": "Groq Konsolu",
  "DeepInfra API keys": "DeepInfra API anahtarları",
  "Saved only in Harbor's local secure vault (secrets.json), never in settings.json, browser storage, or backups.":
    "Yalnızca Harbor'ın yerel güvenli kasasında (secrets.json) saklanır; settings.json, tarayıcı depolaması veya yedeklerde asla tutulmaz.",
  "Could not save the API key to Harbor's secure vault.":
    "API anahtarı Harbor'ın güvenli kasasına kaydedilemedi.",
  "API base URL": "API temel URL'si",
  "HTTPS endpoint, or http://127.0.0.1 / http://localhost for a local server (for example https://api.example.com/v1).":
    "HTTPS uç noktası veya yerel sunucu için http://127.0.0.1 / http://localhost (örneğin https://api.example.com/v1).",
  "OpenRouter API mode": "OpenRouter API modu",
  "Audio Transcriptions uses Whisper-compatible endpoints. Chat Completions sends base64 audio to multimodal chat models and supports strict provider pinning.":
    "Audio Transcriptions Whisper uyumlu uç noktalar kullanır. Chat Completions çok modlu sohbet modellerine base64 ses gönderir ve sıkı sağlayıcı sabitlemeyi destekler.",
  "Custom API mode": "Özel API modu",
  "Use Audio Transcriptions for OpenAI-compatible /audio/transcriptions endpoints, or Chat Completions for audio-capable chat models.":
    "OpenAI uyumlu /audio/transcriptions uç noktaları için Audio Transcriptions, ses destekli sohbet modelleri için Chat Completions kullanın.",
  "Audio Transcriptions": "Ses Transkripsiyonları",
  "Chat Completions": "Chat Completions",
  "Transcription model": "Transkripsiyon modeli",
  "Enter a Groq model ID without the openai/ prefix, such as whisper-large-v3-turbo.":
    "openai/ ön eki olmadan bir Groq model kimliği girin, örneğin whisper-large-v3-turbo.",
  "Enter a DeepInfra model ID in org/model format, such as openai/whisper-large-v3-turbo.":
    "org/model biçiminde bir DeepInfra model kimliği girin, örneğin openai/whisper-large-v3-turbo.",
  "Enter a model ID or click Fetch models to browse compatible models.":
    "Bir model kimliği girin veya uyumlu modellere göz atmak için Modelleri getir'e tıklayın.",
  "Fetch models": "Modelleri getir",
  "Fetching models…": "Modeller getiriliyor…",
  "Choose a discovered model": "Bulunan bir modeli seçin",
  "Select a fetched model…": "Getirilen bir modeli seçin…",
  "Found {count} compatible models.": "{count} uyumlu model bulundu.",
  "No compatible models were returned. You can still enter a model ID manually.":
    "Uyumlu model döndürülmedi. Yine de bir model kimliğini elle girebilirsiniz.",
  "Pin provider (optional)": "Sağlayıcı sabitle (isteğe bağlı)",
  "Restrict OpenRouter Chat Completions to a specific upstream provider slug (for example deepinfra or google-vertex). Leave empty for default routing.":
    "OpenRouter Chat Completions isteklerini belirli bir üst sağlayıcıya (ör. deepinfra veya google-vertex) kısıtlar. Varsayılan yönlendirme için boş bırakın.",
  "Optional upstream provider slug sent in the provider field when supported by your endpoint.":
    "Uç noktanız desteklediğinde provider alanında gönderilen isteğe bağlı sağlayıcı kodu.",
  "Strict mode (never fall back)": "Sıkı mod (yedek yok)",
  "Requires Chat Completions and a pinned provider (or model:provider shorthand). Blocks requests instead of letting OpenRouter fall back to another provider.":
    "Chat Completions ve sabitlenmiş bir sağlayıcı (veya model:provider kısayolu) gerektirir. OpenRouter'ın başka bir sağlayıcıya geçmesine izin vermek yerine isteği durdurur.",
  "Response format": "Yanıt biçimi",
  "verbose_json returns real segment and word timestamps. Plain json is accepted only if the provider includes timestamps.":
    "verbose_json gerçek bölüm ve kelime zaman damgaları döndürür. Düz json yalnızca sağlayıcı zaman damgaları eklediğinde kabul edilir.",
  "Word-level timestamps": "Kelime düzeyinde zaman damgaları",
  "Request word timing in addition to segment timing for cleaner speech-based subtitle breaks.":
    "Daha doğal konuşma tabanlı altyazı kesmeleri için bölüm zamanlamasına ek olarak kelime zamanlaması ister.",
  "Endpoint supports /audio/translations": "Uç nokta /audio/translations destekliyor",
  "Enable only if your custom server implements the OpenAI /audio/translations endpoint.":
    "Yalnızca özel sunucunuz OpenAI /audio/translations uç noktasını uyguluyorsa etkinleştirin.",
  "Translate speech to English": "Konuşmayı İngilizceye çevir",
  "Send audio to /audio/translations instead of /audio/transcriptions.":
    "Sesi /audio/transcriptions yerine /audio/translations uç noktasına gönderir.",
  "Spoken language (optional)": "Konuşulan dil (isteğe bağlı)",
  "Base ISO code without region (for example en, ja, pt). Leave empty to auto-detect.":
    "Bölgesiz temel ISO kodu (örneğin en, ja, tr). Otomatik algılama için boş bırakın.",
  "ISO language code (for example en, ja, pt-BR). Leave empty to auto-detect.":
    "ISO dil kodu (örneğin en, ja, tr). Otomatik algılama için boş bırakın.",
  "Auto-detect": "Otomatik algıla",
  "Vocabulary prompt (optional)": "Kelime ipucu (isteğe bağlı)",
  "Proper nouns, character names, or terminology hints sent to the model ({used}/{max} characters).":
    "Modele gönderilen özel adlar, karakter adları veya terim ipuçları ({used}/{max} karakter).",
  "Optional names, places, or domain terms…": "İsteğe bağlı adlar, yerler veya terimler…",
  "Extra headers (JSON, X-* only)": "Ek üstbilgiler (JSON, yalnızca X-*)",
  "Optional JSON object with custom X-* headers (single-line, max 1024 chars). Authorization, Host, and Cookie are always blocked.":
    "Özel X-* üstbilgileri içeren isteğe bağlı JSON nesnesi (tek satır, en fazla 1024 karakter). Authorization, Host ve Cookie her zaman engellenir.",
  "Test with audio file": "Ses dosyasıyla test et",
  "Pick a short local audio clip (up to 2 MB) to verify your provider, key, model, and real timestamp output before using it on videos.":
    "Videolarda kullanmadan önce sağlayıcı, anahtar, model ve gerçek zaman damgası çıktısını doğrulamak için kısa bir yerel ses klibi (en fazla 2 MB) seçin.",
  "Choose a short audio file (max 2 MB)": "Kısa bir ses dosyası seçin (maks. 2 MB)",
  "Could not open the file picker. Try again.":
    "Dosya seçici açılamadı. Tekrar deneyin.",
  "Testing audio…": "Ses test ediliyor…",
  "Transcription test succeeded": "Transkripsiyon testi başarılı",
  Language: "Dil",
  "Not reported": "Bildirilmedi",
  Segments: "Bölümler",
  "Timed words": "Zamanlı kelimeler",
  "Generated subtitle layout": "Oluşturulan altyazı düzeni",
  "Control how generated transcripts are grouped into subtitle cues and wrapped into lines.":
    "Oluşturulan transkripsiyonların altyazı satırlarına nasıl gruplanacağını ve bölüneceğini ayarlayın.",
  "Subtitle break style": "Altyazı bölme stili",
  "Speech pauses groups words naturally at pauses and punctuation. Word count splits strictly by word limit. Provider segments keeps the provider's original cues.":
    "Konuşma duraklamaları kelimeleri duraklama ve noktalama işaretlerinde doğal biçimde gruplar. Kelime sayısı kelime sınırına göre böler. Sağlayıcı bölümleri orijinal blokları korur.",
  "Speech pauses": "Konuşma duraklamaları",
  "Word count": "Kelime sayısı",
  "Provider segments": "Sağlayıcı bölümleri",
  "Words per subtitle cue": "Altyazı başına kelime",
  "Maximum number of words in each subtitle cue (1–40).":
    "Her altyazı bloğundaki en fazla kelime sayısı (1–40).",
  "Maximum words per line": "Satır başına en fazla kelime",
  "Wrap cues onto a second line after this many words (0–40). Set to 0 to disable line wrapping.":
    "Bu kadar kelimeden sonra ikinci satıra kaydırır (0–40). Satır kaydırmayı kapatmak için 0 yapın.",
  "Audio & delivery": "Ses ve teslimat",
  "Advanced audio splitting, upload format, concurrency, and timeout settings for Stage 2 video transcription.":
    "Ses bölme, yükleme biçimi, eşzamanlılık ve zaman aşımı için gelişmiş ayarlar.",
  "Advanced audio and delivery options": "Gelişmiş ses ve teslimat seçenekleri",
  "Delivery mode, MP3/FLAC format per route profile, chunk duration, parallel requests, upload size limit, and timeout.":
    "Teslimat modu, rota profiline göre MP3/FLAC biçimi, parça süresi, paralel istekler, yükleme sınırı ve zaman aşımı.",
  "Subtitle delivery mode": "Altyazı teslimat modu",
  "Progressive shows subtitles chunk by chunk as they finish. Complete waits until the entire video is transcribed.":
    "Aşamalı, altyazıları tamamlandıkça parça parça gösterir. Tamamlanmış, tüm videonun transkripsiyonu bitene kadar bekler.",
  Progressive: "Aşamalı",
  Complete: "Tamamlanmış",
  "Audio format for this route": "Bu rota için ses biçimi",
  "Saved independently for the current provider, endpoint, mode, model, and pin combination. Default is MP3.":
    "Geçerli sağlayıcı, uç nokta, mod, model ve sabitleme bileşimi için ayrı kaydedilir. Varsayılan MP3'tür.",
  "({count} custom route profile(s) saved)": "({count} özel rota profili kaydedildi)",
  "Audio upload mode": "Ses yükleme modu",
  "Split into chunks is safer for long videos and enables progressive subtitles. Whole audio sends a single request when within the size limit.":
    "Parçalara bölme uzun videolar için daha güvenlidir ve aşamalı altyazıları etkinleştirir. Tüm ses, boyut sınırı içindeyken tek bir istek gönderir.",
  Chunks: "Parçalar",
  "Whole audio": "Tüm ses",
  "Chunk duration (seconds)": "Parça süresi (saniye)",
  "Length of each audio part when sending in chunks (5–1200 seconds).":
    "Parçalar halinde gönderirken her ses bölümünün süresi (5–1200 saniye).",
  "Parallel requests": "Paralel istekler",
  "Number of audio chunks transcribed at the same time (1–3). Keep at 1 to avoid rate limits.":
    "Aynı anda transkribe edilen ses parçası sayısı (1–3). Hız sınırlarından kaçınmak için 1'de tutun.",
  "Maximum upload size (MB)": "Maksimum yükleme boyutu (MB)",
  "Hard limit per uploaded audio part (1–100 MB).":
    "Yüklenen her ses parçası için kesin sınır (1–100 MB).",
  "Request timeout (seconds)": "İstek zaman aşımı (saniye)",
  "Maximum time to wait for a single transcription request (10–600 seconds). Harbor never retries automatically.":
    "Tek bir transkripsiyon isteği için en fazla bekleme süresi (10–600 saniye). Harbor asla otomatik yeniden denemez.",
  "Maximum time to wait for a single transcription request (10–600 seconds). Timeouts are never retried automatically.":
    "Tek bir transkripsiyon isteği için en fazla bekleme süresi (10–600 saniye). Zaman aşımları asla otomatik yeniden denenmez.",
  "Auto-retry on rate limit (HTTP 429)": "Hız sınırında otomatik yeniden dene (HTTP 429)",
  "Automatically wait and retry only when the provider replies with HTTP 429 (rate limit). Never retries auth errors, timeouts, or network failures.":
    "Yalnızca sağlayıcı HTTP 429 (hız sınırı) yanıtı verdiğinde bekler ve otomatik yeniden dener. Kimlik doğrulama hatalarını, zaman aşımlarını veya ağ arızalarını asla yeniden denemez.",
  "Retry delay (seconds)": "Yeniden deneme gecikmesi (saniye)",
  "Default wait before retrying after HTTP 429 when the provider does not send a Retry-After time (5–300 seconds). Waits over 5 minutes stop immediately and keep partial progress.":
    "Sağlayıcı Retry-After süresi göndermediğinde HTTP 429 sonrası varsayılan bekleme (5–300 saniye). 5 dakikayı aşan beklemeler hemen durur ve kısmi ilerlemeyi korur.",
  "Max retries per part": "Parça başına maks. deneme",
  "Maximum automatic retries per audio part on HTTP 429 before stopping and saving partial progress (1–10).":
    "Durdurup kısmi ilerlemeyi kaydetmeden önce HTTP 429 durumunda ses parçası başına en fazla otomatik deneme sayısı (1–10).",
  "Save folder & cache": "Kayıt klasörü ve önbellek",
  "Choose where generated subtitle files and reusable transcription cache are stored. Keeping the cache inside your save folder lets Google Drive Desktop or OneDrive sync it across computers.":
    "Oluşturulan altyazı dosyalarının ve yeniden kullanılabilir transkripsiyon önbelleğinin nerede saklanacağını seçin. Önbelleği kayıt klasöründe tutmak Google Drive Desktop veya OneDrive ile bilgisayarlar arasında eşitlemenizi sağlar.",
  "Subtitle save folder": "Altyazı kayıt klasörü",
  "Harbor app data folder": "Harbor uygulama veri klasörü",
  "Store reusable cache in save folder": "Yeniden kullanılabilir önbelleği kayıt klasöründe tut",
  "Save the reusable AI transcription cache inside the folder above so cloud tools like Google Drive Desktop or OneDrive can sync it automatically.":
    "Yeniden kullanılabilir yapay zeka transkripsiyon önbelleğini yukarıdaki klasör içinde saklayarak Google Drive Desktop veya OneDrive'ın otomatik eşitlemesini sağlar.",
  "Export subtitle format": "Dışa aktarma altyazı biçimi",
  "File format used when saving generated subtitles to disk.":
    "Oluşturulan altyazılar diske kaydedilirken kullanılan dosya biçimi.",
  "Auto-save generated subtitles": "Oluşturulan altyazıları otomatik kaydet",
  "Automatically write finished subtitles into the save folder above.":
    "Tamamlanan altyazıları yukarıdaki kayıt klasörüne otomatik olarak yazar.",
  "Enable transcription cache": "Transkripsiyon önbelleğini etkinleştir",
  "Reuse previous transcriptions for the same video and model so you do not pay twice for the same audio.":
    "Aynı ses için iki kez ödeme yapmamanız adına aynı video ve model için önceki transkripsiyonları yeniden kullanır.",
  "Cache status": "Önbellek durumu",
  "Default internal cache folder": "Varsayılan dahili önbellek klasörü",
  "Reading cache status…": "Önbellek durumu okunuyor…",
  "Cache is empty · 0 B": "Önbellek boş · 0 B",
  "{complete} complete, {partial} resumable · {size}":
    "{complete} tamamlanmış, {partial} devam ettirilebilir · {size}",
  "{complete} cached subtitle(s) · {size}": "Önbellekte {complete} altyazı · {size}",
  "Clear cache": "Önbelleği temizle",
  "Clear AI subtitle cache?": "Yapay zeka altyazı önbelleği temizlensin mi?",
  "This removes all cached complete and resumable AI transcriptions inside the cache folder.":
    "Bu işlem önbellek klasöründeki tüm tamamlanmış ve devam ettirilebilir yapay zeka transkripsiyonlarını siler.",
  "Exported .srt and .vtt files already saved in your subtitle save folder will not be deleted.":
    "Altyazı kayıt klasörünüze zaten kaydedilmiş dışa aktarılan .srt ve .vtt dosyaları silinmez.",
  "Clearing…": "Temizleniyor…",
  "Could not clear the AI subtitle cache.": "Yapay zeka altyazı önbelleği temizlenemedi.",
  "Prefer cached AI subtitles on load": "Yüklerken önbellekteki yapay zeka altyazılarını tercih et",
  "Automatically load and select a complete cached AI subtitle matching the exact video release and active audio track at zero API cost.":
    "Tam video sürümü ve etkin ses parçasıyla eşleşen tamamlanmış önbellekli yapay zeka altyazısını sıfır API maliyetiyle otomatik yükler ve seçer.",
  "AI Subtitles": "Yapay Zeka Altyazıları",
  "Generate AI subtitles": "Yapay zeka altyazısı oluştur",
  "Resume AI generation": "Yapay zeka oluşturmayı sürdür",
  "Resume AI generation ({done}/{total})": "Yapay zeka oluşturmayı sürdür ({done}/{total})",
  Regenerate: "Yeniden oluştur",
  "Unavailable for live streams": "Canlı yayınlar için kullanılamaz",
  "Set your {provider} API key in Settings → Languages → Subtitle generation.":
    "Settings → Languages → Subtitle generation bölümünden {provider} API anahtarınızı ayarlayın.",
  "Extracting audio…": "Ses çıkarılıyor…",
  "Resuming ({done}/{total})…": "Sürdürülüyor ({done}/{total})…",
  "Transcribing part {current}/{total} ({percent}%)…":
    "Bölüm {current}/{total} transkribe ediliyor ({percent}%)…",
  "Rate limited — retrying part {current}/{total} in {seconds}s…":
    "Hız sınırı — bölüm {current}/{total} {seconds} sn içinde yeniden deneniyor…",
  "Rate limited — retrying in {seconds}s…":
    "Hız sınırı — {seconds} sn içinde yeniden deneniyor…",
  "Formatting subtitles…": "Altyazılar biçimlendiriliyor…",
  "Other release · Auto-Sync recommended": "Farklı sürüm · Auto-Sync önerilir",
  "AI · {percent}%": "YZ · %{percent}",
  "Enable automatic AI subtitle generation?":
    "Otomatik yapay zeka altyazı oluşturma etkinleştirilsin mi?",
  "This setting can send audio to your configured API provider automatically when videos start playing.":
    "Bu ayar, videolar oynatılmaya başladığında sesinizi yapılandırılan API sağlayıcınıza otomatik gönderebilir.",
  "Enable automatic mode": "Otomatik modu etkinleştir",
  "In Always mode, Harbor will request AI transcription even when subtitles already exist, which consumes API credits on every eligible video.":
    "Her zaman modunda Harbor, altyazılar zaten mevcut olsa bile yapay zeka transkripsiyonu ister ve her uygun videoda API kredisi harcar.",
  "In When missing mode, Harbor will request AI transcription whenever no matching subtitle is found, which consumes API credits automatically.":
    "Eksik olduğunda modunda Harbor, eşleşen altyazı bulunamadığında yapay zeka transkripsiyonu ister ve otomatik olarak API kredisi harcar.",
  "Tip: You can keep the maximum video length limit enabled or leave Automatic generation set to Off to generate subtitles manually.":
    "İpucu: Altyazıları elle oluşturmak için maksimum video süresi sınırını etkin tutabilir veya Otomatik oluşturmayı Kapalı bırakabilirsiniz.",
  "AI subtitles": "Yapay zeka altyazıları",
  "AI Extracting…": "YZ Çıkarılıyor…",
  "AI Resuming {done}/{total}": "YZ Sürdürülüyor {done}/{total}",
  "AI {percent}% ({done}/{total})": "YZ %{percent} ({done}/{total})",
  "AI {percent}%": "YZ %{percent}",
  "AI Retry {seconds}s": "YZ Yeniden dene {seconds}s",
  "AI Formatting…": "YZ Biçimlendiriliyor…",
  "AI subtitles ready": "Yapay zeka altyazıları hazır",
  "AI subtitles failed": "Yapay zeka altyazıları başarısız",
  "AI subtitles ({percent}%) — click for options":
    "Yapay zeka altyazıları (%{percent}) — seçenekler için tıklayın",
  "AI subtitles: On (right-click for options)":
    "Yapay zeka altyazıları: Açık (seçenekler için sağ tıklayın)",
  "AI subtitles: Off (click to enable)":
    "Yapay zeka altyazıları: Kapalı (etkinleştirmek için tıklayın)",
  "Resume AI subtitles (right-click for options)":
    "Yapay zeka altyazılarını sürdür (seçenekler için sağ tıklayın)",
  "Generate AI subtitles (right-click for options)":
    "Yapay zeka altyazısı oluştur (seçenekler için sağ tıklayın)",
  "Turn AI subtitles off": "Yapay zeka altyazılarını kapat",
  "Turn AI subtitles on": "Yapay zeka altyazılarını aç",
  "Cancel generation": "Oluşturmayı iptal et",
  "Regenerate from scratch": "Sıfırdan yeniden oluştur",
  "Open save folder": "Kayıt klasörünü aç",
  "Subtitle generation settings": "Altyazı oluşturma ayarları",
  "Part {current}/{total}": "Bölüm {current}/{total}",
  "Generate / toggle AI subtitles": "Yapay zeka altyazısı oluştur / aç-kapat",
  "Start AI subtitle generation (or resume partial progress), or toggle the ready AI subtitle on and off.":
    "Yapay zeka altyazı oluşturmayı başlatır (veya kısmi ilerlemeyi sürdürür) ya da hazır yapay zeka altyazısını açıp kapatır.",
  "Regenerate AI subtitles": "Yapay zeka altyazılarını yeniden oluştur",
  "Generate AI subtitles from scratch for the current video, ignoring cached results.":
    "Önbellekteki sonuçları yok sayarak geçerli video için sıfırdan yapay zeka altyazısı oluşturur.",
  "AI subtitle generation is disabled or unavailable here.":
    "Yapay zeka altyazı oluşturma burada devre dışı veya kullanılamıyor.",
  Generating: "Oluşturuluyor",
  "Rate limited": "Hız sınırı",
  "Progress indicator style": "İlerleme göstergesi stili",
  "Choose between the compact floating pill or a minimal icon-and-text label over the video.":
    "Video üzerinde kompakt yüzen hap veya sade simge ve metin etiketi arasında seçim yapın.",
  "Compact pill": "Kompakt hap",
  "Minimal (icon & text only)": "Minimal (yalnızca simge ve metin)",
  "Progress indicator visibility": "İlerleme göstergesi görünürlüğü",
  "Control when the on-screen progress indicator appears during subtitle generation.":
    "Altyazı oluşturma sırasında ekrandaki ilerleme göstergesinin ne zaman görüneceğini kontrol edin.",
  "Always while generating": "Oluşturulurken her zaman",
  "Only with player controls": "Yalnızca oynatıcı kontrolleriyle",
  Hidden: "Gizli",
  "Progress indicator opacity": "İlerleme göstergesi opaklığı",
  "Adjust transparency of the on-screen progress indicator (25%–100%).":
    "Ekrandaki ilerleme göstergesinin saydamlığını ayarlayın (%25–%100).",
  "Prioritize current playback position": "Geçerli oynatma konumuna öncelik ver",
  "When generating or resuming mid-video, transcribe from your current playback position to the end first, then automatically fill in any earlier missing parts.":
    "Videonun ortasında oluştururken veya sürdürürken önce geçerli konumdan sona kadar transkribe eder, ardından eksik önceki bölümleri otomatik olarak doldurur.",
  Automation: "Otomasyon",
  "Automation rule for this title": "Bu başlık için otomasyon kuralı",
  "Follow global default": "Genel varsayılanı izle",
  "Always auto-generate": "Her zaman otomatik oluştur",
  "Auto-generate if missing": "Eksikse otomatik oluştur",
  "Never auto-generate": "Asla otomatik oluşturma",
  "Auto-generate for this session": "Bu oturum için otomatik oluştur",
  "Auto: Always (series rule)": "Oto: Her zaman (dizi kuralı)",
  "Auto: When missing (series rule)": "Oto: Eksikse (dizi kuralı)",
  "Auto: Never (series rule)": "Oto: Asla (dizi kuralı)",
  "Auto: Always (global)": "Oto: Her zaman (genel)",
  "Auto: When missing (global)": "Oto: Eksikse (genel)",
  "Auto: On for this session": "Oto: Bu oturum için açık",
  "Auto-AI skipped (subtitle available)": "Oto-YZ atlandı (altyazı mevcut)",
  "Auto-AI paused (long video)": "Oto-YZ duraklatıldı (uzun video)",
  "Long video ({minutes} min)": "Uzun video ({minutes} dk)",
  "Automatic AI subtitle generation paused to protect your API credits.":
    "API kredinizi korumak için otomatik yapay zeka altyazı oluşturma duraklatıldı.",
  "Generate now": "Şimdi oluştur",
  "Not now": "Şimdi değil",
  "Saved override": "Kayıtlı kural",
  "Mode for {title}": "{title} için mod",
  Never: "Asla",
  "Auto-generate": "Otomatik oluştur",
  "Auto-generate AI subtitles": "Yapay zeka altyazılarını otomatik oluştur",
  "Automatic modes spend API credits. Manage API keys in desktop Settings.":
    "Otomatik modlar API kredisi harcar. API anahtarlarını masaüstü Ayarlar'dan yönetin.",
  "You can bind extra player actions (such as Generate / toggle AI subtitles and Regenerate AI subtitles) or button combinations under Hotkeys.":
    "Hotkeys altından ek oynatıcı eylemleri (Yapay zeka altyazısı oluştur / aç-kapat ve Yapay zeka altyazılarını yeniden oluştur gibi) veya düğme kombinasyonları atayabilirsiniz.",
  "Could not open that folder. Check that the folder exists.":
    "Bu klasör açılamadı. Klasörün mevcut olduğunu kontrol edin.",
};

export default aiSubtitles;
