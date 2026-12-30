(function(){

  /* ---------- Tema claro/escuro ---------- */
  var themeBtn = document.getElementById('theme-toggle');
  function currentTheme(){
    var attr = document.documentElement.getAttribute('data-theme');
    if (attr) return attr;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  function setTheme(t){
    document.documentElement.setAttribute('data-theme', t);
    localStorage.setItem('cc_theme', t);
  }
  if (themeBtn) {
    themeBtn.addEventListener('click', function(){
      setTheme(currentTheme() === 'dark' ? 'light' : 'dark');
    });
  }

  /* ---------- Cabeçalho fixo + estado de login: alterna telas sem sair da Home ---------- */
  var publicView = document.getElementById('public-view');
  var whatsappFab = document.getElementById('whatsapp-fab');
  var dashboardView = document.getElementById('dashboard-view');
  var clientView = document.getElementById('client-view');
  var editProfileView = document.getElementById('edit-profile-view');
  var acessoProfissional = document.getElementById('acesso-profissional');
  var btnEntrar = document.getElementById('btn-entrar');
  var btnSairTop = document.getElementById('btn-sair-top');
  var linkQuemSou = document.getElementById('link-quemsou');
  var linkContato = document.getElementById('link-contato');

  var loggedIn = false;
  var currentScreen = 'public';

  function updateChrome(){
    var isPublicScreen = currentScreen === 'public';
    if (linkQuemSou) linkQuemSou.hidden = !isPublicScreen;
    if (linkContato) linkContato.hidden = !isPublicScreen;
    if (whatsappFab) whatsappFab.hidden = !isPublicScreen;
    if (btnEntrar) btnEntrar.hidden = loggedIn;
    if (btnSairTop) btnSairTop.hidden = !loggedIn;
    if (acessoProfissional) acessoProfissional.hidden = !loggedIn;
  }

  function showScreen(screen){
    currentScreen = screen;
    publicView.hidden = screen !== 'public';
    dashboardView.hidden = screen !== 'dashboard';
    clientView.hidden = screen !== 'client';
    if (editProfileView) editProfileView.hidden = screen !== 'edit-profile';
    // A área de trabalho (dashboard) ocupa a tela inteira, sem o espaçamento de página
    // pública; isso também é o que deixa o ajuste de altura do celular (100dvh) funcionar
    // sem sobrar borda do fundo da página abaixo dela.
    document.body.classList.toggle('tela-dashboard', screen === 'dashboard');
    updateChrome();
  }

  /* ---------- Login profissional: popover perto do botão (sem autenticação real, fase de testes) ---------- */
  var loginModal = document.getElementById('login-modal');
  var loginBox = loginModal ? loginModal.querySelector('.modal-box') : null;
  var loginClose = document.getElementById('login-close');
  var loginForm = document.getElementById('login-form');

  function positionLoginBox(){
    if (!loginBox || !btnEntrar) return;
    var rect = btnEntrar.getBoundingClientRect();
    loginBox.style.top = (rect.bottom + 10) + 'px';
    loginBox.style.right = (window.innerWidth - rect.right) + 'px';
  }
  function openLogin(){
    loginModal.hidden = false;
    positionLoginBox();
  }
  function closeLogin(){ loginModal.hidden = true; }
  /* TEMPORÁRIO (a pedido do Edjan, 27/12): login desativado, "Entrar" vai direto pro painel.
     Pra reativar o login depois, troca a linha abaixo de volta para:
     if (btnEntrar) btnEntrar.addEventListener('click', openLogin); */
  if (btnEntrar) btnEntrar.addEventListener('click', function(){
    loggedIn = true;
    showScreen('dashboard');
  });
  if (loginClose) loginClose.addEventListener('click', closeLogin);
  if (loginModal) loginModal.addEventListener('click', function(e){ if (e.target === loginModal) closeLogin(); });
  window.addEventListener('resize', function(){ if (loginModal && !loginModal.hidden) positionLoginBox(); });

  if (loginForm) {
    loginForm.addEventListener('submit', function(e){
      e.preventDefault();
      closeLogin();
      loggedIn = true;
      showScreen('public');
    });
  }
  if (btnSairTop) {
    btnSairTop.addEventListener('click', function(){
      loggedIn = false;
      showScreen('public');
    });
  }

  /* ---------- Acesso profissional (logado): ir para o painel ou editar perfil ---------- */
  var btnAcessarPainel = document.getElementById('btn-acessar-painel');
  if (btnAcessarPainel) {
    btnAcessarPainel.addEventListener('click', function(){
      showScreen('dashboard');
    });
  }
  var btnEditarPerfil = document.getElementById('btn-editar-perfil');
  if (btnEditarPerfil) {
    btnEditarPerfil.addEventListener('click', function(){
      populateEditProfileForm();
      showScreen('edit-profile');
    });
  }
  var btnPaginaInicial = document.getElementById('btn-pagina-inicial');
  if (btnPaginaInicial) {
    btnPaginaInicial.addEventListener('click', function(){
      showScreen('public');
    });
  }

  /* ---------- Editar perfil: foto e "Quem sou" (salvo só neste navegador, fase de testes) ---------- */
  var heroAvatarImg = document.querySelector('#hero .mark img');
  var sobreParagrafo = document.querySelector('#sobre p');
  var editAvatarPreview = document.getElementById('edit-profile-avatar-preview');
  var editBioInput = document.getElementById('input-quem-sou');
  var inputFotoPerfil = document.getElementById('input-foto-perfil');
  var btnMudarFoto = document.getElementById('btn-mudar-foto');
  var btnSalvarPerfil = document.getElementById('btn-salvar-perfil');
  var editarPerfilVoltar = document.getElementById('editar-perfil-voltar');
  var pendingAvatarDataUrl = null;

  function applyStoredProfile(){
    try {
      var savedBio = localStorage.getItem('cc_profile_bio');
      if (savedBio && sobreParagrafo) sobreParagrafo.textContent = savedBio;
      var savedAvatar = localStorage.getItem('cc_profile_avatar');
      if (savedAvatar && heroAvatarImg) heroAvatarImg.src = savedAvatar;
    } catch (e) { /* localStorage indisponível, segue com os valores padrão */ }
  }
  applyStoredProfile();

  function populateEditProfileForm(){
    pendingAvatarDataUrl = null;
    if (editBioInput && sobreParagrafo) editBioInput.value = sobreParagrafo.textContent.trim();
    if (editAvatarPreview && heroAvatarImg) editAvatarPreview.src = heroAvatarImg.src;
  }

  if (btnMudarFoto && inputFotoPerfil) {
    btnMudarFoto.addEventListener('click', function(){ inputFotoPerfil.click(); });
    inputFotoPerfil.addEventListener('change', function(){
      var file = inputFotoPerfil.files && inputFotoPerfil.files[0];
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function(e){
        pendingAvatarDataUrl = e.target.result;
        if (editAvatarPreview) editAvatarPreview.src = pendingAvatarDataUrl;
      };
      reader.readAsDataURL(file);
    });
  }

  if (btnSalvarPerfil) {
    btnSalvarPerfil.addEventListener('click', function(){
      var novaBio = editBioInput ? editBioInput.value.trim() : '';
      if (novaBio && sobreParagrafo) {
        sobreParagrafo.textContent = novaBio;
        try { localStorage.setItem('cc_profile_bio', novaBio); } catch (e) {}
      }
      if (pendingAvatarDataUrl && heroAvatarImg) {
        heroAvatarImg.src = pendingAvatarDataUrl;
        try { localStorage.setItem('cc_profile_avatar', pendingAvatarDataUrl); } catch (e) { /* foto grande demais para o localStorage, fase de testes */ }
      }
      showScreen('public');
    });
  }
  if (editarPerfilVoltar) {
    editarPerfilVoltar.addEventListener('click', function(){
      showScreen('public');
    });
  }

  /* ---------- Recolher/expandir as caixas de Acesso profissional e Acesso de clientes ---------- */
  function ligarRecolherSecao(toggleId, bodyId){
    var toggle = document.getElementById(toggleId);
    var body = document.getElementById(bodyId);
    if (!toggle || !body) return;
    toggle.addEventListener('click', function(){
      var recolhido = body.classList.toggle('recolhido');
      toggle.classList.toggle('recolhido', recolhido);
    });
  }
  ligarRecolherSecao('acesso-profissional-toggle', 'acesso-profissional-body');
  ligarRecolherSecao('acesso-clientes-toggle', 'acesso-clientes-body');

  /* ---------- Acesso de clientes (sem autenticação real, fase de testes) ---------- */
  var btnVerExemplo = document.getElementById('btn-ver-exemplo');
  var formChave = document.getElementById('form-chave-acesso');
  var clientVoltar = document.getElementById('client-voltar');
  var clientEmpresaNome = document.getElementById('client-empresa-nome');

  function showClientView(nome){
    clientEmpresaNome.textContent = nome;
    showScreen('client');
  }
  if (btnVerExemplo) {
    btnVerExemplo.addEventListener('click', function(){
      showClientView('Construtora Exemplo Ltda. (dados fictícios)');
    });
  }
  if (formChave) {
    formChave.addEventListener('submit', function(e){
      e.preventDefault();
      showClientView('Pasta da empresa');
    });
  }
  if (clientVoltar) {
    clientVoltar.addEventListener('click', function(){
      showScreen('public');
    });
  }

  /* ---------- Painel profissional: navegação lateral esquerda (acordeão) ---------- */
  var sidebarLeft = document.getElementById('sidebar-left');
  var sidebarLeftToggle = document.getElementById('sidebar-left-toggle');
  var sidebarNav = document.getElementById('sidebar-nav');
  var panelTitle = document.getElementById('panel-title');
  var panelContent = document.getElementById('panel-content');
  var embedSections = Array.prototype.slice.call(document.querySelectorAll('[data-embed-section]'));

  function mostrarPanelContent(){
    panelContent.hidden = false;
    embedSections.forEach(function(s){ s.hidden = true; });
  }
  function mostrarEmbed(embedKey){
    var alvo = document.getElementById(embedKey + '-embed');
    if (!alvo) return;
    panelContent.hidden = true;
    embedSections.forEach(function(s){ s.hidden = (s !== alvo); });
  }

  if (sidebarLeftToggle) {
    sidebarLeftToggle.addEventListener('click', function(){
      var colapsado = sidebarLeft.classList.toggle('collapsed');
      sidebarLeftToggle.setAttribute('aria-label', colapsado ? 'Abrir menu' : 'Recolher menu');
    });
  }

  var ICON_GRID = '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>';
  var ICON_CADASTRO = '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M6 16c0-1.7 1.3-3 3-3s3 1.3 3 3"/><path d="M14 9h4M14 13h4"/>';
  var ICON_SERVICOS = '<path d="M14.7 6.3a4 4 0 00-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 005.4-5.4l-2.6 2.6-2-2z"/>';
  var ICON_LICITACOES = '<path d="M12 3v18M9 21h6M5 7h14M5 7l-3 6a3 3 0 006 0zM19 7l-3 6a3 3 0 006 0z"/>';
  var ICON_CUSTOS = '<ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v5c0 1.7 3.1 3 7 3s7-1.3 7-3V6"/><path d="M5 11v5c0 1.7 3.1 3 7 3s7-1.3 7-3v-5"/>';
  var ICON_FINANCAS = '<path d="M3 7a2 2 0 012-2h12a2 2 0 012 2v10a2 2 0 01-2 2H5a2 2 0 01-2-2V7z"/><path d="M16 12h3a1 1 0 011 1v2a1 1 0 01-1 1h-3a2 2 0 010-4z"/>';
  var ICON_RELATORIOS = '<path d="M4 20V10M10 20V4M16 20v-7M4 20h16"/>';
  var ICON_ARQUIVOS = '<path d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V7z"/>';

  var MENU = [
    { key:'inicio', title:'Painel geral', icon:ICON_GRID,
      content:'<div class="item"><div class="title"><p>VERSÃO DO SITE</p><span id="versao-site-info">Carregando…</span></div></div>'
        + '<div class="item"><div class="title"><p>Relatórios</p><span>Cabeçalhos com filtros ainda serão definidos</span></div><span class="tag soon">Em breve</span></div>' },
    { key:'cadastro', title:'Cadastro', icon:ICON_CADASTRO, embed:'clientes' },
    { key:'obras', title:'Serviços', icon:ICON_SERVICOS, items:[
        { key:'medicoes', title:'Medições', desc:'Acompanhamento de medições e pagamentos dos contratos em execução', tag:'soon' },
        { key:'atestados', title:'Atestados e ARTs', desc:'Controle de atestados de capacidade técnica e ARTs vinculadas a cada obra', tag:'soon' },
        { key:'prazos', title:'Prazos de obra', desc:'Cronograma e marcos contratuais, com alerta do que vence primeiro', tag:'soon' },
        { key:'pasta-obra', title:'Pasta padrão de obra', desc:'Organização documental da fase pós-certame', tag:'soon' }
    ]},
    { key:'licitacoes', title:'Licitações', icon:ICON_LICITACOES, items:[
        { key:'relacao', title:'Relação de licitações', desc:'Monitoramento de certames na Paraíba, com filtros e métricas por grupo de obra', tag:'live', embed:'licitacoes' },
        { key:'recursos', title:'Recursos administrativos', desc:'Acompanhamento de recursos e impugnações em andamento, com prazo até a decisão', tag:'soon' },
        { key:'acervo', title:'Acervo de jurisprudência', desc:'Decisões do TCU sobre licitações, organizadas por tema para consulta rápida', tag:'soon' },
        { key:'pasta-certame', title:'Pasta de certame', desc:'Estrutura documental padrão para organizar cada certame disputado', tag:'soon' }
    ]},
    { key:'custos', title:'Custos', icon:ICON_CUSTOS, items:[
        { key:'orcamentos', title:'Orçamentos e propostas', desc:'Composições de custo com bases oficiais (SINAPI, SICRO, ORSE, SBC) e cálculo de BDI', tag:'soon' },
        { key:'aditivos', title:'Aditivos e reajustes', desc:'Controle de reequilíbrio contratual, separando parcelas por faixa de preço', tag:'soon' }
    ]},
    { key:'financas', title:'Finanças', icon:ICON_FINANCAS,
      content:'<div class="item"><div class="title"><p>Finanças</p></div><span class="tag soon">Em breve</span></div>' },
    { key:'relatorios', title:'Relatórios', icon:ICON_RELATORIOS,
      content:'<div class="item"><div class="title"><p>Relatórios</p></div><span class="tag soon">Em breve</span></div>' },
    { key:'arquivos', title:'Arquivos', icon:ICON_ARQUIVOS, items:[
        { key:'memoriais', title:'Memoriais descritivos', desc:'Modelos e arquivos de memoriais técnicos por projeto', tag:'soon' },
        { key:'laudos', title:'Laudos técnicos', desc:'Laudos de vistoria e levantamento arquitetônico por imóvel', tag:'soon' },
        { key:'correspondencia', title:'Correspondência oficial', desc:'Ofícios, pareceres e respostas formais a órgãos e prefeituras', tag:'soon' },
        { key:'modelos', title:'Modelos e minutas', desc:'Seus dados padrão, usados para gerar a lista de licitações em PDF', tag:'live', embed:'modelos' }
    ]}
  ];

  function findCat(key){
    for (var i=0;i<MENU.length;i++) if (MENU[i].key===key) return MENU[i];
    return null;
  }
  function findItem(cat, itemKey){
    if (!cat.items) return null;
    for (var i=0;i<cat.items.length;i++) if (cat.items[i].key===itemKey) return cat.items[i];
    return null;
  }

  function chevronSvg(){
    return '<span class="cat-chevron"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg></span>';
  }

  function catIconSvg(cat){
    return '<span class="cat-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + (cat.icon || '') + '</svg></span>';
  }

  function renderSidebar(){
    sidebarNav.innerHTML = MENU.map(function(cat){
      var hasItems = !!(cat.items && cat.items.length);
      var header = '<button class="sidebar-cat" data-cat="' + cat.key + '">'
        + catIconSvg(cat)
        + '<span class="cat-title">' + cat.title + '</span>'
        + (hasItems ? chevronSvg() : '')
        + '</button>';
      var sub = '';
      if (hasItems) {
        sub = '<div class="sidebar-sub" data-sub="' + cat.key + '">' + cat.items.map(function(it){
          var liveDot = it.tag === 'live' ? ' <span class="dot-live" title="Ativo"></span>' : '';
          return '<button class="sidebar-subitem" data-cat="' + cat.key + '" data-item="' + it.key + '">'
            + it.title + liveDot + '</button>';
        }).join('') + '</div>';
      }
      return '<div class="sidebar-group" data-group="' + cat.key + '">' + header + sub + '</div>';
    }).join('');
  }

  function itemDetailHtml(it){
    var tagHtml = it.tag === 'live' ? '<span class="tag live">Ativo</span>' : '<span class="tag soon">Em breve</span>';
    return '<div class="item"><div class="title"><p>' + it.title + '</p>'
      + (it.desc ? '<span>' + it.desc + '</span>' : '') + '</div>' + tagHtml + '</div>';
  }

  function closeAllGroups(){
    sidebarNav.querySelectorAll('.sidebar-group').forEach(function(g){
      g.classList.remove('open');
      g.querySelector('.sidebar-sub') && (g.querySelector('.sidebar-sub').style.maxHeight = null);
    });
  }

  function setActiveStates(catKey, itemKey){
    sidebarNav.querySelectorAll('.sidebar-group').forEach(function(g){
      g.classList.toggle('leaf-active', g.getAttribute('data-group') === catKey && !itemKey);
    });
    sidebarNav.querySelectorAll('.sidebar-subitem').forEach(function(btn){
      btn.classList.toggle('active', btn.getAttribute('data-cat') === catKey && btn.getAttribute('data-item') === itemKey);
    });
  }

  function openGroup(catKey){
    sidebarNav.querySelectorAll('.sidebar-group').forEach(function(g){
      var isThis = g.getAttribute('data-group') === catKey;
      var sub = g.querySelector('.sidebar-sub');
      if (isThis) {
        var alreadyOpen = g.classList.contains('open');
        if (alreadyOpen) {
          g.classList.remove('open');
          if (sub) sub.style.maxHeight = null;
        } else {
          g.classList.add('open');
          if (sub) sub.style.maxHeight = sub.scrollHeight + 'px';
        }
      } else {
        g.classList.remove('open');
        if (sub) sub.style.maxHeight = null;
      }
    });
  }

  function selectLeaf(catKey){
    var cat = findCat(catKey);
    if (!cat) return;
    closeAllGroups();
    if (cat.embed) {
      pararVersaoSitePainel();
      mostrarEmbed(cat.embed);
      panelTitle.textContent = '';
      setActiveStates(catKey, null);
      return;
    }
    mostrarPanelContent();
    panelTitle.textContent = cat.title;
    panelContent.innerHTML = cat.content || '';
    setActiveStates(catKey, null);
    if (catKey === 'inicio') { iniciarVersaoSitePainel(); } else { pararVersaoSitePainel(); }
  }

  function selectItem(catKey, itemKey){
    var cat = findCat(catKey);
    if (!cat) return;
    var it = findItem(cat, itemKey);
    if (!it) return;
    pararVersaoSitePainel();
    if (it.embed) {
      mostrarEmbed(it.embed);
      panelTitle.textContent = '';
      setActiveStates(catKey, itemKey);
      return;
    }
    mostrarPanelContent();
    panelTitle.textContent = cat.title + ' · ' + it.title;
    panelContent.innerHTML = itemDetailHtml(it);
    setActiveStates(catKey, itemKey);
  }

  sidebarNav.addEventListener('click', function(e){
    var subBtn = e.target.closest('.sidebar-subitem');
    if (subBtn) {
      selectItem(subBtn.getAttribute('data-cat'), subBtn.getAttribute('data-item'));
      return;
    }
    var catBtn = e.target.closest('.sidebar-cat');
    if (catBtn) {
      if (sidebarLeft.classList.contains('collapsed')) {
        sidebarLeft.classList.remove('collapsed');
        sidebarLeftToggle.setAttribute('aria-label', 'Recolher menu');
      }
      var key = catBtn.getAttribute('data-cat');
      var cat = findCat(key);
      if (cat.items && cat.items.length) {
        openGroup(key);
      } else {
        selectLeaf(key);
      }
    }
  });

  renderSidebar();
  selectLeaf('inicio');

  /* ---------- Painel direito (filtros, a definir por menu) ---------- */
  var sidebarRight = document.getElementById('sidebar-right');
  var sidebarRightToggle = document.getElementById('sidebar-right-toggle');
  if (sidebarRightToggle) {
    sidebarRightToggle.addEventListener('click', function(){
      var colapsado = sidebarRight.classList.toggle('collapsed');
      sidebarRightToggle.setAttribute('aria-label', colapsado ? 'Abrir filtros' : 'Recolher filtros');
    });
  }

  /* ---------- Modelos: meus dados ---------- */
  /* Chave usada também pelo gerador de PDF em licitacoes-embed.js/licitacoes/app.js */
  window.CC_MEUS_DADOS_KEY = 'cc_meus_dados';

  var mdNome = document.getElementById('md-nome');
  var mdCrea = document.getElementById('md-crea');
  var mdTelefone = document.getElementById('md-telefone');
  var mdEmail = document.getElementById('md-email');
  var mdEndereco = document.getElementById('md-endereco');
  var mdSalvarDados = document.getElementById('md-salvar-dados');
  var mdFeedbackDados = document.getElementById('md-feedback-dados');

  function lerMeusDados(){
    try{
      var salvo = JSON.parse(localStorage.getItem(window.CC_MEUS_DADOS_KEY) || 'null');
      if (salvo) return salvo;
    }catch(e){ /* localStorage indisponível, segue com os valores padrão */ }
    return {
      nome:'Edjan de Oliveira Cunha',
      crea:'161.256.236-1',
      telefone:'(83) 99869-1191',
      email:'edjan.oliveira@gmail.com',
      endereco:'Rua Dr. Luiz Edir Queiroz Marinho, nº 305, Ed. Plaza Gold Building, apto 603, Bairro Aeroclube, João Pessoa, PB, CEP 58036-435'
    };
  }
  function salvarMeusDados(dadosPessoais){
    try{ localStorage.setItem(window.CC_MEUS_DADOS_KEY, JSON.stringify(dadosPessoais)); }
    catch(e){ /* localStorage indisponível, segue sem persistir */ }
  }
  function preencherFormDados(){
    if (!mdNome) return;
    var d = lerMeusDados();
    mdNome.value = d.nome || '';
    mdCrea.value = d.crea || '';
    mdTelefone.value = d.telefone || '';
    mdEmail.value = d.email || '';
    mdEndereco.value = d.endereco || '';
  }
  if (mdSalvarDados) {
    mdSalvarDados.addEventListener('click', function(){
      salvarMeusDados({
        nome: mdNome.value.trim(),
        crea: mdCrea.value.trim(),
        telefone: mdTelefone.value.trim(),
        email: mdEmail.value.trim(),
        endereco: mdEndereco.value.trim()
      });
      mdFeedbackDados.textContent = 'Salvo.';
      setTimeout(function(){ mdFeedbackDados.textContent = ''; }, 2500);
    });
  }

  preencherFormDados();

  /* ---------- Cadastro de clientes (PF/PJ) ---------- */
  /* Chave usada também pelo gerador de PDF em licitacoes-embed.js/licitacoes/app.js */
  window.CC_CLIENTES_KEY = 'cc_clientes';
  var CC_EMPRESAS_KEY_ANTIGA = 'cc_empresas'; // chave da lista simples da Fase 1, migrada abaixo

  function lerClientes(){
    try{ return JSON.parse(localStorage.getItem(window.CC_CLIENTES_KEY) || '[]'); }
    catch(e){ return []; }
  }
  function salvarClientes(lista){
    try{ localStorage.setItem(window.CC_CLIENTES_KEY, JSON.stringify(lista)); }
    catch(e){ /* localStorage indisponível, segue sem persistir */ }
  }

  /* ---- CPF/CNPJ é o que define um cadastro: não pode haver dois cadastros ---- */
  /* ---- com o mesmo documento (ignorando pontuação).                        ---- */
  function normalizarDocumento(doc){ return (doc || '').replace(/\D/g, ''); }
  function tipoDocumento(doc){
    var n = normalizarDocumento(doc);
    if (n.length === 11) return 'cpf';
    if (n.length === 14) return 'cnpj';
    return null;
  }
  function documentoDuplicado(doc, idIgnorar){
    var n = normalizarDocumento(doc);
    if (!n) return null;
    var lista = lerClientes();
    return lista.find(function(c){
      return normalizarDocumento(c.documento) === n && String(c.id) !== String(idIgnorar || '');
    }) || null;
  }
  function mensagemDocumentoDuplicado(doc){
    var tipo = tipoDocumento(doc);
    if (tipo === 'cpf') return 'CPF já cadastrado.';
    if (tipo === 'cnpj') return 'CNPJ já cadastrado.';
    return 'Documento já cadastrado.';
  }
  (function migrarEmpresasAntigas(){
    try{
      if (localStorage.getItem(window.CC_CLIENTES_KEY) !== null) return; // já migrado (ou já existe lista nova)
      var antigas = JSON.parse(localStorage.getItem(CC_EMPRESAS_KEY_ANTIGA) || '[]');
      if (!antigas.length) return;
      var migrados = antigas.map(function(emp){
        return {
          id: emp.id || Date.now() + Math.random(),
          tipo:'pj', nome: emp.nome || '', documento: emp.cnpj || '', dataNascimento:'',
          ehRepresentante:false, vinculo: emp.contato || '',
          contatos: emp.contato ? [{ id: Date.now() + Math.random(), tipo:'outro', valor: emp.contato, observacoes:'', favorito:true }] : [],
          enderecos: emp.endereco ? [{ id: Date.now() + Math.random(), tipo:'comercial', cep:'', logradouro: emp.endereco, numero:'', complemento:'', bairro:'', cidade:'', uf:'' }] : [],
          areasAtuacao: [], anotacoes:'', contasBancarias:[],
          avaliacao:{ criterios:[], observacoes:'' },
          criadoEm: Date.now(), atualizadoEm: Date.now()
        };
      });
      salvarClientes(migrados);
    }catch(e){ /* sem dados antigos para migrar, ou localStorage indisponível */ }
  })();

  var cliSelectToggle = document.getElementById('cli-select-toggle');
  var cliSelectBusca = document.getElementById('cli-select-busca');
  var cliSelectLista = document.getElementById('cli-select-lista');
  var cliSelectCount = document.getElementById('cli-select-count');
  var cliNovoBtn = document.getElementById('cli-novo');
  var cliFormPanel = document.getElementById('cli-form-panel');
  var cliFormTitulo = document.getElementById('cli-form-titulo');
  var cliFechar = document.getElementById('cli-fechar');
  var cliTagsSugestoes = document.getElementById('cli-tags-sugestoes');
  var cliTagsLista = document.getElementById('cli-tags-lista');
  var cliTagInput = document.getElementById('cli-tag-input');
  var cliTagAdd = document.getElementById('cli-tag-add');
  var cliTipoPf = document.getElementById('cli-tipo-pf');
  var cliTipoPj = document.getElementById('cli-tipo-pj');
  var cliNomeLabel = document.getElementById('cli-nome-label');
  var cliNome = document.getElementById('cli-nome');
  var cliDocLabel = document.getElementById('cli-doc-label');
  var cliDoc = document.getElementById('cli-doc');
  var cliNascLabel = document.getElementById('cli-nasc-label');
  var cliNasc = document.getElementById('cli-nasc');
  var cliVinculoPerguntaCampo = document.getElementById('cli-vinculo-pergunta-campo');
  var cliVinculoSim = document.getElementById('cli-vinculo-sim');
  var cliVinculoNao = document.getElementById('cli-vinculo-nao');
  var cliVinculoCampo = document.getElementById('cli-vinculo-campo');
  var cliVinculoLabel = document.getElementById('cli-vinculo-label');
  var cliVinculo = document.getElementById('cli-vinculo');
  var cliContatosLista = document.getElementById('cli-contatos-lista');
  var cliContatoAdd = document.getElementById('cli-contato-add');
  var cliEnderecosLista = document.getElementById('cli-enderecos-lista');
  var cliEnderecoAdd = document.getElementById('cli-endereco-add');
  var cliAreasLista = document.getElementById('cli-areas-lista');
  var cliAreaInput = document.getElementById('cli-area-input');
  var cliAreaAdd = document.getElementById('cli-area-add');
  var cliAnotacoes = document.getElementById('cli-anotacoes');
  var cliContasLista = document.getElementById('cli-contas-lista');
  var cliContaAdd = document.getElementById('cli-conta-add');
  var cliCriteriosLista = document.getElementById('cli-criterios-lista');
  var cliCriterioAdd = document.getElementById('cli-criterio-add');
  var cliAvaliacaoObs = document.getElementById('cli-avaliacao-obs');
  var cliSalvar = document.getElementById('cli-salvar');
  var cliCancelar = document.getElementById('cli-cancelar');
  var cliExcluir = document.getElementById('cli-excluir');
  var cliFeedback = document.getElementById('cli-feedback');

  if (cliFormPanel) {

    var cliEditandoId = null;
    var cliTipoAtual = 'pf';
    var cliRepresentanteResposta = 'nao';
    var cliSnapshotInicial = null;
    var cliTagsAtual = [];
    var cliContatosAtual = [];
    var cliEnderecosAtual = [];
    var cliContasAtual = [];
    var cliCriteriosAtual = [];
    var cliAreasAtual = [];
    var TAGS_SUGERIDAS = ['Clientes', 'Fornecedores', 'Parcerias', 'Consultorias'];

    var CRITERIOS_PADRAO = ['Honestidade', 'Cuidados a se tomar', 'Problemas com pagamento', 'Problemas com entendimento'];

    function novoId(){ return Date.now() + Math.random(); }
    function esc(v){ return (v || '').toString().replace(/"/g,'&quot;'); }

    /* ---- tags (livres, com sugestões) ---- */
    function renderSugestoesTags(){
      if (!cliTagsSugestoes) return;
      cliTagsSugestoes.innerHTML = TAGS_SUGERIDAS.map(function(t){
        return '<button type="button" class="chip cli-tag-sugestao" data-tag="' + esc(t) + '">' + t + '</button>';
      }).join('');
    }
    function renderTags(){
      if (!cliTagsLista) return;
      if (cliTagsAtual.length === 0) { cliTagsLista.innerHTML = ''; return; }
      cliTagsLista.innerHTML = cliTagsAtual.map(function(tag, i){
        return '<span class="cli-tag-chip">' + esc(tag)
          + '<button type="button" class="cli-tag-remover" data-i="' + i + '" title="Remover">&times;</button></span>';
      }).join('');
    }
    function adicionarTag(valor){
      valor = (valor || '').trim();
      if (!valor) return;
      if (cliTagsAtual.some(function(t){ return t.toLowerCase() === valor.toLowerCase(); })) return;
      cliTagsAtual.push(valor);
      renderTags();
    }
    renderSugestoesTags();
    if (cliTagAdd) {
      cliTagAdd.addEventListener('click', function(){ adicionarTag(cliTagInput.value); cliTagInput.value = ''; });
    }
    if (cliTagInput) {
      cliTagInput.addEventListener('keydown', function(e){
        if (e.key === 'Enter') { e.preventDefault(); adicionarTag(cliTagInput.value); cliTagInput.value = ''; }
      });
    }
    if (cliTagsLista) {
      cliTagsLista.addEventListener('click', function(e){
        var btn = e.target.closest('.cli-tag-remover');
        if (!btn) return;
        cliTagsAtual.splice(Number(btn.getAttribute('data-i')), 1);
        renderTags();
      });
    }
    if (cliTagsSugestoes) {
      cliTagsSugestoes.addEventListener('click', function(e){
        var btn = e.target.closest('.cli-tag-sugestao');
        if (!btn) return;
        adicionarTag(btn.getAttribute('data-tag'));
      });
    }

    function atualizarVinculoVisibilidade(){
      if (cliTipoAtual === 'pj') {
        cliVinculoPerguntaCampo.hidden = true;
        cliVinculoCampo.hidden = false;
      } else {
        cliVinculoPerguntaCampo.hidden = false;
        cliVinculoCampo.hidden = (cliRepresentanteResposta !== 'sim');
      }
    }
    function atualizarVinculoVisual(){
      cliVinculoSim.classList.toggle('active', cliRepresentanteResposta === 'sim');
      cliVinculoNao.classList.toggle('active', cliRepresentanteResposta === 'nao');
    }
    if (cliVinculoSim) {
      cliVinculoSim.addEventListener('click', function(){
        cliRepresentanteResposta = 'sim';
        atualizarVinculoVisual();
        atualizarVinculoVisibilidade();
      });
    }
    if (cliVinculoNao) {
      cliVinculoNao.addEventListener('click', function(){
        cliRepresentanteResposta = 'nao';
        cliVinculo.value = '';
        atualizarVinculoVisual();
        atualizarVinculoVisibilidade();
      });
    }

    function aplicarTipo(tipo){
      cliTipoAtual = tipo;
      cliTipoPf.classList.toggle('active', tipo === 'pf');
      cliTipoPj.classList.toggle('active', tipo === 'pj');
      if (tipo === 'pf') {
        cliNomeLabel.textContent = 'Nome*';
        cliDocLabel.textContent = 'CPF';
        cliNascLabel.textContent = 'Data de nascimento';
        cliVinculoLabel.textContent = 'Empresa que representa';
      } else {
        cliNomeLabel.textContent = 'Razão social*';
        cliDocLabel.textContent = 'CNPJ';
        cliNascLabel.textContent = 'Data de abertura';
        cliVinculoLabel.textContent = 'Pessoa de contato';
      }
      atualizarVinculoVisibilidade();
    }
    if (cliTipoPf) cliTipoPf.addEventListener('click', function(){ aplicarTipo('pf'); });
    if (cliTipoPj) cliTipoPj.addEventListener('click', function(){ aplicarTipo('pj'); });

    /* ---- abas ---- */
    var cliTabs = document.querySelectorAll('.cli-tab');
    var cliTabPanels = document.querySelectorAll('.cli-tab-panel');
    cliTabs.forEach(function(tab){
      tab.addEventListener('click', function(){
        var alvo = tab.getAttribute('data-tab');
        cliTabs.forEach(function(t){ t.classList.toggle('active', t === tab); });
        cliTabPanels.forEach(function(p){ p.hidden = (p.getAttribute('data-tab-panel') !== alvo); });
      });
    });
    function abrirPrimeiraAba(){
      cliTabs.forEach(function(t, i){ t.classList.toggle('active', i === 0); });
      cliTabPanels.forEach(function(p, i){ p.hidden = (i !== 0); });
    }

    /* ---- contatos ---- */
    var TIPOS_CONTATO = [['celular','Celular'],['whatsapp','WhatsApp'],['email','E-mail'],['residencial','Residencial'],['comercial','Comercial'],['outro','Outro']];
    function coletarContatosDoDom(){
      if (!cliContatosLista) return;
      var linhas = cliContatosLista.querySelectorAll('.cli-linha');
      cliContatosAtual = Array.prototype.map.call(linhas, function(linha){
        var id = linha.getAttribute('data-id');
        var atual = cliContatosAtual.find(function(c){ return String(c.id) === id; }) || {};
        return {
          id: atual.id || id,
          tipo: linha.querySelector('.cli-contato-tipo').value,
          valor: linha.querySelector('.cli-contato-valor').value,
          observacoes: linha.querySelector('.cli-contato-obs').value,
          favorito: !!atual.favorito
        };
      });
    }
    function renderContatos(){
      if (!cliContatosLista) return;
      if (cliContatosAtual.length === 0) {
        cliContatosLista.innerHTML = '<p class="cli-linha-vazia">Nenhum contato adicionado ainda.</p>';
        return;
      }
      cliContatosLista.innerHTML = cliContatosAtual.map(function(c){
        var opts = TIPOS_CONTATO.map(function(t){
          return '<option value="' + t[0] + '"' + (t[0] === c.tipo ? ' selected' : '') + '>' + t[1] + '</option>';
        }).join('');
        return '<div class="cli-linha cli-linha-contato" data-id="' + c.id + '">'
          + '<select class="input cli-contato-tipo">' + opts + '</select>'
          + '<input type="text" class="input cli-contato-valor" placeholder="Número ou e-mail" value="' + (c.valor || '').replace(/"/g,'&quot;') + '">'
          + '<input type="text" class="input cli-contato-obs" placeholder="Observações" value="' + (c.observacoes || '').replace(/"/g,'&quot;') + '">'
          + '<button type="button" class="cli-linha-favorito' + (c.favorito ? ' ativo' : '') + '" data-id="' + c.id + '" title="Marcar como principal">&hearts;</button>'
          + '<button type="button" class="cli-linha-excluir" data-id="' + c.id + '" title="Remover">&times;</button>'
          + '</div>';
      }).join('');
    }
    if (cliContatoAdd) {
      cliContatoAdd.addEventListener('click', function(){
        coletarContatosDoDom();
        cliContatosAtual.push({ id: novoId(), tipo:'celular', valor:'', observacoes:'', favorito: cliContatosAtual.length === 0 });
        renderContatos();
      });
    }
    if (cliContatosLista) {
      cliContatosLista.addEventListener('click', function(e){
        var favBtn = e.target.closest('.cli-linha-favorito');
        var delBtn = e.target.closest('.cli-linha-excluir');
        if (favBtn) {
          coletarContatosDoDom();
          var idFav = favBtn.getAttribute('data-id');
          cliContatosAtual.forEach(function(c){ c.favorito = (String(c.id) === idFav); });
          renderContatos();
        } else if (delBtn) {
          coletarContatosDoDom();
          var idDel = delBtn.getAttribute('data-id');
          cliContatosAtual = cliContatosAtual.filter(function(c){ return String(c.id) !== idDel; });
          renderContatos();
        }
      });
    }

    /* ---- endereços (lista dinâmica, com tipo residencial/comercial) ---- */
    var TIPOS_ENDERECO = [['residencial','Residencial'],['comercial','Comercial']];
    function coletarEnderecosDoDom(){
      if (!cliEnderecosLista) return;
      var cards = cliEnderecosLista.querySelectorAll('.cli-endereco-card');
      cliEnderecosAtual = Array.prototype.map.call(cards, function(card){
        var id = card.getAttribute('data-id');
        var get = function(sel){ var el = card.querySelector(sel); return el ? el.value : ''; };
        return {
          id: id,
          tipo: get('.cli-end-tipo'),
          cep: get('.cli-end-cep'),
          logradouro: get('.cli-end-logradouro'),
          numero: get('.cli-end-numero'),
          complemento: get('.cli-end-complemento'),
          bairro: get('.cli-end-bairro'),
          cidade: get('.cli-end-cidade'),
          uf: get('.cli-end-uf')
        };
      });
    }
    function renderEnderecos(){
      if (!cliEnderecosLista) return;
      if (cliEnderecosAtual.length === 0) {
        cliEnderecosLista.innerHTML = '<p class="cli-linha-vazia">Nenhum endereço adicionado ainda.</p>';
        return;
      }
      cliEnderecosLista.innerHTML = cliEnderecosAtual.map(function(e){
        var opts = TIPOS_ENDERECO.map(function(t){
          return '<option value="' + t[0] + '"' + (t[0] === e.tipo ? ' selected' : '') + '>' + t[1] + '</option>';
        }).join('');
        return '<div class="cli-endereco-card" data-id="' + e.id + '">'
          + '<div class="cli-endereco-head">'
          + '<select class="input cli-end-tipo">' + opts + '</select>'
          + '<button type="button" class="cli-linha-excluir" data-id="' + e.id + '" title="Remover">&times;</button>'
          + '</div>'
          + '<div class="processo-grid">'
          + '<div class="campo"><label>CEP</label><input type="text" class="input cli-end-cep" value="' + esc(e.cep) + '"></div>'
          + '<div class="campo campo-largo"><label>Logradouro</label><input type="text" class="input cli-end-logradouro" value="' + esc(e.logradouro) + '"></div>'
          + '<div class="campo"><label>Número</label><input type="text" class="input cli-end-numero" value="' + esc(e.numero) + '"></div>'
          + '<div class="campo"><label>Complemento</label><input type="text" class="input cli-end-complemento" value="' + esc(e.complemento) + '"></div>'
          + '<div class="campo"><label>Bairro</label><input type="text" class="input cli-end-bairro" value="' + esc(e.bairro) + '"></div>'
          + '<div class="campo"><label>Cidade/UF</label><div class="cli-cidade-uf">'
          + '<input type="text" class="input cli-end-cidade" placeholder="Cidade" value="' + esc(e.cidade) + '">'
          + '<input type="text" class="input cli-end-uf" placeholder="UF" maxlength="2" value="' + esc(e.uf) + '">'
          + '</div></div>'
          + '</div>'
          + '</div>';
      }).join('');
    }
    if (cliEnderecoAdd) {
      cliEnderecoAdd.addEventListener('click', function(){
        coletarEnderecosDoDom();
        cliEnderecosAtual.push({ id: novoId(), tipo:'residencial', cep:'', logradouro:'', numero:'', complemento:'', bairro:'', cidade:'', uf:'' });
        renderEnderecos();
      });
    }
    if (cliEnderecosLista) {
      cliEnderecosLista.addEventListener('click', function(e){
        var delBtn = e.target.closest('.cli-linha-excluir');
        if (!delBtn) return;
        coletarEnderecosDoDom();
        var idDel = delBtn.getAttribute('data-id');
        cliEnderecosAtual = cliEnderecosAtual.filter(function(x){ return String(x.id) !== idDel; });
        renderEnderecos();
      });
    }

    /* ---- contas bancárias (campos condicionais: Chave Pix / Conta corrente / Conta poupança) ---- */
    var TIPOS_CONTA = [['pix','Chave Pix'],['corrente','Conta corrente'],['poupanca','Conta poupança']];
    var TIPOS_CHAVE_PIX = [['email','E-mail'],['cpf','CPF'],['cnpj','CNPJ'],['celular','Celular'],['aleatoria','Chave aleatória']];
    function coletarContasDoDom(){
      if (!cliContasLista) return;
      var cards = cliContasLista.querySelectorAll('.cli-conta-card');
      cliContasAtual = Array.prototype.map.call(cards, function(card){
        var id = card.getAttribute('data-id');
        var get = function(sel){ var el = card.querySelector(sel); return el ? el.value : ''; };
        return {
          id: id,
          tipo: get('.cli-conta-tipo'),
          tipoChave: get('.cli-conta-tipochave'),
          chave: get('.cli-conta-chave'),
          banco: get('.cli-conta-banco'),
          codigoBanco: get('.cli-conta-codigobanco'),
          titular: get('.cli-conta-titular'),
          documento: get('.cli-conta-documento'),
          operacao: get('.cli-conta-operacao'),
          agencia: get('.cli-conta-agencia'),
          contaDigito: get('.cli-conta-contadigito')
        };
      });
    }
    function camposContaPorTipo(c){
      if (c.tipo === 'pix') {
        var optsChave = TIPOS_CHAVE_PIX.map(function(t){
          return '<option value="' + t[0] + '"' + (t[0] === c.tipoChave ? ' selected' : '') + '>' + t[1] + '</option>';
        }).join('');
        return '<div class="processo-grid">'
          + '<div class="campo"><label>Tipo de chave</label><select class="input cli-conta-tipochave">' + optsChave + '</select></div>'
          + '<div class="campo"><label>Chave</label><input type="text" class="input cli-conta-chave" value="' + esc(c.chave) + '"></div>'
          + '<div class="campo"><label>Banco</label><input type="text" class="input cli-conta-banco" value="' + esc(c.banco) + '"></div>'
          + '<div class="campo"><label>Nome/Razão social</label><input type="text" class="input cli-conta-titular" value="' + esc(c.titular) + '"></div>'
          + '<div class="campo"><label>CPF/CNPJ</label><input type="text" class="input cli-conta-documento" value="' + esc(c.documento) + '"></div>'
          + '</div>';
      }
      return '<div class="processo-grid">'
        + '<div class="campo"><label>Titular</label><input type="text" class="input cli-conta-titular" value="' + esc(c.titular) + '"></div>'
        + '<div class="campo"><label>CPF/CNPJ</label><input type="text" class="input cli-conta-documento" value="' + esc(c.documento) + '"></div>'
        + '<div class="campo"><label>Banco</label><input type="text" class="input cli-conta-banco" value="' + esc(c.banco) + '"></div>'
        + '<div class="campo"><label>Código do banco</label><input type="text" class="input cli-conta-codigobanco" value="' + esc(c.codigoBanco) + '"></div>'
        + '<div class="campo"><label>Operação</label><input type="text" class="input cli-conta-operacao" value="' + esc(c.operacao) + '"></div>'
        + '<div class="campo"><label>Agência</label><input type="text" class="input cli-conta-agencia" value="' + esc(c.agencia) + '"></div>'
        + '<div class="campo"><label>Conta e dígito</label><input type="text" class="input cli-conta-contadigito" value="' + esc(c.contaDigito) + '"></div>'
        + '</div>';
    }
    function renderContas(){
      if (!cliContasLista) return;
      if (cliContasAtual.length === 0) {
        cliContasLista.innerHTML = '<p class="cli-linha-vazia">Nenhuma conta ou chave PIX adicionada ainda.</p>';
        return;
      }
      cliContasLista.innerHTML = cliContasAtual.map(function(c){
        var opts = TIPOS_CONTA.map(function(t){
          return '<option value="' + t[0] + '"' + (t[0] === c.tipo ? ' selected' : '') + '>' + t[1] + '</option>';
        }).join('');
        return '<div class="cli-conta-card" data-id="' + c.id + '">'
          + '<div class="cli-endereco-head">'
          + '<select class="input cli-conta-tipo">' + opts + '</select>'
          + '<button type="button" class="cli-linha-excluir" data-id="' + c.id + '" title="Remover">&times;</button>'
          + '</div>'
          + camposContaPorTipo(c)
          + '</div>';
      }).join('');
    }
    if (cliContaAdd) {
      cliContaAdd.addEventListener('click', function(){
        coletarContasDoDom();
        cliContasAtual.push({ id: novoId(), tipo:'pix', tipoChave:'email', chave:'', banco:'', codigoBanco:'', titular:'', documento:'', operacao:'', agencia:'', contaDigito:'' });
        renderContas();
      });
    }
    if (cliContasLista) {
      cliContasLista.addEventListener('click', function(e){
        var delBtn = e.target.closest('.cli-linha-excluir');
        if (!delBtn) return;
        coletarContasDoDom();
        var idDel = delBtn.getAttribute('data-id');
        cliContasAtual = cliContasAtual.filter(function(c){ return String(c.id) !== idDel; });
        renderContas();
      });
      cliContasLista.addEventListener('change', function(e){
        var sel = e.target.closest('.cli-conta-tipo');
        if (!sel) return;
        coletarContasDoDom();
        var card = sel.closest('.cli-conta-card');
        var id = card.getAttribute('data-id');
        cliContasAtual.forEach(function(c){ if (String(c.id) === id) c.tipo = sel.value; });
        renderContas();
      });
    }

    /* ---- avaliação: critérios editáveis ---- */
    function coletarCriteriosDoDom(){
      if (!cliCriteriosLista) return;
      var linhas = cliCriteriosLista.querySelectorAll('.cli-linha');
      cliCriteriosAtual = Array.prototype.map.call(linhas, function(linha){
        var id = linha.getAttribute('data-id');
        return {
          id: id,
          nome: linha.querySelector('.cli-criterio-nome').value,
          nota: linha.querySelector('.cli-criterio-nota').value
        };
      });
    }
    function renderCriterios(){
      if (!cliCriteriosLista) return;
      if (cliCriteriosAtual.length === 0) {
        cliCriteriosLista.innerHTML = '<p class="cli-linha-vazia">Nenhum critério adicionado ainda.</p>';
        return;
      }
      cliCriteriosLista.innerHTML = cliCriteriosAtual.map(function(c){
        var opts = [1,2,3,4,5].map(function(n){
          return '<option value="' + n + '"' + (String(n) === String(c.nota) ? ' selected' : '') + '>' + n + '</option>';
        }).join('');
        return '<div class="cli-linha cli-linha-criterio" data-id="' + c.id + '">'
          + '<input type="text" class="input cli-criterio-nome" placeholder="Ex: Honestidade" value="' + (c.nome || '').replace(/"/g,'&quot;') + '">'
          + '<select class="input cli-criterio-nota">' + opts + '</select>'
          + '<button type="button" class="cli-linha-excluir" data-id="' + c.id + '" title="Remover">&times;</button>'
          + '</div>';
      }).join('');
    }
    if (cliCriterioAdd) {
      cliCriterioAdd.addEventListener('click', function(){
        coletarCriteriosDoDom();
        cliCriteriosAtual.push({ id: novoId(), nome:'', nota:'3' });
        renderCriterios();
      });
    }
    if (cliCriteriosLista) {
      cliCriteriosLista.addEventListener('click', function(e){
        var delBtn = e.target.closest('.cli-linha-excluir');
        if (!delBtn) return;
        coletarCriteriosDoDom();
        var idDel = delBtn.getAttribute('data-id');
        cliCriteriosAtual = cliCriteriosAtual.filter(function(c){ return String(c.id) !== idDel; });
        renderCriterios();
      });
    }

    /* ---- área de atuação (tags) ---- */
    function renderAreas(){
      if (!cliAreasLista) return;
      if (cliAreasAtual.length === 0) {
        cliAreasLista.innerHTML = '';
        return;
      }
      cliAreasLista.innerHTML = cliAreasAtual.map(function(area, i){
        return '<span class="cli-tag-chip">' + area.replace(/</g,'&lt;')
          + '<button type="button" class="cli-tag-remover" data-i="' + i + '" title="Remover">&times;</button></span>';
      }).join('');
    }
    function adicionarArea(){
      var valor = cliAreaInput.value.trim();
      if (!valor) return;
      cliAreasAtual.push(valor);
      cliAreaInput.value = '';
      renderAreas();
    }
    if (cliAreaAdd) cliAreaAdd.addEventListener('click', adicionarArea);
    if (cliAreaInput) {
      cliAreaInput.addEventListener('keydown', function(e){
        if (e.key === 'Enter') { e.preventDefault(); adicionarArea(); }
      });
    }
    if (cliAreasLista) {
      cliAreasLista.addEventListener('click', function(e){
        var btn = e.target.closest('.cli-tag-remover');
        if (!btn) return;
        cliAreasAtual.splice(Number(btn.getAttribute('data-i')), 1);
        renderAreas();
      });
    }

    /* ---- abrir/fechar formulário ---- */
    /* ---- montar objeto do cliente a partir do formulário (usado para salvar e para detectar alterações) ---- */
    function montarClienteAtual(){
      coletarContatosDoDom();
      coletarEnderecosDoDom();
      coletarContasDoDom();
      coletarCriteriosDoDom();
      return {
        tipo: cliTipoAtual,
        nome: cliNome.value.trim(),
        documento: cliDoc.value.trim(),
        dataNascimento: cliNasc.value,
        ehRepresentante: cliTipoAtual === 'pf' ? (cliRepresentanteResposta === 'sim') : false,
        vinculo: cliVinculo.value.trim(),
        tags: cliTagsAtual,
        contatos: cliContatosAtual,
        enderecos: cliEnderecosAtual,
        areasAtuacao: cliAreasAtual,
        anotacoes: cliAnotacoes.value.trim(),
        contasBancarias: cliContasAtual,
        avaliacao: { criterios: cliCriteriosAtual, observacoes: cliAvaliacaoObs.value.trim() }
      };
    }
    function tirarSnapshot(){
      cliSnapshotInicial = JSON.stringify(montarClienteAtual());
    }
    function formularioAlterado(){
      return JSON.stringify(montarClienteAtual()) !== cliSnapshotInicial;
    }

    function limparFormulario(){
      cliEditandoId = null;
      cliRepresentanteResposta = 'nao';
      atualizarVinculoVisual();
      aplicarTipo('pf');
      cliNome.value = ''; cliDoc.value = ''; cliNasc.value = ''; cliVinculo.value = '';
      cliTagsAtual = [];
      cliContatosAtual = [];
      cliEnderecosAtual = [];
      cliAreasAtual = []; cliAnotacoes.value = '';
      cliContasAtual = [];
      cliCriteriosAtual = CRITERIOS_PADRAO.map(function(nome){ return { id: novoId(), nome: nome, nota:'3' }; });
      cliAvaliacaoObs.value = '';
      renderTags(); renderContatos(); renderAreas(); renderEnderecos(); renderContas(); renderCriterios();
      abrirPrimeiraAba();
      cliFeedback.textContent = '';
      cliExcluir.hidden = true;
    }
    function abrirNovoCliente(){
      limparFormulario();
      cliFormTitulo.textContent = 'Novo cadastro';
      cliFormPanel.hidden = false;
      tirarSnapshot();
      cliNome.focus();
    }
    function abrirClienteExistente(cliente){
      cliEditandoId = cliente.id;
      cliRepresentanteResposta = cliente.ehRepresentante ? 'sim' : 'nao';
      atualizarVinculoVisual();
      aplicarTipo(cliente.tipo || 'pf');
      cliNome.value = cliente.nome || '';
      cliDoc.value = cliente.documento || '';
      cliNasc.value = cliente.dataNascimento || '';
      cliVinculo.value = cliente.vinculo || '';
      cliTagsAtual = (cliente.tags || []).slice();
      cliContatosAtual = (cliente.contatos || []).map(function(c){ return Object.assign({}, c); });
      cliEnderecosAtual = (cliente.enderecos || []).map(function(e){ return Object.assign({}, e); });
      cliAreasAtual = (cliente.areasAtuacao || []).slice();
      cliAnotacoes.value = cliente.anotacoes || '';
      cliContasAtual = (cliente.contasBancarias || []).map(function(c){ return Object.assign({}, c); });
      cliCriteriosAtual = ((cliente.avaliacao && cliente.avaliacao.criterios) || []).map(function(c){ return Object.assign({}, c); });
      cliAvaliacaoObs.value = (cliente.avaliacao && cliente.avaliacao.observacoes) || '';
      renderTags(); renderContatos(); renderAreas(); renderEnderecos(); renderContas(); renderCriterios();
      abrirPrimeiraAba();
      cliFeedback.textContent = '';
      cliExcluir.hidden = false;
      cliFormTitulo.textContent = cliente.nome || 'Cadastro';
      cliFormPanel.hidden = false;
      tirarSnapshot();
    }

    /* ---- salvar / excluir ---- */
    function salvarClienteAtual(){
      var nome = cliNome.value.trim();
      if (!nome) {
        cliFeedback.textContent = cliTipoAtual === 'pf' ? 'Informe o nome.' : 'Informe a razão social.';
        return false;
      }
      var docInformado = cliDoc.value.trim();
      if (docInformado && documentoDuplicado(docInformado, cliEditandoId)) {
        cliFeedback.textContent = mensagemDocumentoDuplicado(docInformado);
        return false;
      }
      var dados = montarClienteAtual();
      var lista = lerClientes();
      var agora = Date.now();
      var cliente = Object.assign({
        id: cliEditandoId || novoId(),
        criadoEm: cliEditandoId ? (lista.find(function(c){ return String(c.id) === String(cliEditandoId); }) || {}).criadoEm || agora : agora,
        atualizadoEm: agora
      }, dados);
      if (cliEditandoId) {
        lista = lista.map(function(c){ return String(c.id) === String(cliEditandoId) ? cliente : c; });
      } else {
        lista.push(cliente);
      }
      salvarClientes(lista);
      renderizarSelectClientes();
      cliFeedback.textContent = 'Cadastro salvo.';
      cliEditandoId = cliente.id;
      cliExcluir.hidden = false;
      tirarSnapshot();
      setTimeout(function(){ cliFeedback.textContent = ''; }, 2500);
      return true;
    }
    if (cliSalvar) {
      cliSalvar.addEventListener('click', function(){
        if (!window.confirm('Deseja salvar as alterações?')) return;
        salvarClienteAtual();
      });
    }
    if (cliExcluir) {
      cliExcluir.addEventListener('click', function(){
        if (!cliEditandoId) return;
        if (!window.confirm('Deseja excluir este cadastro?')) return;
        var lista = lerClientes().filter(function(c){ return String(c.id) !== String(cliEditandoId); });
        salvarClientes(lista);
        renderizarSelectClientes();
        cliFormPanel.hidden = true;
      });
    }

    /* ---- fechar / trocar de cadastro, com aviso de alterações não salvas ---- */
    function tentarTrocarCliente(callback){
      if (cliFormPanel.hidden) { callback(); return; }
      if (formularioAlterado()) {
        if (!window.confirm('Deseja sair sem salvar? Informações alteradas não foram salvas.')) return;
      }
      callback();
    }
    function fecharFormulario(){
      tentarTrocarCliente(function(){ cliFormPanel.hidden = true; });
    }
    if (cliNovoBtn) cliNovoBtn.addEventListener('click', function(){ tentarTrocarCliente(abrirNovoCliente); });
    if (cliCancelar) cliCancelar.addEventListener('click', fecharFormulario);
    if (cliFechar) cliFechar.addEventListener('click', fecharFormulario);

    /* ---- seletor pesquisável de clientes (lista suspensa, como em Licitações) ---- */
    function fecharSelectCliente(){
      if (cliSelectToggle) cliSelectToggle.classList.remove('open');
      var body = document.getElementById('cli-select-chips');
      if (body) body.classList.remove('open');
    }
    function renderizarSelectClientes(filtro){
      var todos = lerClientes();
      var termo = (filtro !== undefined ? filtro : (cliSelectBusca ? cliSelectBusca.value : '')).trim().toLowerCase();
      var lista = termo
        ? todos.filter(function(c){ return (c.nome || '').toLowerCase().indexOf(termo) !== -1 || (c.documento || '').toLowerCase().indexOf(termo) !== -1; })
        : todos;
      lista = lista.slice().sort(function(a, b){ return (a.nome || '').localeCompare(b.nome || '', 'pt-BR'); });
      if (cliSelectCount) cliSelectCount.textContent = todos.length ? '(' + todos.length + ')' : '';
      if (!cliSelectLista) return;
      if (lista.length === 0) {
        cliSelectLista.innerHTML = '<p class="cli-linha-vazia">Nenhum cadastro encontrado.</p>';
        return;
      }
      cliSelectLista.innerHTML = lista.map(function(c){
        return '<div class="municipio-item cli-select-item" data-id="' + c.id + '">'
          + '<span>' + esc(c.nome) + (c.documento ? ' <span class="muni-uf">' + esc(c.documento) + '</span>' : '') + '</span>'
          + '<button type="button" class="cli-linha-excluir cli-select-excluir" data-id="' + c.id + '" title="Excluir">&times;</button>'
          + '</div>';
      }).join('');
    }
    if (cliSelectToggle) {
      cliSelectToggle.addEventListener('click', function(e){
        e.stopImmediatePropagation();
        var body = document.getElementById('cli-select-chips');
        var vaiAbrir = !cliSelectToggle.classList.contains('open');
        document.querySelectorAll('.collapse-head.open').forEach(function(h){ if (h !== cliSelectToggle) h.classList.remove('open'); });
        document.querySelectorAll('.collapse-body.open').forEach(function(b){ if (b !== body) b.classList.remove('open'); });
        cliSelectToggle.classList.toggle('open', vaiAbrir);
        if (body) body.classList.toggle('open', vaiAbrir);
        if (vaiAbrir) {
          if (cliSelectBusca) cliSelectBusca.value = '';
          renderizarSelectClientes('');
          if (cliSelectBusca) cliSelectBusca.focus();
        }
      });
    }
    if (cliSelectBusca) {
      cliSelectBusca.addEventListener('input', function(){ renderizarSelectClientes(cliSelectBusca.value); });
    }
    if (cliSelectLista) {
      cliSelectLista.addEventListener('click', function(e){
        var delBtn = e.target.closest('.cli-select-excluir');
        if (delBtn) {
          e.stopPropagation();
          if (!window.confirm('Deseja excluir este cadastro?')) return;
          var idDel = delBtn.getAttribute('data-id');
          var lista = lerClientes().filter(function(c){ return String(c.id) !== idDel; });
          salvarClientes(lista);
          if (cliEditandoId && String(cliEditandoId) === idDel) {
            cliFormPanel.hidden = true;
            cliEditandoId = null;
          }
          renderizarSelectClientes(cliSelectBusca ? cliSelectBusca.value : '');
          return;
        }
        var item = e.target.closest('.cli-select-item');
        if (!item) return;
        var idSel = item.getAttribute('data-id');
        var cliente = lerClientes().find(function(c){ return String(c.id) === idSel; });
        if (!cliente) return;
        tentarTrocarCliente(function(){
          abrirClienteExistente(cliente);
          fecharSelectCliente();
        });
      });
    }
    renderizarSelectClientes('');
  }

  // Hook público: salva um cadastro simplificado (só os dados usados na lista
  // impressa). Usado pelo popup "Adicionar+" do modal "Gerar lista de licitações".
  // O registro fica completo o bastante para aparecer em Cadastro depois,
  // onde pode ser complementado normalmente.
  window.CC_SALVAR_CLIENTE_RAPIDO = function(dados){
    var nomeInformado = (dados.nome || '').trim();
    if (!nomeInformado) {
      return { erro: true, mensagem: 'Informe o nome ou razão social.' };
    }
    var docInformado = (dados.documento || '').trim();
    if (docInformado && documentoDuplicado(docInformado)) {
      return { erro: true, mensagem: mensagemDocumentoDuplicado(docInformado) };
    }
    var agora = Date.now();
    var cliente = {
      id: novoId(),
      tipo: 'pj',
      nome: (dados.nome || '').trim(),
      documento: (dados.documento || '').trim(),
      dataNascimento: '',
      ehRepresentante: false,
      vinculo: '',
      tags: [],
      contatos: dados.contato ? [{ id: novoId(), tipo:'outro', valor: dados.contato, observacoes:'', favorito:true }] : [],
      enderecos: [],
      areasAtuacao: [],
      anotacoes: '',
      contasBancarias: [],
      avaliacao: { criterios: [], observacoes: '' },
      criadoEm: agora,
      atualizadoEm: agora
    };
    var lista = lerClientes();
    lista.push(cliente);
    salvarClientes(lista);
    return { erro: false, cliente: cliente };
  };

})();

/* ---------- Versão do site (caixa no Painel geral, lida de version.json) ---------- */
var versaoSiteIntervalo = null;
function pararVersaoSitePainel(){
  if (versaoSiteIntervalo) { clearInterval(versaoSiteIntervalo); versaoSiteIntervalo = null; }
}
function iniciarVersaoSitePainel(){
  pararVersaoSitePainel();
  function parseBuild(b){
    if (!b || b.length < 12) return null;
    var y = +b.slice(0,4), mo = +b.slice(4,6) - 1, d = +b.slice(6,8), h = +b.slice(8,10), mi = +b.slice(10,12);
    return new Date(y, mo, d, h, mi, 0);
  }
  function relativo(data){
    var diffMs = Date.now() - data.getTime();
    var min = Math.floor(diffMs / 60000);
    if (min < 1) return 'agora mesmo';
    if (min < 60) return 'há ' + min + ' minuto' + (min === 1 ? '' : 's');
    var h = Math.floor(min / 60);
    if (h < 24) return 'há ' + h + ' hora' + (h === 1 ? '' : 's');
    var dias = Math.floor(h / 24);
    return 'há ' + dias + ' dia' + (dias === 1 ? '' : 's');
  }
  var ultimaData = null;
  function render(){
    var alvo = document.getElementById('versao-site-info');
    if (!alvo) { pararVersaoSitePainel(); return; }
    if (!ultimaData) { alvo.textContent = 'Não foi possível carregar.'; return; }
    var dataStr = ultimaData.toLocaleDateString('pt-BR') + ' ' +
      ultimaData.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    alvo.textContent = dataStr + ' (' + relativo(ultimaData) + ')';
  }
  function buscar(){
    fetch('version.json?_=' + Date.now(), { cache: 'no-store' })
      .then(function(r){ return r.json(); })
      .then(function(data){
        ultimaData = parseBuild(data && data.build);
        render();
      })
      .catch(function(){ render(); });
  }
  buscar();
  var ticks = 0;
  versaoSiteIntervalo = setInterval(function(){
    ticks++;
    if (ticks % 10 === 0) { buscar(); } else { render(); }
  }, 30000);
}
