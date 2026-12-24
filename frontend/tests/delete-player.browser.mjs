import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { loadEnv } from 'vite';

const frontendRoot = fileURLToPath(new URL('../', import.meta.url));
const apiURL = loadEnv('development', frontendRoot, 'VITE_').VITE_SUPABASE_URL;
const baseURL = process.env.PPL_TEST_URL || 'http://127.0.0.1:5174';
const playerId = '11111111-1111-4111-8111-111111111111';
const browser = await chromium.launch({
  channel: process.env.PPL_BROWSER_CHANNEL || 'msedge',
  headless: true,
});

try {
  for (const mode of ['cancel', 'success', 'failure']) {
    const context = await browser.newContext({ viewport: { width: 390, height: 650 } });
    const page = await context.newPage();
    let calls = 0;
    let confirmations = 0;
    page.on('dialog', async (dialog) => {
      confirmations++;
      assert.match(dialog.message(), /Permanently delete Duplicate Test Player/);
      assert.ok(dialog.message().includes(playerId));
      if (mode === 'cancel') await dialog.dismiss();
      else await dialog.accept();
    });
    await context.route(`${apiURL}/**`, async (route) => {
      const request = route.request();
      assert.equal(new URL(request.url()).pathname, '/rest/v1/rpc/delete_player_registration');
      assert.equal(request.postDataJSON().p_player_id, playerId);
      calls++;
      const headers = { 'access-control-allow-origin': '*', 'content-type': 'application/json' };
      if (mode === 'failure') {
        await route.fulfill({
          status: 403,
          headers,
          body: JSON.stringify({ code: '42501', message: 'Deletion denied' }),
        });
      } else {
        await route.fulfill({ status: 204, headers });
      }
    });
    await page.goto(baseURL);
    await page.evaluate(async () => {
      await import('/tests/delete-player.fixture.tsx');
    });
    const button = page.getByRole('button', { name: 'Delete player', exact: true });
    await button.waitFor();
    if (mode === 'success') {
      await page.evaluate(() => {
        const button = document.querySelector('#delete-player-test button');
        button.click();
        button.click();
      });
      await page.waitForFunction(() =>
        Boolean(document.querySelector('#delete-player-test').dataset.deletedId),
      );
      assert.equal(
        await page.locator('#delete-player-test').getAttribute('data-deleted-id'),
        playerId,
      );
      assert.equal(calls, 1);
    } else {
      await button.click();
      if (mode === 'failure') {
        await page.getByRole('alert').waitFor();
        assert.match(await page.getByRole('alert').textContent(), /Deletion denied/);
        assert.equal(calls, 1);
      } else assert.equal(calls, 0);
      assert.equal(await page.locator('#delete-player-test').getAttribute('data-deleted-id'), null);
      assert.equal(await button.isEnabled(), true);
    }
    assert.equal(confirmations, 1);
    console.log(`PASS: delete-player ${mode}`);
    await context.close();
  }
} finally {
  await browser.close();
}
