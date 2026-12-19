import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const output = join(root, 'dist');
mkdirSync(output, { recursive: true });
for (const file of ['index.html', 'tokens.css', 'style.css', 'javascript.js', 'assets']) {
  cpSync(join(root, 'front', file), join(output, file), { recursive: true });
}
writeFileSync(join(output, 'site-config.js'), 'window.DOCERIA_CONFIG = { demonstracao: true };\n');
console.log('Frontend estático pronto em dist/: catálogo e sacola, sem chamadas à API.');
