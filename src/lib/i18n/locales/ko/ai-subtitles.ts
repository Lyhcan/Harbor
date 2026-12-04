// Native AI subtitle generation settings.
const aiSubtitles: Record<string, string> = {
  Generation: "생성",
  "Subtitle generation": "자막 생성",
  "Native AI subtitle generation runs in the Harbor desktop app on Windows, macOS, and Linux.":
    "네이티브 AI 자막 생성은 Windows, macOS, Linux용 Harbor 데스크톱 앱에서 실행됩니다.",
  "Open Harbor on a desktop computer to configure transcription providers, test audio clips, and manage your subtitle save folder.":
    "전사 공급자 설정, 오디오 클립 테스트, 자막 저장 폴더 관리는 데스크톱 컴퓨터에서 Harbor를 열어 진행하세요.",
  "Generate synchronized subtitles natively using your own transcription API provider. API keys are stored separately in Harbor's local secure vault.":
    "자신의 전사 API 공급자를 사용하여 동기화된 자막을 네이티브로 생성합니다. API 키는 Harbor의 로컬 보안 보관함에 별도로 저장됩니다.",
  "Enable AI subtitle generation": "AI 자막 생성 사용",
  "Turns on Harbor's built-in AI subtitle generation settings and prepares the feature for playback.":
    "Harbor 기본 AI 자막 생성 설정을 켜고 재생 시 사용할 수 있도록 준비합니다.",
  "Show AI subtitles button in player": "플레이어에 AI 자막 버튼 표시",
  "Display a quick button in the player bar to generate subtitles on demand (activates in the player integration stage).":
    "필요할 때 바로 자막을 생성할 수 있도록 플레이어 바에 빠른 버튼을 표시합니다.",
  "Activate generated subtitle track automatically": "생성된 자막 트랙 자동 활성화",
  "Select the newly generated subtitle track automatically as soon as it is ready.":
    "새로 생성된 자막 트랙이 준비되는 즉시 자동으로 선택합니다.",
  "Automatic generation": "자동 생성",
  "Choose whether Harbor should start generating subtitles automatically when playback begins. Automatic modes send audio to your API provider and use API credits.":
    "재생 시작 시 Harbor가 자동으로 자막 생성을 시작할지 선택합니다. 자동 모드는 API 공급자로 오디오를 전송하며 API 크레딧을 사용합니다.",
  Off: "끔",
  "When missing": "자막 없을 때",
  Always: "항상",
  "Start delay (seconds)": "시작 지연(초)",
  "Wait this many seconds after playback starts before automatic generation triggers (0–60 seconds).":
    "재생 시작 후 자동 생성이 실행되기까지 기다릴 시간입니다(0–60초).",
  "Maximum video length (minutes)": "최대 동영상 길이(분)",
  "Skip automatic generation for videos longer than this limit to avoid unexpected API costs. Set to 0 for no limit (0–600 minutes).":
    "예상치 못한 API 비용을 막기 위해 이 제한보다 긴 동영상은 자동 생성을 건너뜁니다. 제한 없음을 원하면 0으로 설정하세요(0–600분).",
  "Per-series overrides": "시리즈별 규칙",
  "Saved series-specific rules override the global automatic generation setting.":
    "저장된 시리즈별 규칙은 전역 자동 생성 설정을 덮어씁니다.",
  "No per-series overrides saved yet.": "아직 저장된 시리즈별 규칙이 없습니다.",
  Mode: "모드",
  inherit: "전역 따름",
  always: "항상",
  missing: "없을 때",
  never: "안 함",
  "Remove override": "규칙 삭제",
  "AI transcription provider": "AI 전사 공급자",
  "Configure your transcription service, model, and optional hints. Harbor validates every setting before sending any audio and never retries or switches providers silently.":
    "전사 서비스, 모델, 선택적 힌트를 설정합니다. Harbor는 오디오 전송 전에 모든 설정을 검사하며 몰래 재시도하거나 공급자를 변경하지 않습니다.",
  "Transcription provider": "전사 공급자",
  "Each provider keeps its own separate API key in Harbor's secure vault so switching providers never overwrites another key.":
    "각 공급자는 Harbor 보안 보관함에 별도의 API 키를 저장하므로 공급자를 바꿔도 다른 키를 덮어쓰지 않습니다.",
  "Custom API": "사용자 지정 API",
  "OpenRouter API key": "OpenRouter API 키",
  "Groq API key": "Groq API 키",
  "DeepInfra API key": "DeepInfra API 키",
  "Custom API key": "사용자 지정 API 키",
  "Paste your DeepInfra API key": "DeepInfra API 키 붙여넣기",
  "Paste your API key (optional on localhost)": "API 키 붙여넣기(localhost에서는 선택 사항)",
  "OpenRouter keys": "OpenRouter 키",
  "Groq Console": "Groq 콘솔",
  "DeepInfra API keys": "DeepInfra API 키",
  "Saved only in Harbor's local secure vault (secrets.json), never in settings.json, browser storage, or backups.":
    "Harbor의 로컬 보안 보관함(secrets.json)에만 저장되며 settings.json, 브라우저 저장소 또는 백업에는 저장되지 않습니다.",
  "Could not save the API key to Harbor's secure vault.":
    "API 키를 Harbor 보안 보관함에 저장할 수 없습니다.",
  "API base URL": "API 기본 URL",
  "HTTPS endpoint, or http://127.0.0.1 / http://localhost for a local server (for example https://api.example.com/v1).":
    "HTTPS 엔드포인트 또는 로컬 서버용 http://127.0.0.1 / http://localhost(예: https://api.example.com/v1).",
  "OpenRouter API mode": "OpenRouter API 모드",
  "Audio Transcriptions uses Whisper-compatible endpoints. Chat Completions sends base64 audio to multimodal chat models and supports strict provider pinning.":
    "Audio Transcriptions는 Whisper 호환 엔드포인트를 사용합니다. Chat Completions는 멀티모달 채팅 모델에 base64 오디오를 전송하며 엄격한 공급자 고정을 지원합니다.",
  "Custom API mode": "사용자 지정 API 모드",
  "Use Audio Transcriptions for OpenAI-compatible /audio/transcriptions endpoints, or Chat Completions for audio-capable chat models.":
    "OpenAI 호환 /audio/transcriptions 엔드포인트에는 Audio Transcriptions를, 오디오 지원 채팅 모델에는 Chat Completions를 사용하세요.",
  "Audio Transcriptions": "오디오 전사",
  "Chat Completions": "Chat Completions",
  "Transcription model": "전사 모델",
  "Enter a Groq model ID without the openai/ prefix, such as whisper-large-v3-turbo.":
    "whisper-large-v3-turbo처럼 openai/ 접두사 없이 Groq 모델 ID를 입력하세요.",
  "Enter a DeepInfra model ID in org/model format, such as openai/whisper-large-v3-turbo.":
    "openai/whisper-large-v3-turbo처럼 org/model 형식으로 DeepInfra 모델 ID를 입력하세요.",
  "Enter a model ID or click Fetch models to browse compatible models.":
    "모델 ID를 입력하거나 모델 가져오기를 클릭해 호환 모델을 찾아보세요.",
  "Fetch models": "모델 가져오기",
  "Fetching models…": "모델 가져오는 중…",
  "Choose a discovered model": "찾은 모델 선택",
  "Select a fetched model…": "가져온 모델 선택…",
  "Found {count} compatible models.": "호환 모델 {count}개를 찾았습니다.",
  "No compatible models were returned. You can still enter a model ID manually.":
    "반환된 호환 모델이 없습니다. 모델 ID를 직접 입력할 수 있습니다.",
  "Pin provider (optional)": "공급자 고정(선택)",
  "Restrict OpenRouter Chat Completions to a specific upstream provider slug (for example deepinfra or google-vertex). Leave empty for default routing.":
    "OpenRouter Chat Completions를 특정 업스트림 공급자 슬러그(예: deepinfra 또는 google-vertex)로 제한합니다. 기본 라우팅은 비워 두세요.",
  "Optional upstream provider slug sent in the provider field when supported by your endpoint.":
    "엔드포인트가 지원할 때 provider 필드로 전송되는 선택적 업스트림 공급자 슬러그입니다.",
  "Strict mode (never fall back)": "엄격 모드(대체 공급자 사용 안 함)",
  "Requires Chat Completions and a pinned provider (or model:provider shorthand). Blocks requests instead of letting OpenRouter fall back to another provider.":
    "Chat Completions와 고정된 공급자(또는 model:provider 형식)가 필요합니다. OpenRouter가 다른 공급자로 넘어가는 대신 요청을 차단합니다.",
  "Response format": "응답 형식",
  "verbose_json returns real segment and word timestamps. Plain json is accepted only if the provider includes timestamps.":
    "verbose_json은 실제 세그먼트 및 단어 타임스탬프를 반환합니다. 일반 json은 공급자가 타임스탬프를 포함한 경우에만 허용됩니다.",
  "Word-level timestamps": "단어 단위 타임스탬프",
  "Request word timing in addition to segment timing for cleaner speech-based subtitle breaks.":
    "발화 기반의 더 깔끔한 자막 분할을 위해 세그먼트 시간 외에 단어별 시간도 요청합니다.",
  "Endpoint supports /audio/translations": "엔드포인트가 /audio/translations 지원",
  "Enable only if your custom server implements the OpenAI /audio/translations endpoint.":
    "사용자 지정 서버가 OpenAI /audio/translations 엔드포인트를 구현한 경우에만 사용하세요.",
  "Translate speech to English": "음성을 영어로 번역",
  "Send audio to /audio/translations instead of /audio/transcriptions.":
    "/audio/transcriptions 대신 /audio/translations로 오디오를 전송합니다.",
  "Spoken language (optional)": "음성 언어(선택)",
  "Base ISO code without region (for example en, ja, pt). Leave empty to auto-detect.":
    "지역 코드 없는 기본 ISO 코드(예: en, ja, ko). 자동 감지는 비워 두세요.",
  "ISO language code (for example en, ja, pt-BR). Leave empty to auto-detect.":
    "ISO 언어 코드(예: en, ja, ko). 자동 감지는 비워 두세요.",
  "Auto-detect": "자동 감지",
  "Vocabulary prompt (optional)": "어휘 프롬프트(선택)",
  "Proper nouns, character names, or terminology hints sent to the model ({used}/{max} characters).":
    "모델에 전달할 고유 명사, 등장인물 이름 또는 전문 용어 힌트입니다({used}/{max}자).",
  "Optional names, places, or domain terms…": "선택적 이름, 장소 또는 전문 용어…",
  "Extra headers (JSON, X-* only)": "추가 헤더(JSON, X-*만 허용)",
  "Optional JSON object with custom X-* headers (single-line, max 1024 chars). Authorization, Host, and Cookie are always blocked.":
    "사용자 지정 X-* 헤더가 포함된 선택적 JSON 객체입니다(한 줄, 최대 1024자). Authorization, Host, Cookie는 항상 차단됩니다.",
  "Test with audio file": "오디오 파일로 테스트",
  "Pick a short local audio clip (up to 2 MB) to verify your provider, key, model, and real timestamp output before using it on videos.":
    "동영상에 사용하기 전에 공급자, 키, 모델 및 실제 타임스탬프 출력을 확인하려면 짧은 로컬 오디오 클립(최대 2MB)을 선택하세요.",
  "Choose a short audio file (max 2 MB)": "짧은 오디오 파일 선택(최대 2MB)",
  "Could not open the file picker. Try again.":
    "파일 선택기를 열 수 없습니다. 다시 시도하세요.",
  "Testing audio…": "오디오 테스트 중…",
  "Transcription test succeeded": "전사 테스트 성공",
  Language: "언어",
  "Not reported": "보고되지 않음",
  Segments: "세그먼트",
  "Timed words": "타임스탬프 단어",
  "Generated subtitle layout": "생성 자막 레이아웃",
  "Control how generated transcripts are grouped into subtitle cues and wrapped into lines.":
    "생성된 전사 결과를 자막 큐로 묶고 줄바꿈하는 방식을 제어합니다.",
  "Subtitle break style": "자막 분할 스타일",
  "Speech pauses groups words naturally at pauses and punctuation. Word count splits strictly by word limit. Provider segments keeps the provider's original cues.":
    "발화 휴지는 멈춤과 문장부호에서 단어를 자연스럽게 묶습니다. 단어 수는 단어 수 제한에 맞춰 엄격히 나눕니다. 공급자 세그먼트는 원래 큐를 유지합니다.",
  "Speech pauses": "발화 휴지",
  "Word count": "단어 수",
  "Provider segments": "공급자 세그먼트",
  "Words per subtitle cue": "자막 큐당 단어 수",
  "Maximum number of words in each subtitle cue (1–40).":
    "각 자막 큐의 최대 단어 수입니다(1–40).",
  "Maximum words per line": "줄당 최대 단어 수",
  "Wrap cues onto a second line after this many words (0–40). Set to 0 to disable line wrapping.":
    "이 단어 수를 넘으면 두 번째 줄로 넘깁니다(0–40). 줄바꿈을 끄려면 0으로 설정하세요.",
  "Audio & delivery": "오디오 및 전달",
  "Advanced audio splitting, upload format, concurrency, and timeout settings for Stage 2 video transcription.":
    "오디오 분할, 업로드 형식, 동시 요청 수 및 시간 제한에 대한 고급 설정입니다.",
  "Advanced audio and delivery options": "고급 오디오 및 전달 옵션",
  "Delivery mode, MP3/FLAC format per route profile, chunk duration, parallel requests, upload size limit, and timeout.":
    "전달 모드, 경로 프로필별 MP3/FLAC 형식, 조각 길이, 병렬 요청, 업로드 크기 제한 및 시간 제한.",
  "Subtitle delivery mode": "자막 전달 모드",
  "Progressive shows subtitles chunk by chunk as they finish. Complete waits until the entire video is transcribed.":
    "점진적 모드는 완료되는 조각부터 차례로 자막을 표시합니다. 전체 완료 모드는 영상 전체 전사가 끝날 때까지 기다립니다.",
  Progressive: "점진적",
  Complete: "전체 완료",
  "Audio format for this route": "이 경로의 오디오 형식",
  "Saved independently for the current provider, endpoint, mode, model, and pin combination. Default is MP3.":
    "현재 공급자, 엔드포인트, 모드, 모델 및 고정 조합별로 별도 저장됩니다. 기본값은 MP3입니다.",
  "({count} custom route profile(s) saved)": "({count}개의 사용자 지정 경로 프로필 저장됨)",
  "Audio upload mode": "오디오 업로드 모드",
  "Split into chunks is safer for long videos and enables progressive subtitles. Whole audio sends a single request when within the size limit.":
    "조각 분할은 긴 영상에 더 안전하며 점진적 자막을 지원합니다. 전체 오디오는 크기 제한 내일 때 한 번의 요청으로 전송합니다.",
  Chunks: "조각 분할",
  "Whole audio": "전체 오디오",
  "Chunk duration (seconds)": "조각 길이(초)",
  "Length of each audio part when sending in chunks (5–1200 seconds).":
    "조각 전송 시 각 오디오 파트의 길이입니다(5–1200초).",
  "Parallel requests": "병렬 요청",
  "Number of audio chunks transcribed at the same time (1–3). Keep at 1 to avoid rate limits.":
    "동시에 전사할 오디오 조각 수입니다(1–3). 요청 제한을 피하려면 1로 유지하세요.",
  "Maximum upload size (MB)": "최대 업로드 크기(MB)",
  "Hard limit per uploaded audio part (1–100 MB).":
    "업로드되는 각 오디오 파트의 최대 크기 제한입니다(1–100MB).",
  "Request timeout (seconds)": "요청 시간 제한(초)",
  "Maximum time to wait for a single transcription request (10–600 seconds). Harbor never retries automatically.":
    "단일 전사 요청의 최대 대기 시간입니다(10–600초). Harbor는 자동으로 재시도하지 않습니다.",
  "Maximum time to wait for a single transcription request (10–600 seconds). Timeouts are never retried automatically.":
    "단일 전사 요청의 최대 대기 시간입니다(10–600초). 시간 초과는 자동으로 재시도되지 않습니다.",
  "Auto-retry on rate limit (HTTP 429)": "속도 제한 시 자동 재시도(HTTP 429)",
  "Automatically wait and retry only when the provider replies with HTTP 429 (rate limit). Never retries auth errors, timeouts, or network failures.":
    "공급자가 HTTP 429(속도 제한)를 반환할 때만 대기 후 자동 재시도합니다. 인증 오류, 시간 초과 또는 네트워크 오류에서는 재시도하지 않습니다.",
  "Retry delay (seconds)": "재시도 대기 시간(초)",
  "Default wait before retrying after HTTP 429 when the provider does not send a Retry-After time (5–300 seconds). Waits over 5 minutes stop immediately and keep partial progress.":
    "공급자가 Retry-After 시간을 보내지 않을 때 HTTP 429 후 재시도 전 기본 대기 시간입니다(5–300초). 5분을 초과하는 대기는 즉시 중단하고 부분 진행률을 유지합니다.",
  "Max retries per part": "파트당 최대 재시도",
  "Maximum automatic retries per audio part on HTTP 429 before stopping and saving partial progress (1–10).":
    "중단하고 부분 진행률을 저장하기 전에 HTTP 429 시 오디오 파트당 최대 자동 재시도 횟수입니다(1–10).",
  "Save folder & cache": "저장 폴더 및 캐시",
  "Choose where generated subtitle files and reusable transcription cache are stored. Keeping the cache inside your save folder lets Google Drive Desktop or OneDrive sync it across computers.":
    "생성된 자막 파일과 재사용 가능한 전사 캐시를 저장할 위치를 선택합니다. 저장 폴더 안에 캐시를 두면 Google Drive Desktop이나 OneDrive로 여러 컴퓨터 간에 동기화할 수 있습니다.",
  "Subtitle save folder": "자막 저장 폴더",
  "Harbor app data folder": "Harbor 앱 데이터 폴더",
  "Store reusable cache in save folder": "저장 폴더에 재사용 캐시 보관",
  "Save the reusable AI transcription cache inside the folder above so cloud tools like Google Drive Desktop or OneDrive can sync it automatically.":
    "재사용 가능한 AI 전사 캐시를 위 폴더 안에 저장하여 Google Drive Desktop 또는 OneDrive가 자동으로 동기화할 수 있게 합니다.",
  "Export subtitle format": "내보낼 자막 형식",
  "File format used when saving generated subtitles to disk.":
    "생성된 자막을 디스크에 저장할 때 사용하는 파일 형식입니다.",
  "Auto-save generated subtitles": "생성된 자막 자동 저장",
  "Automatically write finished subtitles into the save folder above.":
    "완성된 자막을 위의 저장 폴더에 자동으로 저장합니다.",
  "Enable transcription cache": "전사 캐시 사용",
  "Reuse previous transcriptions for the same video and model so you do not pay twice for the same audio.":
    "같은 동영상과 모델에 대한 이전 전사를 재사용하여 동일한 오디오에 두 번 비용을 내지 않도록 합니다.",
  "Cache status": "캐시 상태",
  "Default internal cache folder": "기본 내부 캐시 폴더",
  "Reading cache status…": "캐시 상태 읽는 중…",
  "Cache is empty · 0 B": "캐시가 비어 있음 · 0 B",
  "{complete} complete, {partial} resumable · {size}":
    "완료 {complete}개, 이어하기 가능 {partial}개 · {size}",
  "{complete} cached subtitle(s) · {size}": "캐시된 자막 {complete}개 · {size}",
  "Clear cache": "캐시 지우기",
  "Clear AI subtitle cache?": "AI 자막 캐시를 지우시겠습니까?",
  "This removes all cached complete and resumable AI transcriptions inside the cache folder.":
    "캐시 폴더 안의 모든 완료 및 이어하기 가능한 AI 전사 캐시를 삭제합니다.",
  "Exported .srt and .vtt files already saved in your subtitle save folder will not be deleted.":
    "자막 저장 폴더에 이미 저장된 .srt 및 .vtt 파일은 삭제되지 않습니다.",
  "Clearing…": "지우는 중…",
  "Could not clear the AI subtitle cache.": "AI 자막 캐시를 지울 수 없습니다.",
  "Prefer cached AI subtitles on load": "불러올 때 캐시된 AI 자막 우선 선택",
  "Automatically load and select a complete cached AI subtitle matching the exact video release and active audio track at zero API cost.":
    "API 비용 없이 정확한 동영상 릴리스 및 활성 오디오 트랙과 일치하는 완료된 캐시 AI 자막을 자동으로 불러와 선택합니다.",
  "AI Subtitles": "AI 자막",
  "Generate AI subtitles": "AI 자막 생성",
  "Resume AI generation": "AI 생성 이어하기",
  "Resume AI generation ({done}/{total})": "AI 생성 이어하기 ({done}/{total})",
  Regenerate: "다시 생성",
  "Unavailable for live streams": "실시간 스트림에서는 사용할 수 없음",
  "Set your {provider} API key in Settings → Languages → Subtitle generation.":
    "Settings → Languages → Subtitle generation에서 {provider} API 키를 설정하세요.",
  "Extracting audio…": "오디오 추출 중…",
  "Resuming ({done}/{total})…": "이어서 진행 중 ({done}/{total})…",
  "Transcribing part {current}/{total} ({percent}%)…":
    "파트 {current}/{total} 전사 중 ({percent}%)…",
  "Rate limited — retrying part {current}/{total} in {seconds}s…":
    "속도 제한 — {seconds}초 후 파트 {current}/{total} 재시도…",
  "Rate limited — retrying in {seconds}s…": "속도 제한 — {seconds}초 후 재시도…",
  "Formatting subtitles…": "자막 서식 지정 중…",
  "Other release · Auto-Sync recommended": "다른 릴리스 · Auto-Sync 권장",
  "AI · {percent}%": "AI · {percent}%",
  "Enable automatic AI subtitle generation?": "자동 AI 자막 생성을 사용하시겠습니까?",
  "This setting can send audio to your configured API provider automatically when videos start playing.":
    "이 설정은 동영상 재생이 시작될 때 구성된 API 공급자로 오디오를 자동 전송할 수 있습니다.",
  "Enable automatic mode": "자동 모드 켜기",
  "In Always mode, Harbor will request AI transcription even when subtitles already exist, which consumes API credits on every eligible video.":
    "항상 모드에서는 자막이 이미 있는 경우에도 Harbor가 AI 전사를 요청하므로 대상 동영상마다 API 크레딧이 소모됩니다.",
  "In When missing mode, Harbor will request AI transcription whenever no matching subtitle is found, which consumes API credits automatically.":
    "자막 없을 때 모드에서는 일치하는 자막이 없을 때마다 Harbor가 AI 전사를 요청하여 자동으로 API 크레딧이 소모됩니다.",
  "Tip: You can keep the maximum video length limit enabled or leave Automatic generation set to Off to generate subtitles manually.":
    "팁: 최대 동영상 길이 제한을 켜 두거나 자동 생성을 끔으로 두고 수동으로 자막을 생성할 수 있습니다.",
  "AI subtitles": "AI 자막",
  "AI Extracting…": "AI 추출 중…",
  "AI Resuming {done}/{total}": "AI 이어하기 {done}/{total}",
  "AI {percent}% ({done}/{total})": "AI {percent}% ({done}/{total})",
  "AI {percent}%": "AI {percent}%",
  "AI Retry {seconds}s": "AI 재시도 {seconds}초",
  "AI Formatting…": "AI 서식 중…",
  "AI subtitles ready": "AI 자막 준비됨",
  "AI subtitles failed": "AI 자막 실패",
  "AI subtitles ({percent}%) — click for options":
    "AI 자막 ({percent}%) — 옵션을 보려면 클릭",
  "AI subtitles: On (right-click for options)": "AI 자막: 켜짐 (우클릭으로 옵션 보기)",
  "AI subtitles: Off (click to enable)": "AI 자막: 꺼짐 (클릭하여 켜기)",
  "Resume AI subtitles (right-click for options)": "AI 자막 이어하기 (우클릭으로 옵션 보기)",
  "Generate AI subtitles (right-click for options)": "AI 자막 생성 (우클릭으로 옵션 보기)",
  "Turn AI subtitles off": "AI 자막 끄기",
  "Turn AI subtitles on": "AI 자막 켜기",
  "Cancel generation": "생성 취소",
  "Regenerate from scratch": "처음부터 다시 생성",
  "Open save folder": "저장 폴더 열기",
  "Subtitle generation settings": "자막 생성 설정",
  "Part {current}/{total}": "파트 {current}/{total}",
  "Generate / toggle AI subtitles": "AI 자막 생성 / 전환",
  "Start AI subtitle generation (or resume partial progress), or toggle the ready AI subtitle on and off.":
    "AI 자막 생성을 시작하거나(또는 부분 진행을 이어서), 준비된 AI 자막을 켜고 끕니다.",
  "Regenerate AI subtitles": "AI 자막 다시 생성",
  "Generate AI subtitles from scratch for the current video, ignoring cached results.":
    "캐시된 결과를 무시하고 현재 동영상의 AI 자막을 처음부터 생성합니다.",
  "AI subtitle generation is disabled or unavailable here.":
    "여기서는 AI 자막 생성이 비활성화되었거나 사용할 수 없습니다.",
  Generating: "생성 중",
  "Rate limited": "속도 제한됨",
  "Progress indicator style": "진행 표시기 스타일",
  "Choose between the compact floating pill or a minimal icon-and-text label over the video.":
    "동영상 위의 컴팩트한 플로팅 알약 형태 또는 최소화된 아이콘과 텍스트 레이블 중 선택하세요.",
  "Compact pill": "컴팩트 알약",
  "Minimal (icon & text only)": "최소(아이콘 및 텍스트만)",
  "Progress indicator visibility": "진행 표시기 표시 여부",
  "Control when the on-screen progress indicator appears during subtitle generation.":
    "자막 생성 중 화면의 진행 표시기가 언제 나타날지 제어합니다.",
  "Always while generating": "생성 중 항상 표시",
  "Only with player controls": "플레이어 컨트롤과 함께만",
  Hidden: "숨김",
  "Progress indicator opacity": "진행 표시기 불투명도",
  "Adjust transparency of the on-screen progress indicator (25%–100%).":
    "화면 진행 표시기의 투명도를 조절합니다(25%–100%).",
  "Prioritize current playback position": "현재 재생 위치 우선",
  "When generating or resuming mid-video, transcribe from your current playback position to the end first, then automatically fill in any earlier missing parts.":
    "동영상 중간에서 생성하거나 이어서 진행할 때 현재 재생 위치부터 끝까지 먼저 전사한 뒤 앞부분의 누락된 파트를 자동으로 채웁니다.",
  Automation: "자동화",
  "Automation rule for this title": "이 작품의 자동화 규칙",
  "Follow global default": "전역 기본값 따름",
  "Always auto-generate": "항상 자동 생성",
  "Auto-generate if missing": "없을 때 자동 생성",
  "Never auto-generate": "자동 생성 안 함",
  "Auto-generate for this session": "이번 세션에서 자동 생성",
  "Auto: Always (series rule)": "자동: 항상 (시리즈 규칙)",
  "Auto: When missing (series rule)": "자동: 없을 때 (시리즈 규칙)",
  "Auto: Never (series rule)": "자동: 안 함 (시리즈 규칙)",
  "Auto: Always (global)": "자동: 항상 (전역)",
  "Auto: When missing (global)": "자동: 없을 때 (전역)",
  "Auto: On for this session": "자동: 이번 세션 켜짐",
  "Auto-AI skipped (subtitle available)": "자동 AI 건너뜀 (자막 있음)",
  "Auto-AI paused (long video)": "자동 AI 일시 중지 (긴 동영상)",
  "Long video ({minutes} min)": "긴 동영상 ({minutes}분)",
  "Automatic AI subtitle generation paused to protect your API credits.":
    "API 크레딧을 보호하기 위해 자동 AI 자막 생성이 일시 중지되었습니다.",
  "Generate now": "지금 생성",
  "Not now": "나중에",
  "Saved override": "저장된 규칙",
  "Mode for {title}": "{title} 모드",
  Never: "안 함",
  "Auto-generate": "자동 생성",
  "Auto-generate AI subtitles": "AI 자막 자동 생성",
  "Automatic modes spend API credits. Manage API keys in desktop Settings.":
    "자동 모드는 API 크레딧을 사용합니다. 데스크톱 설정에서 API 키를 관리하세요.",
  "You can bind extra player actions (such as Generate / toggle AI subtitles and Regenerate AI subtitles) or button combinations under Hotkeys.":
    "Hotkeys에서 추가 플레이어 동작(예: AI 자막 생성 / 전환, AI 자막 다시 생성)이나 버튼 조합을 지정할 수 있습니다.",
  "Could not open that folder. Check that the folder exists.":
    "해당 폴더를 열 수 없습니다. 폴더가 존재하는지 확인하세요.",
};

export default aiSubtitles;
