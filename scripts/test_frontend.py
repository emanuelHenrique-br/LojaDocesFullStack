"""Regressões do frontend com navegador real e respostas de API simuladas."""
import functools
import json
import os
from pathlib import Path
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
import unittest

from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parent.parent
PRODUCT = dict(id=1, nome='Macarons', preco=10, imagemUrl='assets/products/macarons.webp',
               categoria='presentes', categoriaLabel='Presentes', descricao='Caixa')


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


class FrontendTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        handler = functools.partial(QuietHandler, directory=str(ROOT / 'front'))
        cls.server = ThreadingHTTPServer(('127.0.0.1', 0), handler)
        cls.thread = Thread(target=cls.server.serve_forever, daemon=True)
        cls.thread.start()
        cls.base = f'http://127.0.0.1:{cls.server.server_port}'
        cls.playwright = sync_playwright().start()
        cls.browser = cls.playwright.chromium.launch(channel=os.environ.get('PLAYWRIGHT_CHANNEL') or None)

    @classmethod
    def tearDownClass(cls):
        cls.browser.close()
        cls.playwright.stop()
        cls.server.shutdown()
        cls.server.server_close()
        cls.thread.join()

    def setUp(self):
        self.context = self.browser.new_context()
        self.page = self.context.new_page()
        self.errors = []
        self.page.on('pageerror', lambda error: self.errors.append(str(error)))
        self.page.route('**/api/produtos', lambda route: route.fulfill(json=[PRODUCT]))

    def tearDown(self):
        self.context.close()
        self.assertEqual(self.errors, [], 'Erros JavaScript no navegador')

    def open_page(self, saved=None):
        if saved is not None:
            self.page.add_init_script(
                'localStorage.setItem("doceria-divina-carrinho", ' + json.dumps(json.dumps(saved)) + ');')
        self.page.goto(self.base)
        expect(self.page.locator('#productGrid article')).to_have_count(1)

    def open_cart(self):
        self.page.locator('[data-open-cart]').click()
        expect(self.page.locator('[data-close-cart]').first).to_be_focused()

    def test_keyboard_and_focus_return(self):
        self.open_page()
        self.open_cart()
        self.page.keyboard.press('Shift+Tab')
        expect(self.page.get_by_role('button', name='Voltar ao cardápio')).to_be_focused()
        self.page.keyboard.press('Tab')
        expect(self.page.locator('[data-close-cart]').first).to_be_focused()
        self.page.keyboard.press('Escape')
        expect(self.page.locator('[data-open-cart]')).to_be_focused()
        self.assertTrue(self.page.locator('#cartDrawer').evaluate('(el) => el.inert'))
        self.assertFalse(self.page.locator('main').evaluate('(el) => el.inert'))

    def test_quantity_limit(self):
        self.open_page([dict(id=1, quantidade=98)])
        self.open_cart()
        self.page.locator('[data-cart-action="mais"]').click()
        expect(self.page.locator('[data-cart-action="mais"]')).to_be_disabled()
        expect(self.page.locator('#cartCount')).to_have_text('99')
        self.page.keyboard.press('Escape')
        self.page.locator('[data-add]').click()
        expect(self.page.locator('#cartCount')).to_have_text('99')
        expect(self.page.locator('#toast')).to_contain_text('99 unidades')

    def test_invalid_saved_cart(self):
        self.open_page({'id': 1})
        expect(self.page.locator('#cartCount')).to_have_text('0')

    def test_saved_items_are_validated_and_merged(self):
        self.open_page([None, dict(id=1, quantidade=-2), dict(id=1, quantidade=60),
                        dict(id=1, quantidade=60), dict(id=999, quantidade=1)])
        expect(self.page.locator('#cartCount')).to_have_text('99')
        self.open_cart()
        expect(self.page.locator('.cart-item')).to_have_count(1)

    def prepare_checkout(self):
        self.open_page()
        self.page.locator('[data-add]').click()
        self.open_cart()

    def test_server_validation_preserves_cart(self):
        self.page.route('**/api/pedidos', lambda route: route.fulfill(
            status=400, json={'mensagem': 'Produto indisponível.'}))
        self.prepare_checkout()
        self.page.locator('#checkoutButton').click()
        expect(self.page.locator('#toastMessage')).to_have_text('Produto indisponível.')
        expect(self.page.locator('#cartCount')).to_have_text('1')
        expect(self.page.locator('#checkoutButton')).to_be_enabled()

    def test_network_failure_preserves_cart(self):
        self.page.route('**/api/pedidos', lambda route: route.abort())
        self.prepare_checkout()
        self.page.locator('#checkoutButton').click()
        expect(self.page.locator('#toast')).to_contain_text('Sua sacola foi preservada')
        expect(self.page.locator('#cartCount')).to_have_text('1')

    def test_success_uses_server_confirmation(self):
        order = dict(id='pedido-123', total=12.5,
                     itens=[dict(nome='Macarons', quantidade=1, subtotal=12.5)])
        self.page.route('**/api/pedidos', lambda route: route.fulfill(status=201, json=order))
        self.prepare_checkout()
        self.page.locator('#checkoutButton').click()
        expect(self.page.locator('#orderConfirmation')).to_be_visible()
        expect(self.page.locator('#orderConfirmation')).to_be_focused()
        expect(self.page.locator('#orderNumber')).to_have_text('pedido-123')
        expect(self.page.locator('#orderTotal')).to_contain_text('12,50')
        expect(self.page.locator('#orderItems li')).to_contain_text('Macarons')
        expect(self.page.locator('#cartCount')).to_have_text('0')
        self.page.locator('#dismissConfirmation').click()
        expect(self.page.locator('#orderConfirmation')).to_be_hidden()
        expect(self.page.locator('[data-open-cart]')).to_be_focused()
        self.page.reload()
        expect(self.page.locator('#cartCount')).to_have_text('0')

    def test_malformed_confirmation_preserves_cart(self):
        self.page.route('**/api/pedidos', lambda route: route.fulfill(status=201, json={}))
        self.prepare_checkout()
        self.page.locator('#checkoutButton').click()
        expect(self.page.locator('#toast')).to_contain_text('Sua sacola foi preservada')
        expect(self.page.locator('#cartCount')).to_have_text('1')

    def test_filters_keep_focus_and_empty_state_recovers(self):
        self.open_page()
        filtro = self.page.locator('[data-filter="trufas"]')
        filtro.focus()
        self.page.keyboard.press('Space')
        expect(self.page.locator('[data-filter="trufas"]')).to_be_focused()
        expect(self.page.locator('[data-filter="trufas"]')).to_have_attribute('aria-pressed', 'true')
        expect(self.page.locator('#emptyState')).to_be_visible()
        self.page.locator('#resetFilters').click()
        expect(self.page.locator('#productGrid article')).to_have_count(1)
        expect(self.page.locator('#searchInput')).to_be_focused()

    def test_cart_updates_keep_keyboard_focus_and_totals(self):
        self.prepare_checkout()
        self.page.locator('[data-cart-action="mais"]').click()
        expect(self.page.locator('[data-cart-action="mais"]')).to_be_focused()
        expect(self.page.locator('#cartSubtotal')).to_contain_text('20,00')
        self.page.locator('[data-cart-action="menos"]').click()
        expect(self.page.locator('[data-cart-action="menos"]')).to_be_focused()
        expect(self.page.locator('#cartSubtotal')).to_contain_text('10,00')
        self.page.locator('[data-cart-action="remover"]').click()
        expect(self.page.get_by_role('button', name='Voltar ao cardápio')).to_be_focused()
        expect(self.page.locator('#cartSummary')).to_be_hidden()

    def test_request_loading_blocks_duplicate_changes(self):
        pending = []
        self.page.route('**/api/pedidos', lambda route: pending.append(route))
        self.prepare_checkout()
        self.page.locator('#checkoutButton').click()
        expect(self.page.locator('#checkoutButton')).to_be_disabled()
        expect(self.page.locator('#checkoutButton')).to_have_attribute('aria-busy', 'true')
        expect(self.page.locator('[data-cart-action="mais"]')).to_be_disabled()
        expect(self.page.locator('[data-add]')).to_be_disabled()
        self.assertEqual(len(pending), 1)
        pending[0].fulfill(status=400, json={'mensagem': 'Tente novamente.'})
        expect(self.page.locator('#checkoutButton')).to_be_enabled()
        expect(self.page.locator('[data-cart-action="mais"]')).to_be_enabled()
        expect(self.page.locator('#cartCount')).to_have_text('1')

    def test_errors_remain_visible_and_can_be_dismissed(self):
        self.page.clock.install()
        self.page.route('**/api/pedidos', lambda route: route.fulfill(
            status=400, json={'mensagem': 'Produto indisponível.'}))
        self.open_page()
        expect(self.page.get_by_role('button', name='Fechar aviso')).to_have_count(0)
        self.page.locator('[data-add]').click()
        self.open_cart()
        self.page.locator('#checkoutButton').click()
        expect(self.page.locator('#checkoutError')).to_have_text('Produto indisponível.')
        self.page.clock.fast_forward(10_000)
        expect(self.page.locator('#checkoutError')).to_be_visible()
        expect(self.page.locator('#toast')).to_have_class('toast show')
        self.page.keyboard.press('Escape')
        self.page.locator('#dismissToast').click()
        expect(self.page.locator('[data-open-cart]')).to_be_focused()
        expect(self.page.get_by_role('button', name='Fechar aviso')).to_have_count(0)

    def test_catalog_loading_is_announced(self):
        pending = []
        self.page.unroute('**/api/produtos')
        self.page.route('**/api/produtos', lambda route: pending.append(route))
        self.page.goto(self.base)
        expect(self.page.locator('#productGrid')).to_have_attribute('aria-busy', 'true')
        expect(self.page.locator('#catalogLoading')).to_be_visible()
        expect(self.page.locator('#searchInput')).to_be_disabled()
        pending[0].fulfill(json=[PRODUCT])
        expect(self.page.locator('#productGrid article')).to_have_count(1)
        expect(self.page.locator('#catalogLoading')).to_be_hidden()
        expect(self.page.locator('#searchInput')).to_be_enabled()


if __name__ == '__main__':
    unittest.main(verbosity=2)
