# BoughtTogether

BoughtTogether suggests products by looking at what other customers put in the same order. It runs as a TypeScript API backed by SQLite. The [ranking query](src/recommendations.ts) reads the order tables directly, so a new order can change the next response.

## Run locally

From the project directory, with Node.js 20+ and npm installed, run these commands.

```sh
npm install
npm run build
npm run seed
npm start
```

The seed creates `data/recommendations.db` with five customers, six products, and eight orders. The API listens on port 3000 by default. Open [customer 1’s recommendations](http://localhost:3000/api/customers/1/recommendations) to try it.

During development, `npm run dev` rebuilds the TypeScript files and starts the API. Run it again after editing the source.

## Why does chai rank first?

In the [sample orders](sql/seed.sql), Asha (customer 1) has bought coffee beans, a filter, a mug, and chocolate. Two other customers bought Masala Chai Blend alongside something Asha has bought. Between those two orders they bought three units of chai.

Each matching order contributes 3 points, each distinct buyer contributes 1, and each unit of the suggested product contributes 0.25. Here’s the result for Asha on a freshly seeded database.

| Suggested product | Matching orders | Distinct buyers | Units | Score |
| --- | ---: | ---: | ---: | ---: |
| Masala Chai Blend | 2 | 2 | 3 | 8.75 |
| Digital Kitchen Scale | 1 | 1 | 1 | 4.25 |

An order counts once even if several items match Asha’s purchase history. Products she already bought and inactive products are excluded. A customer with no orders gets an empty list.

Add `?limit=1` to get just the top recommendation. The default limit is 5. Integer limits are clamped to 1–20, and invalid values return `400`.

To see pair counts across all customers, open [product affinity](http://localhost:3000/api/analytics/product-affinity). For a server status check, use [`/health`](http://localhost:3000/health).

## Try a new order

With the server running, paste this into PowerShell to record a purchase of coffee beans and three kitchen scales.

```powershell
Invoke-RestMethod -Method Post -Uri http://localhost:3000/api/orders -ContentType 'application/json' -Body @'
{
  "externalOrderId": "store-1001",
  "customerId": 2,
  "orderedAt": "2026-02-20T10:00:00Z",
  "items": [
    { "productId": 1, "quantity": 1, "unitPriceCents": 1299 },
    { "productId": 5, "quantity": 3, "unitPriceCents": 2499 }
  ]
}
'@
```

Refresh Asha’s recommendations. The scale now scores **9.00** and moves ahead of chai. Sending the same order again returns the original order ID and leaves the score at 9.00.

Use existing customer and product IDs, a UTC timestamp, and the price paid per unit in cents. A new order returns `201`. A retry with the same data returns `200`, even if the items are reordered. Reusing an external ID for different data returns `409`. Invalid fields or duplicate items return `400`, and an unknown customer or product returns `404`.
