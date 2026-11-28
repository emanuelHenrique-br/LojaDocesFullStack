# Doceria Divina API

API ASP.NET Core 8 com Entity Framework Core e PostgreSQL. A aplicação também
publica o frontend localizado em `../front`.

## Executar

Os comandos abaixo partem da **raiz do repositório**, não da pasta `back/`.

```powershell
cd database
docker compose up -d --wait

cd ..\back
dotnet restore
dotnet run
```

Abra `http://localhost:5087`.

Na primeira execução, a API aplica as migrations automaticamente e cadastra os
seis produtos iniciais.

## Endpoints

- `GET /api` — status da API e da conexão com o banco
- `GET /api/produtos` — catálogo vindo do PostgreSQL
- `GET /api/produtos/{id}` — produto por ID
- `POST /api/pedidos` — cria um pedido
- `GET /api/pedidos/{id}` — consulta pedido e itens

```json
{
  "itens": [
    { "produtoId": 1, "quantidade": 2 },
    { "produtoId": 5, "quantidade": 1 }
  ]
}
```

Os preços são consultados e recalculados no servidor antes da gravação.
