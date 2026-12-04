// Native AI subtitle generation settings.
const aiSubtitles: Record<string, string> = {
  Generation: "Tạo phụ đề",
  "Subtitle generation": "Tạo phụ đề AI",
  "Native AI subtitle generation runs in the Harbor desktop app on Windows, macOS, and Linux.":
    "Tính năng tạo phụ đề AI gốc hoạt động trong ứng dụng Harbor trên máy tính Windows, macOS và Linux.",
  "Open Harbor on a desktop computer to configure transcription providers, test audio clips, and manage your subtitle save folder.":
    "Mở Harbor trên máy tính để cấu hình nhà cung cấp chuyển giọng nói, kiểm tra đoạn âm thanh và quản lý thư mục lưu phụ đề.",
  "Generate synchronized subtitles natively using your own transcription API provider. API keys are stored separately in Harbor's local secure vault.":
    "Tạo phụ đề đồng bộ trực tiếp bằng nhà cung cấp API chuyển giọng nói của riêng bạn. Khóa API được lưu riêng trong két bảo mật cục bộ của Harbor.",
  "Enable AI subtitle generation": "Bật tạo phụ đề AI",
  "Turns on Harbor's built-in AI subtitle generation settings and prepares the feature for playback.":
    "Bật các thiết lập tạo phụ đề AI tích hợp của Harbor và chuẩn bị tính năng cho trình phát.",
  "Show AI subtitles button in player": "Hiện nút phụ đề AI trong trình phát",
  "Display a quick button in the player bar to generate subtitles on demand (activates in the player integration stage).":
    "Hiển thị nút nhanh trên thanh trình phát để tạo phụ đề theo yêu cầu.",
  "Activate generated subtitle track automatically": "Tự động kích hoạt phụ đề vừa tạo",
  "Select the newly generated subtitle track automatically as soon as it is ready.":
    "Tự động chọn rãnh phụ đề AI vừa tạo ngay khi hoàn tất.",
  "Automatic generation": "Tự động tạo",
  "Choose whether Harbor should start generating subtitles automatically when playback begins. Automatic modes send audio to your API provider and use API credits.":
    "Chọn xem Harbor có tự động tạo phụ đề khi bắt đầu phát hay không. Các chế độ tự động sẽ gửi âm thanh tới nhà cung cấp API và tiêu tốn hạn mức API.",
  Off: "Tắt",
  "When missing": "Khi thiếu phụ đề",
  Always: "Luôn luôn",
  "Start delay (seconds)": "Độ trễ bắt đầu (giây)",
  "Wait this many seconds after playback starts before automatic generation triggers (0–60 seconds).":
    "Chờ số giây này sau khi bắt đầu phát trước khi kích hoạt tạo tự động (0–60 giây).",
  "Maximum video length (minutes)": "Thời lượng video tối đa (phút)",
  "Skip automatic generation for videos longer than this limit to avoid unexpected API costs. Set to 0 for no limit (0–600 minutes).":
    "Bỏ qua tự động tạo cho video dài hơn giới hạn này để tránh chi phí API ngoài ý muốn. Đặt 0 để không giới hạn (0–600 phút).",
  "Per-series overrides": "Quy tắc theo bộ phim",
  "Saved series-specific rules override the global automatic generation setting.":
    "Các quy tắc đã lưu cho từng bộ phim sẽ ghi đè thiết lập tự động tạo chung.",
  "No per-series overrides saved yet.": "Chưa có quy tắc nào theo bộ phim được lưu.",
  Mode: "Chế độ",
  inherit: "theo mặc định chung",
  always: "luôn luôn",
  missing: "khi thiếu",
  never: "không bao giờ",
  "Remove override": "Xóa quy tắc",
  "AI transcription provider": "Nhà cung cấp chuyển giọng nói AI",
  "Configure your transcription service, model, and optional hints. Harbor validates every setting before sending any audio and never retries or switches providers silently.":
    "Cấu hình dịch vụ chuyển giọng nói, mô hình và gợi ý tùy chọn. Harbor kiểm tra mọi thiết lập trước khi gửi âm thanh và không bao giờ tự ý thử lại hoặc đổi nhà cung cấp ngầm.",
  "Transcription provider": "Nhà cung cấp chuyển giọng nói",
  "Each provider keeps its own separate API key in Harbor's secure vault so switching providers never overwrites another key.":
    "Mỗi nhà cung cấp lưu khóa API riêng trong két bảo mật của Harbor nên việc chuyển nhà cung cấp không bao giờ ghi đè khóa khác.",
  "Custom API": "API tùy chỉnh",
  "OpenRouter API key": "Khóa API OpenRouter",
  "Groq API key": "Khóa API Groq",
  "DeepInfra API key": "Khóa API DeepInfra",
  "Custom API key": "Khóa API tùy chỉnh",
  "Paste your DeepInfra API key": "Dán khóa API DeepInfra của bạn",
  "Paste your API key (optional on localhost)": "Dán khóa API (không bắt buộc trên localhost)",
  "OpenRouter keys": "Khóa OpenRouter",
  "Groq Console": "Bảng điều khiển Groq",
  "DeepInfra API keys": "Khóa API DeepInfra",
  "Saved only in Harbor's local secure vault (secrets.json), never in settings.json, browser storage, or backups.":
    "Chỉ được lưu trong két bảo mật cục bộ của Harbor (secrets.json), không bao giờ lưu trong settings.json, bộ nhớ trình duyệt hoặc bản sao lưu.",
  "Could not save the API key to Harbor's secure vault.":
    "Không thể lưu khóa API vào két bảo mật của Harbor.",
  "API base URL": "URL cơ sở của API",
  "HTTPS endpoint, or http://127.0.0.1 / http://localhost for a local server (for example https://api.example.com/v1).":
    "Điểm cuối HTTPS, hoặc http://127.0.0.1 / http://localhost cho máy chủ cục bộ (ví dụ: https://api.example.com/v1).",
  "OpenRouter API mode": "Chế độ OpenRouter API",
  "Audio Transcriptions uses Whisper-compatible endpoints. Chat Completions sends base64 audio to multimodal chat models and supports strict provider pinning.":
    "Audio Transcriptions dùng điểm cuối tương thích Whisper. Chat Completions gửi âm thanh base64 tới mô hình chat đa phương thức và hỗ trợ ghim nhà cung cấp nghiêm ngặt.",
  "Custom API mode": "Chế độ API tùy chỉnh",
  "Use Audio Transcriptions for OpenAI-compatible /audio/transcriptions endpoints, or Chat Completions for audio-capable chat models.":
    "Dùng Audio Transcriptions cho điểm cuối /audio/transcriptions tương thích OpenAI, hoặc Chat Completions cho mô hình chat hỗ trợ âm thanh.",
  "Audio Transcriptions": "Audio Transcriptions",
  "Chat Completions": "Chat Completions",
  "Transcription model": "Mô hình chuyển giọng nói",
  "Enter a Groq model ID without the openai/ prefix, such as whisper-large-v3-turbo.":
    "Nhập ID mô hình Groq không có tiền tố openai/, ví dụ whisper-large-v3-turbo.",
  "Enter a DeepInfra model ID in org/model format, such as openai/whisper-large-v3-turbo.":
    "Nhập ID mô hình DeepInfra theo dạng org/model, ví dụ openai/whisper-large-v3-turbo.",
  "Enter a model ID or click Fetch models to browse compatible models.":
    "Nhập ID mô hình hoặc nhấp Tải danh sách mô hình để duyệt các mô hình tương thích.",
  "Fetch models": "Tải danh sách mô hình",
  "Fetching models…": "Đang tải mô hình…",
  "Choose a discovered model": "Chọn mô hình tìm được",
  "Select a fetched model…": "Chọn một mô hình đã tải…",
  "Found {count} compatible models.": "Tìm thấy {count} mô hình tương thích.",
  "No compatible models were returned. You can still enter a model ID manually.":
    "Không có mô hình tương thích nào được trả về. Bạn vẫn có thể nhập ID mô hình thủ công.",
  "Pin provider (optional)": "Ghim nhà cung cấp (tùy chọn)",
  "Restrict OpenRouter Chat Completions to a specific upstream provider slug (for example deepinfra or google-vertex). Leave empty for default routing.":
    "Giới hạn OpenRouter Chat Completions vào một nhà cung cấp cụ thể (ví dụ deepinfra hoặc google-vertex). Để trống để định tuyến mặc định.",
  "Optional upstream provider slug sent in the provider field when supported by your endpoint.":
    "Slug nhà cung cấp tùy chọn được gửi trong trường provider khi điểm cuối hỗ trợ.",
  "Strict mode (never fall back)": "Chế độ nghiêm ngặt (không chuyển dự phòng)",
  "Requires Chat Completions and a pinned provider (or model:provider shorthand). Blocks requests instead of letting OpenRouter fall back to another provider.":
    "Yêu cầu Chat Completions và nhà cung cấp được ghim (hoặc cú pháp model:provider). Chặn yêu cầu thay vì để OpenRouter tự chuyển sang nhà cung cấp khác.",
  "Response format": "Định dạng phản hồi",
  "verbose_json returns real segment and word timestamps. Plain json is accepted only if the provider includes timestamps.":
    "verbose_json trả về dấu thời gian thực cho từng đoạn và từng từ. json thường chỉ được chấp nhận nếu nhà cung cấp có kèm dấu thời gian.",
  "Word-level timestamps": "Dấu thời gian từng từ",
  "Request word timing in addition to segment timing for cleaner speech-based subtitle breaks.":
    "Yêu cầu thời gian từng từ bên cạnh thời gian đoạn để ngắt câu phụ đề theo nhịp nói tự nhiên hơn.",
  "Endpoint supports /audio/translations": "Điểm cuối hỗ trợ /audio/translations",
  "Enable only if your custom server implements the OpenAI /audio/translations endpoint.":
    "Chỉ bật nếu máy chủ tùy chỉnh của bạn hỗ trợ điểm cuối OpenAI /audio/translations.",
  "Translate speech to English": "Dịch lời nói sang tiếng Anh",
  "Send audio to /audio/translations instead of /audio/transcriptions.":
    "Gửi âm thanh tới /audio/translations thay vì /audio/transcriptions.",
  "Spoken language (optional)": "Ngôn ngữ nói (tùy chọn)",
  "Base ISO code without region (for example en, ja, pt). Leave empty to auto-detect.":
    "Mã ISO cơ bản không có vùng (ví dụ: en, ja, vi). Để trống để tự nhận diện.",
  "ISO language code (for example en, ja, pt-BR). Leave empty to auto-detect.":
    "Mã ngôn ngữ ISO (ví dụ: en, ja, vi). Để trống để tự nhận diện.",
  "Auto-detect": "Tự động nhận diện",
  "Vocabulary prompt (optional)": "Gợi ý từ vựng (tùy chọn)",
  "Proper nouns, character names, or terminology hints sent to the model ({used}/{max} characters).":
    "Tên riêng, tên nhân vật hoặc thuật ngữ gửi kèm cho mô hình ({used}/{max} ký tự).",
  "Optional names, places, or domain terms…": "Tên, địa danh hoặc thuật ngữ tùy chọn…",
  "Extra headers (JSON, X-* only)": "Header bổ sung (JSON, chỉ X-*)",
  "Optional JSON object with custom X-* headers (single-line, max 1024 chars). Authorization, Host, and Cookie are always blocked.":
    "Đối tượng JSON tùy chọn chứa các header X-* (một dòng, tối đa 1024 ký tự). Authorization, Host và Cookie luôn bị chặn.",
  "Test with audio file": "Kiểm tra bằng tệp âm thanh",
  "Pick a short local audio clip (up to 2 MB) to verify your provider, key, model, and real timestamp output before using it on videos.":
    "Chọn một đoạn âm thanh ngắn trên máy (tối đa 2 MB) để xác minh nhà cung cấp, khóa API, mô hình và dấu thời gian thực trước khi dùng cho video.",
  "Choose a short audio file (max 2 MB)": "Chọn tệp âm thanh ngắn (tối đa 2 MB)",
  "Could not open the file picker. Try again.": "Không thể mở trình chọn tệp. Hãy thử lại.",
  "Testing audio…": "Đang kiểm tra âm thanh…",
  "Transcription test succeeded": "Kiểm tra chuyển giọng nói thành công",
  Language: "Ngôn ngữ",
  "Not reported": "Không báo cáo",
  Segments: "Phân đoạn",
  "Timed words": "Từ có thời gian",
  "Generated subtitle layout": "Bố cục phụ đề được tạo",
  "Control how generated transcripts are grouped into subtitle cues and wrapped into lines.":
    "Điều chỉnh cách gộp bản chép lời thành câu phụ đề và xuống dòng.",
  "Subtitle break style": "Kiểu ngắt câu phụ đề",
  "Speech pauses groups words naturally at pauses and punctuation. Word count splits strictly by word limit. Provider segments keeps the provider's original cues.":
    "Ngắt theo nhịp nói gộp từ tự nhiên tại chỗ nghỉ và dấu câu. Số lượng từ chia đúng theo giới hạn từ. Phân đoạn của nhà cung cấp giữ nguyên câu gốc từ API.",
  "Speech pauses": "Ngắt theo nhịp nói",
  "Word count": "Số lượng từ",
  "Provider segments": "Phân đoạn của nhà cung cấp",
  "Words per subtitle cue": "Số từ mỗi câu phụ đề",
  "Maximum number of words in each subtitle cue (1–40).":
    "Số từ tối đa trong mỗi câu phụ đề (1–40).",
  "Maximum words per line": "Số từ tối đa mỗi dòng",
  "Wrap cues onto a second line after this many words (0–40). Set to 0 to disable line wrapping.":
    "Xuống dòng thứ hai sau số từ này (0–40). Đặt 0 để tắt tự xuống dòng.",
  "Audio & delivery": "Âm thanh & phân phối",
  "Advanced audio splitting, upload format, concurrency, and timeout settings for Stage 2 video transcription.":
    "Cài đặt nâng cao cho việc chia đoạn âm thanh, định dạng tải lên, song song và thời gian chờ.",
  "Advanced audio and delivery options": "Tùy chọn nâng cao về âm thanh và phân phối",
  "Delivery mode, MP3/FLAC format per route profile, chunk duration, parallel requests, upload size limit, and timeout.":
    "Chế độ hiển thị, định dạng MP3/FLAC theo cấu hình tuyến, thời lượng đoạn, yêu cầu song song, giới hạn tải lên và thời gian chờ.",
  "Subtitle delivery mode": "Chế độ hiển thị phụ đề",
  "Progressive shows subtitles chunk by chunk as they finish. Complete waits until the entire video is transcribed.":
    "Từng phần hiển thị phụ đề ngay khi từng đoạn hoàn tất. Hoàn chỉnh chờ cho đến khi toàn bộ video được xử lý xong.",
  Progressive: "Từng phần",
  Complete: "Hoàn chỉnh",
  "Audio format for this route": "Định dạng âm thanh cho tuyến này",
  "Saved independently for the current provider, endpoint, mode, model, and pin combination. Default is MP3.":
    "Lưu riêng cho tổ hợp nhà cung cấp, điểm cuối, chế độ, mô hình và ghim hiện tại. Mặc định là MP3.",
  "({count} custom route profile(s) saved)": "(đã lưu {count} hồ sơ tuyến tùy chỉnh)",
  "Audio upload mode": "Chế độ tải âm thanh lên",
  "Split into chunks is safer for long videos and enables progressive subtitles. Whole audio sends a single request when within the size limit.":
    "Chia nhỏ từng đoạn an toàn hơn cho video dài và bật phụ đề từng phần. Toàn bộ âm thanh gửi một yêu cầu duy nhất nếu nằm trong giới hạn.",
  Chunks: "Chia đoạn",
  "Whole audio": "Toàn bộ âm thanh",
  "Chunk duration (seconds)": "Thời lượng mỗi đoạn (giây)",
  "Length of each audio part when sending in chunks (5–1200 seconds).":
    "Độ dài của mỗi phần âm thanh khi gửi theo đoạn (5–1200 giây).",
  "Parallel requests": "Yêu cầu song song",
  "Number of audio chunks transcribed at the same time (1–3). Keep at 1 to avoid rate limits.":
    "Số đoạn âm thanh được xử lý cùng lúc (1–3). Nên giữ ở 1 để tránh giới hạn tần suất.",
  "Maximum upload size (MB)": "Dung lượng tải lên tối đa (MB)",
  "Hard limit per uploaded audio part (1–100 MB).":
    "Giới hạn cứng cho mỗi phần âm thanh tải lên (1–100 MB).",
  "Request timeout (seconds)": "Thời gian chờ yêu cầu (giây)",
  "Maximum time to wait for a single transcription request (10–600 seconds). Harbor never retries automatically.":
    "Thời gian chờ tối đa cho một yêu cầu chuyển giọng nói (10–600 giây). Harbor không bao giờ tự thử lại.",
  "Maximum time to wait for a single transcription request (10–600 seconds). Timeouts are never retried automatically.":
    "Thời gian chờ tối đa cho một yêu cầu chuyển giọng nói (10–600 giây). Lỗi quá thời gian không bao giờ được tự thử lại.",
  "Auto-retry on rate limit (HTTP 429)": "Tự thử lại khi bị giới hạn tốc độ (HTTP 429)",
  "Automatically wait and retry only when the provider replies with HTTP 429 (rate limit). Never retries auth errors, timeouts, or network failures.":
    "Chỉ tự động chờ và thử lại khi nhà cung cấp trả về HTTP 429 (giới hạn tốc độ). Không bao giờ thử lại lỗi xác thực, quá thời gian hay lỗi mạng.",
  "Retry delay (seconds)": "Thời gian chờ thử lại (giây)",
  "Default wait before retrying after HTTP 429 when the provider does not send a Retry-After time (5–300 seconds). Waits over 5 minutes stop immediately and keep partial progress.":
    "Thời gian chờ mặc định trước khi thử lại sau HTTP 429 khi nhà cung cấp không gửi Retry-After (5–300 giây). Thời gian chờ quá 5 phút sẽ dừng ngay và giữ lại tiến độ từng phần.",
  "Max retries per part": "Số lần thử lại tối đa mỗi phần",
  "Maximum automatic retries per audio part on HTTP 429 before stopping and saving partial progress (1–10).":
    "Số lần tự động thử lại tối đa cho mỗi phần âm thanh khi gặp HTTP 429 trước khi dừng và lưu tiến độ từng phần (1–10).",
  "Save folder & cache": "Thư mục lưu & bộ nhớ đệm",
  "Choose where generated subtitle files and reusable transcription cache are stored. Keeping the cache inside your save folder lets Google Drive Desktop or OneDrive sync it across computers.":
    "Chọn nơi lưu tệp phụ đề đã tạo và bộ nhớ đệm dùng lại. Đặt bộ nhớ đệm trong thư mục lưu giúp Google Drive Desktop hoặc OneDrive đồng bộ giữa các máy tính.",
  "Subtitle save folder": "Thư mục lưu phụ đề",
  "Harbor app data folder": "Thư mục dữ liệu Harbor",
  "Store reusable cache in save folder": "Lưu bộ nhớ đệm dùng lại trong thư mục lưu",
  "Save the reusable AI transcription cache inside the folder above so cloud tools like Google Drive Desktop or OneDrive can sync it automatically.":
    "Lưu bộ nhớ đệm chuyển giọng nói AI dùng lại vào thư mục trên để Google Drive Desktop hoặc OneDrive tự động đồng bộ.",
  "Export subtitle format": "Định dạng xuất phụ đề",
  "File format used when saving generated subtitles to disk.":
    "Định dạng tệp dùng khi lưu phụ đề đã tạo xuống đĩa.",
  "Auto-save generated subtitles": "Tự động lưu phụ đề đã tạo",
  "Automatically write finished subtitles into the save folder above.":
    "Tự động ghi phụ đề hoàn chỉnh vào thư mục lưu ở trên.",
  "Enable transcription cache": "Bật bộ nhớ đệm chuyển giọng nói",
  "Reuse previous transcriptions for the same video and model so you do not pay twice for the same audio.":
    "Dùng lại bản chuyển giọng nói trước đó cho cùng video và mô hình để không phải trả phí hai lần cho cùng âm thanh.",
  "Cache status": "Trạng thái bộ nhớ đệm",
  "Default internal cache folder": "Thư mục bộ nhớ đệm nội bộ mặc định",
  "Reading cache status…": "Đang đọc trạng thái bộ nhớ đệm…",
  "Cache is empty · 0 B": "Bộ nhớ đệm trống · 0 B",
  "{complete} complete, {partial} resumable · {size}":
    "{complete} hoàn chỉnh, {partial} có thể tiếp tục · {size}",
  "{complete} cached subtitle(s) · {size}": "{complete} phụ đề trong bộ nhớ đệm · {size}",
  "Clear cache": "Xóa bộ nhớ đệm",
  "Clear AI subtitle cache?": "Xóa bộ nhớ đệm phụ đề AI?",
  "This removes all cached complete and resumable AI transcriptions inside the cache folder.":
    "Thao tác này xóa toàn bộ bản chuyển giọng nói AI hoàn chỉnh và có thể tiếp tục trong thư mục bộ nhớ đệm.",
  "Exported .srt and .vtt files already saved in your subtitle save folder will not be deleted.":
    "Các tệp .srt và .vtt đã xuất và lưu sẵn trong thư mục lưu phụ đề sẽ không bị xóa.",
  "Clearing…": "Đang xóa…",
  "Could not clear the AI subtitle cache.": "Không thể xóa bộ nhớ đệm phụ đề AI.",
  "Prefer cached AI subtitles on load": "Ưu tiên phụ đề AI trong bộ nhớ đệm khi tải",
  "Automatically load and select a complete cached AI subtitle matching the exact video release and active audio track at zero API cost.":
    "Tự động tải và chọn phụ đề AI hoàn chỉnh có sẵn trong bộ nhớ đệm khớp đúng bản phát hành video và rãnh âm thanh đang phát với chi phí API bằng 0.",
  "AI Subtitles": "Phụ đề AI",
  "Generate AI subtitles": "Tạo phụ đề AI",
  "Resume AI generation": "Tiếp tục tạo phụ đề AI",
  "Resume AI generation ({done}/{total})": "Tiếp tục tạo phụ đề AI ({done}/{total})",
  Regenerate: "Tạo lại",
  "Unavailable for live streams": "Không khả dụng cho phát trực tiếp",
  "Set your {provider} API key in Settings → Languages → Subtitle generation.":
    "Đặt khóa API {provider} của bạn trong Settings → Languages → Subtitle generation.",
  "Extracting audio…": "Đang trích xuất âm thanh…",
  "Resuming ({done}/{total})…": "Đang tiếp tục ({done}/{total})…",
  "Transcribing part {current}/{total} ({percent}%)…":
    "Đang xử lý phần {current}/{total} ({percent}%)…",
  "Rate limited — retrying part {current}/{total} in {seconds}s…":
    "Giới hạn tốc độ — thử lại phần {current}/{total} sau {seconds} giây…",
  "Rate limited — retrying in {seconds}s…": "Giới hạn tốc độ — thử lại sau {seconds} giây…",
  "Formatting subtitles…": "Đang định dạng phụ đề…",
  "Other release · Auto-Sync recommended": "Bản phát hành khác · khuyên dùng Auto-Sync",
  "AI · {percent}%": "AI · {percent}%",
  "Enable automatic AI subtitle generation?": "Bật tự động tạo phụ đề AI?",
  "This setting can send audio to your configured API provider automatically when videos start playing.":
    "Thiết lập này có thể tự động gửi âm thanh đến nhà cung cấp API đã cấu hình khi video bắt đầu phát.",
  "Enable automatic mode": "Bật chế độ tự động",
  "In Always mode, Harbor will request AI transcription even when subtitles already exist, which consumes API credits on every eligible video.":
    "Ở chế độ Luôn luôn, Harbor sẽ yêu cầu chuyển giọng nói AI ngay cả khi đã có phụ đề, tiêu tốn hạn mức API cho mọi video đủ điều kiện.",
  "In When missing mode, Harbor will request AI transcription whenever no matching subtitle is found, which consumes API credits automatically.":
    "Ở chế độ Khi thiếu phụ đề, Harbor sẽ yêu cầu chuyển giọng nói AI bất cứ khi nào không tìm thấy phụ đề phù hợp, tự động tiêu tốn hạn mức API.",
  "Tip: You can keep the maximum video length limit enabled or leave Automatic generation set to Off to generate subtitles manually.":
    "Mẹo: Bạn có thể giữ giới hạn thời lượng video tối đa hoặc để Tự động tạo ở trạng thái Tắt để tạo phụ đề thủ công.",
  "AI subtitles": "Phụ đề AI",
  "AI Extracting…": "AI Đang trích xuất…",
  "AI Resuming {done}/{total}": "AI Đang tiếp tục {done}/{total}",
  "AI {percent}% ({done}/{total})": "AI {percent}% ({done}/{total})",
  "AI {percent}%": "AI {percent}%",
  "AI Retry {seconds}s": "AI Thử lại {seconds}s",
  "AI Formatting…": "AI Đang định dạng…",
  "AI subtitles ready": "Phụ đề AI đã sẵn sàng",
  "AI subtitles failed": "Tạo phụ đề AI thất bại",
  "AI subtitles ({percent}%) — click for options":
    "Phụ đề AI ({percent}%) — nhấp để xem tùy chọn",
  "AI subtitles: On (right-click for options)":
    "Phụ đề AI: Đang bật (nhấp chuột phải để xem tùy chọn)",
  "AI subtitles: Off (click to enable)": "Phụ đề AI: Đang tắt (nhấp để bật)",
  "Resume AI subtitles (right-click for options)":
    "Tiếp tục phụ đề AI (nhấp chuột phải để xem tùy chọn)",
  "Generate AI subtitles (right-click for options)":
    "Tạo phụ đề AI (nhấp chuột phải để xem tùy chọn)",
  "Turn AI subtitles off": "Tắt phụ đề AI",
  "Turn AI subtitles on": "Bật phụ đề AI",
  "Cancel generation": "Hủy tạo phụ đề",
  "Regenerate from scratch": "Tạo lại từ đầu",
  "Open save folder": "Mở thư mục lưu",
  "Subtitle generation settings": "Cài đặt tạo phụ đề",
  "Part {current}/{total}": "Phần {current}/{total}",
  "Generate / toggle AI subtitles": "Tạo / bật-tắt phụ đề AI",
  "Start AI subtitle generation (or resume partial progress), or toggle the ready AI subtitle on and off.":
    "Bắt đầu tạo phụ đề AI (hoặc tiếp tục tiến độ dang dở), hoặc bật/tắt phụ đề AI đã sẵn sàng.",
  "Regenerate AI subtitles": "Tạo lại phụ đề AI",
  "Generate AI subtitles from scratch for the current video, ignoring cached results.":
    "Tạo phụ đề AI từ đầu cho video hiện tại, bỏ qua kết quả trong bộ nhớ đệm.",
  "AI subtitle generation is disabled or unavailable here.":
    "Tính năng tạo phụ đề AI đang tắt hoặc không khả dụng tại đây.",
  Generating: "Đang tạo",
  "Rate limited": "Bị giới hạn tốc độ",
  "Progress indicator style": "Kiểu chỉ báo tiến độ",
  "Choose between the compact floating pill or a minimal icon-and-text label over the video.":
    "Chọn giữa thanh nổi nhỏ gọn hoặc nhãn biểu tượng và chữ tối giản trên video.",
  "Compact pill": "Thanh nổi nhỏ gọn",
  "Minimal (icon & text only)": "Tối giản (chỉ biểu tượng và chữ)",
  "Progress indicator visibility": "Hiển thị chỉ báo tiến độ",
  "Control when the on-screen progress indicator appears during subtitle generation.":
    "Kiểm soát thời điểm chỉ báo tiến độ xuất hiện trên màn hình khi tạo phụ đề.",
  "Always while generating": "Luôn hiện khi đang tạo",
  "Only with player controls": "Chỉ hiện cùng thanh điều khiển",
  Hidden: "Ẩn",
  "Progress indicator opacity": "Độ mờ chỉ báo tiến độ",
  "Adjust transparency of the on-screen progress indicator (25%–100%).":
    "Điều chỉnh độ trong suốt của chỉ báo tiến độ trên màn hình (25%–100%).",
  "Prioritize current playback position": "Ưu tiên vị trí phát hiện tại",
  "When generating or resuming mid-video, transcribe from your current playback position to the end first, then automatically fill in any earlier missing parts.":
    "Khi tạo hoặc tiếp tục giữa video, ưu tiên xử lý từ vị trí đang phát đến hết phim trước rồi tự động bù phần đầu còn thiếu.",
  Automation: "Tự động hóa",
  "Automation rule for this title": "Quy tắc tự động cho phim này",
  "Follow global default": "Theo mặc định chung",
  "Always auto-generate": "Luôn tự động tạo",
  "Auto-generate if missing": "Tự động tạo nếu thiếu",
  "Never auto-generate": "Không bao giờ tự động tạo",
  "Auto-generate for this session": "Tự động tạo cho phiên này",
  "Auto: Always (series rule)": "Tự động: Luôn luôn (quy tắc bộ phim)",
  "Auto: When missing (series rule)": "Tự động: Khi thiếu (quy tắc bộ phim)",
  "Auto: Never (series rule)": "Tự động: Không bao giờ (quy tắc bộ phim)",
  "Auto: Always (global)": "Tự động: Luôn luôn (chung)",
  "Auto: When missing (global)": "Tự động: Khi thiếu (chung)",
  "Auto: On for this session": "Tự động: Đang bật cho phiên này",
  "Auto-AI skipped (subtitle available)": "Đã bỏ qua Tự động-AI (đã có phụ đề)",
  "Auto-AI paused (long video)": "Đã tạm dừng Tự động-AI (video dài)",
  "Long video ({minutes} min)": "Video dài ({minutes} phút)",
  "Automatic AI subtitle generation paused to protect your API credits.":
    "Đã tạm dừng tự động tạo phụ đề AI để bảo vệ hạn mức API của bạn.",
  "Generate now": "Tạo ngay",
  "Not now": "Để sau",
  "Saved override": "Quy tắc đã lưu",
  "Mode for {title}": "Chế độ cho {title}",
  Never: "Không bao giờ",
  "Auto-generate": "Tự động tạo",
  "Auto-generate AI subtitles": "Tự động tạo phụ đề AI",
  "Automatic modes spend API credits. Manage API keys in desktop Settings.":
    "Các chế độ tự động tiêu tốn hạn mức API. Hãy quản lý khóa API trong Cài đặt trên máy tính.",
  "You can bind extra player actions (such as Generate / toggle AI subtitles and Regenerate AI subtitles) or button combinations under Hotkeys.":
    "Bạn có thể gán thêm thao tác trình phát (như Tạo / bật-tắt phụ đề AI và Tạo lại phụ đề AI) hoặc tổ hợp nút trong mục Hotkeys.",
  "Could not open that folder. Check that the folder exists.":
    "Không thể mở thư mục đó. Hãy kiểm tra xem thư mục có tồn tại hay không.",
};

export default aiSubtitles;
