const GRUPOS_ORDEM = [
  "Pavimentação e/ou Drenagem",
  "Construções Diversas",
  "Obras Mistas",
  "Outras Obras",
  "Observação"
];

const TIPOS_OBRA_ORDEM = [
  "Pavimentação",
  "Drenagem",
  "Saneamento",
  "Edificação Escolar",
  "Edificação de Saúde",
  "Praça e Urbanização",
  "Obra de Arte Especial (Ponte)",
  "Serviços de Manutenção",
  "Outras Edificações"
];

const DISCARD_KEY = "licitacoes_descartados";
const FILTROS_SALVOS_KEY = "licitacoes_filtros_salvos";

let dados = [];
let municipiosCoords = new Map(); // nome normalizado -> {lat, lon}

let estado = {
  busca: "",
  grupos: new Set(),
  tipos: new Set(),
  prazo: "todos",
  raioMunicipio: "",
  raioKm: null,
  ordenarPor: "data",
  mostrarDescartados: false
};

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
function diasAteSessao(iso){
  const hoje = new Date(); hoje.setHours(0,0,0,0);
  const alvo = new Date(iso + 'T00:00:00');
  return Math.round((alvo - hoje) / 86400000);
}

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
      fetch('../data/certames.json', { cache: 'no-store' }),
      municipiosCoords.size === 0 ? fetch('../data/municipios-pb.json', { cache: 'no-store' }) : Promise.resolve(null)
    ]);
    const json = await respCertames.json();
    dados = json.certames || [];

    if(respMunicipios){
      const jsonMun = await respMunicipios.json();
      (jsonMun.municipios || []).forEach(m=>{
        municipiosCoords.set(normalizar(m.nome), { lat: m.lat, lon: m.lon });
      });
      montarSelectMunicipios(jsonMun.municipios || []);
    }

    const dataFormatada = new Date(json.last_updated).toLocaleString('pt-BR');
    document.getElementById('top-updated').textContent = dataFormatada;
    const banner = document.getElementById('data-banner');
    if(json.source === 'exemplo'){
      banner.textContent = 'Dados de exemplo — a busca automática ainda não está ligada.';
      banner.classList.add('show');
    } else {
      banner.classList.remove('show');
    }
  }catch(e){
    document.getElementById('resultados').innerHTML =
      '<p class="empty">Não consegui carregar os dados agora. Tente recarregar a página.</p>';
    btn.disabled = false;
    btn.innerHTML = original;
    return;
  }
  montarChipsGrupo();
  montarChipsTipo();
  carregarFiltrosSalvosSelect();
  renderizar();
  btn.disabled = false;
  btn.innerHTML = original;
}

function montarSelectMunicipios(lista){
  const sel = document.getElementById('raio-municipio');
  const atual = sel.value;
  sel.innerHTML = '<option value="">Município de referência…</option>';
  lista.slice().sort((a,b)=> a.nome.localeCompare(b.nome, 'pt-BR')).forEach(m=>{
    const opt = document.createElement('option');
    opt.value = m.nome;
    opt.textContent = m.nome;
    sel.appendChild(opt);
  });
  if(atual) sel.value = atual;
}

function montarChipsGrupo(){
  const wrap = document.getElementById('grupo-chips');
  wrap.innerHTML = '';
  const todos = document.createElement('button');
  todos.className = 'chip active';
  todos.textContent = 'Todos os grupos';
  todos.onclick = () => { estado.grupos.clear(); atualizarChipsGrupo(); renderizar(); };
  wrap.appendChild(todos);
  GRUPOS_ORDEM.forEach(g=>{
    const chip = document.createElement('button');
    chip.className = 'chip';
    chip.textContent = g;
    chip.dataset.grupo = g;
    chip.onclick = () => {
      if(estado.grupos.has(g)) estado.grupos.delete(g); else estado.grupos.add(g);
      atualizarChipsGrupo(); renderizar();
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
}

function montarChipsTipo(){
  const wrap = document.getElementById('tipo-chips');
  wrap.innerHTML = '';
  const todos = document.createElement('button');
  todos.className = 'chip active';
  todos.textContent = 'Todos os tipos';
  todos.onclick = () => { estado.tipos.clear(); atualizarChipsTipo(); renderizar(); };
  wrap.appendChild(todos);
  TIPOS_OBRA_ORDEM.forEach(t=>{
    const chip = document.createElement('button');
    chip.className = 'chip';
    chip.textContent = t;
    chip.dataset.tipo = t;
    chip.onclick = () => {
      if(estado.tipos.has(t)) estado.tipos.delete(t); else estado.tipos.add(t);
      atualizarChipsTipo(); renderizar();
    };
    wrap.appendChild(chip);
  });
}
function atualizarChipsTipo(){
  const wrap = document.getElementById('tipo-chips');
  [...wrap.children].forEach(chip=>{
    if(!chip.dataset.tipo){ chip.classList.toggle('active', estado.tipos.size === 0); }
    else{ chip.classList.toggle('active', estado.tipos.has(chip.dataset.tipo)); }
  });
}

function atualizarToggleOrdenarDistancia(){
  const btnDist = document.getElementById('ordenar-distancia');
  const ativo = !!(estado.raioMunicipio && estado.raioKm);
  btnDist.disabled = !ativo;
  if(!ativo && estado.ordenarPor === 'distancia'){
    estado.ordenarPor = 'data';
    document.querySelectorAll('#ordenar-chips .chip').forEach(c=>c.classList.remove('active'));
    document.querySelector('#ordenar-chips [data-ordenar="data"]').classList.add('active');
  }
}

document.getElementById('busca-municipio').addEventListener('input', e=>{
  estado.busca = e.target.value.trim().toLowerCase();
  renderizar();
});
document.querySelectorAll('#prazo-chips .chip').forEach(chip=>{
  chip.addEventListener('click', ()=>{
    document.querySelectorAll('#prazo-chips .chip').forEach(c=>c.classList.remove('active'));
    chip.classList.add('active');
    estado.prazo = chip.dataset.prazo;
    renderizar();
  });
});
document.querySelectorAll('#ordenar-chips .chip').forEach(chip=>{
  chip.addEventListener('click', ()=>{
    if(chip.disabled) return;
    document.querySelectorAll('#ordenar-chips .chip').forEach(c=>c.classList.remove('active'));
    chip.classList.add('active');
    estado.ordenarPor = chip.dataset.ordenar;
    renderizar();
  });
});
document.getElementById('mostrar-descartados').addEventListener('change', e=>{
  estado.mostrarDescartados = e.target.checked;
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
document.getElementById('raio-municipio').addEventListener('change', e=>{
  estado.raioMunicipio = e.target.value;
  atualizarToggleOrdenarDistancia();
  renderizar();
});
document.getElementById('raio-km').addEventListener('input', e=>{
  const v = parseFloat(e.target.value);
  estado.raioKm = isNaN(v) ? null : v;
  document.querySelectorAll('.raio-quick .chip').forEach(c=>c.classList.remove('active'));
  atualizarToggleOrdenarDistancia();
  renderizar();
});
document.querySelectorAll('.raio-quick .chip').forEach(chip=>{
  chip.addEventListener('click', ()=>{
    document.querySelectorAll('.raio-quick .chip').forEach(c=>c.classList.remove('active'));
    chip.classList.add('active');
    estado.raioKm = parseFloat(chip.dataset.km);
    document.getElementById('raio-km').value = chip.dataset.km;
    atualizarToggleOrdenarDistancia();
    renderizar();
  });
});
document.getElementById('limpar-raio').addEventListener('click', ()=>{
  estado.raioMunicipio = '';
  estado.raioKm = null;
  document.getElementById('raio-municipio').value = '';
  document.getElementById('raio-km').value = '';
  document.querySelectorAll('.raio-quick .chip').forEach(c=>c.classList.remove('active'));
  atualizarToggleOrdenarDistancia();
  renderizar();
});

// Filtros salvos
function estadoParaFiltro(){
  return {
    busca: estado.busca,
    grupos: [...estado.grupos],
    tipos: [...estado.tipos],
    prazo: estado.prazo,
    raioMunicipio: estado.raioMunicipio,
    raioKm: estado.raioKm,
    ordenarPor: estado.ordenarPor,
    mostrarDescartados: estado.mostrarDescartados
  };
}
function aplicarFiltroSalvo(f){
  estado.busca = f.busca || '';
  estado.grupos = new Set(f.grupos || []);
  estado.tipos = new Set(f.tipos || []);
  estado.prazo = f.prazo || 'todos';
  estado.raioMunicipio = f.raioMunicipio || '';
  estado.raioKm = f.raioKm ?? null;
  estado.ordenarPor = f.ordenarPor || 'data';
  estado.mostrarDescartados = !!f.mostrarDescartados;

  document.getElementById('busca-municipio').value = estado.busca;
  atualizarChipsGrupo();
  atualizarChipsTipo();
  document.querySelectorAll('#prazo-chips .chip').forEach(c=>c.classList.toggle('active', c.dataset.prazo === estado.prazo));
  document.getElementById('raio-municipio').value = estado.raioMunicipio;
  document.getElementById('raio-km').value = estado.raioKm ?? '';
  document.querySelectorAll('.raio-quick .chip').forEach(c=>c.classList.toggle('active', parseFloat(c.dataset.km) === estado.raioKm));
  atualizarToggleOrdenarDistancia();
  document.querySelectorAll('#ordenar-chips .chip').forEach(c=>c.classList.toggle('active', c.dataset.ordenar === estado.ordenarPor));
  document.getElementById('mostrar-descartados').checked = estado.mostrarDescartados;

  renderizar();
}
function carregarFiltrosSalvosSelect(){
  const sel = document.getElementById('filtros-salvos');
  const salvos = lerFiltrosSalvos();
  sel.innerHTML = '<option value="">Filtros salvos…</option>';
  Object.keys(salvos).sort((a,b)=>a.localeCompare(b,'pt-BR')).forEach(nome=>{
    const opt = document.createElement('option');
    opt.value = nome;
    opt.textContent = nome;
    sel.appendChild(opt);
  });
}
document.getElementById('filtros-salvos').addEventListener('change', e=>{
  const nome = e.target.value;
  document.getElementById('excluir-filtro').disabled = !nome;
  if(!nome) return;
  const salvos = lerFiltrosSalvos();
  if(salvos[nome]) aplicarFiltroSalvo(salvos[nome]);
});
document.getElementById('salvar-filtro').addEventListener('click', ()=>{
  const nome = prompt('Nome para este filtro (ex.: "Empresa Costa e Silva"):');
  if(!nome) return;
  const salvos = lerFiltrosSalvos();
  salvos[nome] = estadoParaFiltro();
  salvarFiltrosSalvos(salvos);
  carregarFiltrosSalvosSelect();
  document.getElementById('filtros-salvos').value = nome;
  document.getElementById('excluir-filtro').disabled = false;
});
document.getElementById('excluir-filtro').addEventListener('click', ()=>{
  const sel = document.getElementById('filtros-salvos');
  const nome = sel.value;
  if(!nome) return;
  if(!confirm(`Excluir o filtro salvo "${nome}"?`)) return;
  const salvos = lerFiltrosSalvos();
  delete salvos[nome];
  salvarFiltrosSalvos(salvos);
  carregarFiltrosSalvosSelect();
  document.getElementById('excluir-filtro').disabled = true;
});

function filtrarDados(){
  return dados.filter(c=>{
    if(estado.busca && !c.municipio.toLowerCase().includes(estado.busca)) return false;
    if(estado.grupos.size > 0 && !estado.grupos.has(c.grupo)) return false;
    if(estado.tipos.size > 0 && !estado.tipos.has(c.tipo_obra)) return false;
    if(estado.prazo !== 'todos'){
      const dias = diasAteSessao(c.data_sessao);
      if(estado.prazo === '7' && !(dias <= 7)) return false;
      if(estado.prazo === '21' && !(dias > 7 && dias <= 21)) return false;
      if(estado.prazo === 'mais' && !(dias > 21)) return false;
    }
    if(estado.raioMunicipio && estado.raioKm){
      const dist = distanciaAteReferencia(c.municipio);
      if(dist === null || dist > estado.raioKm) return false;
    }
    return true;
  });
}

function renderizarMetricas(filtrados){
  const incluidos = filtrados.filter(c => !descartados.has(c.id));
  const municipios = new Set(incluidos.map(c=>c.municipio));
  const vencem7 = incluidos.filter(c => diasAteSessao(c.data_sessao) <= 7).length;
  const total = incluidos.reduce((s,c)=> s + c.valor_estimado, 0);
  document.getElementById('metrics').innerHTML = `
    <div class="metric"><div class="value">${incluidos.length}</div><div class="label">certames na lista</div></div>
    <div class="metric"><div class="value">${vencem7}</div><div class="label">vencem em 7 dias</div></div>
    <div class="metric"><div class="value">${municipios.size}</div><div class="label">municípios</div></div>
    <div class="metric"><div class="value">${formatarMoeda(total)}</div><div class="label">valor estimado total</div></div>
  `;
}

function renderizar(){
  const filtrados = filtrarDados();
  renderizarMetricas(filtrados);

  const visiveis = estado.mostrarDescartados
    ? filtrados
    : filtrados.filter(c => !descartados.has(c.id));

  const wrap = document.getElementById('resultados');
  wrap.innerHTML = '';

  if(visiveis.length === 0){
    wrap.innerHTML = '<p class="empty">Nenhum certame encontrado com esses filtros.</p>';
    return;
  }

  const ordenarItens = (lista) => {
    if(estado.ordenarPor === 'distancia' && estado.raioMunicipio){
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

  GRUPOS_ORDEM.forEach(grupo=>{
    const doGrupo = ordenarItens(visiveis.filter(c => c.grupo === grupo));
    if(doGrupo.length === 0) return;

    const section = document.createElement('div');
    section.className = 'grupo-section';
    section.innerHTML = `<p class="grupo-title">${grupo} <span class="n">(${doGrupo.length})</span></p>`;

    doGrupo.forEach(c=>{
      const isDiscarded = descartados.has(c.id);
      const dist = (estado.ordenarPor === 'distancia' && estado.raioMunicipio) ? distanciaAteReferencia(c.municipio) : null;
      const card = document.createElement('div');
      card.className = 'certame' + (isDiscarded ? ' discarded' : '');
      card.innerHTML = `
        <div class="date">${formatarData(c.data_sessao)}</div>
        <div class="body">
          <div class="mun">${c.municipio}${dist !== null ? ` <span class="dist">· ${dist.toFixed(0)} km</span>` : ''}</div>
          <div class="obj">${c.objeto}</div>
          <div class="meta">
            <span class="valor">${formatarMoeda(c.valor_estimado)}</span>
            ${c.tipo_obra ? `<span class="src-tag tipo-tag">${c.tipo_obra}</span>` : ''}
            ${c.fontes.map(f=>`<span class="src-tag">${f}</span>`).join('')}
          </div>
        </div>
        <div class="actions">
          ${isDiscarded
            ? '<button class="action-btn include">Incluir</button>'
            : '<button class="action-btn discard">Descartar</button>'}
        </div>
      `;
      const btn = card.querySelector('.action-btn');
      btn.addEventListener('click', ()=>{
        if(isDiscarded) descartados.delete(c.id); else descartados.add(c.id);
        salvarDescartados(descartados);
        renderizar();
      });
      section.appendChild(card);
    });
    wrap.appendChild(section);
  });
}

carregar();
