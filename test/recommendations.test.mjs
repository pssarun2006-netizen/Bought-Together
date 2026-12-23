import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmdirSync, unlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';

test('basket overlap changes the ranking while bulk quantities do not', async (t) => {
  const directory = mkdtempSync(path.join(tmpdir(), 'bought-together-test-'));
  const databasePath = path.join(directory, 'orders.db');
  process.env.RECOMMENDATIONS_DB = databasePath;
  const { db, initializeDatabase } = await import('../dist/db.js');
  t.after(() => {
    db.close();
    unlinkSync(databasePath);
    rmdirSync(directory);
  });
  const { getRecommendations } = await import('../dist/recommendations.js');
  const { ingestOrder } = await import('../dist/orders.js');
  initializeDatabase();
  db.exec(readFileSync(new URL('../sql/seed.sql', import.meta.url), 'utf8'));

  const scores = () => getRecommendations(1).map(({ productId, score }) => [productId, score]);
  assert.deepEqual(scores(), [[4, 1.83333333], [5, 1.33333333]]);
  db.prepare('UPDATE order_items SET quantity = 1000 WHERE product_id = 5').run();
  assert.deepEqual(scores(), [[4, 1.83333333], [5, 1.33333333]]);

  const result = ingestOrder({
    externalOrderId: 'another-coffee-order', customerId: 2, orderedAt: '2026-02-20T10:00:00.000Z',
    items: [
      { productId: 1, quantity: 1, unitPriceCents: 1299 },
      { productId: 2, quantity: 1, unitPriceCents: 899 },
      { productId: 5, quantity: 3, unitPriceCents: 2499 }
    ]
  });
  assert.equal(result.status, 201);
  assert.deepEqual(scores(), [[5, 2.66666667], [4, 1.83333333]]);
});
