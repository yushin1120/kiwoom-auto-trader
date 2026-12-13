# 키움증권 REST API 자동 매수·매도 봇

Node.js(v18 이상, 추가 패키지 설치 불필요)로 작성된 키움증권 REST API 기반 자동 매매 스타터입니다.

## 1. 사전 준비
1. 키움증권 Open API(REST API) 포털에서 **App Key**와 **App Secret**을 발급받습니다.
2. `.env.example`을 복사해 `.env` 파일을 만들고 키와 계좌번호를 입력합니다.
3. 처음 테스트할 때는 반드시 `IS_PAPER_TRADING=true`(모의투자) 및 `DRY_RUN=true`(주문 시뮬레이션) 상태로 동작을 확인하세요.

## 2. 실행 방법
```powershell
cd C:\Users\August\.gemini\antigravity\scratch\kiwoom-auto-trader
node src/index.mjs
```

> **주의:** 실제 계좌(`IS_PAPER_TRADING=false`, `DRY_RUN=false`)로 전환하기 전에는 반드시 모의투자 환경에서 주문 체결 및 전략 로직을 충분히 검증하시기 바랍니다.
