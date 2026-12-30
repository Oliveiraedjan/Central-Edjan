(function(){
const GRUPOS_ORDEM = [
  "Pavimentação e/ou Drenagem",
  "Construções Diversas",
  "Obras Mistas",
  "Outras Obras",
  "Observação"
];

// Categorias granulares do filtro "Tipo de obra", agrupadas por Grupo (igual ao
// checklist original: grupo > categorias com contagem de certames).
const CATEGORIAS_POR_GRUPO = {
  "Pavimentação e/ou Drenagem": [
    "Pav. em paralelepípedos",
    "Pav. em paralelepípedos (Estr. Vicinais)",
    "Drenagem",
    "Passeio",
    "Pav. em paralelepípedos + Drenagem"
  ],
  "Construções Diversas": [
    "Reforma predial",
    "Ampliação predial",
    "Construção de prédio administrativo",
    "Construção de escola",
    "Construção de quadra poliesportiva",
    "Construção de portal",
    "Construção de praça",
    "Reforma de praça",
    "Construção de posto de saúde",
    "Construção de Campo de Futebol",
    "Reforma de Campo de Futebol",
    "Construção em estrutura metálica",
    "Reforma de Campo de Futebol + Ampliação predial",
    "Reforma predial + Ampliação predial"
  ],
  "Obras Mistas": [
    "Praça e Urbanização"
  ],
  "Outras Obras": [
    "Serviços de Manutenção"
  ],
  "Observação": [
    "Obra de Arte Especial (Ponte)"
  ]
};

const MODALIDADES_ORDEM = [
  "Pregão",
  "Concorrência",
  "Concurso",
  "Leilão",
  "Diálogo Competitivo",
  "Dispensa de Licitação",
  "Inexigibilidade",
  "Credenciamento"
];

// Classificação de como o certame é disputado. Hoje é atribuída manualmente nos
// dados de exemplo; quando o robô de coleta real existir, ele deve preencher este
// campo lendo o edital/aviso em busca de termos como "sede da Prefeitura", "CPL",
// "Comissão Permanente de Licitação" (=> Presencial) ou um link de portal eletrônico
// (=> Portal de compras públicas).
const PORTAIS_ORDEM = [
  "Portal de compras públicas",
  "Presencial",
  "Licitanet",
  "BNC",
  "BLL",
  "Outros"
];

const UFS_ORDEM = [
  "AC","AL","AP","AM","BA","CE","DF","ES","GO","MA","MT","MS","MG","PA","PB",
  "PR","PE","PI","RJ","RN","RS","RO","RR","SC","SP","SE","TO"
];

const DISCARD_KEY = "licitacoes_descartados";
const FILTROS_SALVOS_KEY = "licitacoes_filtros_salvos";
const CORRECOES_KEY = "licitacoes_correcoes";

let dados = [];
let dadosBrutos = []; // como veio do robô/arquivo, sem as correções manuais aplicadas
let municipiosLista = []; // [{i,n,uf,lat,lon}, ...] todo o Brasil
let municipiosCoords = new Map(); // nome normalizado -> {lat, lon}

let estado = {
  ufs: new Set(),
  objeto: "",
  orgao: "",
  periodoIni: "",
  periodoFim: "",
  municipios: new Set(),
  modalidades: new Set(),
  grupos: new Set(),
  categorias: new Set(),
  portais: new Set(),
  raioMunicipio: "",
  raioKm: null,
  ordenarPor: "data",
  agrupamento: "grupo",
  mostrarDescartados: false,
  mostrarObjetoCompleto: true
};

// Correções manuais: quando o robô classifica errado um certame (modalidade, portal,
// grupo/categoria ou tipo de obra resumido), a correção fica salva por id, sobrepondo
// o que veio do arquivo de dados, até que o robô volte a ler aquele certame.
function lerCorrecoes(){
  try{ return JSON.parse(localStorage.getItem(CORRECOES_KEY) || "{}"); }
  catch(e){ return {}; }
}
function salvarCorrecoesStorage(obj){
  try{ localStorage.setItem(CORRECOES_KEY, JSON.stringify(obj)); }
  catch(e){ /* ambiente sem localStorage: segue sem persistir */ }
}
let correcoes = lerCorrecoes();
function mesclarCorrecao(c){
  const cor = correcoes[c.id];
  return cor ? Object.assign({}, c, cor) : c;
}
function aplicarCorrecoesEmDados(){
  dados = dadosBrutos.map(mesclarCorrecao);
}

function normalizar(texto){
  return texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}

function lerDescartados(){
  try{ return new Set(JSON.parse(localStorage.getItem(DISCARD_KEY) || "[]")); }
  catch(e){ return new Set(); }
}
function salvarDescartados(set){
  try{ localStorage.setItem(DISCARD_KEY, JSON.stringify([...set])); }
  catch(e){ /* ambiente sem localStorage: segue sem persistir */ }
}
let descartados = lerDescartados();

function lerFiltrosSalvos(){
  try{ return JSON.parse(localStorage.getItem(FILTROS_SALVOS_KEY) || "{}"); }
  catch(e){ return {}; }
}
function salvarFiltrosSalvos(obj){
  try{ localStorage.setItem(FILTROS_SALVOS_KEY, JSON.stringify(obj)); }
  catch(e){ /* ambiente sem localStorage: segue sem persistir */ }
}

function formatarMoeda(v){
  return v.toLocaleString('pt-BR', { style:'currency', currency:'BRL', maximumFractionDigits:0 });
}
function formatarData(iso){
  const [y,m,d] = iso.split('-');
  return `${d}/${m}`;
}
function formatarDataCurta(iso){
  const [y,m,d] = iso.split('-');
  return `${d}/${m}`;
}
function formatarDataCompleta(iso){
  const [y,m,d] = iso.split('-');
  return `${d}/${m}/${y.slice(2)}`;
}
// Site oficial de cada portal, usado no card como "Local". Portais sem site próprio
// (sessão presencial, ou fonte avulsa classificada como "Outros") não geram link.
const PORTAL_URLS = {
  "Portal de compras públicas": "www.portaldecompraspublicas.com.br",
  "Licitanet": "www.licitanet.com.br",
  "BLL": "www.bll.org.br",
  "BNC": "www.bnc.org.br"
};
// Distância em linha reta (fórmula de Haversine), em km
function distanciaKm(lat1, lon1, lat2, lon2){
  const R = 6371;
  const toRad = d => d * Math.PI / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat/2)**2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon/2)**2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
}
function coordsDe(nomeMunicipio){
  return municipiosCoords.get(normalizar(nomeMunicipio)) || null;
}
// Dias entre hoje e a data da sessão (negativo = sessão já passou)
function diasAte(dataIso){
  const hoje = new Date(); hoje.setHours(0,0,0,0);
  const [y,m,d] = dataIso.split('-').map(Number);
  const alvo = new Date(y, m - 1, d);
  return Math.round((alvo - hoje) / 86400000);
}
function faixaPrazo(dataIso){
  const dias = diasAte(dataIso);
  if(dias <= 7) return "Prazo de até 7 dias";
  if(dias <= 30) return "Prazo de 7 a 30 dias";
  return "Prazo maior que 30 dias";
}
const FAIXAS_PRAZO_ORDEM = ["Prazo de até 7 dias", "Prazo de 7 a 30 dias", "Prazo maior que 30 dias"];
function distanciaAteReferencia(nomeMunicipio){
  if(!estado.raioMunicipio) return null;
  const ref = coordsDe(estado.raioMunicipio);
  const alvo = coordsDe(nomeMunicipio);
  if(!ref || !alvo) return null;
  return distanciaKm(ref.lat, ref.lon, alvo.lat, alvo.lon);
}

async function carregar(){
  const btn = document.getElementById('atualizar');
  const original = btn.innerHTML;
  btn.disabled = true;
  btn.innerHTML = 'Atualizando…';
  try{
    const [respCertames, respMunicipios] = await Promise.all([
      fetch('data/certames.json', { cache: 'no-store' }),
      municipiosLista.length === 0 ? fetch('data/municipios-brasil.json', { cache: 'no-store' }) : Promise.resolve(null)
    ]);
    const json = await respCertames.json();
    dadosBrutos = json.certames || [];
    aplicarCorrecoesEmDados();

    if(respMunicipios){
      const jsonMun = await respMunicipios.json();
      municipiosLista = jsonMun.municipios || [];
      municipiosLista.forEach(m=>{
        municipiosCoords.set(normalizar(m.n), { lat: m.lat, lon: m.lon });
      });
    }

    // Mostra o momento real em que os dados foram buscados agora, não um campo fixo do arquivo
    // (o arquivo de dados ainda é um placeholder, sem automação real de coleta).
    document.getElementById('top-updated').textContent = new Date().toLocaleString('pt-BR');
  }catch(e){
    document.getElementById('resultados').innerHTML =
      '<p class="empty">Não consegui carregar os dados agora. Tente recarregar a página.</p>';
    btn.disabled = false;
    btn.innerHTML = original;
    return;
  }
  montarChipsGrupo();
  montarChipsTipo();
  montarChipsModalidade();
  montarChipsPortal();
  montarChipsUf();
  renderizarListaFiltrosSalvos();
  renderizarTags();
  atualizarVisibilidadeRaioPanel();
  atualizarToggleMostrarTudo();
  atualizarToggleObjetoCompleto();
  renderizar();
  btn.disabled = false;
  btn.innerHTML = original;
}

function montarChipsUf(){
  const wrap = document.getElementById('uf-chips');
  wrap.innerHTML = '';
  const todas = document.createElement('button');
  todas.className = 'chip active';
  todas.textContent = 'Todas';
  todas.onclick = () => { estado.ufs.clear(); atualizarChipsUf(); renderizarTags(); renderizar(); renderizarListaMunicipios(); renderizarListaRaioMunicipio(); };
  wrap.appendChild(todas);
  UFS_ORDEM.forEach(uf=>{
    const chip = document.createElement('button');
    chip.className = 'chip';
    chip.textContent = uf;
    chip.dataset.uf = uf;
    chip.onclick = () => {
      if(estado.ufs.has(uf)) estado.ufs.delete(uf); else estado.ufs.add(uf);
      atualizarChipsUf(); renderizarTags(); renderizar(); renderizarListaMunicipios(); renderizarListaRaioMunicipio();
    };
    wrap.appendChild(chip);
  });
}
function atualizarChipsUf(){
  const wrap = document.getElementById('uf-chips');
  [...wrap.children].forEach(chip=>{
    if(!chip.dataset.uf){ chip.classList.toggle('active', estado.ufs.size === 0); }
    else{ chip.classList.toggle('active', estado.ufs.has(chip.dataset.uf)); }
  });
  document.getElementById('uf-count').textContent = estado.ufs.size > 0 ? `(${estado.ufs.size})` : '';
}

// Município de referência (raio de distância): mesmo layout de lista do campo Município,
// mas seleção única (radio) e restrita às UFs marcadas no filtro principal.
const inputRaioMunicipio = document.getElementById('busca-raio-municipio');
const raioMunicipioLista = document.getElementById('raio-municipio-lista');

function renderizarListaRaioMunicipio(){
  const termo = normalizar(inputRaioMunicipio.value);
  raioMunicipioLista.innerHTML = '';
  const base = estado.ufs.size > 0 ? municipiosLista.filter(m => estado.ufs.has(m.uf)) : municipiosLista;
  const filtrados = (termo ? base.filter(m => normalizar(m.n).includes(termo)) : base)
    .slice()
    .sort((a,b) => a.n.localeCompare(b.n, 'pt-BR'));

  filtrados.forEach(m=>{
    const row = document.createElement('label');
    row.className = 'municipio-item';
    const marcado = estado.raioMunicipio === m.n;
    row.innerHTML = `<input type="radio" name="raio-municipio-radio" ${marcado ? 'checked' : ''}> ${m.n} <span class="muni-uf">${m.uf}</span>`;
    row.querySelector('input').addEventListener('change', ()=>{
      estado.raioMunicipio = m.n;
      atualizarResumoRaioMunicipio();
      renderizar();
      renderizarListaRaioMunicipio();
    });
    raioMunicipioLista.appendChild(row);
  });
}
function atualizarResumoRaioMunicipio(){
  document.getElementById('raio-municipio-count').textContent = estado.raioMunicipio ? `(${estado.raioMunicipio})` : '';
}
inputRaioMunicipio.addEventListener('input', renderizarListaRaioMunicipio);

function montarChipsGrupo(){
  const wrap = document.getElementById('grupo-chips');
  wrap.innerHTML = '';
  const todos = document.createElement('button');
  todos.className = 'chip active';
  todos.textContent = 'Todos os grupos';
  todos.onclick = () => { estado.grupos.clear(); atualizarChipsGrupo(); renderizarTags(); renderizar(); };
  wrap.appendChild(todos);
  GRUPOS_ORDEM.forEach(g=>{
    const chip = document.createElement('button');
    chip.className = 'chip';
    chip.textContent = g;
    chip.dataset.grupo = g;
    chip.onclick = () => {
      if(estado.grupos.has(g)) estado.grupos.delete(g); else estado.grupos.add(g);
      atualizarChipsGrupo(); renderizarTags(); renderizar();
    };
    wrap.appendChild(chip);
  });
}
function atualizarChipsGrupo(){
  const wrap = document.getElementById('grupo-chips');
  [...wrap.children].forEach(chip=>{
    if(!chip.dataset.grupo){ chip.classList.toggle('active', estado.grupos.size === 0); }
    else{ chip.classList.toggle('active', estado.grupos.has(chip.dataset.grupo)); }
  });
  document.getElementById('grupo-count').textContent = estado.grupos.size > 0 ? `(${estado.grupos.size})` : '';
}

function montarChipsTipo(){
  const wrap = document.getElementById('tipo-chips');
  wrap.innerHTML = '';

  const todos = document.createElement('button');
  todos.className = 'chip active categoria-todos';
  todos.textContent = 'Todas as categorias';
  todos.onclick = () => { estado.categorias.clear(); atualizarChipsTipo(); renderizarTags(); renderizar(); };
  wrap.appendChild(todos);

  const dica = document.createElement('p');
  dica.className = 'categoria-dica';
  dica.textContent = 'Marque categorias. Número indica quantidade de certames.';
  wrap.appendChild(dica);

  let grupoIndex = 0;
  GRUPOS_ORDEM.forEach(grupo=>{
    const categorias = CATEGORIAS_POR_GRUPO[grupo] || [];
    if(categorias.length === 0) return;
    grupoIndex++;

    const titulo = document.createElement('p');
    titulo.className = 'categoria-grupo-title';
    titulo.textContent = `Grupo ${grupoIndex} — ${grupo}`;
    wrap.appendChild(titulo);

    const grid = document.createElement('div');
    grid.className = 'categoria-grid';
    categorias.forEach(cat=>{
      const n = dados.filter(c => c.categoria === cat).length;
      const label = document.createElement('label');
      label.className = 'categoria-item';
      label.dataset.categoria = cat;
      label.innerHTML = `<input type="checkbox"><span class="categoria-nome">${cat}</span><span class="categoria-n">${n}</span>`;
      label.querySelector('input').addEventListener('change', ()=>{
        if(estado.categorias.has(cat)) estado.categorias.delete(cat); else estado.categorias.add(cat);
        atualizarChipsTipo(); renderizarTags(); renderizar();
      });
      grid.appendChild(label);
    });
    wrap.appendChild(grid);
  });
}
function atualizarChipsTipo(){
  const wrap = document.getElementById('tipo-chips');
  const todos = wrap.querySelector('.categoria-todos');
  if(todos) todos.classList.toggle('active', estado.categorias.size === 0);
  wrap.querySelectorAll('.categoria-item').forEach(item=>{
    const marcado = estado.categorias.has(item.dataset.categoria);
    item.classList.toggle('active', marcado);
    const cb = item.querySelector('input');
    if(cb) cb.checked = marcado;
  });
  document.getElementById('tipo-count').textContent = estado.categorias.size > 0 ? `(${estado.categorias.size})` : '';
}

function montarChipsModalidade(){
  const wrap = document.getElementById('modalidade-chips');
  wrap.innerHTML = '';
  const todos = document.createElement('button');
  todos.className = 'chip active';
  todos.textContent = 'Todas as modalidades';
  todos.onclick = () => { estado.modalidades.clear(); atualizarChipsModalidade(); renderizarTags(); renderizar(); };
  wrap.appendChild(todos);
  MODALIDADES_ORDEM.forEach(m=>{
    const chip = document.createElement('button');
    chip.className = 'chip';
    chip.textContent = m;
    chip.dataset.modalidade = m;
    chip.onclick = () => {
      if(estado.modalidades.has(m)) estado.modalidades.delete(m); else estado.modalidades.add(m);
      atualizarChipsModalidade(); renderizarTags(); renderizar();
    };
    wrap.appendChild(chip);
  });
}
function atualizarChipsModalidade(){
  const wrap = document.getElementById('modalidade-chips');
  [...wrap.children].forEach(chip=>{
    if(!chip.dataset.modalidade){ chip.classList.toggle('active', estado.modalidades.size === 0); }
    else{ chip.classList.toggle('active', estado.modalidades.has(chip.dataset.modalidade)); }
  });
  document.getElementById('modalidade-count').textContent = estado.modalidades.size > 0 ? `(${estado.modalidades.size})` : '';
}

function montarChipsPortal(){
  const wrap = document.getElementById('portal-chips');
  wrap.innerHTML = '';
  const todos = document.createElement('button');
  todos.className = 'chip active';
  todos.textContent = 'Todos';
  todos.onclick = () => { estado.portais.clear(); atualizarChipsPortal(); renderizarTags(); renderizar(); };
  wrap.appendChild(todos);
  PORTAIS_ORDEM.forEach(p=>{
    const chip = document.createElement('button');
    chip.className = 'chip';
    chip.textContent = p;
    chip.dataset.portal = p;
    chip.onclick = () => {
      if(estado.portais.has(p)) estado.portais.delete(p); else estado.portais.add(p);
      atualizarChipsPortal(); renderizarTags(); renderizar();
    };
    wrap.appendChild(chip);
  });
}
function atualizarChipsPortal(){
  const wrap = document.getElementById('portal-chips');
  [...wrap.children].forEach(chip=>{
    if(!chip.dataset.portal){ chip.classList.toggle('active', estado.portais.size === 0); }
    else{ chip.classList.toggle('active', estado.portais.has(chip.dataset.portal)); }
  });
  document.getElementById('portal-count').textContent = estado.portais.size > 0 ? `(${estado.portais.size})` : '';
}

// Seções recolhíveis (Modalidade / Grupo / Tipo de obra / Portal), fechadas por padrão, lado a lado
document.querySelectorAll('.collapse-head').forEach(head=>{
  head.addEventListener('click', (e)=>{
    e.stopPropagation();
    const body = document.getElementById(head.dataset.collapse + '-chips');
    const vaiAbrir = !head.classList.contains('open');
    // fecha os outros grupos abertos antes de abrir este
    document.querySelectorAll('.collapse-head.open').forEach(h=>{ if(h !== head) h.classList.remove('open'); });
    document.querySelectorAll('.collapse-body.open').forEach(b=>{ if(b !== body) b.classList.remove('open'); });
    head.classList.toggle('open', vaiAbrir);
    body.classList.toggle('open', vaiAbrir);
    // Município (principal e o de referência do raio): a lista já aparece inteira ao clicar
    if(vaiAbrir && head.dataset.collapse === 'municipio'){
      renderizarListaMunicipios();
      document.getElementById('busca-municipio').focus();
    }
    if(vaiAbrir && head.dataset.collapse === 'raio-municipio'){
      renderizarListaRaioMunicipio();
      document.getElementById('busca-raio-municipio').focus();
    }
    if(vaiAbrir && head.dataset.collapse === 'filtros-salvos'){
      renderizarListaFiltrosSalvos();
    }
  });
});
// Clicar fora de qualquer grupo recolhível (incluindo UF e Município) fecha o que estiver aberto
document.addEventListener('click', (e)=>{
  if(!e.target.closest('.dd-wrap')){
    document.querySelectorAll('.collapse-head.open').forEach(h=>h.classList.remove('open'));
    document.querySelectorAll('.collapse-body.open').forEach(b=>b.classList.remove('open'));
  }
});

// Recolher/expandir a caixa inteira de "Pesquisa de certames"
const painelPesquisaToggle = document.getElementById('painel-pesquisa-toggle');
const painelPesquisaBody = document.getElementById('painel-pesquisa-body');
if(painelPesquisaToggle && painelPesquisaBody){
  painelPesquisaToggle.addEventListener('click', ()=>{
    const recolhido = painelPesquisaBody.classList.toggle('recolhido');
    painelPesquisaToggle.classList.toggle('recolhido', recolhido);
  });
}

// Classificação (Data / Distância) e painel de raio
function atualizarVisibilidadeRaioPanel(){
  const painel = document.getElementById('raio-panel');
  painel.hidden = estado.ordenarPor !== 'distancia';
}
document.querySelectorAll('#ordenar-chips .chip').forEach(chip=>{
  chip.addEventListener('click', ()=>{
    document.querySelectorAll('#ordenar-chips .chip').forEach(c=>c.classList.remove('active'));
    chip.classList.add('active');
    estado.ordenarPor = chip.dataset.ordenar;
    atualizarVisibilidadeRaioPanel();
    renderizar();
  });
});

// Agrupamento: escolhe como a lista de certames é dividida em seções
document.querySelectorAll('#agrupar-chips .chip').forEach(chip=>{
  chip.addEventListener('click', ()=>{
    document.querySelectorAll('#agrupar-chips .chip').forEach(c=>c.classList.remove('active'));
    chip.classList.add('active');
    estado.agrupamento = chip.dataset.agrupar;
    atualizarVisibilidadeRaioPanel();
    renderizar();
  });
});

const btnMostrarTudo = document.getElementById('mostrar-descartados');
const spanToggleEstado = document.getElementById('toggle-filtros-estado');
function atualizarToggleMostrarTudo(){
  // estado.mostrarDescartados == true significa "filtros desligados" (mostra tudo).
  // Verde + "Ligado" é o padrão (filtros ativos); vermelho + "Desligado" ignora os filtros.
  const filtrosLigados = !estado.mostrarDescartados;
  btnMostrarTudo.classList.toggle('on', filtrosLigados);
  btnMostrarTudo.setAttribute('aria-checked', String(filtrosLigados));
  spanToggleEstado.textContent = filtrosLigados ? 'Ligado' : 'Desligado';
}
btnMostrarTudo.addEventListener('click', ()=>{
  estado.mostrarDescartados = !estado.mostrarDescartados;
  atualizarToggleMostrarTudo();
  renderizar();
});

// Alterna entre o objeto resumido padrão e o objeto completo (quando existir no certame).
const btnObjetoCompleto = document.getElementById('mostrar-objeto-completo');
const spanObjetoCompletoEstado = document.getElementById('toggle-objeto-completo-estado');
function atualizarToggleObjetoCompleto(){
  btnObjetoCompleto.classList.toggle('on', estado.mostrarObjetoCompleto);
  btnObjetoCompleto.setAttribute('aria-checked', String(estado.mostrarObjetoCompleto));
  spanObjetoCompletoEstado.textContent = estado.mostrarObjetoCompleto ? 'Ligado' : 'Desligado';
}
btnObjetoCompleto.addEventListener('click', ()=>{
  estado.mostrarObjetoCompleto = !estado.mostrarObjetoCompleto;
  atualizarToggleObjetoCompleto();
  renderizar();
});
document.getElementById('atualizar').addEventListener('click', ()=> carregar());
document.getElementById('copiar').addEventListener('click', async ()=>{
  const visiveis = filtrarDados().filter(c => !descartados.has(c.id));
  const texto = visiveis.map(c =>
    `${formatarData(c.data_sessao)} · ${c.municipio} · ${c.objeto} · ${formatarMoeda(c.valor_estimado)}`
  ).join('\n');
  try{
    await navigator.clipboard.writeText(texto);
    const btn = document.getElementById('copiar');
    const original = btn.textContent;
    btn.textContent = 'Copiado!';
    setTimeout(()=> btn.textContent = original, 1500);
  }catch(e){ /* navegador recusou a cópia automática */ }
});

// Raio de distância
document.getElementById('raio-km').addEventListener('input', e=>{
  const v = parseFloat(e.target.value);
  estado.raioKm = isNaN(v) ? null : v;
  document.querySelectorAll('.raio-quick .chip').forEach(c=>c.classList.remove('active'));
  renderizar();
});
document.querySelectorAll('.raio-quick .chip').forEach(chip=>{
  chip.addEventListener('click', ()=>{
    document.querySelectorAll('.raio-quick .chip').forEach(c=>c.classList.remove('active'));
    chip.classList.add('active');
    estado.raioKm = parseFloat(chip.dataset.km);
    document.getElementById('raio-km').value = chip.dataset.km;
    renderizar();
  });
});
document.getElementById('limpar-raio').addEventListener('click', ()=>{
  estado.raioMunicipio = '';
  estado.raioKm = null;
  atualizarResumoRaioMunicipio();
  renderizarListaRaioMunicipio();
  document.getElementById('raio-km').value = '';
  document.querySelectorAll('.raio-quick .chip').forEach(c=>c.classList.remove('active'));
  renderizar();
});

// ---- Bloco de filtros do processo (UF, Objeto, Órgão, Modalidade, Período) + tags ----

function renderizarTags(){
  const wrap = document.getElementById('tags-ativas');
  wrap.innerHTML = '';
  const tags = [];

  // Objeto, Órgão, Período e Modalidade/Grupo/Tipo de obra não geram tag: o valor fica visível
  // no próprio campo (Objeto/Órgão/Período) ou no resumo do botão (Modalidade/Grupo/Tipo).
  // Só UF (seleção única) e Município (lista) aparecem aqui, e Município usa sua própria lista,
  // não uma tag — então só UF, de fato, sobra como tag.
  estado.ufs.forEach(uf=>{
    tags.push({ label: `UF: ${uf}`, onRemove: ()=>{ estado.ufs.delete(uf); atualizarChipsUf(); renderizarListaMunicipios(); renderizarListaRaioMunicipio(); } });
  });
  estado.municipios.forEach(nome=>{
    tags.push({ label: nome, onRemove: ()=>{ estado.municipios.delete(nome); atualizarResumoMunicipio(); renderizarListaMunicipios(); } });
  });

  if(tags.length === 0){ wrap.classList.remove('show'); return; }
  wrap.classList.add('show');

  tags.forEach(t=>{
    const el = document.createElement('span');
    el.className = 'tag-filtro';
    el.innerHTML = `${t.label} <button class="tag-x" aria-label="Remover">×</button>`;
    el.querySelector('.tag-x').addEventListener('click', ()=>{
      t.onRemove();
      renderizarTags();
      renderizar();
    });
    wrap.appendChild(el);
  });
}

// Objeto, Órgão e Período filtram ao vivo, direto do valor do campo — sem Enter, sem tag,
// sem limpar o campo depois (o valor digitado continua visível, como você pediu).
document.getElementById('f-objeto').addEventListener('input', e=>{
  estado.objeto = e.target.value;
  renderizar();
});
document.getElementById('f-orgao').addEventListener('input', e=>{
  estado.orgao = e.target.value;
  renderizar();
});
document.getElementById('f-periodo-ini').addEventListener('change', e=>{
  estado.periodoIni = e.target.value;
  renderizar();
});
document.getElementById('f-periodo-fim').addEventListener('change', e=>{
  estado.periodoFim = e.target.value;
  renderizar();
});

// Busca de município nacional: lista com caixa de seleção, permite marcar vários sem reabrir
const inputMunicipio = document.getElementById('busca-municipio');
const municipioLista = document.getElementById('municipio-lista');

function criarLinhaMunicipio(m, marcado){
  const row = document.createElement('label');
  row.className = 'municipio-item';
  row.innerHTML = `<input type="checkbox" ${marcado ? 'checked' : ''}> ${m.n} <span class="muni-uf">${m.uf}</span>`;
  row.querySelector('input').addEventListener('change', e=>{
    if(e.target.checked) estado.municipios.add(m.n); else estado.municipios.delete(m.n);
    atualizarResumoMunicipio();
    renderizarTags();
    renderizar();
    renderizarListaMunicipios();
  });
  return row;
}

function renderizarListaMunicipios(){
  const termo = normalizar(inputMunicipio.value);
  municipioLista.innerHTML = '';

  // Se uma UF estiver selecionada, a lista de municípios fica restrita a ela
  const base = estado.ufs.size > 0 ? municipiosLista.filter(m => estado.ufs.has(m.uf)) : municipiosLista;
  const filtrados = (termo ? base.filter(m => normalizar(m.n).includes(termo)) : base)
    .slice()
    .sort((a,b) => a.n.localeCompare(b.n, 'pt-BR'));

  // Linha mestre: marca/desmarca de uma vez todos os municípios visíveis na busca atual
  const todosMarcados = filtrados.length > 0 && filtrados.every(m => estado.municipios.has(m.n));
  const linhaTodos = document.createElement('label');
  linhaTodos.className = 'municipio-item municipio-todos';
  linhaTodos.innerHTML = `<input type="checkbox" ${todosMarcados ? 'checked' : ''}> <strong>Selecionar todos</strong>`;
  linhaTodos.querySelector('input').addEventListener('change', e=>{
    if(e.target.checked) filtrados.forEach(m => estado.municipios.add(m.n));
    else filtrados.forEach(m => estado.municipios.delete(m.n));
    atualizarResumoMunicipio();
    renderizarTags();
    renderizar();
    renderizarListaMunicipios();
  });
  municipioLista.appendChild(linhaTodos);

  // Selecionados primeiro (para ver rápido quem já foi marcado), depois os demais — cada grupo em ordem alfabética
  const selecionados = filtrados.filter(m => estado.municipios.has(m.n));
  const naoSelecionados = filtrados.filter(m => !estado.municipios.has(m.n));

  if(selecionados.length > 0){
    const divisor = document.createElement('div');
    divisor.className = 'municipio-divisor';
    divisor.textContent = `Selecionados (${selecionados.length})`;
    municipioLista.appendChild(divisor);
    selecionados.forEach(m => municipioLista.appendChild(criarLinhaMunicipio(m, true)));
  }
  if(naoSelecionados.length > 0){
    if(selecionados.length > 0){
      const divisor2 = document.createElement('div');
      divisor2.className = 'municipio-divisor';
      divisor2.textContent = 'Todos os municípios';
      municipioLista.appendChild(divisor2);
    }
    naoSelecionados.forEach(m => municipioLista.appendChild(criarLinhaMunicipio(m, false)));
  }
}
function atualizarResumoMunicipio(){
  document.getElementById('municipio-count').textContent = estado.municipios.size > 0 ? `(${estado.municipios.size})` : '';
}
inputMunicipio.addEventListener('input', renderizarListaMunicipios);

// Filtros salvos
function estadoParaFiltro(){
  return {
    ufs: [...estado.ufs],
    objeto: estado.objeto,
    orgao: estado.orgao,
    modalidades: [...estado.modalidades],
    periodoIni: estado.periodoIni,
    periodoFim: estado.periodoFim,
    municipios: [...estado.municipios],
    grupos: [...estado.grupos],
    categorias: [...estado.categorias],
    portais: [...estado.portais],
    raioMunicipio: estado.raioMunicipio,
    raioKm: estado.raioKm,
    ordenarPor: estado.ordenarPor,
    agrupamento: estado.agrupamento,
    mostrarDescartados: estado.mostrarDescartados,
    mostrarObjetoCompleto: estado.mostrarObjetoCompleto
  };
}
function aplicarFiltroSalvo(f){
  // compatível com filtros salvos antigos (campo único "uf"/"modalidade", e "prazo" que não existe mais)
  estado.ufs = new Set(f.ufs || (f.uf ? [f.uf] : []));
  estado.objeto = f.objeto || '';
  estado.orgao = f.orgao || '';
  estado.modalidades = new Set(f.modalidades || (f.modalidade ? [f.modalidade] : []));
  estado.periodoIni = f.periodoIni || '';
  estado.periodoFim = f.periodoFim || '';
  estado.municipios = new Set(f.municipios || []);
  estado.grupos = new Set(f.grupos || []);
  estado.categorias = new Set(f.categorias || f.tipos || []);
  estado.portais = new Set(f.portais || []);
  estado.raioMunicipio = f.raioMunicipio || '';
  estado.raioKm = f.raioKm ?? null;
  estado.ordenarPor = f.ordenarPor || 'data';
  // "distancia" não existe mais como opção de Agrupamento (virou só critério de
  // Ordenar/Proximidade); filtros salvos antes dessa mudança caem para "grupo".
  estado.agrupamento = (f.agrupamento && f.agrupamento !== 'distancia') ? f.agrupamento : 'grupo';
  estado.mostrarDescartados = !!f.mostrarDescartados;
  estado.mostrarObjetoCompleto = !!f.mostrarObjetoCompleto;

  document.getElementById('f-objeto').value = estado.objeto;
  document.getElementById('f-orgao').value = estado.orgao;
  document.getElementById('f-periodo-ini').value = estado.periodoIni;
  document.getElementById('f-periodo-fim').value = estado.periodoFim;
  atualizarChipsUf();
  atualizarChipsGrupo();
  atualizarChipsTipo();
  atualizarChipsModalidade();
  atualizarChipsPortal();
  atualizarResumoRaioMunicipio();
  renderizarListaRaioMunicipio();
  document.getElementById('raio-km').value = estado.raioKm ?? '';
  document.querySelectorAll('.raio-quick .chip').forEach(c=>c.classList.toggle('active', parseFloat(c.dataset.km) === estado.raioKm));
  document.querySelectorAll('#ordenar-chips .chip').forEach(c=>c.classList.toggle('active', c.dataset.ordenar === estado.ordenarPor));
  document.querySelectorAll('#agrupar-chips .chip').forEach(c=>c.classList.toggle('active', c.dataset.agrupar === estado.agrupamento));
  atualizarVisibilidadeRaioPanel();
  atualizarToggleMostrarTudo();
  atualizarToggleObjetoCompleto();

  renderizarTags();
  renderizar();
  renderizarListaMunicipios();
}
function renderizarListaFiltrosSalvos(){
  const wrap = document.getElementById('filtros-salvos-chips');
  const salvos = lerFiltrosSalvos();
  const nomes = Object.keys(salvos).sort((a,b)=>a.localeCompare(b,'pt-BR'));
  wrap.innerHTML = '';
  if(nomes.length === 0){
    wrap.innerHTML = '<div class="filtros-salvos-vazio">Nenhum filtro salvo ainda.</div>';
  } else {
    nomes.forEach(nome=>{
      const row = document.createElement('div');
      row.className = 'filtro-salvo-item';
      row.innerHTML = `<span class="filtro-salvo-nome">${nome}</span><button type="button" class="filtro-salvo-excluir" title="Excluir">×</button>`;
      row.querySelector('.filtro-salvo-nome').addEventListener('click', ()=>{
        aplicarFiltroSalvo(salvos[nome]);
        document.querySelectorAll('.collapse-head.open').forEach(h=>h.classList.remove('open'));
        document.querySelectorAll('.collapse-body.open').forEach(b=>b.classList.remove('open'));
      });
      row.querySelector('.filtro-salvo-excluir').addEventListener('click', (e)=>{
        e.stopPropagation();
        const atuais = lerFiltrosSalvos();
        delete atuais[nome];
        salvarFiltrosSalvos(atuais);
        renderizarListaFiltrosSalvos();
      });
      wrap.appendChild(row);
    });
  }
  document.getElementById('filtros-salvos-count').textContent = nomes.length > 0 ? `(${nomes.length})` : '';
}
document.getElementById('salvar-filtro').addEventListener('click', ()=>{
  const nome = prompt('Nome para este filtro (ex.: "Empresa Costa e Silva"):');
  if(!nome) return;
  const salvos = lerFiltrosSalvos();
  salvos[nome] = estadoParaFiltro();
  salvarFiltrosSalvos(salvos);
  renderizarListaFiltrosSalvos();
});

function filtrarDados(){
  return dados.filter(c=>{
    if(estado.ufs.size > 0 && !estado.ufs.has(c.uf)) return false;
    if(estado.objeto && !normalizar(c.objeto).includes(normalizar(estado.objeto))) return false;
    if(estado.orgao && !normalizar(c.orgao || '').includes(normalizar(estado.orgao))) return false;
    if(estado.modalidades.size > 0 && !estado.modalidades.has(c.modalidade)) return false;
    if(estado.portais.size > 0 && !estado.portais.has(c.portal)) return false;
    if(estado.periodoIni && c.data_sessao < estado.periodoIni) return false;
    if(estado.periodoFim && c.data_sessao > estado.periodoFim) return false;
    if(estado.municipios.size > 0 && !estado.municipios.has(c.municipio)) return false;
    if(estado.grupos.size > 0 && !estado.grupos.has(c.grupo)) return false;
    if(estado.categorias.size > 0 && !estado.categorias.has(c.categoria)) return false;
    if(estado.ordenarPor === 'distancia' && estado.raioMunicipio && estado.raioKm){
      const dist = distanciaAteReferencia(c.municipio);
      if(dist === null || dist > estado.raioKm) return false;
    }
    return true;
  });
}

function renderizarMetricas(filtrados){
  // As métricas refletem o que entraria na lista impressa: sempre sem os descartados,
  // independente do toggle "Filtros" (que só liga/desliga os filtros de busca).
  const incluidos = filtrados.filter(c => !descartados.has(c.id));
  const municipios = new Set(incluidos.map(c=>c.municipio));
  const total = incluidos.reduce((s,c)=> s + c.valor_estimado, 0);
  document.getElementById('metrics').innerHTML = `
    <div class="metric"><div class="value">${incluidos.length}</div><div class="label">certames na lista</div></div>
    <div class="metric"><div class="value">${municipios.size}</div><div class="label">municípios</div></div>
    <div class="metric"><div class="value">${formatarMoeda(total)}</div><div class="label">valor estimado total</div></div>
  `;
}

// Monta as seções da lista de acordo com o Agrupamento escolhido.
// Cada entrada: { titulo (ou null p/ seção sem título), itens }.
function montarSecoes(visiveis, usaDistancia){
  const agrupamento = estado.agrupamento;

  if(agrupamento === 'nenhum'){
    return [{ titulo: null, itens: visiveis }];
  }

  if(agrupamento === 'municipio'){
    const nomes = [...new Set(visiveis.map(c => c.municipio))].sort((a,b)=> a.localeCompare(b, 'pt-BR'));
    return nomes.map(nome => ({ titulo: nome, itens: visiveis.filter(c => c.municipio === nome) }));
  }

  if(agrupamento === 'tipo'){
    const categoriasTodas = GRUPOS_ORDEM.flatMap(g => CATEGORIAS_POR_GRUPO[g] || []);
    return categoriasTodas.map(cat => ({
      titulo: cat,
      itens: visiveis.filter(c => c.categoria === cat)
    }));
  }

  if(agrupamento === 'portal'){
    return PORTAIS_ORDEM.map(portal => ({ titulo: portal, itens: visiveis.filter(c => c.portal === portal) }));
  }

  if(agrupamento === 'prazo'){
    return FAIXAS_PRAZO_ORDEM.map(faixa => ({ titulo: faixa, itens: visiveis.filter(c => faixaPrazo(c.data_sessao) === faixa) }));
  }

  // 'grupo' (padrão)
  return GRUPOS_ORDEM.map(grupo => ({ titulo: grupo, itens: visiveis.filter(c => c.grupo === grupo) }));
}

function renderizar(){
  // "Mostrar tudo" ignora todos os filtros ativos (UF, município, modalidade, objeto, período etc.)
  // e também os certames marcados como descartados.
  const filtrados = estado.mostrarDescartados ? dados.slice() : filtrarDados();
  renderizarMetricas(filtrados);

  // O botão "Incluir na lista impressa" de cada certame só decide o que entra no PDF
  // (ver listaParaRelatorio); ele nunca tira o certame da tela. Por isso a lista
  // exibida aqui nunca filtra por "descartados" — só mostra com a marcação visual.
  const visiveis = filtrados;

  const wrap = document.getElementById('resultados');
  wrap.innerHTML = '';

  if(visiveis.length === 0){
    wrap.innerHTML = '<p class="empty">Nenhum certame encontrado com esses filtros.</p>';
    return;
  }

  const usaDistancia = estado.ordenarPor === 'distancia' && estado.raioMunicipio;
  const ordenarItens = (lista) => {
    if(usaDistancia){
      return lista.sort((a,b)=>{
        const da = distanciaAteReferencia(a.municipio);
        const db = distanciaAteReferencia(b.municipio);
        if(da === null) return 1;
        if(db === null) return -1;
        return da - db;
      });
    }
    return lista.sort((a,b)=> a.data_sessao.localeCompare(b.data_sessao));
  };

  const secoes = montarSecoes(visiveis, usaDistancia);

  if(secoes.length === 1 && secoes[0].aviso){
    wrap.innerHTML = `<p class="empty">${secoes[0].aviso}</p>`;
    return;
  }

  const tituloLista = document.createElement('p');
  tituloLista.className = 'lista-titulo';
  tituloLista.textContent = 'RELAÇÕES DE LICITAÇÕES';
  wrap.appendChild(tituloLista);

  let ordemGlobal = 0; // numeração sequencial do card, contínua ao longo de toda a lista exibida

  secoes.forEach(({ titulo, itens })=>{
    const doGrupo = ordenarItens(itens);
    if(doGrupo.length === 0) return;

    const section = document.createElement('div');
    section.className = 'grupo-section';
    if(titulo){
      section.innerHTML = `<p class="grupo-title">${titulo} <span class="n">(${doGrupo.length})</span></p>`;
    }

    doGrupo.forEach(c=>{
      ordemGlobal++;
      const isDiscarded = descartados.has(c.id);
      const objetoExibido = estado.mostrarObjetoCompleto ? (c.objeto_completo || c.objeto) : c.objeto;
      const distKm = usaDistancia ? distanciaAteReferencia(c.municipio) : null;
      const urlPortal = PORTAL_URLS[c.portal];
      const card = document.createElement('div');
      card.className = 'certame' + (isDiscarded ? ' discarded' : '');
      card.innerHTML = `
        <div class="certame-topo">
          <div class="certame-topo-principal">
            <span class="ordem-badge">Nº ${String(ordemGlobal).padStart(2,'0')}</span>
            ${c.modalidade ? `<span class="certame-modalidade">${c.modalidade}</span>` : ''}
            ${c.numero_processo ? `<span class="sep">·</span><span class="certame-processo">Nº ${c.numero_processo}</span>` : ''}
            ${c.orgao ? `<span class="sep">·</span><span class="certame-orgao">${c.orgao}</span>` : ''}
          </div>
          ${distKm !== null ? `<div class="certame-distancia">Distância de ${estado.raioMunicipio}: ${Math.round(distKm)} km</div>` : ''}
        </div>
        <div class="certame-corpo">
          <div class="certame-quando">
            <div class="certame-data">${formatarDataCompleta(c.data_sessao)}</div>
            ${c.hora_sessao ? `<div class="certame-hora">${c.hora_sessao}h</div>` : ''}
          </div>
          <div class="certame-onde">
            <div class="certame-municipio">${c.municipio}</div>
            ${c.uf ? `<div class="certame-uf">${c.uf}</div>` : ''}
          </div>
          <div class="certame-valor">${formatarMoeda(c.valor_estimado)}</div>
          <div class="certame-objeto">${objetoExibido}</div>
          <div class="certame-acao">
            <button type="button" class="toggle-switch certame-toggle ${isDiscarded ? '' : 'on'}" role="switch" aria-checked="${!isDiscarded}" title="Incluir na lista impressa"></button>
            <button class="action-btn editar${correcoes[c.id] ? ' editado' : ''}" data-id="${c.id}" title="${correcoes[c.id] ? 'Editar informações. (Informações já alteradas)' : 'Editar informações'}">Editar</button>
          </div>
        </div>
        <div class="certame-rodape">
          <div class="certame-local-col">
            <div class="certame-local">
              Local: ${urlPortal ? `<a href="https://${urlPortal}" target="_blank" rel="noopener noreferrer">${urlPortal}</a>` : (c.portal || '—')}
            </div>
            ${c.linkPncp ? `<div class="certame-pncp">Arquivos no PNCP: <a href="${c.linkPncp}" target="_blank" rel="noopener noreferrer">${c.linkPncp}</a></div>` : ''}
          </div>
          <div class="certame-publicado">
            Publicado em: ${c.fontes.map(f=>`<span class="src-tag">${f}</span>`).join('')}
          </div>
        </div>
      `;
      const toggle = card.querySelector('.toggle-switch');
      toggle.innerHTML = '<span class="toggle-knob"></span>';
      toggle.addEventListener('click', ()=>{
        if(isDiscarded) descartados.delete(c.id); else descartados.add(c.id);
        salvarDescartados(descartados);
        renderizar();
      });
      card.querySelector('.action-btn.editar').addEventListener('click', ()=> abrirModalEditar(c));
      section.appendChild(card);
    });
    wrap.appendChild(section);
  });
}

/* ---- editar classificação de um certame (corrige leitura errada do robô) ---- */
let certameEditando = null;
let correcaoRascunho = null;
let correcaoOriginal = null;
let correcaoComitada = null;

function criarChipsSelecaoUnica(containerId, opcoes, valorAtual, onSelect){
  const wrap = document.getElementById(containerId);
  wrap.innerHTML = '';
  opcoes.forEach(opcao=>{
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'chip' + (opcao === valorAtual ? ' active' : '');
    chip.textContent = opcao;
    chip.addEventListener('click', ()=> onSelect(opcao));
    wrap.appendChild(chip);
  });
}
function criarChipsSelecaoMultipla(containerId, opcoes, valoresAtuais, onToggle){
  const wrap = document.getElementById(containerId);
  wrap.innerHTML = '';
  opcoes.forEach(opcao=>{
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'chip' + (valoresAtuais.includes(opcao) ? ' active' : '');
    chip.textContent = opcao;
    chip.addEventListener('click', ()=> onToggle(opcao));
    wrap.appendChild(chip);
  });
}

function renderizarCategoriaDoModal(){
  const opcoes = CATEGORIAS_POR_GRUPO[correcaoRascunho.grupo] || [];
  if(!opcoes.includes(correcaoRascunho.categoria)) correcaoRascunho.categoria = opcoes[0] || '';
  criarChipsSelecaoUnica('editar-categoria-chips', opcoes, correcaoRascunho.categoria, (cat)=>{
    correcaoRascunho.categoria = cat;
    renderizarCategoriaDoModal();
    atualizarBotoesModalEditar();
  });
}

function classificacaoCopia(c){
  return {
    modalidade: c.modalidade,
    portal: c.portal,
    grupo: c.grupo,
    categoria: c.categoria,
    linkPncp: c.linkPncp || ''
  };
}
function classificacaoIgual(a, b){
  if(a.modalidade !== b.modalidade) return false;
  if(a.portal !== b.portal) return false;
  if(a.grupo !== b.grupo) return false;
  if(a.categoria !== b.categoria) return false;
  if(a.linkPncp !== b.linkPncp) return false;
  return true;
}
function atualizarBotoesModalEditar(){
  const salvarHabilitado = !classificacaoIgual(correcaoRascunho, correcaoComitada);
  const resetarHabilitado = !classificacaoIgual(correcaoRascunho, correcaoOriginal);
  document.getElementById('editar-salvar').disabled = !salvarHabilitado;
  document.getElementById('editar-restaurar').disabled = !resetarHabilitado;
}

function renderizarModalEditar(){
  criarChipsSelecaoUnica('editar-modalidade-chips', MODALIDADES_ORDEM, correcaoRascunho.modalidade, (m)=>{
    correcaoRascunho.modalidade = m;
    renderizarModalEditar();
  });
  criarChipsSelecaoUnica('editar-portal-chips', PORTAIS_ORDEM, correcaoRascunho.portal, (p)=>{
    correcaoRascunho.portal = p;
    renderizarModalEditar();
  });
  criarChipsSelecaoUnica('editar-grupo-chips', GRUPOS_ORDEM, correcaoRascunho.grupo, (g)=>{
    correcaoRascunho.grupo = g;
    renderizarModalEditar();
  });
  renderizarCategoriaDoModal();
  atualizarBotoesModalEditar();
}

function abrirModalEditar(c){
  certameEditando = c;
  const original = dadosBrutos.find(d => d.id === c.id) || c;
  correcaoOriginal = classificacaoCopia(original);
  correcaoComitada = classificacaoCopia(c);
  correcaoRascunho = classificacaoCopia(c);
  document.getElementById('editar-link-pncp').value = correcaoRascunho.linkPncp || '';
  document.getElementById('editar-certame-titulo').textContent =
    `${c.municipio}${c.uf ? '/' + c.uf : ''} - ${c.objeto}`;
  document.getElementById('editar-feedback').textContent = '';
  renderizarModalEditar();
  document.getElementById('editar-modal').hidden = false;
}
function fecharModalEditar(){
  document.getElementById('editar-modal').hidden = true;
  certameEditando = null;
  correcaoRascunho = null;
  correcaoOriginal = null;
  correcaoComitada = null;
}
document.getElementById('editar-fechar').addEventListener('click', fecharModalEditar);
document.getElementById('editar-cancelar').addEventListener('click', fecharModalEditar);
document.getElementById('editar-salvar').addEventListener('click', ()=>{
  if(!certameEditando) return;
  correcoes[certameEditando.id] = Object.assign({}, correcaoRascunho);
  salvarCorrecoesStorage(correcoes);
  aplicarCorrecoesEmDados();
  montarChipsTipo();
  atualizarChipsTipo();
  document.getElementById('editar-feedback').textContent = 'Classificação salva.';
  correcaoComitada = classificacaoCopia(correcaoRascunho);
  atualizarBotoesModalEditar();
  renderizar();
  setTimeout(fecharModalEditar, 700);
});
document.getElementById('editar-restaurar').addEventListener('click', ()=>{
  if(!certameEditando) return;
  correcaoRascunho = classificacaoCopia(correcaoOriginal);
  document.getElementById('editar-link-pncp').value = correcaoRascunho.linkPncp || '';
  renderizarModalEditar();
  document.getElementById('editar-feedback').textContent = 'Valores originais restaurados. Clique em Salvar para confirmar.';
});
document.getElementById('editar-link-pncp').addEventListener('input', (e)=>{
  if(!certameEditando) return;
  correcaoRascunho.linkPncp = e.target.value.trim();
  atualizarBotoesModalEditar();
});

carregar();

/* ---------- Gerar lista de licitações em PDF ---------- */
const PRAZO_ALERTA_DIAS = 5; // marca como "perto de vencer" certames com sessão em até 5 dias

function lerMeusDadosPdf(){
  try{
    const chave = window.CC_MEUS_DADOS_KEY || 'cc_meus_dados';
    const salvo = JSON.parse(localStorage.getItem(chave) || 'null');
    if (salvo) return salvo;
  }catch(e){ /* segue com os valores padrão */ }
  return {
    nome:'Edjan de Oliveira Cunha', crea:'161.256.236-1', telefone:'(83) 99869-1191',
    email:'edjan.oliveira@gmail.com',
    endereco:'Rua Dr. Luiz Edir Queiroz Marinho, nº 305, Ed. Plaza Gold Building, apto 603, Bairro Aeroclube, João Pessoa, PB, CEP 58036-435'
  };
}
function lerClientesPdf(){
  try{
    const chave = window.CC_CLIENTES_KEY || 'cc_clientes';
    return JSON.parse(localStorage.getItem(chave) || '[]');
  }catch(e){ return []; }
}
function contatoPrincipalPdf(cliente){
  const contatos = cliente.contatos || [];
  const c = contatos.find(x => x.favorito) || contatos[0];
  return c ? c.valor : '';
}
function diasAteSessao(dataIso){
  const hoje = new Date(); hoje.setHours(0,0,0,0);
  const [y,m,d] = dataIso.split('-').map(Number);
  const sessao = new Date(y, m-1, d);
  return Math.round((sessao - hoje) / 86400000);
}
function listaParaRelatorio(){
  const filtrados = estado.mostrarDescartados ? dados.slice() : filtrarDados();
  // A lista impressa nunca inclui os certames marcados como descartados,
  // independente do toggle "Filtros" (que só liga/desliga os filtros de busca).
  const visiveis = filtrados.filter(c => !descartados.has(c.id));
  const usaRaio = !!(estado.raioMunicipio && estado.raioKm);
  const grupos = [];
  GRUPOS_ORDEM.forEach(grupo=>{
    const doGrupo = visiveis.filter(c => c.grupo === grupo).sort((a,b)=> a.data_sessao.localeCompare(b.data_sessao));
    if (doGrupo.length === 0) return;
    grupos.push({
      grupo,
      itens: doGrupo.map(c=>{
        const dist = usaRaio ? distanciaAteReferencia(c.municipio) : null;
        return {
          certame: c,
          pertoDeVencer: diasAteSessao(c.data_sessao) >= 0 && diasAteSessao(c.data_sessao) <= PRAZO_ALERTA_DIAS,
          dentroDoRaio: dist !== null && dist <= estado.raioKm,
          distancia: dist
        };
      })
    });
  });
  return grupos;
}

function gerarPdfBlob(cliente){
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ unit:'mm', format:'a4' });
  const margem = 15;
  const larguraUtil = 210 - margem * 2;
  let y = margem;

  function novaPaginaSeNecessario(alturaNecessaria){
    if (y + alturaNecessaria > 297 - margem) {
      doc.addPage();
      y = margem;
    }
  }

  const meusDados = lerMeusDadosPdf();

  doc.setFont('helvetica', 'bold'); doc.setFontSize(14);
  doc.text('Relação de licitações', margem, y); y += 8;

  doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(90,90,90);
  doc.text(meusDados.nome || '', margem, y); y += 4.5;
  const linha2 = [meusDados.crea ? 'CREA ' + meusDados.crea : '', meusDados.telefone, meusDados.email].filter(Boolean).join(' · ');
  if (linha2) { doc.text(linha2, margem, y); y += 4.5; }
  if (meusDados.endereco) {
    const enderecoQuebrado = doc.splitTextToSize(meusDados.endereco, larguraUtil);
    doc.text(enderecoQuebrado, margem, y); y += enderecoQuebrado.length * 4.2;
  }
  y += 2;

  doc.setDrawColor(220,220,220); doc.line(margem, y, 210 - margem, y); y += 6;

  if (cliente) {
    doc.setFont('helvetica', 'bold'); doc.setFontSize(10); doc.setTextColor(20,20,20);
    doc.text('Enviado para: ' + cliente.nome, margem, y); y += 5;
    doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(90,90,90);
    const metaCliente = [cliente.documento, contatoPrincipalPdf(cliente)].filter(Boolean).join(' · ');
    if (metaCliente) { doc.text(metaCliente, margem, y); y += 4.5; }
  }
  doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(90,90,90);
  const hoje = new Date();
  doc.text('Data do envio: ' + hoje.toLocaleDateString('pt-BR'), margem, y); y += 8;

  const grupos = listaParaRelatorio();
  if (grupos.length === 0) {
    doc.setFont('helvetica', 'italic'); doc.setFontSize(10);
    doc.text('Nenhum certame encontrado com os filtros atuais.', margem, y);
  }

  let ordemGlobalPdf = 0; // mesma numeração sequencial usada no card da tela

  grupos.forEach(({ grupo, itens })=>{
    novaPaginaSeNecessario(10);
    doc.setFont('helvetica', 'bold'); doc.setFontSize(10.5); doc.setTextColor(0,96,108);
    doc.text(grupo.toUpperCase() + ' (' + itens.length + ')', margem, y); y += 6;

    itens.forEach(({ certame: c, pertoDeVencer, dentroDoRaio, distancia })=>{
      ordemGlobalPdf++;
      // Segue o mesmo toggle "Nome do objeto completo" usado na tela.
      const objetoExibidoPdf = estado.mostrarObjetoCompleto ? (c.objeto_completo || c.objeto) : c.objeto;
      const objetoQuebrado = doc.splitTextToSize(objetoExibidoPdf, larguraUtil - 4);
      const urlPortal = PORTAL_URLS[c.portal];
      const publicadoTexto = (c.fontes || []).join(', ');

      const alturaBloco = 4.4 + 4.6 + objetoQuebrado.length * 4.2 + 4.2 + (c.linkPncp ? 4.2 : 0) + 5;
      novaPaginaSeNecessario(alturaBloco);

      // Linha 1 (cabeçalho): Nº de ordem · modalidade · Nº do processo · órgão (+ badges)
      let xCab = margem;
      const ordemTexto = 'Nº ' + String(ordemGlobalPdf).padStart(2, '0');
      doc.setFont('helvetica', 'bold'); doc.setFontSize(8); doc.setTextColor(20,20,20);
      doc.text(ordemTexto, xCab, y); xCab += doc.getTextWidth(ordemTexto) + 4;

      if (c.modalidade) {
        doc.setFont('helvetica', 'bold'); doc.setFontSize(8); doc.setTextColor(20,20,20);
        doc.text(c.modalidade.toUpperCase(), xCab, y); xCab += doc.getTextWidth(c.modalidade.toUpperCase()) + 4;
      }
      if (c.numero_processo) {
        doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.setTextColor(120,120,120);
        const procTexto = 'Nº ' + c.numero_processo;
        doc.text(procTexto, xCab, y); xCab += doc.getTextWidth(procTexto) + 4;
      }
      if (c.orgao) {
        doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.setTextColor(0,96,108);
        doc.text(c.orgao, xCab, y); xCab += doc.getTextWidth(c.orgao) + 4;
      }
      if (pertoDeVencer) {
        doc.setFont('helvetica', 'bold'); doc.setFontSize(7.5); doc.setTextColor(180,60,0);
        doc.text('PRAZO PRÓXIMO', xCab, y); xCab += doc.getTextWidth('PRAZO PRÓXIMO') + 4;
      }
      if (dentroDoRaio) {
        doc.setFont('helvetica', 'bold'); doc.setFontSize(7.5); doc.setTextColor(0,96,108);
        doc.text('DENTRO DO RAIO' + (distancia !== null ? ' (' + distancia.toFixed(0) + ' km)' : ''), xCab, y);
      }
      y += 4.4;

      // Linha 2: data + hora, município/UF e valor estimado
      const dataTexto = formatarDataCompleta(c.data_sessao);
      doc.setFont('helvetica', 'bold'); doc.setFontSize(9); doc.setTextColor(0,96,108);
      doc.text(dataTexto, margem, y);
      let xLinha2 = margem + doc.getTextWidth(dataTexto) + 3;
      if (c.hora_sessao) {
        doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5); doc.setTextColor(120,120,120);
        const horaTexto = c.hora_sessao + 'h';
        doc.text(horaTexto, xLinha2, y); xLinha2 += doc.getTextWidth(horaTexto) + 5;
      }
      const municipioTexto = c.municipio + (c.uf ? '/' + c.uf : '');
      doc.setFont('helvetica', 'bold'); doc.setFontSize(9); doc.setTextColor(20,20,20);
      doc.text(municipioTexto, xLinha2, y); xLinha2 += doc.getTextWidth(municipioTexto) + 6;
      doc.setFont('helvetica', 'bold'); doc.setFontSize(9); doc.setTextColor(20,20,20);
      doc.text(formatarMoeda(c.valor_estimado), xLinha2, y);
      y += 4.6;

      // Linha(s) 3: objeto (completo ou resumido, conforme o toggle)
      doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(20,20,20);
      doc.text(objetoQuebrado, margem, y);
      y += objetoQuebrado.length * 4.2;

      // Linha 4 (rodapé): Local (link do portal) e Publicado em (fontes)
      let xRodape = margem;
      doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5); doc.setTextColor(120,120,120);
      doc.text('Local: ', xRodape, y); xRodape += doc.getTextWidth('Local: ');
      if (urlPortal) {
        doc.setTextColor(0,96,108);
        doc.textWithLink(urlPortal, xRodape, y, { url: 'https://' + urlPortal });
        xRodape += doc.getTextWidth(urlPortal) + 6;
      } else {
        doc.setTextColor(120,120,120);
        const localTexto = c.portal || '—';
        doc.text(localTexto, xRodape, y); xRodape += doc.getTextWidth(localTexto) + 6;
      }
      if (publicadoTexto) {
        doc.setTextColor(120,120,120);
        doc.text('Publicado em: ' + publicadoTexto, xRodape, y);
      }
      y += 4.2;

      if (c.linkPncp) {
        let xPncp = margem;
        doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5); doc.setTextColor(120,120,120);
        doc.text('Arquivos no PNCP: ', xPncp, y); xPncp += doc.getTextWidth('Arquivos no PNCP: ');
        doc.setTextColor(0,96,108);
        doc.textWithLink(c.linkPncp, xPncp, y, { url: c.linkPncp });
        y += 4.2;
      }

      y += 1.5;
      doc.setDrawColor(235,235,235);
      doc.line(margem, y, 210 - margem, y);
      y += 3;
    });
    y += 3;
  });

  return doc.output('blob');
}

const gerarListaBtn = document.getElementById('gerar-lista-pdf');
const gerarPdfModal = document.getElementById('gerar-pdf-modal');
const gerarPdfFechar = document.getElementById('gerar-pdf-fechar');
const gerarPdfEmpresaSelect = document.getElementById('gerar-pdf-empresa');
const gerarPdfNovoCadastro = document.getElementById('gerar-pdf-novo-cadastro');
const gerarPdfConfirmar = document.getElementById('gerar-pdf-confirmar');
const pdfPreviewModal = document.getElementById('pdf-preview-modal');
const pdfPreviewFechar = document.getElementById('pdf-preview-fechar');
const pdfPreviewFrame = document.getElementById('pdf-preview-frame');
const pdfBaixarBtn = document.getElementById('pdf-baixar');
const pdfCompartilharBtn = document.getElementById('pdf-compartilhar');

let pdfBlobAtual = null;
let pdfUrlAtual = null;

function abrirModalGerarPdf(){
  const clientes = lerClientesPdf();
  const opcaoGenerica = '<option value="">Nenhum (genérico)</option>';
  gerarPdfEmpresaSelect.innerHTML = opcaoGenerica + clientes.map(c => '<option value="' + c.id + '">' + c.nome + '</option>').join('');
  gerarPdfModal.hidden = false;
}
if (gerarListaBtn) gerarListaBtn.addEventListener('click', abrirModalGerarPdf);
if (gerarPdfFechar) gerarPdfFechar.addEventListener('click', ()=>{ gerarPdfModal.hidden = true; });
if (gerarPdfModal) gerarPdfModal.addEventListener('click', (e)=>{ if (e.target === gerarPdfModal) gerarPdfModal.hidden = true; });
const cadastroRapidoModal = document.getElementById('cadastro-rapido-modal');
const cadastroRapidoFechar = document.getElementById('cadastro-rapido-fechar');
const cadastroRapidoNome = document.getElementById('cadastro-rapido-nome');
const cadastroRapidoDocumento = document.getElementById('cadastro-rapido-documento');
const cadastroRapidoContato = document.getElementById('cadastro-rapido-contato');
const cadastroRapidoErro = document.getElementById('cadastro-rapido-erro');
const cadastroRapidoSalvar = document.getElementById('cadastro-rapido-salvar');

function abrirCadastroRapido(){
  gerarPdfModal.hidden = true;
  cadastroRapidoNome.value = '';
  cadastroRapidoDocumento.value = '';
  cadastroRapidoContato.value = '';
  cadastroRapidoErro.hidden = true;
  cadastroRapidoErro.textContent = '';
  cadastroRapidoModal.hidden = false;
  cadastroRapidoNome.focus();
}
function voltarParaGerarPdf(clienteIdParaSelecionar){
  cadastroRapidoModal.hidden = true;
  abrirModalGerarPdf();
  if (clienteIdParaSelecionar) gerarPdfEmpresaSelect.value = String(clienteIdParaSelecionar);
}
if (gerarPdfNovoCadastro) gerarPdfNovoCadastro.addEventListener('click', abrirCadastroRapido);
if (cadastroRapidoFechar) cadastroRapidoFechar.addEventListener('click', ()=> voltarParaGerarPdf());
if (cadastroRapidoModal) cadastroRapidoModal.addEventListener('click', (e)=>{ if (e.target === cadastroRapidoModal) voltarParaGerarPdf(); });
if (cadastroRapidoSalvar) cadastroRapidoSalvar.addEventListener('click', ()=>{
  const dados = {
    nome: cadastroRapidoNome.value,
    documento: cadastroRapidoDocumento.value,
    contato: cadastroRapidoContato.value
  };
  if (typeof window.CC_SALVAR_CLIENTE_RAPIDO !== 'function') return;
  const resultado = window.CC_SALVAR_CLIENTE_RAPIDO(dados);
  if (resultado.erro) {
    cadastroRapidoErro.textContent = resultado.mensagem;
    cadastroRapidoErro.hidden = false;
    return;
  }
  voltarParaGerarPdf(resultado.cliente.id);
});

if (gerarPdfConfirmar) {
  gerarPdfConfirmar.addEventListener('click', ()=>{
    const clientes = lerClientesPdf();
    const clienteId = gerarPdfEmpresaSelect.value;
    const cliente = clientes.find(c => String(c.id) === String(clienteId)) || null;

    pdfBlobAtual = gerarPdfBlob(cliente);
    if (pdfUrlAtual) URL.revokeObjectURL(pdfUrlAtual);
    pdfUrlAtual = URL.createObjectURL(pdfBlobAtual);
    pdfPreviewFrame.src = pdfUrlAtual;

    const arquivo = new File([pdfBlobAtual], 'lista-de-licitacoes.pdf', { type: 'application/pdf' });
    if (navigator.canShare && navigator.canShare({ files: [arquivo] })) {
      pdfCompartilharBtn.hidden = false;
      pdfCompartilharBtn.onclick = ()=>{
        navigator.share({ files: [arquivo], title: 'Relação de licitações' }).catch(()=>{});
      };
    } else {
      pdfCompartilharBtn.hidden = true;
    }

    gerarPdfModal.hidden = true;
    pdfPreviewModal.hidden = false;
  });
}

if (pdfBaixarBtn) {
  pdfBaixarBtn.addEventListener('click', ()=>{
    if (!pdfUrlAtual) return;
    const a = document.createElement('a');
    a.href = pdfUrlAtual;
    a.download = 'lista-de-licitacoes.pdf';
    a.click();
  });
}
if (pdfPreviewFechar) pdfPreviewFechar.addEventListener('click', ()=>{ pdfPreviewModal.hidden = true; });
if (pdfPreviewModal) pdfPreviewModal.addEventListener('click', (e)=>{ if (e.target === pdfPreviewModal) pdfPreviewModal.hidden = true; });

})();
