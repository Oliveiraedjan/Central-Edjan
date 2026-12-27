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

  /* ---------- Login profissional (sem autenticação real, fase de testes) ---------- */
  var loginModal = document.getElementById('login-modal');
  var btnEntrar = document.getElementById('btn-entrar');
  var loginClose = document.getElementById('login-close');
  var loginForm = document.getElementById('login-form');
  var publicView = document.getElementById('public-view');
  var topbar = document.getElementById('topbar');
  var whatsappFab = document.getElementById('whatsapp-fab');
  var dashboardView = document.getElementById('dashboard-view');
  var clientView = document.getElementById('client-view');

  function openLogin(){ loginModal.hidden = false; }
  function closeLogin(){ loginModal.hidden = true; }
  if (btnEntrar) btnEntrar.addEventListener('click', openLogin);
  if (loginClose) loginClose.addEventListener('click', closeLogin);
  if (loginModal) loginModal.addEventListener('click', function(e){ if (e.target === loginModal) closeLogin(); });

  function showDashboard(){
    closeLogin();
    publicView.hidden = true;
    topbar.hidden = true;
    whatsappFab.hidden = true;
    clientView.hidden = true;
    dashboardView.hidden = false;
  }
  if (loginForm) {
    loginForm.addEventListener('submit', function(e){
      e.preventDefault();
      showDashboard();
    });
  }

  var btnSair = document.getElementById('btn-sair');
  if (btnSair) {
    btnSair.addEventListener('click', function(){
      dashboardView.hidden = true;
      publicView.hidden = false;
      topbar.hidden = false;
      whatsappFab.hidden = false;
    });
  }

  /* ---------- Acesso de clientes (sem autenticação real, fase de testes) ---------- */
  var btnVerExemplo = document.getElementById('btn-ver-exemplo');
  var formChave = document.getElementById('form-chave-acesso');
  var clientVoltar = document.getElementById('client-voltar');
  var clientEmpresaNome = document.getElementById('client-empresa-nome');

  function showClientView(nome){
    clientEmpresaNome.textContent = nome;
    publicView.hidden = true;
    topbar.hidden = true;
    whatsappFab.hidden = true;
    clientView.hidden = false;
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
      clientView.hidden = true;
      publicView.hidden = false;
      topbar.hidden = false;
      whatsappFab.hidden = false;
    });
  }

  /* ---------- Painel profissional: navegação lateral esquerda ---------- */
  var sidebarLeft = document.getElementById('sidebar-left');
  var sidebarLeftToggle = document.getElementById('sidebar-left-toggle');
  var sidebarLeftOpen = document.getElementById('sidebar-left-open');
  var sidebarItems = document.querySelectorAll('.sidebar-item');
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

  var PANELS = {
    inicio: {
      title: 'Início',
      html: '<div class="item"><div class="title"><p>Relatórios</p><span>Cabeçalhos com filtros ainda serão definidos</span></div><span class="tag soon">Em breve</span></div>'
    },
    cadastro: {
      title: 'Cadastro',
      html: ''
        + '<div class="item"><div class="title"><p>Clientes (PF e PJ)</p></div><span class="tag soon">Em breve</span></div>'
        + '<div class="item"><div class="title"><p>Fornecedores de materiais</p></div><span class="tag soon">Em breve</span></div>'
        + '<div class="item"><div class="title"><p>Mão de obra (empreiteiros)</p></div><span class="tag soon">Em breve</span></div>'
        + '<div class="item"><div class="title"><p>Projetistas</p></div><span class="tag soon">Em breve</span></div>'
    },
    obras: {
      title: 'Obras / Projetos / Serviços avulsos',
      html: ''
        + '<div class="item"><div class="title"><p>Medições</p><span>Acompanhamento de medições e pagamentos dos contratos em execução</span></div><span class="tag soon">Em breve</span></div>'
        + '<div class="item"><div class="title"><p>Atestados e ARTs</p><span>Controle de atestados de capacidade técnica e ARTs vinculadas a cada obra</span></div><span class="tag soon">Em breve</span></div>'
        + '<div class="item"><div class="title"><p>Prazos de obra</p><span>Cronograma e marcos contratuais, com alerta do que vence primeiro</span></div><span class="tag soon">Em breve</span></div>'
        + '<div class="item"><div class="title"><p>Pasta padrão de obra</p><span>Organização documental da fase pós-certame</span></div><span class="tag soon">Em breve</span></div>'
    },
    licitacoes: {
      title: 'Licitações',
      html: ''
        + '<a class="item" href="licitacoes/"><div class="title"><p>Relação de licitações</p><span>Monitoramento de certames na Paraíba, com filtros e métricas por grupo de obra</span></div><span class="tag live">Ativo</span></a>'
        + '<div class="item"><div class="title"><p>Recursos administrativos</p><span>Acompanhamento de recursos e impugnações em andamento, com prazo até a decisão</span></div><span class="tag soon">Em breve</span></div>'
        + '<div class="item"><div class="title"><p>Acervo de jurisprudência</p><span>Decisões do TCU sobre licitações, organizadas por tema para consulta rápida</span></div><span class="tag soon">Em breve</span></div>'
        + '<div class="item"><div class="title"><p>Pasta de certame</p><span>Estrutura documental padrão para organizar cada certame disputado</span></div><span class="tag soon">Em breve</span></div>'
    },
    custos: {
      title: 'Custos',
      html: ''
        + '<div class="item"><div class="title"><p>Orçamentos e propostas</p><span>Composições de custo com bases oficiais (SINAPI, SICRO, ORSE, SBC) e cálculo de BDI</span></div><span class="tag soon">Em breve</span></div>'
        + '<div class="item"><div class="title"><p>Aditivos e reajustes</p><span>Controle de reequilíbrio contratual, separando parcelas por faixa de preço</span></div><span class="tag soon">Em breve</span></div>'
    },
    financas: {
      title: 'Finanças',
      html: '<div class="item"><div class="title"><p>Finanças</p></div><span class="tag soon">Em breve</span></div>'
    },
    relatorios: {
      title: 'Relatórios',
      html: '<div class="item"><div class="title"><p>Relatórios</p></div><span class="tag soon">Em breve</span></div>'
    },
    arquivos: {
      title: 'Arquivos',
      html: ''
        + '<div class="item"><div class="title"><p>Memoriais descritivos</p><span>Modelos e arquivos de memoriais técnicos por projeto</span></div><span class="tag soon">Em breve</span></div>'
        + '<div class="item"><div class="title"><p>Laudos técnicos</p><span>Laudos de vistoria e levantamento arquitetônico por imóvel</span></div><span class="tag soon">Em breve</span></div>'
        + '<div class="item"><div class="title"><p>Correspondência oficial</p><span>Ofícios, pareceres e respostas formais a órgãos e prefeituras</span></div><span class="tag soon">Em breve</span></div>'
        + '<div class="item"><div class="title"><p>Modelos e minutas</p><span>Modelos reutilizáveis de documentos técnicos recorrentes</span></div><span class="tag soon">Em breve</span></div>'
    }
  };

  function selectPanel(key){
    var panel = PANELS[key];
    if (!panel) return;
    panelTitle.textContent = panel.title;
    panelContent.innerHTML = panel.html;
    sidebarItems.forEach(function(btn){
      btn.classList.toggle('active', btn.getAttribute('data-panel') === key);
    });
  }
  sidebarItems.forEach(function(btn){
    btn.addEventListener('click', function(){
      selectPanel(btn.getAttribute('data-panel'));
    });
  });
  selectPanel('inicio');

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
