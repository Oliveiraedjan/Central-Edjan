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

  /* ---------- Cabeçalho fixo: alterna Entrar/Sair e os links públicos conforme a vista ---------- */
  var publicView = document.getElementById('public-view');
  var whatsappFab = document.getElementById('whatsapp-fab');
  var dashboardView = document.getElementById('dashboard-view');
  var clientView = document.getElementById('client-view');
  var btnEntrar = document.getElementById('btn-entrar');
  var btnSairTop = document.getElementById('btn-sair-top');
  var linkQuemSou = document.getElementById('link-quemsou');
  var linkContato = document.getElementById('link-contato');

  function setChrome(view){
    var isPublic = view === 'public';
    if (linkQuemSou) linkQuemSou.hidden = !isPublic;
    if (linkContato) linkContato.hidden = !isPublic;
    if (btnEntrar) btnEntrar.hidden = !isPublic;
    if (btnSairTop) btnSairTop.hidden = isPublic;
    if (whatsappFab) whatsappFab.hidden = !isPublic;
  }

  function showView(view){
    publicView.hidden = view !== 'public';
    dashboardView.hidden = view !== 'dashboard';
    clientView.hidden = view !== 'client';
    setChrome(view);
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
  if (btnEntrar) btnEntrar.addEventListener('click', openLogin);
  if (loginClose) loginClose.addEventListener('click', closeLogin);
  if (loginModal) loginModal.addEventListener('click', function(e){ if (e.target === loginModal) closeLogin(); });
  window.addEventListener('resize', function(){ if (loginModal && !loginModal.hidden) positionLoginBox(); });

  if (loginForm) {
    loginForm.addEventListener('submit', function(e){
      e.preventDefault();
      closeLogin();
      showView('dashboard');
    });
  }
  if (btnSairTop) {
    btnSairTop.addEventListener('click', function(){
      showView('public');
    });
  }

  /* ---------- Acesso de clientes (sem autenticação real, fase de testes) ---------- */
  var btnVerExemplo = document.getElementById('btn-ver-exemplo');
  var formChave = document.getElementById('form-chave-acesso');
  var clientVoltar = document.getElementById('client-voltar');
  var clientEmpresaNome = document.getElementById('client-empresa-nome');

  function showClientView(nome){
    clientEmpresaNome.textContent = nome;
    showView('client');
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
      showView('public');
    });
  }

  /* ---------- Painel profissional: navegação lateral esquerda (acordeão) ---------- */
  var sidebarLeft = document.getElementById('sidebar-left');
  var sidebarLeftToggle = document.getElementById('sidebar-left-toggle');
  var sidebarLeftOpen = document.getElementById('sidebar-left-open');
  var sidebarNav = document.getElementById('sidebar-nav');
  var panelTitle = document.getElementById('panel-title');
  var panelContent = document.getElementById('panel-content');

  if (sidebarLeftToggle) {
    sidebarLeftToggle.addEventListener('click', function(){
      sidebarLeft.classList.add('collapsed');
      sidebarLeftOpen.hidden = false;
    });
  }
  if (sidebarLeftOpen) {
    sidebarLeftOpen.addEventListener('click', function(){
      sidebarLeft.classList.remove('collapsed');
      sidebarLeftOpen.hidden = true;
    });
  }

  var MENU = [
    { key:'inicio', title:'Início',
      content:'<div class="item"><div class="title"><p>Relatórios</p><span>Cabeçalhos com filtros ainda serão definidos</span></div><span class="tag soon">Em breve</span></div>' },
    { key:'cadastro', title:'Cadastro', items:[
        { key:'clientes', title:'Clientes (PF e PJ)', tag:'soon' },
        { key:'fornecedores', title:'Fornecedores de materiais', tag:'soon' },
        { key:'maodeobra', title:'Mão de obra (empreiteiros)', tag:'soon' },
        { key:'projetistas', title:'Projetistas', tag:'soon' }
    ]},
    { key:'obras', title:'Obras / Projetos / Serviços avulsos', items:[
        { key:'medicoes', title:'Medições', desc:'Acompanhamento de medições e pagamentos dos contratos em execução', tag:'soon' },
        { key:'atestados', title:'Atestados e ARTs', desc:'Controle de atestados de capacidade técnica e ARTs vinculadas a cada obra', tag:'soon' },
        { key:'prazos', title:'Prazos de obra', desc:'Cronograma e marcos contratuais, com alerta do que vence primeiro', tag:'soon' },
        { key:'pasta-obra', title:'Pasta padrão de obra', desc:'Organização documental da fase pós-certame', tag:'soon' }
    ]},
    { key:'licitacoes', title:'Licitações', items:[
        { key:'relacao', title:'Relação de licitações', desc:'Monitoramento de certames na Paraíba, com filtros e métricas por grupo de obra', tag:'live', href:'licitacoes/' },
        { key:'recursos', title:'Recursos administrativos', desc:'Acompanhamento de recursos e impugnações em andamento, com prazo até a decisão', tag:'soon' },
        { key:'acervo', title:'Acervo de jurisprudência', desc:'Decisões do TCU sobre licitações, organizadas por tema para consulta rápida', tag:'soon' },
        { key:'pasta-certame', title:'Pasta de certame', desc:'Estrutura documental padrão para organizar cada certame disputado', tag:'soon' }
    ]},
    { key:'custos', title:'Custos', items:[
        { key:'orcamentos', title:'Orçamentos e propostas', desc:'Composições de custo com bases oficiais (SINAPI, SICRO, ORSE, SBC) e cálculo de BDI', tag:'soon' },
        { key:'aditivos', title:'Aditivos e reajustes', desc:'Controle de reequilíbrio contratual, separando parcelas por faixa de preço', tag:'soon' }
    ]},
    { key:'financas', title:'Finanças',
      content:'<div class="item"><div class="title"><p>Finanças</p></div><span class="tag soon">Em breve</span></div>' },
    { key:'relatorios', title:'Relatórios',
      content:'<div class="item"><div class="title"><p>Relatórios</p></div><span class="tag soon">Em breve</span></div>' },
    { key:'arquivos', title:'Arquivos', items:[
        { key:'memoriais', title:'Memoriais descritivos', desc:'Modelos e arquivos de memoriais técnicos por projeto', tag:'soon' },
        { key:'laudos', title:'Laudos técnicos', desc:'Laudos de vistoria e levantamento arquitetônico por imóvel', tag:'soon' },
        { key:'correspondencia', title:'Correspondência oficial', desc:'Ofícios, pareceres e respostas formais a órgãos e prefeituras', tag:'soon' },
        { key:'modelos', title:'Modelos e minutas', desc:'Modelos reutilizáveis de documentos técnicos recorrentes', tag:'soon' }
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

  function renderSidebar(){
    sidebarNav.innerHTML = MENU.map(function(cat){
      var hasItems = !!(cat.items && cat.items.length);
      var header = '<button class="sidebar-cat" data-cat="' + cat.key + '">'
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
    panelTitle.textContent = cat.title;
    panelContent.innerHTML = cat.content || '';
    setActiveStates(catKey, null);
  }

  function selectItem(catKey, itemKey){
    var cat = findCat(catKey);
    if (!cat) return;
    var it = findItem(cat, itemKey);
    if (!it) return;
    if (it.href) {
      window.location.href = it.href;
      return;
    }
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
  var sidebarRightClose = document.getElementById('sidebar-right-close');
  if (sidebarRightToggle) {
    sidebarRightToggle.addEventListener('click', function(){ sidebarRight.hidden = false; });
  }
  if (sidebarRightClose) {
    sidebarRightClose.addEventListener('click', function(){ sidebarRight.hidden = true; });
  }

})();
