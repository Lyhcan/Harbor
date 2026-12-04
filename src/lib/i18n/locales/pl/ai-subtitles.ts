// Native AI subtitle generation settings.
const aiSubtitles: Record<string, string> = {
  Generation: "Generowanie",
  "Subtitle generation": "Generowanie napisów",
  "Native AI subtitle generation runs in the Harbor desktop app on Windows, macOS, and Linux.":
    "Natywne generowanie napisów AI działa w aplikacji desktopowej Harbor na Windows, macOS i Linux.",
  "Open Harbor on a desktop computer to configure transcription providers, test audio clips, and manage your subtitle save folder.":
    "Otwórz Harbor na komputerze stacjonarnym, aby skonfigurować dostawców transkrypcji, przetestować klipy audio i zarządzać folderem zapisu napisów.",
  "Generate synchronized subtitles natively using your own transcription API provider. API keys are stored separately in Harbor's local secure vault.":
    "Generuj zsynchronizowane napisy natywnie, korzystając z własnego dostawcy API transkrypcji. Klucze API są zapisywane osobno w lokalnym bezpiecznym skarbcu Harbor.",
  "Enable AI subtitle generation": "Włącz generowanie napisów AI",
  "Turns on Harbor's built-in AI subtitle generation settings and prepares the feature for playback.":
    "Włącza wbudowane ustawienia generowania napisów AI w Harbor i przygotowuje funkcję do odtwarzania.",
  "Show AI subtitles button in player": "Pokaż przycisk napisów AI w odtwarzaczu",
  "Display a quick button in the player bar to generate subtitles on demand (activates in the player integration stage).":
    "Wyświetla szybki przycisk na pasku odtwarzacza do generowania napisów na żądanie.",
  "Activate generated subtitle track automatically":
    "Automatycznie włącz wygenerowaną ścieżkę napisów",
  "Select the newly generated subtitle track automatically as soon as it is ready.":
    "Automatycznie wybiera nowo wygenerowaną ścieżkę napisów, gdy tylko będzie gotowa.",
  "Automatic generation": "Automatyczne generowanie",
  "Choose whether Harbor should start generating subtitles automatically when playback begins. Automatic modes send audio to your API provider and use API credits.":
    "Wybierz, czy Harbor ma automatycznie rozpoczynać generowanie napisów po uruchomieniu odtwarzania. Tryby automatyczne wysyłają dźwięk do dostawcy API i zużywają środki API.",
  Off: "Wyłączone",
  "When missing": "Gdy brakuje",
  Always: "Zawsze",
  "Start delay (seconds)": "Opóźnienie startu (sekundy)",
  "Wait this many seconds after playback starts before automatic generation triggers (0–60 seconds).":
    "Czeka tyle sekund po rozpoczęciu odtwarzania przed uruchomieniem automatycznego generowania (0–60 sekund).",
  "Maximum video length (minutes)": "Maksymalna długość wideo (minuty)",
  "Skip automatic generation for videos longer than this limit to avoid unexpected API costs. Set to 0 for no limit (0–600 minutes).":
    "Pomija automatyczne generowanie dla filmów dłuższych niż ten limit, aby uniknąć niespodziewanych kosztów API. Ustaw 0, aby wyłączyć limit (0–600 minut).",
  "Per-series overrides": "Reguły dla seriali",
  "Saved series-specific rules override the global automatic generation setting.":
    "Zapisane reguły dla konkretnych seriali zastępują globalne ustawienie automatycznego generowania.",
  "No per-series overrides saved yet.": "Nie zapisano jeszcze żadnych reguł dla seriali.",
  Mode: "Tryb",
  inherit: "dziedzicz",
  always: "zawsze",
  missing: "gdy brakuje",
  never: "nigdy",
  "Remove override": "Usuń regułę",
  "AI transcription provider": "Dostawca transkrypcji AI",
  "Configure your transcription service, model, and optional hints. Harbor validates every setting before sending any audio and never retries or switches providers silently.":
    "Skonfiguruj usługę transkrypcji, model i opcjonalne podpowiedzi. Harbor sprawdza każde ustawienie przed wysłaniem dźwięku i nigdy nie ponawia prób ani nie zmienia dostawcy po cichu.",
  "Transcription provider": "Dostawca transkrypcji",
  "Each provider keeps its own separate API key in Harbor's secure vault so switching providers never overwrites another key.":
    "Każdy dostawca przechowuje własny oddzielny klucz API w bezpiecznym skarbcu Harbor, więc zmiana dostawcy nigdy nie nadpisuje innego klucza.",
  "Custom API": "Własne API",
  "OpenRouter API key": "Klucz API OpenRouter",
  "Groq API key": "Klucz API Groq",
  "DeepInfra API key": "Klucz API DeepInfra",
  "Custom API key": "Klucz własnego API",
  "Paste your DeepInfra API key": "Wklej swój klucz API DeepInfra",
  "Paste your API key (optional on localhost)": "Wklej swój klucz API (opcjonalne dla localhost)",
  "OpenRouter keys": "Klucze OpenRouter",
  "Groq Console": "Konsola Groq",
  "DeepInfra API keys": "Klucze API DeepInfra",
  "Saved only in Harbor's local secure vault (secrets.json), never in settings.json, browser storage, or backups.":
    "Zapisywany wyłącznie w lokalnym bezpiecznym skarbcu Harbor (secrets.json), nigdy w settings.json, pamięci przeglądarki ani kopiach zapasowych.",
  "Could not save the API key to Harbor's secure vault.":
    "Nie udało się zapisać klucza API w bezpiecznym skarbcu Harbor.",
  "API base URL": "Bazowy adres URL API",
  "HTTPS endpoint, or http://127.0.0.1 / http://localhost for a local server (for example https://api.example.com/v1).":
    "Punkt końcowy HTTPS lub http://127.0.0.1 / http://localhost dla lokalnego serwera (np. https://api.example.com/v1).",
  "OpenRouter API mode": "Tryb API OpenRouter",
  "Audio Transcriptions uses Whisper-compatible endpoints. Chat Completions sends base64 audio to multimodal chat models and supports strict provider pinning.":
    "Audio Transcriptions korzysta z punktów końcowych zgodnych z Whisper. Chat Completions wysyła dźwięk base64 do multimodalnych modeli czatu i obsługuje ścisłe przypięcie dostawcy.",
  "Custom API mode": "Tryb własnego API",
  "Use Audio Transcriptions for OpenAI-compatible /audio/transcriptions endpoints, or Chat Completions for audio-capable chat models.":
    "Użyj Audio Transcriptions dla punktów końcowych /audio/transcriptions zgodnych z OpenAI lub Chat Completions dla modeli czatu obsługujących dźwięk.",
  "Audio Transcriptions": "Transkrypcje audio",
  "Chat Completions": "Chat Completions",
  "Transcription model": "Model transkrypcji",
  "Enter a Groq model ID without the openai/ prefix, such as whisper-large-v3-turbo.":
    "Wpisz identyfikator modelu Groq bez prefiksu openai/, np. whisper-large-v3-turbo.",
  "Enter a DeepInfra model ID in org/model format, such as openai/whisper-large-v3-turbo.":
    "Wpisz identyfikator modelu DeepInfra w formacie org/model, np. openai/whisper-large-v3-turbo.",
  "Enter a model ID or click Fetch models to browse compatible models.":
    "Wpisz identyfikator modelu lub kliknij Pobierz modele, aby przeglądać zgodne modele.",
  "Fetch models": "Pobierz modele",
  "Fetching models…": "Pobieranie modeli…",
  "Choose a discovered model": "Wybierz wykryty model",
  "Select a fetched model…": "Wybierz pobrany model…",
  "Found {count} compatible models.": "Znaleziono {count} zgodnych modeli.",
  "No compatible models were returned. You can still enter a model ID manually.":
    "Nie zwrócono żadnych zgodnych modeli. Nadal możesz wpisać identyfikator modelu ręcznie.",
  "Pin provider (optional)": "Przypnij dostawcę (opcjonalnie)",
  "Restrict OpenRouter Chat Completions to a specific upstream provider slug (for example deepinfra or google-vertex). Leave empty for default routing.":
    "Ogranicza OpenRouter Chat Completions do konkretnego dostawcy nadrzędnego (np. deepinfra lub google-vertex). Pozostaw puste dla domyślnego trasowania.",
  "Optional upstream provider slug sent in the provider field when supported by your endpoint.":
    "Opcjonalny identyfikator dostawcy wysyłany w polu provider, jeśli obsługuje go punkt końcowy.",
  "Strict mode (never fall back)": "Tryb ścisły (bez dostawcy zapasowego)",
  "Requires Chat Completions and a pinned provider (or model:provider shorthand). Blocks requests instead of letting OpenRouter fall back to another provider.":
    "Wymaga trybu Chat Completions i przypiętego dostawcy (lub zapisu model:provider). Blokuje żądania zamiast pozwalać OpenRouterowi na przełączenie na innego dostawcę.",
  "Response format": "Format odpowiedzi",
  "verbose_json returns real segment and word timestamps. Plain json is accepted only if the provider includes timestamps.":
    "verbose_json zwraca rzeczywiste znaczniki czasu segmentów i słów. Zwykły json jest akceptowany tylko wtedy, gdy dostawca dołącza znaczniki czasu.",
  "Word-level timestamps": "Znaczniki czasu dla słów",
  "Request word timing in addition to segment timing for cleaner speech-based subtitle breaks.":
    "Żąda czasów poszczególnych słów oprócz segmentów, co zapewnia naturalniejszy podział napisów.",
  "Endpoint supports /audio/translations": "Punkt końcowy obsługuje /audio/translations",
  "Enable only if your custom server implements the OpenAI /audio/translations endpoint.":
    "Włącz tylko wtedy, gdy Twój własny serwer obsługuje punkt końcowy OpenAI /audio/translations.",
  "Translate speech to English": "Przetłumacz mowę na angielski",
  "Send audio to /audio/translations instead of /audio/transcriptions.":
    "Wysyła dźwięk do /audio/translations zamiast do /audio/transcriptions.",
  "Spoken language (optional)": "Język mowy (opcjonalnie)",
  "Base ISO code without region (for example en, ja, pt). Leave empty to auto-detect.":
    "Podstawowy kod ISO bez regionu (np. en, ja, pl). Pozostaw puste, aby wykryć automatycznie.",
  "ISO language code (for example en, ja, pt-BR). Leave empty to auto-detect.":
    "Kod języka ISO (np. en, ja, pl). Pozostaw puste, aby wykryć automatycznie.",
  "Auto-detect": "Wykryj automatycznie",
  "Vocabulary prompt (optional)": "Podpowiedź słownictwa (opcjonalnie)",
  "Proper nouns, character names, or terminology hints sent to the model ({used}/{max} characters).":
    "Nazwy własne, imiona postaci lub wskazówki terminologiczne wysyłane do modelu ({used}/{max} znaków).",
  "Optional names, places, or domain terms…": "Opcjonalne nazwy, miejsca lub terminy…",
  "Extra headers (JSON, X-* only)": "Dodatkowe nagłówki (JSON, tylko X-*)",
  "Optional JSON object with custom X-* headers (single-line, max 1024 chars). Authorization, Host, and Cookie are always blocked.":
    "Opcjonalny obiekt JSON z własnymi nagłówkami X-* (jedna linia, maks. 1024 znaki). Authorization, Host i Cookie są zawsze zablokowane.",
  "Test with audio file": "Testuj z plikiem audio",
  "Pick a short local audio clip (up to 2 MB) to verify your provider, key, model, and real timestamp output before using it on videos.":
    "Wybierz krótki lokalny klip audio (do 2 MB), aby sprawdzić dostawcę, klucz, model i rzeczywiste znaczniki czasu przed użyciem na wideo.",
  "Choose a short audio file (max 2 MB)": "Wybierz krótki plik audio (maks. 2 MB)",
  "Could not open the file picker. Try again.":
    "Nie udało się otworzyć okna wyboru plików. Spróbuj ponownie.",
  "Testing audio…": "Testowanie audio…",
  "Transcription test succeeded": "Test transkrypcji powiódł się",
  Language: "Język",
  "Not reported": "Nie podano",
  Segments: "Segmenty",
  "Timed words": "Słowa z czasem",
  "Generated subtitle layout": "Układ wygenerowanych napisów",
  "Control how generated transcripts are grouped into subtitle cues and wrapped into lines.":
    "Określ, jak wygenerowane transkrypcje są dzielone na napisy i zawijane do wierszy.",
  "Subtitle break style": "Styl podziału napisów",
  "Speech pauses groups words naturally at pauses and punctuation. Word count splits strictly by word limit. Provider segments keeps the provider's original cues.":
    "Pauzy mowy naturalnie grupują słowa przy przerwach i interpunkcji. Liczba słów dzieli ściśle według limitu. Segmenty dostawcy zachowują oryginalny podział dostawcy.",
  "Speech pauses": "Pauzy mowy",
  "Word count": "Liczba słów",
  "Provider segments": "Segmenty dostawcy",
  "Words per subtitle cue": "Słowa na jeden napis",
  "Maximum number of words in each subtitle cue (1–40).":
    "Maksymalna liczba słów w każdym napisie (1–40).",
  "Maximum words per line": "Maks. słów w wierszu",
  "Wrap cues onto a second line after this many words (0–40). Set to 0 to disable line wrapping.":
    "Przenosi tekst do drugiego wiersza po tylu słowach (0–40). Ustaw 0, aby wyłączyć zawijanie.",
  "Audio & delivery": "Dźwięk i dostarczanie",
  "Advanced audio splitting, upload format, concurrency, and timeout settings for Stage 2 video transcription.":
    "Zaawansowane ustawienia podziału dźwięku, formatu wysyłki, równoległości i limitu czasu.",
  "Advanced audio and delivery options": "Zaawansowane opcje dźwięku i dostarczania",
  "Delivery mode, MP3/FLAC format per route profile, chunk duration, parallel requests, upload size limit, and timeout.":
    "Tryb dostarczania, format MP3/FLAC na profil trasy, długość fragmentu, równoległe żądania, limit wysyłki i limit czasu.",
  "Subtitle delivery mode": "Tryb dostarczania napisów",
  "Progressive shows subtitles chunk by chunk as they finish. Complete waits until the entire video is transcribed.":
    "Progresywny pokazuje napisy fragment po fragmencie w miarę postępu. Pełny czeka na transkrypcję całego filmu.",
  Progressive: "Progresywny",
  Complete: "Pełny",
  "Audio format for this route": "Format audio dla tej trasy",
  "Saved independently for the current provider, endpoint, mode, model, and pin combination. Default is MP3.":
    "Zapisywany niezależnie dla bieżącej kombinacji dostawcy, punktu końcowego, trybu, modelu i przypięcia. Domyślnie MP3.",
  "({count} custom route profile(s) saved)": "(zapisano {count} własnych profili tras)",
  "Audio upload mode": "Tryb wysyłania dźwięku",
  "Split into chunks is safer for long videos and enables progressive subtitles. Whole audio sends a single request when within the size limit.":
    "Podział na fragmenty jest bezpieczniejszy przy długich filmach i włącza napisy progresywne. Cały dźwięk wysyła jedno żądanie, jeśli mieści się w limicie.",
  Chunks: "Fragmenty",
  "Whole audio": "Cały dźwięk",
  "Chunk duration (seconds)": "Czas trwania fragmentu (sekundy)",
  "Length of each audio part when sending in chunks (5–1200 seconds).":
    "Długość każdej części audio przy wysyłaniu we fragmentach (5–1200 sekund).",
  "Parallel requests": "Żądania równoległe",
  "Number of audio chunks transcribed at the same time (1–3). Keep at 1 to avoid rate limits.":
    "Liczba fragmentów audio transkrybowanych jednocześnie (1–3). Pozostaw 1, aby uniknąć limitów.",
  "Maximum upload size (MB)": "Maksymalny rozmiar wysyłki (MB)",
  "Hard limit per uploaded audio part (1–100 MB).":
    "Sztywny limit dla jednej wysyłanej części audio (1–100 MB).",
  "Request timeout (seconds)": "Limit czasu żądania (sekundy)",
  "Maximum time to wait for a single transcription request (10–600 seconds). Harbor never retries automatically.":
    "Maksymalny czas oczekiwania na pojedyncze żądanie transkrypcji (10–600 sekund). Harbor nigdy nie ponawia prób automatycznie.",
  "Maximum time to wait for a single transcription request (10–600 seconds). Timeouts are never retried automatically.":
    "Maksymalny czas oczekiwania na pojedyncze żądanie transkrypcji (10–600 sekund). Przekroczenia czasu nigdy nie są ponawiane automatycznie.",
  "Auto-retry on rate limit (HTTP 429)": "Ponawiaj automatycznie przy limicie (HTTP 429)",
  "Automatically wait and retry only when the provider replies with HTTP 429 (rate limit). Never retries auth errors, timeouts, or network failures.":
    "Automatycznie czeka i ponawia próbę wyłącznie wtedy, gdy dostawca odpowie kodem HTTP 429 (limit żądań). Nigdy nie ponawia przy błędach logowania, limitach czasu ani błędach sieci.",
  "Retry delay (seconds)": "Opóźnienie ponowienia (sekundy)",
  "Default wait before retrying after HTTP 429 when the provider does not send a Retry-After time (5–300 seconds). Waits over 5 minutes stop immediately and keep partial progress.":
    "Domyślny czas oczekiwania przed ponowną próbą po HTTP 429, gdy dostawca nie poda Retry-After (5–300 sekund). Czasy powyżej 5 minut przerywają natychmiast z zachowaniem postępu częściowego.",
  "Max retries per part": "Maks. prób na część",
  "Maximum automatic retries per audio part on HTTP 429 before stopping and saving partial progress (1–10).":
    "Maksymalna liczba automatycznych prób na część audio przy HTTP 429 przed zatrzymaniem i zapisaniem postępu częściowego (1–10).",
  "Save folder & cache": "Folder zapisu i pamięć podręczna",
  "Choose where generated subtitle files and reusable transcription cache are stored. Keeping the cache inside your save folder lets Google Drive Desktop or OneDrive sync it across computers.":
    "Wybierz miejsce zapisu wygenerowanych napisów i pamięci podręcznej transkrypcji. Przechowywanie jej w folderze zapisu pozwala Google Drive Desktop lub OneDrive synchronizować ją między komputerami.",
  "Subtitle save folder": "Folder zapisu napisów",
  "Harbor app data folder": "Folder danych aplikacji Harbor",
  "Store reusable cache in save folder": "Zapisuj pamięć podręczną w folderze zapisu",
  "Save the reusable AI transcription cache inside the folder above so cloud tools like Google Drive Desktop or OneDrive can sync it automatically.":
    "Zapisuje pamięć podręczną transkrypcji AI w powyższym folderze, aby narzędzia chmurowe takie jak Google Drive Desktop lub OneDrive mogły ją automatycznie synchronizować.",
  "Export subtitle format": "Format eksportu napisów",
  "File format used when saving generated subtitles to disk.":
    "Format pliku używany przy zapisywaniu wygenerowanych napisów na dysk.",
  "Auto-save generated subtitles": "Automatycznie zapisuj wygenerowane napisy",
  "Automatically write finished subtitles into the save folder above.":
    "Automatycznie zapisuje ukończone napisy w powyższym folderze zapisu.",
  "Enable transcription cache": "Włącz pamięć podręczną transkrypcji",
  "Reuse previous transcriptions for the same video and model so you do not pay twice for the same audio.":
    "Ponownie wykorzystuje wcześniejsze transkrypcje dla tego samego filmu i modelu, aby nie płacić dwa razy za ten sam dźwięk.",
  "Cache status": "Stan pamięci podręcznej",
  "Default internal cache folder": "Domyślny wewnętrzny folder pamięci podręcznej",
  "Reading cache status…": "Odczytywanie stanu pamięci podręcznej…",
  "Cache is empty · 0 B": "Pamięć podręczna jest pusta · 0 B",
  "{complete} complete, {partial} resumable · {size}":
    "{complete} pełnych, {partial} do wznowienia · {size}",
  "{complete} cached subtitle(s) · {size}": "{complete} napisów w pamięci podręcznej · {size}",
  "Clear cache": "Wyczyść pamięć podręczną",
  "Clear AI subtitle cache?": "Wyczyścić pamięć podręczną napisów AI?",
  "This removes all cached complete and resumable AI transcriptions inside the cache folder.":
    "Spowoduje to usunięcie wszystkich pełnych i możliwych do wznowienia transkrypcji AI z folderu pamięci podręcznej.",
  "Exported .srt and .vtt files already saved in your subtitle save folder will not be deleted.":
    "Wyeksportowane pliki .srt i .vtt zapisane już w folderze zapisu napisów nie zostaną usunięte.",
  "Clearing…": "Czyszczenie…",
  "Could not clear the AI subtitle cache.": "Nie udało się wyczyścić pamięci podręcznej napisów AI.",
  "Prefer cached AI subtitles on load": "Preferuj zapisane napisy AI przy wczytywaniu",
  "Automatically load and select a complete cached AI subtitle matching the exact video release and active audio track at zero API cost.":
    "Automatycznie wczytuje i wybiera pełne zapisane napisy AI dopasowane do dokładnej wersji wideo i aktywnej ścieżki audio bez kosztów API.",
  "AI Subtitles": "Napisy AI",
  "Generate AI subtitles": "Generuj napisy AI",
  "Resume AI generation": "Wznów generowanie AI",
  "Resume AI generation ({done}/{total})": "Wznów generowanie AI ({done}/{total})",
  Regenerate: "Wygeneruj ponownie",
  "Unavailable for live streams": "Niedostępne dla transmisji na żywo",
  "Set your {provider} API key in Settings → Languages → Subtitle generation.":
    "Ustaw swój klucz API {provider} w Settings → Languages → Subtitle generation.",
  "Extracting audio…": "Wyodrębnianie dźwięku…",
  "Resuming ({done}/{total})…": "Wznawianie ({done}/{total})…",
  "Transcribing part {current}/{total} ({percent}%)…":
    "Transkrypcja części {current}/{total} ({percent}%)…",
  "Rate limited — retrying part {current}/{total} in {seconds}s…":
    "Limit zapytań — ponowienie części {current}/{total} za {seconds}s…",
  "Rate limited — retrying in {seconds}s…": "Limit zapytań — ponowienie za {seconds}s…",
  "Formatting subtitles…": "Formatowanie napisów…",
  "Other release · Auto-Sync recommended": "Inne wydanie · zalecany Auto-Sync",
  "AI · {percent}%": "AI · {percent}%",
  "Enable automatic AI subtitle generation?": "Włączyć automatyczne generowanie napisów AI?",
  "This setting can send audio to your configured API provider automatically when videos start playing.":
    "To ustawienie może automatycznie wysyłać dźwięk do skonfigurowanego dostawcy API po rozpoczęciu odtwarzania.",
  "Enable automatic mode": "Włącz tryb automatyczny",
  "In Always mode, Harbor will request AI transcription even when subtitles already exist, which consumes API credits on every eligible video.":
    "W trybie Zawsze Harbor będzie żądać transkrypcji AI nawet wtedy, gdy napisy już istnieją, zużywając środki API dla każdego kwalifikującego się wideo.",
  "In When missing mode, Harbor will request AI transcription whenever no matching subtitle is found, which consumes API credits automatically.":
    "W trybie Gdy brakuje Harbor będzie żądać transkrypcji AI zawsze, gdy nie znajdzie pasujących napisów, co automatycznie zużywa środki API.",
  "Tip: You can keep the maximum video length limit enabled or leave Automatic generation set to Off to generate subtitles manually.":
    "Wskazówka: możesz pozostawić włączony limit długości filmu lub ustawić Automatyczne generowanie na Wyłączone, aby generować ręcznie.",
  "AI subtitles": "Napisy AI",
  "AI Extracting…": "AI Wyodrębnianie…",
  "AI Resuming {done}/{total}": "AI Wznawianie {done}/{total}",
  "AI {percent}% ({done}/{total})": "AI {percent}% ({done}/{total})",
  "AI {percent}%": "AI {percent}%",
  "AI Retry {seconds}s": "AI Ponowienie {seconds}s",
  "AI Formatting…": "AI Formatowanie…",
  "AI subtitles ready": "Napisy AI gotowe",
  "AI subtitles failed": "Błąd napisów AI",
  "AI subtitles ({percent}%) — click for options":
    "Napisy AI ({percent}%) — kliknij, aby zobaczyć opcje",
  "AI subtitles: On (right-click for options)":
    "Napisy AI: Włączone (kliknij prawym przyciskiem dla opcji)",
  "AI subtitles: Off (click to enable)": "Napisy AI: Wyłączone (kliknij, aby włączyć)",
  "Resume AI subtitles (right-click for options)":
    "Wznów napisy AI (kliknij prawym przyciskiem dla opcji)",
  "Generate AI subtitles (right-click for options)":
    "Generuj napisy AI (kliknij prawym przyciskiem dla opcji)",
  "Turn AI subtitles off": "Wyłącz napisy AI",
  "Turn AI subtitles on": "Włącz napisy AI",
  "Cancel generation": "Anuluj generowanie",
  "Regenerate from scratch": "Wygeneruj od zera",
  "Open save folder": "Otwórz folder zapisu",
  "Subtitle generation settings": "Ustawienia generowania napisów",
  "Part {current}/{total}": "Część {current}/{total}",
  "Generate / toggle AI subtitles": "Generuj / przełącz napisy AI",
  "Start AI subtitle generation (or resume partial progress), or toggle the ready AI subtitle on and off.":
    "Rozpoczyna generowanie napisów AI (lub wznawia postęp częściowy) albo włącza i wyłącza gotowe napisy AI.",
  "Regenerate AI subtitles": "Wygeneruj ponownie napisy AI",
  "Generate AI subtitles from scratch for the current video, ignoring cached results.":
    "Generuje napisy AI od zera dla bieżącego filmu, ignorując zapisaną pamięć podręczną.",
  "AI subtitle generation is disabled or unavailable here.":
    "Generowanie napisów AI jest tutaj wyłączone lub niedostępne.",
  Generating: "Generowanie",
  "Rate limited": "Limit zapytań",
  "Progress indicator style": "Styl wskaźnika postępu",
  "Choose between the compact floating pill or a minimal icon-and-text label over the video.":
    "Wybierz kompaktową pływającą pigułkę lub minimalną etykietę z ikoną i tekstem na ekranie wideo.",
  "Compact pill": "Kompaktowa pigułka",
  "Minimal (icon & text only)": "Minimalny (tylko ikona i tekst)",
  "Progress indicator visibility": "Widoczność wskaźnika postępu",
  "Control when the on-screen progress indicator appears during subtitle generation.":
    "Określ, kiedy wskaźnik postępu ma być widoczny na ekranie podczas generowania napisów.",
  "Always while generating": "Zawsze podczas generowania",
  "Only with player controls": "Tylko z elementami sterującymi odtwarzacza",
  Hidden: "Ukryty",
  "Progress indicator opacity": "Przezroczystość wskaźnika postępu",
  "Adjust transparency of the on-screen progress indicator (25%–100%).":
    "Dostosuj przezroczystość wskaźnika postępu na ekranie (25%–100%).",
  "Prioritize current playback position": "Priorytetyzuj bieżącą pozycję odtwarzania",
  "When generating or resuming mid-video, transcribe from your current playback position to the end first, then automatically fill in any earlier missing parts.":
    "Podczas generowania lub wznawiania w trakcie filmu najpierw transkrybuje od bieżącej pozycji do końca, a następnie automatycznie uzupełnia wcześniejsze brakujące fragmenty.",
  Automation: "Automatyzacja",
  "Automation rule for this title": "Reguła automatyzacji dla tego tytułu",
  "Follow global default": "Użyj ustawienia globalnego",
  "Always auto-generate": "Zawsze generuj automatycznie",
  "Auto-generate if missing": "Generuj automatycznie, gdy brakuje",
  "Never auto-generate": "Nigdy nie generuj automatycznie",
  "Auto-generate for this session": "Generuj automatycznie w tej sesji",
  "Auto: Always (series rule)": "Auto: Zawsze (reguła serialu)",
  "Auto: When missing (series rule)": "Auto: Gdy brakuje (reguła serialu)",
  "Auto: Never (series rule)": "Auto: Nigdy (reguła serialu)",
  "Auto: Always (global)": "Auto: Zawsze (globalnie)",
  "Auto: When missing (global)": "Auto: Gdy brakuje (globalnie)",
  "Auto: On for this session": "Auto: Włączone dla tej sesji",
  "Auto-AI skipped (subtitle available)": "Auto-AI pominięte (napisy dostępne)",
  "Auto-AI paused (long video)": "Auto-AI wstrzymane (długie wideo)",
  "Long video ({minutes} min)": "Długie wideo ({minutes} min)",
  "Automatic AI subtitle generation paused to protect your API credits.":
    "Automatyczne generowanie napisów AI zostało wstrzymane, aby chronić środki API.",
  "Generate now": "Generuj teraz",
  "Not now": "Nie teraz",
  "Saved override": "Zapisana reguła",
  "Mode for {title}": "Tryb dla: {title}",
  Never: "Nigdy",
  "Auto-generate": "Autogenerowanie",
  "Auto-generate AI subtitles": "Automatycznie generuj napisy AI",
  "Automatic modes spend API credits. Manage API keys in desktop Settings.":
    "Tryby automatyczne zużywają środki API. Zarządzaj kluczami API w ustawieniach desktopowych.",
  "You can bind extra player actions (such as Generate / toggle AI subtitles and Regenerate AI subtitles) or button combinations under Hotkeys.":
    "Możesz przypisać dodatkowe akcje odtwarzacza (takie jak Generuj / przełącz napisy AI i Wygeneruj ponownie napisy AI) lub kombinacje przycisków w sekcji Hotkeys.",
  "Could not open that folder. Check that the folder exists.":
    "Nie udało się otworzyć tego folderu. Sprawdź, czy folder istnieje.",
};

export default aiSubtitles;
