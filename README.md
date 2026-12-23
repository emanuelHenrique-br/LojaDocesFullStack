# Doceria Divina — loja full-stack

[![Loja CI](https://github.com/emanuelHenrique-br/LojaDocesFullStack/actions/workflows/ci.yml/badge.svg)](https://github.com/emanuelHenrique-br/LojaDocesFullStack/actions/workflows/ci.yml)

**[Abrir demonstração na Vercel](https://doceria-divina-emanuel.vercel.app)** — catálogo e sacola; pedidos, pagamentos e entregas desativados.

Loja virtual de confeitaria artesanal com catálogo, filtros, busca, carrinho persistido no navegador e pedidos gravados em PostgreSQL. Projeto de portfólio que demonstra a integração entre interface web, API REST e banco relacional.

## Demonstração visual

![Catálogo da Doceria Divina em desktop](docs/preview-desktop.png)

<details>
<summary>Ver a interface no celular e a sacola</summary>

<img src="docs/preview-mobile.png" width="360" alt="Catálogo da Doceria Divina em celular" />

![Sacola com produtos da Doceria Divina](docs/preview-cart.png)

</details>

As capturas versionadas mostram a demonstração estática, sem envio de pedidos.

## Interface e design system

Paleta creme, vinho e caramelo, tipografia Playfair Display/DM Sans e tokens semânticos em `front/tokens.css`. Cards, botões, busca e sacola compartilham espaçamentos, raios e estados. A interface inclui foco visível, controles de toque de 44 px, feedback de adição e suporte a movimento reduzido.

Detalhes: [design system](docs/design-system.md) e [revisão da interface](docs/interface-review.md).

```bash
npm ci --prefix scripts --ignore-scripts
node scripts/build_frontend.mjs
python scripts/check_interface.py
```

O último comando verifica seis larguras de tela, a sacola, os estados vazios, movimento e acessibilidade com axe-core. Para atualizar as capturas, acrescente `--capture`; no Windows com Edge, `--browser msedge`.

## Frontend na Vercel

O repositório inclui `vercel.json` para publicar uma demonstração estática do frontend. Na Vercel, importe este repositório com **Root Directory na raiz** e **Framework Preset: Other**. O arquivo de configuração define:

| Configuração | Valor |
| --- | --- |
| Build Command | `node scripts/build_frontend.mjs` |
| Output Directory | `dist` |
| Dependências e variáveis de ambiente | Nenhuma para a demonstração |

A demonstração permite explorar catálogo, busca, filtros e sacola persistida no navegador. Um aviso identifica o portfólio e o checkout fica desativado: não há chamadas à API, pagamento ou envio de pedidos. Apenas os arquivos do frontend são copiados para `dist/`.

A execução full-stack local continua usando ASP.NET Core e PostgreSQL. A configuração local em `front/site-config.js` mantém a API ativa; o build estático gera sua própria configuração de demonstração em `dist/site-config.js`.

Para verificar o mesmo artefato que será publicado, com Node.js e Playwright instalados:

```bash
node scripts/build_frontend.mjs
python scripts/check_demo.py
```

No Windows com Edge, acrescente `--browser msedge`. Após publicar, use `python scripts/check_demo.py --url https://SEU-PROJETO.vercel.app` para verificar o endereço real.

## Funcionalidades

- Catálogo com busca e filtro por categoria.
- Carrinho com alteração de quantidades e persistência em `localStorage`.
- Limite de 99 unidades por produto e navegação do carrinho por teclado, com retorno do foco ao fechar.
- Confirmação com número, itens e total retornados pelo servidor; sacola preservada em caso de falha.
- Consulta de produtos e criação/consulta de pedidos pela API.
- Preços calculados no servidor a partir dos produtos cadastrados.
- Validação de IDs, quantidades e produtos inexistentes; agrupamento dos itens repetidos.
- Migrations e seis produtos iniciais aplicados ao iniciar a API.

## Tecnologias

| Camada | Tecnologias |
| --- | --- |
| Interface | HTML, CSS e JavaScript sem framework. |
| API | ASP.NET Core 8, Minimal APIs e Entity Framework Core. |
| Persistência | PostgreSQL 16 e provider Npgsql. |
| Ambiente local | Docker Compose para o banco. |
| Verificação | Build .NET, testes de API em Python e fluxo de navegador com Playwright. |

## Executar do zero

Requisitos: **.NET SDK 8**, **Docker Desktop/Engine com Compose** e Git.

```bash
git clone https://github.com/emanuelHenrique-br/LojaDocesFullStack.git
cd LojaDocesFullStack
docker compose -f database/compose.yaml up -d --wait
dotnet restore back/DoceriaDivina.Api.csproj
dotnet run --project back/DoceriaDivina.Api.csproj
```

Abra **http://localhost:5087**. A API serve a interface da pasta `front/`; não é necessário um servidor frontend separado. As migrations são aplicadas automaticamente, por isso o banco precisa estar disponível antes de iniciar a aplicação.

A configuração padrão é **somente para desenvolvimento local**. As credenciais de demonstração de `back/appsettings.json` e `database/compose.yaml` coincidem. Para personalizar portas e credenciais, consulte [a documentação do banco](database/README.md). Não reutilize as credenciais de demonstração em uma implantação real.

## Estrutura

```text
front/       interface, estilos, scripts e imagens
back/        API, entidades, configuração do EF e migrations
database/    Compose, exemplo de ambiente e instruções do PostgreSQL
scripts/     verificações de API e navegador
docs/        capturas reais da aplicação
```

## API

| Método | Rota | Uso |
| --- | --- | --- |
| GET | `/api` | Estado da API e da conexão com o banco. |
| GET | `/api/produtos` | Lista de produtos ativos. |
| GET | `/api/produtos/{id}` | Consulta um produto. |
| POST | `/api/pedidos` | Cria pedido e calcula o total no servidor. |
| GET | `/api/pedidos/{id}` | Consulta pedido e itens. |

Exemplo de corpo para `POST /api/pedidos`:

```json
{ "itens": [{ "produtoId": 1, "quantidade": 2 }] }
```

São aceitas até 30 entradas, com quantidades de 1 a 99; depois do agrupamento, cada produto também deve respeitar 99 unidades. A resposta de sucesso é `201 Created`, com ID, itens e total do pedido. Valores de preço enviados pelo cliente não substituem os preços do banco.

## Verificação

Com Python 3 instalado e a aplicação em execução:

```bash
dotnet build back/DoceriaDivina.Api.csproj --configuration Release
python scripts/check_api.py
```

O teste cria um pedido de demonstração e confirma a consulta persistida, os preços e a rejeição de entradas inválidas. Use um banco de desenvolvimento.

Para verificar também o navegador e gerar as capturas:

```bash
python -m pip install playwright
python -m playwright install chromium
python scripts/check_browser.py
```

No Windows com Edge instalado, pode usar `python scripts/check_browser.py --browser msedge`. Ambos os scripts aceitam `--url` para uma porta diferente.

Para testar os estados do frontend sem banco ou API, com Playwright instalado:

```bash
python scripts/test_frontend.py
```

Esses testes usam respostas de API simuladas para verificar erros, limite de quantidade, persistência e foco do teclado. O fluxo real com PostgreSQL continua sendo verificado separadamente por `check_api.py` e `check_browser.py`. As capturas aguardam o carregamento de todas as imagens, inclusive as que usam carregamento sob demanda.

O GitHub Actions executa build, API, navegador e testes do frontend em pushes e pull requests, com PostgreSQL temporário. As capturas e o log da API ficam disponíveis como artefatos da execução.

## Limites do projeto

É uma demonstração acadêmica: não implementa pagamento, autenticação, área administrativa, gestão real de entregas ou estoque. O catálogo possui fallback local para visualização quando a API está indisponível; finalizar pedidos exige backend e banco. A existência de um pedido não significa pagamento aprovado.

Para parar o banco mantendo seus dados:

```bash
docker compose -f database/compose.yaml down
```

Mais detalhes: [backend](back/README.md) e [banco de dados](database/README.md).

Autor: [Emanuel Henrique](https://github.com/emanuelHenrique-br).
