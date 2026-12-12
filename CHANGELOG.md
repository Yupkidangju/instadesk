# Changelog

All notable changes to the InstaBox Deck project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [2.3.0] - 2026-12-12

### Fixed
- 입력 요청 필터에서 키 미러링으로 답할 때 다른 셸에도 Enter가 전달되도록 수정했습니다.
- 요청 대상 변경 시 재선택, 민감 입력 차단, 셸별 전송 수락 확인, 모바일 서랍 키보드 격리와 좁은 타일 상태 표시를 보강했습니다.
- 조회 지연 중 표본 경과와 복귀 타일의 빈 표본을 갱신하고 저장소 읽기 실패 시 복구 화면을 제공합니다.
- 동봉 WebSocket 라이브러리 ws를 8.23.2로 업데이트했습니다.

### Added
- 설정에서 한국어와 영어를 즉시 전환하고 선택을 저장할 수 있습니다.
- 서버별 타일 하단에 CPU 추이, 메모리, 수신·송신 속도, 측정 시각과 상세 보기를 추가했습니다.

### Changed
- 서버 관리·배치·세션 보기·다중 제어를 분리했습니다. 셸 입력과 서버 일괄 실행에서 전송 대상을 직접 선택합니다.
- 긴 서버명과 관리 버튼이 겹치거나 창을 줄였을 때 상태줄이 밀리는 문제를 개선했습니다.

## [2.2.1] - 2026-11-25

### Fixed
- `BUILD_GUIDE.md`, `audit_roadmap.md`, `IMPLEMENTATION_SUMMARY.md`의 `2.2.0` 버전·CI/릴리스 증거·테스트 목록을 동기화합니다.
- `ApiKeyModal`의 볼트 생성/잠금 해제/암호 변경 폼 중복 제출을 차단하고 `cryptoVault.unlock()` 성공 경로 카운터 초기화를 최신 저장소 기준으로 보강합니다.
- `electron/apiGateway.ts`의 허용 경로를 `/v1/machines` 범위로 제한하고 `%2f`/`%5c`/`%00` 인코딩 구분자를 거부하며, `instaboxClient`와 프리셋 로더의 `machineId`/`profileId` 형식을 검증합니다.
- `MetricsLogsView`에 오류 배너·`Promise.allSettled` 부분 성공 처리를 추가하고 `MetricsLogsView`·`ProcessListView`·`DesktopScreenView`에 요청 세대 및 언마운트 가드를 적용합니다.
- `CreateVmModal`의 생성 성공 및 재오픈 시 `name` 입력을 초기화하고, `SidebarVmList`의 전원 제어·삭제 액션에 오류 표시 및 중복 클릭 방지를 추가합니다.

## [2.2.0] - 2026-11-18

### Added
- 동일 VM 내 `main`/`agent`/`aux` 세션을 별도 타일로 동시 오픈하는 멀티세션 지원과 사이드바/타일 헤더 `+ SESS` 액션.
- 쉘·AI 에이전트 프롬프트를 감지하는 실시간 세션 신호등 인디케이터(`RUN` 🔴 / `PROMPT` 🟡 / `IDLE` 🟢 / `OFF` ⚪)와 상단 통합 상태 스트립(`SessionCommandBar`), 타일별 인라인 질문 알림 및 빠른 응답 배너.
- 라이브 PTY 동시 명령 전송(`ALL` / `SYNCED` / `PROMPTS`), 동기화 그룹 키스트로크 미러링(`MIRROR`), 원클릭 빠른 응답(`Y`, `N`, `Enter`, `1`, `2`, `Esc`, `Ctrl+C`), 일괄 탭 전환·재연결·클리어, 로컬 워크스페이스 프리셋 저장/복원.

### Fixed
- 데모 모드 터미널에서 개행이 포함된 다중 문자 명령/빠른 응답을 문자 단위로 순차 실행하고 확인 프롬프트 응답 및 `Esc`/`Ctrl+C` 시 상태 추적기(`SessionActivityTracker`)를 동기화합니다.
- 타일 내부 세션 전환(`setTileSessionName`)과 프리셋 적용 시 동일 VM의 중복 세션 연결을 방지하고 기존 타일로 포커스를 이동합니다.
- `DesktopScreenView`에 타일별 `viewId`(`desktop_${tileId}`)를 사용해 동일 VM 다중 타일 `SPLIT`/`DESKTOP` 전환 및 닫기 시 네이티브 `WebContentsView` 충돌을 해결합니다.
- 수동/일괄 `RECONNECT` 시 `terminalHistoryCache` 재저장을 건너뛰어 이전 출력 중복 복원을 방지합니다.
- `1x1` 모드 세션 칩 점프 시 마운트 후 터미널 포커스를 보장하고, 전송 대상이 0건일 때 입력값을 유지하며, `SYNCED` 카운트·스코프 전환 기준을 일관되게 보정합니다.
- 프리셋 저장소(`instabox_deck_presets_v1`)의 하위 타일 스키마·열거값·중복 세션을 검증하고, 잠금 상태에서 실 프로필 프리셋 선택 시 잠금 해제 모달을 띄웁니다.
- 볼트 잠금 및 전체 타일 초기화 시 키스트로크 미러링을 해제하고, 암호/패스프레이즈 입력 프롬프트 감지 시 미러링을 일시 차단합니다.
- 초기 암호 볼트 해제 시 마스터 암호가 없는 미초기화 상태에서는 볼트 생성(`create`) UI를, 이미 설정된 상태에서는 잠금 해제(`unlock`) UI를 표시합니다.
- 마스터 암호 잠금 해제를 10회 이상 틀리면 `localStorage`에 저장된 암호화 볼트 데이터를 영구 삭제하고 초기화 상태로 되돌립니다.

## [2.1.3] - 2026-11-17

### Fixed
- 터미널 기록 끝에서 같은 휠 입력이 작업 영역까지 이동하던 문제를 막고 `Shift+휠`로 타일 스크롤을 선택하게 합니다.
- 1×1 포커스·탭 왕복에서 최근 터미널 기록과 읽던 위치를 제한된 메모리 안에서 복원합니다. 숨긴 PTY 연결은 종료합니다.
- Linux 패키지에 동봉된 설치 안내가 실제 버전·아키텍처를 가리키고, Windows/Linux 설치 전에 SHA-256을 확인할 수 있게 합니다.

## [2.1.2] - 2026-11-02

### Fixed
- 여러 VM 타일을 2열로 스크롤할 때 오른쪽 Desktop 네이티브 뷰가 화면에 남는 문제를 수정합니다. 작업 영역 휠 스크롤과 원격 Desktop `Alt+휠`을 구분합니다.

## [2.1.1] - 2026-11-02

### Fixed
- 사용자 입력 기준 15분 자동 잠금으로 바꾸고 자동 조회가 잠금을 연장하지 않게 합니다. 잠금·모달 닫기·실패 후 비밀 입력을 지웁니다.
- PTY `session` 준비 신호, 서버 거절 범주·코드와 제한 재시도를 처리합니다. 서버의 user 단위 PTY 8개 계약에 맞춰 로컬 관측 수를 표시합니다.
- 기존 볼트 v1을 보존하며 600,000회 PBKDF2 v2로 이행하고, 신규·변경 암호문구에 최소 15자를 요구합니다.
- 자동 조회의 늦은 사용 시각 갱신이 새로 저장한 API 키 프로필을 덮는 경합을 수정합니다. 앱 버전과 설치 폴더가 달라도 같은 사용자 볼트 경로를 사용합니다.

### Changed
- Broadcast가 열린 PTY와 독립된 SSE `exec`임을 앱과 가이드에 명시합니다.

## [2.1.0] - 2026-11-01

### Added
- Linux x64·arm64 tar.gz와 세 아키텍처 CI 빌드·태그 릴리스 자동화를 추가합니다. 각 네이티브 runner의 패키지 로드 스모크를 릴리스 게이트로 둡니다.
- Ubuntu 24.04에서 Linux 아카이브의 Chromium sandbox helper는 root 소유·4755 설정이 필요합니다. 릴리스와 CI는 sandbox를 끄지 않습니다.

## [2.0.6] - 2026-11-01

### Fixed
- 서버 상태 해상도와 실제 framebuffer 비율이 달라도 원격 Desktop 뷰가 SPLIT 패널 전체를 사용하게 합니다.

## [2.0.5] - 2026-11-01

### Fixed
- 대시보드 문서 로드 후 다시 적용되는 호스트 배율을 1로 초기화합니다.

## [2.0.4] - 2026-11-01

### Fixed
- 이전 대시보드 호스트 배율을 상속한 SPLIT 스트림을 열 때 원격 뷰의 zoom factor를 1로 초기화합니다.

## [2.0.3] - 2026-11-01

### Fixed
- SPLIT의 실제 Desktop 스트림이 두 번 축소되지 않도록 네이티브 뷰의 zoom factor를 기본값으로 유지합니다.

## [2.0.2] - 2026-11-01

### Fixed
- 포터블 앱의 중복 인스턴스를 차단해 Chromium 볼트 저장소에 동시 접근하지 않도록 했습니다.
- Desktop 뷰 종료 시 창이 이미 파괴된 경우를 처리하고 포터블 패키지의 출력 디렉터리 링크를 거부합니다.

## [2.0.1] - 2026-11-01

### Fixed
- 실제 PTY 티켓의 서비스 서브프로토콜과 점이 포함된 토큰을 허용하고 선택한 세션을 URL 쿼리로 전달합니다.
- 대시보드가 iframe을 차단하는 Desktop 링크를 격리된 Electron `WebContentsView`의 최상위 문서로 표시합니다. 실행 중이 아닌 VM에는 재개 안내를 표시합니다.

## [2.0.0] - 2026-11-01

### Added
- Windows x64 Electron 포터블 앱과 `app://instadesk` 전용 Origin, 직접 InstaBox REST/SSE·PTY 연결, 제한된 preload 브리지를 추가했습니다.
- `InstaDesk.exe` 폴더와 ZIP을 만드는 패키징 명령을 추가했습니다.

### Changed
- 공개 웹 앱 계약을 데스크톱 앱 계약으로 변경하고, 키 볼트와 PTY 화면에서 Worker 설정을 제거했습니다.
- API 키는 전용 앱 Origin의 암호화 볼트에 저장하고 요청 때 Electron 메인 프로세스를 통해 고정 InstaBox 호스트로 전달합니다.

### Removed
- GitHub Pages 게시와 개인 Cloudflare Worker 경로를 종료합니다. 이전 감사·웹 빌드 기록은 보존합니다.

### Known limitations
- Windows 코드 서명·자동 업데이트와 유효한 실제 키의 REST/PTY/Desktop 통합 확인은 아직 없습니다.

## Web transition history (not separately released) - 2026-11-01

### Added
- 공개 사이트 방문자가 각자 배포할 수 있는 제한된 Cloudflare Worker 프록시 템플릿을 추가합니다. 공용 프록시는 제공하지 않습니다.
- 390px 이상 화면용 노드 서랍과 한 VM의 터미널·데스크톱 동시 SPLIT 화면을 추가했습니다. 구분선은 포인터·키보드로 조절하고 스트림은 화면비를 유지하며 맞춰 표시합니다.

### Changed
- 키 등록 중 네트워크/CORS 검증이 실패해도 암호화된 키를 자동 삭제하지 않고 연결 미검증으로 안내합니다.
- GitHub Pages 게시 소스를 GitHub Actions로 전환하고 빌드된 `dist/`를 배포했습니다. 공개 URL의 데모 화면과 자산 로드를 확인했습니다.
- 감사 3의 저장 스키마·프록시 PTY 경로·부분 동기화 계약을 맞추고 단일 타일을 전폭으로 표시합니다.
- 볼트 잠금 시 Broadcast 명령/출력을 지우고, 프로필 제거 전에 대상 확인을 요구하며 해당 프로필의 제어 채널만 종료합니다.
- 감사 1의 정적 배포 계약을 명확히 하고 Vite 자산 경로를 `/instadesk/`로 고정했습니다. 실제 API에는 허용된 Origin 또는 신뢰하는 HTTPS 프록시가 필요합니다.
- 로컬 볼트 잠금이 앱 소유 요청/PTY 연결을 종료하고 민감한 타일을 제거하도록 변경했습니다. PTY 예약 수는 프로필별로 계산합니다.
- 머신 페이지네이션, SSE 종료 처리, 터미널 재연결, 새 VM 대상 기본값을 수정했습니다.
- 신뢰 프록시 입력을 HTTPS origin으로 제한하고 키 공개 동의를 요구합니다. 전역 CORS를 수정하던 확장 규칙은 비활성화했습니다.
- Vite, Vitest와 React 플러그인을 보안 권고가 없는 호환 버전으로 갱신하고, GitHub Pages 빌드 워크플로와 Apache-2.0 라이선스를 추가했습니다.

### Known limitations
- 최종 Pages URL 및 허가된 실 API/PTY/SSE/Desktop 동작은 아직 검증되지 않았습니다. 외부 탭의 데스크톱 세션은 앱 잠금으로 취소할 수 없습니다.

## [1.0.0] - 2026-10-31

### Added
- **Core Architecture**: 100% Client-side Web App for managing multiple InstaBox microVMs with zero backend server.
- **E2EE Vault**: Web Crypto API based `AES-256-GCM` encryption and `PBKDF2` key derivation (100,000 iterations). Keys stored encrypted in `localStorage` and decrypted strictly on-demand during API consumption.
- **Neo-Swiss UI**: High-contrast modular grid layout, 1px sharp borders, Swiss Red (`#E53935`) functional accent, technical micro-indexing (`01_SYSTEM`, `02_NODES`, `03_WORKSPACE`).
- **Terminal Control**: `@xterm/xterm` PTY WebSocket dual connection with SSE streaming execution (`/v1/machines/{id}/exec`).
- **Desktop Stream & Control**: Embedded live desktop stream viewer (`POST /v1/machines/{id}/desktop/stream` iframe) with interactive takeover/handback mode.
- **Multi-View Workspace**: `1x1`, `2x1`, `2x2`, and Auto-Grid split workspace supporting simultaneous terminal and desktop panels.
- **Broadcast Execution**: Parallel command execution across selected active VMs with live stdout/stderr streams.
- **Zero-Server CORS Adapter**: Static Manifest V3 browser extension (`declarativeNetRequest`) and Vite development proxy for seamless `instabox.sh` API connectivity.
- **Demo Mode**: Built-in 4-node simulation environment for instant testing without real API credentials.
