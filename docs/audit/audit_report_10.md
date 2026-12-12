# InstaDesk 감사 10 — 미출시 작업 공간 전체 감사

2026-12-12 KST · 단독 감사 · **HOLD** · Major 6건, Minor 3건, 신규 위험 수용 없음

**완성본 커밋을 보류하고 main에 푸시하지 않는 것을 권고한다.** 다중 입력의 대상·결과 표시, 가려진 터미널 입력, 지연 표본에 재현 가능한 결함이 있다. 별도로 기존 잠금 파일의 런타임 의존성 때문에 현재 main CI 필수 명령도 실패한다. 보존용 로컬 커밋은 기술적으로 가능하다. 이번 판정은 완성본 기준이며 Git 쓰기는 실행하지 않았다.

## 1. 감사 범위

- D:\web\instadesk, Windows x64, main `230466f6b3e1ea96cbf0c581d4c6ba303e41b333` (v2.2.1, 로컬 origin/main과 동일). 서버의 최신 참조는 조회하지 않았다. 기준은 CHANGELOG의 Unreleased이며 태그 릴리스 요청이 없다.
- 감사 전 수정 39개, 미추적 18개, 스테이징 0개. 추적 파일과 무시되지 않은 신규 파일 171개를 별도 경로에 복사하고 검증 후 원본과 파일별 SHA-256 일치 171/171을 확인했다. 변경 57개의 지문은 `729063789c2ce7424e2c49b5bfdb40381716f9301d181c4f36d77dcc7774a636`이다. Windows에서 `git diff --name-only` 다음 `git ls-files -o --exclude-standard` 순서로 각 줄에 소문자 SHA-256, 공백 두 칸, Git 상대 경로를 두고 LF로 연결한 UTF-8 문자열의 SHA-256이다. 끝 개행과 이 보고서는 제외했다.
- 신규 파일은 `docs/design/` 12개와 `src/components/Panel.tsx`, `src/components/telemetry/ResourceBar.tsx`, `src/components/telemetry/useMachineMetrics.ts`, `src/i18n.ts`, `src/korean.ts`, `test/workspaceSettings.test.tsx`다. 추적 파일만 커밋하면 새 모듈 import와 설계 링크가 깨진다.
- 기준 문서는 AGENTS, AI_AUDIT_DOC_STANDARD, AI_CODING_STANDARD 관련 절, [spec](../../spec.md) §§3–5, [designs](../../designs.md), [승인 작업 공간](../design/workspace.md), DESIGN_DECISIONS §§14–16, IMPLEMENTATION_SUMMARY, README, CHANGELOG, BUILD_GUIDE, audit_roadmap, [감사 9](audit_report_9.md)다. 별도 보안 문서 대신 spec §§3·4.3과 실제 경계를 대조했다.
- React 18 / TypeScript / Zustand / xterm / Vite / Electron 45.2.1 / Node 24.22.1 / npm 11.19.1. src, electron, test, scripts, public, index.html, package.json·lock, tsconfig, vite·Tailwind·PostCSS 설정, .github/workflows/desktop.yml을 범위로 삼았다. 변경 전반과 공급망, 보관함, REST/SSE, PTY, Desktop, 패키지 연결부를 위험에 따라 검토했다. 모든 행의 무결함 보증은 하지 않는다.

## 2. 제외 범위와 증거 한계

기존 dist, dist-electron, release, 백업, 캐시, .git 내부, 과거 웹·Worker 자료는 이번 산출물에서 제외했다. 기존 node_modules는 브라우저용 비교 빌드·재현용 도구와 설치된 동일 버전 Electron 바이너리에 사용했다. 사용자 보관함과 실제 API 키를 사용하지 않았다. 실서버 생성·삭제, REST/SSE·PTY·Desktop 원격 수용, 실제 네이티브 화면 겹침과 휠·트랙패드, Linux x64/arm64, CI Node 22, 서명 및 공개 배포는 미검증이다. CI의 원격 실행 여부와 결과는 판정하지 않았다.

## 3. Pass 1 — 구현과 명세

### IMP-F016 · Major · Needs Fix · 입력 요청이 끝나도 대상이 남음

- 근거는 spec §5.5 177행, 작업 공간 60행, [SessionCommandBar 15–18, 58, 84–87행](../../src/components/SessionCommandBar.tsx#L58), [store 736–745행](../../src/store/useAppStore.ts#L736)이다. 입력 요청 필터를 누르면 ID만 저장한다. 상태가 바뀌어도 타일 배열이 같으면 무효화하지 않는다.
- Chrome 데모에서 첫 셸에 `confirm`을 보내고 Input required (1) → Y를 누른다. 완료 뒤 `Input required (0)`, `Idle`, `Selected 1`이 동시에 남았다. Quick replies를 다시 펼쳐 Y를 누르자 `instabox: y: command executed in demo microVM`이 출력됐다. 질문에 대한 응답이 일반 명령으로 바뀐다. 별도 컴포넌트 검사에서도 prompt → idle 뒤 전송 1회였다.
- Coder는 수동 선택과 요청 필터의 출처를 구분하고 필터의 대상 집합이 바뀌면 중지·재선택을 적용한다. 전송 직전에도 최신 대상을 대조한다. 요청 종료, 다른 타일로 교체, 일부 종료 때 이전 대상으로 호출 0회 및 직접 선택 정상 동작을 재검증한다.

### IMP-F017 · Minor · Needs Fix · 좁은 타일에서 셸 활동 정보가 사라짐

[CSS 181–182행](../../src/index.css#L181)은 492px 이하에서 .activity를 숨긴다. 390×844 데모의 두 Idle 레이블 폭은 모두 0px였다. VM 가동 표시와 질문 배너만으로 실행 중과 대기를 구분할 수 없다. spec §4.1과 작업 공간 상태 계약에 맞게 Coder가 짧은 상태명 또는 동등한 접근 방법을 제공하고 390px에서 실행·대기·요청·미연결 및 긴 이름을 확인한다.

## 4. Pass 2 — 동작·신뢰성

### DBG-F024 · Major · Needs Fix · Electron이 거절한 입력도 성공으로 집계

- [TerminalView 362–367행](../../src/components/terminal/TerminalView.tsx#L362)에서 sendTerminal의 거절을 버리고 즉시 true를 반환한다. [preload 9행](../../electron/preload.ts#L9)은 Promise를 제공한다. [TerminalGateway 158–162행](../../electron/terminalGateway.ts#L158)은 세션이 준비되지 않았거나 입력이 한도를 넘으면 거절한다. [SessionCommandBar 36–46행](../../src/components/SessionCommandBar.tsx#L36)은 동기 반환값으로 성공을 세고 입력을 지운다.
- 모의 브리지에서 renderer ready 뒤 열린 소켓이 없는 실제 TerminalGateway.send를 호출했다. 거절 메시지 `Terminal session is not ready`를 먼저 단언했다. 실제 결과는 `Sent 1/1`, 입력 길이 0이었다. spec §5.5 177·187행과 이전 DBG-F019의 0건 보존 취지가 이 경로에서 깨진다. 기존의 컨트롤러 부재 검사와 다른 경계다.
- Coder는 다중 전송 결과를 대상별 IPC 수락 시점에 판정한다. 명령 실행 완료까지 추정하지 않는다. 전체 거절 시 0/N과 원문 보존, 일부 거절 시 실패 대상 표시, 대기 중 새 입력·잠금·창 닫기 후 늦은 결과 폐기를 검사한다.

### DBG-F025 · Major · Needs Fix · 갱신 요청이 지연되면 표본 나이도 멈춤

[useMachineMetrics 22–25, 38–47행](../../src/components/telemetry/useMachineMetrics.ts#L38)과 [ResourceBar 28–35행](../../src/components/telemetry/ResourceBar.tsx#L28)을 대조했다. 최초 표본 성공 후 30초의 두 번째 요청을 보류했다. 60초 이후 tick은 refresh만 부르고 loading 분기가 즉시 반환한다. 가상 시각 95초에서 호출 2회, CPU 44%, `59s ago`, 지연 표시 없음이었다. spec §4.1과 README의 90초 기준에 어긋난다. Coder는 표본 경과 계산을 조회와 분리하고 응답 지연 중에도 89초·90초 경계, 중복 요청 없음, 회복 시 지연 해제를 검증한다.

### DBG-F026 · Minor · Needs Fix · 같은 서버의 빈 표본이 복귀한 타일에 전달되지 않음

[useMachineMetrics 17–20, 45–54행](../../src/components/telemetry/useMachineMetrics.ts#L45)에서 비가시 구독자에게 결과를 전달하지 않으며 빈 성공 상태는 tick에서도 재전달하지 않는다. 두 구독자가 같은 최초 값을 받은 뒤 하나를 숨기고 다음 조회에 빈 배열을 반환했다. 다시 보이고 2초 후에도 첫 타일은 empty, 두 번째는 old였다. Coder는 가시성 복귀 시 빈 표본을 포함한 현재 상태를 즉시 전달한다. 두 타일이 같은 대기 상태가 되며 추가 API 호출이 없는지 확인한다.

### DBG-F027 · Minor · Needs Fix · 저장소 읽기 차단 시 첫 렌더링 실패

[언어 처리](../../src/i18n.ts#L8)는 예외를 처리하지만 [store 219–221행](../../src/store/useAppStore.ts#L219)의 초기화가 [cryptoVault 81, 317행](../../src/services/cryptoVault.ts#L81)에서 읽기 예외를 전파한다. 새 Chrome 페이지에서 시작 전에 Storage.prototype.getItem이 SecurityError를 던지게 하자 #root가 비었다. 기존 저장소 의존성이며 일반 Electron에서 발생 빈도는 미확정이다. 쓰기만 실패하는 기존 테스트는 통과했다. Coder는 읽기 불가를 미생성 보관함과 분리하고 덮어쓰기를 막아야 한다. 안전한 오류 안내와 현재 창 언어 전환, 읽기 복구 후 기존 보관함 보존을 확인한다.

## 5. Pass 3 — 보안 및 사용자 제어

### SEC-F014 · Major · Needs Fix · 실제 동봉 ws의 High 권고 및 필수 CI 실패

- [package-lock 3942–3944행](../../package-lock.json#L3942)의 ws 8.22.1은 HEAD와 같다. [Windows](../../scripts/package-win.mjs)와 [Linux](../../scripts/package-linux.mjs) 모두 ws를 복사하고 이번 Windows ZIP 추출본의 resources/app/node_modules/ws/package.json에서도 8.22.1을 확인했다.
- [상류 보안 공지 GHSA-37g9-w4hg-h9qr](https://github.com/websockets/ws/security/advisories/GHSA-37g9-w4hg-h9qr)에 따르면 해당 버전은 메모리 고갈로 연결 프로세스가 종료될 수 있고 8.x 수정 시작 버전은 8.23.0이다. WSS 상대는 허용된 호스트로 제한된다. 실제 서비스에서 장애를 일으키는 실험은 하지 않았다.
- [desktop.yml 3–5, 15–42행](../../.github/workflows/desktop.yml#L39)에서 main push의 3개 패키지 작업이 같은 검사를 수행한다. 로컬에서 프로덕션과 전체 감사 각각 High 1건, 종료 1이다. 현재 공지와 잠금 파일이면 패키징 전에 실패할 것으로 예상한다.
- Coder는 호환 패치 버전을 골라 manifest와 lock의 범위를 확인하고 깨끗한 설치, npm audit, PTY 회귀, 각 아카이브에 실제 포함한 버전을 검증한다. 감사 중 의존성 수정은 하지 않았다.

### SEC-F015 · Major · Needs Fix · 민감한 요청 중 명시적 다중 전송으로 다른 셸에 입력이 노출됨

- [SessionCommandBar 18, 36–48, 77–87행](../../src/components/SessionCommandBar.tsx#L77)은 민감 상태 경고만 표시한다. [TerminalView 161–175행](../../src/components/terminal/TerminalView.tsx#L161)의 직접 키 입력 미러링 검사와 별도 경로다.
- Chrome 데모에서 첫 타일만 선택하고 `sudo`로 모의 암호 요청을 만든 뒤 All (2)와 Mirror keystrokes를 켰다. `Sensitive prompt. Mirroring is paused.`가 보이는 상태에서 공용 입력란에 비밀이 아닌 `AUDIT_FIXTURE`를 넣어 SEND를 눌렀다. 두 번째 일반 셸의 xterm 출력에도 같은 문자열이 나타났다. **자동 미러링이 재개된 사례는 아니다.** 사용자가 명시적으로 여러 대상을 선택해 보냈으며 실제 비밀번호나 원격 서버는 사용하지 않았다.
- spec §5.5의 직접 키 미러링 제한은 기존 SEC-F011 검사에서 통과한다. 승인안 60·82행의 민감 입력 차단과 공용 입력란의 평문 노출 위험을 고려하면 수동 팬아웃에 대한 명시적 규칙도 필요하다. Architect/Coder는 민감 요청이 포함된 공용 입력·빠른 응답을 차단하고 해당 개별 셸로 안내하는 것을 권고한다. 두 셸 중 한쪽만 민감한 경우, 클릭·Enter·빠른 응답 및 직접 입력에서 다른 셸로 복제되지 않는지 재검증한다.

### SEC-F016 · Major · Needs Fix · 서버 서랍 뒤의 셸이 키보드 명령을 실행함

[App 61–79행](../../src/App.tsx#L61)과 [SidebarVmList 20–25행](../../src/components/SidebarVmList.tsx#L20)은 검색창으로 포커스를 옮기지만 배경 워크스페이스는 키보드로 접근 가능하다. Chrome 390×844에서 데모 셸 한 개를 열고 Servers → 검색창 → Tab을 반복하면 서랍 하단을 지나 Session, View, Focus, Tile menu와 xterm-helper-textarea에 도달한다. 서랍이 보이는 동안 `AUDIT_COVERED`와 Enter를 입력하자 데모 셸에 실행 결과가 나타났다. 포인터 가림과 네이티브 Desktop 숨김만으로는 가려진 대상에 대한 오입력을 막지 못한다. Coder는 서랍이 열린 동안 배경 작업 영역을 inert 처리하거나 동등하게 격리하고 Tab·Shift+Tab·Esc·포커스 복귀, 1024px 경계, 내부 대화상자 및 닫은 뒤 정상 입력을 확인한다.

### 그 밖의 확인

- 기존 app 자산 제한, sandbox/contextIsolation, preload 호출자, 목적지와 API 경로, vault 동시성·잠금, 프로필별 취소, SSE 결과 분리 및 Desktop 가림 경로를 코드와 기존 테스트에 대조했다. 감사 9의 7개 항목과 관련한 기존 테스트를 포함해 다시 실행했다. 이전 수용 결과를 새 UI와 의존성에 일괄 적용하지 않았다.
- 변경 텍스트의 키·토큰·개인키 패턴 검사에서 spec의 기존 데모 문자열을 확인했다. 추가 PNG 10개의 축소 화면도 검토했다. 신규 실키 노출 정황은 보지 못했다. 전체 Git 이력, 이미지 전수 OCR, 외부 서비스까지 검증한 것은 아니다.

## 6. 교차 판정

CI 차단은 UI 변경과 독립적이다. SEC-F015는 직접 키 미러링을 통과하는 상태에서도 별도 SEND 경로에서 발생한다. IMP-F016은 대상을 고르는 시점, DBG-F024는 전송 후 집계 시점의 문제다. 각 경계를 따로 검사해야 한다. 타일·세션 변경 시 기존 선택 무효화와 명시 선택 기본값은 보존한다.

## 7. 필수 수정 및 커밋 범위

1. SEC-F014의 런타임 의존성을 정리하고 실제 패키지와 CI 명령에서 확인한다.
2. SEC-F015·016, IMP-F016, DBG-F024의 입력 경계를 수정하고 DBG-F025의 지연 판정을 복구한다.
3. IMP-F017, DBG-F026·027은 수정하거나 담당자·영향·후속 확인 조건을 정해 명시적으로 이관한다. 미추적 파일을 포함한 실제 커밋 후보에서 재감사한다. 캐시·앱 데이터·기존 및 감사용 패키지는 포함하지 않는다.

## 8. 기존 제약

감사 9의 KR-001 실서비스 수용, KR-002 서명 및 ASAR/Fuses, KR-003 번들 경고는 계속 구분한다. 서비스 수용과 패키지 검증은 릴리스 담당자가 확인할 영역이다. 렌더러 청크는 621.55 kB로 기본 500 kB 경고가 남는다. 이번 Major에 대한 위험 수용 기록은 없다.

## 9. 명세 보완

요청 집합 변경 시 재선택의 범위, 민감 상태의 명시 전송과 자동 미러링 차이, 저장소 읽기 불가 시 허용할 화면을 문서화한다. §5.5에 남은 타일 단위 SYNC 표현은 상단 다중 제어 중심의 신규 계약과 맞춘다. 현재 소스 빌드 변경은 Unreleased로 표기돼 있어 버전 미증가 자체를 일반 커밋 차단 사유로 삼지 않았다.

## 10. 실행 기록과 재감사 체크리스트

작업 루트에서 Git·의존성 감사를 실행했다. 별도 검증 경로는 루트 아래 `.playwright-cli/audit10-230466f`와 `-probe` 사본이다. 임시 로그 대신 재현 조건과 관찰값을 이 보고서에 보존한다.

| 검사 | 결과 |
|---|---|
| git status --short --branch, git diff --stat, git diff --cached --stat, git diff --check, npm ls --depth=0 | 종료 0. 일부 CRLF 변환 예고, 스테이징 없음 |
| npm ci --offline --no-audit --no-fund | 종료 1. zustand 캐시가 없어 ENOTCACHED |
| npm ci --no-audit --no-fund --fetch-retries=1 --fetch-timeout=20000 | 종료 0. 격리 설치 214개. esbuild 설치 스크립트 정책 경고 |
| npm test -- --maxWorkers=4 --reporter=dot | 종료 0. 33개 파일 134개 통과, 22.09초 |
| npm run build | 종료 0. tsc --noEmit, Vite, Electron main/preload 빌드 통과 |
| npm audit --omit=dev --audit-level=high 및 npm audit --audit-level=high | 각각 종료 1. High 1건 동일, SEC-F014 |
| node scripts/package-win.mjs 및 Expand-Archive | 종료 0. 기존 설치에서 Electron 45.2.1 dist를 복사해 사용. ZIP 158,424,088바이트, SHA-256 `2e03c5a2509a4320125cb5ca0916aac6992c986aad29d83e5f81f2b3fe9d7f8b`. 감사 사본 전용이며 공개 버전 자산과 다르다 |
| 추출본 시작 검사 | 임시 Electron 런처에서 app.setPath('appData', 격리 경로), app.setAppPath(추출한 resources/app), main.cjs 로드 후 --smoke-test. 최초 ko 외부 40초 대기 실패 후 같은 프로세스의 성공 로그 확인. 종료 확인 후 en-US 및 ko 재실행 각각 isolated userData true, Desktop smoke passed, 종료 0. 첫 지연 원인 미확정. 배포 EXE 직접 실행은 제외 |
| Playwright CLI와 Chrome, 로컬 루프백 데모 | 브라우저용 빌드 JS와 ZIP의 JS 해시 일치, 추출 main.cjs와 빌드 해시 일치. ko → en에서 xterm 2개 유지, 설정·메트릭 Esc 복귀 및 새로고침 후 English 유지. 1440×900, 1280×720, 1024×768, 390×844에서 상태줄 하단 각각 887/887, 707/707, 408/755, 444/835px. 헤더·타일 도구·상태줄 가로 초과 0px. 결함은 본문 참조 |
| 별도 Vitest 검사 | 기존 134건과 별개로 4개 기대 동작 모두 실패, 종료 1. 아래 부록으로 재현 가능 |

- [ ] 의존성 감사 종료 0과 아카이브 런타임 버전 확인
- [ ] 요청 종료·교체, 민감 상태, 서랍 뒤 입력, IPC 전체 및 일부 거절에서 전송 대상과 집계 확인
- [ ] 90초 경과·빈 표본·가시성 전환·저장소 차단·좁은 타일 재검증
- [ ] 동일 후보의 기존 테스트, 추가 회귀, 빌드, Windows 시작 검사와 main CI 조건 확인

## 11. 최종 판정

**HOLD.** 완성본 커밋과 main 푸시 모두 보류한다. 릴리스 역시 승인하지 않는다. 기존 134개 테스트의 성공만으로 새 경계와 CI 실패를 해소할 수 없다.

## 12. Coder Handoff

`docs/audit/audit_report_10.md`의 finding을 spec·승인 설계·소스와 대조한다. 변경할 계약과 검증 순서를 먼저 문서에 반영하고, 각각의 재현을 회귀 검사로 만든 뒤 수정한다. 실패와 성공 증거, 실제 동봉 버전, 미검증 범위를 별도 결과에 기록한다. 기존 보고서와 사용자 작업은 보존하고 재감사를 요청한다.

<details>
<summary>부록 — 별도 Vitest 검사 원문 4건</summary>

의존성이 설치된 별도 사본에서 아래 내용을 `test/audit10.test.tsx`로 두고 `node node_modules/vitest/vitest.mjs run test/audit10.test.tsx --reporter=verbose`로 실행할 수 있다. 이번 재현은 probe 사본에서 상위 프로젝트의 동일 Vitest 5.0.5를 사용했다. fixture 전용 jsdom과 모의 브리지를 사용하며 원격 접속은 없다. 첫 검사는 수락 전후의 경계를, 두 번째 검사는 상태 변화 직후의 호출 여부를 본다. 실제 클릭 가능성은 Chrome으로 별도 확인했다.

```tsx
import { terminalRegistry } from '../src/components/terminal/terminalRegistry';
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import { cryptoVault } from '../src/services/cryptoVault';
import { instaboxClient } from '../src/services/instaboxClient';
import { TerminalView } from '../src/components/terminal/TerminalView';
import { useAppStore } from '../src/store/useAppStore';
import type { DesktopBridge } from '../src/types/desktopBridge';

vi.mock('@xterm/xterm', () => ({ Terminal: class {
  cols = 80;
  rows = 24;
  loadAddon() {}
  open() {}
  writeln() {}
  write() {}
  clear() {}
  dispose() {}
  onData() {}
  onResize() {}
} }));
vi.mock('@xterm/addon-fit', () => ({ FitAddon: class { fit() {} } }));
vi.mock('@xterm/addon-web-links', () => ({ WebLinksAddon: class {} }));

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
  cryptoVault.resetVault();
  delete window.instadeskDesktop;
});

import { fireEvent } from '@testing-library/react';
import { SessionCommandBar } from '../src/components/SessionCommandBar';
import { ResourceBar } from '../src/components/telemetry/ResourceBar';
import { useMachineMetrics } from '../src/components/telemetry/useMachineMetrics';
import { TerminalGateway } from '../electron/terminalGateway';
it('reports a rejected terminal input and keeps command', async()=>{
  await cryptoVault.initializeVault('audit-fixture-only');
  const profileId=await cryptoVault.addProfile('Fixture','ibk_test');
  vi.stubGlobal('ResizeObserver',class {observe(){} disconnect(){}});
  let emit:any;
  const gateway = new TerminalGateway(()=>{});
  const send=vi.fn(async (id:string, data:string)=>gateway.send(id,data));
  window.instadeskDesktop={isDesktop:true, openTerminal:vi.fn().mockResolvedValue(undefined),closeTerminal:vi.fn(),closeAll:vi.fn(),
     sendTerminal:send,resizeTerminal:vi.fn().mockResolvedValue(undefined),onTerminalEvent:(cb:any)=>{emit=cb;return ()=>{};}} as any;
  vi.spyOn(instaboxClient,'getTerminalWebSocketUrl').mockResolvedValue({url:'wss://example.invalid',protocols:[]});
  useAppStore.getState().addTile('m_1',profileId);
  const {tileId}=useAppStore.getState().tiles[0];
  render(<><TerminalView tileId={tileId} machineId="m_1" profileId={profileId} sessionName="main" onSessionChange={()=>{}}/><SessionCommandBar/></>);
  await waitFor(()=>expect(emit).toBeTypeOf('function'));
  act(()=>emit({id:tileId,type:'ready'}));
  fireEvent.click(screen.getByText('All (1)'));
  const input=screen.getByPlaceholderText(/LIVE PTY COMMAND/) as HTMLInputElement;
  fireEvent.change(input,{target:{value:'echo audit'}});
  await act(async()=>{fireEvent.click(screen.getByText('SEND'));});
  expect(send).toHaveBeenCalledOnce();
  await expect(send.mock.results[0].value).rejects.toThrow('Terminal session is not ready');
  console.log('rejected IPC',screen.getByRole('status').textContent,'input length',input.value.length);
  expect(input.value).toBe('echo audit');
});
it('requires renewed prompt selection once request is resolved',()=>{
  useAppStore.getState().clearAllTiles();
  const s=useAppStore.getState();s.addTile('vm','demo-default');
  const {tileId}=useAppStore.getState().tiles[0];
  const sendInput=vi.fn(()=>true);
  const release=terminalRegistry.register({tileId,sendInput,clear:vi.fn(),focus:vi.fn(),reconnect:vi.fn()});
  s.setSessionActivity(tileId,{status:'prompt',updatedAt:Date.now()});
  render(<SessionCommandBar/>);
  fireEvent.click(screen.getByText('Input required (1)'));
  act(()=>s.setSessionActivity(tileId,{status:'idle',updatedAt:Date.now()}));
  console.log('after prompt resolved',screen.getByText(/Selected/).textContent);
  fireEvent.click(screen.getByText('Y'));
  release();
  expect(sendInput).not.toHaveBeenCalled();
});
const sample=()=>({timestamp:new Date().toISOString(),cpuUsedPct:44,memUsedBytes:1,memTotalBytes:2});
it('ages visible samples even when a refresh stalls',async()=>{
  vi.useFakeTimers();
  const data=vi.spyOn(instaboxClient,'getMetrics').mockResolvedValueOnce({metrics:[sample()]}).mockImplementation(()=>new Promise(()=>{}));
  render(<ResourceBar machine={{id:'vm',profileId:'demo-default',state:'running'} as any} tile={{current:null}}/>);
  await act(async()=>{await vi.advanceTimersByTimeAsync(0)});
  await act(async()=>{await vi.advanceTimersByTimeAsync(95000)});
  console.log('95s',data.mock.calls.length,screen.getByRole('button').textContent);
  expect(screen.queryByText(/Delayed/)).toBeTruthy();
});
it('replays an empty sample batch to a returning subscriber',async()=>{
  vi.useFakeTimers();
  const visibility:any[]=[];
  vi.stubGlobal('IntersectionObserver',class { constructor(cb:any){visibility.push((v:boolean)=>cb([{isIntersecting:v}]))} observe(){} disconnect(){} });
  const data=vi.spyOn(instaboxClient,'getMetrics').mockResolvedValueOnce({metrics:[sample()]}).mockResolvedValue({metrics:[]});
  function Tile(){ const m=useMachineMetrics('p','v',true,React.useRef(document.body));return <span>{m.samples.length?'old':'empty'}</span>}
  const view=render(<><Tile/><Tile/></>);
  await act(async()=>{visibility[0](true);visibility[1](true);await vi.advanceTimersByTimeAsync(0);});
  await act(async()=>{visibility[1](false);await vi.advanceTimersByTimeAsync(30000);});
  await act(async()=>{visibility[1](true);await vi.advanceTimersByTimeAsync(2000);});
  console.log('visibility',data.mock.calls.length,view.container.textContent);
  expect(screen.queryByText('old')).toBeNull();
});
```

</details>
