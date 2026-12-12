# InstaDesk 감사 12 — DBG-F028 독립 재감사

2026-12-12 KST · main 230466f · **PASS WITH KNOWN RISKS** · DBG-F028 Verified · 신규 차단 사항 0건

**확인한 미출시 후보는 일반 커밋과 main 푸시가 가능하다.** 감사 11의 HOLD 사유를 해소했다. 태그 및 공개 릴리스 승인은 보류한다. 이번 감사에서 Git 쓰기·푸시·배포를 실행하지 않았다.

## 1. 대상과 근거

- 프로젝트는 `D:\web\instadesk`, HEAD는 `230466f6b3e1ea96cbf0c581d4c6ba303e41b333`이다. 로컬 origin/main과 같으며 원격 최신 참조는 조회하지 않았다. 보고서 작성 직전 수정 43개, 미추적 26개, 스테이징 0개였다.
- [감사 10 §1](audit_report_10.md)의 방식에서 감사 10·11 원본과 각 수정 기록 4개를 제외한 변경 65개의 지문은 `1c29a313ba528c7826d9f5c8afc0e38c045e65e897b6bcefbcd0e282ce85fc3a`다. 요청과 일치하며 실행 전후 동일했다. 이 보고서는 지문 산정 이후 추가했다. 원본 및 기존 증거를 포함한 추적·비무시 파일 179개를 격리 사본에 복사했고, 종료 전 파일별 SHA-256 차이는 0건이었다.
- [감사 11 원본](audit_report_11.md) SHA-256 `bb157ecaa7e919dbb61a3aa48d82e57f585d7c2db0a4fbd1ffc2b1cdf6fd7f89`, [수정 기록](audit_report_11_remediation.md) SHA-256 `8c8a9ca9837c65183b98db625dbe9b81948b2ae59a8a7aa63d9d6ce3d1a1bbaa`. 감사 10의 두 문서 해시도 감사 11 §1과 일치했다.
- AGENTS, AI_AUDIT_DOC_STANDARD §16, [spec §5.5](../../spec.md#L189), [설계 결정의 감사 11 후속 항목](../../DESIGN_DECISIONS.md), [검증 절차](../../BUILD_GUIDE.md), [감사 로드맵](../../audit_roadmap.md)이 기준이다. 감사 11의 재현, 활동 추적 및 그룹 무효화 순서, 거절·민감·잠금·진행 중 선택 변경, 회귀·빌드·패키지 앱 파일을 검토했다.

## 2. DBG-F028 · Major · Re-audit #1 · Verified

[TerminalView](../../src/components/terminal/TerminalView.tsx#L162)는 직접 입력을 시작할 때 선택과 민감 상태를 검사한다. [데모](../../src/components/terminal/TerminalView.tsx#L304)는 입력 가능 여부를 확인한 뒤 원본 활동 전환 전에 복제한다. [Electron 경로](../../src/components/terminal/TerminalView.tsx#L351)는 원본 IPC 수락 후 연결·선택 객체·미러링·민감 상태를 다시 확인하고, 해당 입력이 원본의 요청 종료를 알리기 전에 동료 셸로 한 번씩 전송을 시작한다. [스토어](../../src/store/useAppStore.ts#L633)는 미러링 중지와 재활성화 시 선택 객체를 바꿔 이전 수락 결과를 무효화한다. 요청 집합의 변경은 계속 선택과 미러링을 해제한다. 레지스트리 경유 입력과 공용 응답은 재복제되지 않았다.

### 부록 A — 빌드한 Chrome 데모

감사 11 부록 A의 코드를 그대로 추출해 Playwright CLI로 실행했다. 독립된 영어 컨텍스트에서 터미널 2개에 confirm을 보낸 뒤 같은 세 가지 조건을 적용했다. [제품 회귀 스크립트](../../scripts/audit11-browser.js)도 별도로 실행했다.

| 조건 | 수정 전 대조군 | 현재 후보 |
|---|---|---|
| 전체 선택 + 미러링, n 후 Enter | 양쪽 Idle | 양쪽 Idle, 미러링 유지 |
| 요청 필터 + 미러링, n 후 Enter | 첫 셸 Idle, 둘째 Input required 및 n 잔류 | 양쪽 Idle, 미러링 해제 |
| 요청 필터 + 공용 N | 양쪽 Idle | 양쪽 Idle, 미러링 꺼짐 |

현재 후보에서 셸마다 `Aborted.`, `Completed (n).`이 확인됐다. 기존의 두 번째 셸 잔류 입력과 `Completed (nn).`은 발생하지 않았다. [데모 통합 회귀](../../test/terminalLiveDemoIntegration.test.tsx#L194)는 완료 문구가 정확히 한 번인 것도 검사한다.

### 부록 B — 실제 비데모 TerminalView와 모의 브리지

부록 B 본문을 유지하고 현행 통합 테스트의 첫 describe 앞에서 중복 import만 제외해 별도 Vitest 검사로 실행했다. 원본·상대 순서의 누적 호출 데이터는 다음과 같다.

| 조건 | 원본 | 상대 | 판정 |
|---|---|---|---|
| 일반 선택 | `n\r` | `n\r` | 2개 선택 유지 |
| 요청 필터 | `n\r` | `n\r` | 2개 → 0개. 수정 전 상대는 `n` |
| 처음부터 원본이 민감 | `n\r` | 호출 없음 | 직접 입력만 처리 |
| Enter 수락 전에 상대 질문 종료 | `n\r` | `n` | 이전 문자 이후 늦은 Enter 0회 |

**수정 전 대조군** — 보존된 fix10의 src·electron·dist를 별도 임시 폴더에 복사했다. 현재와 비교한 src·electron 파일에서 차이가 난 것은 TerminalView.tsx와 useAppStore.ts였다. 대조군 JS SHA-256은 `b62076bacc22740ffc53c75d643eab5779e2fa348ac8336f1dc71ace0fb4ecc9`이다. 같은 Chrome 부록 A에서 필터 한 경로만 실패했다. 대조군에 현재 terminalLiveDemoIntegration과 원본 부록 B를 적용하면 22건 중 3건이 실패했다. 각각 데모 필터, 비데모 필터, 부록 B 필터였다. 현재 후보는 같은 22건 모두 통과했다.

## 3. 추가 경계와 기존 보호

부록 B의 모의를 확장해 같은 프로필의 셸 3개 중 가운데 셸을 발신자로 지정했다. 응답을 n과 Enter로 나누고 원본 Enter의 IPC 수락만 보류했다. 보류 중 발신자만 Enter 호출을 기록해야 하며 수락 이후 양쪽 상대의 호출 배열을 각각 대조했다. **14/14 통과**했다.

| 수락 전 변경 또는 입력 | 관찰 |
|---|---|
| 정상 필터, 공용 응답 2건 | 정상은 세 곳에 각각 n과 Enter 한 번. 선택 해제 후 x는 원본 한 곳에만 전달. 공용 N은 세 곳에 각각 `n\r` 한 번 |
| 상대 종료, 원본 종료, 대상 세션 교체, 대상 제거, 요청 추가, 발신자 연결 종료 6건 | 양쪽 상대의 지연 Enter 0회 |
| 같은 ID 재선택, 중지 후 다시 켜기 2건 | 실제 제어 버튼으로 변경했다. 두 경우 모두 대상 ID는 같고 선택 객체는 교체됐다. 이전 Enter 복제 0회 |
| 잠금, 상대 민감 전환, 원본 민감 전환, 원본 IPC 거절 4건 | 양쪽 상대의 지연 Enter 0회 |

최초 추가 검사에서는 재선택 및 재활성화 2건이 React의 한 수동 배치 안에서 아직 바뀌지 않은 버튼을 찾다가 실패했다. 감사용 검사에서 두 클릭을 분리하고 중간 꺼짐과 최종 켜짐을 단언한 뒤 통과했다. 제품이나 기존 테스트 변경은 없었다. 별도 부록 B 4건과 함께 재실행한 결과는 18/18이다. 수락 전에 정상 전달된 n은 취소되지 않는다. 이미 원격에 전달한 문자를 삭제하는 동작은 계약 밖이다.

- **IMP-F016 유지** — 요청 추가·종료·부분 종료·교체 시 선택 무효화, 수동 선택 보존 및 필터 응답 직후의 다음 키 차단을 확인했다.
- **DBG-F024 유지** — 실제 게이트웨이 거절 시 0/1과 원문 보존, 부분 실패 대상 표시, 대기 중 편집·닫기·잠금·재선택과 중복 제출 보호가 통과했다.
- **SEC-F015 유지** — 한쪽이 민감하면 공용 입력·Enter·SEND·빠른 응답이 차단됐고 직접 입력도 상대에게 복제되지 않았다. 보류 중 원본 및 상대의 민감 전환도 각각 확인했다.

## 4. 실행과 증거

Windows x64, Node 24.22.1, npm 11.19.1, Electron 45.2.1, Vitest 5.0.5. 프로젝트 아래 `.playwright-cli/audit12-1c29a313`에 격리 사본을 만들고 루트의 설치된 도구 및 ws 8.23.2 사본을 사용했다. 추가 검사 파일은 정규 빌드와 전체 테스트가 끝난 뒤 사본 안에만 만들었다.

| 실행 | 결과 |
|---|---|
| git diff --check, git diff --cached --stat | 종료 0, 스테이징 없음 |
| npm run build | 종료 0. 타입 검사·Vite·Electron main/preload 성공. index-BzmpvzdB.js 624.25 kB, SHA-256 `b777e8a78cecbb64024226f2ec2fe4268a3472f60969c742c3d6dcca7a8850a4` |
| npm test -- --maxWorkers=4 --reporter=verbose | 종료 0. 35개 파일 162/162, 21.15초. audit10·multiSessionControl·terminalLiveDemoIntegration의 38건 포함 |
| node ../../node_modules/vitest/vitest.mjs run test/audit12.test.tsx test/appendix-b.test.tsx --reporter=verbose | 종료 0. 추가 14건 및 원본 4건 통과 |
| npm audit --omit=dev --audit-level=high, npm audit --audit-level=high | 각각 종료 0, 취약점 0건 |
| Vite preview, Playwright CLI run-code --filename | 원본 부록 A와 audit11-browser.js 통과. audit10-browser.js에서 1440·1280·1024·390px 가로 초과 0, 서랍·민감 입력·언어·저장소 복구 통과, pageerror 0건 |

기존 검증용 두 아카이브의 SHA-256을 직접 확인했다. 각 resources/app의 dist, dist-electron, node_modules/ws를 추출해 현재 빌드·설치본의 파일 25개와 각각 대조했다. 두 플랫폼 모두 차이 0건이었다.

- Windows x64 ZIP `8a198ecb7b3477dc53504b1aaba244891d28144ea1b0a2d0d19896d1a6112b96`. 격리한 appData로 동일 Electron에서 추출한 앱의 main.cjs를 실행했다. ko·en-US 모두 isolated userData true, Desktop smoke passed, 종료 0.
- Linux x64 tar.gz `0bc4f654d7b164d8fec6c48ab530731624223f90ab21f0e9d62d8ebc8e901e35`. WSL Ubuntu 일반 사용자로 임시 XDG 디렉터리에 격리해 추출본 ELF x86-64의 --smoke-test를 실행했다. Desktop smoke passed, 종료 0.

## 5. 범위 한계 및 최종 판정

- **PASS WITH KNOWN RISKS** — 지정된 미출시 소스의 일반 커밋·main 푸시에 대한 로컬 감사 판정이다. DBG-F028은 Verified이며 관련 회귀에서 미해결 지적은 없다. 신규 위험 수용을 전제하지 않았다. 커밋 후보에는 미추적 소스·설계·테스트와 scripts/audit11-browser.js를 포함해야 한다. 검증용 패키지·임시 폴더는 제외한다.
- 기존 KR-001은 실서비스 REST/SSE/PTY/Desktop 종단 간 수용과 실제 원격 해석, KR-002는 서명·공증 및 ASAR/Fuses 제약, KR-003은 Vite 청크 경고다. 릴리스 담당자가 실서비스 및 배포 검증을 확인할 때까지 전체 릴리스 PASS는 보류한다. IPC 호출·수락은 실제 원격 프로그램의 완료 증거로 간주하지 않는다.
- 이번에는 npm ci·패키지 재생성, Windows 배포 EXE 직접 시작, 물리 Linux·arm64, 설치 후 sandbox 권한, 원격 CI를 실행하지 않았다. 이후 관련 소스·설정·의존성이 바뀌면 해당 범위를 다시 확인한다.

## 6. Coder Handoff

`docs/audit/audit_report_12.md` 기준 추가 수정 요구는 없다. 감사 11 원본과 수정 기록을 보존하고 커밋 범위가 위 후보와 일치하는지 확인한다. 실제 커밋·푸시·태그·배포는 별도 요청을 따른다.
