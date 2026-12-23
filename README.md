# BoughtTogether

A from-scratch recommendation system that uses relational customer, order, order-item, and product data to identify products commonly bought together.

## Recommendation approach

The first version uses explainable co-purchase scoring:

`score = matching_orders × 3 + unique_buyers × 1 + units_sold × 0.25`

For a customer, products already purchased are excluded. Remaining products are scored when they appeared in an order containing at least one product from that customer's history. This makes the result easy to inspect and gives us a strong database-oriented baseline before adding collaborative filtering or ML.

## Requirements

- Node.js 20+
- npm

## Run

```powershell
npm install
npm run build
npm run seed
npm start
```

Then open:

- `http://localhost:3000/health`
- `http://localhost:3000/api/customers/1/recommendations`
- `http://localhost:3000/api/analytics/product-affinity`

## Record an order

Send `POST /api/orders` with `Content-Type: application/json` using existing customer and product IDs. Use the ID from your order system as `externalOrderId`. Send `orderedAt` in UTC with seconds and optional milliseconds, and send the price paid per unit in cents.

```json
{
  "externalOrderId": "store-1001",
  "customerId": 2,
  "orderedAt": "2026-02-20T10:00:00Z",
  "items": [
    { "productId": 1, "quantity": 1, "unitPriceCents": 1299 },
    { "productId": 5, "quantity": 2, "unitPriceCents": 2499 }
  ]
}
```

The endpoint returns `201 Created` with `orderId` and `externalOrderId`. Retries with the same order data return `200 OK` and the original ID, even if the items are listed in a different order. Reusing the ID with different order data returns `409 Conflict`. Invalid fields or duplicate product IDs return `400 Bad Request`. An unknown customer or product returns `404 Not Found`. Recommendations and product affinity use the order as soon as it is saved.

## Project structure

- `sql/schema.sql` — normalized SQLite schema and indexes
- `sql/seed.sql` — demo customers, products, orders, and order items
- `src/recommendations.ts` — co-purchase recommendation query and scoring
- `src/orders.ts` — order validation and transactional ingestion
- `src/server.ts` — HTTP API
- `data/recommendations.db` — generated local database, ignored by Git

## Next milestones

1. Add time decay so recent purchases weigh more heavily.
2. Add category diversity and price-range constraints.
3. Add offline evaluation with precision@K and recall@K.
4. Move from SQLite to PostgreSQL for production workloads.
