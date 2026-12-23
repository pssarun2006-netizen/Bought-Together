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
    ), candidate_scores AS (
      SELECT p.id AS product_id, p.sku, p.name, p.category, p.price_cents,
        COUNT(DISTINCT o.id) AS co_orders,
        COUNT(DISTINCT o.customer_id) AS unique_buyers,
        SUM(oi.quantity) AS units_sold,
        ROUND(
          COUNT(DISTINCT o.id) * 3.0 +
          COUNT(DISTINCT o.customer_id) * 1.0 +
          SUM(oi.quantity) * 0.25, 2
        ) AS score
      FROM order_items oi
      JOIN orders o ON o.id = oi.order_id
      JOIN products p ON p.id = oi.product_id
      WHERE p.active = 1
        AND p.id NOT IN (SELECT product_id FROM customer_products)
        AND EXISTS (
          SELECT 1 FROM order_items source_item
          WHERE source_item.order_id = oi.order_id
            AND source_item.product_id IN (SELECT product_id FROM customer_products)
        )
      GROUP BY p.id
    )
    SELECT product_id AS productId, sku, name, category, price_cents AS priceCents,
      score, co_orders AS coOrders, unique_buyers AS uniqueBuyers
    FROM candidate_scores
    ORDER BY score DESC, productId ASC
    LIMIT @limit;
  `;

  const rows = db.prepare(sql).all({ customerId, limit }) as Array<Recommendation & { coOrders: number; uniqueBuyers: number }>;
  return rows.map((row) => ({
    productId: row.productId,
    sku: row.sku,
    name: row.name,
    category: row.category,
    priceCents: row.priceCents,
    score: row.score,
    reason: `Frequently purchased with items in this customer's history (${row.coOrders} matching order${row.coOrders === 1 ? '' : 's'}).`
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
