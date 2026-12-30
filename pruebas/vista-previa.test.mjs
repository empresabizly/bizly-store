import { test } from 'node:test';
import assert from 'node:assert/strict';
import { withPreview, BOTS } from '../functions/_tienda.js';

const HTML = '<html><head><title>Bizly</title><meta name="description" content="x" /></head><body></body></html>';
const str = (v) => ({ stringValue: v });

test('vista previa de tienda y producto, sin dejar pasar código', async () => {
  globalThis.fetch = async (url) => {
    if (url.endsWith(':runQuery')) return { ok: true, json: async () => [{ document: { fields: { id: str('luna'), name: str('Luna propia') } } }] };
    const fields = url.endsWith('/businesses/luna')
      ? { id: str('luna'), name: str('Luna "&" <script>'), tagline: str('Hola') }
      : url.endsWith('/products/p1')
      ? { businessId: str('luna'), available: { booleanValue: true }, name: str('Ámbar'), price: { integerValue: '1290' }, imageUrl: str('https://res.cloudinary.com/a/image/upload/v1/b.png') }
      : null;
    return { ok: !!fields, json: async () => ({ fields }) };
  };
  const store = await withPreview(HTML, 'https://x.pages.dev/tienda/luna');
  assert.match(store, /og:title" content="Luna &quot;&amp;&quot; &lt;script&gt;"/);
  assert.equal(store.match(/<title>/g).length, 1);
  assert.ok(!store.includes('<script>'));

  const product = await withPreview(HTML, 'https://x.pages.dev/tienda/luna/producto/p1');
  assert.match(product, /Ámbar \|/);
  assert.match(product, /\$1,290 MXN/);
  assert.match(product, /upload\/f_jpg,q_auto,c_fill,w_1200,h_630\/v1/);
  assert.equal(await withPreview(HTML, 'https://x.pages.dev/tienda/nadie'), null);
  assert.match(await withPreview(HTML, 'https://x.pages.dev/luna/producto/p1'), /Ámbar \|/);
  assert.equal(await withPreview(HTML, 'https://x.pages.dev/'), null);
  const own = await withPreview(HTML, 'https://www.luna.com/producto/p1');
  assert.match(own, /Ámbar \| Luna propia/);
  assert.match(own, /og:url" content="https:\/\/www\.luna\.com\/producto\/p1"/);
  assert.ok(BOTS.test('WhatsApp/2.23') && !BOTS.test('Mozilla/5.0 (Linux; Android 14) Chrome/120'));
});
