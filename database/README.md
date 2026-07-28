# Banco de dados

PostgreSQL 16 executado com Docker Compose.

## Iniciar

```powershell
cd database
docker compose up -d
docker compose ps
```

O container publica o PostgreSQL em `localhost:5432`. Em desenvolvimento, os
valores padrão coincidem com `back/appsettings.json`.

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
