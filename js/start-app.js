/**
 * AutoZap Start platform shell.
 * Plain JS by design: GitHub Pages deploys this site without a build step.
 *
 * @typedef {"landing"|"intro"|"brand-name"|"city"|"style"|"products"|"colors"|"logo-style"|"brand-message"|"slogan"|"generating"|"presentation"|"formalization"|"inventory"|"plans"|"autozap"|"completed"} StartState
 */
(function(){
  "use strict";

  var STORAGE_KEY = "autozap_start_platform_state_v2";
  var LAST_COMPLETED_KEY = STORAGE_KEY + ":last-completed";
  var USAGE_KEY = "autozap_start_platform_usage_v1";
  var FREE_GENERATION_LIMIT = 1;
  var GOV_MEI_URL = "https://www.gov.br/empresas-e-negocios/pt-br/empreendedor";
  var AUTOZAP_URL = "https://autozap.log.br";

  var stateOrder = [
    "brand-name",
    "city",
    "style",
    "products",
    "colors",
    "logo-style",
    "brand-message",
    "slogan",
    "presentation",
    "formalization",
    "inventory",
    "plans",
    "autozap",
    "completed"
  ];

  var generationMessages = [
    "Analisando sua ideia.",
    "Criando o conceito da marca.",
    "Escolhendo a tipografia.",
    "Montando a paleta de cores.",
    "Gerando o logotipo.",
    "Preparando seus materiais.",
    "Criando a apresentação da sua loja.",
    "Finalizando sua identidade visual."
  ];

  var styleOptions = [
    ["Moderna", "Visual limpo, digital e direto."],
    ["Premium", "Aparência sofisticada e segura."],
    ["Tecnológica", "Energia inovadora para aparelhos e acessórios."],
    ["Minimalista", "Poucos elementos, alto contraste e clareza."],
    ["Jovem", "Marca viva para redes sociais e ofertas."],
    ["Popular", "Próxima, simples e focada em preço."],
    ["Elegante", "Tom refinado para atendimento consultivo."],
    ["Urbana", "Estilo forte para loja de rua e bairro."]
  ];

  var productOptions = [
    "Smartphones novos",
    "Smartphones usados",
    "Acessórios",
    "Películas",
    "Capas",
    "Carregadores",
    "Fones",
    "Assistência técnica"
  ];

  var paletteOptions = [
    { name: "Azul confiança", colors: ["#2f6bff", "#07133f", "#0faa62"] },
    { name: "Preto premium", colors: ["#111827", "#3b82f6", "#f8fafc"] },
    { name: "Verde crescimento", colors: ["#0faa62", "#052e22", "#60a5fa"] },
    { name: "Urbana", colors: ["#2563eb", "#0f172a", "#f97316"] }
  ];

  var logoStyles = ["Símbolo", "Monograma", "Nome completo", "Ícone tecnológico", "Minimalista", "Emblema"];
  var messageOptions = ["Confiança", "Tecnologia", "Preço baixo", "Exclusividade", "Rapidez", "Proximidade", "Modernidade"];
  var investmentOptions = ["Até R$ 500", "Até R$ 1.000", "Até R$ 2.500", "Até R$ 5.000", "Valor personalizado"];


  var app = document.querySelector("#startApp");
  var shell = document.querySelector(".app-shell");
  var landing = document.querySelector("[data-landing]");
  var builder = document.querySelector("[data-builder]");
  var intro = document.querySelector("[data-intro]");

  var project = loadProject();
  var imageBusy = false;
  var imageFeedback = "";
  var lastCompletedIdentity = null;
  var introBusy = false;
  var storageRevision = 0;
  var assetSaveQueue = Promise.resolve();
  var assetsReady = window.AutoZapBrandStorage ? window.AutoZapBrandStorage.get(STORAGE_KEY).then(function(saved) {
    if(saved && project.identity && saved.name===project.identity.name && saved.cacheKey===project.identity.cacheKey){
      project.identity.logoPngDataUrl=saved.logoPngDataUrl || saved.imageDataUrl;
      project.identity.imageDataUrl=saved.imageDataUrl || saved.logoPngDataUrl;
      project.identity.logoSvg=saved.logoSvg || project.identity.logoSvg;
      project.identity.artworkVersion=saved.artworkVersion || project.identity.artworkVersion;
      project.identity.pendingArtwork=saved.pendingArtwork || project.identity.pendingArtwork;
      project.identity.mockups=saved.mockups || project.identity.mockups;
    }
    return window.AutoZapBrandStorage.get(LAST_COMPLETED_KEY).then(function(last){
      lastCompletedIdentity=last || null;
      if(!lastCompletedIdentity && project.identity && project.identity.artworkVersion && project.identity.logoPngDataUrl) return rememberLastCompleted(project.identity);
    });
  }).catch(function(){project.apiStatus.storage="assets_unavailable";}) : Promise.resolve();
  bindLanding();
  bindBuilderDelegation();
  prepareLanding();
  if (new URLSearchParams(location.search).get("payment") === "return") {
    showBuilder("plans");
    window.AutoZapSiteCheckout?.open({api:apiClient(),history:true});
  }

  function defaultProject() {
    return {
      state: "landing",
      completed: {},
      skipped: {},
      brand: {
        name: "",
        city: "",
        uf: "",
        style: "",
        products: [],
        colors: paletteOptions[0].colors.slice(),
        logoStyle: "",
        message: "",
        slogan: ""
      },
      identity: null,
      apiStatus: {
        identity: "",
        image: "",
        mockups: "",
        suppliers: ""
      },
      formalization: "available",
      inventory: {
        investment: "",
        categories: [],
        address: "",
        notes: "",
        suggestion: null,
        loading: false
      },
      selectedPlan: "",
      usage: loadUsage(),
      error: ""
    };
  }

  function loadProject() {
    try {
      var saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
      var defaults = defaultProject();
      if(!saved || typeof saved !== "object" || Array.isArray(saved)) return defaults;
      var restored = Object.assign({}, defaults, saved);
      ["brand", "inventory", "apiStatus", "usage", "completed", "skipped"].forEach(function(key){
        var value = saved[key];
        restored[key] = Object.assign({}, defaults[key], value && typeof value === "object" && !Array.isArray(value) ? value : {});
      });
      ["name", "city", "uf", "style", "logoStyle", "message", "slogan"].forEach(function(key){
        if(typeof restored.brand[key] !== "string") restored.brand[key] = defaults.brand[key];
      });
      restored.brand.products = Array.isArray(restored.brand.products) ? restored.brand.products.filter(function(value){return typeof value === "string";}) : [];
      var colors = Array.isArray(restored.brand.colors) ? restored.brand.colors : [];
      restored.brand.colors = defaults.brand.colors.map(function(fallback,index){return /^#[a-f0-9]{6}$/i.test(colors[index]) ? colors[index] : fallback;});
      if(!Array.isArray(restored.inventory.categories)) restored.inventory.categories = [];
      if(stateOrder.indexOf(restored.state) < 0 && ["landing","generating"].indexOf(restored.state) < 0) restored.state = "brand-name";
      return restored;
    } catch (error) {
      return defaultProject();
    }
  }

  function saveProject() {
    var revision = ++storageRevision;
    var snapshot=JSON.parse(JSON.stringify(project));
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(storageSafeProject(snapshot)));
      delete project.apiStatus.storage;
    } catch(error) { project.apiStatus.storage="local_storage_unavailable"; }
    if(window.AutoZapBrandStorage && snapshot.identity && (snapshot.identity.logoPngDataUrl || snapshot.identity.imageDataUrl)) {
      assetSaveQueue = assetSaveQueue.catch(function(){}).then(function(){
        return window.AutoZapBrandStorage.put(STORAGE_KEY,snapshot.identity);
      }).then(function(){
        if(revision !== storageRevision) return;
        localStorage.setItem(STORAGE_KEY,JSON.stringify(storageSafeProject(snapshot,true)));
        delete project.apiStatus.storage;
      }).catch(function(){if(revision === storageRevision) project.apiStatus.storage="assets_save_failed";});
      return assetSaveQueue;
    }
    return Promise.resolve();
  }

  function storageSafeProject(source, compact) {
    var snapshot = JSON.parse(JSON.stringify(source || {}));
    if (snapshot.identity) {
      if(compact && window.AutoZapBrandStorage) {
        delete snapshot.identity.logoPngDataUrl;
        delete snapshot.identity.logoSvg;
        if(Array.isArray(snapshot.identity.mockups)) snapshot.identity.mockups=snapshot.identity.mockups.map(function(m){var copy=Object.assign({},m);delete copy.imageDataUrl;return copy;});
      }
      delete snapshot.identity.imageDataUrl;
      delete snapshot.identity.pendingArtwork;
      delete snapshot.identity.imageBase64;
      delete snapshot.identity.apiRaw;
      if (Array.isArray(snapshot.identity.mockups)) {
        snapshot.identity.mockups = snapshot.identity.mockups.map(function(mockup) {
          return Object.assign({}, mockup);
        });
      }
    }
    return snapshot;
  }

  function loadUsage() {
    try {
      return Object.assign({ identityGenerations: 0, deviceId: createDeviceId(), updatedAt: "" }, JSON.parse(localStorage.getItem(USAGE_KEY) || "{}"));
    } catch (error) {
      return { identityGenerations: 0, deviceId: createDeviceId(), updatedAt: "" };
    }
  }

  function saveUsage() {
    project.usage.updatedAt = new Date().toISOString();
    try {
      localStorage.setItem(USAGE_KEY, JSON.stringify(project.usage));
    } catch (error) {
      project.apiStatus.storage = error && error.message || "local_storage_unavailable";
    }
  }

  function createDeviceId() {
    return "azs_" + Math.random().toString(16).slice(2) + Date.now().toString(16);
  }

  function bindLanding() {
    document.querySelectorAll("[data-action='start-project']").forEach(function(button) {
      button.addEventListener("click", function() {
        assetsReady.then(startIntro);
      });
    });
  }

  function bindBuilderDelegation() {
    builder.addEventListener("click", function(event) {
      var previousDownload=event.target.closest("[data-download-last-logo]");
      if(previousDownload && lastCompletedIdentity) {event.preventDefault();window.AutoZapBrandDownload.download(lastCompletedIdentity,"logo");return;}
      var freeSiteButton = event.target.closest("[data-create-free-site]");
      if (freeSiteButton) { event.preventDefault(); saveProject().then(function(){ window.location.href="./automatic.html"; }); return; }
      var siteButton = event.target.closest("[data-site-checkout]");
      if(siteButton){event.preventDefault();var identity=getIdentity();window.AutoZapSiteCheckout.open({api:apiClient(),history:siteButton.dataset.siteCheckout==="history",project:{name:identity.name,slogan:identity.slogan,colors:identity.colors,imageDataUrl:identity.logoPngDataUrl||identity.imageDataUrl,city:project.brand.city,description:project.brand.message,products:project.brand.products}});return;}
      var downloadButton = event.target.closest("[data-download]");
      if (downloadButton && builder.contains(downloadButton)) {
        event.preventDefault();
        if (downloadButton.disabled) return;
        var originalLabel = downloadButton.textContent;
        downloadButton.disabled = true;
        downloadButton.textContent = "Preparando download…";
        var downloadStatus = builder.querySelector('[data-download-status]');
        if (!downloadStatus) {
          downloadStatus = document.createElement('p');
          downloadStatus.dataset.downloadStatus = '';
          downloadStatus.setAttribute('role', 'status');
          downloadButton.parentNode.after(downloadStatus);
        }
        downloadStatus.textContent = '';
        downloadProject(downloadButton.dataset.download).catch(function() {
          downloadStatus.textContent = 'Não foi possível preparar o pacote. Tente baixar novamente.';
        }).finally(function() {
          downloadButton.disabled = false;
          downloadButton.textContent = originalLabel;
        });
        return;
      }
      var actionButton = event.target.closest("[data-action]");
      if (!actionButton || !builder.contains(actionButton)) return;
      event.preventDefault();
      handleAction(actionButton.dataset.action, event);
    });
  }

  function prepareLanding() {
    landing.hidden = false;
    builder.hidden = true;
    intro.hidden = true;
    shell.dataset.mode = "landing";
  }

  function startIntro() {
    if(introBusy) return;
    introBusy = true;
    var resumeState = nextUnfinishedState();
    shell.dataset.mode = "transition";
    intro.hidden = false;
    setTimeout(function() {
      var title = intro.querySelector("[data-intro-title]");
      var subtitle = intro.querySelector("[data-intro-subtitle]");
      title.textContent = "Bem-vindo ao AutoZap Start.";
      subtitle.textContent = "Vamos construir sua loja.";
    }, 150);
    setTimeout(function() {
      introBusy = false;
      intro.hidden = true;
      showBuilder(resumeState);
    }, window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 300 : 2100);
  }

  function showBuilder(nextState) {
    landing.hidden = true;
    builder.hidden = false;
    shell.dataset.mode = "builder";
    project.state = nextState;
    saveProject();
    var upgradeArtwork = nextState === "presentation" && needsArtworkUpgrade() && !imageBusy && !imageQuotaScope(project.apiStatus.imageFailure);
    if(upgradeArtwork) imageBusy = true;
    render();
    scrollBuilderToTop();
    if(upgradeArtwork) {
      assetsReady.then(function(){return generateVisualImage(apiClient(), true);}).finally(function(){imageBusy=false;render();});
    }
  }

  function nextUnfinishedState() {
    return project.state && project.state !== "landing" && project.state !== "intro" ? project.state : "brand-name";
  }

  function render() {
    if (project.state === "generating") return renderGenerating();
    builder.innerHTML = layout(stepContent(project.state));
    bindBuilderEvents();
  }

  function layout(content) {
    var index = Math.max(0, stateOrder.indexOf(project.state));
    var total = stateOrder.length;
    var progress = Math.round(((index + 1) / total) * 100);
    return [
      '<section class="builder-layout" style="--progress:' + progress + '%">',
      '<header class="builder-top">',
      '<div class="builder-brand"><img src="./assets/autozap-logo-mark.png" alt=""><span>AutoZap Start</span></div>',
      '<div class="progress-wrap"><div class="progress-meta"><span>' + labelForState(project.state) + '</span><span>' + progress + '%</span></div><div class="progress-track"><i></i></div></div>',
      '<button class="ghost-action" type="button" data-action="save-exit">Continuar depois</button>',
      '</header>',
      '<div class="builder-body">',
      content,
      '</div>',
      '</section>'
    ].join("");
  }

  function stepContent(stateName) {
    var map = {
      "brand-name": renderBrandName,
      "city": renderCity,
      "style": renderStyle,
      "products": renderProducts,
      "colors": renderColors,
      "logo-style": renderLogoStyle,
      "brand-message": renderBrandMessage,
      "slogan": renderSlogan,
      "presentation": renderPresentationVisual,
      "formalization": renderFormalization,
      "inventory": renderInventory,
      "plans": renderPlans,
      "autozap": renderAutoZap,
      "completed": renderCompleted
    };
    return (map[stateName] || renderBrandName)();
  }

  function header(kicker, title, description, compact) {
    return '<section class="step-card ' + (compact ? "compact" : "") + '"><div class="step-copy"><span class="step-kicker">' + escapeHtml(kicker) + '</span><h2>' + escapeHtml(title) + '</h2><p>' + escapeHtml(description) + '</p></div>';
  }

  function actions(nextLabel, allowBack) {
    return '<div class="builder-actions">' +
      (allowBack ? '<button class="builder-secondary" type="button" data-action="back">Voltar</button>' : '') +
      '<button class="builder-primary" type="button" data-action="next">' + escapeHtml(nextLabel || "Continuar") + '</button>' +
      '</div></section>';
  }

  function renderBrandName() {
    var suggestions = suggestedNames();
    return header("Identidade visual gratuita", "Qual será o nome da sua loja?", "Digite um nome ou escolha uma sugestão. Você poderá corrigir antes da geração final.", true) +
      '<div class="field-stack"><label>Nome da loja<input data-field="brand.name" value="' + escapeAttr(project.brand.name) + '" placeholder="Ex: SmartCell"></label></div>' +
      '<div class="suggestion-row">' + suggestions.map(function(name) { return '<button class="chip" type="button" data-set-name="' + escapeAttr(name) + '">' + escapeHtml(name) + '</button>'; }).join("") + '</div>' +
      '<button class="ghost-action" type="button" data-action="new-suggestions">Gerar novas sugestões</button>' +
      errorBox() +
      actions("Continuar", false);
  }

  function renderCity() {
    return header("Localização", "Em qual cidade sua loja vai atuar?", "Essa informação ajuda a adaptar textos, apresentação e estratégia local.", true) +
      '<div class="field-stack"><label>Cidade<input data-field="brand.city" value="' + escapeAttr(project.brand.city) + '" placeholder="Ex: São Paulo"></label><label>Estado<select data-field="brand.uf">' + options(["", "AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO", "MA", "MT", "MS", "MG", "PA", "PB", "PR", "PE", "PI", "RJ", "RN", "RS", "RO", "RR", "SC", "SP", "SE", "TO"], project.brand.uf, "Selecione") + '</select></label></div>' +
      errorBox() +
      actions("Continuar", true);
  }

  function renderStyle() {
    return header("Estilo", "Como você imagina sua loja?", "Escolha uma direção visual. Essa escolha guia logo, cores, linguagem e mockups.") +
      '<div class="option-grid">' + styleOptions.map(function(item) { return optionCard("brand.style", item[0], item[1], project.brand.style === item[0]); }).join("") + '</div>' +
      errorBox() +
      actions("Continuar", true);
  }

  function renderProducts() {
    return header("Produtos", "Quais produtos você pretende vender?", "Selecione tudo que fizer sentido para o primeiro momento da loja.") +
      '<div class="option-grid">' + productOptions.map(function(item) { return optionCard("brand.products", item, "Selecionar categoria", project.brand.products.indexOf(item) >= 0, true); }).join("") + '</div>' +
      errorBox() +
      actions("Continuar", true);
  }

  function renderColors() {
    return header("Cores", "Escolha as cores da sua marca.", "Use uma paleta pronta ou ajuste manualmente cor principal, secundária e destaque.") +
      '<div class="palette-grid">' + paletteOptions.map(function(palette, index) { return '<button class="palette-card ' + (samePalette(project.brand.colors, palette.colors) ? "active" : "") + '" type="button" data-palette="' + index + '"><div class="swatches">' + palette.colors.map(swatch).join("") + '</div><strong>' + escapeHtml(palette.name) + '</strong><small>Paleta configurável para a identidade.</small></button>'; }).join("") + '</div>' +
      '<div class="color-controls"><label>Principal<input type="color" data-color-index="0" value="' + escapeAttr(project.brand.colors[0]) + '"></label><label>Secundária<input type="color" data-color-index="1" value="' + escapeAttr(project.brand.colors[1]) + '"></label><label>Destaque<input type="color" data-color-index="2" value="' + escapeAttr(project.brand.colors[2]) + '"></label></div>' +
      actions("Continuar", true);
  }

  function renderLogoStyle() {
    return header("Logotipo", "Qual estilo de logotipo você prefere?", "Essa escolha define a versão principal e a versão reduzida da marca.") +
      '<div class="option-grid">' + logoStyles.map(function(item) { return optionCard("brand.logoStyle", item, "Estilo de logo", project.brand.logoStyle === item); }).join("") + '</div>' +
      errorBox() +
      actions("Continuar", true);
  }

  function renderBrandMessage() {
    return header("Mensagem", "Qual mensagem sua marca deve transmitir?", "Escolha a percepção principal que o cliente deve sentir ao ver sua loja.") +
      '<div class="option-grid">' + messageOptions.map(function(item) { return optionCard("brand.message", item, "Tom de comunicação", project.brand.message === item); }).join("") + '</div>' +
      errorBox() +
      actions("Continuar", true);
  }

  function renderSlogan() {
    return header("Slogan", "Quer adicionar um slogan?", "Digite o seu, escolha uma sugestão ou pule. O download continua gratuito.", true) +
      '<div class="field-stack"><label>Slogan<input data-field="brand.slogan" value="' + escapeAttr(project.brand.slogan) + '" placeholder="Ex: Tecnologia perto de você"></label></div>' +
      '<div class="suggestion-row">' + suggestedSlogans().map(function(text) { return '<button class="chip" type="button" data-set-slogan="' + escapeAttr(text) + '">' + escapeHtml(text) + '</button>'; }).join("") + '</div>' +
      '<div class="builder-actions"><button class="builder-secondary" type="button" data-action="back">Voltar</button><button class="builder-secondary" type="button" data-action="skip-slogan">Pular e gerar identidade</button><button class="builder-primary" type="button" data-action="generate">Gerar identidade</button></div></section>';
  }

  function renderGenerating() {
    landing.hidden = true;
    builder.hidden = false;
    intro.hidden = true;
    shell.dataset.mode = "builder";
    builder.innerHTML = '<section class="generation-screen"><div class="generation-card minimal-generation"><div class="zappy-loader" aria-label="Zappy preparando sua identidade"><img class="generation-logo" src="./assets/autozap-logo-mark.png" alt="Zappy"><span class="zappy-dizzy" aria-hidden="true">✦ · ✧</span><span class="zappy-splash" aria-hidden="true"></span></div><h2>Gerando identidade</h2><p data-generation-message>' + generationMessages[0] + '</p><small data-generation-status>Conectando ao AutoZap Start.</small></div></section>';
    var index = 0;
    var apiFinished = false;
    var finishedWithFallback = false;
    var message = builder.querySelector("[data-generation-message]");
    var status = builder.querySelector("[data-generation-status]");
    generateIdentityReal().then(function(result) {
      apiFinished = true;
      finishedWithFallback = Boolean(result && result.fallback);
      status.textContent = project.identity && project.identity.imageSource === "autozap-start-image-api" ? "Logo gerada. Preparando a apresentação." : "A imagem não foi gerada. Você poderá tentar novamente na próxima tela.";
    }).catch(function() {
      apiFinished = true;
      finishedWithFallback = true;
      status.textContent = "API indisponivel agora. Uma versao local identificada foi preparada.";
    });
    var timer = setInterval(function() {
      index = Math.min(generationMessages.length, index + 1);
      message.textContent = generationMessages[Math.min(generationMessages.length - 1, index)];
      if (apiFinished && index >= generationMessages.length) {
        clearInterval(timer);
        if (finishedWithFallback) project.apiStatus.identity = "fallback";
        builder.querySelector(".zappy-loader").classList.add("is-dizzy");
        setTimeout(function() { goTo("presentation"); }, 1700);
      }
    }, window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 80 : 620);
  }

  function renderPresentation() {
    var identity = getIdentity();
    return header("Identidade pronta", "Sua identidade visual está pronta.", "Veja a marca aplicada em contextos diferentes. Os downloads abaixo são gratuitos.") +
      '<div class="presentation-grid"><div class="brand-board" style="--brand-primary:' + escapeAttr(identity.colors[0]) + '"><div class="generated-logo">' + escapeHtml(identity.logo) + '</div><h3>' + escapeHtml(identity.name) + '</h3><p>' + escapeHtml(identity.slogan) + '</p><div class="swatches">' + identity.colors.map(swatch).join("") + '</div><small>Tipografia sugerida: ' + escapeHtml(identity.typography) + '</small></div>' +
      '<div class="mockup-grid">' + ["Logo principal", "Perfil do Instagram", "Capa de rede social", "Cartão de visita", "Banner", "Página de loja virtual"].map(function(item) { return '<article class="mockup-card"><strong>' + item + '</strong><small>Modelo visual simulado, preparado para mockups reais.</small></article>'; }).join("") + '</div></div>' +
      '<div class="summary-panel"><strong>Tela-resumo</strong><div class="download-actions"><button class="builder-primary" type="button" data-download="identity">Baixar identidade visual</button><button class="builder-secondary" type="button" data-download="logo">Baixar logotipo</button><button class="builder-secondary" type="button" data-download="materials">Baixar materiais</button></div></div>' +
      actions("Continuar projeto", true);
  }

  function renderImageControls(identity, ready) {
    var message = imageBusy ? "Gerando a logo. Aguarde sem fechar esta tela…" : imageFeedback || (ready ? "Você pode gerar outra versão ou usar uma imagem criada fora da Start." : "A geração anterior não entregou uma imagem de IA. A prévia abaixo é provisória.");
    return '<section class="image-studio" aria-label="Criação da imagem da marca" aria-busy="'+imageBusy+'"><div><span class="image-studio-kicker">'+(ready?'Sua identidade':'Falta a imagem da marca')+'</span><h3>'+(ready?'Ajuste até ficar com a sua cara.':'Crie uma logo de verdade.')+'</h3><p role="status" data-image-feedback>'+escapeHtml(message)+'</p></div><div class="image-studio-actions"><button type="button" class="builder-primary" data-action="retry-logo" '+(imageBusy?'disabled':'')+'>'+(imageBusy?'Gerando…':ready?'Gerar outra logo':'Gerar logo com IA')+'</button><label class="builder-secondary image-upload">Importar imagem<input data-logo-upload type="file" accept="image/png,image/jpeg,image/webp" '+(imageBusy?'disabled':'')+'></label></div><details class="image-studio-alternative"><summary>Prefere criar no Bing?</summary><p>Copie a descrição, crie a imagem com sua conta Microsoft e importe o arquivo aqui. Essa opção abre o site do Bing.</p><div><button type="button" class="builder-secondary" data-action="copy-image-prompt">Copiar descrição da marca</button><a class="builder-secondary" href="https://www.bing.com/images/create" target="_blank" rel="noopener noreferrer">Abrir criador do Bing ↗</a></div><textarea readonly aria-label="Descrição para criar sua logo">'+escapeHtml(imagePayload(identity).prompt)+'</textarea></details></section>';
  }

  async function copyImagePrompt() {
    try {
      await navigator.clipboard.writeText(imagePayload(getIdentity()).prompt);
      var button = builder.querySelector('[data-action="copy-image-prompt"]');
      if (button) button.textContent = "Descrição copiada";
    } catch (error) {
      var text = builder.querySelector('.image-studio-alternative textarea');
      if (text) { text.focus(); text.select(); }
    }
  }

  async function retryLogo() {
    if (imageBusy) return;
    imageBusy = true;
    imageFeedback = "";
    render();
    try {
      await assetsReady;
      var image = await generateVisualImage(apiClient(), true);
      if (image) imageFeedback = "Nova logo gerada. As aplicações abaixo usam esta imagem.";
      else {
        var reason = String(project.apiStatus.image || "");
        imageFeedback = /limite|rate_limit|429/i.test(reason) ? "O limite de imagens foi atingido. Aguarde alguns minutos ou importe uma imagem." : /session/i.test(reason) ? "Não foi possível validar a sessão de geração. Tente novamente. Você também pode importar uma imagem." : /demor|timeout/i.test(reason) ? "A geração demorou mais que o esperado. Tente novamente ou importe uma imagem." : "A IA não entregou uma imagem agora. Tente novamente ou crie no Bing e importe o arquivo. Sua imagem anterior foi mantida.";
      }
      await saveProject();
    } catch (error) {
      imageFeedback = "Não foi possível concluir a geração. Seu projeto foi mantido.";
    } finally { imageBusy = false; render(); }
  }

  async function importLogo(event) {
    var file = event.target.files[0];
    if (!file || imageBusy) return;
    if (!['image/png','image/jpeg','image/webp'].includes(file.type) || file.size > 8 * 1024 * 1024) {
      imageFeedback = "Escolha uma imagem PNG, JPG ou WebP de até 8 MB.";
      render(); return;
    }
    imageBusy = true;
    try {
      var dataUrl = await new Promise(function(resolve,reject) { var reader = new FileReader(); reader.onload = function(){resolve(reader.result);}; reader.onerror = reject; reader.readAsDataURL(file); });
      var image = await loadImageFromUrl(dataUrl);
      await assetsReady;
      var identity = getIdentity();
      identity.imageDataUrl = dataUrl;
      identity.logoPngDataUrl = dataUrl;
      identity.imageMimeType = file.type;
      identity.imageSource = "user-upload";
      identity.imageModel = "";
      identity.imageWidth = image.naturalWidth;
      identity.imageHeight = image.naturalHeight;
      identity.imageBackground = inspectLogoBackground(image);
      identity.mockups = [];
      identity.cacheKey = identitySignature();
      project.identity = identity;
      project.apiStatus.image = "imported";
      await saveProject();
      imageFeedback = Math.min(image.naturalWidth,image.naturalHeight) < 512 ? "Imagem importada. Para mais nitidez em materiais grandes, prefira um arquivo com pelo menos 1024 pixels." : "Imagem importada. Sua marca e as aplicações já foram atualizadas.";
    } catch (error) { imageFeedback = "Esse arquivo não pôde ser aberto. Escolha outra imagem; sua logo anterior foi mantida."; }
    finally { imageBusy = false; render(); }
  }

  function renderPresentationVisual() {
    var identity = getIdentity();
    if(needsArtworkUpgrade()) {
      return header("Estúdio da marca", imageBusy ? "Preparando sua marca." : "Sua marca precisa ser atualizada.", imageBusy ? "Criando um único desenho e preparando os arquivos com texto nítido e suas cores." : "Suas escolhas estão salvas.") + imageFailurePanel() + '<div class="builder-actions"><button class="builder-secondary" type="button" data-action="back">Voltar às escolhas</button></div></section>';
    }
    var logo = brandAssetMarkup(identity);
    var realImage = Boolean(identity.imageDataUrl && (identity.imageSource === "autozap-start-image-api" || identity.imageSource === "user-upload"));
    var imageNote = '<small class="asset-status '+(realImage?'success':'warning')+'">'+(realImage?(identity.imageSource === 'user-upload'?'Imagem importada por você':'Desenho com IA · texto e cores finalizados'):'Prévia provisória · a IA ainda não gerou a logo')+'</small>';
    return header("Estúdio da marca", "Sua marca, do seu jeito.", "Confira a logo, veja as aplicações ilustrativas e baixe seus arquivos.") +
      imageFailurePanel() +
      '<div class="presentation-grid"><div class="brand-board visual-brand-board" style="--brand-primary:' + escapeAttr(identity.colors[0]) + '">' + logo + imageNote + '<h3>' + escapeHtml(identity.name) + '</h3><p>' + escapeHtml(identity.slogan) + '</p><div class="swatches">' + identity.colors.map(swatch).join("") + '</div><small>Tipografia sugerida: ' + escapeHtml(identity.typography) + '</small></div>' +
      '<div class="mockup-grid visual-mockups">' + renderBrandMockups(identity, logo) + '</div></div>' +
      '<div class="summary-panel"><strong>Tela-resumo</strong><div class="download-actions"><button class="builder-primary" type="button" data-download="identity">Baixar identidade visual</button><button class="builder-secondary" type="button" data-download="logo">Baixar logotipo</button><button class="builder-secondary" type="button" data-download="materials">Baixar materiais</button></div></div>' +
      actions("Continuar projeto", true);
  }

  function renderFormalization() {
    return window.AutoZapMei.render();
  }

  function renderInventory() {
    return header("Estoque da sua loja", "Encontre os produtos para começar a vender.", "Explore o catálogo dos fornecedores, monte seu carrinho e negocie diretamente com quem vende.") + '<div class="marketplace" data-marketplace></div><p>Ao concluir, a Start monta sua loja com a sua identidade e os produtos selecionados. Revise a prévia e crie seu acesso gratuito antes de publicar.</p>' + actions("Concluir e criar minha loja", true);
  }

  function siteCheckoutUrl() {
    var configured = (window.AUTOZAP_START_CONFIG || {}).siteCheckoutUrl || "";
    try {
      var url = new URL(configured);
      var allowed = ["mpago.la", "mercadopago.com.br", "www.mercadopago.com.br"];
      return url.protocol === "https:" && !url.username && !url.password && allowed.indexOf(url.hostname) >= 0 ? url.href : "";
    } catch (error) { return ""; }
  }

  function renderPlans() {
    return header("Sua loja online", "Sua loja começa a ganhar vida.", "Veja como sua marca aparece para os clientes. Ajuste os detalhes, confira os produtos e publique no seu ritmo.") +
      '<div data-automatic-site></div><div class="builder-actions"><button class="builder-secondary" type="button" data-action="back">Voltar</button><button class="builder-secondary" type="button" data-site-checkout="history">Consultar compra anterior</button><button class="builder-secondary" type="button" data-action="next">Continuar</button></div></section>';
  }

  function renderAutoZap() {
    return header("Ecossistema AutoZap", "Agora que você entrou para esse mercado, conheça a plataforma criada para ajudar sua loja a crescer.", "O AutoZap pode ajudar com atendimento, clientes, vendas, automação, marketing, catálogo, rotina comercial e inteligência artificial.") +
      window.AutoZapSitesOffer.html() +
      actions("Finalizar", true);
  }

  function renderCompleted() {
    var selection = project.selectedProducts || [];
    try { selection = JSON.parse(localStorage.getItem("autozap_start_selection_v1") || "null") || selection; } catch(error) {}
    var hasSelection = Array.isArray(selection) && selection.length > 0;
    var hasLogo = project.identity && (project.identity.imageSource === "autozap-start-image-api" || project.identity.imageSource === "user-upload") && (project.identity.logoPngDataUrl || project.identity.imageDataUrl);
    var items = [
      ["Identidade visual", hasLogo ? "done" : "available"],
      ["Formalização analisada", project.skipped.formalization ? "skipped" : "available"],
      [hasSelection ? "Produtos selecionados" : "Catálogo de produtos", hasSelection ? "done" : "available"],
      ["Presença online analisada", project.skipped.plans ? "skipped" : "available"],
      ["AutoZap apresentado", "done"]
    ];
    return header("Concluído", "Sua loja começou aqui.", "Você pode baixar seus materiais, revisar o projeto ou continuar depois.") +
      '<div class="timeline-grid">' + items.map(function(item) { return '<article class="timeline-card" data-status="' + item[1] + '"><strong>' + escapeHtml(item[0]) + '</strong><small>' + statusLabel(item[1]) + '</small></article>'; }).join("") + '</div>' +
      '<div class="download-actions"><button class="builder-primary" type="button" data-download="identity">Baixar identidade visual</button><button class="builder-secondary" type="button" data-action="review">Ver meu projeto</button><button class="builder-secondary" type="button" data-action="save-exit">Continuar depois</button><a class="builder-secondary" href="' + AUTOZAP_URL + '" target="_blank" rel="noreferrer">Conhecer o AutoZap</a></div></section>';
  }

  function bindBuilderEvents() {
    var logoFile = builder.querySelector('[data-logo-upload]');
    if (logoFile) logoFile.addEventListener('change', importLogo);
    if (window.AutoZapMei && window.AutoZapMei.animate) window.AutoZapMei.animate(builder);
    var automaticSite = builder.querySelector("[data-automatic-site]");
    if (automaticSite && window.AutoZapSitesAutomatic) window.AutoZapSitesAutomatic.mount(automaticSite, project);
    var market = builder.querySelector("[data-marketplace]");
    if (market && window.AutoZapMarket) window.AutoZapMarket.mount(market, apiClient());
    builder.querySelectorAll("[data-field]").forEach(function(field) {
      field.addEventListener("input", function() {
        setPath(project, field.dataset.field, field.value);
        saveProject();
      });
    });
    builder.querySelectorAll("[data-option-field]").forEach(function(button) {
      button.addEventListener("click", function() {
        var field = button.dataset.optionField;
        var value = button.dataset.optionValue;
        if (button.dataset.multi === "true") toggleArray(getPath(project, field), value);
        else setPath(project, field, value);
        project.error = "";
        saveProject();
        render();
      });
    });
    builder.querySelectorAll("[data-palette]").forEach(function(button) {
      button.addEventListener("click", function() {
        project.brand.colors = paletteOptions[Number(button.dataset.palette)].colors.slice();
        saveProject();
        render();
      });
    });
    builder.querySelectorAll("[data-color-index]").forEach(function(input) {
      input.addEventListener("input", function() {
        project.brand.colors[Number(input.dataset.colorIndex)] = input.value;
        saveProject();
      });
    });
    builder.querySelectorAll("[data-set-name]").forEach(function(button) {
      button.addEventListener("click", function() {
        project.brand.name = button.dataset.setName;
        saveProject();
        render();
      });
    });
    builder.querySelectorAll("[data-set-slogan]").forEach(function(button) {
      button.addEventListener("click", function() {
        project.brand.slogan = button.dataset.setSlogan;
        saveProject();
        render();
      });
    });
    builder.querySelectorAll("[data-inventory-category]").forEach(function(button) {
      button.addEventListener("click", function() {
        toggleArray(project.inventory.categories, button.dataset.inventoryCategory);
        saveProject();
        render();
      });
    });
    builder.querySelectorAll("[data-plan]").forEach(function(button) {
      button.addEventListener("click", function() {
        project.selectedPlan = button.dataset.plan;
        saveProject();
        // Preserve the identity before following the selected offer link.
      });
    });
  }

  function handleAction(action) {
    if (action === "retry-logo") return retryLogo();
    if (action === "copy-image-prompt") return copyImagePrompt();
    if (action === "refresh-mockups") {
      var retry = builder.querySelector('[data-action="refresh-mockups"]');
      if (retry && retry.disabled) return;
      if (retry) { retry.disabled = true; retry.textContent = "Aplicando sua marca..."; }
      project.apiStatus.mockupError = "";
      return generateVisualMockups(apiClient(), project.identity).finally(function() { saveProject(); render(); });
    }
    if (action === "next") return next();
    if (action === "back") return back();
    if (action === "generate") return startGeneration();
    if (action === "skip-slogan") return skipSloganAndGenerate();
    if (action === "new-suggestions") return render();
    if (action === "skip-formalization") { project.skipped.formalization = true; return goTo("inventory"); }
    if (action === "skip-plans") { project.skipped.plans = true; return goTo("autozap"); }
    if (action === "generate-stock") return generateStockSuggestion();
    if (action === "mei-info") { window.open(GOV_MEI_URL, "_blank", "noreferrer"); return; }
    if (action === "review") return goTo("presentation");
    if (action === "save-exit") {
      return saveProject().then(function(){alert(project.apiStatus.storage ? "O navegador não conseguiu salvar tudo. Baixe seus materiais antes de fechar." : "Progresso salvo neste navegador.");});
    }
  }

  function next() {
    if (!validate(project.state)) return render();
    if (project.state === "inventory") project.sitePublicationConsent = true;
    markDone(project.state);
    var index = stateOrder.indexOf(project.state);
    goTo(stateOrder[Math.min(stateOrder.length - 1, index + 1)]);
  }

  function back() {
    var index = stateOrder.indexOf(project.state);
    goTo(stateOrder[Math.max(0, index - 1)]);
  }

  function goTo(nextState) {
    project.state = nextState;
    project.error = "";
    saveProject();
    render();
    scrollBuilderToTop();
  }

  function startGeneration() {
    if (!validate("slogan")) return render();
    if(imageQuotaScope(project.apiStatus.imageFailure)) {goTo("presentation");return;}
    if (!canGenerateIdentity()) {
      project.error = "Este navegador já realizou a criação gratuita inicial. A estrutura está preparada para validar conta, e-mail, sessão, dispositivo e identificador interno no backend.";
      return render();
    }
    project.state = "generating";
    saveProject();
    render();
    scrollBuilderToTop();
  }

  function skipSloganAndGenerate() {
    if (!canGenerateIdentity()) {
      project.error = "Este navegador já realizou a criação gratuita inicial. A estrutura está preparada para validar conta, e-mail, sessão, dispositivo e identificador interno no backend.";
      return render();
    }
    project.brand.slogan = "";
    project.error = "";
    project.state = "generating";
    saveProject();
    render();
    scrollBuilderToTop();
  }

  function scrollBuilderToTop() {
    // Sempre que troca de pagina/etapa do wizard, a tela deve abrir do topo
    // em vez de manter a posicao de scroll da etapa anterior.
    if (typeof window.scrollTo === "function") window.scrollTo(0, 0);
  }

  function canGenerateIdentity() {
    if (project.identity) return true;
    if (Number(project.usage.identityGenerations || 0) >= FREE_GENERATION_LIMIT) {
      project.usage.identityGenerations = 0;
      saveUsage();
    }
    return true;
  }

  function recordIdentityGeneration() {
    if (Number(project.usage.identityGenerations || 0) < FREE_GENERATION_LIMIT) {
      project.usage.identityGenerations += 1;
      saveUsage();
    }
  }

  function validate(stateName) {
    project.error = "";
    if (stateName === "brand-name" && project.brand.name.trim().length < 2) project.error = "Informe ou selecione um nome para a loja.";
    if (stateName === "city" && (!project.brand.city.trim() || !project.brand.uf)) project.error = "Informe cidade e estado.";
    if (stateName === "style" && !project.brand.style) project.error = "Escolha um estilo visual.";
    if (stateName === "products" && !project.brand.products.length) project.error = "Selecione pelo menos um tipo de produto.";
    if (stateName === "logo-style" && !project.brand.logoStyle) project.error = "Escolha um estilo de logotipo.";
    if (stateName === "brand-message" && !project.brand.message) project.error = "Escolha a mensagem principal da marca.";
    saveProject();
    return !project.error;
  }

  // Muda esse valor sempre que a logica de geracao dos mockups mudar (ex.:
  // trocou fotos-base, mudou o jeito de compor a logo). Isso invalida
  // automaticamente qualquer identity.mockups salvo no localStorage de antes
  // da mudanca, sem precisar o usuario limpar o navegador na mao.
  var MOCKUP_SCHEMA_VERSION = "dark-light-variant-v3";

  function identitySignature() {
    return JSON.stringify({
      imageBriefVersion: "graphic-only-brief-v4",
      mockupSchemaVersion: MOCKUP_SCHEMA_VERSION,
      name: project.brand.name || "",
      city: project.brand.city || "",
      uf: project.brand.uf || "",
      style: project.brand.style || "",
      products: project.brand.products.slice().sort(),
      colors: project.brand.colors.slice(),
      logoStyle: project.brand.logoStyle || "",
      message: project.brand.message || "",
      slogan: project.brand.slogan || ""
    });
  }

  function generateIdentityMock() {
    var name = project.brand.name.trim() || "SmartCell";
    return {
      name: name,
      logo: initials(name),
      logoSvg: createLogoSvg(name, project.brand.colors, project.brand.slogan || "", project.brand.logoStyle),
      colors: project.brand.colors.slice(),
      typography: project.brand.style === "Premium" ? "Inter + serif display" : "Inter Bold",
      slogan: project.brand.slogan || "",
      files: ["brand-summary.json", "logo.svg", "social-materials.json"],
      source: "local-fallback",
      cacheKey: identitySignature(),
      mock: true
    };
  }

  async function generateIdentityReal() {
    var api = apiClient();
    // The questionnaire already contains the exact text and palette. Image
    // generation must not wait for or depend on the text-diagnostic service.
    var previous = project.identity;
    if(previous && previous.artworkVersion && previous.logoPngDataUrl) await rememberLastCompleted(previous);
    if(!previous || previous.cacheKey !== identitySignature()) project.identity = generateIdentityMock();
    project.apiStatus.identity = "questionnaire";
    var image = await generateVisualImage(api);
    if(image) { markDone("slogan"); recordIdentityGeneration(); }
    await saveProject();
    return { fallback: !image };
  }

  async function generateVisualImage(api, force) {
    var identity = project.identity || generateIdentityMock();
    delete project.apiStatus.imageFailure;
    try {
      var image = null;
      var signature = identitySignature();
      if (!force && identity && identity.cacheKey === signature && identity.imageDataUrl && identity.imageSource !== "user-upload") {
        await ensurePresentationAssets(identity);
        project.apiStatus.image = identity.imageSource === "autozap-start-image-api" ? "cached" : "local-cached";
        project.apiStatus.mockups = "cached";
        project.identity = identity;
        saveProject();
        return identity.imageDataUrl ? {
          imageDataUrl: identity.imageDataUrl,
          mimeType: identity.imageMimeType || "image/png",
          model: identity.imageModel || ""
        } : null;
      }
      if (api && typeof api.generateStartImage === "function") {
        var pending=identity.pendingArtwork;
        if(pendingGraphicMatches(pending,signature) && pending.version!==window.AutoZapBrandArtwork.version) {
          image={imageDataUrl:pending.imageDataUrl,mimeType:pending.mimeType,model:pending.model};
        } else {
        generationStatus("Aguardando o serviço de imagens.");
        var response = await api.generateStartImage(imagePayload(identity));
        // Retry only a transient request failure, once, using the same API
        // session. Never renew sessions to bypass authorization or limits.
        if(response && !response.ok && !response.aborted && (response.status === 0 || response.status === 408 || response.status >= 500)) {
          generationStatus("A conexão falhou. Fazendo uma segunda tentativa.");
          response = await api.generateStartImage(imagePayload(identity));
        }
        image = normalizeImageResponse(response);
        }
        if (!image) {
          project.apiStatus.image = response && (response.message || response.error) || "image_generation_failed";
          project.apiStatus.imageFailure = {stage:"request",status:response && response.status || 0,code:response && (response.code || response.error) || "image_generation_failed",quotaScope:response && response.quotaScope || ""};
        } else {
          generationStatus("Imagem recebida. Finalizando texto, cores e transparência.");
          identity.pendingArtwork={imageDataUrl:image.imageDataUrl,mimeType:image.mimeType,model:image.model,brandSignature:JSON.stringify(project.brand),version:window.AutoZapBrandArtwork.version};
          var artwork = await window.AutoZapBrandArtwork.compose(image.imageDataUrl, project.brand);
          delete identity.pendingArtwork;
          identity.imageDataUrl = artwork.imageDataUrl;
          identity.logoPngDataUrl = artwork.imageDataUrl;
          identity.logoSvg = artwork.logoSvg;
          identity.artworkVersion = artwork.version;
          identity.typography = artwork.typography;
          identity.name = project.brand.name.trim();
          identity.slogan = project.brand.slogan || "";
          identity.colors = project.brand.colors.slice();
          identity.imageWidth = artwork.width;
          identity.imageHeight = artwork.height;
          identity.imageBackground = artwork.background;
          identity.imageMimeType = "image/png";
          identity.imageModel = image.model || "";
          identity.imageSource = "autozap-start-image-api";
          identity.source = "autozap-start-image-api";
          identity.mock = false;
          identity.mockups = [];
          identity.cacheKey = signature;
          project.apiStatus.image = "connected";
          await rememberLastCompleted(identity);
        }
      } else {
        project.apiStatus.image = "image-client-unavailable";
      }
      await ensurePresentationAssets(identity);
      // Applications use the selected logo on curated photographs. Do not send
      // four extra generation requests or discard their responses without a
      // reference-image capable provider. They are labelled as illustrations.
      return image;
    } catch (error) {
      project.apiStatus.image = error && error.message || "image_generation_failed";
      project.apiStatus.imageFailure = {stage:"composition",status:0,code:project.apiStatus.image};
      await ensurePresentationAssets(identity);
      return null;
    }
  }

  function generationStatus(message) {
    var status=builder.querySelector("[data-generation-status]");
    if(status) status.textContent=message;
  }

  function imageFailurePanel() {
    var failure=project.apiStatus.imageFailure;
    if(!failure && project.apiStatus.image && !/^(connected|cached|local-cached|imported)$/.test(project.apiStatus.image)) {
      var previousCode=String(project.apiStatus.image);
      failure={stage:/^(brand_|image_decode)/.test(previousCode)?"composition":"request",status:/429|rate_limit/i.test(previousCode)?429:0,code:previousCode};
    }
    if(!failure) return "";
    var quota=imageQuotaScope(failure);
    var message=failure.code==="brand_artwork_not_isolated" ? "A IA devolveu uma imagem com fundo ou composição inadequados para isolar a logo." : failure.code==="brand_artwork_contains_wordmark" ? "A IA desenhou palavras onde deveria entregar apenas o símbolo." : failure.stage==="composition" ? "A IA respondeu, mas a imagem não pôde ser preparada como uma logo utilizável." : failure.status===429 ? "O serviço atingiu o limite de geração. Aguarde alguns minutos antes de tentar novamente." : failure.status===401 || failure.status===403 ? "O serviço recusou a sessão de geração." : "O serviço de imagens não concluiu a solicitação. Suas respostas foram mantidas.";
    var hasPrevious=project.identity && project.identity.artworkVersion;
    if(quota==="session") message="Limite de imagens desta sessão atingido. Novas gerações estão bloqueadas para esta sessão; suas escolhas continuam salvas.";
    if(quota==="daily") message="Limite diário de imagens da Start atingido. Suas escolhas continuam salvas.";
    var lastDownload=lastCompletedIdentity?'<p><button class="builder-secondary" type="button" data-download-last-logo>Baixar última logo concluída ('+escapeHtml(lastCompletedIdentity.name)+')</button></p>':'';
    var diagnostic='';
    if(new URLSearchParams(location.search).get('diagnostico')==='1') {
      diagnostic='<details open><summary>Diagnóstico local da imagem</summary><pre style="white-space:pre-wrap">'+escapeHtml(JSON.stringify({brand:project.brand,failure:failure,busy:imageBusy,version:window.AutoZapBrandArtwork.version,request:window.AutoZapImageRequestDiagnostic||null},null,2))+'</pre>';
      var pending=project.identity && project.identity.pendingArtwork;
      if(pending && /^data:image\//.test(pending.imageDataUrl||'')) diagnostic+='<img src="'+escapeAttr(pending.imageDataUrl)+'" alt="Resposta original do gerador" style="display:block;max-width:100%;width:460px">';
      diagnostic+='</details>';
    }
    var preserved=hasPrevious?'<p>'+(project.identity.cacheKey!==identitySignature()?'A logo exibida é a última versão concluída. As novas escolhas ainda não foram aplicadas.':'Sua última logo foi preservada.')+'</p>':'';
    return '<div class="summary-panel" role="alert"><strong>'+message+'</strong>'+preserved+lastDownload+'<p><small>Etapa: '+(failure.stage==="composition"?'preparação da imagem':'serviço de geração')+(failure.status?' · HTTP '+Number(failure.status):'')+'</small></p><button class="builder-secondary" type="button" data-action="retry-logo" '+(imageBusy?'disabled':'')+'>'+(imageBusy?'Tentando novamente…':quota?'Verificar limite e tentar gerar':'Tentar novamente')+'</button>'+diagnostic+'</div>';
  }

  function imageQuotaScope(failure) {
    var code=String(failure && failure.code || "").toUpperCase();
    return failure && failure.quotaScope || (/START_IMAGE_SESSION_LIMIT/.test(code)?"session":/START_IMAGE_DAILY_LIMIT/.test(code)?"daily":"");
  }

  async function rememberLastCompleted(identity) {
    if(!identity || !identity.artworkVersion || !identity.logoPngDataUrl) return;
    lastCompletedIdentity=JSON.parse(JSON.stringify(identity));
    delete lastCompletedIdentity.pendingArtwork;
    if(window.AutoZapBrandStorage) {
      try {await window.AutoZapBrandStorage.put(LAST_COMPLETED_KEY,lastCompletedIdentity);}
      catch(error){project.apiStatus.lastCompletedBackup="unavailable";}
    }
  }

  async function ensurePresentationAssets(identity) {
    if (!identity) return null;
    // Se ja existe uma imagem gerada pela IA, ela sempre manda (mesmo que
    // logoPngDataUrl ja estivesse preenchido com uma versao antiga em cache).
    // So cai para a rasterizacao local do SVG quando nao ha nenhuma imagem de IA.
    if (identity.imageDataUrl) {
      identity.logoPngDataUrl = identity.imageDataUrl;
    } else if (!identity.logoPngDataUrl) {
      identity.logoPngDataUrl = await rasterizeLogoToPng(identity);
    }
    project.identity = identity;
    saveProject();
    return identity;
  }

  function needsArtworkUpgrade() {
    var identity=project.identity;
    return Boolean(identity && ((identity.imageSource === "autozap-start-image-api" && identity.artworkVersion !== window.AutoZapBrandArtwork.version) ||
      (pendingGraphicMatches(identity.pendingArtwork,identitySignature()) && identity.pendingArtwork.version!==window.AutoZapBrandArtwork.version)));
  }

  function pendingGraphicMatches(pending,signature) {
    if(!pending) return false;
    if(pending.brandSignature) return pending.brandSignature===JSON.stringify(project.brand);
    try {
      var previous=JSON.parse(pending.signature),current=JSON.parse(signature);
      delete previous.imageBriefVersion;delete current.imageBriefVersion;
      delete previous.mockupSchemaVersion;delete current.mockupSchemaVersion;
      return JSON.stringify(previous)===JSON.stringify(current);
    } catch(error) { return false; }
  }

  async function rasterizeLogoToPng(identity) {
    var svg = ensureLogoSvg(identity || getIdentity());
    var blob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    try {
      var image = await loadImageFromUrl(url);
      var canvas = document.createElement("canvas");
      canvas.width = 720;
      canvas.height = 260;
      var context = canvas.getContext("2d");
      if (!context) return "";
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      return canvas.toDataURL("image/png");
    } catch (error) {
      return "";
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  function loadImageFromUrl(src) {
    return new Promise(function(resolve, reject) {
      var image = new Image();
      var timeout = setTimeout(function(){ reject(new Error('image_decode_timeout')); },15000);
      image.onload = function() { clearTimeout(timeout); resolve(image); };
      image.onerror = function(error) { clearTimeout(timeout); reject(error); };
      image.src = src;
    });
  }

  function inspectLogoBackground(image) {
    try {
      var canvas = document.createElement('canvas');
      canvas.width = canvas.height = 16;
      var context = canvas.getContext('2d', {willReadFrequently:true});
      context.drawImage(image,0,0,16,16);
      var samples = [[0,0],[15,0],[0,15],[15,15]].map(function(point){return context.getImageData(point[0],point[1],1,1).data;});
      if (samples.some(function(pixel){return pixel[3]<200;})) return 'transparent';
      var brightness = samples.reduce(function(sum,pixel){return sum+(pixel[0]+pixel[1]+pixel[2])/3;},0)/samples.length;
      return brightness>200?'light':brightness<65?'dark':'mixed';
    } catch (error) { return 'mixed'; }
  }

  async function generateVisualMockups(api, identity) {
    identity = identity || project.identity || generateIdentityMock();
    var signature = identitySignature();
    if (identity.cacheKey === signature && Array.isArray(identity.mockups) && identity.mockups.length === mockupImageSpecs(identity).length && identity.mockups.every(function(item) { return item.integratedLogo === true && Boolean(item.imageDataUrl); })) {
      project.apiStatus.mockups = "cached";
      project.identity = identity;
      saveProject();
      return identity.mockups;
    }
    if (!api || typeof api.generateStartImage !== "function") {
      project.apiStatus.mockups = Array.isArray(identity.mockups) && identity.mockups.length ? "cached" : "image-client-unavailable";
      return identity.mockups || [];
    }
    var specs = mockupImageSpecs(identity);
    var mockups = identity.cacheKey === signature && Array.isArray(identity.mockups) ? identity.mockups.filter(function(item) { return item.integratedLogo === true && Boolean(item.imageDataUrl); }) : [];
    var pendingSpecs = specs.filter(function(spec) { return !mockups.some(function(item) { return item.type === spec.type; }); });
    var concurrency = 2;
    if (!identity.logoPngDataUrl) await ensurePresentationAssets(identity);
    for (var index = 0; index < pendingSpecs.length; index += concurrency) {
      var batch = pendingSpecs.slice(index, index + concurrency);
      var results = await Promise.all(batch.map(function(spec) {
        return generateSingleMockup(api, identity, spec);
      }));
      results.forEach(function(mockup) {
        if (mockup) mockups.push(mockup);
      });
      if (mockups.length) {
        project.apiStatus.mockups = mockups.length + "/" + specs.length;
        identity.mockups = mockups.slice();
        identity.mockupsGeneratedAt = new Date().toISOString();
        identity.cacheKey = signature;
        project.identity = identity;
        saveProject();
      }
    }
    if (!mockups.length && project.apiStatus.mockups !== "image-client-unavailable") {
      project.apiStatus.mockups = "mockup_generation_failed";
    } else if (mockups.length === specs.length) {
      project.apiStatus.mockups = "connected";
    }
    identity.mockups = mockups;
    if (mockups.length === specs.length) {
      identity.mockupsGeneratedAt = new Date().toISOString();
      identity.cacheKey = signature;
    }
    project.identity = identity;
    saveProject();
    return mockups;
  }

  // Fotos-base reais e curadas (nao geradas por IA) para os tipos que ja tem
  // acervo pronto em assets/mockups/. A logo entra por cima via CSS
  // (.overlay-storefront, .overlay-tshirt, .overlay-business-card,
  // .overlay-bag em start-app.css), entao aqui so precisamos da foto de
  // fundo — nenhuma chamada de API e necessaria para esses tipos. Tem duas
  // versoes de cada foto (branca/preta) para dar contraste com a paleta:
  // paleta clara usa fundo escuro (preta) e paleta escura usa fundo claro
  // (branca), senao a logo pode sumir de contraste na foto.
  var CURATED_MOCKUP_ASSETS = {
    storefront: { light: "./assets/mockups/loja-branca.png", dark: "./assets/mockups/loja-preta.png" },
    tshirt: { light: "./assets/mockups/camiseta-branca.png", dark: "./assets/mockups/camiseta-preta.png" },
    "business-card": { light: "./assets/mockups/cartao-branco.png", dark: "./assets/mockups/cartao-preto.png" },
    bag: { light: "./assets/mockups/sacola-branca.png", dark: "./assets/mockups/sacola-preta.png" }
  };

  function paletteIsLight(colors) {
    // Usa a cor MAIS CLARA das 3 (nao a media, nem so a Principal): a logo
    // costuma usar as 3 cores da paleta em partes diferentes do desenho, e
    // se qualquer uma delas for quase branca, essa parte do desenho some
    // numa foto-base branca independente de qual e a cor Principal.
    var list = Array.isArray(colors) ? colors : [];
    var maxLum = 0;
    list.forEach(function(hex) {
      var c = String(hex || "").trim().replace("#", "");
      if (c.length === 3) c = c.split("").map(function(ch) { return ch + ch; }).join("");
      if (!/^[0-9a-f]{6}$/i.test(c)) return;
      var r = parseInt(c.slice(0, 2), 16), g = parseInt(c.slice(2, 4), 16), b = parseInt(c.slice(4, 6), 16);
      var lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
      if (lum > maxLum) maxLum = lum;
    });
    return maxLum > 0.75;
  }

  async function generateSingleMockup(api, identity, spec) {
    try {
      var response = await api.generateStartImage(mockupImagePayload(identity, spec));
      var image = normalizeImageResponse(response);
      if (!image) { project.apiStatus.mockupError = response && (response.message || response.error) || "Não foi possível gerar esta aplicação agora."; return null; }
      return {
        type: spec.type,
        title: spec.title,
        imageDataUrl: image.imageDataUrl,
        mimeType: image.mimeType || "image/png",
        model: image.model || "",
        integratedLogo: image.integratedLogo === true,
        source: "autozap-start-image-api"
      };
    } catch (error) {
      project.apiStatus.mockups = error && error.message || "mockup_generation_failed";
      return null;
    }
  }

  function mockupImageSpecs(identity) {
    return [
      {type: "storefront", title: "Fachada da loja", prompt: "Photorealistic exterior of a compact premium smartphone shop. Place the reference logo once as dimensional signage directly on the dark navy fascia above the glass entrance, aligned with the building perspective. Clean architectural photography, daylight, full storefront visible."},
      {type: "tshirt", title: "Camiseta da equipe", prompt: "Premium plain navy polo shirt, small embroidered reference logo on the left chest, following fabric folds and lighting. Professional studio product photograph, pale grey background, realistic fine cotton texture, elegant restrained branding."},
      {type: "business-card", title: "Cartão de visita", prompt: "Premium dark navy business card resting on a light stone desk, three-quarter perspective. Reference logo printed once directly on the card, white lettering and original accent colors, subtle embossed finish, soft studio shadows. No contact details."},
      {type: "bag", title: "Sacola da loja", prompt: "A premium dark navy paper shopping bag with rope handles on a light studio surface. Reference logo printed once directly on the paper, centered and following its perspective and texture, white lettering and original accent colors. No person, no other packaging."}
    ];
  }

  function mockupImagePayload(identity, spec) {
    return {
      prompt: "Use the exact logo artwork in reference image 0. Preserve its lettering, symbol and proportions. " + spec.prompt + " Treat the background of the reference as the product surface, not as a separate square. No sticker, no floating rectangle, no frame, no inset image. No extra words, no slogan, no invented logo, no repeated branding. Integrate the artwork naturally into the material. Professional brand presentation photograph.",
      storeName: identity.name,
      referenceImageDataUrl: identity.logoPngDataUrl || identity.imageDataUrl || "",
      source: "autozap-start-mockup-" + spec.type
    };
  }

  function imagePayload(identity) {
    return window.AutoZapBrandBrief.build(project.brand);
  }

  function normalizeImageResponse(response) {
    var source = findImagePayload(response);
    if (!source) return null;
    var imageBase64 = source.imageBase64 || source.base64 || "";
    var dataUrl = source.imageDataUrl || source.dataUrl || "";
    var mimeType = source.mimeType || source.type || "image/png";
    if (!dataUrl && imageBase64) {
      dataUrl = String(imageBase64).indexOf("data:") === 0 ? imageBase64 : "data:" + mimeType + ";base64," + imageBase64;
    }
    return dataUrl ? { imageDataUrl: dataUrl, mimeType: mimeType, model: source.model || "", integratedLogo: source.integratedLogo === true } : null;
  }

  function findImagePayload(value) {
    if (!value || typeof value !== "object") return null;
    if (typeof value.imageDataUrl === "string" || typeof value.dataUrl === "string" || typeof value.imageBase64 === "string" || typeof value.base64 === "string") return value;
    if (value.data && typeof value.data === "object") {
      var fromData = findImagePayload(value.data);
      if (fromData) return fromData;
    }
    if (value.body && typeof value.body === "object") {
      var fromBody = findImagePayload(value.body);
      if (fromBody) return fromBody;
    }
    if (value.raw && typeof value.raw === "object") {
      var fromRaw = findImagePayload(value.raw);
      if (fromRaw) return fromRaw;
    }
    if (value.image && typeof value.image === "object") {
      var fromImage = findImagePayload(value.image);
      if (fromImage) return fromImage;
    }
    return null;
  }

  function identityPayload() {
    var location = [project.brand.city, project.brand.uf].filter(Boolean).join("/");
    var prompt = [
      "Crie uma identidade visual inicial para uma loja de celulares e acessorios chamada " + project.brand.name + ".",
      location ? "A loja vai atuar em " + location + "." : "",
      project.brand.style ? "Estilo visual desejado: " + project.brand.style + "." : "",
      project.brand.products.length ? "Produtos principais: " + project.brand.products.join(", ") + "." : "",
      project.brand.colors.length ? "Cores escolhidas: " + project.brand.colors.join(", ") + "." : "",
      project.brand.logoStyle ? "Preferencia de logotipo: " + project.brand.logoStyle + "." : "",
      project.brand.message ? "Mensagem que a marca deve transmitir: " + project.brand.message + "." : "",
      project.brand.slogan ? "Slogan sugerido pelo usuario: " + project.brand.slogan + "." : "",
      "Gere uma resposta estruturada para a previa gratuita com nome, slogan, tom de comunicacao, descricao curta para WhatsApp, paleta, tipografia e sugestoes visuais simples."
    ].filter(Boolean).join(" ");
    return {
      storeName: project.brand.name,
      name: project.brand.name,
      city: project.brand.city,
      state: project.brand.uf,
      businessType: "loja de celulares e acessorios",
      focus: project.brand.products.join(", "),
      products: project.brand.products.slice(),
      categories: project.brand.products.slice(),
      style: project.brand.style,
      colors: project.brand.colors.slice(),
      logoStyle: project.brand.logoStyle,
      brandMessage: project.brand.message,
      message: prompt,
      prompt: prompt,
      description: prompt,
      slogan: project.brand.slogan,
      source: "autozap-start-desktop"
    };
  }

  function normalizeApiIdentity(response) {
    var data = response.data && typeof response.data === "object" ? response.data : response;
    var name = project.brand.name.trim() || data.storeName || data.name || "SmartCell";
    var colors = project.brand.colors && project.brand.colors.length ? project.brand.colors.slice(0, 3) : Array.isArray(data.colors) && data.colors.length ? data.colors.slice(0, 3) : [];
    while (colors.length < 3) colors.push(project.brand.colors[colors.length] || "#2f6bff");
    var slogan = project.brand.slogan || "";
    return {
      name: name,
      logo: data.logo || initials(name),
      logoSvg: data.logoSvg || createLogoSvg(name, colors, slogan, project.brand.logoStyle),
      colors: colors,
      typography: data.typography || data.font || (project.brand.style === "Premium" ? "Inter + serif display" : "Inter Bold"),
      slogan: slogan,
      tone: data.tone || project.brand.message,
      instagramBio: data.instagramBio || "",
      whatsappDescription: data.whatsappDescription || "",
      googleDescription: data.googleDescription || data.googleBusinessDescription || "",
      visualSuggestions: data.visualSuggestions || [],
      files: ["brand-summary.json", "logo.svg", "social-materials.json"],
      source: "autozap-start-api",
      apiRaw: response,
      mock: false
    };
  }

  function getIdentity() {
    return project.identity || {
      name: project.brand.name || "SmartCell",
      logo: initials(project.brand.name || "SmartCell"),
      logoSvg: createLogoSvg(project.brand.name || "SmartCell", project.brand.colors, project.brand.slogan || "", project.brand.logoStyle),
      colors: project.brand.colors,
      typography: "Inter Bold",
      slogan: project.brand.slogan || "",
      files: [],
      mock: true
    };
  }

  function ensureLogoSvg(identity) {
    if(identity.artworkVersion && identity.logoSvg) return identity.logoSvg;
    identity.logoSvg = createLogoSvg(identity.name, identity.colors, identity.slogan, project.brand.logoStyle);
    return identity.logoSvg;
  }

  function createLogoSvg(name, colors, slogan, logoStyle) {
    var safeName = String(name || "SmartCell").trim() || "SmartCell";
    var safeSlogan = String(slogan || "").trim();
    var initialsText = initials(safeName);
    var palette = Array.isArray(colors) && colors.length ? colors.slice(0, 3) : ["#2f6bff", "#07133f", "#0faa62"];
    while (palette.length < 3) palette.push(["#2f6bff", "#07133f", "#0faa62"][palette.length]);
    var primary = sanitizeColor(palette[0], "#2f6bff");
    var secondary = sanitizeColor(palette[1], "#07133f");
    var accent = sanitizeColor(palette[2], "#0faa62");
    var symbol = /emblema|s[ií]mbolo/i.test(logoStyle || "") ? '<path d="M96 54 134 76v43l-38 22-38-22V76z" fill="' + primary + '"/><path d="M96 70 120 84v28l-24 14-24-14V84z" fill="' + accent + '"/>' : '<rect x="56" y="54" width="80" height="88" rx="26" fill="' + primary + '"/><path d="M82 86h28c12 0 20 8 20 19s-8 19-20 19H82z" fill="' + accent + '"/><circle cx="79" cy="105" r="8" fill="#fff"/>';
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 720 260" role="img" aria-label="' + escapeSvg(safeName) + '"><defs><linearGradient id="azsLogoBg" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="' + secondary + '"/><stop offset="1" stop-color="' + primary + '"/></linearGradient></defs><rect width="720" height="260" rx="34" fill="url(#azsLogoBg)"/><circle cx="96" cy="98" r="74" fill="rgba(255,255,255,.10)"/>' + symbol + '<text x="178" y="116" fill="#fff" font-family="Inter, Arial, sans-serif" font-size="54" font-weight="900" letter-spacing="0">' + escapeSvg(safeName) + '</text><text x="180" y="158" fill="rgba(255,255,255,.74)" font-family="Inter, Arial, sans-serif" font-size="22" font-weight="700" letter-spacing="0">' + escapeSvg(safeSlogan.slice(0, 58)) + '</text><text x="82" y="113" fill="#fff" font-family="Inter, Arial, sans-serif" font-size="24" font-weight="900" text-anchor="middle">' + escapeSvg(initialsText) + '</text></svg>';
  }

  function logoMarkup(svg) {
    return '<div class="generated-logo visual-logo image-logo"><img src="data:image/svg+xml;charset=utf-8,' + escapeAttr(encodeURIComponent(svg)) + '" alt="Logotipo"></div>';
  }

  function brandAssetMarkup(identity) {
    var logoSrc = identity.logoPngDataUrl || identity.imageDataUrl;
    if (logoSrc) {
      var previewBackground=identity.artworkVersion && paletteIsLight([identity.colors[0]]) ? ' style="--logo-preview-background:#111827"' : '';
      return '<div class="generated-logo visual-logo image-logo"'+previewBackground+'><img src="' + escapeAttr(logoSrc) + '" alt="Logotipo de ' + escapeAttr(identity.name) + '"></div>';
    }
    return logoMarkup(ensureLogoSvg(identity));
  }

  function renderBrandMockups(identity) {
    var real = mockupsByType(Array.isArray(identity.mockups) ? identity.mockups : []);
    var cards = mockupImageSpecs(identity).map(function(spec) {
      if (real[spec.type] && real[spec.type].integratedLogo === true && real[spec.type].imageDataUrl) return realMockupCard(real[spec.type], spec.type, identity);
      var asset = CURATED_MOCKUP_ASSETS[spec.type];
      var background = identity.imageBackground || 'mixed';
      var useDark = identity.artworkVersion ? paletteIsLight([identity.colors[0]]) : background === 'dark' || (background !== 'light' && paletteIsLight(identity.colors));
      var photo = useDark ? asset.dark : asset.light;
      return '<article class="mockup-card real-image-mockup"><img class="real-mockup-bg" src="'+escapeAttr(photo)+'" alt="'+escapeAttr(spec.title)+'" loading="lazy"><div class="real-brand-overlay overlay-'+escapeAttr(spec.type)+' logo-surface-'+background+'">'+brandAssetMarkup(identity)+'</div><div class="real-mockup-label"><strong>'+escapeHtml(spec.title)+'</strong><small>Aplicação ilustrativa da sua logo</small></div></article>';
    }).join("");
    return cards;
  }

  function mockupsByType(mockups) {
    return mockups.reduce(function(index, item) {
      if (item && item.type) index[item.type] = item;
      return index;
    }, {});
  }

  function realMockupCard(mockup, modifier, identity) {
    return '<article class="mockup-card real-image-mockup real-' + escapeAttr(modifier) + '"><img class="real-mockup-bg" src="' + escapeAttr(mockup.imageDataUrl) + '" alt="' + escapeAttr(mockup.title) + '">' + '<div class="real-mockup-label"><strong>' + escapeHtml(mockup.title) + '</strong><small>Prévia da sua marca</small></div></article>';
  }

  function sanitizeColor(value, fallback) {
    var text = String(value || "").trim();
    return /^#[0-9a-f]{3}([0-9a-f]{3})?$/i.test(text) ? text : fallback;
  }

  function escapeSvg(value) {
    return String(value || "").replace(/[&<>"']/g, function(char) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" }[char];
    });
  }

  function slugify(value) {
    return String(value || "loja").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "").slice(0, 24) || "loja";
  }

  function buildStockSuggestion(reason) {
    return {
      orderId: "AZS-" + Date.now().toString(36).toUpperCase(),
      supplier: reason === "empty" ? "Nenhum fornecedor parceiro cadastrado" : "Sugestao local temporaria",
      items: (project.inventory.categories.length ? project.inventory.categories : project.brand.products).slice(0, 5).map(function(category, index) {
        return { category: category, quantity: (index + 1) * 6 };
      }),
      paymentNote: "Pagamento diretamente ao fornecedor. Pix do fornecedor.",
      source: reason === "empty" ? "api-empty" : "local-fallback",
      mock: reason !== "empty"
    };
  }

  async function generateStockSuggestion() {
    var api = apiClient();
    project.inventory.loading = true;
    project.inventory.suggestion = null;
    saveProject();
    render();
    try {
      if (!api || typeof api.apiGetStartSuppliers !== "function") {
        project.inventory.suggestion = buildStockSuggestion("api-client-unavailable");
        project.apiStatus.suppliers = "api-client-unavailable";
      } else {
        var response = await api.apiGetStartSuppliers();
        var suppliers = response && (response.suppliers || response.data) || [];
        if (!Array.isArray(suppliers) || !suppliers.length) {
          project.inventory.suggestion = buildStockSuggestion("empty");
          project.inventory.suggestion.items = [];
          project.inventory.suggestion.paymentNote = "O endpoint de fornecedores respondeu, mas ainda nao ha fornecedor parceiro cadastrado para montar pedido real.";
          project.apiStatus.suppliers = "empty";
        } else {
          project.inventory.suggestion = await buildApiStockSuggestion(api, suppliers);
          project.apiStatus.suppliers = "connected";
        }
      }
    } catch (error) {
      project.inventory.suggestion = buildStockSuggestion("api-error");
      project.inventory.suggestion.apiError = error && error.message || "suppliers_load_failed";
      project.apiStatus.suppliers = project.inventory.suggestion.apiError;
    }
    project.inventory.loading = false;
    saveProject();
    render();
  }

  async function buildApiStockSuggestion(api, suppliers) {
    var supplier = suppliers[0] || {};
    var products = [];
    if (supplier.id && typeof api.apiGetStartSupplierProducts === "function") {
      var response = await api.apiGetStartSupplierProducts(supplier.id);
      products = response && (response.products || response.data) || [];
      if (!Array.isArray(products)) products = [];
    }
    var categories = project.inventory.categories.length ? project.inventory.categories : project.brand.products;
    var items = products.length ? products.slice(0, 5).map(function(product, index) {
      return {
        category: product.category || product.name || categories[index % Math.max(categories.length, 1)] || "Produto",
        quantity: Number(product.suggestedQuantity || product.quantity || 6)
      };
    }) : [];
    return {
      orderId: "AZS-" + Date.now().toString(36).toUpperCase(),
      supplier: supplier.name || supplier.companyName || supplier.tradeName || "Fornecedor parceiro",
      supplierId: supplier.id || "",
      items: items,
      paymentNote: products.length ? "Estimativa para planejamento. Confirme preços e disponibilidade com o fornecedor. Nenhum pedido foi enviado." : "O fornecedor não retornou produtos. Nenhum pedido foi criado ou enviado.",
      source: products.length ? "portal-fornecedor-api" : "api-empty",
      mock: false
    };
  }

  function inventorySuggestion() {
    var suggestion = project.inventory.suggestion;
    if (!suggestion) {
      return '<div class="summary-panel inventory-suggestion inventory-suggestion-empty"><span class="status-pill">Prévia</span><strong>Sua sugestão vai aparecer aqui</strong><p>Quando voc\u00ea gerar a estimativa, este painel mostra fornecedor, itens, quantidades e a leitura inicial do pedido.</p><ul><li><span>Investimento</span><b>Selecionado no topo</b></li><li><span>Categorias</span><b>Mix do estoque</b></li><li><span>Endereço</span><b>Opcional agora</b></li></ul><small>Sem gerar nada ainda, voc\u00ea j\u00e1 pode revisar o fluxo e voltar depois.</small></div>';
    }
    var label = suggestion.source === "portal-fornecedor-api" ? "Estimativa com catálogo do fornecedor" : suggestion.source === "api-empty" ? "Catálogo sem produtos disponíveis" : "Estimativa local";
    var items = suggestion.items && suggestion.items.length ? '<ul class="inventory-items">' + suggestion.items.map(function(item) { return '<li><span>' + escapeHtml(item.category) + '</span><b>' + item.quantity + ' un.</b></li>'; }).join("") + '</ul>' : '<p class="inventory-empty-copy">Nenhum item real retornado pelo Portal do Fornecedor ainda.</p>';
    return '<div class="summary-panel inventory-suggestion"><div class="inventory-suggestion-head"><span class="status-pill">' + escapeHtml(label) + '</span><strong>Prévia de estoque</strong><p>Fornecedor: ' + escapeHtml(suggestion.supplier) + '</p></div>' + items + '<small>' + escapeHtml(suggestion.paymentNote) + '</small></div>';
  }

  async function identityForDownload(identity) {
    var existing = mockupsByType(identity.mockups || []);
    var logo = await loadImageFromUrl(identity.logoPngDataUrl || identity.imageDataUrl || 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(ensureLogoSvg(identity)));
    var background = identity.imageBackground || inspectLogoBackground(logo);
    var useDark = identity.artworkVersion ? paletteIsLight([identity.colors[0]]) : background === 'dark' || (background !== 'light' && paletteIsLight(identity.colors));
    // Match the positions and blend modes of the four on-screen applications.
    var positions = {
      storefront: [0.503, 0.253, 0.51, 0],
      tshirt: [0.635, 0.28, 0.20, 0],
      'business-card': [0.616, 0.5975, 0.31, -6.5],
      bag: [0.48, 0.5985, 0.34, 0]
    };
    var mockups = [];
    for (var spec of mockupImageSpecs(identity)) {
      var previous = existing[spec.type];
      if (previous && previous.integratedLogo && previous.imageDataUrl) {
        mockups.push(previous);
        continue;
      }
      var assets = CURATED_MOCKUP_ASSETS[spec.type];
      var photo = await loadImageFromUrl(useDark ? assets.dark : assets.light);
      var canvas = document.createElement('canvas');
      canvas.width = photo.naturalWidth;
      canvas.height = photo.naturalHeight;
      var context = canvas.getContext('2d');
      context.drawImage(photo, 0, 0);
      var position = positions[spec.type];
      var size = canvas.width * position[2];
      var scale = Math.min(size / logo.naturalWidth, size / logo.naturalHeight);
      var width = logo.naturalWidth * scale;
      var height = logo.naturalHeight * scale;
      context.translate(canvas.width * position[0], canvas.height * position[1]);
      context.rotate(position[3] * Math.PI / 180);
      context.globalCompositeOperation = background === 'light' ? 'multiply' : background === 'dark' ? 'screen' : 'source-over';
      context.drawImage(logo, -width / 2, -height / 2, width, height);
      mockups.push({type: spec.type, title: spec.title, integratedLogo: true, imageDataUrl: canvas.toDataURL('image/png')});
    }
    // Export-only images stay out of project storage and do not consume AI quota.
    return Object.assign({}, identity, {mockups: mockups});
  }

  async function downloadProject(type) {
    var identity = getIdentity();
    if (type !== 'logo' && window.AutoZapBrandDownload) identity = await identityForDownload(identity);
    if(window.AutoZapBrandDownload && window.AutoZapBrandDownload.download(identity,type)) return;
    if (type === "logo") {
      if (identity.imageDataUrl) {
        var imageLink = document.createElement("a");
        imageLink.href = identity.imageDataUrl;
        imageLink.download = slugify(identity.name) + "-logo.png";
        imageLink.click();
        return;
      }
      var svg = ensureLogoSvg(identity);
      var logoBlob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
      var logoUrl = URL.createObjectURL(logoBlob);
      var logoLink = document.createElement("a");
      logoLink.href = logoUrl;
      logoLink.download = slugify(identity.name) + "-logo.svg";
      logoLink.click();
      URL.revokeObjectURL(logoUrl);
      return;
    }
    var payload = {
      type: type,
      generatedAt: new Date().toISOString(),
      note: type === "materials" ? "Pacote gratuito com dados da identidade e logo SVG embutida." : "Download gratuito da identidade visual.",
      brand: project.brand,
      identity: identity,
      inventory: project.inventory,
      apiStatus: project.apiStatus
    };
    var blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    var url = URL.createObjectURL(blob);
    var link = document.createElement("a");
    link.href = url;
    link.download = "autozap-start-" + type + ".json";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  function optionCard(field, value, description, active, multi) {
    return '<button class="option-card ' + (active ? "active" : "") + '" type="button" data-option-field="' + escapeAttr(field) + '" data-option-value="' + escapeAttr(value) + '" data-multi="' + (multi ? "true" : "false") + '"><strong>' + escapeHtml(value) + '</strong><small>' + escapeHtml(description) + '</small></button>';
  }

  function suggestedNames() {
    var roots = ["SmartCell", "PrimeCell", "ZapCell Store", "ConnectCell", "Cell Mais", "NovaCell"];
    return roots.sort(function() { return Math.random() - .5; }).slice(0, 4);
  }

  function suggestedSlogans() {
    var city = project.brand.city || "você";
    return [
      "Tecnologia perto de " + city + ".",
      "Seu celular em boas mãos.",
      "Acessórios e atendimento sem complicação.",
      "Conectando você ao que importa."
    ];
  }

  function labelForState(stateName) {
    var labels = {
      "brand-name": "Nome",
      "city": "Cidade",
      "style": "Estilo",
      "products": "Produtos",
      "colors": "Cores",
      "logo-style": "Logo",
      "brand-message": "Mensagem",
      "slogan": "Slogan",
      "presentation": "Identidade visual",
      "formalization": "Formalização opcional",
      "inventory": "Estoque",
      "plans": "Sua loja online",
      "autozap": "AutoZap",
      "completed": "Final"
    };
    return labels[stateName] || "Projeto";
  }

  function statusLabel(status) {
    return { done: "Concluído", skipped: "Ignorado", available: "Disponível" }[status] || "Pendente";
  }

  function markDone(stateName) {
    project.completed[stateName] = true;
  }

  function errorBox() {
    return project.error ? '<div class="error-box">' + escapeHtml(project.error) + '</div>' : "";
  }

  function options(items, selected, emptyLabel) {
    var html = emptyLabel ? '<option value="">' + escapeHtml(emptyLabel) + '</option>' : "";
    return html + items.filter(Boolean).map(function(item) {
      return '<option ' + (item === selected ? "selected" : "") + '>' + escapeHtml(item) + '</option>';
    }).join("");
  }

  function swatch(color) {
    return '<i style="background:' + escapeAttr(color) + '"></i>';
  }

  function samePalette(a, b) {
    return a.join("|").toLowerCase() === b.join("|").toLowerCase();
  }

  function toggleArray(array, value) {
    var index = array.indexOf(value);
    if (index >= 0) array.splice(index, 1);
    else array.push(value);
  }

  function setPath(target, path, value) {
    var parts = path.split(".");
    var cursor = target;
    parts.slice(0, -1).forEach(function(part) { cursor = cursor[part]; });
    cursor[parts[parts.length - 1]] = value;
  }

  function getPath(target, path) {
    return path.split(".").reduce(function(cursor, part) { return cursor && cursor[part]; }, target);
  }

  function initials(value) {
    return String(value || "AZ").split(/\s+/).filter(Boolean).slice(0, 2).map(function(word) { return word.charAt(0); }).join("").toUpperCase() || "AZ";
  }

  function escapeHtml(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function(char) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char];
    });
  }

  function apiClient() {
    if (window.AutoZapAPI) return window.AutoZapAPI;
    try {
      if (typeof AutoZapAPI !== "undefined") return AutoZapAPI;
    } catch (error) {
      return null;
    }
    return null;
  }

  function escapeAttr(value) {
    return escapeHtml(value);
  }
})();
