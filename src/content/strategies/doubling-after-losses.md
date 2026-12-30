---
title: "Martingale: doubling after a loss"
seoTitle: "Martingale strategy in binary options: the numbers"
description: "We ran the numbers on doubling, fixed stakes and doubling after wins"
order: 7
chart: "stakes"
caption: "The stake needed for each trade in a losing run that starts at $10. After six losses, the seventh trade costs $640."
facts: [["What it is","A staking plan, not a trading signal"],["Trade length","Any"],["Weak spot","One long losing run"]]
brokers: ["low-deposit","copy-trading"]
updated: "29 December 2026"
---
Martingale means doubling your stake after each loss, so that one win recovers the run. Some brokers' robots offer it as a ready-made setting. It changes the shape of your results, but not the odds.

## What the simulation shows

We simulated 200,000 traders for each plan. Each starts with $1,000 and a $10 stake, trades up to 200 times and is paid 80% on a win. A trader stops early when the balance cannot cover the next stake.

These traders win half their trades:

| Plan | End in profit | Cannot cover the next stake | Middle result |
|---|---|---|---|
| $10 every time | 5% | 0% | $800 |
| 1% of the balance | 5% | 0% | $812 |
| Double after a loss | 26% | 74% | $500 |
| Double after a win, up to three times | 11% | 5% | $562 |

Doubling after a loss puts more people in profit, which is why it attracts believers. Three in four could not carry on.

## Does it work if you are good?

These traders win 56% of trades, just above break-even:

| Plan | End in profit | Cannot cover the next stake | Middle result |
|---|---|---|---|
| $10 every time | 53% | 0% | $1,016 |
| 1% of the balance | 53% | 0% | $1,008 |
| Double after a loss | 56% | 44% | $1,364 |
| Double after a win, up to three times | 51% | 0.3% | $1,014 |

Even with a winning method, 44% of the traders who doubled hit the wall. The middle result looks better because the plan trades many small wins for a few very large losses.

## Why one win does not repair the run

With an 80% payout, doubling does not even recover the losses. After six losses starting at $10 you are down $630. The next stake is $640, and a win pays $512. You are still $118 behind.

## What to do instead

1. Stake the same amount every time, or a fixed 1% of your balance.
2. Decide in advance how many losses end the day.
3. Work on your win rate. A staking plan cannot turn a losing method into a winning one.

If a seller tells you their system "never loses" because it doubles, ask to see what happens after seven losses in a row.

## About these figures

They come from random numbers, not real accounts. Every trade is independent, the payout never changes and there is no maximum stake. Many brokers do set a maximum, which ends a doubling run even sooner.
