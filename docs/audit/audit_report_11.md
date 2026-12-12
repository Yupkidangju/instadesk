# InstaDesk 감사 11 — 감사 10 독립 재감사

2026-12-12 KST · **HOLD** · 원 지적 9/9 Verified · 신규 Major 1건

**완성본 커밋과 main 푸시를 보류한다.** 감사 10의 직접 재현은 모두 해소됐고 이전 npm 감사 차단도 사라졌다. 다만 입력 요청 필터와 키 미러링을 함께 쓰면 두 번째 셸에 응답 문자만 남고 Enter가 빠진다. 다시 거절을 누르면 데모에서는 반대 결과가 나타났다. [신규 DBG-F028](#dbg-f028)을 먼저 수정해야 한다.

## 1. 대상과 보존

- 기준은 `D:\web\instadesk`의 main `230466f6b3e1ea96cbf0c581d4c6ba303e41b333` 위 Unreleased 작업 트리다. 로컬 origin/main과 일치했다. 원격 조회·Git 쓰기·배포는 하지 않았다.
- 수정 43개, 미추적 23개, 스테이징 0개였다. [원본](audit_report_10.md)과 [수정 기록](audit_report_10_remediation.md)을 제외한 변경 64개의 지문은 원본 §1 방식으로 `137b535bc57324ec6182a6f07044b3380ff1fb301bbc55abcfc1aaeb12cc7408`이다. 요청과 일치하고 재검사 후에도 동일했다. 두 보고서를 포함해 추적·비무시 파일 176개를 별도 사본으로 복사하고 실행 뒤 SHA-256을 대조했다. 차이 0건이었다.
- 감사 10 원본 SHA-256은 `78fdaa2b0c990aabfc34e62f4544431d20f772bdad920eb6a7999d8d0a7317b7`, 수정 기록은 `c2515bab76663b339c11fca1a39fed8bda8fa6cee8ec358562e05c8d590c6e8d`이다. 원본은 첫 감사 직후 해시와도 일치한다.
- AGENTS, AI_AUDIT_DOC_STANDARD §16 및 단계별 기준, [spec §§3.2·4·5.5](../../spec.md), [designs](../../designs.md), [작업 공간](../design/workspace.md), DESIGN_DECISIONS §§14·16과 감사 10 후속 결정, README, CHANGELOG, IMPLEMENTATION_SUMMARY, BUILD_GUIDE, audit_roadmap을 기준으로 React·Zustand·xterm, Electron·preload, vault·REST/SSE·PTY·Desktop, 테스트, 의존성·패키지·CI를 검토했다. 변경 파일 전체를 입력으로 빌드·검사하고 코드 수동 검토는 수정 경계와 연동 경로에 집중했다.
- 기존 dist, release, 캐시, 백업, 과거 웹 자료와 사용자 보관함은 검증 대상에서 제외했다. 원본 패키지 증거는 읽기 전용으로 사용했다. 배포 승인을 포함하지 않는다.

## 2. 원 ID별 재판정

| 원 ID | 심각도 | 판정 | 독립 확인 |
|---|---|---|---|
| IMP-F016 | Major | Verified | [store](../../src/store/useAppStore.ts#L757)와 [전송 직전 검사](../../src/components/SessionCommandBar.tsx#L50)를 대조했다. 요청 종료·교체·일부 종료·추가 시 선택 0개, 직접 선택 보존. Chrome에서 confirm → 요청 필터 → Y 후 이전 요청의 Y 재전송이 차단됐다. 새 조합 문제는 DBG-F028로 분리했다. |
| IMP-F017 | Minor | Verified | [타일](../../src/components/VmTilePane.tsx#L50)과 [CSS](../../src/index.css) 변경을 확인했다. Chrome 390×844에서 Idle 19px, Executing 51px, Input required 76px, Disconnected 72px. 긴 이름을 포함한 두 타일에서 상태가 표시됐다. |
| DBG-F024 | Major | Verified | [TerminalView](../../src/components/terminal/TerminalView.tsx#L362), [레지스트리](../../src/components/terminal/terminalRegistry.ts#L25), [집계](../../src/components/SessionCommandBar.tsx#L55). 모의 브리지를 통해 실제 TerminalGateway가 거절한 경우 0/1, 원문 10자 유지. 일부 거절은 1/2와 실패 대상 표시. 대기 중 편집·닫기·잠금·재선택·중복 제출 검사 통과. IPC 수락까지만 확인한다. |
| DBG-F025 | Major | Verified | [피드 시계](../../src/components/telemetry/useMachineMetrics.ts#L38)의 89초 정상, 90초 지연, 95초에도 Delayed, 누적 요청 2회. 최신 응답에 지연 해제. |
| DBG-F026 | Minor | Verified | [구독 복귀](../../src/components/telemetry/useMachineMetrics.ts#L52)에서 old/old → empty/old → empty/empty. 복귀 즉시 일치했고 추가 조회가 없었다. |
| DBG-F027 | Minor | Verified | [초기 상태](../../src/store/useAppStore.ts#L218)와 [복구 화면](../../src/App.tsx#L15). [암호화 보관함 테스트](../../test/vaultReadFailure.test.tsx)에서 저장 전후 동일, 기존 프로필·프리셋 복원, 잠금 유지. 별도 Chrome 검사에서 보관함 키만 읽기 차단 시 언어 2개·Retry만 노출, 쓰기 0회, 복구 후 원문 동일, pageerror 0건. |
| SEC-F014 | Major | Verified | manifest ^8.23.2, lock·설치·Windows 및 Linux x64 동봉본 모두 8.23.2. [상류 공지](https://github.com/websockets/ws/security/advisories/GHSA-37g9-w4hg-h9qr)의 8.x 수정 하한 8.23.0을 충족한다. 두 npm 감사에서 취약점 0건. |
| SEC-F015 | Major | Verified | [공용 입력 가드](../../src/components/SessionCommandBar.tsx#L21)와 [직접 입력](../../src/components/terminal/TerminalView.tsx#L161)을 분리해 검증했다. 한쪽만 민감한 경우 공용 입력·SEND·Enter·Y 차단, 직접 입력은 해당 셸만 수신. 별도 모의 IPC에서도 두 번째 셸 호출 0회였다. |
| SEC-F016 | Major | Verified | [App](../../src/App.tsx#L52)과 [서랍](../../src/components/SidebarVmList.tsx#L106). Tab·Shift+Tab 각 20회 내부 유지, 중첩 Esc 복귀, 1023/1024px 전환, 닫은 뒤 셸 입력 통과. 별도로 열린 서랍 뒤 xterm의 focus()를 시도해도 포커스가 옮겨지지 않았고 데모 셸에 표식 문자열이 나타나지 않았다. |

## 3. 신규 차단 사항

<a id="dbg-f028"></a>
### DBG-F028 · Major · Needs Fix — 요청 필터를 통한 미러링에서 두 번째 셸의 Enter 유실

**영향** — 사용자가 두 셸에 같은 거절 응답을 보냈다고 생각하는 동안 한쪽은 계속 승인을 기다리고 입력 일부가 남는다. 데모에서 해당 타일의 N을 다시 누르면 `nn`으로 합쳐져 계속 진행됐다. 실제 원격 프로그램의 해석은 검증하지 않았다. 심각도 근거는 전송 누락과 잔류 입력으로 두 셸의 동작이 갈린다는 점이다.

**Chrome 재현** — 빌드된 앱의 영어 데모에서 box-swiss-web-01과 box-agent-computer-use 터미널을 연다. Multi-control → All (2) → `confirm` → SEND로 둘 다 질문 대기 상태를 만든다. Input required (2) → Mirror keystrokes → Esc 후 첫 셸에서 소문자 n과 Enter를 순서대로 누른다. 600ms 뒤 두 번째 셸에 `[Y/n] n`이 남았다. 이 타일의 N을 누르면 `[Y/n] nn`, `Continuing operation...`, `Completed (nn).`이 출력됐다. 이 실험은 데모에서만 수행했다.

| 동일한 두 질문에서 바꾼 조건 | 첫 번째 셸 | 두 번째 셸 |
|---|---|---|
| 전체 선택을 유지하고 미러링한 뒤 n, Enter | Idle · Completed (n) | Idle · Completed (n) |
| 입력 요청 필터를 다시 선택하고 미러링한 뒤 n, Enter | Idle · Completed (n) | Input required · n만 남음 |
| 입력 요청 필터에서 공용 빠른 응답 N | Idle · Completed (n) | Idle · Completed (n) |

**모의 Electron 대조** — 실제 TerminalView의 비데모 코드에서 xterm 이벤트와 브리지 수락만 모의했다. 양쪽 ready와 비민감 질문을 주고 각 입력 호출을 기다렸다. 일반 선택 시 두 대상 모두 `n\r`을 받았다. 필터 선택 시 첫 번째는 `n\r`, 두 번째는 `n`만 받았다. 첫 셸이 민감한 조건에서는 두 번째 전송이 0건이었다. 첫 셸의 Enter 수락을 보류한 사이 두 번째 질문이 외부 출력으로 해제된 경우에도 늦은 Enter는 차단됐다. 격리 추가 검사 4건에서 대조군 3건 통과, 필터 결합 1건 실패였다.

**원인과 계약 충돌** — spec §5.5 189–192행은 대상 변경 시 재선택과 활성 그룹의 직접 입력 전달을 모두 요구한다. [활동 추적기](../../src/components/terminal/sessionActivity.ts#L184)가 해당 Enter로 원본 셸을 running으로 전환한다. [store 구독자](../../src/store/useAppStore.ts#L757)가 즉시 선택과 미러링을 해제한다. [데모 340–342행](../../src/components/terminal/TerminalView.tsx#L340)은 그 뒤 그룹을 다시 읽고, [비데모 362–375행](../../src/components/terminal/TerminalView.tsx#L362)과 [411–417행](../../src/components/terminal/TerminalView.tsx#L411)은 전송 수락 후 선택 배열이 바뀌었으므로 같은 키의 전달을 건너뛴다. [필터 상태에서도 미러링 시작이 가능하다](../../src/components/SessionCommandBar.tsx#L98). 기존 회귀 검사는 선택 무효화와 일반 미러링을 따로 통과하지만 이 조합을 다루지 않는다.

**수정 및 재감사** — Architect/Coder가 현재 입력 자체로 생긴 상태 전환과 외부 대상 변경을 구별하는 규칙을 먼저 문서화한다. 유효한 그룹에서 시작한 같은 입력을 끝까지 처리한 뒤 다음 입력 전에 선택을 해제하거나, 안전한 구분이 어렵다면 요청 필터에서는 직접 미러링을 제한하고 공용 응답을 안내하는 방안을 검토한다. 이전 대상 목록으로 무조건 전송하는 수정은 금물이다. 민감 상태·외부 요청 종료·잠금·사용자 재선택·IPC 거절 시 전송 금지를 보존해야 한다. 위 세 브라우저 경로와 모의 IPC 대조를 회귀 검사로 추가하고 한쪽에 미완성 응답이 남지 않는지 확인한다.

## 4. 실행 기록과 패키지 검증

루트에서 Git 상태·지문·차이와 증거 해시를 검사했다. 검증은 프로젝트 아래 `.playwright-cli/audit11-137b535b` 사본, 별도 `-probe` 사본, WSL 전용 임시 경로에서 수행했다. Windows x64 Node 24.22.1, npm 11.19.1, Electron 45.2.1, Vitest 5.0.5를 사용했다. 임시 사본과 브라우저 세션은 정리했다.

| 검사 | 독립 결과 |
|---|---|
| git diff --check, git diff --cached --stat | 종료 0, 스테이징 없음. 줄바꿈 변환 예고가 있다. 변경 텍스트의 키·토큰 패턴 검사에서 spec 기존 데모 문자열을 확인했다. |
| npm ci --prefer-offline --no-audit --no-fund, npm run desktop:install | 각각 종료 0. 214개 설치. whatwg-encoding 폐기 및 esbuild 설치 스크립트 경고가 있다. |
| npm test -- --maxWorkers=4 --reporter=verbose | 종료 0. 35개 파일 148/148 통과, 16.01초. audit10.test.tsx 11건, vaultReadFailure, SEC-F014, SEC-F015 포함 |
| 감사 10 부록을 새 사본의 test/original.test.tsx로 추출해 Vitest 개별 실행 | 종료 0. 원문 4/4 통과. 원래 기대 동작을 수정한 테스트와 분리해 확인했다. |
| npm run build | 종료 0. tsc --noEmit, Vite 8.3.5, Electron main·preload 성공. JS index-BDm7EiEW.js 624.33 kB, CSS index-Dq_Ws2Cw.css 31.00 kB. 별도 브라우저 빌드와 Windows 추출본의 JS·CSS·index.html·main·preload가 깨끗한 빌드와 바이트 일치했다. |
| npm audit --omit=dev --audit-level=high, npm audit --audit-level=high | 각각 종료 0, 취약점 0건. 설치 완료 후에도 동일했다. [main CI](../../.github/workflows/desktop.yml#L39)의 이전 차단 원인은 해소됐다. |
| Playwright CLI, 로컬 Vite preview, Chrome 별도 컨텍스트 | [기존 스크립트](../../scripts/audit10-browser.js) 통과. 1440×900, 1280×720, 1024×768, 390×844 모두 헤더·타일 도구·상태줄 가로 초과 0px. 두 xterm 유지, 설정 언어 저장, 상세 Esc 복귀, 저장소 복구, pageerror 0건. 추가 필터 실험은 §3 참조 |
| node scripts/package-win.mjs | 종료 0. 새 ZIP 158,426,539바이트, SHA-256 `ced2b47c6032c6d6e5e38b5470eef15d0f0c5bd32b65b8b640375c824baf6ed8`. 기존 fix10/release ZIP의 SHA-256 `1469262154c68d0613be3f4627fab33969ab5ffa733546d1edb271bdf5624b4f` 확인. 새 ZIP의 파일 100개를 기존 ZIP 추출본과 각각 SHA-256 비교해 100/100 일치. |
| Windows 시작 | 기존 ZIP 추출본 resources/app을 동일 버전 Electron에 지정해 임시 appData에서 --smoke-test --lang=ko와 --lang=en-US 실행. 두 경우 모두 isolated userData true, Desktop smoke passed, 종료 0. 배포 EXE 직접 실행은 제외 |
| WSL Ubuntu x86-64, Node 22.24.0, node scripts/package-linux.mjs | 종료 0. Node 압축 파일을 npm 배포 해시와, Linux Electron ZIP을 설치 패키지 checksums.json과 대조했다. 비교 빌드와 격리 설치의 ws를 사용했다. 새 tar.gz 124,085,928바이트, SHA-256 `34a5fbbec874f2016502a9a27f48d7e7fff6d452a12723fa7efaa8695585e441`. 기존 fix10-linux/final-x64.tar.gz의 SHA-256 `d611ba7c7f34d7cd2a8bf2c5dbcb72dbd51c13651db2cf741730138550021582` 확인. 두 추출 디렉터리 diff -qr 종료 0. |
| Linux 시작 | 기존 추출본 ELF x86-64, 실행 파일 모드 755 확인. 일반 사용자와 별도 XDG 경로에서 --smoke-test 성공, 종료 0. 설치 후 root 소유 sandbox 검증은 제외 |

두 플랫폼 모두 압축 파일 자체의 해시는 빌드마다 달랐다. 동등성 판단은 추출 파일 내용 기준이다. 기존 두 아카이브의 해시는 수정 기록과 각각 일치했다.

## 5. 미검증 범위와 판정

- KR-001 실서비스 REST/SSE/PTY/Desktop 종단 간 수용, 복수 원격 Desktop 겹침과 물리 입력은 미검증이다. 실제 키나 서버를 사용하지 않았다. 브리지 모의의 호출 기록은 실제 서버 수신 증거로 쓰지 않는다.
- Linux arm64·물리 기기·설치 후 sandbox, Windows 배포 EXE 직접 시작, 원격 CI, KR-002 서명·공증·ASAR/Fuses는 제외했다. KR-003 Vite 500 kB 초과 경고는 남는다. 신규 Major의 위험 수용은 없다.
- **HOLD**. 감사 10의 6 Major와 3 Minor는 원래 판정 조건에서 모두 해소됐다. 새 DBG-F028의 수정·회귀 확인 전까지 완성본 커밋과 main 푸시를 보류한다. 백업용 로컬 커밋은 기술적으로 가능하다. 실제 커밋 후보에는 신규 모듈·설계·회귀 및 브라우저 스크립트를 빠뜨리지 않는다. 이 보고서와 두 감사 10 문서는 위 지문에서 제외한 별도 증거다.

## 6. Coder Handoff

`docs/audit/audit_report_11.md`의 DBG-F028을 spec §5.5 및 설계 결정과 대조해 처리한다. 동작 계약을 먼저 동기화하고, 필터를 선택해 미러링한 경우와 전체 선택·공용 응답을 구분해 회귀 검사를 추가한다. 기존 IMP-F016, DBG-F024, SEC-F015 보호와 잠금·외부 상태 변경을 보존한다. 동일 후보의 전체 검증과 지문을 별도 기록해 재감사를 요청한다. 기존 감사 자료와 제품 변경을 보존한다.

<details>
<summary>부록 A — 실제 실행한 Chrome 대조 검사</summary>

[빌드 가이드](../../BUILD_GUIDE.md)의 로컬 preview에서 별도 Playwright CLI 세션을 열고 아래 코드를 run-code --filename으로 실행한다. 이 검사는 세 모드의 실제 상태와 출력을 반환한다. 두 번째 타일의 N 재입력은 §3의 후속 실험으로 분리했다.

```js
async preview=>{
const ctx=await preview.context().browser().newContext({locale:'en-US',viewport:{width:1440,height:900}});
try {
 const page=await ctx.newPage(); page.setDefaultTimeout(4000); const results=[];
 for(const mode of ['manual','filter','shared']){
  await page.goto(preview.url()); const button=name=>page.getByRole('button',{name,exact:true});
  await button('Try demo').click(); await button('Demo / box-swiss-web-01').click();
  await page.locator('aside').getByRole('button',{name:/^box-agent-computer-use/}).click();
  await page.locator('.activity.idle').nth(1).waitFor();
  await button('Multi-control').click(); const d=page.getByRole('dialog');
  await button('All (2)').click();await d.getByRole('textbox').fill('confirm');await button('SEND').click();
  await page.locator('.activity.prompt').nth(1).waitFor();
  if(mode!=='manual')await button('Input required (2)').click();
  if(mode!=='shared'){
    await button('Mirror keystrokes').click();await page.keyboard.press('Escape');
    await page.locator('.xterm-helper-textarea').first().focus();
    await page.keyboard.type('n');await page.waitForTimeout(130);
    await page.keyboard.press('Enter');
  }else{await d.getByRole('button',{name:'N',exact:true}).click();await page.keyboard.press('Escape')}
  await page.waitForTimeout(600);
  results.push({mode,states:await page.locator('.activity').allTextContents(),top:await page.locator('header').innerText(),terminal:await page.locator('.xterm-rows').evaluateAll(nodes=>nodes.map(n=>n.innerText.trim().slice(-112)))})
 }
 return results;
}finally{await ctx.close()}
}
```

</details>

<details>
<summary>부록 B — 비데모 TerminalView 모의 브리지 재현</summary>

격리 사본에서 [기존 데모 통합 테스트](../../test/terminalLiveDemoIntegration.test.tsx)의 첫 describe 이전 import 및 xterm 모의 선언에 아래를 이어 붙여 별도 test/mirror.test.tsx로 Vitest 실행한다. 사본 전용 진단 코드로 제품 타입 검사에는 포함하지 않는다. 원격 연결은 만들지 않는다.

```tsx
import { waitFor } from '@testing-library/react';
import { TerminalView } from '../src/components/terminal/TerminalView';
import { SessionCommandBar } from '../src/components/SessionCommandBar';
afterEach(()=>{
 cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); cryptoVault.resetVault(); useAppStore.getState().clearAllTiles();
 delete window.instadeskDesktop;
});
it.each(['manual','filter','sensitive','external-change'])('native branch input %s',async mode=>{
 xtermProbe.instances.length=0;
 await cryptoVault.initializeVault('only-audit-fixture');
 const profileId=await cryptoVault.addProfile('Fixture','ibk_test');
 vi.stubGlobal('ResizeObserver',class {observe(){} disconnect(){}});
 const handlers:any[]=[];const events:any[]=[];
 let resolve!:()=>void;
 window.instadeskDesktop={isDesktop:true,openTerminal:vi.fn().mockResolvedValue(undefined),closeTerminal:vi.fn(),closeAll:vi.fn(),resizeTerminal:vi.fn().mockResolvedValue(undefined),
   sendTerminal:async(id:string,data:string)=>{events.push([id,data]);if(mode==='external-change'&&data==='\r')await new Promise<void>(r=>resolve=r)},
   onTerminalEvent(cb:any){handlers.push(cb);return ()=>{}}} as any;
 vi.spyOn(instaboxClient,'getTerminalWebSocketUrl').mockResolvedValue({url:'wss://example.invalid',protocols:[]});
 const s=useAppStore.getState();s.addTile('vm1',profileId);s.addTile('vm2',profileId);
 const tiles=useAppStore.getState().tiles;
 render(<>{tiles.map(t=><TerminalView key={t.tileId} tileId={t.tileId} machineId={t.machineId} profileId={profileId} sessionName="main"/>)}<SessionCommandBar/></>);
 await waitFor(()=>expect(handlers).toHaveLength(2));
 const feed=(id:string,type:string,data?:string)=>handlers.forEach(h=>h({id,type,data}));
 act(()=>tiles.forEach((t,i)=>{feed(t.tileId,'ready');feed(t.tileId,'data',mode==='sensitive'&&i===0?'Password: ':'Continue? [Y/n] ')}));
 fireEvent.click(screen.getByText(mode==='manual'?'All (2)':'Input required (2)'));
 fireEvent.click(screen.getByText('Mirror keystrokes'));
 expect(useAppStore.getState().isKeystrokeMirroring).toBe(true);
 await act(async()=>{await xtermProbe.instances[0].onDataCallback?.('n')});
 const before=useAppStore.getState().syncedTileIds.length;
 await act(async()=>{
  const pending=xtermProbe.instances[0].onDataCallback?.('\r');
  if(mode==='external-change'){feed(tiles[1].tileId,'data','\r\nuser@host:~$ ');resolve()}
  await pending;
 });
 const byTile=tiles.map(t=>events.filter(([id])=>id===t.tileId).map(([,data])=>data).join(''));
 console.log(JSON.stringify({mode,before,after:useAppStore.getState().syncedTileIds.length,byTile}));
 expect(byTile).toEqual(['n\r',mode==='sensitive'?'':mode==='external-change'?'n':'n\r']);
});
```

</details>
