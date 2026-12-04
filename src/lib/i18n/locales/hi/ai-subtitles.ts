// Native AI subtitle generation settings.
const aiSubtitles: Record<string, string> = {
  Generation: "जनरेशन",
  "Subtitle generation": "सबटाइटल जनरेशन",
  "Native AI subtitle generation runs in the Harbor desktop app on Windows, macOS, and Linux.":
    "नेटिव AI सबटाइटल जनरेशन Windows, macOS और Linux पर Harbor डेस्कटॉप ऐप में चलता है।",
  "Open Harbor on a desktop computer to configure transcription providers, test audio clips, and manage your subtitle save folder.":
    "ट्रांसक्रिप्शन प्रदाता कॉन्फ़िगर करने, ऑडियो क्लिप जांचने और सबटाइटल सेव फ़ोल्डर प्रबंधित करने के लिए Harbor को डेस्कटॉप कंप्यूटर पर खोलें।",
  "Generate synchronized subtitles natively using your own transcription API provider. API keys are stored separately in Harbor's local secure vault.":
    "अपने स्वयं के ट्रांसक्रिप्शन API प्रदाता का उपयोग करके नेटिव रूप से सिंक्रनाइज़ सबटाइटल जनरेट करें। API कुंजियाँ Harbor के स्थानीय सुरक्षित वॉल्ट में अलग से सहेजी जाती हैं।",
  "Enable AI subtitle generation": "AI सबटाइटल जनरेशन चालू करें",
  "Turns on Harbor's built-in AI subtitle generation settings and prepares the feature for playback.":
    "Harbor की अंतर्निहित AI सबटाइटल जनरेशन सेटिंग्स चालू करता है और प्लेबैक के लिए सुविधा तैयार करता है।",
  "Show AI subtitles button in player": "प्लेयर में AI सबटाइटल बटन दिखाएं",
  "Display a quick button in the player bar to generate subtitles on demand (activates in the player integration stage).":
    "मांग पर सबटाइटल जनरेट करने के लिए प्लेयर बार में एक त्वरित बटन दिखाता है।",
  "Activate generated subtitle track automatically":
    "जनरेट किया गया सबटाइटल ट्रैक अपने आप सक्रिय करें",
  "Select the newly generated subtitle track automatically as soon as it is ready.":
    "नया जनरेट किया गया सबटाइटल ट्रैक तैयार होते ही उसे अपने आप चुन लेता है।",
  "Automatic generation": "स्वचालित जनरेशन",
  "Choose whether Harbor should start generating subtitles automatically when playback begins. Automatic modes send audio to your API provider and use API credits.":
    "चुनें कि प्लेबैक शुरू होने पर Harbor अपने आप सबटाइटल जनरेट करना शुरू करे या नहीं। स्वचालित मोड आपके API प्रदाता को ऑडियो भेजते हैं और API क्रेडिट का उपयोग करते हैं।",
  Off: "बंद",
  "When missing": "कमी होने पर",
  Always: "हमेशा",
  "Start delay (seconds)": "प्रारंभ विलंब (सेकंड)",
  "Wait this many seconds after playback starts before automatic generation triggers (0–60 seconds).":
    "स्वचालित जनरेशन शुरू होने से पहले प्लेबैक शुरू होने के बाद इतने सेकंड प्रतीक्षा करें (0–60 सेकंड)।",
  "Maximum video length (minutes)": "अधिकतम वीडियो लंबाई (मिनट)",
  "Skip automatic generation for videos longer than this limit to avoid unexpected API costs. Set to 0 for no limit (0–600 minutes).":
    "अप्रत्याशित API लागत से बचने के लिए इस सीमा से लंबे वीडियो के लिए स्वचालित जनरेशन छोड़ें। बिना सीमा के लिए 0 सेट करें (0–600 मिनट)।",
  "Per-series overrides": "प्रति-सीरीज़ नियम",
  "Saved series-specific rules override the global automatic generation setting.":
    "सहेजे गए सीरीज़-विशिष्ट नियम वैश्विक स्वचालित जनरेशन सेटिंग को ओवरराइड करते हैं।",
  "No per-series overrides saved yet.": "अभी तक कोई प्रति-सीरीज़ नियम सहेजा नहीं गया है।",
  Mode: "मोड",
  inherit: "वैश्विक अपनाएं",
  always: "हमेशा",
  missing: "कमी होने पर",
  never: "कभी नहीं",
  "Remove override": "नियम हटाएं",
  "AI transcription provider": "AI ट्रांसक्रिप्शन प्रदाता",
  "Configure your transcription service, model, and optional hints. Harbor validates every setting before sending any audio and never retries or switches providers silently.":
    "अपनी ट्रांसक्रिप्शन सेवा, मॉडल और वैकल्पिक संकेत कॉन्फ़िगर करें। Harbor कोई भी ऑडियो भेजने से पहले हर सेटिंग की जांच करता है और चुपचाप प्रदाता नहीं बदलता।",
  "Transcription provider": "ट्रांसक्रिप्शन प्रदाता",
  "Each provider keeps its own separate API key in Harbor's secure vault so switching providers never overwrites another key.":
    "प्रत्येक प्रदाता Harbor के सुरक्षित वॉल्ट में अपनी अलग API कुंजी रखता है, इसलिए प्रदाता बदलने से दूसरी कुंजी कभी नहीं मिटती।",
  "Custom API": "कस्टम API",
  "OpenRouter API key": "OpenRouter API कुंजी",
  "Groq API key": "Groq API कुंजी",
  "DeepInfra API key": "DeepInfra API कुंजी",
  "Custom API key": "कस्टम API कुंजी",
  "Paste your DeepInfra API key": "अपनी DeepInfra API कुंजी पेस्ट करें",
  "Paste your API key (optional on localhost)": "अपनी API कुंजी पेस्ट करें (localhost पर वैकल्पिक)",
  "OpenRouter keys": "OpenRouter कुंजियाँ",
  "Groq Console": "Groq कंसोल",
  "DeepInfra API keys": "DeepInfra API कुंजियाँ",
  "Saved only in Harbor's local secure vault (secrets.json), never in settings.json, browser storage, or backups.":
    "केवल Harbor के स्थानीय सुरक्षित वॉल्ट (secrets.json) में सहेजा जाता है, settings.json, ब्राउज़र स्टोरेज या बैकअप में कभी नहीं।",
  "Could not save the API key to Harbor's secure vault.":
    "Harbor के सुरक्षित वॉल्ट में API कुंजी सहेजी नहीं जा सकी।",
  "API base URL": "API बेस URL",
  "HTTPS endpoint, or http://127.0.0.1 / http://localhost for a local server (for example https://api.example.com/v1).":
    "HTTPS एंडपॉइंट, या स्थानीय सर्वर के लिए http://127.0.0.1 / http://localhost (उदाहरण के लिए https://api.example.com/v1)।",
  "OpenRouter API mode": "OpenRouter API मोड",
  "Audio Transcriptions uses Whisper-compatible endpoints. Chat Completions sends base64 audio to multimodal chat models and supports strict provider pinning.":
    "Audio Transcriptions Whisper-संगत एंडपॉइंट उपयोग करता है। Chat Completions मल्टीमॉडल चैट मॉडल को base64 ऑडियो भेजता है और सख्त प्रदाता पिनिंग का समर्थन करता है।",
  "Custom API mode": "कस्टम API मोड",
  "Use Audio Transcriptions for OpenAI-compatible /audio/transcriptions endpoints, or Chat Completions for audio-capable chat models.":
    "OpenAI-संगत /audio/transcriptions एंडपॉइंट के लिए Audio Transcriptions, या ऑडियो-सक्षम चैट मॉडल के लिए Chat Completions उपयोग करें।",
  "Audio Transcriptions": "ऑडियो ट्रांसक्रिप्शन",
  "Chat Completions": "Chat Completions",
  "Transcription model": "ट्रांसक्रिप्शन मॉडल",
  "Enter a Groq model ID without the openai/ prefix, such as whisper-large-v3-turbo.":
    "openai/ उपसर्ग के बिना Groq मॉडल ID दर्ज करें, जैसे whisper-large-v3-turbo।",
  "Enter a DeepInfra model ID in org/model format, such as openai/whisper-large-v3-turbo.":
    "org/model प्रारूप में DeepInfra मॉडल ID दर्ज करें, जैसे openai/whisper-large-v3-turbo।",
  "Enter a model ID or click Fetch models to browse compatible models.":
    "मॉडल ID दर्ज करें या संगत मॉडल देखने के लिए मॉडल लाएं पर क्लिक करें।",
  "Fetch models": "मॉडल लाएं",
  "Fetching models…": "मॉडल लाए जा रहे हैं…",
  "Choose a discovered model": "खोजा गया मॉडल चुनें",
  "Select a fetched model…": "लाया गया मॉडल चुनें…",
  "Found {count} compatible models.": "{count} संगत मॉडल मिले।",
  "No compatible models were returned. You can still enter a model ID manually.":
    "कोई संगत मॉडल नहीं मिला। आप फिर भी मैन्युअल रूप से मॉडल ID दर्ज कर सकते हैं।",
  "Pin provider (optional)": "प्रदाता पिन करें (वैकल्पिक)",
  "Restrict OpenRouter Chat Completions to a specific upstream provider slug (for example deepinfra or google-vertex). Leave empty for default routing.":
    "OpenRouter Chat Completions को किसी विशिष्ट अपस्ट्रीम प्रदाता स्लग (जैसे deepinfra या google-vertex) तक सीमित करें। डिफ़ॉल्ट रूटिंग के लिए खाली छोड़ें।",
  "Optional upstream provider slug sent in the provider field when supported by your endpoint.":
    "एंडपॉइंट द्वारा समर्थित होने पर provider फ़ील्ड में भेजा जाने वाला वैकल्पिक प्रदाता स्लग।",
  "Strict mode (never fall back)": "सख्त मोड (कोई फ़ॉलबैक नहीं)",
  "Requires Chat Completions and a pinned provider (or model:provider shorthand). Blocks requests instead of letting OpenRouter fall back to another provider.":
    "Chat Completions और पिन किए गए प्रदाता (या model:provider) की आवश्यकता है। OpenRouter को दूसरे प्रदाता पर जाने देने के बजाय अनुरोध रोकता है।",
  "Response format": "प्रतिक्रिया प्रारूप",
  "verbose_json returns real segment and word timestamps. Plain json is accepted only if the provider includes timestamps.":
    "verbose_json वास्तविक खंड और शब्द टाइमस्टैम्प लौटाता है। सादा json तभी स्वीकार होता है जब प्रदाता टाइमस्टैम्प शामिल करे।",
  "Word-level timestamps": "शब्द-स्तरीय टाइमस्टैम्प",
  "Request word timing in addition to segment timing for cleaner speech-based subtitle breaks.":
    "स्वच्छ भाषण-आधारित सबटाइटल ब्रेक के लिए खंड समय के साथ शब्द समय का अनुरोध करता है।",
  "Endpoint supports /audio/translations": "एंडपॉइंट /audio/translations का समर्थन करता है",
  "Enable only if your custom server implements the OpenAI /audio/translations endpoint.":
    "तभी चालू करें जब आपका कस्टम सर्वर OpenAI /audio/translations एंडपॉइंट लागू करता हो।",
  "Translate speech to English": "भाषण का अंग्रेज़ी में अनुवाद करें",
  "Send audio to /audio/translations instead of /audio/transcriptions.":
    "ऑडियो को /audio/transcriptions के बजाय /audio/translations पर भेजता है।",
  "Spoken language (optional)": "बोली जाने वाली भाषा (वैकल्पिक)",
  "Base ISO code without region (for example en, ja, pt). Leave empty to auto-detect.":
    "क्षेत्र के बिना मूल ISO कोड (उदाहरण en, ja, hi)। स्वतः पहचान के लिए खाली छोड़ें।",
  "ISO language code (for example en, ja, pt-BR). Leave empty to auto-detect.":
    "ISO भाषा कोड (उदाहरण en, ja, hi-IN)। स्वतः पहचान के लिए खाली छोड़ें।",
  "Auto-detect": "स्वतः पहचानें",
  "Vocabulary prompt (optional)": "शब्दावली संकेत (वैकल्पिक)",
  "Proper nouns, character names, or terminology hints sent to the model ({used}/{max} characters).":
    "मॉडल को भेजे गए व्यक्तिवाचक संज्ञा, पात्रों के नाम या शब्दावली संकेत ({used}/{max} वर्ण)।",
  "Optional names, places, or domain terms…": "वैकल्पिक नाम, स्थान या विशिष्ट शब्द…",
  "Extra headers (JSON, X-* only)": "अतिरिक्त हेडर (JSON, केवल X-*)",
  "Optional JSON object with custom X-* headers (single-line, max 1024 chars). Authorization, Host, and Cookie are always blocked.":
    "कस्टम X-* हेडर के साथ वैकल्पिक JSON ऑब्जेक्ट (एक पंक्ति, अधिकतम 1024 वर्ण)। Authorization, Host और Cookie हमेशा अवरुद्ध हैं।",
  "Test with audio file": "ऑडियो फ़ाइल से जांचें",
  "Pick a short local audio clip (up to 2 MB) to verify your provider, key, model, and real timestamp output before using it on videos.":
    "वीडियो पर उपयोग करने से पहले अपने प्रदाता, कुंजी, मॉडल और वास्तविक टाइमस्टैम्प की जांच के लिए एक छोटी स्थानीय ऑडियो क्लिप (2 MB तक) चुनें।",
  "Choose a short audio file (max 2 MB)": "छोटी ऑडियो फ़ाइल चुनें (अधिकतम 2 MB)",
  "Could not open the file picker. Try again.": "फ़ाइल चयनकर्ता नहीं खुल सका। पुनः प्रयास करें।",
  "Testing audio…": "ऑडियो जांचा जा रहा है…",
  "Transcription test succeeded": "ट्रांसक्रिप्शन परीक्षण सफल रहा",
  Language: "भाषा",
  "Not reported": "रिपोर्ट नहीं की गई",
  Segments: "खंड",
  "Timed words": "समयबद्ध शब्द",
  "Generated subtitle layout": "जनरेट किए गए सबटाइटल का लेआउट",
  "Control how generated transcripts are grouped into subtitle cues and wrapped into lines.":
    "नियंत्रित करें कि जनरेट किए गए ट्रांसक्रिप्ट को सबटाइटल क्यू और पंक्तियों में कैसे बांटा जाए।",
  "Subtitle break style": "सबटाइटल विभाजन शैली",
  "Speech pauses groups words naturally at pauses and punctuation. Word count splits strictly by word limit. Provider segments keeps the provider's original cues.":
    "वाक् विराम विरामों और विराम चिह्नों पर शब्दों को स्वाभाविक रूप से समूहित करता है। शब्द गणना सख्ती से शब्द सीमा पर बांटती है। प्रदाता खंड मूल खंड रखता है।",
  "Speech pauses": "वाक् विराम",
  "Word count": "शब्द गणना",
  "Provider segments": "प्रदाता खंड",
  "Words per subtitle cue": "प्रति सबटाइटल शब्द",
  "Maximum number of words in each subtitle cue (1–40).":
    "प्रत्येक सबटाइटल क्यू में अधिकतम शब्दों की संख्या (1–40)।",
  "Maximum words per line": "प्रति पंक्ति अधिकतम शब्द",
  "Wrap cues onto a second line after this many words (0–40). Set to 0 to disable line wrapping.":
    "इतने शब्दों के बाद दूसरी पंक्ति में ले जाएं (0–40)। पंक्ति लपेटना बंद करने के लिए 0 सेट करें।",
  "Audio & delivery": "ऑडियो और डिलीवरी",
  "Advanced audio splitting, upload format, concurrency, and timeout settings for Stage 2 video transcription.":
    "ऑडियो विभाजन, अपलोड प्रारूप, समानांतरता और टाइमआउट की उन्नत सेटिंग्स।",
  "Advanced audio and delivery options": "उन्नत ऑडियो और डिलीवरी विकल्प",
  "Delivery mode, MP3/FLAC format per route profile, chunk duration, parallel requests, upload size limit, and timeout.":
    "डिलीवरी मोड, प्रति रूट प्रोफ़ाइल MP3/FLAC प्रारूप, भाग अवधि, समानांतर अनुरोध, अपलोड सीमा और टाइमआउट।",
  "Subtitle delivery mode": "सबटाइटल डिलीवरी मोड",
  "Progressive shows subtitles chunk by chunk as they finish. Complete waits until the entire video is transcribed.":
    "प्रगतिशील पूरा होते ही भाग-दर-भाग सबटाइटल दिखाता है। पूर्ण पूरे वीडियो के ट्रांसक्राइब होने तक प्रतीक्षा करता है।",
  Progressive: "प्रगतिशील",
  Complete: "पूर्ण",
  "Audio format for this route": "इस रूट के लिए ऑडियो प्रारूप",
  "Saved independently for the current provider, endpoint, mode, model, and pin combination. Default is MP3.":
    "वर्तमान प्रदाता, एंडपॉइंट, मोड, मॉडल और पिन संयोजन के लिए अलग से सहेजा जाता है। डिफ़ॉल्ट MP3 है।",
  "({count} custom route profile(s) saved)": "({count} कस्टम रूट प्रोफ़ाइल सहेजी गईं)",
  "Audio upload mode": "ऑडियो अपलोड मोड",
  "Split into chunks is safer for long videos and enables progressive subtitles. Whole audio sends a single request when within the size limit.":
    "भागों में बांटना लंबे वीडियो के लिए सुरक्षित है और प्रगतिशील सबटाइटल सक्षम करता है। पूरा ऑडियो आकार सीमा में होने पर एक ही अनुरोध भेजता है।",
  Chunks: "भागों में",
  "Whole audio": "पूरा ऑडियो",
  "Chunk duration (seconds)": "भाग अवधि (सेकंड)",
  "Length of each audio part when sending in chunks (5–1200 seconds).":
    "भागों में भेजते समय प्रत्येक ऑडियो हिस्से की लंबाई (5–1200 सेकंड)।",
  "Parallel requests": "समानांतर अनुरोध",
  "Number of audio chunks transcribed at the same time (1–3). Keep at 1 to avoid rate limits.":
    "एक साथ ट्रांसक्राइब किए जाने वाले ऑडियो भागों की संख्या (1–3)। दर सीमा से बचने के लिए 1 रखें।",
  "Maximum upload size (MB)": "अधिकतम अपलोड आकार (MB)",
  "Hard limit per uploaded audio part (1–100 MB).":
    "प्रत्येक अपलोड किए गए ऑडियो हिस्से की सख्त सीमा (1–100 MB)।",
  "Request timeout (seconds)": "अनुरोध टाइमआउट (सेकंड)",
  "Maximum time to wait for a single transcription request (10–600 seconds). Harbor never retries automatically.":
    "एक ट्रांसक्रिप्शन अनुरोध के लिए अधिकतम प्रतीक्षा समय (10–600 सेकंड)। Harbor कभी अपने आप पुनः प्रयास नहीं करता।",
  "Maximum time to wait for a single transcription request (10–600 seconds). Timeouts are never retried automatically.":
    "एकल ट्रांसक्रिप्शन अनुरोध के लिए अधिकतम प्रतीक्षा समय (10–600 सेकंड)। टाइमआउट पर कभी अपने आप पुनः प्रयास नहीं किया जाता।",
  "Auto-retry on rate limit (HTTP 429)": "दर सीमा (HTTP 429) पर स्वतः पुनः प्रयास",
  "Automatically wait and retry only when the provider replies with HTTP 429 (rate limit). Never retries auth errors, timeouts, or network failures.":
    "केवल तभी प्रतीक्षा कर स्वतः पुनः प्रयास करता है जब प्रदाता HTTP 429 (दर सीमा) लौटाता है। प्रमाणीकरण त्रुटि, टाइमआउट या नेटवर्क विफलता पर कभी नहीं।",
  "Retry delay (seconds)": "पुनः प्रयास विलंब (सेकंड)",
  "Default wait before retrying after HTTP 429 when the provider does not send a Retry-After time (5–300 seconds). Waits over 5 minutes stop immediately and keep partial progress.":
    "प्रदाता द्वारा Retry-After समय न भेजने पर HTTP 429 के बाद डिफ़ॉल्ट प्रतीक्षा (5–300 सेकंड)। 5 मिनट से अधिक की प्रतीक्षा तुरंत रुककर आंशिक प्रगति सहेजती है।",
  "Max retries per part": "प्रति भाग अधिकतम पुनः प्रयास",
  "Maximum automatic retries per audio part on HTTP 429 before stopping and saving partial progress (1–10).":
    "रुकने और आंशिक प्रगति सहेजने से पहले HTTP 429 पर प्रति ऑडियो भाग अधिकतम स्वतः प्रयास (1–10)।",
  "Save folder & cache": "सेव फ़ोल्डर और कैश",
  "Choose where generated subtitle files and reusable transcription cache are stored. Keeping the cache inside your save folder lets Google Drive Desktop or OneDrive sync it across computers.":
    "चुनें कि जनरेट की गई सबटाइटल फ़ाइलें और पुन: प्रयोज्य कैश कहाँ सहेजे जाएं। सेव फ़ोल्डर में कैश रखने से Google Drive Desktop या OneDrive इसे कंप्यूटरों में सिंक कर सकते हैं।",
  "Subtitle save folder": "सबटाइटल सेव फ़ोल्डर",
  "Harbor app data folder": "Harbor ऐप डेटा फ़ोल्डर",
  "Store reusable cache in save folder": "सेव फ़ोल्डर में पुन: प्रयोज्य कैश सहेजें",
  "Save the reusable AI transcription cache inside the folder above so cloud tools like Google Drive Desktop or OneDrive can sync it automatically.":
    "पुन: प्रयोज्य AI ट्रांसक्रिप्शन कैश को ऊपर दिए गए फ़ोल्डर में सहेजता है ताकि Google Drive Desktop या OneDrive इसे अपने आप सिंक कर सकें।",
  "Export subtitle format": "सबटाइटल निर्यात प्रारूप",
  "File format used when saving generated subtitles to disk.":
    "डिस्क पर जनरेट किए गए सबटाइटल सहेजते समय उपयोग किया जाने वाला फ़ाइल प्रारूप।",
  "Auto-save generated subtitles": "जनरेट सबटाइटल स्वतः सहेजें",
  "Automatically write finished subtitles into the save folder above.":
    "तैयार सबटाइटल को ऊपर दिए गए सेव फ़ोल्डर में अपने आप लिखता है।",
  "Enable transcription cache": "ट्रांसक्रिप्शन कैश सक्षम करें",
  "Reuse previous transcriptions for the same video and model so you do not pay twice for the same audio.":
    "एक ही वीडियो और मॉडल के लिए पिछले ट्रांसक्रिप्शन का पुनः उपयोग करता है ताकि आपको एक ही ऑडियो के लिए दो बार भुगतान न करना पड़े।",
  "Cache status": "कैश स्थिति",
  "Default internal cache folder": "डिफ़ॉल्ट आंतरिक कैश फ़ोल्डर",
  "Reading cache status…": "कैश स्थिति पढ़ी जा रही है…",
  "Cache is empty · 0 B": "कैश खाली है · 0 B",
  "{complete} complete, {partial} resumable · {size}":
    "{complete} पूर्ण, {partial} पुनरारंभ योग्य · {size}",
  "{complete} cached subtitle(s) · {size}": "{complete} कैश किए गए सबटाइटल · {size}",
  "Clear cache": "कैश साफ़ करें",
  "Clear AI subtitle cache?": "AI सबटाइटल कैश साफ़ करें?",
  "This removes all cached complete and resumable AI transcriptions inside the cache folder.":
    "यह कैश फ़ोल्डर के अंदर सभी पूर्ण और पुनरारंभ योग्य AI ट्रांसक्रिप्शन हटा देता है।",
  "Exported .srt and .vtt files already saved in your subtitle save folder will not be deleted.":
    "आपके सबटाइटल सेव फ़ोल्डर में पहले से सहेजी गई .srt और .vtt फ़ाइलें नहीं हटाई जाएंगी।",
  "Clearing…": "साफ़ हो रहा है…",
  "Could not clear the AI subtitle cache.": "AI सबटाइटल कैश साफ़ नहीं हो सका।",
  "Prefer cached AI subtitles on load": "लोड होने पर कैश किए गए AI सबटाइटल चुनें",
  "Automatically load and select a complete cached AI subtitle matching the exact video release and active audio track at zero API cost.":
    "बिना किसी API लागत के सटीक वीडियो रिलीज़ और सक्रिय ऑडियो ट्रैक से मेल खाने वाला पूर्ण कैश AI सबटाइटल अपने आप लोड और चयन करता है।",
  "AI Subtitles": "AI सबटाइटल",
  "Generate AI subtitles": "AI सबटाइटल जनरेट करें",
  "Resume AI generation": "AI जनरेशन फिर से शुरू करें",
  "Resume AI generation ({done}/{total})": "AI जनरेशन फिर से शुरू करें ({done}/{total})",
  Regenerate: "फिर से जनरेट करें",
  "Unavailable for live streams": "लाइव स्ट्रीम के लिए उपलब्ध नहीं",
  "Set your {provider} API key in Settings → Languages → Subtitle generation.":
    "Settings → Languages → Subtitle generation में अपनी {provider} API कुंजी सेट करें।",
  "Extracting audio…": "ऑडियो निकाला जा रहा है…",
  "Resuming ({done}/{total})…": "फिर से शुरू हो रहा है ({done}/{total})…",
  "Transcribing part {current}/{total} ({percent}%)…":
    "भाग {current}/{total} ट्रांसक्राइब हो रहा है ({percent}%)…",
  "Rate limited — retrying part {current}/{total} in {seconds}s…":
    "दर सीमा — भाग {current}/{total} {seconds}s में फिर से प्रयास…",
  "Rate limited — retrying in {seconds}s…": "दर सीमा — {seconds}s में फिर से प्रयास…",
  "Formatting subtitles…": "सबटाइटल फ़ॉर्मेट हो रहे हैं…",
  "Other release · Auto-Sync recommended": "अन्य रिलीज़ · Auto-Sync अनुशंसित",
  "AI · {percent}%": "AI · {percent}%",
  "Enable automatic AI subtitle generation?": "स्वचालित AI सबटाइटल जनरेशन सक्षम करें?",
  "This setting can send audio to your configured API provider automatically when videos start playing.":
    "वीडियो चलने पर यह सेटिंग आपके कॉन्फ़िगर किए गए API प्रदाता को अपने आप ऑडियो भेज सकती है।",
  "Enable automatic mode": "स्वचालित मोड सक्षम करें",
  "In Always mode, Harbor will request AI transcription even when subtitles already exist, which consumes API credits on every eligible video.":
    "हमेशा मोड में, सबटाइटल पहले से मौजूद होने पर भी Harbor AI ट्रांसक्रिप्शन का अनुरोध करेगा, जिससे हर उपयुक्त वीडियो पर API क्रेडिट खर्च होगा।",
  "In When missing mode, Harbor will request AI transcription whenever no matching subtitle is found, which consumes API credits automatically.":
    "कमी होने पर मोड में, जब कोई मेल खाने वाला सबटाइटल नहीं मिलेगा तब Harbor AI ट्रांसक्रिप्शन मांगेगा, जिससे अपने आप API क्रेडिट खर्च होगा।",
  "Tip: You can keep the maximum video length limit enabled or leave Automatic generation set to Off to generate subtitles manually.":
    "सुझाव: आप अधिकतम वीडियो लंबाई सीमा चालू रख सकते हैं या मैन्युअल रूप से जनरेट करने के लिए स्वचालित जनरेशन बंद रख सकते हैं।",
  "AI subtitles": "AI सबटाइटल",
  "AI Extracting…": "AI निकाल रहा है…",
  "AI Resuming {done}/{total}": "AI फिर शुरू {done}/{total}",
  "AI {percent}% ({done}/{total})": "AI {percent}% ({done}/{total})",
  "AI {percent}%": "AI {percent}%",
  "AI Retry {seconds}s": "AI पुनः प्रयास {seconds}s",
  "AI Formatting…": "AI फ़ॉर्मेटिंग…",
  "AI subtitles ready": "AI सबटाइटल तैयार हैं",
  "AI subtitles failed": "AI सबटाइटल विफल",
  "AI subtitles ({percent}%) — click for options":
    "AI सबटाइटल ({percent}%) — विकल्पों के लिए क्लिक करें",
  "AI subtitles: On (right-click for options)":
    "AI सबटाइटल: चालू (विकल्पों के लिए राइट-क्लिक करें)",
  "AI subtitles: Off (click to enable)": "AI सबटाइटल: बंद (चालू करने के लिए क्लिक करें)",
  "Resume AI subtitles (right-click for options)":
    "AI सबटाइटल फिर से शुरू करें (विकल्पों के लिए राइट-क्लिक करें)",
  "Generate AI subtitles (right-click for options)":
    "AI सबटाइटल जनरेट करें (विकल्पों के लिए राइट-क्लिक करें)",
  "Turn AI subtitles off": "AI सबटाइटल बंद करें",
  "Turn AI subtitles on": "AI सबटाइटल चालू करें",
  "Cancel generation": "जनरेशन रद्द करें",
  "Regenerate from scratch": "शुरू से फिर जनरेट करें",
  "Open save folder": "सेव फ़ोल्डर खोलें",
  "Subtitle generation settings": "सबटाइटल जनरेशन सेटिंग्स",
  "Part {current}/{total}": "भाग {current}/{total}",
  "Generate / toggle AI subtitles": "AI सबटाइटल जनरेट / टॉगल करें",
  "Start AI subtitle generation (or resume partial progress), or toggle the ready AI subtitle on and off.":
    "AI सबटाइटल जनरेशन शुरू करें (या आंशिक प्रगति जारी रखें), या तैयार AI सबटाइटल चालू/बंद करें।",
  "Regenerate AI subtitles": "AI सबटाइटल फिर से जनरेट करें",
  "Generate AI subtitles from scratch for the current video, ignoring cached results.":
    "कैश किए गए परिणामों को अनदेखा करके वर्तमान वीडियो के लिए शुरू से AI सबटाइटल जनरेट करें।",
  "AI subtitle generation is disabled or unavailable here.":
    "AI सबटाइटल जनरेशन यहाँ अक्षम या अनुपलब्ध है।",
  Generating: "जनरेट हो रहा है",
  "Rate limited": "दर सीमित",
  "Progress indicator style": "प्रगति संकेतक शैली",
  "Choose between the compact floating pill or a minimal icon-and-text label over the video.":
    "वीडियो के ऊपर कॉम्पैक्ट फ्लोटिंग पिल या न्यूनतम आइकन-और-टेक्स्ट लेबल में से चुनें।",
  "Compact pill": "कॉम्पैक्ट पिल",
  "Minimal (icon & text only)": "न्यूनतम (केवल आइकन और टेक्स्ट)",
  "Progress indicator visibility": "प्रगति संकेतक दृश्यता",
  "Control when the on-screen progress indicator appears during subtitle generation.":
    "नियंत्रित करें कि सबटाइटल जनरेशन के दौरान स्क्रीन पर प्रगति संकेतक कब दिखे।",
  "Always while generating": "जनरेट करते समय हमेशा",
  "Only with player controls": "केवल प्लेयर नियंत्रणों के साथ",
  Hidden: "छिपा हुआ",
  "Progress indicator opacity": "प्रगति संकेतक अपारदर्शिता",
  "Adjust transparency of the on-screen progress indicator (25%–100%).":
    "स्क्रीन पर प्रगति संकेतक की पारदर्शिता समायोजित करें (25%–100%)।",
  "Prioritize current playback position": "वर्तमान प्लेबैक स्थिति को प्राथमिकता दें",
  "When generating or resuming mid-video, transcribe from your current playback position to the end first, then automatically fill in any earlier missing parts.":
    "वीडियो के बीच में जनरेट या फिर से शुरू करते समय, पहले वर्तमान प्लेबैक स्थिति से अंत तक ट्रांसक्राइब करें, फिर शुरुआती छूटे हिस्से अपने आप भरें।",
  Automation: "स्वचालन",
  "Automation rule for this title": "इस शीर्षक के लिए स्वचालन नियम",
  "Follow global default": "वैश्विक डिफ़ॉल्ट अपनाएं",
  "Always auto-generate": "हमेशा स्वतः जनरेट करें",
  "Auto-generate if missing": "कमी होने पर स्वतः जनरेट करें",
  "Never auto-generate": "कभी स्वतः जनरेट न करें",
  "Auto-generate for this session": "इस सत्र के लिए स्वतः जनरेट करें",
  "Auto: Always (series rule)": "स्वतः: हमेशा (सीरीज़ नियम)",
  "Auto: When missing (series rule)": "स्वतः: कमी पर (सीरीज़ नियम)",
  "Auto: Never (series rule)": "स्वतः: कभी नहीं (सीरीज़ नियम)",
  "Auto: Always (global)": "स्वतः: हमेशा (वैश्विक)",
  "Auto: When missing (global)": "स्वतः: कमी पर (वैश्विक)",
  "Auto: On for this session": "स्वतः: इस सत्र के लिए चालू",
  "Auto-AI skipped (subtitle available)": "स्वतः-AI छोड़ा गया (सबटाइटल उपलब्ध)",
  "Auto-AI paused (long video)": "स्वतः-AI रुका (लंबा वीडियो)",
  "Long video ({minutes} min)": "लंबा वीडियो ({minutes} मिनट)",
  "Automatic AI subtitle generation paused to protect your API credits.":
    "आपके API क्रेडिट की सुरक्षा के लिए स्वचालित AI सबटाइटल जनरेशन रोका गया।",
  "Generate now": "अभी जनरेट करें",
  "Not now": "अभी नहीं",
  "Saved override": "सहेजा गया नियम",
  "Mode for {title}": "{title} के लिए मोड",
  Never: "कभी नहीं",
  "Auto-generate": "स्वतः जनरेट",
  "Auto-generate AI subtitles": "AI सबटाइटल स्वतः जनरेट करें",
  "Automatic modes spend API credits. Manage API keys in desktop Settings.":
    "स्वचालित मोड API क्रेडिट खर्च करते हैं। डेस्कटॉप सेटिंग्स में API कुंजियाँ प्रबंधित करें।",
  "You can bind extra player actions (such as Generate / toggle AI subtitles and Regenerate AI subtitles) or button combinations under Hotkeys.":
    "आप Hotkeys के अंतर्गत अतिरिक्त प्लेयर क्रियाएं (जैसे AI सबटाइटल जनरेट / टॉगल करें और AI सबटाइटल फिर से जनरेट करें) या बटन संयोजन बाइंड कर सकते हैं।",
  "Could not open that folder. Check that the folder exists.":
    "यह फ़ोल्डर नहीं खोला जा सका। जाँचें कि फ़ोल्डर मौजूद है या नहीं।",
};

export default aiSubtitles;
