# Revisão da interface

## Escopo e cobertura

Fluxo revisado: página inicial → catálogo → categorias/busca → sacola vazia/cheia → alterações de quantidade → envio/erro/confirmação. A demonstração estática foi verificada separadamente, com checkout desativado. Stack: HTML, CSS e JavaScript puros; sem alteração das rotas da API ou das regras de preço. A revisão aplica `better-interface` e seus sete domínios, com implementação autorizada pelo usuário.

O projeto já tinha README e verificações de API/navegador. Não foram encontrados AGENTS.md, CONTRIBUTING.md ou convenções de design adicionais no repositório. Os tokens e estados agora estão documentados em [design-system.md](design-system.md).

| Domínio | Evidência inspecionada | Resultado |
| --- | --- | --- |
| Acessibilidade | `front/index.html`; foco e teclado em `front/javascript.js`; axe-core no catálogo, sacola e estado vazio | Sem achados acionáveis nos checks executados |
| Layout | `front/style.css`; 320, 390, 768, 1024, 1440 e 1920 px; texto em 200%; área útil 640×450; espelhamento RTL | Sem overflow horizontal nos cenários verificados |
| Escrita | Labels, toasts, erro inline, confirmação e aviso de demonstração | Ações explícitas, recuperação disponível e avaliações identificadas como ilustrativas |
| Tipografia | `front/tokens.css`; imagens renderizadas em desktop/mobile; tamanhos, quebras e fontes carregadas | Escala consistente, inputs em 16 px e números tabulares |
| Cores | axe-core e cálculo WCAG dos estilos computados em `scripts/check_interface.py` | Pares examinados acima dos limites aplicáveis |
| UI | Cards, inputs, filtros, CTA, botões de quantidade, sacola e estados enabled/disabled/loading | Tokens compartilhados e estados distinguíveis |
| Movimento | Transições CSS, feedback de adição e rolagem JS; movimento reduzido; drawer pausado a 0,1× e revertido no meio | Apenas transform/opacity animados; feedback estático preservado |

## Achados

Nenhum achado acionável remanescente nas verificações executadas. Foram corrigidos durante a revisão os rótulos ARIA em elementos genéricos, o foco perdido em atualizações do carrinho/filtros, a ausência de preferência de movimento reduzido e os estados pequenos/pouco explícitos dos controles.

## Verificação

- `node --check front/javascript.js`: sintaxe válida.
- `python scripts/test_frontend.py`: 13 cenários de regressão no navegador, incluindo preços/subtotais, persistência, limites, erros, confirmação, teclado e estados de carregamento.
- `node scripts/build_frontend.mjs` e `python scripts/check_demo.py --browser msedge`: artefato estático funcional, sem chamadas à API.
- `python scripts/check_interface.py --browser msedge --capture`: reflow, imagens carregadas, filtros, sacola, axe-core e contraste. Símbolos que o axe marca como contraste inconclusivo são medidos a partir dos estilos computados sobre superfícies sólidas.
- Exemplos medidos no desktop: CTA de adicionar 9,72:1; descrição do produto 8,09:1; texto do hero 7,51:1; texto secundário de avaliação 5,34:1; estrelas 5,28:1.
- Capturas inspecionadas: `preview-desktop.png`, `preview-mobile.png` e `preview-cart.png`.
- Movimento: transição do drawer pausada no meio com playbackRate 0,1 e revertida; preferência reduzida verificada separadamente.

**Não verificado:** leitura completa com NVDA/VoiceOver, Safari real e zoom nativo do navegador. A ampliação de texto em 200% e o viewport equivalente ao reflow foram testados; isso não substitui esses testes manuais. As verificações automatizadas não constituem certificação integral de WCAG.

## Veredito

Approve para o escopo e os checks acima, sem falhas HIGH confirmadas pendentes. As limitações de verificação manual estão explicitadas acima.
