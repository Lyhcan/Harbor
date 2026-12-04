// Native AI subtitle generation settings.
const aiSubtitles: Record<string, string> = {
  Generation: "Geração",
  "Subtitle generation": "Geração de legendas",
  "Native AI subtitle generation runs in the Harbor desktop app on Windows, macOS, and Linux.":
    "A geração nativa de legendas por IA funciona no aplicativo de desktop do Harbor para Windows, macOS e Linux.",
  "Open Harbor on a desktop computer to configure transcription providers, test audio clips, and manage your subtitle save folder.":
    "Abra o Harbor em um computador desktop para configurar provedores de transcrição, testar trechos de áudio e gerenciar a pasta de salvamento de legendas.",
  "Generate synchronized subtitles natively using your own transcription API provider. API keys are stored separately in Harbor's local secure vault.":
    "Gere legendas sincronizadas nativamente usando seu próprio provedor de API de transcrição. As chaves de API ficam guardadas separadamente no cofre seguro local do Harbor.",
  "Enable AI subtitle generation": "Ativar geração de legendas por IA",
  "Turns on Harbor's built-in AI subtitle generation settings and prepares the feature for playback.":
    "Ativa as configurações nativas de geração de legendas por IA do Harbor e prepara o recurso para a reprodução.",
  "Show AI subtitles button in player": "Mostrar botão de legendas por IA no player",
  "Display a quick button in the player bar to generate subtitles on demand (activates in the player integration stage).":
    "Exibe um botão rápido na barra do player para gerar legendas sob demanda (será ativado na etapa de integração com o player).",
  "Activate generated subtitle track automatically":
    "Ativar faixa de legenda gerada automaticamente",
  "Select the newly generated subtitle track automatically as soon as it is ready.":
    "Seleciona automaticamente a faixa de legenda gerada assim que ela ficar pronta.",
  "Automatic generation": "Geração automática",
  "Choose whether Harbor should start generating subtitles automatically when playback begins. Automatic modes send audio to your API provider and use API credits.":
    "Escolha se o Harbor deve começar a gerar legendas automaticamente ao iniciar um vídeo. Os modos automáticos enviam áudio ao provedor e consomem créditos da API.",
  Off: "Desligado",
  "When missing": "Quando faltar legenda",
  Always: "Sempre",
  "Start delay (seconds)": "Atraso inicial (segundos)",
  "Wait this many seconds after playback starts before automatic generation triggers (0–60 seconds).":
    "Aguarda essa quantidade de segundos após iniciar a reprodução antes de disparar a geração automática (0–60 segundos).",
  "Maximum video length (minutes)": "Duração máxima do vídeo (minutos)",
  "Skip automatic generation for videos longer than this limit to avoid unexpected API costs. Set to 0 for no limit (0–600 minutes).":
    "Ignora a geração automática em vídeos mais longos que esse limite para evitar gastos inesperados na API. Use 0 para sem limite (0–600 minutos).",
  "Per-series overrides": "Preferências por série",
  "Saved series-specific rules override the global automatic generation setting.":
    "Regras salvas por série substituem a configuração global de geração automática.",
  "No per-series overrides saved yet.": "Nenhuma preferência por série salva ainda.",
  Mode: "Modo",
  inherit: "herdar",
  always: "sempre",
  missing: "quando faltar",
  never: "nunca",
  "Remove override": "Remover regra",
  "AI transcription provider": "Provedor de transcrição por IA",
  "Configure your transcription service, model, and optional hints. Harbor validates every setting before sending any audio and never retries or switches providers silently.":
    "Configure o serviço de transcrição, o modelo e dicas opcionais. O Harbor valida tudo antes de enviar qualquer áudio e nunca repete chamadas nem troca de provedor em silêncio.",
  "Transcription provider": "Provedor de transcrição",
  "Each provider keeps its own separate API key in Harbor's secure vault so switching providers never overwrites another key.":
    "Cada provedor guarda sua própria chave separada no cofre seguro do Harbor, evitando que trocar de provedor sobrescreva outra chave.",
  "Custom API": "API Customizada",
  "OpenRouter API key": "Chave de API da OpenRouter",
  "Groq API key": "Chave de API da Groq",
  "DeepInfra API key": "Chave de API da DeepInfra",
  "Custom API key": "Chave da API Customizada",
  "Paste your DeepInfra API key": "Cole sua chave de API da DeepInfra",
  "Paste your API key (optional on localhost)": "Cole sua chave de API (opcional em localhost)",
  "OpenRouter keys": "Chaves da OpenRouter",
  "Groq Console": "Console da Groq",
  "DeepInfra API keys": "Chaves da DeepInfra",
  "Saved only in Harbor's local secure vault (secrets.json), never in settings.json, browser storage, or backups.":
    "Salva apenas no cofre seguro local do Harbor (secrets.json), nunca em settings.json, armazenamento do navegador ou backups.",
  "Could not save the API key to Harbor's secure vault.":
    "Não foi possível salvar a chave de API no cofre seguro do Harbor.",
  "API base URL": "Endereço base da API",
  "HTTPS endpoint, or http://127.0.0.1 / http://localhost for a local server (for example https://api.example.com/v1).":
    "Endereço HTTPS, ou http://127.0.0.1 / http://localhost para servidor local (por exemplo https://api.example.com/v1).",
  "OpenRouter API mode": "Modo da API OpenRouter",
  "Audio Transcriptions uses Whisper-compatible endpoints. Chat Completions sends base64 audio to multimodal chat models and supports strict provider pinning.":
    "Transcrições de Áudio usa rotas compatíveis com Whisper. Chat Completions envia áudio em base64 para modelos multimodais e permite fixar provedor em modo estrito.",
  "Custom API mode": "Modo da API Customizada",
  "Use Audio Transcriptions for OpenAI-compatible /audio/transcriptions endpoints, or Chat Completions for audio-capable chat models.":
    "Use Transcrições de Áudio para rotas /audio/transcriptions compatíveis com OpenAI, ou Chat Completions para modelos de chat com suporte a áudio.",
  "Audio Transcriptions": "Transcrições de Áudio",
  "Chat Completions": "Chat Completions",
  "Transcription model": "Modelo de transcrição",
  "Enter a Groq model ID without the openai/ prefix, such as whisper-large-v3-turbo.":
    "Digite o ID de um modelo Groq sem o prefixo openai/, como whisper-large-v3-turbo.",
  "Enter a DeepInfra model ID in org/model format, such as openai/whisper-large-v3-turbo.":
    "Digite o ID de um modelo DeepInfra no formato org/modelo, como openai/whisper-large-v3-turbo.",
  "Enter a model ID or click Fetch models to browse compatible models.":
    "Digite o ID do modelo ou clique em Buscar modelos para listar modelos compatíveis.",
  "Fetch models": "Buscar modelos",
  "Fetching models…": "Buscando modelos…",
  "Choose a discovered model": "Escolher um modelo encontrado",
  "Select a fetched model…": "Selecione um modelo encontrado…",
  "Found {count} compatible models.": "{count} modelos compatíveis encontrados.",
  "No compatible models were returned. You can still enter a model ID manually.":
    "Nenhum modelo compatível retornado. Você ainda pode digitar o ID do modelo manualmente.",
  "Pin provider (optional)": "Fixar provedor (opcional)",
  "Restrict OpenRouter Chat Completions to a specific upstream provider slug (for example deepinfra or google-vertex). Leave empty for default routing.":
    "Restringe o OpenRouter Chat Completions a um provedor específico (por exemplo deepinfra ou google-vertex). Deixe vazio para roteamento padrão.",
  "Optional upstream provider slug sent in the provider field when supported by your endpoint.":
    "Slug opcional de provedor enviado no campo provider quando suportado pela sua API.",
  "Strict mode (never fall back)": "Modo estrito (sem fallback)",
  "Requires Chat Completions and a pinned provider (or model:provider shorthand). Blocks requests instead of letting OpenRouter fall back to another provider.":
    "Exige Chat Completions e um provedor fixado (ou atalho modelo:provedor). Bloqueia a chamada em vez de deixar a OpenRouter trocar de provedor.",
  "Response format": "Formato de resposta",
  "verbose_json returns real segment and word timestamps. Plain json is accepted only if the provider includes timestamps.":
    "verbose_json retorna marcações reais de tempo por trecho e palavra. json simples só é aceito se o provedor incluir marcações de tempo.",
  "Word-level timestamps": "Marcações de tempo por palavra",
  "Request word timing in addition to segment timing for cleaner speech-based subtitle breaks.":
    "Solicita o tempo de cada palavra além dos trechos para cortes de legenda mais naturais.",
  "Endpoint supports /audio/translations": "Servidor suporta /audio/translations",
  "Enable only if your custom server implements the OpenAI /audio/translations endpoint.":
    "Ative apenas se o seu servidor customizado implementar a rota /audio/translations da OpenAI.",
  "Translate speech to English": "Traduzir fala para inglês",
  "Send audio to /audio/translations instead of /audio/transcriptions.":
    "Envia o áudio para /audio/translations em vez de /audio/transcriptions.",
  "Spoken language (optional)": "Idioma falado (opcional)",
  "Base ISO code without region (for example en, ja, pt). Leave empty to auto-detect.":
    "Código ISO base sem região (por exemplo en, ja, pt). Deixe vazio para detecção automática.",
  "ISO language code (for example en, ja, pt-BR). Leave empty to auto-detect.":
    "Código ISO de idioma (por exemplo en, ja, pt-BR). Deixe vazio para detecção automática.",
  "Auto-detect": "Detectar automaticamente",
  "Vocabulary prompt (optional)": "Vocabulário / prompt (opcional)",
  "Proper nouns, character names, or terminology hints sent to the model ({used}/{max} characters).":
    "Nomes próprios, personagens ou termos específicos enviados ao modelo ({used}/{max} caracteres).",
  "Optional names, places, or domain terms…": "Nomes, lugares ou termos opcionais…",
  "Extra headers (JSON, X-* only)": "Cabeçalhos extras (JSON, apenas X-*)",
  "Optional JSON object with custom X-* headers (single-line, max 1024 chars). Authorization, Host, and Cookie are always blocked.":
    "Objeto JSON opcional com cabeçalhos X-* em linha única (máx. 1024 caracteres). Authorization, Host e Cookie são sempre bloqueados.",
  "Test with audio file": "Testar com arquivo de áudio",
  "Pick a short local audio clip (up to 2 MB) to verify your provider, key, model, and real timestamp output before using it on videos.":
    "Escolha um áudio curto do computador (até 2 MB) para validar provedor, chave, modelo e marcações reais de tempo antes de usar em vídeos.",
  "Choose a short audio file (max 2 MB)": "Escolha um arquivo de áudio curto (máx. 2 MB)",
  "Could not open the file picker. Try again.":
    "Não foi possível abrir o seletor de arquivos. Tente novamente.",
  "Testing audio…": "Testando áudio…",
  "Transcription test succeeded": "Teste de transcrição concluído com sucesso",
  Language: "Idioma",
  "Not reported": "Não informado",
  Segments: "Trechos",
  "Timed words": "Palavras com tempo",
  "Generated subtitle layout": "Layout das legendas geradas",
  "Control how generated transcripts are grouped into subtitle cues and wrapped into lines.":
    "Controle como as transcrições geradas são divididas em legendas e quebradas em linhas.",
  "Subtitle break style": "Quebra das legendas",
  "Speech pauses groups words naturally at pauses and punctuation. Word count splits strictly by word limit. Provider segments keeps the provider's original cues.":
    "Pausas na fala agrupa naturalmente em pausas e pontuação. Quantidade de palavras divide pelo limite exato. Trechos do provedor mantém a divisão original.",
  "Speech pauses": "Pausas na fala",
  "Word count": "Quantidade de palavras",
  "Provider segments": "Trechos do provedor",
  "Words per subtitle cue": "Palavras por legenda",
  "Maximum number of words in each subtitle cue (1–40).":
    "Quantidade máxima de palavras em cada legenda exibida (1–40).",
  "Maximum words per line": "Máximo de palavras por linha",
  "Wrap cues onto a second line after this many words (0–40). Set to 0 to disable line wrapping.":
    "Quebra a legenda para uma segunda linha após essa quantidade de palavras (0–40). Use 0 para não quebrar linha.",
  "Audio & delivery": "Áudio e entrega",
  "Advanced audio splitting, upload format, concurrency, and timeout settings for Stage 2 video transcription.":
    "Opções avançadas de divisão de áudio, formato de envio, paralelismo e tempo limite para a transcrição de vídeos da Etapa 2.",
  "Advanced audio and delivery options": "Opções avançadas de áudio e entrega",
  "Delivery mode, MP3/FLAC format per route profile, chunk duration, parallel requests, upload size limit, and timeout.":
    "Modo de entrega, formato MP3/FLAC por perfil de rota, duração por parte, requisições simultâneas, limite de envio e tempo limite.",
  "Subtitle delivery mode": "Modo de entrega das legendas",
  "Progressive shows subtitles chunk by chunk as they finish. Complete waits until the entire video is transcribed.":
    "Progressivo mostra as legendas parte por parte conforme ficam prontas. Completo aguarda o vídeo inteiro terminar.",
  Progressive: "Progressivo",
  Complete: "Completo",
  "Audio format for this route": "Formato de áudio para esta rota",
  "Saved independently for the current provider, endpoint, mode, model, and pin combination. Default is MP3.":
    "Salvo separadamente para a combinação atual de provedor, endereço, modo, modelo e fixação. O padrão é MP3.",
  "({count} custom route profile(s) saved)": "({count} perfil(is) de rota personalizado(s))",
  "MP3 (smaller)": "MP3 (menor)",
  "FLAC (lossless)": "FLAC (sem perdas)",
  "Audio upload mode": "Modo de envio do áudio",
  "Split into chunks is safer for long videos and enables progressive subtitles. Whole audio sends a single request when within the size limit.":
    "Em partes é mais seguro para vídeos longos e permite entrega progressiva. Áudio inteiro envia em uma única requisição quando cabe no limite.",
  Chunks: "Em partes",
  "Whole audio": "Áudio inteiro",
  "Chunk duration (seconds)": "Duração de cada parte (segundos)",
  "Length of each audio part when sending in chunks (5–1200 seconds).":
    "Duração de cada trecho de áudio ao enviar em partes (5–1200 segundos).",
  "Parallel requests": "Requisições simultâneas",
  "Number of audio chunks transcribed at the same time (1–3). Keep at 1 to avoid rate limits.":
    "Quantidade de trechos transcritos ao mesmo tempo (1–3). Mantenha em 1 para evitar limites da API.",
  "Maximum upload size (MB)": "Limite máximo de envio (MB)",
  "Hard limit per uploaded audio part (1–100 MB).":
    "Limite máximo por trecho de áudio enviado (1–100 MB).",
  "Request timeout (seconds)": "Tempo limite por requisição (segundos)",
  "Maximum time to wait for a single transcription request (10–600 seconds). Harbor never retries automatically.":
    "Tempo máximo de espera para uma requisição de transcrição (10–600 segundos). O Harbor nunca tenta novamente automaticamente.",
  "Maximum time to wait for a single transcription request (10–600 seconds). Timeouts are never retried automatically.":
    "Tempo máximo de espera para uma única requisição de transcrição (10–600 segundos). Timeouts nunca são tentados novamente automaticamente.",
  "Auto-retry on rate limit (HTTP 429)": "Tentar novamente ao atingir limite (HTTP 429)",
  "Automatically wait and retry only when the provider replies with HTTP 429 (rate limit). Never retries auth errors, timeouts, or network failures.":
    "Aguarda e tenta novamente automaticamente apenas quando o provedor responde com HTTP 429 (limite de requisições). Nunca repete erros de autenticação, timeouts ou falhas de rede.",
  "Retry delay (seconds)": "Espera padrão para nova tentativa (segundos)",
  "Default wait before retrying after HTTP 429 when the provider does not send a Retry-After time (5–300 seconds). Waits over 5 minutes stop immediately and keep partial progress.":
    "Espera padrão antes de tentar novamente após HTTP 429 quando o provedor não informa Retry-After (5–300 segundos). Esperas acima de 5 minutos param imediatamente e mantêm o progresso parcial.",
  "Max retries per part": "Máximo de tentativas por parte",
  "Maximum automatic retries per audio part on HTTP 429 before stopping and saving partial progress (1–10).":
    "Máximo de tentativas automáticas por parte de áudio em HTTP 429 antes de parar e salvar o progresso parcial (1–10).",
  "Save folder & cache": "Pasta padrão e cache",
  "Choose where generated subtitle files and reusable transcription cache are stored. Keeping the cache inside your save folder lets Google Drive Desktop or OneDrive sync it across computers.":
    "Escolha onde guardar os arquivos de legenda gerados e o cache reutilizável. Guardar o cache na mesma pasta permite sincronizá-lo entre PCs com Google Drive Desktop ou OneDrive.",
  "Subtitle save folder": "Pasta padrão de legendas",
  "Harbor app data folder": "Pasta interna de dados do Harbor",
  "Could not open that folder. Check that the folder exists.":
    "Não foi possível abrir essa pasta. Verifique se ela existe.",
  "Store reusable cache in save folder": "Guardar cache reutilizável na pasta padrão",
  "Save the reusable AI transcription cache inside the folder above so cloud tools like Google Drive Desktop or OneDrive can sync it automatically.":
    "Salva o cache reutilizável das transcrições dentro da pasta escolhida acima para sincronizar automaticamente via Google Drive Desktop ou OneDrive.",
  "Export subtitle format": "Formato de exportação da legenda",
  "File format used when saving generated subtitles to disk.":
    "Formato de arquivo usado ao salvar legendas geradas no disco.",
  "Auto-save generated subtitles": "Salvar legendas geradas automaticamente",
  "Automatically write finished subtitles into the save folder above.":
    "Grava automaticamente as legendas concluídas na pasta padrão acima.",
  "Enable transcription cache": "Ativar cache de transcrições",
  "Reuse previous transcriptions for the same video and model so you do not pay twice for the same audio.":
    "Reaproveita transcrições anteriores do mesmo vídeo e modelo para você não pagar duas vezes pelo mesmo áudio.",
  "Cache status": "Estado do cache",
  "Default internal cache folder": "Pasta interna padrão de cache",
  "{count} cached file(s) · {size}. Cache clearing activates in Stage 2.":
    "{count} arquivo(s) em cache · {size}. A limpeza do cache será ativada na Etapa 2.",
  "Cache status and cleanup activate in Stage 2.":
    "O status e a limpeza do cache serão ativados na Etapa 2.",
  "Cache cleanup will be enabled in Stage 2": "A limpeza do cache será ativada na Etapa 2",
  "Clear cache": "Limpar cache",
  "Prefer cached AI subtitles on load": "Preferir legendas de IA em cache ao abrir",
  "Automatically load and select a complete cached AI subtitle matching the exact video release and active audio track at zero API cost.":
    "Carrega e seleciona automaticamente uma legenda de IA completa em cache que corresponda exatamente à versão do vídeo e à faixa de áudio ativa, com custo zero na API.",
  "Reading cache status…": "Lendo status do cache…",
  "Cache is empty · 0 B": "Cache vazio · 0 B",
  "{complete} complete, {partial} resumable · {size}":
    "{complete} completa(s), {partial} retomável(is) · {size}",
  "{complete} cached subtitle(s) · {size}": "{complete} legenda(s) em cache · {size}",
  "Clear AI subtitle cache?": "Limpar cache de legendas por IA?",
  "This removes all cached complete and resumable AI transcriptions inside the cache folder.":
    "Isso remove todas as transcrições completas e retomáveis guardadas dentro da pasta de cache.",
  "Exported .srt and .vtt files already saved in your subtitle save folder will not be deleted.":
    "Os arquivos .srt e .vtt já exportados para a sua pasta padrão de legendas não serão apagados.",
  "Clearing…": "Limpando…",
  "Could not clear the AI subtitle cache.": "Não foi possível limpar o cache de legendas por IA.",
  "AI Subtitles": "Legendas por IA",
  "Generate AI subtitles": "Gerar legendas por IA",
  "Resume AI generation": "Retomar geração por IA",
  "Resume AI generation ({done}/{total})": "Retomar geração por IA ({done}/{total})",
  Regenerate: "Regenerar",
  "Unavailable for live streams": "Indisponível para transmissões ao vivo",
  "Set your {provider} API key in Settings → Languages → Subtitle generation.":
    "Configure sua chave de API ({provider}) em Settings → Languages → Subtitle generation.",
  "Extracting audio…": "Extraindo áudio…",
  "Resuming ({done}/{total})…": "Retomando ({done}/{total})…",
  "Transcribing part {current}/{total} ({percent}%)…":
    "Transcrevendo parte {current}/{total} ({percent}%)…",
  "Rate limited — retrying part {current}/{total} in {seconds}s…":
    "Limite de requisições — tentando parte {current}/{total} em {seconds}s…",
  "Rate limited — retrying in {seconds}s…":
    "Limite de requisições — tentando novamente em {seconds}s…",
  "Formatting subtitles…": "Formatando legendas…",
  "Other release · Auto-Sync recommended": "Outra versão · Auto-Sync recomendado",
  "AI · {percent}%": "IA · {percent}%",
  "Enable automatic AI subtitle generation?":
    "Ativar geração automática de legendas por IA?",
  "This setting can send audio to your configured API provider automatically when videos start playing.":
    "Esta opção pode enviar áudio automaticamente para o seu provedor de API quando vídeos começarem a tocar.",
  "Enable automatic mode": "Ativar modo automático",
  "In Always mode, Harbor will request AI transcription even when subtitles already exist, which consumes API credits on every eligible video.":
    "No modo Sempre, o Harbor pedirá transcrição por IA mesmo quando já existirem legendas, consumindo créditos de API em todos os vídeos elegíveis.",
  "In When missing mode, Harbor will request AI transcription whenever no matching subtitle is found, which consumes API credits automatically.":
    "No modo Quando faltar legenda, o Harbor pedirá transcrição por IA sempre que não houver legenda compatível, consumindo créditos de API automaticamente.",
  "Tip: You can keep the maximum video length limit enabled or leave Automatic generation set to Off to generate subtitles manually.":
    "Dica: você pode manter o limite máximo de duração ativo ou deixar a Geração automática desligada para gerar legendas manualmente.",
  "AI subtitles": "Legendas por IA",
  "AI Extracting…": "IA Extraindo…",
  "AI Resuming {done}/{total}": "IA Retomando {done}/{total}",
  "AI {percent}% ({done}/{total})": "IA {percent}% ({done}/{total})",
  "AI {percent}%": "IA {percent}%",
  "AI Retry {seconds}s": "IA Nova tentativa {seconds}s",
  "AI Formatting…": "IA Formatando…",
  "AI subtitles ready": "Legendas por IA prontas",
  "AI subtitles failed": "Falha nas legendas por IA",
  "AI subtitles ({percent}%) — click for options":
    "Legendas por IA ({percent}%) — clique para opções",
  "AI subtitles: On (right-click for options)":
    "Legendas por IA: Ligadas (botão direito para opções)",
  "AI subtitles: Off (click to enable)": "Legendas por IA: Desligadas (clique para ativar)",
  "Resume AI subtitles (right-click for options)":
    "Retomar legendas por IA (botão direito para opções)",
  "Generate AI subtitles (right-click for options)":
    "Gerar legendas por IA (botão direito para opções)",
  "Turn AI subtitles off": "Desligar legendas por IA",
  "Turn AI subtitles on": "Ligar legendas por IA",
  "Cancel generation": "Cancelar geração",
  "Regenerate from scratch": "Regenerar do zero",
  "Open save folder": "Abrir pasta salva",
  "Subtitle generation settings": "Configurações de geração de legendas",
  "Part {current}/{total}": "Parte {current}/{total}",
  "Generate / toggle AI subtitles": "Gerar / alternar legendas por IA",
  "Start AI subtitle generation (or resume partial progress), or toggle the ready AI subtitle on and off.":
    "Inicia a geração de legendas por IA (ou retoma o progresso parcial), ou liga/desliga a legenda por IA pronta.",
  "Regenerate AI subtitles": "Regenerar legendas por IA",
  "Generate AI subtitles from scratch for the current video, ignoring cached results.":
    "Gera legendas por IA do zero para o vídeo atual, ignorando o cache salvo.",
  "AI subtitle generation is disabled or unavailable here.":
    "A geração de legendas por IA está desativada ou indisponível aqui.",
  Generating: "Gerando",
  "Rate limited": "Limite atingido",
  "Progress indicator style": "Estilo do indicador de progresso",
  "Choose between the compact floating pill or a minimal icon-and-text label over the video.":
    "Escolha entre a pílula flutuante compacta ou um aviso minimalista só com ícone e texto sobre o vídeo.",
  "Compact pill": "Pílula compacta",
  "Minimal (icon & text only)": "Minimalista (apenas ícone e texto)",
  "Progress indicator visibility": "Visibilidade do indicador de progresso",
  "Control when the on-screen progress indicator appears during subtitle generation.":
    "Controle quando o indicador de progresso na tela aparece durante a geração da legenda.",
  "Always while generating": "Sempre ao gerar",
  "Only with player controls": "Apenas com os controles do player",
  Hidden: "Oculto",
  "Progress indicator opacity": "Opacidade do indicador de progresso",
  "Adjust transparency of the on-screen progress indicator (25%–100%).":
    "Ajuste a transparência do indicador de progresso na tela (25%–100%).",
  "Prioritize current playback position": "Priorizar posição atual do vídeo",
  "When generating or resuming mid-video, transcribe from your current playback position to the end first, then automatically fill in any earlier missing parts.":
    "Ao gerar ou retomar com o vídeo adiantado, transcreve primeiro da posição atual até o fim e depois preenche automaticamente o começo restante.",
  Automation: "Automação",
  "Automation rule for this title": "Regra de automação para este título",
  "Follow global default": "Seguir padrão global",
  "Always auto-generate": "Sempre gerar automaticamente",
  "Auto-generate if missing": "Gerar automaticamente se faltar",
  "Never auto-generate": "Nunca gerar automaticamente",
  "Auto-generate for this session": "Gerar automaticamente nesta sessão",
  "Auto: Always (series rule)": "Auto: Sempre (regra da série)",
  "Auto: When missing (series rule)": "Auto: Quando faltar (regra da série)",
  "Auto: Never (series rule)": "Auto: Nunca (regra da série)",
  "Auto: Always (global)": "Auto: Sempre (global)",
  "Auto: When missing (global)": "Auto: Quando faltar (global)",
  "Auto: On for this session": "Auto: Ligado para esta sessão",
  "Auto-AI skipped (subtitle available)": "Auto-IA pulada (legenda disponível)",
  "Auto-AI paused (long video)": "Auto-IA pausada (vídeo longo)",
  "Long video ({minutes} min)": "Vídeo longo ({minutes} min)",
  "Automatic AI subtitle generation paused to protect your API credits.":
    "Geração automática por IA pausada para proteger seus créditos da API.",
  "Generate now": "Gerar agora",
  "Not now": "Agora não",
  "Saved override": "Regra salva",
  "Mode for {title}": "Modo para {title}",
  Never: "Nunca",
  "Auto-generate": "Geração automática",
  "Auto-generate AI subtitles": "Gerar legendas por IA automaticamente",
  "Automatic modes spend API credits. Manage API keys in desktop Settings.":
    "Modos automáticos consomem créditos de API. Gerencie as chaves de API nas Configurações do desktop.",
  "You can bind extra player actions (such as Generate / toggle AI subtitles and Regenerate AI subtitles) or button combinations under Hotkeys.":
    "Você pode vincular ações extras do player (como Gerar / alternar legendas por IA e Regenerar legendas por IA) ou combinações de botões em Hotkeys.",
};

export default aiSubtitles;
