"""Verifica a demonstração estática local ou publicada, sem simular uma API."""
import argparse
import functools
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import sync_playwright, expect

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--url', help='Endereço público; sem ele, serve a pasta dist localmente.')
parser.add_argument('--browser', default=None, help='Canal opcional, por exemplo msedge.')
args = parser.parse_args()
root = Path(__file__).resolve().parent.parent
server = None

class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass

if args.url:
    base = args.url
else:
    assert (root / 'dist/index.html').is_file(), 'Execute node scripts/build_frontend.mjs antes.'
    server = ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(QuietHandler, directory=str(root / 'dist')))
    Thread(target=server.serve_forever, daemon=True).start()
    base = f'http://127.0.0.1:{server.server_port}'

try:
    with sync_playwright() as p:
        browser = p.chromium.launch(channel=args.browser)
        context = browser.new_context(viewport={'width': 390, 'height': 844}, locale='pt-BR')
        page = context.new_page()
        api_requests = []
        errors = []
        page.on('request', lambda req: api_requests.append(req.url) if '/api/' in req.url else None)
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto(base)
        expect(page.locator('#demoNotice')).to_be_visible()
        expect(page.locator('#productGrid article')).to_have_count(6)
        for image in page.locator('main img').all():
            image.scroll_into_view_if_needed()
            expect(image).to_have_js_property('complete', True)
            assert image.evaluate('(img) => img.naturalWidth > 0'), image.get_attribute('src')
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), 'Overflow no celular'
        page.locator('#searchInput').fill('Trufa')
        expect(page.locator('#productGrid article')).to_have_count(1)
        page.locator('[data-add]').click()
        page.locator('[data-open-cart]').click()
        expect(page.locator('#checkoutButton')).to_be_disabled()
        expect(page.locator('#checkoutNote')).to_contain_text('Nenhum pedido será enviado')
        page.locator('[data-cart-action="mais"]').click()
        expect(page.locator('#cartCount')).to_have_text('2')
        page.keyboard.press('Escape')
        expect(page.locator('[data-open-cart]')).to_be_focused()
        page.reload()
        expect(page.locator('#cartCount')).to_have_text('2')
        page.locator('[data-open-cart]').click()
        page.locator('[data-cart-action="remover"]').click()
        expect(page.locator('#cartCount')).to_have_text('0')
        page.keyboard.press('Escape')
        page.set_viewport_size({'width': 1440, 'height': 1000})
        expect(page.locator('#productGrid article')).to_have_count(6)
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), 'Overflow no desktop'
        assert api_requests == [], f'A demonstração tentou chamar API: {api_requests}'
        assert errors == [], errors
        browser.close()
    print('Demonstração: catálogo, imagens, busca, sacola, persistência, teclado e ausência de chamadas à API: OK.')
finally:
    if server:
        server.shutdown()
        server.server_close()
