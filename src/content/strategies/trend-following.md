---
title: "Trend following"
seoTitle: "Trend following strategy for binary options"
description: "Trade in the direction the price is already moving"
order: 2
chart: "trend"
caption: "The curved line is the moving average, and the price climbs in waves around it. The circle marks an entry after a dip, and the square marks the expiry."
facts: [["Markets","Major currency pairs, gold, indices"],["Trade length","15 minutes to several hours"],["Weak spot","Markets that move sideways"]]
brokers: ["long-expiry","highest-payout"]
updated: "29 December 2026"
---
A trend is a price that keeps making higher highs and higher lows, or the reverse. Trend followers do not try to guess the turn. They wait for a pause and join the move.

## The idea

Prices rarely move in a straight line. In a rising market they climb, dip and climb again. Buying after a dip gives you a better starting price than buying at the top of a climb. With a binary option, the starting price is all that counts.

## Example rules

1. Use a 15-minute chart with a 20-period and a 50-period moving average.
2. Only choose "higher" when the 20 is above the 50 and both are rising.
3. Wait for the price to fall back to the 20-period average.
4. Enter when a candle closes back above that average.
5. Set the expiry to three or four candles, which is 45 to 60 minutes here.

Reverse every rule for a falling market.

## Why the trade length matters

Your reason for the trade comes from a 15-minute chart, so it needs time to work. On a one-minute expiry, the same signal is lost in the noise. Three to five candles of the chart you are reading is a sensible starting point for a test.

## When it fails

- **Sideways markets.** The averages cross back and forth, and each cross looks like a new trend.
- **Late entries.** By the time a trend is obvious, much of it may be over.
- **Small wins that still lose.** A trend trader in shares can earn more from a big move. A binary option pays the same for a tiny move as for a huge one, so you cannot rely on a few large winners.

That last point is easy to miss. Many trend methods win less than half their trades and profit from the size of the winners. Those methods lose money with binary options.

## How to test it

Record the trend direction on the one-hour chart beside each trade. After 300 trades, compare the ones that agreed with it against the ones that did not.
