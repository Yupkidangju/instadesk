# 감사 11 · DBG-F028 수정 및 재감사 요청

2026-12-12 KST · main 230466f · [감사 11](audit_report_11.md) · [명세 §5.5](../../spec.md)

## 목표와 검증 순서

시작 시 감사 10·11 증거를 제외한 변경 64개의 지문은 감사 11 §1과 일치했다. 감사 10의 9건 Verified를 기준으로 기존 미출시 작업과 감사 증거를 보존한다.

1. 원본 Enter로 인한 활동 전환과 외부 선택 변경을 구분하는 계약을 먼저 명세에 반영한다.
2. 부록 A의 브라우저 3경로와 부록 B의 모의 브리지 경로를 회귀 검사로 만들고 기존 코드의 실패를 확인한다.
3. 원본 수락과 활동 갱신 사이에서 한 번만 미러링한다. 비민감한 두 질문은 모두 n과 Enter를 받아야 한다. 외부 요청 변경·재선택·민감 입력·잠금·거절의 늦은 복제는 0건이어야 한다.
4. 전체 테스트, 빌드, npm 감사, Chrome 및 로컬 패키지 검증 후 후보 지문과 결과를 기록하고 독립 재감사를 요청한다.

## DBG-F028 · 구현자 검증 결과

**수정 완료, 독립 재감사 요청. 기존 HOLD 유지.** [감사 11 §3](audit_report_11.md#dbg-f028)에서 지적한 순서를 [명세 §5.5](../../spec.md#55-멀티세션-동시-제어-및-세션-상태-인디케이터-규격)와 대조했다. Enter가 첫 셸의 요청을 끝낼 때 스토어가 동기적으로 선택을 해제했고, 이후의 미러링 검사가 같은 Enter를 탈락시켰다. 민감 입력과 유효한 응답의 구분 기준은 [설계 결정](../../DESIGN_DECISIONS.md)에 반영했다.

- [TerminalView](../../src/components/terminal/TerminalView.tsx#L162)는 직접 입력에서만 미러링할 그룹을 확인한다. 데모는 입력 가능 여부를 확인하고 원본 문자를 처리하기 전에 같은 입력을 전달한다. Electron은 원본 IPC 수락 후 연결·선택 객체·미러링 활성·민감 여부를 다시 확인하고 원본 활동을 갱신하기 전에 동료 셸 전송을 시작한다. 레지스트리로 받은 입력과 공용 응답은 재복제하지 않는다.
- [스토어](../../src/store/useAppStore.ts#L633)는 미러링을 껐다 켰을 때도 선택 배열을 갱신해 이전 입력의 수락 결과를 폐기한다. 요청 집합이나 세션 변경에 대한 기존 동기 무효화는 그대로 적용한다. 필터로 응답한 다음 키는 남은 셸에 전달되지 않는다.

### 수정 전후 대조

루트에서 `node node_modules/vitest/vitest.mjs run test/terminalLiveDemoIntegration.test.tsx --reporter=dot`과 [부록 A 기반 Chrome 검사](../../scripts/audit11-browser.js)를 실행했다. 수정 전 번들 SHA-256은 감사 10 수정본과 같은 `b62076bacc22740ffc53c75d643eab5779e2fa348ac8336f1dc71ace0fb4ecc9`였다. Vitest 17건 중 필터를 사용한 데모와 모의 브리지 2건만 실패했다. Chrome에서도 필터 경로만 실패했다. 이후 중지·재활성화 대조 1건을 추가했다.

| 입력 조건 | 수정 전 | 수정 후 |
|---|---|---|
| 전체 선택 → 미러링 → n, Enter | 양쪽 거절 | 양쪽 Idle, 미러링 유지 |
| 요청 필터 → 미러링 → n, Enter | 첫 셸만 완료, 둘째는 Input required 및 `[Y/n] n` 잔류 | 두 셸 모두 `Aborted.`와 `Completed (n).` 한 번, Idle. 선택 0개·미러링 해제 |
| 요청 필터 → 공용 N | 양쪽 거절 | 양쪽 Idle, 미러링 꺼짐 |
| 모의 Electron의 요청 필터 | 두 번째 셸은 `n`만 수신 | 양쪽 호출 순서가 각각 `n`, `\r`. 이후 첫 셸의 x는 복제 0건 |

[부록 B 기반 11개 모의 브리지 검사](../../test/terminalLiveDemoIntegration.test.tsx#L248)는 원본 Enter 수락을 보류하고 수락 전 타깃 Enter 호출 0회를 단언한다. 시작 시 민감하면 대상 입력 전체 0회다. 대기 중 원본 또는 상대의 외부 요청 종료, 상대의 민감 요청 전환, 같은 ID 재선택, 중지, 중지 후 재활성화, 잠금, 원본 IPC 거절에서는 이미 전달한 n 이후 Enter 호출이 0회였다. 수신 셸에 이미 전달된 문자를 원격에서 지우는 동작은 수행하지 않는다.

## 최종 후보와 검증

Windows x64, Node 24.22.1, npm 11.19.1, Electron 45.2.1. 작업 루트는 `D:\web\instadesk`다. 기존 설치와 검증용 런타임을 재사용했다. 감사 10·11 원본과 각 수정 기록 4개를 제외하고 감사 10 §1 방식으로 계산한 변경 65개 지문은 `1c29a313ba528c7826d9f5c8afc0e38c045e65e897b6bcefbcd0e282ce85fc3a`다. 감사 11 원본 SHA-256은 `bb157ecaa7e919dbb61a3aa48d82e57f585d7c2db0a4fbd1ffc2b1cdf6fd7f89`이며 감사 10 두 문서의 해시도 감사 11 §1과 일치한다.

| 실행 | 결과 |
|---|---|
| 위 Vitest 명령에 test/audit10.test.tsx, test/multiSessionControl.test.tsx 포함 | 3개 파일 38건 통과. IMP-F016, DBG-F024, SEC-F015와 신규 대조 모두 포함 |
| `npm test -- --maxWorkers=4 --reporter=dot` | 35개 파일 162건 통과, 24.86초. 기존 148건에 데모 3건과 모의 브리지 11건 추가 |
| `npm run build` | 타입 검사·Vite·Electron 성공. 렌더러 624.25 kB, 기존 청크 경고 유지 |
| `npm audit --omit=dev --audit-level=high`, `npm audit --audit-level=high` | 각각 종료 0, 취약점 0건 |
| [빌드 가이드](../../BUILD_GUIDE.md#미출시-소스-검증)의 Playwright CLI 검사 2개 | 로컬 44211, 세션 fix11, Chrome, index-BzmpvzdB.js. 부록 A 3경로와 감사 10의 4개 해상도·서랍·민감 입력·언어·저장소 복구 통과. 가로 초과와 pageerror 0건 |
| `node scripts/package-win.mjs`, `tar -xf` | 격리 사본에서 ZIP 생성·추출. 동일 Electron의 임시 appData 런처로 추출본 resources/app을 지정해 `--smoke-test` 실행. ko·en-US 모두 isolated userData true, Desktop smoke passed, 종료 0 |
| WSL Ubuntu x86-64, Node 22.24.0, `node scripts/package-linux.mjs` | Linux 전용 임시 경로에서 동일한 dist·dist-electron과 Linux Electron으로 패키징. tar.gz 추출본 ELF x86-64, 일반 사용자·별도 XDG 경로에서 `--smoke-test` 종료 0 |
| `git diff --check`, `git diff --cached --stat` | 종료 0, 스테이징 없음 |

두 압축본의 렌더러 JS·CSS, main.cjs, preload.cjs, ws/package.json(8.23.2)을 루트 빌드 및 설치본과 바이트 비교했다. 5개 모두 일치했다. 렌더러 JS SHA-256은 `b777e8a78cecbb64024226f2ec2fe4268a3472f60969c742c3d6dcca7a8850a4`다.

- Windows 검증용 `.playwright-cli/fix11/release/InstaDesk-2.2.1-win-x64.zip` 158,426,522바이트, SHA-256 `8a198ecb7b3477dc53504b1aaba244891d28144ea1b0a2d0d19896d1a6112b96`
- Linux 검증용 `.playwright-cli/fix11-linux-x64.tar.gz` 124,084,106바이트, SHA-256 `0bc4f654d7b164d8fec6c48ab530731624223f90ab21f0e9d62d8ebc8e901e35`

## 독립 재감사 요청

위 지문의 미출시 후보에서 DBG-F028의 정상 응답과 보류 중 차단을 독립 확인해 주세요. 감사 10의 선택 무효화·민감 입력·IPC 수락 보호를 함께 대조하고 새 감사 보고서에 판정을 남겨 주세요. 기존 증거와 작업 트리를 보존하고 커밋·푸시는 계속 보류해 주세요.

모의 브리지는 호출과 수락 경계를 검증했다. 실제 InstaBox 서버의 PTY 수신과 원격 프로그램 해석, 나머지 실서비스 종단 간 동작, Windows 배포 EXE 직접 실행, Linux arm64·설치 후 sandbox 권한, 원격 CI와 서명·공증은 미검증이다. 기존 KR-001~003을 유지한다.
