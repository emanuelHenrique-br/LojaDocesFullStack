namespace DoceriaDivina.Api.Models;

public sealed class Produto
{
    public int Id { get; set; }
    public string Nome { get; set; } = string.Empty;
    public decimal Preco { get; set; }
    public string ImagemUrl { get; set; } = string.Empty;
    public string Categoria { get; set; } = string.Empty;
    public string CategoriaLabel { get; set; } = string.Empty;
    public string Descricao { get; set; } = string.Empty;
    public string Selo { get; set; } = string.Empty;
    public bool Ativo { get; set; } = true;
}
