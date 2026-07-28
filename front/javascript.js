const API_BASE_URL = "";

const produtosFallback = [
  { id: 1, nome: "Caixa de Macarons", preco: 69.9, imagemUrl: "assets/products/macarons.webp", categoria: "presentes", categoriaLabel: "Caixas & presentes", descricao: "6 unidades · sabores sortidos", selo: "para presentear" },
  { id: 2, nome: "Bolo de Pote Ninho", preco: 18.9, imagemUrl: "assets/products/bolo-pote-ninho.webp", categoria: "copos", categoriaLabel: "Bolos de pote", descricao: "Ninho, massa branca e creme de avelã", selo: "queridinho" },
  { id: 3, nome: "Brigadeiro Belga", preco: 24.9, imagemUrl: "assets/products/brigadeiros.webp", categoria: "tradicionais", categoriaLabel: "Clássicos", descricao: "Caixa com 6 · chocolate belga", selo: "mais pedido" },
  { id: 4, nome: "Torta Holandesa", preco: 64.5, imagemUrl: "assets/products/torta-holandesa.webp", categoria: "tortas", categoriaLabel: "Tortas artesanais", descricao: "Creme de baunilha, ganache e biscoitos", selo: "serve 6" },
  { id: 5, nome: "Trufa de Chocolate", preco: 6.5, imagemUrl: "assets/products/trufa.webp", categoria: "trufas", categoriaLabel: "Trufas", descricao: "Ganache intensa e cacau em pó", selo: "70% cacau" },
  { id: 6, nome: "Copo da Felicidade", preco: 22, imagemUrl: "assets/products/copo-morango.webp", categoria: "copos", categoriaLabel: "Copos da felicidade", descricao: "Morango, creme de Ninho e brownie", selo: "favorito" }
];

const categorias = [
  ["todos", "Todos"],
  ["tradicionais", "Clássicos"],
  ["copos", "Bolos & copos"],
  ["trufas", "Trufas"],
  ["tortas", "Tortas"],
  ["presentes", "Para presentear"]
];

const dinheiro = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
let produtos = [];
let filtroAtual = "todos";
let termoBusca = "";
let carrinho = carregarCarrinho();

const elements = {
  grid: document.querySelector("#productGrid"),
  filters: document.querySelector("#filters"),
  search: document.querySelector("#searchInput"),
  empty: document.querySelector("#emptyState"),
  drawer: document.querySelector("#cartDrawer"),
  scrim: document.querySelector("#scrim"),
  cartItems: document.querySelector("#cartItems"),
  cartEmpty: document.querySelector("#cartEmpty"),
  cartSummary: document.querySelector("#cartSummary"),
  cartCount: document.querySelector("#cartCount"),
  cartSubtotal: document.querySelector("#cartSubtotal"),
  checkout: document.querySelector("#checkoutButton"),
  toast: document.querySelector("#toast")
};

async function iniciar() {
  renderizarFiltros();
  produtos = await carregarProdutos();
  renderizarProdutos();
  renderizarCarrinho();
  conectarEventos();
}

async function carregarProdutos() {
  try {
    const resposta = await fetch(`${API_BASE_URL}/api/produtos`, { headers: { Accept: "application/json" } });
    if (!resposta.ok) throw new Error("API indisponível");
    const dados = await resposta.json();
    return dados.length ? dados : produtosFallback;
  } catch {
    return produtosFallback;
  }
}

function renderizarFiltros() {
  elements.filters.innerHTML = categorias.map(([valor, label]) =>
    `<button class="filter ${valor === filtroAtual ? "active" : ""}" type="button" data-filter="${valor}">${label}</button>`
  ).join("");
}

function renderizarProdutos() {
  const lista = produtos.filter(produto => {
    const correspondeCategoria = filtroAtual === "todos" || produto.categoria === filtroAtual;
    const texto = `${produto.nome} ${produto.descricao ?? ""}`.toLocaleLowerCase("pt-BR");
    return correspondeCategoria && texto.includes(termoBusca);
  });

  elements.grid.innerHTML = lista.map((produto, index) => `
    <article class="product-card" style="animation-delay:${index * 45}ms">
      <div class="product-card__image">
        <img src="${produto.imagemUrl}" alt="${produto.nome}" loading="lazy">
        ${produto.selo ? `<span class="product-card__badge">${produto.selo}</span>` : ""}
        <button class="quick-add" type="button" data-add="${produto.id}" aria-label="Adicionar ${produto.nome} à sacola">+</button>
      </div>
      <div class="product-card__meta">
        <span class="product-card__category">${produto.categoriaLabel ?? produto.categoria}</span>
        <div class="product-card__title-row">
          <h3>${produto.nome}</h3>
          <span class="product-card__price">${dinheiro.format(produto.preco)}</span>
        </div>
        <p class="product-card__description">${produto.descricao ?? ""}</p>
      </div>
    </article>
  `).join("");
  elements.empty.hidden = lista.length > 0;
}

function conectarEventos() {
  elements.filters.addEventListener("click", event => {
    const botao = event.target.closest("[data-filter]");
    if (!botao) return;
    filtroAtual = botao.dataset.filter;
    renderizarFiltros();
    renderizarProdutos();
  });

  elements.search.addEventListener("input", event => {
    termoBusca = event.target.value.trim().toLocaleLowerCase("pt-BR");
    renderizarProdutos();
  });

  elements.grid.addEventListener("click", event => {
    const botao = event.target.closest("[data-add]");
    if (botao) adicionarProduto(Number(botao.dataset.add));
  });

  document.querySelectorAll("[data-open-cart]").forEach(el => el.addEventListener("click", abrirCarrinho));
  document.querySelectorAll("[data-close-cart]").forEach(el => el.addEventListener("click", fecharCarrinho));
  elements.scrim.addEventListener("click", fecharCarrinho);
  document.addEventListener("keydown", event => event.key === "Escape" && fecharCarrinho());

  document.querySelector(".search-toggle").addEventListener("click", () => {
    document.querySelector("#catalogo").scrollIntoView({ behavior: "smooth" });
    setTimeout(() => elements.search.focus(), 450);
  });

  document.querySelectorAll("[data-filter-shortcut]").forEach(botao => {
    botao.addEventListener("click", () => {
      filtroAtual = botao.dataset.filterShortcut;
      renderizarFiltros();
      renderizarProdutos();
      document.querySelector("#catalogo").scrollIntoView({ behavior: "smooth" });
    });
  });

  elements.cartItems.addEventListener("click", event => {
    const controle = event.target.closest("[data-cart-action]");
    if (!controle) return;
    atualizarItem(Number(controle.dataset.id), controle.dataset.cartAction);
  });

  elements.checkout.addEventListener("click", finalizarPedido);
}

function adicionarProduto(id) {
  const item = carrinho.find(produto => produto.id === id);
  if (item) item.quantidade += 1;
  else carrinho.push({ id, quantidade: 1 });
  salvarCarrinho();
  renderizarCarrinho();
  notificar("Delícia adicionada à sua sacola.");
}

function atualizarItem(id, acao) {
  const item = carrinho.find(produto => produto.id === id);
  if (!item) return;
  if (acao === "mais") item.quantidade++;
  if (acao === "menos") item.quantidade--;
  if (acao === "remover" || item.quantidade <= 0) carrinho = carrinho.filter(produto => produto.id !== id);
  salvarCarrinho();
  renderizarCarrinho();
}

function renderizarCarrinho() {
  const itensCompletos = carrinho.map(item => ({ ...produtos.find(p => p.id === item.id), quantidade: item.quantidade })).filter(item => item.id);
  const totalItens = itensCompletos.reduce((soma, item) => soma + item.quantidade, 0);
  const subtotal = itensCompletos.reduce((soma, item) => soma + item.preco * item.quantidade, 0);

  elements.cartCount.textContent = totalItens;
  elements.cartEmpty.hidden = itensCompletos.length > 0;
  elements.cartSummary.hidden = itensCompletos.length === 0;
  elements.cartSubtotal.textContent = dinheiro.format(subtotal);
  elements.cartItems.innerHTML = itensCompletos.map(item => `
    <div class="cart-item">
      <img src="${item.imagemUrl}" alt="">
      <div>
        <h3>${item.nome}</h3>
        <div class="cart-item__controls">
          <button type="button" data-cart-action="menos" data-id="${item.id}" aria-label="Diminuir quantidade">−</button>
          <span>${item.quantidade}</span>
          <button type="button" data-cart-action="mais" data-id="${item.id}" aria-label="Aumentar quantidade">+</button>
        </div>
      </div>
      <div class="cart-item__price">
        ${dinheiro.format(item.preco * item.quantidade)}
        <button class="cart-item__remove" type="button" data-cart-action="remover" data-id="${item.id}">remover</button>
      </div>
    </div>
  `).join("");
}

async function finalizarPedido() {
  const pedido = {
    itens: carrinho.map(item => ({ produtoId: item.id, quantidade: item.quantidade }))
  };
  elements.checkout.disabled = true;
  elements.checkout.firstChild.textContent = "Enviando pedido ";

  try {
    const resposta = await fetch(`${API_BASE_URL}/api/pedidos`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(pedido)
    });
    if (!resposta.ok) throw new Error("Não foi possível concluir");
    carrinho = [];
    salvarCarrinho();
    renderizarCarrinho();
    fecharCarrinho();
    notificar("Pedido recebido! Agora é só esperar a parte gostosa.");
  } catch {
    notificar("Backend ainda não conectado. O pedido está salvo na sua sacola.");
  } finally {
    elements.checkout.disabled = false;
    elements.checkout.firstChild.textContent = "Finalizar pedido ";
  }
}

function abrirCarrinho() {
  elements.drawer.classList.add("open");
  elements.scrim.classList.add("open");
  elements.drawer.setAttribute("aria-hidden", "false");
  document.body.classList.add("drawer-open");
}

function fecharCarrinho() {
  elements.drawer.classList.remove("open");
  elements.scrim.classList.remove("open");
  elements.drawer.setAttribute("aria-hidden", "true");
  document.body.classList.remove("drawer-open");
}

function carregarCarrinho() {
  try { return JSON.parse(localStorage.getItem("doceria-divina-carrinho")) ?? []; }
  catch { return []; }
}

function salvarCarrinho() {
  localStorage.setItem("doceria-divina-carrinho", JSON.stringify(carrinho));
}

let toastTimer;
function notificar(mensagem) {
  elements.toast.textContent = mensagem;
  elements.toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => elements.toast.classList.remove("show"), 2800);
}

iniciar();
