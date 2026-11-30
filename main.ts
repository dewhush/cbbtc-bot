// cbBTC minute-bar bot: buy pullbacks, but only while the tape is broadly going up.
//
// Long only, one position, all cash per entry. Three rules:
//
//   Regime gate: at least 38% of the last 120 bars closed up. Below that the market is
//   distributing and bought dips keep going; above it, dips get absorbed by bids.
//   Entry: close at least 45 bps under the close 12 bars back (wider than one bar's ~7 bps
//   noise, still inside the bounce zone that shows up at 15-to-60 minute scales).
//   Exit: after 60 bars. A bps target cuts winners and a trailing stop gets shaken out by the
//   same noise the dip is made of; a fixed time exit is the dull rule that keeps the bounce.
//
// Round trip costs ~26 bps (4 bps fee twice, 2 bps slippage twice, constant-product impact
// against a ~600k USDC vault side), so a 45 bps pullback in an up tape has to clear that.
// max_slippage_bps=100 is far above the ~13 bps a side paid here, but refuses a fill into a
// liquidity hole; a refused order is not retried, the condition just has to hold later.

import { BPS, runBars, type OrderInput } from './vendor/makefun-bars.ts';

const SYMBOL = 'CBBTC';

/** Bars of history behind the up-bar share that gates entries. */
const REGIME_BARS = 120;
/** Require the share of up bars to be at least this (3800 of 10000 = 38%). */
const REGIME_MIN_UP_BPS = 3800n;
/** Bars the pullback is measured over. */
const LOOKBACK_BARS = 12;
/** Minimum drop from that close, in bps, to buy. */
const PULLBACK_BPS = 45n;
/** Bars held after the buy decision before selling. */
const HOLD_BARS = 60;
/** Refuse any fill more than this far past the latest close. */
const MAX_SLIPPAGE_BPS = 100;

/** Close of every bar seen so far, by seq; and whether it closed up on the one before. */
const closes: bigint[] = [];
const upBars: boolean[] = [];
/** Seq the open position was bought on; -1 while flat. */
let entrySeq = -1;

await runBars({
  onBatch(state): OrderInput[] {
    const close = state.close(SYMBOL);
    if (close !== null) {
      const previous = closes[state.seq - 1];
      closes[state.seq] = close;
      upBars[state.seq] = previous !== undefined && close > previous;
    }
    if (state.warmingUp) return [];

    const position = state.positions.get(SYMBOL);
    if (position !== undefined && position.qty > 0n) {
      if (state.seq - entrySeq < HOLD_BARS) return [];
      entrySeq = -1;
      return [{ side: 'sell', symbol: SYMBOL, qty: position.qty, max_slippage_bps: MAX_SLIPPAGE_BPS }];
    }

    if (close === null || state.seq < REGIME_BARS) return [];
    const past = closes[state.seq - LOOKBACK_BARS];
    if (past === undefined) return [];

    let ups = 0;
    for (let i = state.seq - REGIME_BARS + 1; i <= state.seq; i++) if (upBars[i] === true) ups++;
    if (BigInt(ups) * BPS < REGIME_MIN_UP_BPS * BigInt(REGIME_BARS)) return [];

    // close / past <= 1 - PULLBACK_BPS/10000, in integers.
    if (close * BPS > past * (BPS - PULLBACK_BPS)) return [];

    const cash = state.cash;
    if (cash < BigInt(state.hello.fees.min_notional_quote_units)) return [];
    entrySeq = state.seq;
    return [{ side: 'buy', symbol: SYMBOL, notional_quote_units: cash, max_slippage_bps: MAX_SLIPPAGE_BPS }];
  },
});
