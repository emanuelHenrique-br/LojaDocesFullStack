using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

#pragma warning disable CA1814 // Prefer jagged arrays over multidimensional

namespace DoceriaDivina.Api.Data.Migrations
{
    /// <inheritdoc />
    public partial class InitialPostgres : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "pedidos",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    CriadoEm = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    Status = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                    Total = table.Column<decimal>(type: "numeric(10,2)", precision: 10, scale: 2, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_pedidos", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "produtos",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    Nome = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: false),
                    Preco = table.Column<decimal>(type: "numeric(10,2)", precision: 10, scale: 2, nullable: false),
                    ImagemUrl = table.Column<string>(type: "character varying(300)", maxLength: 300, nullable: false),
                    Categoria = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false),
                    CategoriaLabel = table.Column<string>(type: "character varying(80)", maxLength: 80, nullable: false),
                    Descricao = table.Column<string>(type: "character varying(240)", maxLength: 240, nullable: false),
                    Selo = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false),
                    Ativo = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_produtos", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "itens_pedido",
                columns: table => new
                {
                    Id = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    PedidoId = table.Column<Guid>(type: "uuid", nullable: false),
                    ProdutoId = table.Column<int>(type: "integer", nullable: false),
                    Nome = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: false),
                    PrecoUnitario = table.Column<decimal>(type: "numeric(10,2)", precision: 10, scale: 2, nullable: false),
                    Quantidade = table.Column<int>(type: "integer", nullable: false),
                    Subtotal = table.Column<decimal>(type: "numeric(10,2)", precision: 10, scale: 2, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_itens_pedido", x => x.Id);
                    table.ForeignKey(
                        name: "FK_itens_pedido_pedidos_PedidoId",
                        column: x => x.PedidoId,
                        principalTable: "pedidos",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_itens_pedido_produtos_ProdutoId",
                        column: x => x.ProdutoId,
                        principalTable: "produtos",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.InsertData(
                table: "produtos",
                columns: new[] { "Id", "Ativo", "Categoria", "CategoriaLabel", "Descricao", "ImagemUrl", "Nome", "Preco", "Selo" },
                values: new object[,]
                {
                    { 1, true, "presentes", "Caixas & presentes", "6 unidades · sabores sortidos", "assets/products/macarons.webp", "Caixa de Macarons", 69.90m, "para presentear" },
                    { 2, true, "copos", "Bolos de pote", "Ninho, massa branca e creme de avelã", "assets/products/bolo-pote-ninho.webp", "Bolo de Pote Ninho", 18.90m, "queridinho" },
                    { 3, true, "tradicionais", "Clássicos", "Caixa com 6 · chocolate belga", "assets/products/brigadeiros.webp", "Brigadeiro Belga", 24.90m, "mais pedido" },
                    { 4, true, "tortas", "Tortas artesanais", "Creme de baunilha, ganache e biscoitos", "assets/products/torta-holandesa.webp", "Torta Holandesa", 64.50m, "serve 6" },
                    { 5, true, "trufas", "Trufas", "Ganache intensa e cacau em pó", "assets/products/trufa.webp", "Trufa de Chocolate", 6.50m, "70% cacau" },
                    { 6, true, "copos", "Copos da felicidade", "Morango, creme de Ninho e brownie", "assets/products/copo-morango.webp", "Copo da Felicidade", 22.00m, "favorito" }
                });

            migrationBuilder.CreateIndex(
                name: "IX_itens_pedido_PedidoId",
                table: "itens_pedido",
                column: "PedidoId");

            migrationBuilder.CreateIndex(
                name: "IX_itens_pedido_ProdutoId",
                table: "itens_pedido",
                column: "ProdutoId");

            migrationBuilder.CreateIndex(
                name: "IX_pedidos_CriadoEm",
                table: "pedidos",
                column: "CriadoEm");

            migrationBuilder.CreateIndex(
                name: "IX_produtos_Ativo_Categoria",
                table: "produtos",
                columns: new[] { "Ativo", "Categoria" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "itens_pedido");

            migrationBuilder.DropTable(
                name: "pedidos");

            migrationBuilder.DropTable(
                name: "produtos");
        }
    }
}
