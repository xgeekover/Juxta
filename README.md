# Juxta

> JSON ↔ XML key-value 데이터를 **의미 기반**으로 비교하는 로컬 Electron 데스크탑 앱.

포맷(JSON/XML)이 달라도 두 데이터를 **공통 정규 트리**로 변환해 **키 경로 기준**으로 비교하고,
차이(추가/삭제/변경/타입변경)를 색상 트리로 시각화하고 리포트로 내보낸다. 완전 오프라인 —
데이터가 기기 밖으로 나가지 않는다.

## 특징

- **의미 기반 키-경로 diff** — 객체 키 순서 무시, JSON↔JSON · XML↔XML · **JSON↔XML 교차** 비교
- **Monaco 듀얼 에디터** — 좌/우 붙여넣기 또는 파일 열기, 포맷 자동 감지
- **비교 옵션** — 배열 순서 무시, 느슨한 타입(`"1"`=1), 대소문자, 숫자 허용오차,
  XML 네임스페이스, 무시 경로(glob)
- **리포트 export** — HTML / Markdown / CSV / JSON
- **i18n** — 한국어 / 영어

## 구조 (pnpm 모노레포)

| 패키지 | 역할 |
|---|---|
| `packages/shared` | 공유 타입 + Zod 스키마 (정규 모델·옵션·IPC 계약) |
| `packages/core` | 비교 엔진 (parse → canonical → diff) · **순수 TS, 커버리지 98%** |
| `packages/report` | DiffResult → HTML/Markdown/CSV/JSON 포맷터 |
| `apps/desktop` | Electron(main/preload) + React 19 렌더러 |

## 빠른 시작

```bash
pnpm install
pnpm test        # core 엔진 단위 테스트
pnpm dev         # 앱 개발 실행
pnpm build       # 프로덕션 번들
```

## 기술 스택

Electron · electron-vite · React 19 · TypeScript(strict) · Tailwind v4 · Monaco ·
Zustand · Zod · fast-xml-parser · Vitest · Biome

## 상태

MVP 스캐폴딩 — 핵심 엔진(JSON/XML/교차 diff) + 옵션 + 리포트 + 듀얼 에디터 UI 구현.
설계·요구사항·파이프라인 문서는 Obsidian/Notion `projects/Juxta`에 있다.
다음: Playwright(Electron) e2e, S5 원문 하이라이트, 코드 서명·자동 업데이트.

라이선스/보안 원칙 등 개발 규약은 [`CLAUDE.md`](./CLAUDE.md) 참고.
