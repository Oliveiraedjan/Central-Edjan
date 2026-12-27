# Central Edjan Cunha

Central de ferramentas profissionais de Edjan de Oliveira Cunha, engenheiro civil autônomo em João Pessoa/PB.

Site estático hospedado no GitHub Pages, sem dependência do Muse ou de qualquer IA rodando em tempo real para funcionar no dia a dia.

## Estrutura

- `index.html` — página inicial com os menus (Licitações, Execução de Obras, Custos, Documentos)
- `licitacoes/` — módulo "Relação de licitações", lê os dados de `data/certames.json`
- `data/certames.json` — dados exibidos no módulo de licitações. Por enquanto com dados de exemplo; a automação de busca ainda será adicionada.
- `assets/` — estilo e script compartilhados entre as páginas

## Próximos passos

- Script de busca automática dos certames (TCE-PB, PNCP, Diário da FAMUP) com classificação por regras fixas, não por julgamento de IA
- Automação via GitHub Actions para rodar esse script periodicamente e atualizar `data/certames.json` sozinha
