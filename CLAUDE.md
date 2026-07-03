# CLAUDE.md — Juxta Project Constitution

Juxta는 JSON과 XML의 key-value 데이터를 **공통 정규 트리**로 변환해 **키 경로 기준**으로
의미 비교하고 차이를 시각화·리포트하는 **로컬 Electron 데스크탑 앱**이다.

## 불변 규칙 (위반 PR 거부)

1. **`packages/core`는 순수하다** — Electron / DOM / `node:fs` 등에 의존하지 않는다.
   파싱·정규화·diff는 문자열/객체만 입출력하는 결정적 순수 함수여야 한다.
2. **결정적 diff** — 동일 입력·옵션 → 동일 출력. 객체 키는 정렬 순서로 순회한다.
   `Date.now()` / `Math.random()` 등 비결정 소스를 엔진에 쓰지 않는다.
3. **Electron 하드닝 유지** — `contextIsolation:true`, `nodeIntegration:false`,
   `sandbox:true`를 끄지 않는다. 렌더러는 `node:fs`에 직접 접근하지 않는다.
4. **IPC는 최소·검증** — preload `contextBridge`로 화이트리스트 API만 노출하고,
   모든 IPC 페이로드를 Zod로 검증한다. 채널명은 `@juxta/shared`의 `IPC` 상수만 쓴다.
5. **네트워크 0** — 외부 네트워크 호출을 하지 않는다(오프라인). 자동 업데이트는 opt-in.
6. **UI 하드코딩 문자열 0** — 모든 문자열은 `i18n.ts`를 거친다 (ko/en).
7. **TypeScript strict**, 타입 에러 0, Biome 클린이 머지 게이트.
8. **core 커버리지 ≥ 90%** — 미만이면 CI 실패.

## 모노레포

```
packages/shared   공유 타입 + Zod 스키마 (정규 모델·옵션·IPC 계약)
packages/core     비교 엔진: parse(json/xml) → canonical → diff  (순수 TS)
packages/report   DiffResult → HTML / Markdown / CSV / JSON
apps/desktop      Electron(main/preload) + React 19 렌더러
```

## 정규 모델 계약

- 노드 3종: `object`(순서無 키맵) · `array`(순서有) · `scalar`(string|number|boolean|null)
- XML 매핑: 속성 → `@name`, 텍스트 → `#text`, 동일 태그 반복 → 배열,
  단일 `#text` 요소는 스칼라로 축약(옵션). XML 스칼라는 문자열로 유지(타입 판단은 옵션이 담당).
- 키 경로: `root.items[0].@id`, `root.body.#text`
- DiffKind: `added | removed | changed | type-changed | unchanged`

## 명령어

```bash
pnpm install            # 워크스페이스 설치 (electron/esbuild 빌드 승인됨)
pnpm test               # core 단위 테스트
pnpm test:cov           # + 커버리지 게이트(≥90%)
pnpm typecheck          # 전체 tsc --noEmit
pnpm lint               # biome check
pnpm dev                # electron-vite 개발 실행
pnpm build              # electron-vite 프로덕션 빌드 (out/)
pnpm --filter @juxta/desktop dist   # 설치본 패키징 (electron-builder)
```

## 환경 메모 (로컬)

- Node 24 + pnpm 11.9. pnpm 11은 미승인 네이티브 빌드를 하드페일 →
  `pnpm-workspace.yaml`의 `allowBuilds`에 electron/esbuild/electron-builder 승인.
- main/preload는 CJS로 빌드(sandbox 프리로드 호환). renderer는 Vite ESM 번들.
- Monaco는 CDN이 아닌 **번들된 로컬 monaco**를 사용(오프라인/CSP). 워커는 Vite `?worker`.
- **electron 실행이 "Electron uninstall"로 깨질 때**: 일부 머신에서 electron의 JS 추출기
  (extract-zip)가 조용히 실패해 `dist`가 256K 스텁이 된다(zip 자체는 정상). 시스템 unzip으로
  재추출 → `pnpm fix:electron` (필요 시 먼저 `pnpm rebuild electron`으로 zip 캐시 확보).
