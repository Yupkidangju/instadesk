# InstaDesk

![InstaDesk with five VMs, live terminals, and desktop views / VM 5대와 실시간 터미널·데스크톱을 보여 주는 InstaDesk](docs/images/instadesk-overview.png)

## English

**InstaDesk** is a desktop app for managing [InstaBox](https://instabox.sh) virtual machines with your own API key. Add a key, see the VMs available to its workspace, and work with terminals, desktops, and commands from one window.

**Download:** [InstaDesk v2.3.0](https://github.com/Yupkidangju/instadesk/releases/tag/v2.3.0) · Windows x64 · Linux x64 · Linux arm64

### Install

**Windows:** Download `InstaDesk-2.3.0-win-x64.zip` and `SHA256SUMS.txt` from the same release. In the download folder, verify the ZIP in PowerShell before extracting it:

```powershell
$archive = 'InstaDesk-2.3.0-win-x64.zip'
$entry = @(Get-Content -LiteralPath 'SHA256SUMS.txt' | Where-Object { ($_ -split '\s+', 2)[1] -eq $archive })
if ($entry.Count -ne 1) { throw 'Checksum entry missing or duplicated' }
$expected = ($entry[0] -split '\s+', 2)[0].ToLowerInvariant()
$actual = (Get-FileHash -LiteralPath $archive -Algorithm SHA256).Hash.ToLowerInvariant()
if ($actual -ne $expected) { throw 'Checksum mismatch' }
'Checksum OK'
```

Extract the whole archive and run `InstaDesk.exe` inside the extracted folder.

**Linux:** Download the `linux-x64` or `linux-arm64` archive and `SHA256SUMS.txt` from the same release. In the download directory, run the following commands, replacing `x64` with `arm64` when needed. The checksum step runs before installation:

```bash
set -euo pipefail
name=InstaDesk-2.3.0-linux-x64
grep -F "  ${name}.tar.gz" SHA256SUMS.txt | sha256sum -c -
sudo install -d -m 0755 /opt/instadesk
sudo tar -xzf "${name}.tar.gz" -C /opt/instadesk
sudo chown -R root:root "/opt/instadesk/${name}"
sudo chmod 4755 "/opt/instadesk/${name}/chrome-sandbox"
"/opt/instadesk/${name}/InstaDesk"
```

Run the app as your normal user. Linux needs the sandbox helper permissions shown above; do not launch it with `--no-sandbox`. The downloads are currently unsigned and do not auto-update. A checksum from the same release detects download changes; it does not prove who published the release.

### Workspace in v2.3.0

The overview image shows the previous workspace in v2.2.1.

- Choose **Settings → Language → 한국어 / English**. The app initially follows the system language (Korean or English fallback) and remembers your selection locally. Remote content and shell output keep their original language.
- Open a running server in **Servers**. Select a session or view from its tile. Use **Layout** for presets and **Multi-control** for selected shells or separate batch execution. Check the target list before sending.
- Select the bottom of a tile for CPU, RAM, transfer rates and the sample time. Visible sessions share a 30-second refresh per server. Samples at least 90 seconds old are marked as delayed. Narrow tiles show network rates in details.
- Reselect targets when the input request list changes. Enter sensitive replies directly in the individual shell. The sent count reflects accepted input. Retry only the listed failures to avoid duplicate commands.
- If the vault cannot be read, you can switch languages for this window. Restore storage access and select **Retry** to load the existing vault.

### Connect your InstaBox account

1. Create an API key in the InstaBox dashboard under **API keys**. See [InstaBox's API key guide](https://instabox.sh/docs/api-keys.md).
2. Open **KEY VAULT** in InstaDesk. On first launch, create and confirm a **master passphrase of at least 15 characters**. This protects keys on this computer and is separate from your InstaBox API key.
3. Enter a **profile name** (for example, `Personal`) and paste the **InstaBox API key** (`ibk_...`). Select **ENCRYPT, SAVE & CHECK CONNECTION**.
4. Select a server in **Servers** and choose **Terminal**, **Desktop**, or another view. Add another key profile if you use more than one workspace.

The profile name labels the saved key; it does not create or rename a VM. One key can show multiple VMs in its workspace. On later launches, unlock the existing vault with your master passphrase instead of creating a new one (entering the wrong passphrase 10 times erases the local vault). If a saved profile is missing, check that you are using the same operating-system account before initializing a new vault.

### What you can do

| Feature | Benefit |
| --- | --- |
| Multi-VM inventory | See and manage VMs from multiple saved key profiles in one place. |
| VM lifecycle controls | Create, start, suspend, resume, or stop VMs from the inventory. |
| Interactive terminal and desktop | Work in a live PTY shell or view and control a VM desktop. |
| Adjustable split view | Keep terminal and desktop side by side; drag the divider while the desktop keeps its aspect ratio. |
| Commands and Broadcast | Run a command on one VM or selected running VMs. Broadcast works without opening PTY terminals first. |
| Multi-session sync & status bar | Open multiple sessions (`main`/`agent`/`aux`) per VM, monitor shell activity and input requests, mirror live PTY input, send quick prompt replies, and save workspace presets. |
| Logs, processes, and status | Check VM activity without switching between separate tools. |
| Local key vault and demo | Keys are encrypted on this computer and the vault locks after 15 minutes without user input. Try the offline demo without a key. |

When the VM grid has more rows than the window, the wheel over a Desktop view scrolls the VM tiles. Use **Alt+wheel** to scroll inside the remote Desktop.
Over a terminal, the wheel scrolls only its output, even at the top or bottom. Use **Shift+wheel** to scroll VM tiles. Recent terminal output and your reading position are kept in bounded memory when you change tile focus or tabs; the hidden PTY reconnects when you return. Closing a tile or locking the vault clears that local history. Switching away from EXEC stops its output stream and clears its local output; an already submitted remote command may continue.

InstaDesk connects directly to InstaBox; it does not require a shared proxy or GitHub Pages. The encrypted vault is stored in your operating-system account, outside the extracted app folder. For source builds and detailed Linux setup, see [BUILD_GUIDE.md](BUILD_GUIDE.md).

Apache License 2.0. Copyright 2026 Yupkidangju <yupkidangju@gmail.com>. [License](LICENSE).

## 한국어

**InstaDesk**는 본인의 API 키로 [InstaBox](https://instabox.sh) 가상 머신을 관리하는 데스크톱 앱입니다. 키를 등록하면 해당 워크스페이스의 VM을 한 창에서 확인하고 터미널, 데스크톱, 명령 실행을 사용할 수 있습니다.

**다운로드:** [InstaDesk v2.3.0](https://github.com/Yupkidangju/instadesk/releases/tag/v2.3.0) · Windows x64 · Linux x64 · Linux arm64

### 설치

**Windows:** 같은 릴리스의 `InstaDesk-2.3.0-win-x64.zip`과 `SHA256SUMS.txt`를 내려받습니다. 내려받은 폴더에서 압축을 풀기 전에 PowerShell로 확인하세요.

```powershell
$archive = 'InstaDesk-2.3.0-win-x64.zip'
$entry = @(Get-Content -LiteralPath 'SHA256SUMS.txt' | Where-Object { ($_ -split '\s+', 2)[1] -eq $archive })
if ($entry.Count -ne 1) { throw 'Checksum entry missing or duplicated' }
$expected = ($entry[0] -split '\s+', 2)[0].ToLowerInvariant()
$actual = (Get-FileHash -LiteralPath $archive -Algorithm SHA256).Hash.ToLowerInvariant()
if ($actual -ne $expected) { throw 'Checksum mismatch' }
'Checksum OK'
```

전체 압축을 푼 다음 폴더 안의 `InstaDesk.exe`를 실행합니다.

**Linux:** 같은 릴리스의 `linux-x64` 또는 `linux-arm64` 압축 파일과 `SHA256SUMS.txt`를 내려받습니다. 내려받은 디렉터리에서 다음 명령을 실행하세요. ARM64 기기라면 `name`의 `x64`를 `arm64`로 바꿉니다. 설치 전에 체크섬을 확인합니다.

```bash
set -euo pipefail
name=InstaDesk-2.3.0-linux-x64
grep -F "  ${name}.tar.gz" SHA256SUMS.txt | sha256sum -c -
sudo install -d -m 0755 /opt/instadesk
sudo tar -xzf "${name}.tar.gz" -C /opt/instadesk
sudo chown -R root:root "/opt/instadesk/${name}"
sudo chmod 4755 "/opt/instadesk/${name}/chrome-sandbox"
"/opt/instadesk/${name}/InstaDesk"
```

앱은 일반 사용자 계정으로 실행합니다. Linux에서는 위와 같이 sandbox helper 권한을 설정해야 하며 `--no-sandbox`로 실행하지 마세요. 현재 배포 파일에는 코드 서명과 자동 업데이트가 없습니다. 같은 릴리스의 체크섬은 다운로드 변조·손상 탐지에 도움을 주지만 게시자 신원을 증명하지는 않습니다.

### v2.3.0 작업 공간

문서 상단 이미지는 이전 버전인 v2.2.1 화면입니다.

- 우측 상단 **설정 → 언어 → 한국어 / English**에서 바꿉니다. 처음에는 시스템 언어가 한국어면 한국어, 나머지는 영어로 시작합니다. 선택은 이 컴퓨터에 저장되며 원격 콘텐츠와 셸 출력은 원문을 유지합니다.
- **서버**에서 가동 중인 대상을 열고 타일 상단에서 세션과 보기를 선택합니다. **배치**에서 프리셋을 관리합니다. **다중 제어**에서는 열린 셸에 입력할지, 서버별로 일괄 실행할지 선택하고 대상을 확인합니다.
- 타일 하단을 누르면 CPU·메모리·송수신 속도와 측정 시각을 확인할 수 있습니다. 보이는 세션은 서버별로 30초마다 조회를 공유하며 90초 이상 지난 표본은 지연으로 표시됩니다. 좁은 타일은 상세에서 송수신 속도를 확인하세요.
- 입력 요청 목록이 바뀌면 대상을 다시 선택하세요. 민감한 입력은 해당 셸에서 직접 입력하세요. 전송 건수는 입력이 수락된 셸 수입니다. 일부 실패 시 표시된 대상만 다시 선택하면 중복 전송을 피할 수 있습니다.
- 보관함을 읽지 못하면 현재 창의 언어를 바꿀 수 있습니다. 저장소 접근이 복구되면 다시 시도를 눌러 기존 보관함을 불러오세요.

### InstaBox 연결

1. InstaBox 대시보드의 **API keys**에서 API 키를 만듭니다. 자세한 방법은 [InstaBox API 키 안내](https://instabox.sh/docs/api-keys.md)를 참고하세요.
2. InstaDesk의 **키 보관함(KEY VAULT)**를 엽니다. 처음 실행할 때 **15자 이상의 마스터 암호문구**를 만들고 확인 입력합니다. 이 암호문구는 이 컴퓨터에 저장되는 키를 보호하며 InstaBox API 키와는 다릅니다.
3. **프로필 이름**(예: `Personal`)과 **InstaBox API 키**(`ibk_...`)를 입력하고 **암호화 저장 및 연결 확인(ENCRYPT, SAVE & CHECK CONNECTION)**을 누릅니다.
4. **서버**에서 VM을 열고 터미널이나 데스크톱을 선택하세요. 워크스페이스가 여러 개라면 키 프로필을 추가할 수 있습니다.

프로필 이름은 저장한 키의 이름이며 VM을 새로 만들거나 이름을 바꾸지 않습니다. 키 하나로 해당 워크스페이스의 VM 여러 대가 보일 수 있습니다. 다음 실행부터는 새 볼트를 만들지 말고 기존 마스터 암호문구로 잠금을 해제하세요(해제 시 암호를 10회 이상 틀리면 로컬 볼트에 저장된 값이 삭제됩니다). 저장된 프로필이 보이지 않는다면 새 볼트를 초기화하기 전에 같은 OS 사용자 계정인지 확인하세요.

### 주요 기능

| 기능 | 장점 |
| --- | --- |
| 여러 VM 목록 | 여러 키 프로필의 VM을 한곳에서 확인하고 관리합니다. |
| VM 상태 제어 | 목록에서 VM을 만들고 시작·일시정지·재개·중지할 수 있습니다. |
| 실시간 터미널·데스크톱 | PTY 셸을 사용하거나 VM 데스크톱을 보고 제어합니다. |
| 조절 가능한 분할 화면 | 터미널과 데스크톱을 나란히 띄우고 구분선을 드래그할 수 있습니다. 화면비도 유지됩니다. |
| 명령 실행·Broadcast | VM 한 대 또는 선택한 실행 중 VM 여러 대에 명령을 보냅니다. Broadcast에는 PTY 연결이 필요하지 않습니다. |
| 멀티세션 동시 제어·상태 바 | 한 VM의 여러 세션(`main`/`agent`/`aux`)을 동시 오픈하고, 셸 상태와 입력 요청 확인, 라이브 PTY 동기화·키 입력 미러링, 빠른 프롬프트 응답, 레이아웃 프리셋을 사용합니다. |
| 로그·프로세스·상태 | 여러 도구를 오가지 않고 VM 동작을 확인합니다. |
| 로컬 키 볼트·데모 | 키를 이 컴퓨터에 암호화해 저장하고 15분간 사용자 입력이 없으면 잠급니다. 키 없이 오프라인 데모를 체험할 수도 있습니다. |

VM 타일이 여러 행으로 이어져 작업 영역을 스크롤할 때는 Desktop 위의 일반 휠이 타일을 움직입니다. 원격 Desktop 안을 스크롤하려면 **Alt+휠**을 사용하세요.
터미널 위의 일반 휠은 기록 끝에서도 터미널 출력만 스크롤합니다. VM 타일을 움직이려면 **Shift+휠**을 사용하세요. 타일 포커스나 탭을 바꿨다 돌아오면 최근 터미널 기록과 읽던 위치를 제한된 메모리에서 복원하고, 숨긴 PTY는 재연결합니다. 타일을 닫거나 볼트를 잠그면 로컬 기록을 지웁니다. EXEC에서 다른 탭으로 이동하면 출력 스트림과 로컬 출력이 종료되지만 이미 서버에 제출된 명령은 계속될 수 있습니다.

InstaDesk는 InstaBox에 직접 연결하므로 공용 프록시나 GitHub Pages가 필요하지 않습니다. 암호화된 볼트는 압축을 푼 앱 폴더 밖의 OS 사용자 데이터에 저장됩니다. 소스에서 빌드하거나 Linux 설치를 자세히 보려면 [BUILD_GUIDE.md](BUILD_GUIDE.md)를 참고하세요.

Apache License 2.0. Copyright 2026 Yupkidangju <yupkidangju@gmail.com>. [라이선스](LICENSE).
