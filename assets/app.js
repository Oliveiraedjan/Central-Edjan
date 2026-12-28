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
      content:'<div class="item"><div class="title"><p>Relatórios</p><span>Cabeçalhos com filtros ainda serão definidos</span></div><span class="tag soon">Em breve</span></div>' },
    { key:'cadastro', title:'Cadastro', icon:ICON_CADASTRO, items:[
        { key:'clientes', title:'Clientes (PF e PJ)', tag:'soon' },
        { key:'fornecedores', title:'Fornecedores de materiais', tag:'soon' },
        { key:'maodeobra', title:'Mão de obra (empreiteiros)', tag:'soon' },
        { key:'projetistas', title:'Projetistas', tag:'soon' }
    ]},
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
        { key:'modelos', title:'Modelos e minutas', desc:'Seus dados padrão e empresas cadastradas, usados para gerar a lista de licitações em PDF', tag:'live', embed:'modelos' }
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
    mostrarPanelContent();
    panelTitle.textContent = cat.title;
    panelContent.innerHTML = cat.content || '';
    setActiveStates(catKey, null);
  }

  function selectItem(catKey, itemKey){
    var cat = findCat(catKey);
    if (!cat) return;
    var it = findItem(cat, itemKey);
    if (!it) return;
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

  /* ---------- Modelos: meus dados + empresas cadastradas ---------- */
  /* Chaves usadas também pelo gerador de PDF em licitacoes-embed.js/licitacoes/app.js */
  window.CC_MEUS_DADOS_KEY = 'cc_meus_dados';
  window.CC_EMPRESAS_KEY = 'cc_empresas';

  var mdNome = document.getElementById('md-nome');
  var mdCrea = document.getElementById('md-crea');
  var mdTelefone = document.getElementById('md-telefone');
  var mdEmail = document.getElementById('md-email');
  var mdEndereco = document.getElementById('md-endereco');
  var mdSalvarDados = document.getElementById('md-salvar-dados');
  var mdFeedbackDados = document.getElementById('md-feedback-dados');

  var mdEmpresasLista = document.getElementById('md-empresas-lista');
  var mdEmpNome = document.getElementById('md-emp-nome');
  var mdEmpCnpj = document.getElementById('md-emp-cnpj');
  var mdEmpContato = document.getElementById('md-emp-contato');
  var mdEmpEndereco = document.getElementById('md-emp-endereco');
  var mdSalvarEmpresa = document.getElementById('md-salvar-empresa');
  var mdFeedbackEmpresa = document.getElementById('md-feedback-empresa');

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

  function lerEmpresas(){
    try{ return JSON.parse(localStorage.getItem(window.CC_EMPRESAS_KEY) || '[]'); }
    catch(e){ return []; }
  }
  function salvarEmpresas(lista){
    try{ localStorage.setItem(window.CC_EMPRESAS_KEY, JSON.stringify(lista)); }
    catch(e){ /* localStorage indisponível, segue sem persistir */ }
  }
  function renderizarEmpresas(){
    if (!mdEmpresasLista) return;
    var lista = lerEmpresas();
    if (lista.length === 0) {
      mdEmpresasLista.innerHTML = '<p class="md-empresas-vazio">Nenhuma empresa cadastrada ainda.</p>';
      return;
    }
    mdEmpresasLista.innerHTML = lista.map(function(emp){
      var meta = [emp.cnpj, emp.contato].filter(Boolean).join(' · ');
      return '<div class="md-empresa-item">'
        + '<div class="md-empresa-info"><span class="md-empresa-nome">' + emp.nome + '</span>'
        + (meta ? '<span class="md-empresa-meta">' + meta + '</span>' : '')
        + '</div>'
        + '<button class="md-empresa-excluir" data-id="' + emp.id + '" aria-label="Excluir empresa">&times;</button>'
        + '</div>';
    }).join('');
  }
  if (mdEmpresasLista) {
    mdEmpresasLista.addEventListener('click', function(e){
      var btn = e.target.closest('.md-empresa-excluir');
      if (!btn) return;
      var id = btn.getAttribute('data-id');
      var lista = lerEmpresas().filter(function(emp){ return String(emp.id) !== id; });
      salvarEmpresas(lista);
      renderizarEmpresas();
    });
  }
  if (mdSalvarEmpresa) {
    mdSalvarEmpresa.addEventListener('click', function(){
      var nome = mdEmpNome.value.trim();
      if (!nome) {
        mdFeedbackEmpresa.textContent = 'Informe o nome da empresa.';
        return;
      }
      var lista = lerEmpresas();
      lista.push({
        id: Date.now(),
        nome: nome,
        cnpj: mdEmpCnpj.value.trim(),
        contato: mdEmpContato.value.trim(),
        endereco: mdEmpEndereco.value.trim()
      });
      salvarEmpresas(lista);
      mdEmpNome.value = ''; mdEmpCnpj.value = ''; mdEmpContato.value = ''; mdEmpEndereco.value = '';
      renderizarEmpresas();
      mdFeedbackEmpresa.textContent = 'Empresa adicionada.';
      setTimeout(function(){ mdFeedbackEmpresa.textContent = ''; }, 2500);
    });
  }
  preencherFormDados();
  renderizarEmpresas();

})();
