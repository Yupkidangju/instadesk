# 감사 10 수정 및 재감사 요청

2026-12-12 KST · main 230466f와 미출시 작업 트리 · [원본](audit_report_10.md) · [계약](../../spec.md) §§3.2, 4, 5.5

## 작업 순서와 수용 기준

1. 기존 변경과 원본을 보존하고 현행 코드·승인 설계와 9건을 대조한다. 계약을 먼저 반영하고 수정 전 재현을 기록한다.
2. SEC-F014의 manifest와 lock을 함께 갱신하고 깨끗한 설치에서 npm 감사와 실제 동봉 버전을 확인한다.
3. IMP-F016, DBG-F024, SEC-F015는 요청 집합 변경·IPC 거절·민감 입력을 각각 검사한다. SEC-F016과 IMP-F017은 서랍 키보드 격리 및 390px 상태 글자를 확인한다.
4. DBG-F025·026은 89/90초와 빈 표본 복귀, DBG-F027은 읽기 차단과 복구를 검사한다.
5. 전체 테스트·빌드·감사·패키징·브라우저 검증을 기록하고 미추적 파일을 포함한 동일 후보의 독립 재감사를 요청한다. 커밋·푸시 보류.

## 재감사 대상

구현자 자체 검증 완료. **독립 재감사 요청 · 기존 HOLD 유지**. 기준 커밋 `230466f6b3e1ea96cbf0c581d4c6ba303e41b333` 위의 미출시 변경 전체가 대상이다. 원본과 이 결과서만 제외하고 원본 §1 방식으로 계산한 변경 파일 64개의 지문은 `137b535bc57324ec6182a6f07044b3380ff1fb301bbc55abcfc1aaeb12cc7408`이다. 기존 미추적 설계 12개와 신규 소스·테스트·검증 스크립트를 포함한다. 스테이징 0건. 기존 ZIP과 릴리스는 보존했다.

## 지적별 대조와 회귀

수정 전 루트에서 원본 부록을 그대로 옮긴 뒤 `node node_modules/vitest/vitest.mjs run test/audit10.test.tsx --reporter=verbose`를 실행했다. 4개 모두 원본과 같은 증상으로 실패했다(종료 1). 이를 [회귀 테스트](../../test/audit10.test.tsx)로 정리하고 아래 조건을 추가했다. 나머지 화면 증상은 감사 원본과 수정 전 코드를 대조하고 수정 후 실제 Chrome에서 확인했다.

| ID · 심각도 | 관찰과 수정 근거 | 수정 후 확인 |
|---|---|---|
| IMP-F016 · Major | §5.5. 요청 종료 뒤 Selected 1, Y 호출 1회. 스토어가 필터 선택의 출처를 보존하고 요청 집합 변경 시 선택과 미러링을 해제한다. 전송 직전에도 집합을 확인한다. | 종료·교체·일부 종료·추가 모두 Selected 0, 이전 대상 호출 0회. 직접 선택은 활동 전환 후 한 번 전달. Chrome confirm → 요청 선택 → Y → Idle에서 재응답 불가. |
| IMP-F017 · Minor | §4.1과 [승인안](../design/workspace.md). 좁은 타일 CSS가 활동을 숨겼고 미연결 레이블은 렌더링에서 제외했다. 이름과 상태를 한 그룹에 넣고 좁으면 줄을 나눈다. | [Chrome 회귀](../../scripts/audit10-browser.js) 390×844, 긴 서버명 포함. Idle 19px, Executing 51px, Input required 76px, Disconnected 72px. |
| DBG-F024 · Major | §5.5. 실제 TerminalGateway의 미준비 거절에도 Sent 1/1과 입력 길이 0. 레지스트리가 대상별 Promise 결과를 반환하고 다중 제어가 수락을 기다린다. | 실제 게이트웨이 거절에서 0/1, 원문 보존. 모의 1/2에서 실패 프로필·서버·세션 표시. 중복 제출 차단, 후속 편집 보존, 잠금·닫기·재선택 뒤 늦은 결과 폐기. |
| DBG-F025 · Major | §4.1. 95초에도 59s ago. 공유 피드의 조회 중복 방지와 표본 시계 갱신을 분리했다. | 89초 정상, 90초·95초 지연, 요청 2회, 최신 응답에 지연 해제. |
| DBG-F026 · Minor | §4.1. 복귀 직후 empty/old 불일치. 보이는 구독자에 현재 스냅샷을 즉시 전달한다. | 최초 old/old → 비가시 중 empty/old → 복귀 즉시 empty/empty. 추가 호출 없이 총 2회. |
| DBG-F027 · Minor | §3.2. 초기 저장소 읽기 예외가 모듈 초기화를 중단했다. 실패 상태에서 보관함 생성과 작업 화면을 닫고 언어 전환과 재조회만 허용한다. | [첫 렌더링 검사](../../test/vaultReadFailure.test.tsx)에서 SecurityError, 쓰기 0회, 언어 전환·반복 실패·복구, 잠긴 기존 프로필과 암호문 동일성, 프리셋 복원 확인. Chrome도 차단·복구 성공. |
| SEC-F014 · Major | 기존 8.22.1에서 운영 감사 High 1건, 종료 1. [상류 공지](https://github.com/websockets/ws/security/advisories/GHSA-37g9-w4hg-h9qr)와 npm 결과를 대조해 manifest 범위 ^8.23.2와 lock 8.23.2로 올렸다. | [게이트웨이 테스트](../../test/terminalGateway.test.ts)가 설치 버전·lock 일치와 수정 하한을 검사한다. 두 감사 및 아래 두 아카이브 확인. |
| SEC-F015 · Major | §5.5. 직접 키 미러링에만 적용되던 민감 요청 보호를 공용 입력란·SEND·Enter·빠른 응답으로 확대했다. | [데모 결합 검사](../../test/terminalLiveDemoIntegration.test.tsx)에서 한쪽만 sudo 요청 시 공용 전송과 Y 차단. 직접 입력은 첫 셸만 처리하며 두 번째 출력 불변. Chrome에서 비활성 상태와 복제 차단 확인. |
| SEC-F016 · Major | §4.2. 서랍 뒤 배경에 키보드로 접근할 수 있었다. 헤더와 작업 영역을 inert 처리하고 서랍의 Tab 순환과 호출자 복귀를 적용했다. | Chrome에서 검색창 시작, Tab과 Shift+Tab 각 20회 서랍 내부 유지, AUDIT_COVERED 미실행. 내부 필터와 서랍을 Esc로 차례로 닫고 호출자 복귀·셸 입력 확인. 1023px에서 차단, 1024px에서 해제. |

## 최종 검증 기록

Windows x64, Node 24.22.1, npm 11.19.1, Electron 45.2.1. 루트와 그 아래 격리 설치 `.playwright-cli/fix10`에서 소스·테스트·스크립트·public 및 빌드 입력 94개를 바이트 비교해 모두 일치했다. 중간 검사에서 부록의 미사용 import·브리지 모의 타입과 동기 반환을 전제한 테스트의 대기 오류를 수정했다. 프리셋 복구와 ws 회귀를 추가한 뒤 아래 최종 후보로 재실행했다.

| 검사 | 관찰 결과 |
|---|---|
| 격리 설치 `npm ci --no-audit --no-fund`, `npm run desktop:install` | 각각 종료 0. 214개 설치. esbuild 설치 스크립트 정책 경고. |
| `npm test -- --maxWorkers=4 --reporter=dot` | 양쪽 종료 0. 35개 파일 148건 통과(기존 134건, 추가 14건). 루트 20.17초, 격리 24.57초. |
| `npm run build` | 양쪽 종료 0. tsc --noEmit, Vite, Electron main/preload 성공. 렌더러 624.33 kB로 기존 청크 경고 유지. |
| `npm audit --omit=dev --audit-level=high`, `npm audit --audit-level=high` | 루트와 격리 설치에서 각각 종료 0, 취약점 0건. 이후 manifest·lock 변경 없음. |
| `node scripts/package-win.mjs`, `tar -xf` | 종료 0. Windows x64 ZIP 158,426,539바이트. 추출본 resources/app을 동일 버전 Electron에 지정한 격리 런처에서 ko, en-US 각각 isolated userData true, Desktop smoke passed, 종료 0. 배포 EXE 직접 실행은 제외. |
| WSL Ubuntu x86-64, Node 22.24.0, `node scripts/package-linux.mjs` | Electron 공식 Linux x64 ZIP을 설치 패키지 checksums.json과 대조하고 Linux 임시 디렉터리에 풀었다. 같은 JS 빌드와 ws를 동봉했다. tar.gz 124,085,760바이트, ELF x86-64, 실행 모드 755. 추출본을 일반 사용자로 별도 XDG 경로에서 `--smoke-test` 실행, Desktop smoke passed, 종료 0. |
| [Playwright CLI 0.1.26 실행 절차](../../BUILD_GUIDE.md#미출시-소스-검증) | 로컬 Vite preview, Chrome 별도 컨텍스트, 최종 index-BDm7EiEW.js, 종료 0, pageerror 0건. 1440×900, 1280×720, 1024×768, 390×844에서 헤더·타일 도구·상태줄 가로 초과 0px. 한국어 전환 후 기존 두 xterm 노드 유지, 상세 Esc 초점 복귀와 새로고침 후 언어 유지 확인. 최초 자동화에서 inert 요소 두 개를 단일 요소로 조회하던 오류를 고쳐 다시 실행했다. |
| `git diff --check`, `git diff --cached --stat` | 종료 0. 일부 CRLF 변환 예고. 스테이징 없음. |

두 최종 아카이브의 ws/package.json(8.23.2), 렌더러 JS·CSS, main.cjs와 preload.cjs를 루트 빌드와 바이트 비교했다. 로컬 검증용 경로와 SHA-256은 다음과 같다.

- `.playwright-cli/fix10/release/InstaDesk-2.2.1-win-x64.zip` — `1469262154c68d0613be3f4627fab33969ab5ffa733546d1edb271bdf5624b4f`
- `.playwright-cli/fix10-linux/final-x64.tar.gz` — `d611ba7c7f34d7cd2a8bf2c5dbcb72dbd51c13651db2cf741730138550021582`

## 독립 감사자에게

원본의 9개 ID를 유지하고 위 후보의 미추적 파일까지 포함해 수정 전 재현과 현재 동작을 대조해 주세요. 특히 IPC 거절, 필터 재선택, 민감 요청의 두 입력 경로, 서랍 뒤 키보드 접근, 보관함 보존과 패키지 실물을 재확인해 주세요. 새 보고서에 독립 판정과 미해결 항목을 기록하고 커밋·푸시는 보류해 주세요.

실제 InstaBox 키를 이용한 REST/SSE/PTY/Desktop 종단 간 수용, 네이티브 Desktop 겹침, Windows 배포 EXE 직접 시작, Linux arm64와 원격 CI, 설치 후 sandbox 권한 검증, 서명·공증·ASAR/Fuses는 이번 확인 범위 밖이다. 기존 KR-001~003을 유지하며 신규 위험 수용이나 릴리스 승인은 없다.
