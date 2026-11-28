using System.Text.Json;
using System.Text.Json.Serialization;
using DoceriaDivina.Api.Data;
using DoceriaDivina.Api.Models;
using Microsoft.EntityFrameworkCore;

var contentRoot = ResolveContentRoot();
var frontPath = Path.GetFullPath(Path.Combine(contentRoot, "..", "front"));

var builder = WebApplication.CreateBuilder(new WebApplicationOptions
{
    Args = args,
    ContentRootPath = contentRoot,
    WebRootPath = Directory.Exists(frontPath) ? frontPath : null
});

builder.Services.ConfigureHttpJsonOptions(options =>
{
    options.SerializerOptions.PropertyNamingPolicy = JsonNamingPolicy.CamelCase;
    options.SerializerOptions.WriteIndented = true;
    options.SerializerOptions.Converters.Add(new JsonStringEnumConverter(JsonNamingPolicy.CamelCase));
});

var connectionString = builder.Configuration.GetConnectionString("Postgres")
    ?? throw new InvalidOperationException("A connection string 'Postgres' não foi configurada.");

builder.Services.AddDbContext<DoceriaDbContext>(options =>
    options.UseNpgsql(connectionString));

builder.Services.AddCors(options =>
{
    options.AddPolicy("Desenvolvimento", policy =>
        policy
            .WithOrigins(
                "http://localhost:3000",
                "http://127.0.0.1:3000",
                "http://localhost:5500",
                "http://127.0.0.1:5500")
            .AllowAnyHeader()
            .AllowAnyMethod());
});

var app = builder.Build();

await AplicarMigrationsAsync(app);

app.UseCors("Desenvolvimento");
app.UseDefaultFiles();
app.UseStaticFiles();

app.MapGet("/api", async (DoceriaDbContext db) =>
{
    var bancoConectado = await db.Database.CanConnectAsync();
    return Results.Ok(new
    {
        nome = "Doceria Divina API",
        versao = "2.0.0",
        status = "online",
        bancoDeDados = bancoConectado ? "conectado" : "indisponível"
    });
});

app.MapGet("/api/produtos", async (DoceriaDbContext db) =>
{
    var produtos = await db.Produtos
        .AsNoTracking()
        .Where(produto => produto.Ativo)
        .OrderBy(produto => produto.Id)
        .ToListAsync();

    return Results.Ok(produtos);
});

app.MapGet("/api/produtos/{id:int}", async (int id, DoceriaDbContext db) =>
{
    var produto = await db.Produtos
        .AsNoTracking()
        .FirstOrDefaultAsync(produto => produto.Id == id && produto.Ativo);

    return produto is null
        ? Results.NotFound(new { mensagem = "Produto não encontrado." })
        : Results.Ok(produto);
});

app.MapGet("/api/pedidos/{id:guid}", async (Guid id, DoceriaDbContext db) =>
{
    var pedido = await db.Pedidos
        .AsNoTracking()
        .Include(pedido => pedido.Itens)
        .FirstOrDefaultAsync(pedido => pedido.Id == id);

    return pedido is null
        ? Results.NotFound(new { mensagem = "Pedido não encontrado." })
        : Results.Ok(pedido);
});

app.MapPost("/api/pedidos", async (CriarPedidoRequest request, DoceriaDbContext db) =>
{
    if (request.Itens is null || request.Itens.Count == 0)
        return Results.BadRequest(new { mensagem = "Adicione pelo menos um produto ao pedido." });

    if (request.Itens.Count > 30)
        return Results.BadRequest(new { mensagem = "O pedido excedeu o limite de itens diferentes." });

    if (request.Itens.Any(item => item is null || item.ProdutoId < 1 || item.Quantidade is < 1 or > 99))
        return Results.BadRequest(new { mensagem = "Informe produtos válidos e quantidades entre 1 e 99." });

    var itensAgrupados = request.Itens
        .GroupBy(item => item.ProdutoId)
        .Select(grupo => new ItemPedidoRequest(grupo.Key, grupo.Sum(item => item.Quantidade)))
        .ToList();

    if (itensAgrupados.Any(item => item.Quantidade is < 1 or > 99))
        return Results.BadRequest(new { mensagem = "A quantidade de cada produto deve estar entre 1 e 99." });

    var ids = itensAgrupados.Select(item => item.ProdutoId).ToList();
    var produtos = await db.Produtos
        .Where(produto => ids.Contains(produto.Id) && produto.Ativo)
        .ToDictionaryAsync(produto => produto.Id);

    if (ids.Any(id => !produtos.ContainsKey(id)))
        return Results.BadRequest(new { mensagem = "Um produto não existe ou está inativo." });

    var pedido = new Pedido
    {
        Id = Guid.NewGuid(),
        CriadoEm = DateTimeOffset.UtcNow,
        Status = StatusPedido.Recebido,
        Itens = itensAgrupados.Select(item =>
        {
            var produto = produtos[item.ProdutoId];
            return new ItemPedido
            {
                ProdutoId = produto.Id,
                Nome = produto.Nome,
                PrecoUnitario = produto.Preco,
                Quantidade = item.Quantidade,
                Subtotal = produto.Preco * item.Quantidade
            };
        }).ToList()
    };

    pedido.Total = pedido.Itens.Sum(item => item.Subtotal);

    db.Pedidos.Add(pedido);
    await db.SaveChangesAsync();

    return Results.Created($"/api/pedidos/{pedido.Id}", pedido);
});

app.MapFallbackToFile("index.html");
app.Run();

static async Task AplicarMigrationsAsync(WebApplication app)
{
    await using var scope = app.Services.CreateAsyncScope();
    var db = scope.ServiceProvider.GetRequiredService<DoceriaDbContext>();
    await db.Database.MigrateAsync();
}

static string ResolveContentRoot() =>
    Path.GetFullPath(AppContext.BaseDirectory.Contains($"{Path.DirectorySeparatorChar}bin{Path.DirectorySeparatorChar}")
        ? Path.Combine(AppContext.BaseDirectory, "..", "..", "..")
        : Directory.GetCurrentDirectory());
