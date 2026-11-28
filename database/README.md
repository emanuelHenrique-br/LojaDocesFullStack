# Banco de dados

PostgreSQL 16 executado com Docker Compose.

## Iniciar

```powershell
cd database
docker compose up -d --wait
docker compose ps
```

O container publica o PostgreSQL em `localhost:5432`. Em desenvolvimento, os
valores padrão coincidem com `back/appsettings.json`.

O mapeamento está restrito a `127.0.0.1`. As credenciais padrão são exemplos
de desenvolvimento; a aplicação não deve ser exposta como loja real com essa
configuração. Definir outra `POSTGRES_PORT` também exige ajustar a connection
string da API para a mesma porta.

Para usar outra senha, copie `.env.example` como `.env`, altere a senha e
sobrescreva a connection string do backend pela variável:

```powershell
$env:ConnectionStrings__Postgres="Host=localhost;Port=5432;Database=doceria_divina;Username=doceria;Password=sua-senha"
```

## Parar

```powershell
docker compose down
```

Os dados permanecem no volume `doceria-divina-postgres-data`.

Para apagar também os dados, execute conscientemente:

```powershell
docker compose down -v
```
