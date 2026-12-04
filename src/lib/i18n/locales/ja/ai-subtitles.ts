// Native AI subtitle generation settings.
const aiSubtitles: Record<string, string> = {
  Generation: "生成",
  "Subtitle generation": "字幕生成",
  "Native AI subtitle generation runs in the Harbor desktop app on Windows, macOS, and Linux.":
    "ネイティブAI字幕生成は、Windows、macOS、LinuxのHarborデスクトップアプリで動作します。",
  "Open Harbor on a desktop computer to configure transcription providers, test audio clips, and manage your subtitle save folder.":
    "文字起こしプロバイダーの設定、音声クリップのテスト、字幕保存フォルダーの管理を行うには、デスクトップ版Harborを開いてください。",
  "Generate synchronized subtitles natively using your own transcription API provider. API keys are stored separately in Harbor's local secure vault.":
    "お使いの文字起こしAPIプロバイダーを使って同期済み字幕をネイティブ生成します。APIキーはHarborのローカル安全保管庫に別途保存されます。",
  "Enable AI subtitle generation": "AI字幕生成を有効にする",
  "Turns on Harbor's built-in AI subtitle generation settings and prepares the feature for playback.":
    "Harbor内蔵のAI字幕生成設定を有効にし、再生中に使えるように準備します。",
  "Show AI subtitles button in player": "プレーヤーにAI字幕ボタンを表示",
  "Display a quick button in the player bar to generate subtitles on demand (activates in the player integration stage).":
    "必要に応じて字幕を生成できるクイックボタンをプレーヤーバーに表示します。",
  "Activate generated subtitle track automatically": "生成された字幕トラックを自動で有効化",
  "Select the newly generated subtitle track automatically as soon as it is ready.":
    "新しく生成された字幕トラックの準備ができ次第、自動的に選択します。",
  "Automatic generation": "自動生成",
  "Choose whether Harbor should start generating subtitles automatically when playback begins. Automatic modes send audio to your API provider and use API credits.":
    "再生開始時に自動で字幕生成を始めるかどうかを選択します。自動モードはAPIプロバイダーに音声を送信し、APIクレジットを消費します。",
  Off: "オフ",
  "When missing": "字幕がない場合",
  Always: "常に",
  "Start delay (seconds)": "開始遅延（秒）",
  "Wait this many seconds after playback starts before automatic generation triggers (0–60 seconds).":
    "再生開始後、自動生成を開始するまでの待機秒数です（0–60秒）。",
  "Maximum video length (minutes)": "最大動画時間（分）",
  "Skip automatic generation for videos longer than this limit to avoid unexpected API costs. Set to 0 for no limit (0–600 minutes).":
    "予期しないAPI課金を防ぐため、この長さを超える動画では自動生成をスキップします。0で無制限（0–600分）。",
  "Per-series overrides": "作品ごとのルール",
  "Saved series-specific rules override the global automatic generation setting.":
    "保存された作品別のルールはグローバルの自動生成設定を上書きします。",
  "No per-series overrides saved yet.": "作品別のルールはまだ保存されていません。",
  Mode: "モード",
  inherit: "継承",
  always: "常に",
  missing: "ない場合",
  never: "しない",
  "Remove override": "ルールを削除",
  "AI transcription provider": "AI文字起こしプロバイダー",
  "Configure your transcription service, model, and optional hints. Harbor validates every setting before sending any audio and never retries or switches providers silently.":
    "文字起こしサービス、モデル、オプションのヒントを設定します。Harborは音声送信前にすべての設定を検証し、無断で再試行やプロバイダー変更を行いません。",
  "Transcription provider": "文字起こしプロバイダー",
  "Each provider keeps its own separate API key in Harbor's secure vault so switching providers never overwrites another key.":
    "各プロバイダーはHarborの安全保管庫に独自のAPIキーを保存するため、切り替えても他のキーが上書きされません。",
  "Custom API": "カスタムAPI",
  "OpenRouter API key": "OpenRouter APIキー",
  "Groq API key": "Groq APIキー",
  "DeepInfra API key": "DeepInfra APIキー",
  "Custom API key": "カスタムAPIキー",
  "Paste your DeepInfra API key": "DeepInfra APIキーを貼り付け",
  "Paste your API key (optional on localhost)": "APIキーを貼り付け（localhostでは任意）",
  "OpenRouter keys": "OpenRouterキー",
  "Groq Console": "Groqコンソール",
  "DeepInfra API keys": "DeepInfra APIキー",
  "Saved only in Harbor's local secure vault (secrets.json), never in settings.json, browser storage, or backups.":
    "Harborのローカル安全保管庫（secrets.json）のみに保存され、settings.jsonやブラウザストレージ、バックアップには保存されません。",
  "Could not save the API key to Harbor's secure vault.":
    "Harborの安全保管庫にAPIキーを保存できませんでした。",
  "API base URL": "APIベースURL",
  "HTTPS endpoint, or http://127.0.0.1 / http://localhost for a local server (for example https://api.example.com/v1).":
    "HTTPSエンドポイント、またはローカルサーバー用の http://127.0.0.1 / http://localhost（例: https://api.example.com/v1）。",
  "OpenRouter API mode": "OpenRouter APIモード",
  "Audio Transcriptions uses Whisper-compatible endpoints. Chat Completions sends base64 audio to multimodal chat models and supports strict provider pinning.":
    "Audio TranscriptionsはWhisper互換エンドポイントを使用します。Chat Completionsはマルチモーダルチャットモデルにbase64音声を送信し、厳格なプロバイダー固定に対応します。",
  "Custom API mode": "カスタムAPIモード",
  "Use Audio Transcriptions for OpenAI-compatible /audio/transcriptions endpoints, or Chat Completions for audio-capable chat models.":
    "OpenAI互換の /audio/transcriptions にはAudio Transcriptionsを、音声対応チャットモデルにはChat Completionsを使用します。",
  "Audio Transcriptions": "音声文字起こし",
  "Chat Completions": "Chat Completions",
  "Transcription model": "文字起こしモデル",
  "Enter a Groq model ID without the openai/ prefix, such as whisper-large-v3-turbo.":
    "whisper-large-v3-turbo のように openai/ 接頭辞なしのGroqモデルIDを入力してください。",
  "Enter a DeepInfra model ID in org/model format, such as openai/whisper-large-v3-turbo.":
    "openai/whisper-large-v3-turbo のように org/model 形式でDeepInfraモデルIDを入力してください。",
  "Enter a model ID or click Fetch models to browse compatible models.":
    "モデルIDを入力するか、「モデルを取得」をクリックして対応モデルを参照してください。",
  "Fetch models": "モデルを取得",
  "Fetching models…": "モデルを取得中…",
  "Choose a discovered model": "見つかったモデルを選択",
  "Select a fetched model…": "取得したモデルを選択…",
  "Found {count} compatible models.": "{count}件の対応モデルが見つかりました。",
  "No compatible models were returned. You can still enter a model ID manually.":
    "対応モデルが返されませんでした。手動でモデルIDを入力できます。",
  "Pin provider (optional)": "プロバイダーを固定（任意）",
  "Restrict OpenRouter Chat Completions to a specific upstream provider slug (for example deepinfra or google-vertex). Leave empty for default routing.":
    "OpenRouter Chat Completionsを特定のアップストリームプロバイダースラッグ（例: deepinfra や google-vertex）に制限します。空欄で既定ルーティング。",
  "Optional upstream provider slug sent in the provider field when supported by your endpoint.":
    "エンドポイントが対応している場合に provider フィールドで送信する任意のアップストリームスラッグ。",
  "Strict mode (never fall back)": "厳格モード（フォールバックなし）",
  "Requires Chat Completions and a pinned provider (or model:provider shorthand). Blocks requests instead of letting OpenRouter fall back to another provider.":
    "Chat Completionsと固定プロバイダー（または model:provider 形式）が必要です。OpenRouterが別プロバイダーへフォールバックする代わりにリクエストを停止します。",
  "Response format": "応答フォーマット",
  "verbose_json returns real segment and word timestamps. Plain json is accepted only if the provider includes timestamps.":
    "verbose_jsonは実際のセグメントと単語のタイムスタンプを返します。通常のjsonはタイムスタンプを含む場合のみ受け付けます。",
  "Word-level timestamps": "単語単位のタイムスタンプ",
  "Request word timing in addition to segment timing for cleaner speech-based subtitle breaks.":
    "発話に基づく自然な字幕区切りのため、セグメント時間に加えて単語ごとの時間も要求します。",
  "Endpoint supports /audio/translations": "エンドポイントが /audio/translations に対応",
  "Enable only if your custom server implements the OpenAI /audio/translations endpoint.":
    "カスタムサーバーがOpenAIの /audio/translations を実装している場合のみ有効にしてください。",
  "Translate speech to English": "音声を英語に翻訳",
  "Send audio to /audio/translations instead of /audio/transcriptions.":
    "/audio/transcriptions の代わりに /audio/translations へ音声を送信します。",
  "Spoken language (optional)": "音声の言語（任意）",
  "Base ISO code without region (for example en, ja, pt). Leave empty to auto-detect.":
    "地域なしの基本ISOコード（例: en, ja, pt）。空欄で自動検出。",
  "ISO language code (for example en, ja, pt-BR). Leave empty to auto-detect.":
    "ISO言語コード（例: en, ja, pt-BR）。空欄で自動検出。",
  "Auto-detect": "自動検出",
  "Vocabulary prompt (optional)": "語彙プロンプト（任意）",
  "Proper nouns, character names, or terminology hints sent to the model ({used}/{max} characters).":
    "モデルに送る固有名詞、キャラクター名、専門用語のヒント（{used}/{max}文字）。",
  "Optional names, places, or domain terms…": "任意の名前、地名、専門用語…",
  "Extra headers (JSON, X-* only)": "追加ヘッダー（JSON、X-*のみ）",
  "Optional JSON object with custom X-* headers (single-line, max 1024 chars). Authorization, Host, and Cookie are always blocked.":
    "カスタム X-* ヘッダーを含む任意のJSONオブジェクト（1行、最大1024文字）。Authorization、Host、Cookieは常にブロックされます。",
  "Test with audio file": "音声ファイルでテスト",
  "Pick a short local audio clip (up to 2 MB) to verify your provider, key, model, and real timestamp output before using it on videos.":
    "動画で使う前にプロバイダー、キー、モデル、実際のタイムスタンプ出力を確認するため、短いローカル音声（最大2 MB）を選択してください。",
  "Choose a short audio file (max 2 MB)": "短い音声ファイルを選択（最大2 MB）",
  "Could not open the file picker. Try again.":
    "ファイル選択画面を開けませんでした。再試行してください。",
  "Testing audio…": "音声をテスト中…",
  "Transcription test succeeded": "文字起こしテストに成功しました",
  Language: "言語",
  "Not reported": "未報告",
  Segments: "セグメント",
  "Timed words": "時間付き単語",
  "Generated subtitle layout": "生成字幕のレイアウト",
  "Control how generated transcripts are grouped into subtitle cues and wrapped into lines.":
    "生成された文字起こしをどのように字幕キューにまとめ、改行するかを制御します。",
  "Subtitle break style": "字幕の区切りスタイル",
  "Speech pauses groups words naturally at pauses and punctuation. Word count splits strictly by word limit. Provider segments keeps the provider's original cues.":
    "「発話の間」は間や句読点で自然にまとめます。「単語数」は単語数上限で厳密に分割します。「プロバイダー区切り」は元のキューを保持します。",
  "Speech pauses": "発話の間",
  "Word count": "単語数",
  "Provider segments": "プロバイダー区切り",
  "Words per subtitle cue": "1字幕あたりの単語数",
  "Maximum number of words in each subtitle cue (1–40).":
    "各字幕キューに含める最大単語数です（1–40）。",
  "Maximum words per line": "1行あたりの最大単語数",
  "Wrap cues onto a second line after this many words (0–40). Set to 0 to disable line wrapping.":
    "この単語数を超えると2行目に折り返します（0–40）。0で折り返しを無効にします。",
  "Audio & delivery": "音声と配信",
  "Advanced audio splitting, upload format, concurrency, and timeout settings for Stage 2 video transcription.":
    "音声分割、アップロード形式、並列数、タイムアウトの詳細設定です。",
  "Advanced audio and delivery options": "音声と配信の詳細オプション",
  "Delivery mode, MP3/FLAC format per route profile, chunk duration, parallel requests, upload size limit, and timeout.":
    "配信モード、ルート別MP3/FLAC形式、チャンク長、並列リクエスト、アップロード上限、タイムアウト。",
  "Subtitle delivery mode": "字幕の配信モード",
  "Progressive shows subtitles chunk by chunk as they finish. Complete waits until the entire video is transcribed.":
    "プログレッシブは完了したチャンクから順次表示します。完了後一括は動画全体の文字起こしが終わるまで待ちます。",
  Progressive: "プログレッシブ",
  Complete: "完了後一括",
  "Audio format for this route": "このルートの音声形式",
  "Saved independently for the current provider, endpoint, mode, model, and pin combination. Default is MP3.":
    "現在のプロバイダー、エンドポイント、モード、モデル、固定設定の組み合わせごとに保存されます。既定はMP3です。",
  "({count} custom route profile(s) saved)": "（{count}件のカスタムルートプロファイル保存済み）",
  "Audio upload mode": "音声アップロードモード",
  "Split into chunks is safer for long videos and enables progressive subtitles. Whole audio sends a single request when within the size limit.":
    "分割送信は長い動画で安定し、プログレッシブ字幕が有効になります。全体一括は上限内の場合に1回のリクエストで送信します。",
  Chunks: "分割",
  "Whole audio": "全体一括",
  "Chunk duration (seconds)": "チャンク長（秒）",
  "Length of each audio part when sending in chunks (5–1200 seconds).":
    "分割送信時の各音声パートの長さです（5–1200秒）。",
  "Parallel requests": "並列リクエスト数",
  "Number of audio chunks transcribed at the same time (1–3). Keep at 1 to avoid rate limits.":
    "同時に文字起こしするチャンク数です（1–3）。レート制限を避けるには1を推奨します。",
  "Maximum upload size (MB)": "最大アップロードサイズ（MB）",
  "Hard limit per uploaded audio part (1–100 MB).":
    "アップロードする音声パートごとの上限です（1–100 MB）。",
  "Request timeout (seconds)": "リクエストタイムアウト（秒）",
  "Maximum time to wait for a single transcription request (10–600 seconds). Harbor never retries automatically.":
    "1回の文字起こしリクエストの最大待機時間です（10–600秒）。Harborは自動再試行を行いません。",
  "Maximum time to wait for a single transcription request (10–600 seconds). Timeouts are never retried automatically.":
    "1回の文字起こしリクエストの最大待機時間です（10–600秒）。タイムアウトは自動再試行されません。",
  "Auto-retry on rate limit (HTTP 429)": "レート制限時に自動再試行（HTTP 429）",
  "Automatically wait and retry only when the provider replies with HTTP 429 (rate limit). Never retries auth errors, timeouts, or network failures.":
    "プロバイダーがHTTP 429（レート制限）を返した場合のみ待機して自動再試行します。認証エラー、タイムアウト、通信障害では再試行しません。",
  "Retry delay (seconds)": "再試行までの待機（秒）",
  "Default wait before retrying after HTTP 429 when the provider does not send a Retry-After time (5–300 seconds). Waits over 5 minutes stop immediately and keep partial progress.":
    "プロバイダーがRetry-Afterを返さない場合のHTTP 429後の既定待機時間です（5–300秒）。5分を超える待機は即座に停止し途中結果を保持します。",
  "Max retries per part": "パートごとの最大再試行回数",
  "Maximum automatic retries per audio part on HTTP 429 before stopping and saving partial progress (1–10).":
    "停止して途中結果を保存するまでにHTTP 429で自動再試行する最大回数です（1–10）。",
  "Save folder & cache": "保存フォルダーとキャッシュ",
  "Choose where generated subtitle files and reusable transcription cache are stored. Keeping the cache inside your save folder lets Google Drive Desktop or OneDrive sync it across computers.":
    "生成した字幕ファイルと再利用可能な文字起こしキャッシュの保存先を選択します。保存フォルダー内にキャッシュを置くとGoogle Drive DesktopやOneDriveでPC間同期できます。",
  "Subtitle save folder": "字幕の保存フォルダー",
  "Harbor app data folder": "Harborアプリデータフォルダー",
  "Store reusable cache in save folder": "再利用キャッシュを保存フォルダー内に保存",
  "Save the reusable AI transcription cache inside the folder above so cloud tools like Google Drive Desktop or OneDrive can sync it automatically.":
    "再利用可能なAI文字起こしキャッシュを上のフォルダー内に保存し、Google Drive DesktopやOneDriveで自動同期できるようにします。",
  "Export subtitle format": "エクスポート字幕形式",
  "File format used when saving generated subtitles to disk.":
    "生成した字幕をディスクに保存する際のファイル形式です。",
  "Auto-save generated subtitles": "生成した字幕を自動保存",
  "Automatically write finished subtitles into the save folder above.":
    "完了した字幕を上の保存フォルダーへ自動的に書き出します。",
  "Enable transcription cache": "文字起こしキャッシュを有効化",
  "Reuse previous transcriptions for the same video and model so you do not pay twice for the same audio.":
    "同じ動画とモデルの過去の結果を再利用し、同じ音声に二重課金されるのを防ぎます。",
  "Cache status": "キャッシュ状態",
  "Default internal cache folder": "既定の内部キャッシュフォルダー",
  "Reading cache status…": "キャッシュ状態を読み込み中…",
  "Cache is empty · 0 B": "キャッシュは空です · 0 B",
  "{complete} complete, {partial} resumable · {size}":
    "完了 {complete}件、再開可能 {partial}件 · {size}",
  "{complete} cached subtitle(s) · {size}": "キャッシュ済み字幕 {complete}件 · {size}",
  "Clear cache": "キャッシュを削除",
  "Clear AI subtitle cache?": "AI字幕キャッシュを削除しますか？",
  "This removes all cached complete and resumable AI transcriptions inside the cache folder.":
    "キャッシュフォルダー内の完了済みおよび再開可能なAI文字起こしをすべて削除します。",
  "Exported .srt and .vtt files already saved in your subtitle save folder will not be deleted.":
    "字幕保存フォルダーに書き出し済みの .srt および .vtt ファイルは削除されません。",
  "Clearing…": "削除中…",
  "Could not clear the AI subtitle cache.": "AI字幕キャッシュを削除できませんでした。",
  "Prefer cached AI subtitles on load": "読み込み時にキャッシュ済みAI字幕を優先",
  "Automatically load and select a complete cached AI subtitle matching the exact video release and active audio track at zero API cost.":
    "動画リリースと現在の音声トラックに完全一致するキャッシュ済みAI字幕を、APIコストなしで自動読み込み・選択します。",
  "AI Subtitles": "AI字幕",
  "Generate AI subtitles": "AI字幕を生成",
  "Resume AI generation": "AI生成を再開",
  "Resume AI generation ({done}/{total})": "AI生成を再開 ({done}/{total})",
  Regenerate: "再生成",
  "Unavailable for live streams": "ライブ配信では利用できません",
  "Set your {provider} API key in Settings → Languages → Subtitle generation.":
    "Settings → Languages → Subtitle generation で {provider} APIキーを設定してください。",
  "Extracting audio…": "音声を抽出中…",
  "Resuming ({done}/{total})…": "再開中 ({done}/{total})…",
  "Transcribing part {current}/{total} ({percent}%)…":
    "パート {current}/{total} を文字起こし中 ({percent}%)…",
  "Rate limited — retrying part {current}/{total} in {seconds}s…":
    "レート制限 — パート {current}/{total} を {seconds}秒後に再試行…",
  "Rate limited — retrying in {seconds}s…": "レート制限 — {seconds}秒後に再試行…",
  "Formatting subtitles…": "字幕を整形中…",
  "Other release · Auto-Sync recommended": "別リリース · Auto-Sync推奨",
  "AI · {percent}%": "AI · {percent}%",
  "Enable automatic AI subtitle generation?": "AI字幕の自動生成を有効にしますか？",
  "This setting can send audio to your configured API provider automatically when videos start playing.":
    "この設定を有効にすると、動画の再生開始時に設定済みのAPIプロバイダーへ音声が自動送信される場合があります。",
  "Enable automatic mode": "自動モードを有効にする",
  "In Always mode, Harbor will request AI transcription even when subtitles already exist, which consumes API credits on every eligible video.":
    "「常に」モードでは既存の字幕がある場合でもAI文字起こしを実行するため、対象となるすべての動画でAPIクレジットを消費します。",
  "In When missing mode, Harbor will request AI transcription whenever no matching subtitle is found, which consumes API credits automatically.":
    "「字幕がない場合」モードでは一致する字幕が見つからない場合にAI文字起こしを実行し、自動でAPIクレジットを消費します。",
  "Tip: You can keep the maximum video length limit enabled or leave Automatic generation set to Off to generate subtitles manually.":
    "ヒント: 最大動画時間の上限を有効にしたままにするか、自動生成をオフにして手動で生成することもできます。",
  "AI subtitles": "AI字幕",
  "AI Extracting…": "AI 抽出中…",
  "AI Resuming {done}/{total}": "AI 再開中 {done}/{total}",
  "AI {percent}% ({done}/{total})": "AI {percent}% ({done}/{total})",
  "AI {percent}%": "AI {percent}%",
  "AI Retry {seconds}s": "AI 再試行 {seconds}秒",
  "AI Formatting…": "AI 整形中…",
  "AI subtitles ready": "AI字幕の準備完了",
  "AI subtitles failed": "AI字幕の生成に失敗",
  "AI subtitles ({percent}%) — click for options":
    "AI字幕 ({percent}%) — クリックでオプション",
  "AI subtitles: On (right-click for options)": "AI字幕: オン（右クリックでオプション）",
  "AI subtitles: Off (click to enable)": "AI字幕: オフ（クリックで有効化）",
  "Resume AI subtitles (right-click for options)": "AI字幕を再開（右クリックでオプション）",
  "Generate AI subtitles (right-click for options)": "AI字幕を生成（右クリックでオプション）",
  "Turn AI subtitles off": "AI字幕をオフにする",
  "Turn AI subtitles on": "AI字幕をオンにする",
  "Cancel generation": "生成をキャンセル",
  "Regenerate from scratch": "最初から再生成",
  "Open save folder": "保存フォルダーを開く",
  "Subtitle generation settings": "字幕生成設定",
  "Part {current}/{total}": "パート {current}/{total}",
  "Generate / toggle AI subtitles": "AI字幕を生成 / 切り替え",
  "Start AI subtitle generation (or resume partial progress), or toggle the ready AI subtitle on and off.":
    "AI字幕生成を開始（または途中から再開）するか、準備済みのAI字幕のオン/オフを切り替えます。",
  "Regenerate AI subtitles": "AI字幕を再生成",
  "Generate AI subtitles from scratch for the current video, ignoring cached results.":
    "キャッシュを無視して現在の動画のAI字幕を最初から生成します。",
  "AI subtitle generation is disabled or unavailable here.":
    "AI字幕生成は無効またはここでは利用できません。",
  Generating: "生成中",
  "Rate limited": "レート制限",
  "Progress indicator style": "進行インジケーターのスタイル",
  "Choose between the compact floating pill or a minimal icon-and-text label over the video.":
    "動画上のコンパクトなフローティングピル、またはアイコンとテキストのみのミニマル表示から選びます。",
  "Compact pill": "コンパクトピル",
  "Minimal (icon & text only)": "ミニマル（アイコンとテキストのみ）",
  "Progress indicator visibility": "進行インジケーターの表示",
  "Control when the on-screen progress indicator appears during subtitle generation.":
    "字幕生成中に画面上の進行インジケーターをいつ表示するか設定します。",
  "Always while generating": "生成中は常に表示",
  "Only with player controls": "プレーヤー操作時のみ",
  Hidden: "非表示",
  "Progress indicator opacity": "進行インジケーターの不透明度",
  "Adjust transparency of the on-screen progress indicator (25%–100%).":
    "画面上の進行インジケーターの透明度を調整します（25%–100%）。",
  "Prioritize current playback position": "現在の再生位置を優先",
  "When generating or resuming mid-video, transcribe from your current playback position to the end first, then automatically fill in any earlier missing parts.":
    "動画の途中で生成・再開する際、まず現在の再生位置から最後まで文字起こしし、その後で前半の未処理部分を自動的に埋めます。",
  Automation: "自動化",
  "Automation rule for this title": "この作品の自動生成ルール",
  "Follow global default": "全体設定に従う",
  "Always auto-generate": "常に自動生成",
  "Auto-generate if missing": "字幕がない場合に自動生成",
  "Never auto-generate": "自動生成しない",
  "Auto-generate for this session": "このセッションで自動生成",
  "Auto: Always (series rule)": "自動: 常に（作品ルール）",
  "Auto: When missing (series rule)": "自動: ない場合（作品ルール）",
  "Auto: Never (series rule)": "自動: しない（作品ルール）",
  "Auto: Always (global)": "自動: 常に（全体）",
  "Auto: When missing (global)": "自動: ない場合（全体）",
  "Auto: On for this session": "自動: このセッションでオン",
  "Auto-AI skipped (subtitle available)": "自動AIをスキップ（字幕あり）",
  "Auto-AI paused (long video)": "自動AIを一時停止（長時間動画）",
  "Long video ({minutes} min)": "長時間動画（{minutes}分）",
  "Automatic AI subtitle generation paused to protect your API credits.":
    "APIクレジット保護のため、AI字幕の自動生成を一時停止しました。",
  "Generate now": "今すぐ生成",
  "Not now": "今はしない",
  "Saved override": "保存済みルール",
  "Mode for {title}": "{title} のモード",
  Never: "しない",
  "Auto-generate": "自動生成",
  "Auto-generate AI subtitles": "AI字幕を自動生成",
  "Automatic modes spend API credits. Manage API keys in desktop Settings.":
    "自動モードはAPIクレジットを消費します。APIキーはデスクトップ設定で管理できます。",
  "You can bind extra player actions (such as Generate / toggle AI subtitles and Regenerate AI subtitles) or button combinations under Hotkeys.":
    "Hotkeys で追加のプレーヤー操作（AI字幕の生成/切り替え、AI字幕の再生成など）やボタンの組み合わせを割り当てることができます。",
  "Could not open that folder. Check that the folder exists.":
    "そのフォルダーを開けませんでした。フォルダーが存在するか確認してください。",
};

export default aiSubtitles;
