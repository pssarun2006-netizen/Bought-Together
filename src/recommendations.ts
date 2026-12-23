import { db } from './db.js';

export type Recommendation = {
  productId: number;
  sku: string;
  name: string;
  category: string;
  priceCents: number;
  score: number;
  reason: string;
};

export function getRecommendations(customerId: number, limit = 5): Recommendation[] {
  const sql = `
    WITH customer_products AS (
      SELECT DISTINCT oi.product_id
      FROM orders o JOIN order_items oi ON oi.order_id = o.id
      WHERE o.customer_id = @customerId
    ), matching_baskets AS MATERIALIZED (
      SELECT oi.order_id, COUNT(*) AS overlap,
        (SELECT COUNT(*) FROM order_items basket WHERE basket.order_id = oi.order_id) AS basket_size
      FROM order_items oi
      JOIN customer_products history ON history.product_id = oi.product_id
      GROUP BY oi.order_id
    )
    SELECT p.id AS productId, p.sku, p.name, p.category, p.price_cents AS priceCents,
      ROUND(SUM(1.0 * b.overlap * b.overlap / b.basket_size), 8) AS score,
      COUNT(*) AS coOrders
    FROM matching_baskets b
    JOIN order_items oi ON oi.order_id = b.order_id
    JOIN products p ON p.id = oi.product_id
    WHERE p.active = 1 AND p.id NOT IN (SELECT product_id FROM customer_products)
    GROUP BY p.id
    ORDER BY score DESC, productId ASC
    LIMIT @limit;
  `;

  const rows = db.prepare(sql).all({ customerId, limit }) as Array<Omit<Recommendation, 'reason'> & { coOrders: number }>;
  return rows.map((row) => ({
    productId: row.productId,
    sku: row.sku,
    name: row.name,
    category: row.category,
    priceCents: row.priceCents,
    score: row.score,
    reason: `Bought alongside a previous purchase in ${row.coOrders} order${row.coOrders === 1 ? '' : 's'}.`
  }));
}

export function getProductAffinity(): unknown[] {
  return db.prepare(`
    SELECT a.name AS product, b.name AS oftenBoughtWith,
      COUNT(DISTINCT oi1.order_id) AS orderCount
    FROM order_items oi1
    JOIN order_items oi2 ON oi1.order_id = oi2.order_id AND oi1.product_id < oi2.product_id
    JOIN products a ON a.id = oi1.product_id
    JOIN products b ON b.id = oi2.product_id
    GROUP BY oi1.product_id, oi2.product_id
    ORDER BY orderCount DESC, product ASC
  `).all();
}
