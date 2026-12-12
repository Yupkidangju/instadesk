// 로컬 미리보기에서 playwright-cli run-code --filename scripts/audit10-browser.js로 실행한다.
async (preview) => {
  const url = new URL(preview.url());
  if (url.hostname !== '127.0.0.1') throw new Error('Use a local preview');
  const context = await preview.context().browser().newContext({ locale: 'en-US' });
  const page = await context.newPage();
  page.setDefaultTimeout(5000);
  const check = (ok, label) => { if (!ok) throw new Error(label); };
  const button = name => page.getByRole('button', { name, exact: true });
  const press = key => page.keyboard.press(key);
  const drawer = page.locator('#node-inventory');
  const sizes = [];
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  try {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(url.href);
    const bundle = await page.locator('script[type=module]').getAttribute('src');
    await button('Try demo').click();
    await page.evaluate(() => {
      const observer = new MutationObserver(() => {
        const node = document.querySelector('.activity.disconnected');
        if (!node) return;
        window.disconnectedWidth = node.offsetWidth;
        observer.disconnect();
      });
      observer.observe(document.body, { subtree: true, childList: true });
    });
    await button('Demo / box-swiss-web-01').click();
    await page.locator('.activity.idle').first().waitFor();
    const disconnectedWidth = await page.evaluate(() => window.disconnectedWidth);
    check(disconnectedWidth > 0, 'disconnected state hidden');
    await button('Servers').click();
    const inDrawer = () => drawer.evaluate(node => node.contains(document.activeElement));
    check(await page.getByRole('searchbox').evaluate(node => node === document.activeElement), 'search focus');
    for (const key of ['Tab', 'Shift+Tab']) {
      for (let i = 0; i < 20; i++) {
        await press(key);
        check(await inDrawer(), 'drawer focus escaped on ' + key);
      }
    }
    await page.getByRole('searchbox').fill('AUDIT_COVERED');
    await press('Enter');
    check(!(await page.locator('.xterm-rows').innerText()).includes('AUDIT_COVERED'), 'covered shell');
    await page.getByRole('searchbox').fill('');
    await button('Filters').click();
    await press('Escape');
    await page.locator('dialog[open]').waitFor({ state: 'hidden' });
    check(await inDrawer(), 'inner dialog closed drawer');
    await press('Escape');
    check(await button('Servers').evaluate(node => node === document.activeElement), 'focus return');
    await page.locator('.xterm-helper-textarea').focus();
    await page.keyboard.type('echo visible');
    await press('Enter');
    await page.locator('.xterm-rows').getByText(/echo visible/).first().waitFor();
    await button('Servers').click();
    await page.setViewportSize({ width: 1023, height: 768 });
    check(await inDrawer() && await page.locator('[inert]').count() === 2, 'drawer at 1023');
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.locator('[inert]').first().waitFor({ state: 'detached' });
    await page.setViewportSize({ width: 390, height: 844 });
    await button('Servers').click();
    await drawer.getByRole('button', { name: /^box-agent-computer-use/ }).click();
    await page.locator('.activity.idle').nth(1).waitFor();
    const measure = async () => page.evaluate(() => ({
      states: [...document.querySelectorAll('.activity')].map(node => [node.textContent, node.offsetWidth]),
      overflow: Math.max(...[...document.querySelectorAll('.topbar,.tile-head,.resource')].map(node => node.scrollWidth - node.clientWidth)),
    }));
    for (const [width, height] of [[1440, 900], [1280, 720], [1024, 768], [390, 844]]) {
      await page.setViewportSize({ width, height });
      const layout = await measure();
      check(layout.states.length === 2 && layout.states.every(([, w]) => w > 0) && !layout.overflow, JSON.stringify(layout));
      sizes.push({ width, ...layout });
    }
    await button('Multi-control').click();
    const dialog = page.getByRole('dialog');
    const input = dialog.getByPlaceholder(/LIVE PTY/);
    await dialog.getByRole('checkbox').first().check();
    await input.fill('confirm');
    await press('Enter');
    await button('Input required (1)').click();
    await dialog.getByText('Y', { exact: true }).click();
    await dialog.getByText('Selected 0').waitFor();
    await page.locator('.activity.idle').nth(1).waitFor();
    check(await dialog.getByText('Y', { exact: true }).isDisabled(), 'stale reply');
    await dialog.getByRole('checkbox').first().check();
    await input.fill('sudo');
    await button('SEND').click();
    await button('All (2)').click();
    await button('Mirror keystrokes').click();
    check(await input.isDisabled() && await button('SEND').isDisabled() &&
      await dialog.getByText('Y', { exact: true }).isDisabled(), 'sensitive controls');
    await press('Escape');
    const prompt = await measure();
    check(prompt.states[0][0] === 'Input required' && prompt.states[0][1] > 0 && !prompt.overflow, 'prompt layout');
    await page.locator('.xterm-helper-textarea').first().focus();
    await page.keyboard.type('AUDIT_FIXTURE');
    await press('Enter');
    await page.locator('.activity.running').waitFor();
    const running = await measure();
    check(running.states[0][1] > 0 && !running.overflow, 'running layout');
    await page.locator('.activity.idle').nth(1).waitFor();
    check(!(await page.locator('.xterm-rows').nth(1).innerText()).includes('AUDIT_FIXTURE'), 'mirrored secret');
    const originalShells = await page.locator('.xterm').elementHandles();
    await button('Settings').click();
    await button('한국어').click();
    await press('Escape');
    for (const shell of originalShells) check(await shell.evaluate(node => node.isConnected), 'language remounted terminals');
    await page.locator('.resource').first().click();
    await press('Escape');
    check(await page.locator('.resource').first().evaluate(node => node === document.activeElement), 'metrics focus');
    await page.reload();
    await button('설정').waitFor();
    await page.addInitScript(() => {
      const get = Storage.prototype.getItem;
      Storage.prototype.getItem = function (key) {
        if (!window.allowReads) throw new DOMException('Blocked', 'SecurityError');
        return get.call(this, key);
      };
    });
    await page.reload();
    await page.getByRole('alert').waitFor();
    await button('한국어').click();
    await page.evaluate(() => { window.allowReads = true; });
    await button('다시 시도').click();
    await button('설정').waitFor();
    check(!errors.length, errors.join(', '));
    return { bundle, sizes, disconnectedWidth, prompt, running, errors };
  } finally {
    await context.close();
  }
}
