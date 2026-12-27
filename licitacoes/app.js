const GRUPOS_ORDEM = [
  "Pavimentação e/ou Drenagem",
  "Construções Diversas",
  "Obras Mistas",
  "Outras Obras",
  "Observação"
];

const DISCARD_KEY = "licitacoes_descartados";

let dados = [];
let estado = {
  busca: "",
  grupos: new Set(),
  prazo: "todos",
  mostrarDescartados: false
};

function lerDescartados(){
  try{ return new Set(JSON.parse(localStorage.getItem(DISCARD_KEY) || "[]")); }
  catch(e){ return new Set(); }
}
function salvarDescartados(set){
  try{ localStorage.setItem(DISCARD_KEY, JSON.stringify([...set])); }
  catch(e){ /* ambiente sem localStorage: segue sem persistir */ }
}
let descartados = lerDescartados();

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

async function carregar(){
  try{
    const resp = await fetch('../data/certames.json', { cache: 'no-store' });
    const json = await resp.json();
    dados = json.certames || [];
    document.getElementById('footer-updated').textContent =
      new Date(json.last_updated).toLocaleString('pt-BR');
    const banner = document.getElementById('data-banner');
    if(json.source === 'exemplo'){
      banner.textContent = 'Dados de exemplo — a busca automática ainda não está ligada.';
      banner.classList.add('show');
    }
  }catch(e){
    document.getElementById('resultados').innerHTML =
      '<p class="empty">Não consegui carregar os dados agora. Tente recarregar a página.</p>';
    return;
  }
  montarChipsGrupo();
  renderizar();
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
document.getElementById('mostrar-descartados').addEventListener('change', e=>{
  estado.mostrarDescartados = e.target.checked;
  renderizar();
});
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

function filtrarDados(){
  return dados.filter(c=>{
    if(estado.busca && !c.municipio.toLowerCase().includes(estado.busca)) return false;
    if(estado.grupos.size > 0 && !estado.grupos.has(c.grupo)) return false;
    if(estado.prazo !== 'todos'){
      const dias = diasAteSessao(c.data_sessao);
      if(estado.prazo === '7' && !(dias <= 7)) return false;
      if(estado.prazo === '21' && !(dias > 7 && dias <= 21)) return false;
      if(estado.prazo === 'mais' && !(dias > 21)) return false;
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

  GRUPOS_ORDEM.forEach(grupo=>{
    const doGrupo = visiveis
      .filter(c => c.grupo === grupo)
      .sort((a,b)=> a.data_sessao.localeCompare(b.data_sessao));
    if(doGrupo.length === 0) return;

    const section = document.createElement('div');
    section.className = 'grupo-section';
    section.innerHTML = `<p class="grupo-title">${grupo} <span class="n">(${doGrupo.length})</span></p>`;

    doGrupo.forEach(c=>{
      const isDiscarded = descartados.has(c.id);
      const card = document.createElement('div');
      card.className = 'certame' + (isDiscarded ? ' discarded' : '');
      card.innerHTML = `
        <div class="date">${formatarData(c.data_sessao)}</div>
        <div class="body">
          <div class="mun">${c.municipio}</div>
          <div class="obj">${c.objeto}</div>
          <div class="meta">
            <span class="valor">${formatarMoeda(c.valor_estimado)}</span>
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
