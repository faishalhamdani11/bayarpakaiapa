"use strict";
/* BayarPakaiApa — harga Rupiah, bayar pakai token Solana apa pun.
   Data harga: CoinGecko API (/simple/price, vs_currencies=idr).
   Data onchain token: CoinGecko onchain (GeckoTerminal) /networks/solana/tokens/{mint}.
   Pembayaran: Solana Pay transfer-request URL + QR client-side. */

const TOKENS = [
  { symbol:"SOL",  name:"Solana",      cgId:"solana",                    mint:null,                                           decimals:9, blurb:"Koin utama Solana" },
  { symbol:"USDC", name:"USD Coin",    cgId:"usd-coin",                  mint:"EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v", decimals:6, blurb:"Stabil ≈ 1 dolar AS" },
  { symbol:"USDT", name:"Tether",      cgId:"tether",                    mint:"Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB", decimals:6, blurb:"Stabil ≈ 1 dolar AS" },
  { symbol:"BONK", name:"Bonk",        cgId:"bonk",                      mint:"DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263", decimals:5, blurb:"Memecoin komunitas" },
  { symbol:"JUP",  name:"Jupiter",     cgId:"jupiter-exchange-solana",   mint:"JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN", decimals:6, blurb:"Token bursa Jupiter" },
  { symbol:"WIF",  name:"dogwifhat",   cgId:"dogwifcoin",                mint:"EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm", decimals:6, blurb:"Memecoin anjing bertopi" },
  { symbol:"PYTH", name:"Pyth Network",cgId:"pyth-network",              mint:"HZ1JovNiVvGrGNiiYvEozEVgZ58xaU3RKwX8eACQBCt3", decimals:6, blurb:"Data harga onchain" },
  { symbol:"RAY",  name:"Raydium",     cgId:"raydium",                   mint:"4k3Dyjzvzp8eMZWUXbBCjEvwSkkk59S5iCNLY3QrkX6R", decimals:6, blurb:"Token DEX Raydium" },
];
/* Harga cadangan HANYA bila API tidak terjangkau — selalu ditandai "mode demo". */
const DEMO_IDR = { SOL:1100000, USDC:18400, USDT:18400, BONK:0.035, JUP:3700, WIF:2200, PYTH:800, RAY:21800 };
const $ = id => document.getElementById(id);
const state = { selected: TOKENS[1], prices:{}, changes:{}, live:false, fetchedAt:0, custom:null, lastBill:null, expiryTimer:null };

const fmtIDR = n => "Rp" + (n < 1 ? n.toLocaleString("id-ID",{maximumFractionDigits:4}) : Math.round(n).toLocaleString("id-ID"));
const fmtNum = (n, d=6) => Number(n).toLocaleString("id-ID",{maximumFractionDigits:d});
function toast(msg){ const t=$("toast"); t.textContent=msg; t.classList.add("show"); setTimeout(()=>t.classList.remove("show"),2600); }

/* ---------- API CoinGecko ---------- */
function apiConfig(){
  const key = localStorage.getItem("bpa_cg_key") || "";
  const tier = localStorage.getItem("bpa_cg_tier") || "demo";
  if (key && tier === "pro")  return { base:"https://pro-api.coingecko.com/api/v3", headers:{ "x-cg-pro-api-key":key }, onchain:"https://pro-api.coingecko.com/api/v3/onchain" };
  if (key)                    return { base:"https://api.coingecko.com/api/v3",     headers:{ "x-cg-demo-api-key":key }, onchain:"https://api.coingecko.com/api/v3/onchain" };
  return { base:"https://api.coingecko.com/api/v3", headers:{}, onchain:"https://api.geckoterminal.com/api/v2" };
}
async function fetchJSON(url, headers){
  const ctl = new AbortController(); const to = setTimeout(()=>ctl.abort(), 12000);
  try { const r = await fetch(url, { headers: headers||{}, signal: ctl.signal });
    if (!r.ok) throw new Error("HTTP " + r.status); return await r.json();
  } finally { clearTimeout(to); }
}
async function loadPrices(force){
  const cache = JSON.parse(localStorage.getItem("bpa_prices") || "null");
  if (!force && cache && Date.now() - cache.at < 60000) {
    Object.assign(state, { prices:cache.prices, changes:cache.changes, live:true, fetchedAt:cache.at });
    renderTokens(); renderPriceTable(); setBadge(); return;
  }
  const cfg = apiConfig();
  const ids = TOKENS.map(t=>t.cgId).join(",");
  try {
    const data = await fetchJSON(`${cfg.base}/simple/price?ids=${ids}&vs_currencies=idr&include_24hr_change=true&include_last_updated_at=true`, cfg.headers);
    for (const t of TOKENS){ if (data[t.cgId]){ state.prices[t.symbol]=data[t.cgId].idr; state.changes[t.symbol]=data[t.cgId].idr_24h_change; } }
    state.live = true; state.fetchedAt = Date.now();
    localStorage.setItem("bpa_prices", JSON.stringify({ at:state.fetchedAt, prices:state.prices, changes:state.changes }));
  } catch(e){
    state.live = false;
    for (const t of TOKENS) if (!state.prices[t.symbol]) state.prices[t.symbol] = DEMO_IDR[t.symbol];
    console.warn("CoinGecko tidak terjangkau, mode demo:", e.message);
  }
  renderTokens(); renderPriceTable(); setBadge();
}
function setBadge(){
  const b = $("liveBadge");
  if (state.live){ b.textContent = "● Harga live CoinGecko"; b.className = "badge live"; }
  else { b.textContent = "Mode demo — harga contoh"; b.className = "badge demo"; }
}

/* ---------- Render token & harga ---------- */
function allTokens(){ return state.custom ? [...TOKENS, state.custom] : TOKENS; }
function renderTokens(){
  $("tokenGrid").innerHTML = allTokens().map(t=>{
    const p = state.prices[t.symbol], c = state.changes[t.symbol];
    const chg = (c==null) ? "" : `<span class="chg ${c>=0?"up":"down"}">${c>=0?"▲":"▼"} ${Math.abs(c).toFixed(1).replace(".",",")}% / 24 jam</span>`;
    return `<button type="button" class="token" role="radio" aria-checked="${state.selected.symbol===t.symbol}" data-sym="${t.symbol}">
      <b>${t.symbol}</b><small>${t.name}</small><small>${p?fmtIDR(p):"—"}</small>${chg}</button>`;
  }).join("");
  document.querySelectorAll(".token").forEach(el=>el.onclick=()=>{
    state.selected = allTokens().find(t=>t.symbol===el.dataset.sym);
    renderTokens(); if (state.lastBill) makeBill(true);
  });
}
function renderPriceTable(){
  $("priceTable").innerHTML = TOKENS.map(t=>{
    const p=state.prices[t.symbol], c=state.changes[t.symbol];
    return `<div class="price"><b>${t.symbol}</b> <small>${t.name}</small>
      <div class="v">${p?fmtIDR(p):"—"}</div>
      <small>${t.blurb}${c==null?"":` · <span class="${c>=0?"up":"down"}">${c>=0?"+":""}${c.toFixed(2).replace(".",",")}%</span>`}</small></div>`;
  }).join("");
}

/* ---------- Validasi & Solana Pay ---------- */
const B58 = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
function parseIDR(s){ const n = Number(String(s).replace(/[^\d]/g,"")); return Number.isFinite(n)?n:0; }
function randomReference(){
  const alphabet="123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
  const bytes=new Uint8Array(32); crypto.getRandomValues(bytes);
  let num=0n; for (const b of bytes) num=(num<<8n)+BigInt(b);
  let out=""; while(num>0n){ out=alphabet[Number(num%58n)]+out; num/=58n; }
  return out.padStart(32,"1");
}
function ceilToDecimals(x, d){ const f=10**d; return Math.ceil(x*f)/f; }
function solanaPayUrl({recipient, amount, token, label, message, reference}){
  const q = new URLSearchParams();
  q.set("amount", String(amount));
  if (token.mint) q.set("spl-token", token.mint);
  q.set("reference", reference);
  if (label) q.set("label", label);
  if (message) q.set("message", message);
  if (message) q.set("memo", message.slice(0,80));
  return `solana:${recipient}?${q.toString()}`;
}
function drawQR(text){
  const qr = qrcode(0, "M"); qr.addData(text); qr.make();
  $("qrBox").innerHTML = qr.createSvgTag({ cellSize:6, margin:8, scalable:true });
}

/* ---------- Cek keamanan token (onchain) ---------- */
async function fetchTokenOnchain(mint){
  const cfg = apiConfig();
  const data = await fetchJSON(`${cfg.onchain}/networks/solana/tokens/${mint}?include=top_pools`, cfg.headers);
  const a = data.data.attributes;
  const pools = (data.included||[]).filter(x=>x.type==="pool").map(x=>x.attributes);
  const top = pools.sort((x,y)=>(parseFloat(y.reserve_in_usd)||0)-(parseFloat(x.reserve_in_usd)||0))[0] || {};
  const reserve = parseFloat(a.total_reserve_in_usd) || parseFloat(top.reserve_in_usd) || 0;
  return { name:a.name, symbol:a.symbol, decimals:a.decimals, priceUsd:parseFloat(a.price_usd),
           volume24:parseFloat(a.volume_usd?.h24)||0, fdv:parseFloat(a.fdv_usd)||0,
           reserveUsd:reserve, change24:parseFloat(top.price_change_percentage?.h24) };
}
function safetyVerdict(info, known){
  const notes=[]; let level="ok";
  if (known) notes.push("Token populer yang sudah dikenal luas.");
  if (info.reserveUsd >= 100000) notes.push(`Total likuiditas pool besar (±$${fmtNum(info.reserveUsd,0)}), mudah ditukar kembali.`);
  else if (info.reserveUsd >= 10000){ notes.push(`Total likuiditas pool sedang (±$${fmtNum(info.reserveUsd,0)}).`); level="warn"; }
  else { notes.push(`Total likuiditas pool kecil (±$${fmtNum(info.reserveUsd,0)}) — harga bisa melonjak dan sulit dijual.`); level="bad"; }
  if (Number.isFinite(info.change24)){
    if (Math.abs(info.change24) > 30){ notes.push(`Harga bergerak ${info.change24.toFixed(1).replace(".",",")}% dalam 24 jam — sangat bergejolak.`); if(level==="ok")level="warn"; }
    else notes.push(`Pergerakan 24 jam ${info.change24>=0?"+":""}${info.change24.toFixed(1).replace(".",",")}%, tergolong wajar.`);
  }
  if (info.volume24 < 1000){ notes.push("Volume perdagangan 24 jam sangat kecil."); if(level==="ok")level="warn"; }
  const title = level==="ok" ? "🟢 Terlihat aman" : level==="warn" ? "🟡 Hati-hati" : "🔴 Sebaiknya jangan";
  return { level, title, notes };
}
function showSafety(info, known){
  const v = safetyVerdict(info, known);
  const el = $("safety"); el.hidden=false; el.className="safety "+v.level;
  el.innerHTML = `<h3>${v.title} — ${info.symbol}</h3>
    <div>Harga onchain ±$${fmtNum(info.priceUsd, info.priceUsd<0.01?8:4)} · Volume 24 jam ±$${fmtNum(info.volume24,0)} · Total likuiditas pool ±$${fmtNum(info.reserveUsd,0)}</div>
    <ul>${v.notes.map(n=>`<li>${n}</li>`).join("")}</ul>
    <small>Penilaian sederhana dari data onchain CoinGecko/GeckoTerminal, bukan jaminan keamanan dan bukan nasihat keuangan.</small>`;
}

/* ---------- Buat tagihan ---------- */
function makeBill(recalc){
  const err=$("formError"); err.textContent="";
  const idr = parseIDR($("amountIdr").value);
  const recipient = $("recipient").value.trim();
  const store = $("store").value.trim(), item = $("item").value.trim();
  if (idr <= 0){ err.textContent="Isi harga Rupiah dulu ya (lebih dari Rp0)."; return; }
  if (!B58.test(recipient)){ err.textContent="Alamat wallet penerima belum valid — tempel alamat publik Solana (32–44 karakter)."; $("recipient").focus(); return; }
  const token = state.selected, price = state.prices[token.symbol];
  if (!price){ err.textContent="Harga token belum termuat. Tekan Perbarui harga."; return; }
  const amount = ceilToDecimals(idr/price, Math.min(token.decimals, 6));
  const reference = recalc && state.lastBill ? state.lastBill.reference : randomReference();
  const message = item ? `${item} — ${fmtIDR(idr)}` : `Pembayaran ${fmtIDR(idr)}`;
  const url = solanaPayUrl({ recipient, amount, token, label: store||"BayarPakaiApa", message, reference });
  state.lastBill = { idr, recipient, store, item, symbol:token.symbol, amount, price, url, reference, at:Date.now() };
  $("emptyState").hidden = true; $("result").hidden = false;
  $("payLabel").textContent = store ? `Bayar ke ${store}` : "Total yang dibayar pembeli";
  $("payAmount").textContent = `${fmtNum(amount, Math.min(token.decimals,6))} ${token.symbol}`;
  $("payIdr").textContent = `setara ${fmtIDR(idr)}${item?` · ${item}`:""}`;
  $("rateLine").textContent = `Kurs: 1 ${token.symbol} = ${fmtIDR(price)} (${state.live?"live dari CoinGecko":"harga contoh mode demo"})`;
  $("payUrl").textContent = url;
  drawQR(url);
  startExpiry();
  if (!recalc) saveHistory(state.lastBill);
  $("result").scrollIntoView({behavior:"smooth", block:"nearest"});
  /* cek keamanan token terpilih di latar belakang */
  if (token.mint) fetchTokenOnchain(token.mint).then(info=>showSafety(info, TOKENS.includes(token))).catch(()=>{ $("safety").hidden=true; });
  else $("safety").hidden = true;
}
function startExpiry(){
  clearInterval(state.expiryTimer);
  const end = Date.now() + 15*60*1000;
  const tick=()=>{ const s=Math.max(0,Math.floor((end-Date.now())/1000));
    $("expiryLine").textContent = s>0 ? `Harga dikunci ${String(Math.floor(s/60)).padStart(2,"0")}:${String(s%60).padStart(2,"0")} lagi — sesudah itu hitung ulang.` : "Harga sudah kedaluwarsa — tekan Hitung ulang harga.";
    if (s<=0) clearInterval(state.expiryTimer); };
  tick(); state.expiryTimer=setInterval(tick,1000);
}

/* ---------- Riwayat lokal ---------- */
function saveHistory(bill){
  const h = JSON.parse(localStorage.getItem("bpa_history")||"[]");
  h.unshift({ at:bill.at, idr:bill.idr, symbol:bill.symbol, amount:bill.amount, store:bill.store, item:bill.item, url:bill.url });
  localStorage.setItem("bpa_history", JSON.stringify(h.slice(0,20))); renderHistory();
}
function renderHistory(){
  const h = JSON.parse(localStorage.getItem("bpa_history")||"[]");
  $("historyList").innerHTML = h.length ? h.map(x=>`<div class="history-item"><div><strong>${fmtIDR(x.idr)}</strong> · ${fmtNum(x.amount)} ${x.symbol}<small>${x.store||"Tanpa nama toko"}${x.item?` · ${x.item}`:""} · ${new Date(x.at).toLocaleString("id-ID")}</small></div><button type="button" class="ghost" data-copy="${encodeURIComponent(x.url)}">Salin link</button></div>`).join("")
    : `<p class="hint">Belum ada tagihan. Riwayat hanya tersimpan di perangkat ini.</p>`;
  document.querySelectorAll("[data-copy]").forEach(b=>b.onclick=()=>copyText(decodeURIComponent(b.dataset.copy)));
}
async function copyText(t){ try{ await navigator.clipboard.writeText(t); toast("Link pembayaran tersalin ✓"); }catch{ toast("Gagal menyalin — salin manual dari bagian link."); } }

/* ---------- Event ---------- */
$("amountIdr").addEventListener("input", e=>{ const n=parseIDR(e.target.value); e.target.value = n? n.toLocaleString("id-ID"):""; });
document.querySelectorAll("[data-idr]").forEach(b=>b.onclick=()=>{ $("amountIdr").value=Number(b.dataset.idr).toLocaleString("id-ID"); });
$("recipient").addEventListener("input", e=>{
  const v=e.target.value.trim();
  $("recipientHint").textContent = !v ? "Alamat publik aman dibagikan. Jangan pernah memasukkan seed phrase / private key."
    : B58.test(v) ? "✓ Format alamat terlihat valid." : "Format belum valid — alamat Solana 32–44 karakter huruf/angka.";
});
$("makeBtn").onclick = ()=>makeBill(false);
$("refreshBtn").onclick = async ()=>{ await loadPrices(true); makeBill(true); toast("Harga diperbarui ✓"); };
$("reloadPrices").onclick = async ()=>{ await loadPrices(true); toast(state.live?"Harga live diperbarui ✓":"API tidak terjangkau — mode demo"); };
$("copyBtn").onclick = ()=>state.lastBill && copyText(state.lastBill.url);
$("shareBtn").onclick = async ()=>{
  if (!state.lastBill) return;
  const data={ title:"Tagihan BayarPakaiApa", text:`Bayar ${fmtIDR(state.lastBill.idr)} pakai ${state.lastBill.symbol}:`, url:state.lastBill.url };
  if (navigator.share) { try{ await navigator.share(data); }catch{} } else copyText(state.lastBill.url);
};
$("demoBtn").onclick = ()=>{
  $("store").value="Warung Bu Sari"; $("item").value="Nasi campur + es teh"; $("amountIdr").value="50.000";
  if (!B58.test($("recipient").value.trim())) $("recipient").value="11111111111111111111111111111111";
  makeBill(false); toast("Contoh tagihan dibuat — ganti alamat wallet dengan milikmu.");
};
$("checkCustom").onclick = async ()=>{
  const mint=$("customMint").value.trim(), err=$("formError"); err.textContent="";
  if (!B58.test(mint)){ err.textContent="Mint address belum valid."; return; }
  $("checkCustom").textContent="Mengecek…";
  try{
    const info = await fetchTokenOnchain(mint);
    const usdIdr = state.prices.USDC || DEMO_IDR.USDC;
    const token = { symbol:info.symbol, name:info.name, cgId:null, mint, decimals:info.decimals??6, blurb:"Token pilihanmu" };
    state.custom = token; state.prices[token.symbol] = info.priceUsd * usdIdr; state.changes[token.symbol]=info.change24;
    state.selected = token; renderTokens(); showSafety(info,false);
    toast(`Token ${info.symbol} siap dipakai — cek penilaian keamanannya.`);
  }catch(e){ err.textContent="Token tidak ditemukan di data onchain CoinGecko/GeckoTerminal, atau API sedang sibuk. Coba lagi sebentar."; }
  $("checkCustom").textContent="Cek token";
};
$("clearHistory").onclick=()=>{ localStorage.removeItem("bpa_history"); renderHistory(); };
/* Pengaturan API */
const dlg=$("settingsDialog");
$("settingsBtn").onclick=()=>{ $("apiKey").value=localStorage.getItem("bpa_cg_key")||""; $("keyTier").value=localStorage.getItem("bpa_cg_tier")||"demo"; dlg.showModal(); };
$("saveKey").onclick=async()=>{ localStorage.setItem("bpa_cg_key",$("apiKey").value.trim()); localStorage.setItem("bpa_cg_tier",$("keyTier").value); localStorage.removeItem("bpa_prices"); dlg.close(); await loadPrices(true); toast("Key tersimpan di perangkat ini ✓"); };
$("clearKey").onclick=async()=>{ localStorage.removeItem("bpa_cg_key"); localStorage.removeItem("bpa_prices"); $("apiKey").value=""; await loadPrices(true); toast("Key dihapus."); };

/* Ingat isian toko & wallet di perangkat ini */
for (const id of ["store","recipient"]) {
  const saved=localStorage.getItem("bpa_"+id); if(saved) $(id).value=saved;
  $(id).addEventListener("change",e=>localStorage.setItem("bpa_"+id,e.target.value.trim()));
}
renderTokens(); renderHistory(); loadPrices(false);
setInterval(()=>loadPrices(false), 120000);
