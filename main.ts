// cbBTC minute-bar bot: buy oversold dips, hold a fixed number of bars, repeat.
//
// The dev window mean-reverts at the 15-to-60 minute scale: a close that sits 50 bps or more under
// its close 15 bars back is followed, on average, by a bounce bigger than the ~26 bps a full-size
// round trip costs (4 bps fee twice, 2 bps slippage twice, plus the pool's constant-product impact
// against a ~600k USDC vault side). A fixed 60-bar hold captures that bounce; a profit target sits
// inside the bounce's own dispersion and cuts the winners off early.
//
// One position at a time (the market allows one), long only, and the entry spends all its cash, so
// every trade is the same size. max_slippage_bps is 100 bps past the latest close: far above what
// this bot pays (~13 bps a side) but enough to refuse a fill into a liquidity hole. A refused buy is
// not retried; the dip has to still be there on a later bar for the bot to act again.

import { BPS, runBars, type OrderInput, type SellInput } from './vendor/makefun-bars.ts';

const SYMBOL = 'CBBTC';
/** Bars of history the entry compares against. */
const LOOKBACK_BARS = 15;
/** How far the close must sit under the close LOOKBACK_BARS back, in bps, to buy. */
const DIP_BPS = 50;
/** Bars held after a buy's decision before it is sold. */
const HOLD_BARS = 60;
/** Refuse any fill more than this past the latest close (the modelled cost is ~13 bps a side). */
const MAX_SLIPPAGE_BPS = 100;

/** Closes by batch seq, so the entry can look back LOOKBACK_BARS bars. */
const closes: bigint[] = [];
/** Seq the open position was decided on; -1 while flat. */
let entrySeq = -1;

await runBars({
  onBatch(state): OrderInput[] {
    if (state.warmingUp) return [];
    const close = state.close(SYMBOL);
    if (close !== null) closes[state.seq] = close;

    const position = state.positions.get(SYMBOL);
    const held = position === undefined ? 0n : position.qty;

    if (held > 0n) {
      const opened = entrySeq < 0 ? state.seq : entrySeq;
      if (state.seq - opened < HOLD_BARS) return [];
      entrySeq = -1;
      const sell: SellInput = { side: 'sell', symbol: SYMBOL, qty: held, max_slippage_bps: MAX_SLIPPAGE_BPS };
      return [sell];
    }

    if (close === null || state.seq < LOOKBACK_BARS) return [];
    const past = closes[state.seq - LOOKBACK_BARS];
    if (past === undefined) return [];
    const cash = state.cash;
    if (cash < BigInt(state.hello.fees.min_notional_quote_units)) return [];
    // close / past - 1 < -DIP_BPS / 10000, in integers.
    if (close * BPS > past * (BPS - BigInt(DIP_BPS))) return [];
    entrySeq = state.seq;
    return [{ side: 'buy', symbol: SYMBOL, notional_quote_units: cash, max_slippage_bps: MAX_SLIPPAGE_BPS }];
  },
});
