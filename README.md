# Central Edjan Cunha

Central de ferramentas profissionais de Edjan de Oliveira Cunha, engenheiro civil autônomo em João Pessoa/PB.

Site estático hospedado no GitHub Pages, sem dependência do Muse ou de qualquer IA rodando em tempo real para funcionar no dia a dia.

## Estrutura

- `index.html` — página inicial com os menus (Licitações, Execução de Obras, Custos, Documentos)
- `licitacoes/` — módulo "Relação de licitações", lê os dados de `data/certames.json`
- `data/certames.json` — dados exibidos no módulo de licitações. Por enquanto com dados de exemplo; a automação de busca ainda será adicionada.
- `assets/` — estilo e script compartilhados entre as páginas

## Cache dos arquivos estáticos

O GitHub Pages serve HTML, CSS e JS com `cache-control: max-age=600` (10 minutos). Por isso, todo `<link>`/`<script>` local (não os de fontes do Google) carrega com `?v=AAAAMMDDHHmm` no final. A cada deploy que mude `assets/*.css`, `assets/*.js`, `licitacoes/style.css` ou `licitacoes/app.js`, atualizar esse `?v=` nas páginas que os referenciam, para o navegador do usuário não ficar com um arquivo antigo em cache enquanto o HTML novo já carregou (isso já causou uma tela quebrada uma vez).

## Próximos passos

- Script de busca automática dos certames (TCE-PB, PNCP, Diário da FAMUP) com classificação por regras fixas, não por julgamento de IA
- Automação via GitHub Actions para rodar esse script periodicamente e atualizar `data/certames.json` sozinha
