# Design system — Doceria Divina

A loja mantém HTML, CSS e JavaScript puros. `front/tokens.css` concentra as decisões visuais; `front/style.css` aplica os componentes. O build estático também copia os tokens, sem dependências de interface em tempo de execução.

## Identidade e tokens

A referência de temas é o preset [Elegant Luxury do tweakcn](https://tweakcn.com/r/themes/elegant-luxury.json), adaptado à identidade vinho e creme já existente. As fontes originais foram preservadas: Playfair Display nos títulos e DM Sans na interface. Os tokens do preset que não têm uso nesta loja não foram importados.

| Papel | Token | Uso |
| --- | --- | --- |
| Página e cards | `--surface` | Creme claro, fotos e conteúdo |
| Seções suaves | `--surface-soft` | Hero, história e mensagens |
| Texto | `--foreground`, `--text-secondary`, `--text-muted` | Hierarquia de leitura |
| Marca e ações | `--accent`, `--accent-hover`, `--accent-strong` | Vinho, com estado selecionado também indicado por texto/borda |
| Detalhes | `--highlight`, `--highlight-foreground` | Caramelo nas estrelas e selos |
| Confirmação | `--success`, `--success-soft` | Ícone e rótulo “Adicionado” |
| Formulários e foco | `--input-border`, `--focus-ring` | Limites e foco visíveis |

Os componentes consomem tokens semânticos, não os valores primitivos. A escala de espaçamento parte de 4 px. Controles usam raio de 12 px; a moldura do card deriva do raio da foto, do padding e da borda. Sombras pequenas separam cards; a sombra maior indica elevação do carrinho.

## Tipografia e interação

- Corpo em 16 px, descrições e controles em 14 px, detalhes em 12 px. Inputs permanecem em 16 px para evitar zoom involuntário no iOS.
- Preços e quantidades usam números tabulares. Títulos e descrições podem quebrar linha, sem truncar conteúdo necessário.
- Botões de quantidade, fechar e filtros têm área de toque de pelo menos 44 px. Cards mostram foto, nome, descrição, preço e CTA explícito.
- Em até 540 px, os produtos ficam em uma coluna para preservar imagem, leitura e botões. Entre esse ponto e 800 px são duas colunas; acima disso, três.
- Categorias quebram linha no celular. A navegação continua disponível e a altura real do cabeçalho alimenta o deslocamento de âncoras.
- Carregamento do catálogo e do pedido são anunciados. O envio bloqueia alterações duplicadas. Erros ficam visíveis junto ao checkout; a sacola é preservada.
- Tab/Shift+Tab e Escape operam o carrinho. O foco retorna ao acionador e permanece no controle de quantidade após atualizar um item.

## Movimento

| Interação | Tratamento |
| --- | --- |
| Pressionar botão | Escala 0,96 em 150 ms, apenas se habilitado |
| Card com mouse | Elevação de 3 px e foto em escala 1,025 |
| Abrir/fechar carrinho | Transform e opacity, 400/220 ms, curva `cubic-bezier(.2, 0, 0, 1)` |
| Adicionar produto | Rótulo e ícone de confirmação; deslocamento de 3 px no ícone da sacola por 250 ms |
| Toast | Transform e opacity em 200 ms; sucesso pode ser dispensado automaticamente, erros persistem |
| Busca e filtros | Conteúdo muda imediatamente, sem animação por tecla ou reaparecimento em cascata |

Hover se aplica apenas a dispositivos com essa capacidade. Em `prefers-reduced-motion: reduce`, deslocamentos e escalas são removidos; há apenas fades curtos e feedback estático. Animações não alteram largura, altura, margens, sombras ou filtros.

## Verificar

```bash
npm ci --prefix scripts --ignore-scripts
node scripts/build_frontend.mjs
python scripts/check_interface.py --capture
python scripts/test_frontend.py
python scripts/check_demo.py
```

No Windows, `check_interface.py` e `check_demo.py` aceitam `--browser msedge`. Para os testes de frontend, use `PLAYWRIGHT_CHANNEL=msedge` no ambiente. O auditor axe-core é ferramenta de desenvolvimento e não entra em `dist/`.

As instruções aplicadas foram instaladas no ambiente do agente: `ui-themes`, `better-interface`, `better-motion` e os domínios auxiliares da revisão. As fontes são [aussiegingersnap/cursor-skills](https://github.com/aussiegingersnap/cursor-skills/tree/main/skills/ui-themes) e [jakubkrehel/skills](https://github.com/jakubkrehel/skills).
