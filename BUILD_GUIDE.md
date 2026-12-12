# InstaDesk 빌드 및 실행

대상: Windows x64, Linux x64·arm64, Node.js 22.12 이상, npm. 저장소 루트에서 실행합니다. 2.1.0의 다중 아키텍처 패키징 계약은 [릴리스 계획](docs/electron/release_2_1_0_plan.md)에 있습니다.

```powershell
npm ci
npm run desktop:install
npm test
npm run typecheck
npm run desktop:dev
```

`desktop:dev`는 React·Electron을 빌드하고 네이티브 창을 엽니다. Vite 웹 개발 서버나 Cloudflare Worker는 사용하지 않습니다. `npm ci` 후 Electron 바이너리가 없으면 `desktop:install`로 공식 사전 빌드 바이너리를 받습니다.

## 공개 릴리스 파일 확인

[같은 버전의 GitHub Release](https://github.com/Yupkidangju/instadesk/releases)에서 아카이브와 `SHA256SUMS.txt`를 함께 받아 설치 전에 확인합니다. 아래 명령은 **공개 다운로드 파일**용입니다. 로컬에서 새로 빌드한 아카이브는 CI 아카이브와 바이트 단위로 같다고 보장하지 않습니다.

Windows PowerShell (`InstaDesk-2.3.0-win-x64.zip`과 체크섬 파일을 같은 디렉터리에 둠):

```powershell
$archive = 'InstaDesk-2.3.0-win-x64.zip'
$entry = @(Get-Content -LiteralPath 'SHA256SUMS.txt' | Where-Object { ($_ -split '\s+', 2)[1] -eq $archive })
if ($entry.Count -ne 1) { throw 'Checksum entry missing or duplicated' }
$expected = ($entry[0] -split '\s+', 2)[0].ToLowerInvariant()
$actual = (Get-FileHash -LiteralPath $archive -Algorithm SHA256).Hash.ToLowerInvariant()
if ($actual -ne $expected) { throw 'Checksum mismatch' }
'Checksum OK'
```

Linux x64/arm64 (`x64`를 설치할 아키텍처로 변경):

```bash
set -euo pipefail
name=InstaDesk-2.3.0-linux-x64
grep -F "  ${name}.tar.gz" SHA256SUMS.txt | sha256sum -c -
```

체크섬 일치는 동일 릴리스의 다운로드 손상·변경 탐지를 돕지만 게시자 서명은 아닙니다. 현재 코드 서명·자동 업데이트는 제공하지 않습니다.

<a id="미출시-소스-검증"></a>

## 소스 빌드 검증

`npm ci` 후 `npm run desktop:install`, `npm test`, `npm run build`, `npm audit --omit=dev --audit-level=high`와 `npm audit --audit-level=high`를 실행한다. Windows와 Linux 패키지의 `resources/app/node_modules/ws/package.json` 버전을 잠금 파일과 비교한다. 감사 10 수정 후보는 8.23.2다.

브라우저 회귀 검사는 빌드 후 `npx vite preview --host 127.0.0.1 --port 44210 --strictPort`로 서비스를 띄우고 다른 터미널에서 아래 순서로 실행한다. Chrome의 별도 브라우저 컨텍스트와 데모 데이터를 사용한다.

```sh
npx --yes @playwright/cli -s=fix10 open http://127.0.0.1:44210 --browser chrome
npx --yes @playwright/cli -s=fix10 run-code --filename scripts/audit10-browser.js
npx --yes @playwright/cli -s=fix10 run-code --filename scripts/audit11-browser.js
npx --yes @playwright/cli -s=fix10 close
```

## Windows x64 포터블 ZIP

```powershell
npm run package:win
```

`release/InstaDesk-2.3.0-win-x64/`와 같은 이름의 ZIP이 생깁니다. 스크립트는 기존 같은 이름의 산출물을 덮어쓰지 않습니다. 버전을 변경하거나 기존 산출물을 별도로 보관한 뒤 다시 실행하세요. ZIP을 압축 해제해 `InstaDesk.exe`를 실행합니다. 사용자 볼트는 실행 폴더가 아닌 Windows의 앱 사용자 데이터 영역에 저장됩니다. 설치 프로그램, 코드 서명, 자동 업데이트는 포함되지 않습니다.

볼트는 Windows의 `%APPDATA%\InstaDesk`, Linux의 `$XDG_CONFIG_HOME/InstaDesk`(설정되지 않았으면 `~/.config/InstaDesk`)에 해당하는 Electron 사용자/세션 데이터 경로에 저장합니다. 버전별 폴더가 아니므로 앱 교체 전에 이 사용자 데이터 디렉터리를 삭제하지 마세요. 동일 OS 사용자에서 보이지 않으면 새 볼트 초기화 전에 경로·계정을 확인하세요.

패키지는 Electron 공식 Windows x64 바이너리, `resources/app`의 번들된 렌더러·메인·preload, `ws`, 라이선스만 담습니다. `electron.exe`와 `electron_wer.dll`은 각각 `InstaDesk.exe`, `InstaDesk_wer.dll`로 이름을 맞춥니다. ZIP의 SHA-256 및 네이티브 스모크 결과는 [검증 기록](docs/electron/verification.md)을 참조하세요.

## Linux x64·arm64 tar.gz 설치

각 Linux 아키텍처의 **네이티브 머신**에서 실행합니다. x64 호스트에서 ARM64 바이너리로 교차 패키징하지 않습니다.

```bash
npm ci
npm run desktop:install
npm test
npm run package:linux
name="InstaDesk-2.3.0-linux-$(node -p 'process.arch')"
sudo install -d -m 0755 /opt/instadesk
sudo tar -xzf "release/${name}.tar.gz" -C /opt/instadesk
sudo chown -R root:root "/opt/instadesk/${name}"
sudo chmod 4755 "/opt/instadesk/${name}/chrome-sandbox"
"/opt/instadesk/${name}/InstaDesk"
```

`package:linux`은 `linux-x64` 또는 `linux-arm64` tar.gz를 생성하며 실행 권한을 보존합니다. Ubuntu 24.04에서 `chrome-sandbox`는 root 소유·4755가 아니면 실행이 중단됩니다. 앱 디렉터리 전체를 root 소유로 두고 일반 사용자로 실행하세요. `--no-sandbox`는 릴리스 해결책이 아닙니다. Linux의 앱 사용자 데이터는 설치 폴더 밖의 사용자 프로필에 기록됩니다. 배포판별 시스템 라이브러리 차이와 물리 ARM 기기 실행은 별도로 확인해야 합니다.

## CI/CD와 릴리스

`.github/workflows/desktop.yml`은 `main` push와 수동 실행 때 Windows x64·Linux x64·Linux arm64를 각각 검사·패키징하고 아티팩트로 올립니다. 버전 태그 `v2.3.0` push 때는 세 아키텍처의 패키지 로드 스모크가 모두 성공한 뒤에만 세 아카이브와 `SHA256SUMS.txt`를 GitHub Release로 게시합니다. 빌드 아티팩트와 공식 릴리스 자산을 구분하세요.

## 사용

1. `InstaDesk.exe`를 열고 KEY VAULT에서 15자 이상의 마스터 암호문구를 설정합니다. 기존 암호화 프로필은 같은 사용자 데이터 영역에서 유지되므로 키를 재등록하지 않습니다.
2. InstaBox API 키를 등록합니다. 연결 확인이 실패해도 암호화된 키는 남습니다.
3. 머신 목록에서 TERM 또는 DESK를 엽니다. 데모는 키 없이 사용할 수 있습니다.
4. 종료 후 재실행하면 볼트는 잠긴 상태이며 마스터 암호를 다시 입력해야 합니다.

Broadcast는 열린 PTY와 별개인 SSE `exec` 요청으로 실행 중인 VM마다 결과를 냅니다. PTY 오류와 Broadcast 오류를 각각 확인하세요.

이전 웹 빌드와 Pages 절차는 [과거 가이드](docs/legacy/BUILD_GUIDE.web-2026-11-01.md)에 보관합니다. 이 버전은 Pages/Worker를 배포하지 않습니다.
