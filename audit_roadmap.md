# InstaDesk 2.0 감사 로드맵

2026-11-01 · 기존 웹 감사 로드맵은 [보존본](docs/legacy/audit_roadmap.web-2026-11-01.md)에 있다. 원본 감사 보고서와 finding ID는 `docs/audit/`에서 유지한다.

| 단계 | 기준 | 현재 증거 |
|---|---|---|
| 로컬 보안 경계 | 앱 자산 경로 제한, sandbox/contextIsolation, 제한 IPC, 고정 API/WSS 목적지, 리다이렉트 거부, 저장 키 암호화·잠금 | [검증 기록](docs/electron/verification.md)의 단위·네이티브 스모크. 실 키의 목록·PTY 사용 확인 |
| Windows 패키지 | x64 ZIP·EXE, 별도 위치 실행, 코드·의존성·라이선스 포함, 원본 Pages 데이터 자동 이전 없음 | ZIP 추출·실행 확인. 서명·다른 PC 미검증 |
| 2.1.0 다중 아키텍처 릴리스 | Windows x64·Linux x64·Linux arm64 패키지, 네이티브 스모크, SHA-256, 3자산 Release | [태그 CI 41282601993](https://github.com/Yupkidangju/instadesk/actions/runs/41282601993) 4/4 성공, [v2.1.0 공개 릴리스](https://github.com/Yupkidangju/instadesk/releases/tag/v2.1.0) 자산·해시 검증 |
| 감사 4 수정·2.1.1 | 사용자 입력 기준 잠금, PTY 준비/진단/제한 재시도, 볼트 v1→v2, 5대 PTY·SSE | [태그 CI 41419547837](https://github.com/Yupkidangju/instadesk/actions/runs/41419547837) 4/4 및 [v2.1.1 공개 릴리스](https://github.com/Yupkidangju/instadesk/releases/tag/v2.1.1) 확인. [finding별 결과](docs/audit/audit_report_4_remediation.md)에 5대 PTY·Broadcast 사용자 성공 보고 추가. 실제 오류 폴백·사용자 키 5개 보존은 HOLD |
| 2.1.2 Desktop 스크롤 수정 | 여러 행/2열에서 네이티브 Desktop 뷰의 위치·가시성·휠 동작 | [수정 계약·검증](docs/electron/desktop_scroll_2_1_2.md): 로컬 90테스트·Windows 스모크, VM 5대 사용자 스크롤 수용 통과. [태그 CI 41442274079](https://github.com/Yupkidangju/instadesk/actions/runs/41442274079) 4/4 및 [v2.1.2 공개 릴리스](https://github.com/Yupkidangju/instadesk/releases/tag/v2.1.2) 자산·해시 확인 |
| 감사 5 수정·2.1.3 | 터미널/작업 영역 휠 소유, 포커스·탭 기록, 동봉 Linux 안내와 Windows/Linux 해시 절차 | [finding별 자체 검증](docs/audit/audit_report_5_remediation.md): 생산 브라우저 휠/기록·로컬 100테스트, [태그 CI 43905585612](https://github.com/Yupkidangju/instadesk/actions/runs/43905585612) 4/4 및 [v2.1.3 릴리스](https://github.com/Yupkidangju/instadesk/releases/tag/v2.1.3) 해시 확인 |
| 감사 6~8·2.2.0 | 멀티세션 타일·신호등 인디케이터·라이브 PTY 동기화/미러링·프리셋, 볼트 Create/Unlock 분기·10회 실패 자동 파기 | [Audit 6](docs/audit/audit_report_6.md)·[Audit 7](docs/audit/audit_report_7.md)·[Audit 8](docs/audit/audit_report_8.md), [태그 CI 44217221914](https://github.com/Yupkidangju/instadesk/actions/runs/44217221914) 4/4 성공 및 [v2.2.0 공개 릴리스](https://github.com/Yupkidangju/instadesk/releases/tag/v2.2.0) 4자산·SHA-256 확인 |
| 감사 8~9·2.2.1 | API 게이트웨이 `/v1/machines` 경로·식별자 검증, 볼트 동시 제출/카운터 경합 방지, 텔레메트리·Desktop·사이드바 동시성/오류 가드 | [Audit 8](docs/audit/audit_report_8.md)·[Audit 9](docs/audit/audit_report_9.md) (7/7 Verified, 로컬 130테스트 통과) |
| 감사 10~12·2.3.0 | 작업 공간·언어·서버 메트릭과 다중 입력 보호 | [감사 12](docs/audit/audit_report_12.md)에서 DBG-F028 Verified, PASS WITH KNOWN RISKS. 2026-12-12 사용자 릴리스 요청에 따라 버전·안내를 동기화하고 전체 테스트·빌드·npm 감사 후 main과 태그 CI, 3종 배포 파일과 체크섬을 확인한다. 실서비스 수용은 별도다. |
| 실 서비스 기능 | 유효한 키로 REST 목록/변경, SSE exec, PTY, Desktop 뷰·제어 및 잠금/재연결 | 목록·PTY·Desktop 영상 및 2.0.6 SPLIT 화면 맞춤 확인. 2.1.1의 5대 PTY·Broadcast는 사용자 성공 보고. 변경 API·Desktop 입력·오류 폴백은 미검증 |
| 게시 종료 | Pages 워크플로/게시 사이트 및 사용자 개인 Worker 제거, 감사 원본·GitHub 저장소 보존 | Pages API 404, Worker `/health` 404, `main` 푸시 및 Windows CI 통과 |

전환의 범위 수용과 실제 서비스 수용은 별도로 판정한다. 유효한 실 키를 가진 사람이 주요 사용 흐름을 실행하기 전까지 전체 릴리스 PASS로 표시하지 않는다.
