# Market Atlas

**Would changing suppliers still save money if a maize buyer had to pay for a longer trip?**

[Try the interactive comparison](https://catherinemuigai.github.io/market-atlas/) · [Inspect the 81 source observations](wholesale.csv)

A 90 kg bag of white dry maize cost KSh 5,200.20 at Kibuye and KSh 4,599.90 at Kangemi in the February 2026 observations. The gap was KSh 600.30. With example trips of KSh 250 and KSh 750, only **KSh 100.30** of that advantage remained.

How consistent was it? Both markets had maize prices in **5 of 26 months**. Under those same assumptions, Kangemi cost less in three. The remaining 21 months cannot support a comparison. That gap in the evidence matters more than the apparent win rate.

| Matched month | Savings from switching to Kangemi, KSh |
| --- | ---: |
| Dec 2024 | −550.40 |
| Jan 2025 | −43.70 |
| Jul 2025 | 50.35 |
| Aug 2025 | 300.10 |
| Feb 2026 | 100.30 |

## Try a decision

1. Open the demo or save `index.html` and open it offline. Everything runs in your browser.
2. Set trip B to 850.30. Both totals now equal KSh 5,450.20. Raise the cost by one cent to see which market wins.
3. Reset, then select January 2025 in the chart. The cheaper bag loses after transport. Increase the load to two bags to test how sharing one trip changes the result.
4. Select a dot in the coverage strip. A missing quote stops the comparison. Use the suggested matched month to recover.

## Where the numbers come from

The World Food Programme publishes [Kenya Food Prices via HDX](https://data.humdata.org/dataset/wfp-food-prices-for-kenya) under Creative Commons Attribution for Intergovernmental Organisations (CC BY-IGO), according to the [upstream manifest](https://github.com/CatherineMuigai/soko-ledger/blob/main/data/source.json). The snapshot used the Electric Sheep Africa mirror pinned there. No endorsement is implied.

Market Atlas takes every wholesale row from [Soko Ledger’s historical CSV](https://github.com/CatherineMuigai/soko-ledger/blob/main/data/market_prices.csv), preserving the original fields. The source Git blob is `efedabd01451c2100b68fccab95f37f344f47998`. To reproduce the subset, keep the header and filter `price_type` to `Wholesale` without changing row order. The 775 source rows yield 81 observations, eight market IDs and two products. The page embeds a compact copy with month, ID, product and bag price in cents.

Soko compares an entire basket. Atlas holds a single crop, package size and pair of markets fixed across time. It uses distinct market IDs even where names match. The county tiles are a schematic based on market labels. The snapshot has no coordinates. No travel distances, routes or fares were inferred.

## Method and limits

- White dry maize uses 90 kg bags. White Irish potatoes use 50 kg bags. Integer cent calculations retain the original package price. Displayed per-kilo rates are rounded.
- Delivered cost is the number of bags times the observed bag price plus one round trip per load. Savings equal A’s cost minus B’s cost. B breaks even when its trip equals A’s total less B’s goods cost.
- The chart pairs records by crop and calendar month. A month needs both prices. The model rejects duplicate keys and never substitutes a neighbouring month.
- Prices are historical. Trial trip costs are fictional and held constant. The comparison ignores quality, stock, vehicle capacity and changes in transport prices. Observations are too sparse to predict future savings.

## Verification

Run `node verify.mjs` with Node.js 22 or newer. It checks the CSV fingerprint, embedded observations, worked example, missing prices and 2,912 ordered pair, crop and month combinations. It also tests reversal symmetry, invalid inputs and cent-level ties.

Optional browser checks use Playwright with Chromium. Set `CHROME_BIN` if using an existing Chrome executable, then run `node verify.mjs --browser`. The checks exercise the offline interface at five viewport widths, including a 320 px phone.
