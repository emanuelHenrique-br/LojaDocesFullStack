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

def conferir_imagens(page):
    for imagem in page.locator('main img').all():
        imagem.scroll_into_view_if_needed()
        expect(imagem).to_have_js_property('complete', True)
        assert imagem.evaluate('(img) => img.naturalWidth > 0'), imagem.get_attribute('src')
    page.evaluate('window.scrollTo({top: 0, behavior: "instant"})')
    page.evaluate('document.fonts.ready')

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True, channel=args.browser)
    context = browser.new_context(viewport={'width': 1440, 'height': 1000}, locale='pt-BR')
    page = context.new_page()
    page.goto(args.url, wait_until='networkidle')
    expect(page.locator('#productGrid article').first).to_be_visible()
    conferir_imagens(page)
    page.screenshot(path=str(root / 'docs/preview-desktop.png'), full_page=True)
    page.locator('[data-add="1"]').click()
    page.locator('[data-open-cart]').first.click()
    expect(page.locator('#cartDrawer')).to_have_class('cart-drawer open')
    with page.expect_response(lambda response: '/api/pedidos' in response.url and response.request.method == 'POST') as received:
        page.locator('#checkoutButton').click()
    assert received.value.status == 201
    order = received.value.json()
    assert order['total'] > 0
    expect(page.locator('#orderConfirmation')).to_be_visible()
    expect(page.locator('#orderNumber')).to_have_text(order['id'])
    expect(page.locator('#orderItems li')).to_have_count(len(order['itens']))
    saved = context.request.get(args.url.rstrip('/') + '/api/pedidos/' + order['id'])
    assert saved.status == 200 and saved.json()['total'] == order['total']
    page.set_viewport_size({'width': 390, 'height': 844})
    page.reload(wait_until='networkidle')
    expect(page.locator('#productGrid article')).to_have_count(6)
    conferir_imagens(page)
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), 'Overflow horizontal no celular'
    page.screenshot(path=str(root / 'docs/preview-mobile.png'), full_page=True)
    browser.close()
print('CatÃ¡logo, carrinho, pedido persistido e layout mÃ³vel: OK.')
