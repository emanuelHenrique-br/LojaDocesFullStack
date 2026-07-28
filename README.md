# Doceria Divina

Loja virtual full-stack de confeitaria artesanal, com catálogo responsivo,
carrinho persistente, API REST e pedidos armazenados em PostgreSQL.

## Tecnologias

- HTML, CSS e JavaScript
- ASP.NET Core 8
- Entity Framework Core
- PostgreSQL 16
- Docker Compose

## Estrutura

```text
front/      interface e imagens dos produtos
back/       API, entidades e migrations
database/   PostgreSQL com Docker Compose
```

## Como executar

Pré-requisitos: .NET 8 SDK, Docker e Docker Compose.

```powershell
cd database
docker compose up -d

cd ..\back
dotnet restore
dotnet run
```

Acesse `http://localhost:5087`.

Na primeira execução, a API aplica as migrations e cadastra os produtos
automaticamente.

## API

| Método | Rota | Descrição |
|---|---|---|
| `GET` | `/api` | Status da API e do banco |
| `GET` | `/api/produtos` | Lista o catálogo |
| `GET` | `/api/produtos/{id}` | Consulta um produto |
| `POST` | `/api/pedidos` | Cria um pedido |
| `GET` | `/api/pedidos/{id}` | Consulta um pedido |

```json
{
  "itens": [
    { "produtoId": 1, "quantidade": 2 }
  ]
}
```

Os preços são consultados e recalculados no servidor antes da gravação.

> Projeto demonstrativo criado para estudo e portfólio.
