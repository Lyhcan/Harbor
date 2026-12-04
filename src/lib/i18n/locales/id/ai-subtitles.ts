// Native AI subtitle generation settings.
const aiSubtitles: Record<string, string> = {
  Generation: "Pembuatan",
  "Subtitle generation": "Pembuatan subtitle",
  "Native AI subtitle generation runs in the Harbor desktop app on Windows, macOS, and Linux.":
    "Pembuatan subtitle AI bawaan berjalan di aplikasi desktop Harbor pada Windows, macOS, dan Linux.",
  "Open Harbor on a desktop computer to configure transcription providers, test audio clips, and manage your subtitle save folder.":
    "Buka Harbor di komputer desktop untuk mengatur penyedia transkripsi, menguji klip audio, dan mengelola folder penyimpanan subtitle.",
  "Generate synchronized subtitles natively using your own transcription API provider. API keys are stored separately in Harbor's local secure vault.":
    "Buat subtitle tersinkron secara bawaan menggunakan penyedia API transkripsi Anda sendiri. Kunci API disimpan terpisah di brankas lokal Harbor yang aman.",
  "Enable AI subtitle generation": "Aktifkan pembuatan subtitle AI",
  "Turns on Harbor's built-in AI subtitle generation settings and prepares the feature for playback.":
    "Mengaktifkan pengaturan pembuatan subtitle AI bawaan Harbor dan menyiapkan fitur untuk pemutaran.",
  "Show AI subtitles button in player": "Tampilkan tombol subtitle AI di pemutar",
  "Display a quick button in the player bar to generate subtitles on demand (activates in the player integration stage).":
    "Menampilkan tombol cepat di bilah pemutar untuk membuat subtitle sesuai permintaan.",
  "Activate generated subtitle track automatically":
    "Aktifkan trek subtitle yang dihasilkan secara otomatis",
  "Select the newly generated subtitle track automatically as soon as it is ready.":
    "Memilih trek subtitle yang baru dibuat secara otomatis segera setelah siap.",
  "Automatic generation": "Pembuatan otomatis",
  "Choose whether Harbor should start generating subtitles automatically when playback begins. Automatic modes send audio to your API provider and use API credits.":
    "Pilih apakah Harbor harus mulai membuat subtitle secara otomatis saat pemutaran dimulai. Mode otomatis mengirim audio ke penyedia API Anda dan menggunakan kredit API.",
  Off: "Mati",
  "When missing": "Jika tidak ada",
  Always: "Selalu",
  "Start delay (seconds)": "Jeda awal (detik)",
  "Wait this many seconds after playback starts before automatic generation triggers (0–60 seconds).":
    "Menunggu sekian detik setelah pemutaran dimulai sebelum pembuatan otomatis berjalan (0–60 detik).",
  "Maximum video length (minutes)": "Durasi video maksimum (menit)",
  "Skip automatic generation for videos longer than this limit to avoid unexpected API costs. Set to 0 for no limit (0–600 minutes).":
    "Lewati pembuatan otomatis untuk video yang lebih panjang dari batas ini agar tidak terjadi biaya API tak terduga. Atur ke 0 untuk tanpa batas (0–600 menit).",
  "Per-series overrides": "Aturan per seri",
  "Saved series-specific rules override the global automatic generation setting.":
    "Aturan khusus seri yang tersimpan menggantikan pengaturan pembuatan otomatis global.",
  "No per-series overrides saved yet.": "Belum ada aturan per seri yang disimpan.",
  Mode: "Mode",
  inherit: "ikuti global",
  always: "selalu",
  missing: "jika tidak ada",
  never: "tidak pernah",
  "Remove override": "Hapus aturan",
  "AI transcription provider": "Penyedia transkripsi AI",
  "Configure your transcription service, model, and optional hints. Harbor validates every setting before sending any audio and never retries or switches providers silently.":
    "Atur layanan transkripsi, model, dan petunjuk opsional. Harbor memvalidasi setiap pengaturan sebelum mengirim audio dan tidak pernah mencoba ulang atau mengganti penyedia secara diam-diam.",
  "Transcription provider": "Penyedia transkripsi",
  "Each provider keeps its own separate API key in Harbor's secure vault so switching providers never overwrites another key.":
    "Setiap penyedia menyimpan kunci API-nya sendiri di brankas aman Harbor sehingga berpindah penyedia tidak pernah menimpa kunci lain.",
  "Custom API": "API Kustom",
  "OpenRouter API key": "Kunci API OpenRouter",
  "Groq API key": "Kunci API Groq",
  "DeepInfra API key": "Kunci API DeepInfra",
  "Custom API key": "Kunci API Kustom",
  "Paste your DeepInfra API key": "Tempel kunci API DeepInfra Anda",
  "Paste your API key (optional on localhost)": "Tempel kunci API Anda (opsional di localhost)",
  "OpenRouter keys": "Kunci OpenRouter",
  "Groq Console": "Konsol Groq",
  "DeepInfra API keys": "Kunci API DeepInfra",
  "Saved only in Harbor's local secure vault (secrets.json), never in settings.json, browser storage, or backups.":
    "Hanya disimpan di brankas aman lokal Harbor (secrets.json), tidak pernah di settings.json, penyimpanan browser, atau cadangan.",
  "Could not save the API key to Harbor's secure vault.":
    "Tidak dapat menyimpan kunci API ke brankas aman Harbor.",
  "API base URL": "URL dasar API",
  "HTTPS endpoint, or http://127.0.0.1 / http://localhost for a local server (for example https://api.example.com/v1).":
    "Endpoint HTTPS, atau http://127.0.0.1 / http://localhost untuk server lokal (misalnya https://api.example.com/v1).",
  "OpenRouter API mode": "Mode API OpenRouter",
  "Audio Transcriptions uses Whisper-compatible endpoints. Chat Completions sends base64 audio to multimodal chat models and supports strict provider pinning.":
    "Audio Transcriptions memakai endpoint yang kompatibel dengan Whisper. Chat Completions mengirim audio base64 ke model chat multimodal dan mendukung penguncian penyedia ketat.",
  "Custom API mode": "Mode API Kustom",
  "Use Audio Transcriptions for OpenAI-compatible /audio/transcriptions endpoints, or Chat Completions for audio-capable chat models.":
    "Gunakan Audio Transcriptions untuk endpoint /audio/transcriptions yang kompatibel dengan OpenAI, atau Chat Completions untuk model chat yang mendukung audio.",
  "Audio Transcriptions": "Transkripsi Audio",
  "Chat Completions": "Chat Completions",
  "Transcription model": "Model transkripsi",
  "Enter a Groq model ID without the openai/ prefix, such as whisper-large-v3-turbo.":
    "Masukkan ID model Groq tanpa awalan openai/, seperti whisper-large-v3-turbo.",
  "Enter a DeepInfra model ID in org/model format, such as openai/whisper-large-v3-turbo.":
    "Masukkan ID model DeepInfra dalam format org/model, seperti openai/whisper-large-v3-turbo.",
  "Enter a model ID or click Fetch models to browse compatible models.":
    "Masukkan ID model atau klik Ambil model untuk menelusuri model yang kompatibel.",
  "Fetch models": "Ambil model",
  "Fetching models…": "Mengambil model…",
  "Choose a discovered model": "Pilih model yang ditemukan",
  "Select a fetched model…": "Pilih model yang diambil…",
  "Found {count} compatible models.": "Ditemukan {count} model yang kompatibel.",
  "No compatible models were returned. You can still enter a model ID manually.":
    "Tidak ada model kompatibel yang dikembalikan. Anda masih dapat memasukkan ID model secara manual.",
  "Pin provider (optional)": "Kunci penyedia (opsional)",
  "Restrict OpenRouter Chat Completions to a specific upstream provider slug (for example deepinfra or google-vertex). Leave empty for default routing.":
    "Batasi OpenRouter Chat Completions ke slug penyedia upstream tertentu (misalnya deepinfra atau google-vertex). Kosongkan untuk perutean bawaan.",
  "Optional upstream provider slug sent in the provider field when supported by your endpoint.":
    "Slug penyedia upstream opsional yang dikirim di kolom provider bila didukung endpoint Anda.",
  "Strict mode (never fall back)": "Mode ketat (tanpa cadangan)",
  "Requires Chat Completions and a pinned provider (or model:provider shorthand). Blocks requests instead of letting OpenRouter fall back to another provider.":
    "Memerlukan Chat Completions dan penyedia yang dikunci (atau format model:provider). Memblokir permintaan alih-alih membiarkan OpenRouter berpindah ke penyedia lain.",
  "Response format": "Format respons",
  "verbose_json returns real segment and word timestamps. Plain json is accepted only if the provider includes timestamps.":
    "verbose_json mengembalikan stempel waktu segmen dan kata asli. json biasa hanya diterima jika penyedia menyertakan stempel waktu.",
  "Word-level timestamps": "Stempel waktu per kata",
  "Request word timing in addition to segment timing for cleaner speech-based subtitle breaks.":
    "Meminta waktu per kata selain waktu segmen untuk pemotongan subtitle berbasis ucapan yang lebih rapi.",
  "Endpoint supports /audio/translations": "Endpoint mendukung /audio/translations",
  "Enable only if your custom server implements the OpenAI /audio/translations endpoint.":
    "Aktifkan hanya jika server kustom Anda menerapkan endpoint OpenAI /audio/translations.",
  "Translate speech to English": "Terjemahkan ucapan ke bahasa Inggris",
  "Send audio to /audio/translations instead of /audio/transcriptions.":
    "Mengirim audio ke /audio/translations alih-alih /audio/transcriptions.",
  "Spoken language (optional)": "Bahasa lisan (opsional)",
  "Base ISO code without region (for example en, ja, pt). Leave empty to auto-detect.":
    "Kode ISO dasar tanpa wilayah (misalnya en, ja, id). Kosongkan untuk deteksi otomatis.",
  "ISO language code (for example en, ja, pt-BR). Leave empty to auto-detect.":
    "Kode bahasa ISO (misalnya en, ja, id). Kosongkan untuk deteksi otomatis.",
  "Auto-detect": "Deteksi otomatis",
  "Vocabulary prompt (optional)": "Petunjuk kosakata (opsional)",
  "Proper nouns, character names, or terminology hints sent to the model ({used}/{max} characters).":
    "Nama diri, nama karakter, atau istilah khusus yang dikirim ke model ({used}/{max} karakter).",
  "Optional names, places, or domain terms…": "Nama, tempat, atau istilah opsional…",
  "Extra headers (JSON, X-* only)": "Header tambahan (JSON, hanya X-*)",
  "Optional JSON object with custom X-* headers (single-line, max 1024 chars). Authorization, Host, and Cookie are always blocked.":
    "Objek JSON opsional dengan header X-* kustom (satu baris, maks 1024 karakter). Authorization, Host, dan Cookie selalu diblokir.",
  "Test with audio file": "Uji dengan file audio",
  "Pick a short local audio clip (up to 2 MB) to verify your provider, key, model, and real timestamp output before using it on videos.":
    "Pilih klip audio lokal pendek (maks 2 MB) untuk memverifikasi penyedia, kunci, model, dan stempel waktu asli sebelum dipakai pada video.",
  "Choose a short audio file (max 2 MB)": "Pilih file audio pendek (maks 2 MB)",
  "Could not open the file picker. Try again.":
    "Tidak dapat membuka pemilih file. Coba lagi.",
  "Testing audio…": "Menguji audio…",
  "Transcription test succeeded": "Uji transkripsi berhasil",
  Language: "Bahasa",
  "Not reported": "Tidak dilaporkan",
  Segments: "Segmen",
  "Timed words": "Kata berstempel waktu",
  "Generated subtitle layout": "Tata letak subtitle hasil pembuatan",
  "Control how generated transcripts are grouped into subtitle cues and wrapped into lines.":
    "Atur bagaimana transkrip yang dihasilkan dikelompokkan menjadi baris subtitle.",
  "Subtitle break style": "Gaya pemisahan subtitle",
  "Speech pauses groups words naturally at pauses and punctuation. Word count splits strictly by word limit. Provider segments keeps the provider's original cues.":
    "Jeda ucapan mengelompokkan kata secara alami di jeda dan tanda baca. Jumlah kata memotong tepat sesuai batas kata. Segmen penyedia mempertahankan potongan asli penyedia.",
  "Speech pauses": "Jeda ucapan",
  "Word count": "Jumlah kata",
  "Provider segments": "Segmen penyedia",
  "Words per subtitle cue": "Kata per subtitle",
  "Maximum number of words in each subtitle cue (1–40).":
    "Jumlah kata maksimum dalam setiap subtitle (1–40).",
  "Maximum words per line": "Maksimum kata per baris",
  "Wrap cues onto a second line after this many words (0–40). Set to 0 to disable line wrapping.":
    "Pindahkan ke baris kedua setelah sekian kata (0–40). Atur ke 0 untuk menonaktifkan pemisahan baris.",
  "Audio & delivery": "Audio & pengiriman",
  "Advanced audio splitting, upload format, concurrency, and timeout settings for Stage 2 video transcription.":
    "Pengaturan lanjutan pembagian audio, format unggahan, paralelisme, dan batas waktu.",
  "Advanced audio and delivery options": "Opsi lanjutan audio dan pengiriman",
  "Delivery mode, MP3/FLAC format per route profile, chunk duration, parallel requests, upload size limit, and timeout.":
    "Mode pengiriman, format MP3/FLAC per profil rute, durasi bagian, permintaan paralel, batas unggahan, dan batas waktu.",
  "Subtitle delivery mode": "Mode pengiriman subtitle",
  "Progressive shows subtitles chunk by chunk as they finish. Complete waits until the entire video is transcribed.":
    "Progresif menampilkan subtitle bagian demi bagian saat selesai. Lengkap menunggu hingga seluruh video selesai ditranskripsi.",
  Progressive: "Progresif",
  Complete: "Lengkap",
  "Audio format for this route": "Format audio untuk rute ini",
  "Saved independently for the current provider, endpoint, mode, model, and pin combination. Default is MP3.":
    "Disimpan terpisah untuk kombinasi penyedia, endpoint, mode, model, dan kunci saat ini. Bawaan adalah MP3.",
  "({count} custom route profile(s) saved)": "({count} profil rute kustom tersimpan)",
  "Audio upload mode": "Mode unggah audio",
  "Split into chunks is safer for long videos and enables progressive subtitles. Whole audio sends a single request when within the size limit.":
    "Bagi menjadi bagian lebih aman untuk video panjang dan mengaktifkan subtitle progresif. Audio utuh mengirim satu permintaan jika sesuai batas ukuran.",
  Chunks: "Bagian",
  "Whole audio": "Audio utuh",
  "Chunk duration (seconds)": "Durasi bagian (detik)",
  "Length of each audio part when sending in chunks (5–1200 seconds).":
    "Panjang setiap bagian audio saat dikirim per bagian (5–1200 detik).",
  "Parallel requests": "Permintaan paralel",
  "Number of audio chunks transcribed at the same time (1–3). Keep at 1 to avoid rate limits.":
    "Jumlah bagian audio yang ditranskripsi bersamaan (1–3). Biarkan di 1 untuk menghindari batas laju.",
  "Maximum upload size (MB)": "Ukuran unggahan maksimum (MB)",
  "Hard limit per uploaded audio part (1–100 MB).":
    "Batas ketat per bagian audio yang diunggah (1–100 MB).",
  "Request timeout (seconds)": "Batas waktu permintaan (detik)",
  "Maximum time to wait for a single transcription request (10–600 seconds). Harbor never retries automatically.":
    "Waktu maksimum menunggu satu permintaan transkripsi (10–600 detik). Harbor tidak pernah mencoba ulang secara otomatis.",
  "Maximum time to wait for a single transcription request (10–600 seconds). Timeouts are never retried automatically.":
    "Waktu maksimum menunggu satu permintaan transkripsi (10–600 detik). Batas waktu habis tidak pernah dicoba ulang otomatis.",
  "Auto-retry on rate limit (HTTP 429)": "Coba ulang otomatis saat batas laju (HTTP 429)",
  "Automatically wait and retry only when the provider replies with HTTP 429 (rate limit). Never retries auth errors, timeouts, or network failures.":
    "Menunggu dan mencoba ulang otomatis hanya ketika penyedia membalas HTTP 429 (batas laju). Tidak pernah mencoba ulang kesalahan autentikasi, batas waktu, atau kegagalan jaringan.",
  "Retry delay (seconds)": "Jeda coba ulang (detik)",
  "Default wait before retrying after HTTP 429 when the provider does not send a Retry-After time (5–300 seconds). Waits over 5 minutes stop immediately and keep partial progress.":
    "Tunggu bawaan sebelum mencoba ulang setelah HTTP 429 bila penyedia tidak mengirim waktu Retry-After (5–300 detik). Penantian di atas 5 menit berhenti seketika sambil menyimpan progres sebagian.",
  "Max retries per part": "Maks coba ulang per bagian",
  "Maximum automatic retries per audio part on HTTP 429 before stopping and saving partial progress (1–10).":
    "Maksimum percobaan ulang otomatis per bagian audio pada HTTP 429 sebelum berhenti dan menyimpan progres sebagian (1–10).",
  "Save folder & cache": "Folder simpan & cache",
  "Choose where generated subtitle files and reusable transcription cache are stored. Keeping the cache inside your save folder lets Google Drive Desktop or OneDrive sync it across computers.":
    "Pilih tempat menyimpan file subtitle hasil pembuatan dan cache transkripsi yang dapat dipakai ulang. Menyimpan cache di dalam folder simpan memungkinkan Google Drive Desktop atau OneDrive menyinkronkannya antar komputer.",
  "Subtitle save folder": "Folder simpan subtitle",
  "Harbor app data folder": "Folder data aplikasi Harbor",
  "Store reusable cache in save folder": "Simpan cache pakai ulang di folder simpan",
  "Save the reusable AI transcription cache inside the folder above so cloud tools like Google Drive Desktop or OneDrive can sync it automatically.":
    "Menyimpan cache transkripsi AI pakai ulang di dalam folder di atas agar Google Drive Desktop atau OneDrive dapat menyinkronkannya secara otomatis.",
  "Export subtitle format": "Format ekspor subtitle",
  "File format used when saving generated subtitles to disk.":
    "Format file yang digunakan saat menyimpan subtitle hasil pembuatan ke disk.",
  "Auto-save generated subtitles": "Simpan subtitle hasil pembuatan otomatis",
  "Automatically write finished subtitles into the save folder above.":
    "Menulis subtitle yang sudah selesai ke folder simpan di atas secara otomatis.",
  "Enable transcription cache": "Aktifkan cache transkripsi",
  "Reuse previous transcriptions for the same video and model so you do not pay twice for the same audio.":
    "Menggunakan ulang transkripsi sebelumnya untuk video dan model yang sama agar Anda tidak membayar dua kali untuk audio yang sama.",
  "Cache status": "Status cache",
  "Default internal cache folder": "Folder cache internal bawaan",
  "Reading cache status…": "Membaca status cache…",
  "Cache is empty · 0 B": "Cache kosong · 0 B",
  "{complete} complete, {partial} resumable · {size}":
    "{complete} selesai, {partial} dapat dilanjutkan · {size}",
  "{complete} cached subtitle(s) · {size}": "{complete} subtitle di cache · {size}",
  "Clear cache": "Bersihkan cache",
  "Clear AI subtitle cache?": "Bersihkan cache subtitle AI?",
  "This removes all cached complete and resumable AI transcriptions inside the cache folder.":
    "Ini menghapus semua transkripsi AI lengkap maupun yang dapat dilanjutkan di dalam folder cache.",
  "Exported .srt and .vtt files already saved in your subtitle save folder will not be deleted.":
    "File .srt dan .vtt hasil ekspor yang sudah tersimpan di folder simpan Anda tidak akan dihapus.",
  "Clearing…": "Membersihkan…",
  "Could not clear the AI subtitle cache.": "Tidak dapat membersihkan cache subtitle AI.",
  "Prefer cached AI subtitles on load": "Utamakan subtitle AI di cache saat memuat",
  "Automatically load and select a complete cached AI subtitle matching the exact video release and active audio track at zero API cost.":
    "Memuat dan memilih otomatis subtitle AI lengkap di cache yang cocok persis dengan rilis video dan trek audio aktif tanpa biaya API.",
  "AI Subtitles": "Subtitle AI",
  "Generate AI subtitles": "Buat subtitle AI",
  "Resume AI generation": "Lanjutkan pembuatan AI",
  "Resume AI generation ({done}/{total})": "Lanjutkan pembuatan AI ({done}/{total})",
  Regenerate: "Buat ulang",
  "Unavailable for live streams": "Tidak tersedia untuk siaran langsung",
  "Set your {provider} API key in Settings → Languages → Subtitle generation.":
    "Atur kunci API {provider} Anda di Settings → Languages → Subtitle generation.",
  "Extracting audio…": "Mengekstrak audio…",
  "Resuming ({done}/{total})…": "Melanjutkan ({done}/{total})…",
  "Transcribing part {current}/{total} ({percent}%)…":
    "Mentranskripsi bagian {current}/{total} ({percent}%)…",
  "Rate limited — retrying part {current}/{total} in {seconds}s…":
    "Batas laju — mencoba ulang bagian {current}/{total} dalam {seconds} dtk…",
  "Rate limited — retrying in {seconds}s…": "Batas laju — mencoba ulang dalam {seconds} dtk…",
  "Formatting subtitles…": "Memformat subtitle…",
  "Other release · Auto-Sync recommended": "Rilis lain · Auto-Sync disarankan",
  "AI · {percent}%": "AI · {percent}%",
  "Enable automatic AI subtitle generation?": "Aktifkan pembuatan subtitle AI otomatis?",
  "This setting can send audio to your configured API provider automatically when videos start playing.":
    "Pengaturan ini dapat mengirim audio ke penyedia API Anda secara otomatis saat video mulai diputar.",
  "Enable automatic mode": "Aktifkan mode otomatis",
  "In Always mode, Harbor will request AI transcription even when subtitles already exist, which consumes API credits on every eligible video.":
    "Dalam mode Selalu, Harbor akan meminta transkripsi AI meskipun subtitle sudah ada, yang memakai kredit API pada setiap video yang memenuhi syarat.",
  "In When missing mode, Harbor will request AI transcription whenever no matching subtitle is found, which consumes API credits automatically.":
    "Dalam mode Jika tidak ada, Harbor akan meminta transkripsi AI setiap kali tidak ditemukan subtitle yang cocok, yang memakai kredit API secara otomatis.",
  "Tip: You can keep the maximum video length limit enabled or leave Automatic generation set to Off to generate subtitles manually.":
    "Tips: Anda dapat tetap mengaktifkan batas durasi video maksimum atau membiarkan Pembuatan otomatis Mati untuk membuat subtitle secara manual.",
  "AI subtitles": "Subtitle AI",
  "AI Extracting…": "AI Mengekstrak…",
  "AI Resuming {done}/{total}": "AI Melanjutkan {done}/{total}",
  "AI {percent}% ({done}/{total})": "AI {percent}% ({done}/{total})",
  "AI {percent}%": "AI {percent}%",
  "AI Retry {seconds}s": "AI Coba ulang {seconds}d",
  "AI Formatting…": "AI Memformat…",
  "AI subtitles ready": "Subtitle AI siap",
  "AI subtitles failed": "Subtitle AI gagal",
  "AI subtitles ({percent}%) — click for options":
    "Subtitle AI ({percent}%) — klik untuk opsi",
  "AI subtitles: On (right-click for options)":
    "Subtitle AI: Aktif (klik kanan untuk opsi)",
  "AI subtitles: Off (click to enable)": "Subtitle AI: Mati (klik untuk mengaktifkan)",
  "Resume AI subtitles (right-click for options)":
    "Lanjutkan subtitle AI (klik kanan untuk opsi)",
  "Generate AI subtitles (right-click for options)":
    "Buat subtitle AI (klik kanan untuk opsi)",
  "Turn AI subtitles off": "Matikan subtitle AI",
  "Turn AI subtitles on": "Nyalakan subtitle AI",
  "Cancel generation": "Batalkan pembuatan",
  "Regenerate from scratch": "Buat ulang dari awal",
  "Open save folder": "Buka folder simpan",
  "Subtitle generation settings": "Pengaturan pembuatan subtitle",
  "Part {current}/{total}": "Bagian {current}/{total}",
  "Generate / toggle AI subtitles": "Buat / alihkan subtitle AI",
  "Start AI subtitle generation (or resume partial progress), or toggle the ready AI subtitle on and off.":
    "Memulai pembuatan subtitle AI (atau melanjutkan progres sebagian), atau menyalakan/mematikan subtitle AI yang sudah siap.",
  "Regenerate AI subtitles": "Buat ulang subtitle AI",
  "Generate AI subtitles from scratch for the current video, ignoring cached results.":
    "Membuat subtitle AI dari awal untuk video saat ini, mengabaikan hasil cache.",
  "AI subtitle generation is disabled or unavailable here.":
    "Pembuatan subtitle AI dinonaktifkan atau tidak tersedia di sini.",
  Generating: "Membuat",
  "Rate limited": "Batas laju tercapai",
  "Progress indicator style": "Gaya indikator progres",
  "Choose between the compact floating pill or a minimal icon-and-text label over the video.":
    "Pilih antara pil mengambang ringkas atau label ikon dan teks minimal di atas video.",
  "Compact pill": "Pil ringkas",
  "Minimal (icon & text only)": "Minimal (ikon & teks saja)",
  "Progress indicator visibility": "Visibilitas indikator progres",
  "Control when the on-screen progress indicator appears during subtitle generation.":
    "Atur kapan indikator progres di layar muncul selama pembuatan subtitle.",
  "Always while generating": "Selalu saat membuat",
  "Only with player controls": "Hanya dengan kontrol pemutar",
  Hidden: "Tersembunyi",
  "Progress indicator opacity": "Opasitas indikator progres",
  "Adjust transparency of the on-screen progress indicator (25%–100%).":
    "Atur transparansi indikator progres di layar (25%–100%).",
  "Prioritize current playback position": "Prioritaskan posisi pemutaran saat ini",
  "When generating or resuming mid-video, transcribe from your current playback position to the end first, then automatically fill in any earlier missing parts.":
    "Saat membuat atau melanjutkan di tengah video, transkripsi terlebih dahulu dari posisi pemutaran saat ini hingga akhir, lalu lengkapi bagian awal yang kurang secara otomatis.",
  Automation: "Otomatisasi",
  "Automation rule for this title": "Aturan otomatisasi untuk judul ini",
  "Follow global default": "Ikuti bawaan global",
  "Always auto-generate": "Selalu buat otomatis",
  "Auto-generate if missing": "Buat otomatis jika tidak ada",
  "Never auto-generate": "Jangan pernah buat otomatis",
  "Auto-generate for this session": "Buat otomatis untuk sesi ini",
  "Auto: Always (series rule)": "Otomatis: Selalu (aturan seri)",
  "Auto: When missing (series rule)": "Otomatis: Jika tidak ada (aturan seri)",
  "Auto: Never (series rule)": "Otomatis: Tidak pernah (aturan seri)",
  "Auto: Always (global)": "Otomatis: Selalu (global)",
  "Auto: When missing (global)": "Otomatis: Jika tidak ada (global)",
  "Auto: On for this session": "Otomatis: Aktif untuk sesi ini",
  "Auto-AI skipped (subtitle available)": "Auto-AI dilewati (subtitle tersedia)",
  "Auto-AI paused (long video)": "Auto-AI dijeda (video panjang)",
  "Long video ({minutes} min)": "Video panjang ({minutes} menit)",
  "Automatic AI subtitle generation paused to protect your API credits.":
    "Pembuatan subtitle AI otomatis dijeda untuk melindungi kredit API Anda.",
  "Generate now": "Buat sekarang",
  "Not now": "Jangan sekarang",
  "Saved override": "Aturan tersimpan",
  "Mode for {title}": "Mode untuk {title}",
  Never: "Tidak pernah",
  "Auto-generate": "Buat otomatis",
  "Auto-generate AI subtitles": "Buat subtitle AI otomatis",
  "Automatic modes spend API credits. Manage API keys in desktop Settings.":
    "Mode otomatis memakai kredit API. Kelola kunci API di Pengaturan desktop.",
  "You can bind extra player actions (such as Generate / toggle AI subtitles and Regenerate AI subtitles) or button combinations under Hotkeys.":
    "Anda dapat menetapkan tindakan pemutar tambahan (seperti Buat / alihkan subtitle AI dan Buat ulang subtitle AI) atau kombinasi tombol di Hotkeys.",
  "Could not open that folder. Check that the folder exists.":
    "Tidak dapat membuka folder tersebut. Periksa apakah folder tersebut ada.",
};

export default aiSubtitles;
