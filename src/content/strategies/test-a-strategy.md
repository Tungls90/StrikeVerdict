---
title: "How to test a strategy"
seoTitle: "How to test a binary options strategy"
description: "How many trades you need before a win rate means anything"
order: 1
chart: "ranges"
caption: "Each bar shows the true win rates that fit a trader who has won 56% so far. The vertical line is break-even at an 80% payout. Even 1,000 trades do not settle it."
facts: [["What you need","A demo account and a record"],["Trades to aim for","300 or more"],["Main mistake","Stopping during a lucky run"]]
brokers: ["low-deposit","no-withdrawal-fee"]
updated: "29 December 2026"
---
Any strategy can look good for a week. A test tells you whether it wins often enough to beat the payout. Do this before you read about any single method, because the test matters more than the method.

## Luck looks like skill in short tests

Suppose you flip a coin for every trade. You still have a fair chance of an impressive result if you stop early.

| Trades | Chance that coin flips win 60% or more | Chance that at least one of 10 coin-flip methods does |
|---|---|---|
| 20 | 25% | 94% |
| 50 | 10% | 66% |
| 100 | 3% | 25% |
| 300 | Under 0.1% | Under 1% |

The last column is the trap. If you try ten methods for 20 trades each, one of them will almost always look like a winner.

## Write the rules first

1. **Asset.** Choose one to begin with.
2. **Hours.** Payouts and price movement both change through the day.
3. **Entry.** Write it so that another person would take the same trades as you.
4. **Trade length.** Fix it in advance and do not adjust it to the chart.
5. **Stake.** Use the same amount every time, so the result measures the method.

## Run the test

Record every trade that fits the rules, including those you wish you had skipped. Name the strategy in the note, so you can tell your tests apart. Do not change a rule halfway through. A new rule means a new test that starts at zero.

## Read the result

Compare your win rate with the break-even rate for the payouts you were given. At 80% that is 55.6%, and at 90% it is 52.6%. Our journal works this out and shows the range that your true rate could fall in.

If the whole range sits below break-even, drop the method. If the range includes break-even, you do not know yet. Keep to the demo.

## What a demo cannot tell you

Demo orders may be filled more smoothly than real ones, and the payout can differ. Losing real money also changes how people behave. If a method passes on demo, repeat the test with the smallest stake the broker allows.
