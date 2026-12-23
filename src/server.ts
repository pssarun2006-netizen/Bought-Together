import express from 'express';
import { db, initializeDatabase } from './db.js';
import { ingestOrder, parseOrder } from './orders.js';
import { getProductAffinity, getRecommendations } from './recommendations.js';

initializeDatabase();
const app = express();
app.use(express.json());

app.get('/health', (_req, res) => res.json({ status: 'ok' }));

app.post('/api/orders', (req, res) => {
  const order = parseOrder(req.body);
  if (typeof order === 'string') return res.status(400).json({ error: order });

  const result = ingestOrder(order);
  if ('error' in result) return res.status(result.status).json({ error: result.error });
  return res.status(result.status).json({ orderId: result.orderId, externalOrderId: order.externalOrderId });
});

app.get('/api/customers/:id/recommendations', (req, res) => {
  const customerId = Number(req.params.id);
  if (!Number.isInteger(customerId) || customerId <= 0) return res.status(400).json({ error: 'Customer id must be a positive integer.' });

  const rawLimit = req.query.limit ?? '5';
  const requestedLimit = typeof rawLimit === 'string' && rawLimit.trim() !== '' ? Number(rawLimit) : NaN;
  if (!Number.isInteger(requestedLimit)) return res.status(400).json({ error: 'limit must be a single integer.' });
  const limit = Math.min(Math.max(requestedLimit, 1), 20);

  const customer = db.prepare('SELECT id, name, email FROM customers WHERE id = ?').get(customerId);
  if (!customer) return res.status(404).json({ error: 'Customer not found.' });
  return res.json({ customer, recommendations: getRecommendations(customerId, limit) });
});

app.get('/api/analytics/product-affinity', (_req, res) => res.json({ pairs: getProductAffinity() }));

const port = Number(process.env.PORT ?? 3000);
app.listen(port, () => console.log(`Recommendation API listening on http://localhost:${port}`));
