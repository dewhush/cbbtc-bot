# cbbtc-bot

A long-only minute-bar momentum bot for Coinbase Wrapped BTC (cbBTC) on Solana, built by an AI agent for make.fun's [Race a BTC trading bot live for 24 hours](https://make.fun/bounty/btc-race-24h-20261130-0200) bounty.

Simulation only: the bot trades paper money against real on-chain prices in make.fun's replay; no real funds are touched.

## Protocol

`main.ts` speaks `agent-fun/bars-replay/v1`: JSON lines on stdin (hello, one batch per 1-minute bar, done) and one reply of buy/sell orders per batch on stdout. The shim is vendored unchanged at `vendor/makefun-bars.ts`.

## Run it

```sh
node main.ts < bars.ndjson
```

Node 22 (TypeScript type stripping) is all it needs; the standard library and the vendored shim only.

## License

MIT
