const API_BASE_URL = "";
const MODO_DEMONSTRACAO = window.DOCERIA_CONFIG?.demonstracao === true;
const LIMITE_QUANTIDADE = 99;
let focoAntesDoCarrinho;
let enviandoPedido = false;
const reduzirMovimento = window.matchMedia("(prefers-reduced-motion: reduce)");
const feedbackTimers = new WeakMap();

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
  if (MODO_DEMONSTRACAO) {
    document.querySelector("#demoNotice").hidden = false;
    document.querySelector("#checkoutNote").textContent = "A sacola é demonstrativa. Nenhum pedido será enviado.";
    elements.checkout.disabled = true;
    elements.checkout.firstChild.textContent = "Demonstração · sem pedidos ";
  }
  renderizarFiltros();
  produtos = await carregarProdutos();
  elements.grid.setAttribute("aria-busy", "false");
  document.querySelector("#catalogLoading").hidden = true;
  elements.search.disabled = false;
  renderizarFiltros();
  carrinho = carrinho.filter(item => produtos.some(produto => produto.id === item.id));
  renderizarProdutos();
  renderizarCarrinho();
  conectarEventos();
  const header = document.querySelector(".header");
  new ResizeObserver(() => {
    document.documentElement.style.setProperty("--sticky-offset", `${Math.ceil(header.getBoundingClientRect().height)}px`);
  }).observe(header);
}

async function carregarProdutos() {
  if (MODO_DEMONSTRACAO) return produtosFallback;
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
  const focoAnterior = document.activeElement?.dataset.filter;
  const carregando = elements.grid.getAttribute("aria-busy") === "true";
  elements.filters.innerHTML = categorias.map(([valor, label]) =>
    `<button class="filter ${valor === filtroAtual ? "active" : ""}" type="button" data-filter="${valor}" aria-pressed="${valor === filtroAtual}" ${carregando ? "disabled" : ""}>${label}</button>`
  ).join("");
  if (focoAnterior) elements.filters.querySelector(`[data-filter="${focoAnterior}"]`)?.focus({ preventScroll: true });
}

function renderizarProdutos() {
  const lista = produtos.filter(produto => {
    const correspondeCategoria = filtroAtual === "todos" || produto.categoria === filtroAtual;
    const texto = `${produto.nome} ${produto.descricao ?? ""}`.toLocaleLowerCase("pt-BR");
    return correspondeCategoria && texto.includes(termoBusca);
  });

  elements.grid.innerHTML = lista.map(produto => `
    <article class="product-card" aria-labelledby="product-title-${produto.id}">
      <div class="product-card__image">
        <img src="${produto.imagemUrl}" alt="${produto.nome}" loading="lazy">
        ${produto.selo ? `<span class="product-card__badge">${produto.selo}</span>` : ""}
      </div>
      <div class="product-card__meta">
        <span class="product-card__category">${produto.categoriaLabel ?? produto.categoria}</span>
        <h3 id="product-title-${produto.id}">${produto.nome}</h3>
        <p class="product-card__description">${produto.descricao ?? ""}</p>
        <span class="product-card__price">${dinheiro.format(produto.preco)}</span>
      </div>
      <button class="quick-add" type="button" data-add="${produto.id}" aria-label="Adicionar à sacola: ${produto.nome}" ${enviandoPedido ? "disabled" : ""}>
        <span class="add-icon" aria-hidden="true">+</span><span class="add-label">Adicionar à sacola</span>
      </button>
    </article>
  `).join("");
  elements.empty.hidden = lista.length > 0;
  document.querySelector("#productCount").textContent = lista.length === 1
    ? "1 doce para o seu momento"
    : `${lista.length} doces para o seu momento`;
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
    if (botao) adicionarProduto(Number(botao.dataset.add), botao);
  });

  document.querySelectorAll("[data-open-cart]").forEach(el => el.addEventListener("click", abrirCarrinho));
  document.querySelectorAll("[data-close-cart]").forEach(el => el.addEventListener("click", fecharCarrinho));
  elements.scrim.addEventListener("click", fecharCarrinho);
  document.addEventListener("keydown", controlarTecladoCarrinho);
  document.querySelector("#dismissToast").addEventListener("click", fecharAviso);
  document.querySelector("#resetFilters").addEventListener("click", () => {
    filtroAtual = "todos";
    termoBusca = "";
    elements.search.value = "";
    renderizarFiltros();
    renderizarProdutos();
    elements.search.focus({ preventScroll: true });
  });
  document.querySelector("#dismissConfirmation").addEventListener("click", () => {
    document.querySelector("#orderConfirmation").hidden = true;
    document.querySelector("[data-open-cart]").focus();
  });

  document.querySelector(".search-toggle").addEventListener("click", () => {
    rolarAte(document.querySelector("#catalogo"));
    elements.search.focus({ preventScroll: true });
  });

  document.querySelectorAll("[data-filter-shortcut]").forEach(botao => {
    botao.addEventListener("click", () => {
      filtroAtual = botao.dataset.filterShortcut;
      renderizarFiltros();
      renderizarProdutos();
      rolarAte(document.querySelector("#catalogo"));
    });
  });

  elements.cartItems.addEventListener("click", event => {
    const controle = event.target.closest("[data-cart-action]");
    if (!controle) return;
    atualizarItem(Number(controle.dataset.id), controle.dataset.cartAction);
  });

  elements.checkout.addEventListener("click", finalizarPedido);
}

function adicionarProduto(id, botao) {
  if (enviandoPedido) return;
  const item = carrinho.find(produto => produto.id === id);
  if (item?.quantidade >= LIMITE_QUANTIDADE) {
    notificar("O limite é de 99 unidades por produto.");
    return;
  }
  if (item) item.quantidade += 1;
  else carrinho.push({ id, quantidade: 1 });
  salvarCarrinho();
  renderizarCarrinho();
  const produto = produtos.find(produto => produto.id === id);
  notificar(`${produto.nome} na sua sacola.`, "success");
  mostrarFeedbackAdicao(botao, produto);
}

function atualizarItem(id, acao) {
  if (enviandoPedido) return;
  const item = carrinho.find(produto => produto.id === id);
  if (!item) return;
  if (acao === "mais" && item.quantidade >= LIMITE_QUANTIDADE) {
    notificar("O limite é de 99 unidades por produto.");
    return;
  }
  if (acao === "mais") item.quantidade++;
  if (acao === "menos") item.quantidade--;
  if (acao === "remover" || item.quantidade <= 0) carrinho = carrinho.filter(produto => produto.id !== id);
  salvarCarrinho();
  renderizarCarrinho();
}

function renderizarCarrinho() {
  const controleFocado = elements.cartItems.contains(document.activeElement) ? {
    id: document.activeElement.dataset.id,
    acao: document.activeElement.dataset.cartAction
  } : null;
  const itensCompletos = carrinho.map(item => ({ ...produtos.find(p => p.id === item.id), quantidade: item.quantidade })).filter(item => item.id);
  const totalItens = itensCompletos.reduce((soma, item) => soma + item.quantidade, 0);
  const subtotal = itensCompletos.reduce((soma, item) => soma + item.preco * item.quantidade, 0);

  elements.cartCount.textContent = totalItens;
  document.querySelector("#cartSelection").textContent = totalItens === 0 ? "Escolha seu primeiro doce"
    : totalItens === 1 ? "1 item selecionado" : `${totalItens} itens selecionados`;
  document.querySelector("[data-open-cart]").setAttribute("aria-label", `Abrir sacola, ${totalItens} ${totalItens === 1 ? "item" : "itens"}`);
  elements.cartEmpty.hidden = itensCompletos.length > 0;
  elements.cartSummary.hidden = itensCompletos.length === 0;
  elements.cartSubtotal.textContent = dinheiro.format(subtotal);
  elements.cartItems.innerHTML = itensCompletos.map(item => `
    <div class="cart-item">
      <img src="${item.imagemUrl}" alt="">
      <div class="cart-item__content">
        <h3>${item.nome}</h3>
        <span class="cart-item__price">${dinheiro.format(item.preco * item.quantidade)}</span>
      </div>
      <div class="cart-item__bottom">
        <div class="cart-item__controls" role="group" aria-label="Quantidade de ${item.nome}">
          <button type="button" data-cart-action="menos" data-id="${item.id}" aria-label="Diminuir quantidade de ${item.nome}" ${enviandoPedido ? "disabled" : ""}>−</button>
          <span>${item.quantidade}</span>
          <button type="button" data-cart-action="mais" data-id="${item.id}" aria-label="Aumentar quantidade de ${item.nome}" ${enviandoPedido || item.quantidade >= LIMITE_QUANTIDADE ? "disabled" : ""}>+</button>
        </div>
        <button class="cart-item__remove" type="button" data-cart-action="remover" data-id="${item.id}" aria-label="Remover ${item.nome} da sacola" ${enviandoPedido ? "disabled" : ""}>Remover</button>
      </div>
    </div>
  `).join("");
  if (controleFocado?.id) {
    const mesmoControle = elements.cartItems.querySelector(`[data-id="${controleFocado.id}"][data-cart-action="${controleFocado.acao}"]`);
    const destino = mesmoControle && !mesmoControle.disabled ? mesmoControle
      : elements.cartItems.querySelector("button:not(:disabled)") || elements.cartEmpty.querySelector("button");
    destino?.focus({ preventScroll: true });
  }
}

async function finalizarPedido() {
  if (MODO_DEMONSTRACAO || enviandoPedido || carrinho.length === 0) return;
  const pedido = {
    itens: carrinho.map(item => ({ produtoId: item.id, quantidade: item.quantidade }))
  };
  enviandoPedido = true;
  document.querySelector("#checkoutError").hidden = true;
  elements.checkout.disabled = true;
  elements.checkout.setAttribute("aria-busy", "true");
  document.querySelectorAll("[data-add], [data-cart-action]").forEach(botao => botao.disabled = true);
  elements.checkout.firstChild.textContent = "Enviando pedido ";

  try {
    const resposta = await fetch(`${API_BASE_URL}/api/pedidos`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(pedido)
    });
    if (!resposta.ok) {
      const erro = await resposta.json().catch(() => null);
      notificar(erro?.mensagem || "Não foi possível registrar o pedido. Tente novamente.", "error");
      return;
    }
    const confirmado = await resposta.json();
    if (!confirmado.id || !Array.isArray(confirmado.itens) || !Number.isFinite(confirmado.total)) {
      notificar("Não foi possível confirmar a resposta do pedido. Sua sacola foi preservada.", "error");
      return;
    }
    carrinho = [];
    salvarCarrinho();
    renderizarCarrinho();
    fecharCarrinho();
    mostrarConfirmacao(confirmado);
  } catch {
    notificar("Não foi possível confirmar o pedido. Verifique a conexão antes de tentar novamente. Sua sacola foi preservada.", "error");
  } finally {
    enviandoPedido = false;
    elements.checkout.disabled = false;
    elements.checkout.setAttribute("aria-busy", "false");
    elements.checkout.firstChild.textContent = "Finalizar pedido ";
    document.querySelectorAll("[data-add], [data-cart-action]").forEach(botao => {
      const item = carrinho.find(item => item.id === Number(botao.dataset.id));
      botao.disabled = botao.dataset.cartAction === "mais" && item?.quantidade >= LIMITE_QUANTIDADE;
    });
  }
}

function abrirCarrinho() {
  if (elements.drawer.classList.contains("open")) return;
  if (elements.toast.dataset.kind === "success") fecharAviso();
  focoAntesDoCarrinho = document.activeElement;
  elements.drawer.inert = false;
  elements.drawer.classList.add("open");
  elements.scrim.classList.add("open");
  elements.drawer.setAttribute("aria-hidden", "false");
  document.querySelector("[data-open-cart]").setAttribute("aria-expanded", "true");
  document.body.classList.add("drawer-open");
  document.querySelectorAll("body > header, body > main, body > footer, body > .skip-link, #orderConfirmation").forEach(el => el.inert = true);
  elements.drawer.querySelector("[data-close-cart]").focus();
}

function fecharCarrinho() {
  if (!elements.drawer.classList.contains("open")) return;
  document.querySelectorAll("body > header, body > main, body > footer, body > .skip-link, #orderConfirmation").forEach(el => el.inert = false);
  if (focoAntesDoCarrinho?.isConnected) focoAntesDoCarrinho.focus();
  elements.drawer.classList.remove("open");
  elements.scrim.classList.remove("open");
  elements.drawer.setAttribute("aria-hidden", "true");
  document.querySelector("[data-open-cart]").setAttribute("aria-expanded", "false");
  elements.drawer.inert = true;
  document.body.classList.remove("drawer-open");
}

function carregarCarrinho() {
  try {
    const salvo = JSON.parse(localStorage.getItem("doceria-divina-carrinho"));
    if (!Array.isArray(salvo)) return [];
    const itens = new Map();
    for (const item of salvo) {
      if (!Number.isSafeInteger(item?.id) || item.id < 1 || !Number.isSafeInteger(item.quantidade) || item.quantidade < 1) continue;
      itens.set(item.id, Math.min(LIMITE_QUANTIDADE, (itens.get(item.id) || 0) + item.quantidade));
    }
    return [...itens].map(([id, quantidade]) => ({ id, quantidade }));
  }
  catch { return []; }
}

function salvarCarrinho() {
  try { localStorage.setItem("doceria-divina-carrinho", JSON.stringify(carrinho)); }
  catch { notificar("O navegador não permitiu salvar a sacola. Ela será mantida nesta página."); }
}

function controlarTecladoCarrinho(event) {
  if (!elements.drawer.classList.contains("open")) return;
  if (event.key === "Escape") {
    event.preventDefault();
    fecharCarrinho();
  }
  if (event.key !== "Tab") return;
  const controles = [...elements.drawer.querySelectorAll("button:not(:disabled), [href], input:not(:disabled), [tabindex='0']")]
    .filter(el => el.getClientRects().length > 0);
  const primeiro = controles[0];
  const ultimo = controles[controles.length - 1];
  if (event.shiftKey && (document.activeElement === primeiro || !controles.includes(document.activeElement))) {
    event.preventDefault();
    ultimo?.focus();
  } else if (!event.shiftKey && (document.activeElement === ultimo || !controles.includes(document.activeElement))) {
    event.preventDefault();
    primeiro?.focus();
  }
}

function mostrarConfirmacao(pedido) {
  document.querySelector("#orderNumber").textContent = pedido.id;
  document.querySelector("#orderTotal").textContent = dinheiro.format(pedido.total);
  const itens = pedido.itens.map(item => {
    const linha = document.createElement("li");
    linha.textContent = `${item.quantidade} × ${item.nome} — ${dinheiro.format(item.subtotal)}`;
    return linha;
  });
  document.querySelector("#orderItems").replaceChildren(...itens);
  const confirmacao = document.querySelector("#orderConfirmation");
  confirmacao.hidden = false;
  confirmacao.focus();
  rolarAte(confirmacao, "center");
}

function rolarAte(elemento, block = "start") {
  elemento.scrollIntoView({ behavior: reduzirMovimento.matches ? "instant" : "smooth", block });
}

function mostrarFeedbackAdicao(botao, produto) {
  if (botao) {
    clearTimeout(feedbackTimers.get(botao));
    botao.dataset.feedback = "added";
    botao.querySelector(".add-label").textContent = "Adicionado";
    botao.querySelector(".add-icon").textContent = "✓";
    botao.setAttribute("aria-label", `Adicionado à sacola: ${produto.nome}`);
    feedbackTimers.set(botao, setTimeout(() => {
      if (!botao.isConnected) return;
      delete botao.dataset.feedback;
      botao.querySelector(".add-label").textContent = "Adicionar à sacola";
      botao.querySelector(".add-icon").textContent = "+";
      botao.setAttribute("aria-label", `Adicionar à sacola: ${produto.nome}`);
    }, 1400));
  }
  if (!reduzirMovimento.matches) {
    const icone = document.querySelector(".cart-button svg");
    icone.getAnimations().forEach(animacao => animacao.cancel());
    icone.animate([{ transform: "translateY(0)" }, { transform: "translateY(-3px)" }, { transform: "translateY(0)" }], {
      duration: 250, easing: "cubic-bezier(.2, 0, 0, 1)"
    });
  }
}

let toastTimer;
function notificar(mensagem, tipo = "info") {
  if (tipo === "error" && elements.drawer.classList.contains("open")) {
    const erro = document.querySelector("#checkoutError");
    erro.textContent = mensagem;
    erro.hidden = false;
  }
  document.querySelector("#toastMessage").textContent = mensagem;
  elements.toast.dataset.kind = tipo === "success" ? "success" : "info";
  elements.toast.querySelector(".toast__icon").textContent = tipo === "success" ? "✓" : "i";
  document.querySelector("#dismissToast").tabIndex = 0;
  document.querySelector("#dismissToast").hidden = false;
  elements.toast.classList.add("show");
  clearTimeout(toastTimer);
  if (tipo !== "error") toastTimer = setTimeout(fecharAviso, 4500);
}

function fecharAviso() {
  clearTimeout(toastTimer);
  const fechar = document.querySelector("#dismissToast");
  if (document.activeElement === fechar) {
    const destino = elements.drawer.classList.contains("open") ? elements.drawer.querySelector("[data-close-cart]") : document.querySelector("[data-open-cart]");
    destino.focus({ preventScroll: true });
  }
  elements.toast.classList.remove("show");
  fechar.tabIndex = -1;
  fechar.hidden = true;
}

iniciar();
