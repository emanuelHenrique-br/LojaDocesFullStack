"""Verifica a API e cria um pedido de teste no banco configurado."""
import argparse
import json
import urllib.request
import urllib.error

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--url', default='http://localhost:5087')
base = parser.parse_args().url.rstrip('/')

def request(path, data=None):
    body = json.dumps(data).encode() if data is not None else None
    req = urllib.request.Request(base + path, data=body, headers={'Content-Type': 'application/json'})
    try:
        with urllib.request.urlopen(req, timeout=15) as response:
            return response.status, json.load(response)
    except urllib.error.HTTPError as error:
        return error.code, error.read().decode()

status, health = request('/api')
assert status == 200 and health['bancoDeDados'] == 'conectado'
status, products = request('/api/produtos')
assert status == 200 and products
product = products[0]
for invalid in [[], [{'produtoId': 0, 'quantidade': 1}],
                [{'produtoId': product['id'], 'quantidade': -1}],
                [{'produtoId': product['id'], 'quantidade': 2147483647}], [None]]:
    status, _ = request('/api/pedidos', {'itens': invalid})
    assert status == 400, (invalid, status)
status, _ = request('/api/pedidos', {'itens': [{'produtoId': 2147483647, 'quantidade': 1}]})
assert status == 400
status, order = request('/api/pedidos', {'itens': [
    {'produtoId': product['id'], 'quantidade': 1, 'precoUnitario': 0},
    {'produtoId': product['id'], 'quantidade': 1}
]})
assert status == 201
assert len(order['itens']) == 1 and order['itens'][0]['quantidade'] == 2
assert abs(order['total'] - 2 * product['preco']) < 0.001
status, saved = request('/api/pedidos/' + order['id'])
assert status == 200 and saved['id'] == order['id'] and saved['total'] == order['total']
print('API, validação, preço calculado no servidor e pedido persistido: OK.')
