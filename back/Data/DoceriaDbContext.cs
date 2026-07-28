using DoceriaDivina.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace DoceriaDivina.Api.Data;

public sealed class DoceriaDbContext(DbContextOptions<DoceriaDbContext> options)
    : DbContext(options)
{
    public DbSet<Produto> Produtos => Set<Produto>();
    public DbSet<Pedido> Pedidos => Set<Pedido>();
    public DbSet<ItemPedido> ItensPedido => Set<ItemPedido>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Produto>(entity =>
        {
            entity.ToTable("produtos");
            entity.HasKey(produto => produto.Id);
            entity.Property(produto => produto.Nome).HasMaxLength(120).IsRequired();
            entity.Property(produto => produto.Preco).HasPrecision(10, 2);
            entity.Property(produto => produto.ImagemUrl).HasMaxLength(300).IsRequired();
            entity.Property(produto => produto.Categoria).HasMaxLength(50).IsRequired();
            entity.Property(produto => produto.CategoriaLabel).HasMaxLength(80).IsRequired();
            entity.Property(produto => produto.Descricao).HasMaxLength(240).IsRequired();
            entity.Property(produto => produto.Selo).HasMaxLength(50).IsRequired();
            entity.HasIndex(produto => new { produto.Ativo, produto.Categoria });

            entity.HasData(
                new Produto { Id = 1, Nome = "Caixa de Macarons", Preco = 69.90m, ImagemUrl = "assets/products/macarons.webp", Categoria = "presentes", CategoriaLabel = "Caixas & presentes", Descricao = "6 unidades · sabores sortidos", Selo = "para presentear", Ativo = true },
                new Produto { Id = 2, Nome = "Bolo de Pote Ninho", Preco = 18.90m, ImagemUrl = "assets/products/bolo-pote-ninho.webp", Categoria = "copos", CategoriaLabel = "Bolos de pote", Descricao = "Ninho, massa branca e creme de avelã", Selo = "queridinho", Ativo = true },
                new Produto { Id = 3, Nome = "Brigadeiro Belga", Preco = 24.90m, ImagemUrl = "assets/products/brigadeiros.webp", Categoria = "tradicionais", CategoriaLabel = "Clássicos", Descricao = "Caixa com 6 · chocolate belga", Selo = "mais pedido", Ativo = true },
                new Produto { Id = 4, Nome = "Torta Holandesa", Preco = 64.50m, ImagemUrl = "assets/products/torta-holandesa.webp", Categoria = "tortas", CategoriaLabel = "Tortas artesanais", Descricao = "Creme de baunilha, ganache e biscoitos", Selo = "serve 6", Ativo = true },
                new Produto { Id = 5, Nome = "Trufa de Chocolate", Preco = 6.50m, ImagemUrl = "assets/products/trufa.webp", Categoria = "trufas", CategoriaLabel = "Trufas", Descricao = "Ganache intensa e cacau em pó", Selo = "70% cacau", Ativo = true },
                new Produto { Id = 6, Nome = "Copo da Felicidade", Preco = 22.00m, ImagemUrl = "assets/products/copo-morango.webp", Categoria = "copos", CategoriaLabel = "Copos da felicidade", Descricao = "Morango, creme de Ninho e brownie", Selo = "favorito", Ativo = true });
        });

        modelBuilder.Entity<Pedido>(entity =>
        {
            entity.ToTable("pedidos");
            entity.HasKey(pedido => pedido.Id);
            entity.Property(pedido => pedido.Status).HasConversion<string>().HasMaxLength(30);
            entity.Property(pedido => pedido.Total).HasPrecision(10, 2);
            entity.HasIndex(pedido => pedido.CriadoEm);
        });

        modelBuilder.Entity<ItemPedido>(entity =>
        {
            entity.ToTable("itens_pedido");
            entity.HasKey(item => item.Id);
            entity.Property(item => item.Nome).HasMaxLength(120).IsRequired();
            entity.Property(item => item.PrecoUnitario).HasPrecision(10, 2);
            entity.Property(item => item.Subtotal).HasPrecision(10, 2);

            entity.HasOne(item => item.Pedido)
                .WithMany(pedido => pedido.Itens)
                .HasForeignKey(item => item.PedidoId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(item => item.Produto)
                .WithMany()
                .HasForeignKey(item => item.ProdutoId)
                .OnDelete(DeleteBehavior.Restrict);
        });
    }
}
