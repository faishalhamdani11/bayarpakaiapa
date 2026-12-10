# BayarPakaiApa

**Harga tetap Rupiah, pembeli bayar pakai token Solana apa pun.**

BayarPakaiApa is a consumer web app for Indonesian sellers — warungs, creators, online shops — who price in Rupiah but whose customers hold Solana tokens. The seller types a price in IDR, the buyer picks any Solana token (SOL, USDC, USDT, BONK, JUP, WIF, PYTH, RAY, or any token by mint address), and the app converts the price using live CoinGecko market data and produces a scannable **Solana Pay** QR code. Funds move wallet-to-wallet; the app never custodies anything.

Built for the **Long Tail hackathon — CoinGecko API × Superteam Earn** (Consumer Apps track).

![Beranda BayarPakaiApa](screenshots/01-beranda-desktop.png)

| QR pembayaran | Tampilan mobile |
|---|---|
| ![QR pembayaran](screenshots/02-qr-pembayaran.png) | ![Mobile](screenshots/03-mobile.png) |

## Why it exists

"Pay with any token" only works for everyday commerce if the seller can keep thinking in their own currency. In Indonesia that currency is the Rupiah, and most consumer payment UX is QR-first (QRIS). BayarPakaiApa localizes token payments to that reality: IDR pricing, Bahasa Indonesia UI, plain-language token safety checks ("terlihat aman / hati-hati / sebaiknya jangan"), and a QR the buyer scans with any Solana wallet.

## Features

- **IDR → token conversion, live** — prices in Rupiah straight from CoinGecko (`vs_currencies=idr`), with 24h change per token and a visible exchange rate before the QR is created.
- **Solana Pay QR + link** — standard transfer-request URL (`solana:<recipient>?amount=&spl-token=&reference=&label=&message=&memo=`), QR generated client-side, copy/share buttons, random `reference` key per bill for later reconciliation, 15-minute price-lock countdown with one-tap recalculation.
- **Any-token support** — 8 popular Solana tokens built in, plus paste-any-mint: the token is checked on-chain first, then can be used for payment.
- **Plain-language safety check** — total pool liquidity, 24h volume and 24h price movement from CoinGecko onchain data, translated into a green/yellow/red verdict a first-time user understands.
- **Beginner guardrails** — base58 address validation, explicit "never enter your seed phrase" warnings, demo bill button, local bill history (localStorage only).
- **Works without an API key** — keyless public endpoints by default; users can add their own Demo/Analyst key in Settings (stored only in their browser's localStorage, never in code). If the API is unreachable the app falls back to clearly-labelled demo prices instead of breaking.

## How CoinGecko API is used

CoinGecko data is the core of the product — without it there is no conversion and no safety check.

| Purpose | Endpoint | Notes |
|---|---|---|
| Token prices in Rupiah + 24h change | `GET /simple/price?ids=…&vs_currencies=idr&include_24hr_change=true` | One call prices all 8 built-in tokens; cached 60s in localStorage, refreshed every 2 minutes |
| Onchain token data (price, volume, total pool liquidity, top pools) | `GET /onchain/networks/solana/tokens/{mint}?include=top_pools` | Powers the safety verdict and any-token-by-mint pricing |

- Base URL / auth by tier: keyless and Demo keys use `https://api.coingecko.com/api/v3` (Demo sends `x-cg-demo-api-key`); Analyst/Pro keys use `https://pro-api.coingecko.com/api/v3` with `x-cg-pro-api-key`. Keyless onchain calls use the GeckoTerminal public host `https://api.geckoterminal.com/api/v2`.
- **No API key is committed to this repo.** `.env.example` documents the variables; the running app reads a user-supplied key from the Settings dialog into localStorage only.
- Attribution follows the CoinGecko attribution guide: "Data powered by CoinGecko" and "On-chain data powered by GeckoTerminal" appear next to the data and in the footer, linked to coingecko.com / geckoterminal.com.

## How Solana is used

- **Solana Pay transfer requests** — the QR encodes `solana:<recipient>?amount=<ui amount>&spl-token=<mint>&reference=<random 32-byte base58>&label=<store>&message=<item — Rp…>&memo=…`. Native SOL payments omit `spl-token`. Amounts are UI units rounded **up** to the token's decimals so the seller never receives less than the IDR price.
- **SPL token mints** for USDC, USDT, BONK, JUP, WIF, PYTH, RAY are the canonical mainnet mints; the buyer's wallet derives the recipient's associated token account from recipient + mint, per the Solana Pay spec.
- **Onchain Solana data** (network id `solana`) via CoinGecko/GeckoTerminal for liquidity/volume/price-movement checks on the exact mint being paid with.
- No custody, no smart contract, no fees taken by the app — settlement is a plain wallet-to-wallet transfer the buyer's wallet constructs and signs.

## Run it locally

No build step — it's vanilla HTML/CSS/JS.

```bash
git clone https://github.com/faishalhamdani11/bayarpakaiapa.git
cd bayarpakaiapa
python3 -m http.server 8000
# open http://localhost:8000
```

Optional: copy `.env.example` to `.env` for your own notes, and/or paste your CoinGecko Demo/Analyst key into the in-app **Pengaturan API** dialog for higher rate limits. Never commit a real key.

Deploy: any static host works (GitHub Pages: Settings → Pages → deploy from `main` branch, root folder).

## Demo

- Live app: see the repository's GitHub Pages link (About section).
- 3-minute demo video script: [`demo-script.md`](demo-script.md).

## Project structure

```
index.html      UI (Bahasa Indonesia, mobile-first)
styles.css      styling
app.js          CoinGecko integration, Solana Pay URL builder, safety check, history
assets/qrcode.js  QR generator (Kazuhiko Arase, MIT)
screenshots/    app screenshots
demo-script.md  3-minute demo video script
.env.example    documented env vars (no real keys)
```

## Limitations & roadmap

- Price lock is advisory (15-minute countdown); on-chain settlement amount is whatever the QR encodes.
- Payment confirmation/reconciliation via the `reference` key (polling `getSignaturesForAddress`) is the next step, along with a printable QRIS-style standee and per-token received-value tracking in IDR.
- Safety verdict is a simple heuristic over liquidity/volume/volatility — not a guarantee and not financial advice.

## License

MIT — see [LICENSE](LICENSE). Market data: Data powered by [CoinGecko](https://www.coingecko.com/en/api); on-chain data powered by [GeckoTerminal](https://www.geckoterminal.com).
