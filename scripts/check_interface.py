"""Revisão da interface: reflow, estados, contraste/semântica via axe e movimento."""
import argparse
import functools
import json
import re
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parent.parent
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--url', help='Sem URL, verifica o build local em dist/.')
parser.add_argument('--browser', default=None)
parser.add_argument('--capture', action='store_true', help='Atualiza as capturas desktop e mobile em docs/.')
args = parser.parse_args()
axe = ROOT / 'scripts/node_modules/axe-core/axe.min.js'
assert axe.is_file(), 'Execute npm ci --prefix scripts para instalar o auditor de acessibilidade.'


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


server = None
if args.url:
    base = args.url
else:
    assert (ROOT / 'dist/index.html').is_file(), 'Execute node scripts/build_frontend.mjs.'
    server = ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(QuietHandler, directory=str(ROOT / 'dist')))
    Thread(target=server.serve_forever, daemon=True).start()
    base = f'http://127.0.0.1:{server.server_port}'

checks = []
contrast_pairs = []


def rgba(value):
    assert value.startswith('rgb'), value
    parts = [float(number) for number in re.findall(r'[\d.]+', value)]
    return parts[:3], parts[3] if len(parts) == 4 else 1


def blend(front, back, alpha):
    return [f * alpha + b * (1 - alpha) for f, b in zip(front, back)]


def luminance(color):
    linear = [c / 255 / 12.92 if c / 255 <= .04045 else ((c / 255 + .055) / 1.055) ** 2.4 for c in color]
    return sum(c * weight for c, weight in zip(linear, [.2126, .7152, .0722]))


def measure_contrast(page, selector, label):
    sample = page.locator(selector).first.evaluate('''el => {
      const style = getComputedStyle(el);
      const backgrounds = [];
      for (let current = el; current; current = current.parentElement) {
        backgrounds.unshift(getComputedStyle(current).backgroundColor);
      }
      return {foreground: style.color, backgrounds, size: parseFloat(style.fontSize), weight: parseFloat(style.fontWeight)};
    }''')
    background = [255, 255, 255]
    for value in sample['backgrounds']:
        front, alpha = rgba(value)
        background = blend(front, background, alpha)
    foreground, alpha = rgba(sample['foreground'])
    foreground = blend(foreground, background, alpha)
    a, b = sorted([luminance(foreground), luminance(background)])
    ratio = (b + .05) / (a + .05)
    required = 3 if sample['size'] >= 24 or (sample['size'] >= 18.67 and sample['weight'] >= 700) else 4.5
    assert ratio >= required, (selector, ratio, required)
    contrast_pairs.append({'state': label, 'selector': selector, 'ratio': round(ratio, 2), 'required': required})


def reflow(page, label):
    sizes = page.evaluate('({ viewport: innerWidth, content: document.documentElement.scrollWidth })')
    assert sizes['content'] <= sizes['viewport'], (label, sizes)
    checks.append(f'{label}: sem overflow horizontal')


def audit(page, label):
    result = page.evaluate('''async () => {
      const result = await axe.run(document, {
        runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] }
      });
      return {
        violations: result.violations.map(rule => ({
          id: rule.id, impact: rule.impact,
          nodes: rule.nodes.map(node => ({ target: node.target, summary: node.failureSummary }))
        })),
        incomplete: result.incomplete.map(rule => ({id: rule.id, targets: rule.nodes.map(node => node.target)}))
      };
    }''')
    assert not result['violations'], (label, json.dumps(result['violations'], ensure_ascii=False))
    for rule in result['incomplete']:
        assert rule['id'] == 'color-contrast', (label, rule)
        for target in rule['targets']:
            assert len(target) == 1, target
            measure_contrast(page, target[0], label)
    checks.append(f'{label}: axe sem violações A/AA; pares de contraste inconclusivos calculados pelos estilos renderizados')


try:
    with sync_playwright() as p:
        browser = p.chromium.launch(channel=args.browser)
        context = browser.new_context(locale='pt-BR')
        page = context.new_page()
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto(base)
        expect(page.locator('#productGrid article')).to_have_count(6)
        page.add_script_tag(path=str(axe))
        page.evaluate('document.fonts.ready')

        for width in [320, 390, 768, 1024, 1440, 1920]:
            page.set_viewport_size({'width': width, 'height': 900})
            reflow(page, f'Viewport {width}px')
            for image in page.locator('main img').all():
                image.scroll_into_view_if_needed()
                expect(image).to_have_js_property('complete', True)
                assert image.evaluate('(el) => el.naturalWidth > 0')
            if width in [320, 1440]:
                page.evaluate('window.scrollTo({top: 0, behavior: "instant"})')
                audit(page, f'Catálogo {width}px')
                if width == 1440:
                    for selector in ['.hero__text', '.hero__proof small', '.quick-add', '.product-card__description', '.filter.active', '.search input', '.demo-notice']:
                        measure_contrast(page, selector, 'Amostras de tokens no desktop')
            if args.capture and width in [390, 1440]:
                page.evaluate('window.scrollTo({top: 0, behavior: "instant"})')
                page.screenshot(path=str(ROOT / f'docs/preview-{"mobile" if width == 390 else "desktop"}.png'), full_page=True)

        page.set_viewport_size({'width': 320, 'height': 844})
        page.locator('[data-open-cart]').click()
        expect(page.locator('[data-close-cart]').first).to_be_focused()
        audit(page, 'Sacola vazia 320px')
        page.keyboard.press('Shift+Tab')
        expect(page.get_by_role('button', name='Voltar ao cardápio')).to_be_focused()
        page.keyboard.press('Escape')

        page.locator('[data-add="1"]').click()
        expect(page.locator('[data-add="1"] .add-label')).to_have_text('Adicionado')
        page.locator('[data-open-cart]').click()
        page.locator('[data-cart-action="mais"]').click()
        expect(page.locator('[data-cart-action="mais"]')).to_be_focused()
        expect(page.locator('#cartSubtotal')).to_contain_text('139,80')
        audit(page, 'Sacola com itens 320px')
        reflow(page, 'Sacola 320px')
        if args.capture:
            page.screenshot(path=str(ROOT / 'docs/preview-cart.png'))
        page.keyboard.press('Escape')

        page.locator('#searchInput').fill('doce inexistente')
        expect(page.locator('#emptyState')).to_be_visible()
        audit(page, 'Busca sem resultados')
        page.locator('#resetFilters').click()
        expect(page.locator('#productGrid article')).to_have_count(6)
        expect(page.locator('#searchInput')).to_be_focused()

        page.set_viewport_size({'width': 1280, 'height': 900})
        page.evaluate('document.documentElement.style.fontSize = "200%"')
        reflow(page, 'Texto ampliado em 200%')
        page.locator('[data-open-cart]').click()
        expect(page.locator('[data-close-cart]').first).to_be_visible()
        page.keyboard.press('Escape')
        page.evaluate('document.documentElement.style.fontSize = ""')

        page.set_viewport_size({'width': 640, 'height': 450})
        page.locator('[data-open-cart]').click()
        expect(page.locator('#checkoutButton')).to_be_visible()
        page.keyboard.press('Escape')
        reflow(page, 'Área útil 640×450px (equivalente ao reflow de zoom 200% em 1280×900)')

        page.set_viewport_size({'width': 390, 'height': 844})
        page.evaluate('document.documentElement.dir = "rtl"')
        reflow(page, 'Espelhamento RTL')
        page.locator('[data-open-cart]').click()
        expect(page.locator('[data-close-cart]').first).to_be_visible()
        page.keyboard.press('Escape')
        page.evaluate('document.documentElement.dir = "ltr"')

        page.emulate_media(reduced_motion='reduce')
        page.locator('[data-add="2"]').click()
        expect(page.locator('[data-add="2"] .add-label')).to_have_text('Adicionado')
        page.locator('[data-open-cart]').click()
        assert page.locator('#cartDrawer').evaluate('(el) => getComputedStyle(el).transform') == 'none'
        assert page.evaluate('getComputedStyle(document.documentElement).scrollBehavior') == 'auto'
        page.keyboard.press('Escape')
        checks.append('Movimento reduzido: sem translação; feedback por texto e cor preservado')

        page.emulate_media(reduced_motion='no-preference')
        page.locator('[data-open-cart]').click()
        frames = page.evaluate('''() => document.getAnimations().map(animation => {
          animation.playbackRate = 0.1;
          animation.pause();
          const duration = Number(animation.effect.getTiming().duration);
          animation.currentTime = duration / 2;
          return { target: animation.effect.target.id, duration, frames: animation.effect.getKeyframes() };
        })''')
        assert any(frame['target'] == 'cartDrawer' for frame in frames), 'Transição do drawer não encontrada'
        page.locator('[data-close-cart]').first.dispatch_event('click')
        page.evaluate('document.getAnimations().forEach(animation => animation.finish())')
        expect(page.locator('#cartDrawer')).to_have_attribute('aria-hidden', 'true')
        checks.append('Drawer: inspecionado a 0,1×, pausado no meio e revertido sem perder o estado')
        assert not errors, errors
        browser.close()
finally:
    if server:
        server.shutdown()
        server.server_close()

print(json.dumps({'checks': checks, 'contrast_pairs': contrast_pairs, 'javascript_errors': errors}, ensure_ascii=False, indent=2))
