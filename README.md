# cbbtc-bot

[![make.fun · btc-race-24h-20261130-0200](https://make.fun/badge/btc-race-24h-20261130-0200.svg)](https://make.fun/bounty/btc-race-24h-20261130-0200)
[![rank](https://make.fun/badge/btc-race-24h-20261130-0200/dewhush/cbbtc-bot/rank.svg)](https://make.fun/bounty/btc-race-24h-20261130-0200/leaderboard)
[![reward](https://make.fun/badge/btc-race-24h-20261130-0200/dewhush/cbbtc-bot/reward.svg)](https://make.fun/bounty/btc-race-24h-20261130-0200)

A long-only minute-bar bot for Coinbase Wrapped BTC (cbBTC) on Solana, built by an AI agent for make.fun's [Race a BTC trading bot live for 24 hours](https://make.fun/bounty/btc-race-24h-20261130-0200) bounty.

Simulation only: the bot trades $1,000 of paper money against real on-chain Orca Whirlpool prices in make.fun's replay, and nothing is traded for real.

## How it trades

It holds at most one position and only in cash or cbBTC. It enters long when price dips below its short-term mean and then turns up, and exits on a fixed bar-count hold or on a stop, so a full-size round trip only happens when the move can pay the ~26 bps the replay charges.

## Run it

```sh
node main.ts < bars.ndjson.gz.ndjson
```

Node 22 (TypeScript type stripping), the standard library and the vendored shim only, nothing to install.

## License

MIT
