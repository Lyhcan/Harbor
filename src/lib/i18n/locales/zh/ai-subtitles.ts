// Native AI subtitle generation settings.
const aiSubtitles: Record<string, string> = {
  Generation: "生成",
  "Subtitle generation": "字幕生成",
  "Native AI subtitle generation runs in the Harbor desktop app on Windows, macOS, and Linux.":
    "原生 AI 字幕生成可在 Windows、macOS 和 Linux 上的 Harbor 桌面应用中运行。",
  "Open Harbor on a desktop computer to configure transcription providers, test audio clips, and manage your subtitle save folder.":
    "请在桌面电脑上打开 Harbor，以配置转录服务商、测试音频片段并管理字幕保存文件夹。",
  "Generate synchronized subtitles natively using your own transcription API provider. API keys are stored separately in Harbor's local secure vault.":
    "使用你自己的转录 API 服务商在本地原生生成同步字幕。API 密钥会单独存储在 Harbor 的本地安全保险库中。",
  "Enable AI subtitle generation": "启用 AI 字幕生成",
  "Turns on Harbor's built-in AI subtitle generation settings and prepares the feature for playback.":
    "开启 Harbor 内置的 AI 字幕生成设置，并为播放做好准备。",
  "Show AI subtitles button in player": "在播放器中显示 AI 字幕按钮",
  "Display a quick button in the player bar to generate subtitles on demand (activates in the player integration stage).":
    "在播放器栏显示快捷按钮，以便按需生成字幕。",
  "Activate generated subtitle track automatically": "自动激活生成的字幕轨道",
  "Select the newly generated subtitle track automatically as soon as it is ready.":
    "新生成的字幕轨道准备就绪后立即自动选中。",
  "Automatic generation": "自动生成",
  "Choose whether Harbor should start generating subtitles automatically when playback begins. Automatic modes send audio to your API provider and use API credits.":
    "选择是否在开始播放时由 Harbor 自动生成字幕。自动模式会将音频发送到你的 API 服务商并消耗 API 额度。",
  Off: "关闭",
  "When missing": "缺少字幕时",
  Always: "始终",
  "Start delay (seconds)": "启动延迟（秒）",
  "Wait this many seconds after playback starts before automatic generation triggers (0–60 seconds).":
    "开始播放后等待指定秒数再触发自动生成（0–60 秒）。",
  "Maximum video length (minutes)": "最长视频时长（分钟）",
  "Skip automatic generation for videos longer than this limit to avoid unexpected API costs. Set to 0 for no limit (0–600 minutes).":
    "对于超过此时长的视频跳过自动生成，以避免意外产生 API 费用。设为 0 表示不限制（0–600 分钟）。",
  "Per-series overrides": "剧集独立规则",
  "Saved series-specific rules override the global automatic generation setting.":
    "已保存的剧集专属规则会覆盖全局自动生成设置。",
  "No per-series overrides saved yet.": "尚未保存任何剧集独立规则。",
  Mode: "模式",
  inherit: "跟随全局",
  always: "始终",
  missing: "缺少时",
  never: "从不",
  "Remove override": "移除规则",
  "AI transcription provider": "AI 转录服务商",
  "Configure your transcription service, model, and optional hints. Harbor validates every setting before sending any audio and never retries or switches providers silently.":
    "配置转录服务、模型及可选提示词。Harbor 会在发送任何音频前验证每项设置，绝不会静默重试或切换服务商。",
  "Transcription provider": "转录服务商",
  "Each provider keeps its own separate API key in Harbor's secure vault so switching providers never overwrites another key.":
    "每个服务商都在 Harbor 安全保险库中单独保存各自的 API 密钥，因此切换服务商不会覆盖其他密钥。",
  "Custom API": "自定义 API",
  "OpenRouter API key": "OpenRouter API 密钥",
  "Groq API key": "Groq API 密钥",
  "DeepInfra API key": "DeepInfra API 密钥",
  "Custom API key": "自定义 API 密钥",
  "Paste your DeepInfra API key": "粘贴你的 DeepInfra API 密钥",
  "Paste your API key (optional on localhost)": "粘贴你的 API 密钥（localhost 上可选）",
  "OpenRouter keys": "OpenRouter 密钥",
  "Groq Console": "Groq 控制台",
  "DeepInfra API keys": "DeepInfra API 密钥",
  "Saved only in Harbor's local secure vault (secrets.json), never in settings.json, browser storage, or backups.":
    "仅保存在 Harbor 的本地安全保险库（secrets.json）中，绝不会保存在 settings.json、浏览器存储或备份中。",
  "Could not save the API key to Harbor's secure vault.":
    "无法将 API 密钥保存到 Harbor 的安全保险库。",
  "API base URL": "API 基础 URL",
  "HTTPS endpoint, or http://127.0.0.1 / http://localhost for a local server (for example https://api.example.com/v1).":
    "HTTPS 端点，或本地服务器的 http://127.0.0.1 / http://localhost（例如 https://api.example.com/v1）。",
  "OpenRouter API mode": "OpenRouter API 模式",
  "Audio Transcriptions uses Whisper-compatible endpoints. Chat Completions sends base64 audio to multimodal chat models and supports strict provider pinning.":
    "Audio Transcriptions 使用兼容 Whisper 的端点。Chat Completions 将 base64 音频发送到多模态对话模型并支持严格固定服务商。",
  "Custom API mode": "自定义 API 模式",
  "Use Audio Transcriptions for OpenAI-compatible /audio/transcriptions endpoints, or Chat Completions for audio-capable chat models.":
    "对于兼容 OpenAI 的 /audio/transcriptions 端点请使用 Audio Transcriptions，支持音频的对话模型请使用 Chat Completions。",
  "Audio Transcriptions": "音频转录",
  "Chat Completions": "Chat Completions",
  "Transcription model": "转录模型",
  "Enter a Groq model ID without the openai/ prefix, such as whisper-large-v3-turbo.":
    "输入不带 openai/ 前缀的 Groq 模型 ID，例如 whisper-large-v3-turbo。",
  "Enter a DeepInfra model ID in org/model format, such as openai/whisper-large-v3-turbo.":
    "输入 org/model 格式的 DeepInfra 模型 ID，例如 openai/whisper-large-v3-turbo。",
  "Enter a model ID or click Fetch models to browse compatible models.":
    "输入模型 ID 或点击“获取模型”浏览兼容模型。",
  "Fetch models": "获取模型",
  "Fetching models…": "正在获取模型…",
  "Choose a discovered model": "选择找到的模型",
  "Select a fetched model…": "选择已获取的模型…",
  "Found {count} compatible models.": "找到 {count} 个兼容模型。",
  "No compatible models were returned. You can still enter a model ID manually.":
    "未返回兼容模型。你仍可手动输入模型 ID。",
  "Pin provider (optional)": "固定服务商（可选）",
  "Restrict OpenRouter Chat Completions to a specific upstream provider slug (for example deepinfra or google-vertex). Leave empty for default routing.":
    "将 OpenRouter Chat Completions 限制为特定的上游服务商标识（例如 deepinfra 或 google-vertex）。留空则使用默认路由。",
  "Optional upstream provider slug sent in the provider field when supported by your endpoint.":
    "当你的端点支持时，在 provider 字段中发送的可选上游服务商标识。",
  "Strict mode (never fall back)": "严格模式（绝不回退）",
  "Requires Chat Completions and a pinned provider (or model:provider shorthand). Blocks requests instead of letting OpenRouter fall back to another provider.":
    "需要 Chat Completions 和固定的服务商（或 model:provider 简写）。阻止请求而不是让 OpenRouter 回退到其他服务商。",
  "Response format": "响应格式",
  "verbose_json returns real segment and word timestamps. Plain json is accepted only if the provider includes timestamps.":
    "verbose_json 会返回真实的片段和逐词时间戳。仅当服务商包含时间戳时才接受普通 json。",
  "Word-level timestamps": "逐词时间戳",
  "Request word timing in addition to segment timing for cleaner speech-based subtitle breaks.":
    "在片段时间戳之外额外请求逐词时间戳，以实现更自然的按语音断句。",
  "Endpoint supports /audio/translations": "端点支持 /audio/translations",
  "Enable only if your custom server implements the OpenAI /audio/translations endpoint.":
    "仅当你的自定义服务器实现了 OpenAI /audio/translations 端点时启用。",
  "Translate speech to English": "将语音翻译为英文",
  "Send audio to /audio/translations instead of /audio/transcriptions.":
    "将音频发送到 /audio/translations 而不是 /audio/transcriptions。",
  "Spoken language (optional)": "口语语言（可选）",
  "Base ISO code without region (for example en, ja, pt). Leave empty to auto-detect.":
    "不含地区的基础 ISO 代码（例如 en、ja、zh）。留空则自动检测。",
  "ISO language code (for example en, ja, pt-BR). Leave empty to auto-detect.":
    "ISO 语言代码（例如 en、ja、zh）。留空则自动检测。",
  "Auto-detect": "自动检测",
  "Vocabulary prompt (optional)": "词汇提示（可选）",
  "Proper nouns, character names, or terminology hints sent to the model ({used}/{max} characters).":
    "发送给模型的专有名词、角色名称或术语提示（{used}/{max} 字符）。",
  "Optional names, places, or domain terms…": "可选的人名、地名或专业术语…",
  "Extra headers (JSON, X-* only)": "额外请求头（JSON，仅限 X-*）",
  "Optional JSON object with custom X-* headers (single-line, max 1024 chars). Authorization, Host, and Cookie are always blocked.":
    "包含自定义 X-* 请求头的可选 JSON 对象（单行，最多 1024 个字符）。Authorization、Host 和 Cookie 始终会被阻止。",
  "Test with audio file": "使用音频文件测试",
  "Pick a short local audio clip (up to 2 MB) to verify your provider, key, model, and real timestamp output before using it on videos.":
    "选择一个本地短音频片段（最大 2 MB），在用于视频前验证你的服务商、密钥、模型及真实时间戳输出。",
  "Choose a short audio file (max 2 MB)": "选择短音频文件（最大 2 MB）",
  "Could not open the file picker. Try again.": "无法打开文件选择器，请重试。",
  "Testing audio…": "正在测试音频…",
  "Transcription test succeeded": "转录测试成功",
  Language: "语言",
  "Not reported": "未报告",
  Segments: "片段数",
  "Timed words": "含时间词数",
  "Generated subtitle layout": "生成字幕布局",
  "Control how generated transcripts are grouped into subtitle cues and wrapped into lines.":
    "控制如何将生成的转录文本分组为字幕条目并自动换行。",
  "Subtitle break style": "字幕断句方式",
  "Speech pauses groups words naturally at pauses and punctuation. Word count splits strictly by word limit. Provider segments keeps the provider's original cues.":
    "“语音停顿”会在停顿和标点处自然分组词语。“词数限制”严格按字词上限切分。“服务商分段”保留服务商的原始分段。",
  "Speech pauses": "语音停顿",
  "Word count": "词数限制",
  "Provider segments": "服务商分段",
  "Words per subtitle cue": "每条字幕词数",
  "Maximum number of words in each subtitle cue (1–40).":
    "每条字幕中的最大字词数（1–40）。",
  "Maximum words per line": "每行最多词数",
  "Wrap cues onto a second line after this many words (0–40). Set to 0 to disable line wrapping.":
    "超过此字词数后自动换行到第二行（0–40）。设为 0 则禁用自动换行。",
  "Audio & delivery": "音频与传输",
  "Advanced audio splitting, upload format, concurrency, and timeout settings for Stage 2 video transcription.":
    "视频转录的高级音频分段、上传格式、并发数和超时设置。",
  "Advanced audio and delivery options": "高级音频与传输选项",
  "Delivery mode, MP3/FLAC format per route profile, chunk duration, parallel requests, upload size limit, and timeout.":
    "传输模式、按路由配置 MP3/FLAC 格式、分段时长、并发请求数、上传大小限制和超时设置。",
  "Subtitle delivery mode": "字幕呈现模式",
  "Progressive shows subtitles chunk by chunk as they finish. Complete waits until the entire video is transcribed.":
    "渐进模式会在每个分段完成后立即显示字幕；完整模式会等待整部视频转录完成后再显示。",
  Progressive: "渐进式",
  Complete: "完整等待",
  "Audio format for this route": "当前路由的音频格式",
  "Saved independently for the current provider, endpoint, mode, model, and pin combination. Default is MP3.":
    "针对当前服务商、端点、模式、模型与固定配置组合独立保存。默认为 MP3。",
  "({count} custom route profile(s) saved)": "（已保存 {count} 个自定义路由配置）",
  "Audio upload mode": "音频上传模式",
  "Split into chunks is safer for long videos and enables progressive subtitles. Whole audio sends a single request when within the size limit.":
    "分段上传对长视频更稳妥并支持渐进式字幕；整段音频会在大小限制内通过单次请求发送。",
  Chunks: "分段",
  "Whole audio": "整段音频",
  "Chunk duration (seconds)": "分段时长（秒）",
  "Length of each audio part when sending in chunks (5–1200 seconds).":
    "分段发送时每段音频的长度（5–1200 秒）。",
  "Parallel requests": "并发请求数",
  "Number of audio chunks transcribed at the same time (1–3). Keep at 1 to avoid rate limits.":
    "同时转录的音频分段数量（1–3）。建议设为 1 以避免触发速率限制。",
  "Maximum upload size (MB)": "最大上传大小（MB）",
  "Hard limit per uploaded audio part (1–100 MB).":
    "单个上传音频分段的硬性大小限制（1–100 MB）。",
  "Request timeout (seconds)": "请求超时（秒）",
  "Maximum time to wait for a single transcription request (10–600 seconds). Harbor never retries automatically.":
    "单次转录请求的最大等待时间（10–600 秒）。Harbor 绝不会自动重试。",
  "Maximum time to wait for a single transcription request (10–600 seconds). Timeouts are never retried automatically.":
    "单次转录请求的最大等待时间（10–600 秒）。超时绝不会自动重试。",
  "Auto-retry on rate limit (HTTP 429)": "遇速率限制自动重试（HTTP 429）",
  "Automatically wait and retry only when the provider replies with HTTP 429 (rate limit). Never retries auth errors, timeouts, or network failures.":
    "仅在服务商返回 HTTP 429（速率限制）时自动等待并重试。绝不重试认证错误、超时或网络故障。",
  "Retry delay (seconds)": "重试延迟（秒）",
  "Default wait before retrying after HTTP 429 when the provider does not send a Retry-After time (5–300 seconds). Waits over 5 minutes stop immediately and keep partial progress.":
    "服务商未返回 Retry-After 时间时，遇到 HTTP 429 后的默认等待秒数（5–300 秒）。等待超过 5 分钟会立即停止并保留部分进度。",
  "Max retries per part": "每段最多重试次数",
  "Maximum automatic retries per audio part on HTTP 429 before stopping and saving partial progress (1–10).":
    "遇到 HTTP 429 时，停止并保存部分进度前每个音频分段的最大自动重试次数（1–10）。",
  "Save folder & cache": "保存文件夹与缓存",
  "Choose where generated subtitle files and reusable transcription cache are stored. Keeping the cache inside your save folder lets Google Drive Desktop or OneDrive sync it across computers.":
    "选择生成的字幕文件与可复用转录缓存的保存位置。将缓存放在保存文件夹内可让 Google Drive Desktop 或 OneDrive 在多台电脑间同步。",
  "Subtitle save folder": "字幕保存文件夹",
  "Harbor app data folder": "Harbor 应用数据文件夹",
  "Store reusable cache in save folder": "将可复用缓存在保存文件夹中存储",
  "Save the reusable AI transcription cache inside the folder above so cloud tools like Google Drive Desktop or OneDrive can sync it automatically.":
    "将可复用的 AI 转录缓存保存在上方文件夹内，以便 Google Drive Desktop 或 OneDrive 自动同步。",
  "Export subtitle format": "导出字幕格式",
  "File format used when saving generated subtitles to disk.":
    "将生成的字幕保存到磁盘时使用的文件格式。",
  "Auto-save generated subtitles": "自动保存生成的字幕",
  "Automatically write finished subtitles into the save folder above.":
    "完成后自动将字幕写入上方保存文件夹。",
  "Enable transcription cache": "启用转录缓存",
  "Reuse previous transcriptions for the same video and model so you do not pay twice for the same audio.":
    "对同一视频和模型复用先前的转录结果，避免为同一段音频重复付费。",
  "Cache status": "缓存状态",
  "Default internal cache folder": "默认内部缓存文件夹",
  "Reading cache status…": "正在读取缓存状态…",
  "Cache is empty · 0 B": "缓存为空 · 0 B",
  "{complete} complete, {partial} resumable · {size}":
    "{complete} 个已完成，{partial} 个可续传 · {size}",
  "{complete} cached subtitle(s) · {size}": "{complete} 个已缓存字幕 · {size}",
  "Clear cache": "清除缓存",
  "Clear AI subtitle cache?": "清除 AI 字幕缓存？",
  "This removes all cached complete and resumable AI transcriptions inside the cache folder.":
    "这会移除缓存文件夹内所有已完成和可续传的 AI 转录缓存。",
  "Exported .srt and .vtt files already saved in your subtitle save folder will not be deleted.":
    "已保存在字幕保存文件夹中的 .srt 和 .vtt 导出文件不会被删除。",
  "Clearing…": "正在清除…",
  "Could not clear the AI subtitle cache.": "无法清除 AI 字幕缓存。",
  "Prefer cached AI subtitles on load": "加载时优先使用已缓存的 AI 字幕",
  "Automatically load and select a complete cached AI subtitle matching the exact video release and active audio track at zero API cost.":
    "以零 API 成本自动加载并选中与当前视频版本和音轨完全匹配的完整缓存 AI 字幕。",
  "AI Subtitles": "AI 字幕",
  "Generate AI subtitles": "生成 AI 字幕",
  "Resume AI generation": "继续 AI 生成",
  "Resume AI generation ({done}/{total})": "继续 AI 生成 ({done}/{total})",
  Regenerate: "重新生成",
  "Unavailable for live streams": "直播流不可用",
  "Set your {provider} API key in Settings → Languages → Subtitle generation.":
    "请在 Settings → Languages → Subtitle generation 中设置你的 {provider} API 密钥。",
  "Extracting audio…": "正在提取音频…",
  "Resuming ({done}/{total})…": "正在恢复 ({done}/{total})…",
  "Transcribing part {current}/{total} ({percent}%)…":
    "正在转录第 {current}/{total} 部分 ({percent}%)…",
  "Rate limited — retrying part {current}/{total} in {seconds}s…":
    "触发速率限制 — {seconds} 秒后重试第 {current}/{total} 部分…",
  "Rate limited — retrying in {seconds}s…": "触发速率限制 — {seconds} 秒后重试…",
  "Formatting subtitles…": "正在排版字幕…",
  "Other release · Auto-Sync recommended": "其他片源 · 建议使用 Auto-Sync",
  "AI · {percent}%": "AI · {percent}%",
  "Enable automatic AI subtitle generation?": "启用自动 AI 字幕生成？",
  "This setting can send audio to your configured API provider automatically when videos start playing.":
    "此设置可能会在视频开始播放时自动向已配置的 API 服务商发送音频。",
  "Enable automatic mode": "启用自动模式",
  "In Always mode, Harbor will request AI transcription even when subtitles already exist, which consumes API credits on every eligible video.":
    "在“始终”模式下，即使已有字幕，Harbor 也会请求 AI 转录，这会在每个符合条件的视频上消耗 API 额度。",
  "In When missing mode, Harbor will request AI transcription whenever no matching subtitle is found, which consumes API credits automatically.":
    "在“缺少字幕时”模式下，每当未找到匹配字幕时，Harbor 都会自动请求 AI 转录并消耗 API 额度。",
  "Tip: You can keep the maximum video length limit enabled or leave Automatic generation set to Off to generate subtitles manually.":
    "提示：你可以保持启用最长视频时长限制，或将自动生成保持为“关闭”以手动生成字幕。",
  "AI subtitles": "AI 字幕",
  "AI Extracting…": "AI 提取中…",
  "AI Resuming {done}/{total}": "AI 恢复中 {done}/{total}",
  "AI {percent}% ({done}/{total})": "AI {percent}% ({done}/{total})",
  "AI {percent}%": "AI {percent}%",
  "AI Retry {seconds}s": "AI {seconds}s 后重试",
  "AI Formatting…": "AI 排版中…",
  "AI subtitles ready": "AI 字幕已就绪",
  "AI subtitles failed": "AI 字幕生成失败",
  "AI subtitles ({percent}%) — click for options": "AI 字幕 ({percent}%) — 点击查看选项",
  "AI subtitles: On (right-click for options)": "AI 字幕：开（右键点击查看选项）",
  "AI subtitles: Off (click to enable)": "AI 字幕：关（点击开启）",
  "Resume AI subtitles (right-click for options)": "继续 AI 字幕（右键点击查看选项）",
  "Generate AI subtitles (right-click for options)": "生成 AI 字幕（右键点击查看选项）",
  "Turn AI subtitles off": "关闭 AI 字幕",
  "Turn AI subtitles on": "开启 AI 字幕",
  "Cancel generation": "取消生成",
  "Regenerate from scratch": "从头重新生成",
  "Open save folder": "打开保存文件夹",
  "Subtitle generation settings": "字幕生成设置",
  "Part {current}/{total}": "第 {current}/{total} 部分",
  "Generate / toggle AI subtitles": "生成 / 切换 AI 字幕",
  "Start AI subtitle generation (or resume partial progress), or toggle the ready AI subtitle on and off.":
    "开始 AI 字幕生成（或继续部分进度），或开启/关闭已就绪的 AI 字幕。",
  "Regenerate AI subtitles": "重新生成 AI 字幕",
  "Generate AI subtitles from scratch for the current video, ignoring cached results.":
    "忽略已缓存的结果，从头为当前视频生成 AI 字幕。",
  "AI subtitle generation is disabled or unavailable here.":
    "AI 字幕生成在此处已禁用或不可用。",
  Generating: "正在生成",
  "Rate limited": "触发速率限制",
  "Progress indicator style": "进度指示器样式",
  "Choose between the compact floating pill or a minimal icon-and-text label over the video.":
    "选择视频上方的紧凑悬浮胶囊或极简图标文字标签。",
  "Compact pill": "紧凑胶囊",
  "Minimal (icon & text only)": "极简（仅图标和文字）",
  "Progress indicator visibility": "进度指示器可见性",
  "Control when the on-screen progress indicator appears during subtitle generation.":
    "控制生成字幕期间屏幕上的进度指示器何时显示。",
  "Always while generating": "生成时始终显示",
  "Only with player controls": "仅在显示播放器控件时",
  Hidden: "隐藏",
  "Progress indicator opacity": "进度指示器不透明度",
  "Adjust transparency of the on-screen progress indicator (25%–100%).":
    "调整屏幕上进度指示器的透明度（25%–100%）。",
  "Prioritize current playback position": "优先处理当前播放位置",
  "When generating or resuming mid-video, transcribe from your current playback position to the end first, then automatically fill in any earlier missing parts.":
    "在视频中途生成或续传时，优先从当前播放位置转录到结尾，然后再自动补齐前面缺失的部分。",
  Automation: "自动化",
  "Automation rule for this title": "当前影片的自动化规则",
  "Follow global default": "跟随全局默认",
  "Always auto-generate": "始终自动生成",
  "Auto-generate if missing": "缺少时自动生成",
  "Never auto-generate": "从不自动生成",
  "Auto-generate for this session": "本会话自动生成",
  "Auto: Always (series rule)": "自动：始终（剧集规则）",
  "Auto: When missing (series rule)": "自动：缺少时（剧集规则）",
  "Auto: Never (series rule)": "自动：从不（剧集规则）",
  "Auto: Always (global)": "自动：始终（全局）",
  "Auto: When missing (global)": "自动：缺少时（全局）",
  "Auto: On for this session": "自动：本会话已开启",
  "Auto-AI skipped (subtitle available)": "已跳过自动 AI（已有可用字幕）",
  "Auto-AI paused (long video)": "已暂停自动 AI（长视频）",
  "Long video ({minutes} min)": "长视频（{minutes} 分钟）",
  "Automatic AI subtitle generation paused to protect your API credits.":
    "已暂停自动生成 AI 字幕以保护你的 API 额度。",
  "Generate now": "立即生成",
  "Not now": "暂不",
  "Saved override": "已保存规则",
  "Mode for {title}": "{title} 的模式",
  Never: "从不",
  "Auto-generate": "自动生成",
  "Auto-generate AI subtitles": "自动生成 AI 字幕",
  "Automatic modes spend API credits. Manage API keys in desktop Settings.":
    "自动模式会消耗 API 额度。请在桌面端设置中管理 API 密钥。",
  "You can bind extra player actions (such as Generate / toggle AI subtitles and Regenerate AI subtitles) or button combinations under Hotkeys.":
    "你可以在 Hotkeys 中绑定额外的播放器操作（例如生成 / 切换 AI 字幕和重新生成 AI 字幕）或手柄组合键。",
  "Could not open that folder. Check that the folder exists.":
    "无法打开该文件夹。请检查该文件夹是否存在。",
};

export default aiSubtitles;
