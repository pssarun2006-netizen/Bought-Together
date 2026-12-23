import { db } from './db.js';

type OrderItem = {
  productId: number;
  quantity: number;
  unitPriceCents: number;
};

type OrderInput = {
  externalOrderId: string;
  customerId: number;
  orderedAt: string;
  items: OrderItem[];
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isIntegerAtLeast(value: unknown, minimum: number): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= minimum;
}

export function parseOrder(input: unknown): OrderInput | string {
  if (!isRecord(input)) return 'Order must be a JSON object.';

  const { externalOrderId, customerId, orderedAt, items } = input;
  if (typeof externalOrderId !== 'string' || externalOrderId.trim() !== externalOrderId || !externalOrderId || externalOrderId.length > 128) {
    return 'externalOrderId must contain 1 to 128 characters with no surrounding whitespace.';
  }
  if (!isIntegerAtLeast(customerId, 1)) return 'customerId must be a positive integer.';
  if (typeof orderedAt !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(orderedAt)) {
    return 'orderedAt must be a UTC timestamp, such as 2026-02-20T10:00:00Z.';
  }

  const normalizedTime = orderedAt.length === 20 ? orderedAt.slice(0, -1) + '.000Z' : orderedAt;
  const timestamp = new Date(normalizedTime);
  if (!Number.isFinite(timestamp.getTime()) || timestamp.toISOString() !== normalizedTime) {
    return 'orderedAt must be a valid calendar date and time.';
  }
  if (!Array.isArray(items) || items.length === 0) return 'items must be a non-empty array.';

  const orderItems: OrderItem[] = [];
  const productIds = new Set<number>();
  for (const item of items) {
    if (!isRecord(item) || !isIntegerAtLeast(item.productId, 1) || !isIntegerAtLeast(item.quantity, 1) || !isIntegerAtLeast(item.unitPriceCents, 0)) {
      return 'Each item requires positive integer productId and quantity values and a non-negative integer unitPriceCents.';
    }
    if (productIds.has(item.productId)) return `Product ${item.productId} appears more than once.`;
    productIds.add(item.productId);
    orderItems.push({ productId: item.productId, quantity: item.quantity, unitPriceCents: item.unitPriceCents });
  }

  orderItems.sort((a, b) => a.productId - b.productId);
  return { externalOrderId, customerId, orderedAt: normalizedTime, items: orderItems };
}

type OrderResult =
  | { status: 200 | 201; orderId: number }
  | { status: 404 | 409; error: string };

const writeOrder = db.transaction((order: OrderInput): OrderResult => {
  const existing = db.prepare(`
    SELECT o.id, o.customer_id AS customerId, o.ordered_at AS orderedAt
    FROM order_references r JOIN orders o ON o.id = r.order_id
    WHERE r.external_order_id = ?
  `).get(order.externalOrderId) as { id: number; customerId: number; orderedAt: string } | undefined;

  if (existing) {
    const items = db.prepare(`
      SELECT product_id AS productId, quantity, unit_price_cents AS unitPriceCents
      FROM order_items WHERE order_id = ? ORDER BY product_id
    `).all(existing.id) as OrderItem[];
    const sameItems = items.length === order.items.length && items.every((item, index) => {
      const submitted = order.items[index];
      return item.productId === submitted.productId && item.quantity === submitted.quantity && item.unitPriceCents === submitted.unitPriceCents;
    });
    if (existing.customerId === order.customerId && existing.orderedAt === order.orderedAt && sameItems) {
      return { status: 200, orderId: existing.id };
    }
    return { status: 409, error: 'externalOrderId already belongs to a different order.' };
  }

  if (!db.prepare('SELECT 1 FROM customers WHERE id = ?').get(order.customerId)) {
    return { status: 404, error: 'Customer not found.' };
  }
  const findProduct = db.prepare('SELECT 1 FROM products WHERE id = ?');
  for (const item of order.items) {
    if (!findProduct.get(item.productId)) return { status: 404, error: `Product ${item.productId} not found.` };
  }

  const { lastInsertRowid } = db.prepare('INSERT INTO orders (customer_id, ordered_at) VALUES (?, ?)')
    .run(order.customerId, order.orderedAt);
  const insertItem = db.prepare('INSERT INTO order_items (order_id, product_id, quantity, unit_price_cents) VALUES (?, ?, ?, ?)');
  for (const item of order.items) {
    insertItem.run(lastInsertRowid, item.productId, item.quantity, item.unitPriceCents);
  }
  db.prepare('INSERT INTO order_references (external_order_id, order_id) VALUES (?, ?)')
    .run(order.externalOrderId, lastInsertRowid);
  return { status: 201, orderId: Number(lastInsertRowid) };
});

export function ingestOrder(order: OrderInput): OrderResult {
  return writeOrder.immediate(order);
}
