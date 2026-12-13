import fs from "node:fs";
import path from "node:path";
import { KiwoomClient } from "./kiwoomClient.mjs";
import { SimpleTargetStrategy } from "./strategy.mjs";

// .env 파일 간단 로드
function loadEnv() {
  const envPath = path.resolve(process.cwd(), ".env");
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    const val = trimmed.slice(eqIdx + 1).trim();
    if (!process.env[key]) process.env[key] = val;
  }
}

loadEnv();

const SYMBOL = process.env.TARGET_SYMBOL ?? "005930";
const QTY = Number(process.env.ORDER_QTY ?? 1);
const POLL_MS = Number(process.env.POLL_INTERVAL_MS ?? 5000);
const IS_PAPER = (process.env.IS_PAPER_TRADING ?? "true") === "true";
const DRY_RUN = (process.env.DRY_RUN ?? "true") === "true";

const client = new KiwoomClient({
  appKey: process.env.KIWOOM_APP_KEY ?? "",
  appSecret: process.env.KIWOOM_APP_SECRET ?? "",
  accountNo: process.env.KIWOOM_ACCOUNT_NO ?? "",
  isPaperTrading: IS_PAPER,
  dryRun: DRY_RUN,
});

const strategy = new SimpleTargetStrategy({
  buyTargetPrice: 55000,
  takeProfitPct: 0.05,
  stopLossPct: 0.03,
});

console.log("=== 키움증권 자동 매매 봇 시작 ===");
console.log(`종목: ${SYMBOL} | 수량: ${QTY}주 | 모의투자: ${IS_PAPER} | DRY_RUN: ${DRY_RUN}`);

async function tick() {
  try {
    const { price, isMock } = await client.getCurrentPrice(SYMBOL);
    const decision = strategy.evaluate(price);
    const time = new Date().toLocaleTimeString("ko-KR");

    console.log(
      `[${time}] ${SYMBOL} 현재가: ${price.toLocaleString()}원${isMock ? " (가상)" : ""} -> ${decision.action} (${decision.reason})`
    );

    if (decision.action === "BUY") {
      await client.buyMarket(SYMBOL, QTY);
      strategy.onFilled("BUY", price);
    } else if (decision.action === "SELL") {
      await client.sellMarket(SYMBOL, QTY);
      strategy.onFilled("SELL", price);
    }
  } catch (err) {
    console.error("[오류]", err.message);
  }
}

tick();
setInterval(tick, POLL_MS);
