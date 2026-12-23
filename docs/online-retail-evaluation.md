# BoughtTogether on UCI Online Retail

Using October purchases to recommend five products per customer, BoughtTogether correctly suggested 459 products that customers bought in November. The previous ranking made 354 correct suggestions from the same 2,965 slots. Precision@5 rose from 11.9% to 15.5%.

| Top-five measure | Basket overlap | Previous ranking | October bestsellers |
| --- | ---: | ---: | ---: |
| Customers with at least one match | 48.7% | 39.3% | 32.7% |
| Suggested products later purchased (precision) | 15.5% | 11.9% | 9.0% |
| Share of relevant purchases recovered per customer (mean recall) | 4.5% | 3.0% | 2.1% |

## Choosing the ranking

The previous score rewarded matching orders, distinct buyers, and units sold. To choose a replacement, we used September invoices as history and October purchases as labels. We compared six alternatives that varied the weight given to basket overlap, rare products, and the closest matching baskets. Each alternative used the same customers and five recommendation slots per customer. Empty slots counted as misses.

The highest precision came from adding `overlap² / basket size` for each basket containing a candidate. Both counts use distinct products. In validation, this rule matched 298 of 2,325 slots (12.8%) against 213 (9.2%) for the previous rule. We then applied the selected formula to the October database and scored the original November cohort, with no further tuning.

## What counted

The source was Daqing Chen’s *Online Retail*, a public dataset of invoices from a UK retailer, licensed under CC BY 4.0. This evaluation used September through November 2011. [Dataset and license](https://archive.ics.uci.edu/dataset/352/online-retail)

The October database contains 1,903 invoices, 1,361 customers, and 2,617 products. For the November evaluation all three methods saw only those invoices. Each method excluded the customer’s October purchases. The bestseller baseline ranked the remaining products by the number of October invoices containing each one, breaking ties by product ID.

November supplied 2,642 invoices from 1,660 customers. Of those customers, 616 had an October purchase history. The 593 evaluated customers also bought at least one product in November that was in the October catalog and new to them relative to October. Each distinct such product counted once per customer, regardless of quantity. All three methods returned five suggestions per customer. The bestseller baseline recorded 267 matches.

The import kept identified customers, numeric invoice numbers, stock codes consisting of five digits with optional letters, named products, positive quantities, and positive prices in pence. Repeated SKU lines within an invoice were combined. Returns and cancellations were excluded, so results measure gross purchases. Customer names and email addresses in the local API are placeholders. Prices are in GBP.

## Try the real-data example

From the project directory, use the evaluation database generated locally and start the API in PowerShell.

```powershell
$env:RECOMMENDATIONS_DB = 'data/online-retail-oct-2011.db'
npm run dev
```

Open [customer 17419’s recommendations](http://localhost:3000/api/customers/17419/recommendations). The customer later bought two of the suggestions, the Keep Calm doormat (rank 2, SKU `23284`) and the Retrospot ceramic tea set (rank 5, SKU `22139`). The database contains October purchases only.

This is a one-month holdout at one retailer. It measures how often suggestions anticipate later purchases among returning customers with eligible products. Measuring whether showing a suggestion changes what someone buys would require an online experiment.
