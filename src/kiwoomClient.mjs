/**
 * 키움증권 REST API 클라이언트 (토큰 발급, 시세 조회, 현금 매수/매도)
 * Node.js 18+ 내장 fetch 사용
 */

export class KiwoomClient {
  constructor({ appKey, appSecret, accountNo, isPaperTrading = true, dryRun = true }) {
    this.appKey = appKey;
    this.appSecret = appSecret;
    this.accountNo = accountNo;
    this.dryRun = dryRun;
    this.baseUrl = isPaperTrading
      ? "https://mockapi.kiwoom.com"
      : "https://api.kiwoom.com";
    this.accessToken = null;
    this.tokenExpiresAt = 0;
  }

  /** OAuth2 접근 토큰 발급 */
  async authenticate() {
    if (this.accessToken && Date.now() < this.tokenExpiresAt - 60_000) {
      return this.accessToken;
    }

    const res = await fetch(`${this.baseUrl}/oauth2/token`, {
      method: "POST",
      headers: { "Content-Type": "application/json;charset=UTF-8" },
      body: JSON.stringify({
        grant_type: "client_credentials",
        appkey: this.appKey,
        secretkey: this.appSecret,
      }),
    });

    if (!res.ok) {
      throw new Error(`토큰 발급 실패: ${res.status} ${await res.text()}`);
    }

    const data = await res.json();
    this.accessToken = data.token;
    // 보통 24시간 유효
    this.tokenExpiresAt = Date.now() + (data.expires_in ?? 86400) * 1000;
    return this.accessToken;
  }

  async request(path, apiId, body) {
    const token = await this.authenticate();
    const res = await fetch(`${this.baseUrl}${path}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json;charset=UTF-8",
        authorization: `Bearer ${token}`,
        "api-id": apiId,
      },
      body: JSON.stringify(body),
    });

    const json = await res.json();
    if (!res.ok) {
      throw new Error(`API 오류 (${apiId}): ${JSON.stringify(json)}`);
    }
    return json;
  }

  /** 주식 현재가 조회 (ka10001) */
  async getCurrentPrice(symbol) {
    if (this.dryRun && (!this.appKey || this.appKey === "your_app_key_here")) {
      // 키 미설정 시 테스트용 가상 시세 반환
      const mockPrice = 55000 + Math.floor(Math.random() * 1000 - 500);
      return { symbol, price: mockPrice, isMock: true };
    }

    const data = await this.request("/api/dostk/stkinfo", "ka10001", {
      stk_cd: symbol,
    });
    const price = Math.abs(Number(data.cur_prc ?? 0));
    return { symbol, price, raw: data, isMock: false };
  }

  /** 현금 매수 주문 (kt10000) */
  async buyMarket(symbol, qty) {
    return this.#placeOrder("BUY", "kt10000", symbol, qty, 0, "3");
  }

  /** 현금 매도 주문 (kt10001) */
  async sellMarket(symbol, qty) {
    return this.#placeOrder("SELL", "kt10001", symbol, qty, 0, "3");
  }

  async #placeOrder(side, apiId, symbol, qty, price, tradeType) {
    const payload = {
      dmst_stex_tp: "KRX",
      stk_cd: symbol,
      ord_qty: String(qty),
      ord_uv: String(price),
      trde_tp: tradeType, // "3": 시장가, "0": 보통(지정가)
      cond_uv: "",
    };

    if (this.dryRun) {
      console.log(`[DRY_RUN] ${side} 주문 시뮬레이션:`, payload);
      return { dryRun: true, side, payload };
    }

    const result = await this.request("/api/dostk/ordr", apiId, payload);
    console.log(`[실제 주문 전송] ${side} 결과:`, result);
    return result;
  }
}
