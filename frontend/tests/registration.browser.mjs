import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { loadEnv } from 'vite';

const frontendRoot = fileURLToPath(new URL('../', import.meta.url));
const environment = loadEnv('development', frontendRoot, 'VITE_');
const baseURL = process.env.PPL_TEST_URL || 'http://127.0.0.1:5174';
const apiURL = environment.VITE_SUPABASE_URL;
assert.ok(apiURL, 'Configure frontend/.env before running browser tests');
const browser = await chromium.launch({
  channel: process.env.PPL_BROWSER_CHANNEL || 'msedge',
  headless: true,
});

const scenarios = [
  { name: 'successful registration is visible on a phone', mode: 'success' },
  { name: 'repeat submissions from the same screen are blocked', mode: 'double-submit' },
  { name: 'existing registration is rejected before uploading a photo', mode: 'duplicate' },
  { name: 'database race rejection produces a useful duplicate message', mode: 'race' },
  { name: 'missing database migration fails before any upload', mode: 'missing-migration' },
];

try {
  for (const scenario of scenarios) {
    const context = await browser.newContext({ viewport: { width: 390, height: 650 } });
    const page = await context.newPage();
    const requests = { duplicateChecks: 0, uploads: 0, inserts: 0 };
    const pageErrors = [];
    page.on('pageerror', (error) => pageErrors.push(error.message));
    await context.route(`${apiURL}/**`, async (route) => {
      const request = route.request();
      const path = new URL(request.url()).pathname;
      const headers = { 'access-control-allow-origin': '*', 'content-type': 'application/json' };
      if (request.method() === 'OPTIONS') {
        await route.fulfill({
          status: 204,
          headers: {
            ...headers,
            'access-control-allow-headers': '*',
            'access-control-allow-methods': '*',
          },
        });
      } else if (path === '/rest/v1/rpc/player_registration_exists') {
        requests.duplicateChecks++;
        assert.equal(request.postDataJSON().p_name, 'Guard Test Player');
        assert.equal(request.postDataJSON().p_dob, '2000-01-01');
        if (scenario.mode === 'missing-migration') {
          await route.fulfill({
            status: 404,
            headers,
            body: JSON.stringify({ code: 'PGRST202', message: 'Function not found' }),
          });
        } else {
          await route.fulfill({
            status: 200,
            headers,
            body: JSON.stringify(scenario.mode === 'duplicate'),
          });
        }
      } else if (path.startsWith('/storage/v1/object/player-photos/')) {
        requests.uploads++;
        await route.fulfill({
          status: 200,
          headers,
          body: JSON.stringify({ Id: 'test-photo', Key: path.slice('/storage/v1/object/'.length) }),
        });
      } else if (path === '/rest/v1/players' && request.method() === 'POST') {
        requests.inserts++;
        assert.equal(request.postDataJSON().name, 'Guard Test Player');
        if (scenario.mode === 'race') {
          await route.fulfill({
            status: 409,
            headers,
            body: JSON.stringify({ code: '23505', message: 'Duplicate registration' }),
          });
        } else {
          await route.fulfill({ status: 201, headers, body: '[]' });
        }
      } else {
        throw new Error(`Unexpected Supabase request in test: ${request.method()} ${path}`);
      }
    });

    await page.goto(baseURL);
    await page.locator('#name').fill('  Guard   Test Player  ');
    await page.locator('#tshirtSize').fill('42');
    await page.locator('#dob').fill('2000-01-01');
    const png = await page.evaluate(() => {
      const canvas = document.createElement('canvas');
      canvas.width = 32;
      canvas.height = 32;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#245b3b';
      ctx.fillRect(0, 0, 32, 32);
      return canvas.toDataURL('image/png').split(',')[1];
    });
    await page.locator('#photo').setInputFiles({
      name: 'test-player.png',
      mimeType: 'image/png',
      buffer: Buffer.from(png, 'base64'),
    });
    const submit = page.getByRole('button', { name: 'Register player', exact: true });
    await submit.waitFor({ state: 'visible' });
    await submit.scrollIntoViewIfNeeded();
    assert.ok(
      await page.evaluate(() => window.scrollY > 0),
      'The test must begin from the scrolled-down submit button',
    );

    if (scenario.mode === 'double-submit') {
      await page.evaluate(() => {
        const form = document.querySelector('form');
        form.requestSubmit();
        form.requestSubmit();
      });
    } else {
      await submit.click();
    }

    if (['success', 'double-submit'].includes(scenario.mode)) {
      await page.getByRole('heading', { name: 'Registration successful' }).waitFor();
      await page.waitForFunction(() => document.activeElement?.getAttribute('role') === 'status');
      assert.equal(
        await page.locator('form').count(),
        0,
        'The form must be replaced by the confirmation',
      );
      const heading = await page
        .getByRole('heading', { name: 'Registration successful' })
        .boundingBox();
      assert.ok(
        heading.y >= 0 && heading.y + heading.height <= 650,
        'The confirmation heading must be inside the phone viewport',
      );
      assert.equal(requests.duplicateChecks, 1);
      assert.equal(requests.uploads, 1);
      assert.equal(requests.inserts, 1);
      if (scenario.mode === 'success') {
        const screenshotDirectory = fileURLToPath(new URL('../test-results/', import.meta.url));
        mkdirSync(screenshotDirectory, { recursive: true });
        await page.screenshot({ path: `${screenshotDirectory}/registration-success-mobile.png` });
      }
    } else {
      const message = page.getByRole('alert');
      await message.waitFor();
      const text = await message.textContent();
      assert.match(
        text,
        scenario.mode === 'missing-migration' ? /temporarily unavailable/ : /already registered/,
      );
      assert.equal(await page.getByRole('heading', { name: 'Registration successful' }).count(), 0);
      assert.equal(requests.duplicateChecks, 1);
      assert.equal(requests.uploads, scenario.mode === 'race' ? 1 : 0);
      assert.equal(requests.inserts, scenario.mode === 'race' ? 1 : 0);
    }
    assert.deepEqual(pageErrors, []);
    console.log(`PASS: ${scenario.name}`);
    await context.close();
  }
} finally {
  await browser.close();
}
