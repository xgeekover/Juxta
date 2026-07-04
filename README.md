# Juxta

> **JSON · XML · CSV 데이터를 의미 기반으로 비교하는 로컬 데스크탑 앱**
> Semantic diff for JSON / XML / CSV — fully offline.

포맷(JSON/XML/CSV)이 서로 달라도 두 데이터를 **공통 정규 트리**로 변환해 **키 경로 기준**으로 비교하고,
차이(추가·삭제·변경·타입변경)를 색상 트리로 시각화합니다. 데이터가 기기 밖으로 나가지 않는 **완전 오프라인** 도구입니다.

## 🎬 미리보기

![Juxta demo — 비교 → 필터 → 원문 하이라이트](docs/img/demo.gif)

<table>
  <tr>
    <td width="50%"><b>JSON ↔ XML 크로스포맷 비교</b><br/><img src="docs/img/01-compare.png" alt="JSON ↔ XML 비교" /></td>
    <td width="50%"><b>CSV ↔ CSV 비교</b><br/><img src="docs/img/02-csv.png" alt="CSV 비교" /></td>
  </tr>
  <tr>
    <td colspan="2"><b>포맷 변환 (JSON → XML, 무손실 확인)</b><br/><img src="docs/img/03-convert.png" alt="포맷 변환" /></td>
  </tr>
</table>

---

## ✨ 주요 기능

- **의미 기반 키-경로 diff** — 객체 키 순서 무시, 값 차이만 정확히 산출
- **크로스 포맷 비교** — JSON ↔ XML ↔ CSV (같은 포맷끼리도 물론)
- **듀얼 Monaco 에디터** — 좌/우 붙여넣기·파일 열기, 포맷 자동 감지 + 문법 하이라이팅
- **차이 시각화** — added / removed / changed / type-changed 색상 칩·배지·필터, 개수 요약
- **원문 하이라이트** — 차이 항목 클릭 시 좌/우 에디터의 해당 위치로 점프 (JSON·XML)
- **포맷 변환** — 한 패널을 JSON/XML/CSV로 변환해 반대편에 넣고 즉시 비교 (무손실 확인)
- **리포트 내보내기** — HTML / Markdown / CSV / JSON
- **비교 옵션** — 배열 순서 무시, 느슨한 타입(`"1"`=1), 대소문자, 숫자 허용오차, XML 네임스페이스, CSV 헤더, 무시 경로(glob)
- **i18n** — 한국어 / 영어 · **다크 테마**
- **오프라인·로컬 전용** — 네트워크 호출 0, 민감 데이터도 안전

## 📦 설치 (무설치 실행)

[**Releases**](https://github.com/xgeekover/Juxta/releases) 에서 OS별 파일을 받아 바로 실행합니다.

| OS | 파일 | 실행 방법 |
|---|---|---|
| **macOS** | `Juxta-<버전>-mac-arm64.zip` | 압축 해제 → `Juxta.app` 실행 |
| macOS | `Juxta-<버전>-mac-arm64.dmg` | 마운트 후 Applications로 드래그 |
| **Windows** | `Juxta-<버전>-win-x64.exe` (portable) | 더블클릭 (설치 불필요) |
| **Linux** | `Juxta-<버전>-linux-x86_64.AppImage` | `chmod +x` 후 실행 |

> ⚠️ **macOS 미서명 안내**: 코드 서명이 되어 있지 않아 처음 실행 시 Gatekeeper 경고가 뜹니다.
> `Juxta.app`을 **우클릭 → 열기 → 열기**로 한 번만 허용하면 됩니다.

## 🖱 사용법

1. 왼쪽·오른쪽 패널에 데이터를 **붙여넣기** 하거나 **파일 열기**(`.json` / `.xml` / `.csv` / `.tsv`)
2. 포맷은 **자동 감지**되며, 필요하면 드롭다운에서 직접 지정
3. **비교** 클릭 → 하단에 차이 요약·목록 표시
4. 필터 칩으로 종류별 보기, 항목 클릭으로 **원문 위치 하이라이트**
5. **변환 →** 드롭다운으로 포맷 변환, **리포트 내보내기**로 결과 저장

### 크로스 포맷 팁
- CSV는 **행 객체 배열**(`[{...}, ...]`)로 파싱되므로, JSON과 비교하려면 JSON도 **최상위가 배열**이어야 합니다.
- XML은 문자열 값이라 JSON 숫자와 비교 시 **"느슨한 타입"**을 켜세요.

## 🛠 기술 스택

| 레이어 | 기술 |
|---|---|
| 데스크탑 셸 | **Electron** (contextIsolation · sandbox 하드닝) |
| 빌드 | **electron-vite** + pnpm 모노레포 |
| UI | **React 19** + TypeScript 5(strict), Tailwind CSS v4 |
| 에디터 | **Monaco Editor** (로컬 번들, 오프라인) |
| 상태/검증 | **Zustand** · **Zod** |
| 파싱 | JSON(native) · **fast-xml-parser** · 자체 CSV 파서(RFC 4180) |
| 비교 엔진 | **순수 TS** `packages/core` (Electron/DOM/fs 무의존) |
| 품질 | **Vitest**(97 테스트) · **Playwright**(Electron e2e) · **Biome** |
| 패키징 | **electron-builder** (dmg/zip · portable · AppImage) |

## 🏗 아키텍처 (pnpm 모노레포)

```
packages/
├─ shared   공유 타입 + Zod 스키마 (정규 모델·옵션·IPC 계약)
├─ core     비교 엔진: parse(JSON/XML/CSV) → canonical → diff / convert  (순수 TS)
└─ report   DiffResult → HTML/Markdown/CSV/JSON 포맷터
apps/
└─ desktop  Electron(main/preload) + React 19 렌더러
```

**설계 핵심**: 비교 엔진(`packages/core`)을 Electron/DOM/fs에 의존하지 않는 순수 함수로 분리해
결정적 단위 테스트를 보장하고, JSON·XML·CSV를 하나의 정규 트리로 통합해 크로스 포맷 비교를 well-defined 하게 만듭니다.

## 💻 소스에서 실행 / 개발

```bash
# 요구: Node 20+ , pnpm 11+
pnpm install
pnpm dev            # 개발 실행 (electron-vite)
pnpm test           # 단위 테스트 (core + report)
pnpm typecheck      # 전체 타입 검사
pnpm lint           # Biome
pnpm --filter @juxta/desktop dist   # 설치본/포터블 패키징 → apps/desktop/release/
```

> electron 실행이 `Electron uninstall`로 깨지면(일부 머신의 extract-zip 이슈): `pnpm fix:electron`

## 📄 라이선스

[MIT](./LICENSE) © 2026 xgeekover
