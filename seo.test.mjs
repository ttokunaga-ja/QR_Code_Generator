import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = file => readFileSync('build/' + file, 'utf8');
const origin = 'https://qr.takumi-tokunaga.com';
for (const [path, text] of [['/', 'QR Code Generator'], ['/faq/', 'ゲスト用Wi-Fi'], ['/policy/', 'Wi-Fi情報を使うとき']]) {
  test(path, () => {
    const html = read(path.slice(1) + 'index.html');
    const url = origin + path;
    assert.ok(read('sitemap.xml').includes(`<loc>${url}</loc>`));
    assert.ok(html.includes(`rel="canonical" href="${url}"`));
    assert.ok(html.includes(`property="og:url" content="${url}"`));
    assert.ok(html.split('<body>')[1].includes(text));
    if (path !== '/') {
      assert.ok(read('_headers').includes(`Link: <${url}>; rel="canonical"`));
      assert.ok(read('index.html').includes(`href="${path}"`));
    }
  });
}
