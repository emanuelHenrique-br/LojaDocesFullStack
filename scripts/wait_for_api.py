"""Aguarda a API e a conexão com o banco, com prazo limitado para o CI."""
import argparse
import json
import time
import urllib.error
import urllib.request

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--url', default='http://127.0.0.1:5087')
args = parser.parse_args()
deadline = time.monotonic() + 60
while time.monotonic() < deadline:
    try:
        with urllib.request.urlopen(args.url.rstrip('/') + '/api', timeout=2) as response:
            if response.status == 200 and json.load(response).get('bancoDeDados') == 'conectado':
                print('API e PostgreSQL disponíveis.')
                break
    except (urllib.error.URLError, TimeoutError, ValueError):
        pass
    time.sleep(1)
else:
    raise SystemExit('A API não ficou disponível em 60 segundos. Consulte api.log.')
