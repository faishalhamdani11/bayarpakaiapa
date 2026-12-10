# Draft isian submission Superteam — Long Tail: Consumer Apps with CoinGecko Data

Listing: https://superteam.fun/earn/listing/long-tail-consumer-apps-with-coingecko-data
Deadline: 15 Des 2026 23:59 UTC · Pengumuman: 22 Des 2026

## Project name
BayarPakaiApa

## One-liner / tagline
Harga tetap Rupiah, pembeli bayar pakai token Solana apa pun — QR Solana Pay dengan konversi harga live dari CoinGecko API.

## Description (paste-ready)
BayarPakaiApa is a consumer payment app for Indonesian sellers who price in Rupiah while their customers hold Solana tokens. The seller enters an IDR price, the buyer picks any Solana token (SOL, USDC, USDT, BONK, JUP, WIF, PYTH, RAY — or any token by mint address), and the app converts the price in real time using CoinGecko API market data in IDR, then generates a scannable Solana Pay QR code. Before an unfamiliar token is accepted, the app checks its onchain liquidity, 24h volume and price movement via CoinGecko/GeckoTerminal onchain data and translates the result into plain Indonesian: safe, careful, or better not. Funds move wallet-to-wallet; the app never custodies anything, takes no fees, and works without an API key (users can add their own CoinGecko key in Settings, stored only in their browser).

## Links to fill
- GitHub repo: https://github.com/faishalhamdani11/bayarpakaiapa  (push dulu — lihat catatan di bawah)
- Live app / demo: https://faishalhamdani11.github.io/bayarpakaiapa/  (aktif setelah GitHub Pages dinyalakan dari branch main)
- Demo video (≤3 menit): <link YouTube/Loom setelah video dibuat — script di demo-script.md>
- X / social: @Anakpapah27

## How CoinGecko API is used (paste-ready)
CoinGecko is the core data layer. (1) GET /simple/price with vs_currencies=idr prices all supported tokens directly in Indonesian Rupiah with 24h change — this drives the IDR→token conversion and the visible exchange rate. (2) GET /onchain/networks/solana/tokens/{mint}?include=top_pools provides onchain price, 24h volume and total pool liquidity for the plain-language token safety check and for pricing any token pasted by mint address. The app runs keyless on public endpoints by default and supports user-supplied Demo/Analyst keys (header auth, localStorage only, never committed). Attribution "Data powered by CoinGecko / On-chain data powered by GeckoTerminal" is shown next to the data and in the footer.

## How Solana is used (paste-ready)
Payments are standard Solana Pay transfer requests: solana:<recipient>?amount=<ui amount>&spl-token=<mint>&reference=<random base58>&label=<store>&message=<item — Rp price>&memo=…, rendered as a QR the buyer's wallet scans and signs. Native SOL omits spl-token; SPL payments use canonical mainnet mints and the wallet derives the recipient ATA. Each bill carries a unique reference key for reconciliation. Settlement is wallet-to-wallet with no custody and no app fees.

## Checklist sebelum submit
- [ ] Repo publik ter-push (auth GitHub belum ada di mesin Bro — Faishal login GitHub sekali / buat repo kosong `bayarpakaiapa`, lalu Bro push; atau upload zip)
- [ ] GitHub Pages aktif, link live app bisa dibuka
- [ ] Video demo ≤3 menit ter-upload (script: demo-script.md)
- [ ] Klaim Analyst API key via form Tally sebelum 12 Des 23:59 UTC (Faishal)
- [ ] Submit dari akun Superteam Faishal sebelum 15 Des 23:59 UTC
