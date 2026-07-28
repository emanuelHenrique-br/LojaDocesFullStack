using System.Text.Json.Serialization;

namespace DoceriaDivina.Api.Models;

public sealed record ItemPedidoRequest(int ProdutoId, int Quantidade);

public sealed record CriarPedidoRequest(List<ItemPedidoRequest> Itens);

public sealed class Pedido
{
    public Guid Id { get; set; }
    public DateTimeOffset CriadoEm { get; set; }
    public StatusPedido Status { get; set; }
    public decimal Total { get; set; }
    public List<ItemPedido> Itens { get; set; } = [];
}

public sealed class ItemPedido
{
    public long Id { get; set; }
    public Guid PedidoId { get; set; }
    public int ProdutoId { get; set; }
    public string Nome { get; set; } = string.Empty;
    public decimal PrecoUnitario { get; set; }
    public int Quantidade { get; set; }
    public decimal Subtotal { get; set; }

    [JsonIgnore]
    public Pedido Pedido { get; set; } = null!;

    [JsonIgnore]
    public Produto Produto { get; set; } = null!;
}

public enum StatusPedido
{
    Recebido,
    EmProducao,
    SaiuParaEntrega,
    Entregue,
    Cancelado
}
