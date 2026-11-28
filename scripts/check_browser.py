"""Confere catÃ¡logo -> carrinho -> pedido -> consulta persistida com Playwright."""
import argparse
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--url', default='http://localhost:5087')
parser.add_argument('--browser', default=None, help='Canal opcional, por exemplo msedge.')
args = parser.parse_args()
root = Path(__file__).resolve().parent.parent
(root / 'docs').mkdir(exist_ok=True)
with sync_playwright() as p:
    browser = p.chromium.launch(headless=True, channel=args.browser)
    context = browser.new_context(viewport={'width': 1440, 'height': 1000}, locale='pt-BR')
    page = context.new_page()
    page.goto(args.url, wait_until='networkidle')
    expect(page.locator('#productGrid article').first).to_be_visible()
    page.screenshot(path=str(root / 'docs/preview-desktop.png'), full_page=True)
    page.locator('[data-add="1"]').click()
    page.locator('[data-open-cart]').first.click()
    expect(page.locator('#cartDrawer')).to_have_class('cart-drawer open')
    with page.expect_response(lambda response: '/api/pedidos' in response.url and response.request.method == 'POST') as received:
        page.locator('#checkoutButton').click()
    assert received.value.status == 201
    order = received.value.json()
    assert order['total'] > 0
    saved = context.request.get(args.url.rstrip('/') + '/api/pedidos/' + order['id'])
    assert saved.status == 200 and saved.json()['total'] == order['total']
    page.set_viewport_size({'width': 390, 'height': 844})
    page.reload(wait_until='networkidle')
    page.evaluate('window.scrollTo(0, 0)')
    page.wait_for_timeout(200)
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), 'Overflow horizontal no celular'
    page.screenshot(path=str(root / 'docs/preview-mobile.png'), full_page=True)
    browser.close()
print('CatÃ¡logo, carrinho, pedido persistido e layout mÃ³vel: OK.')
