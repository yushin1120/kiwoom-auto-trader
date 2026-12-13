/**
 * 단순 분할/목표가·손절가 기반 자동 매매 전략 예제
 */

export class SimpleTargetStrategy {
  constructor({
    buyTargetPrice,
    takeProfitPct = 0.05, // +5% 익절
    stopLossPct = 0.03, // -3% 손절
  }) {
    this.buyTargetPrice = buyTargetPrice;
    this.takeProfitPct = takeProfitPct;
    this.stopLossPct = stopLossPct;
    this.holding = false;
    this.entryPrice = 0;
  }

  evaluate(currentPrice) {
    if (!this.holding) {
      if (currentPrice <= this.buyTargetPrice) {
        return { action: "BUY", reason: `목표 매수가(${this.buyTargetPrice}원) 이하 도달` };
      }
      return { action: "HOLD", reason: "매수 대기 중" };
    }

    const changePct = (currentPrice - this.entryPrice) / this.entryPrice;
    if (changePct >= this.takeProfitPct) {
      return {
        action: "SELL",
        reason: `익절 목표(+${(this.takeProfitPct * 100).toFixed(1)}%) 도달`,
      };
    }
    if (changePct <= -this.stopLossPct) {
      return {
        action: "SELL",
        reason: `손절 기준(-${(this.stopLossPct * 100).toFixed(1)}%) 도달`,
      };
    }

    return {
      action: "HOLD",
      reason: `보유 중 (수익률 ${(changePct * 100).toFixed(2)}%)`,
    };
  }

  onFilled(action, price) {
    if (action === "BUY") {
      this.holding = true;
      this.entryPrice = price;
    } else if (action === "SELL") {
      this.holding = false;
      this.entryPrice = 0;
    }
  }
}
