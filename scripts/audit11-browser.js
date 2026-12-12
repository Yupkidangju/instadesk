// 로컬 미리보기에서 playwright-cli run-code --filename scripts/audit11-browser.js로 실행한다.
async preview => {
  const url = new URL(preview.url());
  if (url.hostname !== '127.0.0.1') throw new Error('Use a local preview');
  const context = await preview.context().browser().newContext({
    locale: 'en-US', viewport: { width: 1440, height: 900 },
  });
  try {
    const page = await context.newPage();
    page.setDefaultTimeout(5000);
    const button = name => page.getByRole('button', { name, exact: true });
    const dialog = page.getByRole('dialog');
    const results = [];
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    for (const mode of ['manual', 'shared', 'filter']) {
      await page.goto(url.href);
      await button('Try demo').click();
      await button('Demo / box-swiss-web-01').click();
      await page.locator('aside').getByRole('button', { name: /^box-agent-computer-use/ }).click();
      await page.locator('.activity.idle').nth(1).waitFor();
      await button('Multi-control').click();
      await button('All (2)').click();
      await dialog.getByRole('textbox').fill('confirm');
      await button('SEND').click();
      await page.locator('.activity.prompt').nth(1).waitFor();
      if (mode !== 'manual') await button('Input required (2)').click();
      if (mode === 'shared') {
        await dialog.getByRole('button', { name: 'N', exact: true }).click();
        await page.keyboard.press('Escape');
      } else {
        await button('Mirror keystrokes').click();
        await page.keyboard.press('Escape');
        await page.locator('.xterm-helper-textarea').first().focus();
        await page.keyboard.type('n');
        await page.waitForTimeout(130);
        await page.keyboard.press('Enter');
      }
      await page.waitForTimeout(600);
      const states = await page.locator('.activity').allTextContents();
      const output = await page.locator('.xterm-rows').allInnerTexts();
      const mirrored = await page.locator('header').getByText(/Stop mirroring/).isVisible();
      results.push({ mode, states, mirrored, output: output.map(text => text.trim().slice(-112)) });
      if (states.length !== 2 || states.some(state => state !== 'Idle') || output.length !== 2 ||
          output.some(text => !text.includes('Aborted.') || !text.includes('Completed (n).') ||
            text.includes('Continuing operation') || text.includes('Completed (nn)')) ||
          mirrored !== (mode === 'manual')) {
        throw new Error(JSON.stringify(results));
      }
    }
    if (errors.length) throw new Error(errors.join(', '));
    return { bundle: await page.locator('script[type=module]').getAttribute('src'), results };
  } finally {
    await context.close();
  }
}
