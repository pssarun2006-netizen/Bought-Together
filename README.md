# BoughtTogether

BoughtTogether suggests products by looking at what other customers put in the same order. It runs as a TypeScript API backed by SQLite. The [ranking query](src/recommendations.ts) reads the order tables directly, so a new order can change the next response.

On the November 2011 UCI Online Retail holdout, **precision@5 rose from 11.9% to 15.5%**. Across the same 593 customers and 2,965 suggestions, the new ranking matched 459 later purchases, up from 354. Recommending October bestsellers scored 9.0%. [Evaluation and methodology](docs/online-retail-evaluation.md)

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

Set `RECOMMENDATIONS_DB` to a different SQLite file to run the API against another dataset. The default is `data/recommendations.db`.

## Why does chai rank first?

In the [sample orders](sql/seed.sql), Asha (customer 1) has bought coffee beans, a filter, a mug, and chocolate. Two baskets contain chai alongside something Asha bought. One contains coffee, chocolate, and chai. The other contains chocolate and chai.

Each basket contributes `overlap² / basket size` to the score of each suggested product in it. Overlap is the number of distinct products in the basket that Asha has bought. Basket size also counts distinct products, so buying a hundred units of one item has the same effect as buying one.

| Suggested product | Contributions from matching baskets | Score (rounded) |
| --- | --- | ---: |
| Masala Chai Blend | 2²/3 + 1²/2 | 1.83 |
| Digital Kitchen Scale | 2²/3 | 1.33 |

An order counts once even if several items match Asha’s purchase history. Products she already bought and inactive products are excluded. A customer with no orders gets an empty list.

Add `?limit=1` to get just the top recommendation. The default limit is 5. Integer limits are clamped to 1–20, and invalid values return `400`.

To see pair counts across all customers, open [product affinity](http://localhost:3000/api/analytics/product-affinity). For a server status check, use [`/health`](http://localhost:3000/health).

## Try a new order

With the server running, paste this into PowerShell to record a purchase of coffee beans, a filter, and three kitchen scales.

```powershell
Invoke-RestMethod -Method Post -Uri http://localhost:3000/api/orders -ContentType 'application/json' -Body @'
{
  "externalOrderId": "store-1002",
  "customerId": 2,
  "orderedAt": "2026-02-20T10:00:00Z",
  "items": [
    { "productId": 1, "quantity": 1, "unitPriceCents": 1299 },
    { "productId": 2, "quantity": 1, "unitPriceCents": 899 },
    { "productId": 5, "quantity": 3, "unitPriceCents": 2499 }
  ]
}
'@
```

Refresh Asha’s recommendations. The coffee and filter both match her history, so the basket adds another 2²/3 to the scale’s score. The scale moves ahead of chai with a score of **2.67** (rounded). Sending the same order again returns the original order ID and leaves the ranking unchanged.

Use existing customer and product IDs, a UTC timestamp, and the price paid per unit in cents. A new order returns `201`. A retry with the same data returns `200`, even if the items are reordered. Reusing an external ID for different data returns `409`. Invalid fields or duplicate items return `400`, and an unknown customer or product returns `404`.

## License

BoughtTogether’s code is available under the [MIT License](LICENSE). Daqing Chen’s Online Retail dataset is licensed under CC BY 4.0. [Dataset and attribution](docs/online-retail-evaluation.md#what-counted)
