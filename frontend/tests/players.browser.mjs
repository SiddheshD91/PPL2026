import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { loadEnv } from 'vite';

const frontendRoot = fileURLToPath(new URL('../', import.meta.url));
const apiURL = loadEnv('development', frontendRoot, 'VITE_').VITE_SUPABASE_URL;
const baseURL = process.env.PPL_TEST_URL || 'http://127.0.0.1:5174';
const user = {
  id: '30000000-0000-4000-8000-000000000001',
  email: 'mock-admin@example.test',
  aud: 'authenticated',
  role: 'authenticated',
  app_metadata: {},
  user_metadata: {},
  created_at: '2026-12-24T00:00:00Z',
};
const expiry = Math.floor(Date.now() / 1000) + 3600;
const token = `${Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url')}.${Buffer.from(JSON.stringify({ sub: user.id, aud: 'authenticated', role: 'authenticated', exp: expiry })).toString('base64url')}.mock`;
const browser = await chromium.launch({
  channel: process.env.PPL_BROWSER_CHANNEL || 'msedge',
  headless: true,
});

const playerId = (index) => `10000000-0000-4000-8000-${String(index).padStart(12, '0')}`;
const makePlayers = () =>
  Array.from({ length: 14 }, (_, index) => ({
    id: playerId(index + 1),
    name:
      index === 0
        ? 'Duplicate Player'
        : index === 1
          ? '  DUPLICATE   PLAYER '
          : `Player ${index + 1}`,
    dob: index < 2 ? '1990-01-01' : '1991-01-01',
    age: 35,
    tshirt_size: 40,
    photo_url: '',
    created_at: new Date(Date.UTC(2026, 11, 24, 0, index)).toISOString(),
  }));
const makeCategories = (legacy = false) => [
  {
    id: '20000000-0000-4000-8000-000000000001',
    name: 'A1 Batsman',
    player_ids: [playerId(1)],
    created_at: '2026-12-24T00:00:00Z',
  },
  {
    id: '20000000-0000-4000-8000-000000000002',
    name: 'A2 Batsman',
    player_ids: [legacy ? playerId(1) : playerId(2)],
    created_at: '2026-12-24T00:00:00Z',
  },
];

const setup = async (legacy = false) => {
  const context = await browser.newContext({ viewport: { width: 1100, height: 800 } });
  const sessionKey = `sb-${new URL(apiURL).hostname.split('.')[0]}-auth-token`;
  await context.addInitScript(
    ({ key, session }) => localStorage.setItem(key, JSON.stringify(session)),
    {
      key: sessionKey,
      session: {
        access_token: token,
        refresh_token: 'mock-refresh',
        expires_at: expiry,
        expires_in: 3600,
        token_type: 'bearer',
        user,
      },
    },
  );
  const state = {
    players: makePlayers(),
    categories: makeCategories(legacy),
    deletes: [],
    patches: 0,
  };
  await context.route(`${apiURL}/**`, async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const headers = { 'access-control-allow-origin': '*', 'content-type': 'application/json' };
    if (url.pathname === '/auth/v1/user')
      return route.fulfill({ status: 200, headers, body: JSON.stringify(user) });
    if (url.pathname === '/rest/v1/players' && request.method() === 'GET') {
      const filter = url.searchParams.get('id');
      const data = filter?.startsWith('in.')
        ? state.players.filter((player) => filter.includes(player.id))
        : state.players;
      return route.fulfill({ status: 200, headers, body: JSON.stringify(data) });
    }
    if (url.pathname === '/rest/v1/categories') {
      const id = url.searchParams.get('id')?.replace('eq.', '');
      if (request.method() === 'GET')
        return route.fulfill({
          status: 200,
          headers,
          body: JSON.stringify(
            id ? state.categories.filter((category) => category.id === id) : state.categories,
          ),
        });
      if (request.method() === 'PATCH') {
        state.patches++;
        const category = state.categories.find((entry) => entry.id === id);
        category.player_ids = request.postDataJSON().player_ids;
        return route.fulfill({ status: 200, headers, body: JSON.stringify(category) });
      }
    }
    if (url.pathname === '/rest/v1/rpc/delete_player_registration') {
      const id = request.postDataJSON().p_player_id;
      state.deletes.push(id);
      state.players = state.players.filter((player) => player.id !== id);
      for (const category of state.categories)
        category.player_ids = category.player_ids.filter((player) => player !== id);
      return route.fulfill({ status: 204, headers });
    }
    throw new Error(`Unexpected mocked API request: ${request.method()} ${url.pathname}`);
  });
  const page = await context.newPage();
  return { context, page, state };
};

try {
  {
    const { context, page, state } = await setup(true);
    await page.goto(`${baseURL}/admin/players`);
    await page.getByRole('heading', { name: 'All players', exact: true }).waitFor();
    await page.waitForFunction(() => document.querySelectorAll('article').length === 12);
    await page.getByRole('button', { name: 'Next', exact: true }).click();
    await page.waitForFunction(() => document.querySelectorAll('article').length === 2);
    await page.getByRole('checkbox', { name: 'Duplicates only' }).check();
    await page.getByText('Multiple categories: choose one to keep').waitFor();
    assert.equal(await page.locator('article').count(), 2);
    const duplicate = page
      .locator('article')
      .filter({ has: page.locator(`a[href="/admin/players/${playerId(2)}/edit"]`) });
    page.on('dialog', async (dialog) => {
      assert.ok(dialog.message().includes(playerId(2)));
      await dialog.accept();
    });
    await duplicate.getByRole('button', { name: 'Delete player', exact: true }).click();
    await page.getByText('No duplicate registrations match this search', { exact: true }).waitFor();
    assert.deepEqual(state.deletes, [playerId(2)]);
    await page.getByRole('checkbox', { name: 'Duplicates only' }).uncheck();
    await page.getByRole('searchbox').fill(playerId(1));
    await page.waitForFunction(() => document.querySelectorAll('article').length === 1);
    assert.equal(state.players.length, 13);
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('link', { name: 'Download names (CSV)', exact: true }).click(),
    ]);
    assert.equal(download.suggestedFilename(), 'PPL-2027-registered-players.csv');
    const stream = await download.createReadStream();
    const chunks = [];
    for await (const chunk of stream) chunks.push(chunk);
    const csv = Buffer.concat(chunks).toString('utf8');
    assert.ok(csv.startsWith('\uFEFFName\r\n'));
    assert.equal(
      csv.trim().split('\r\n').length,
      14,
      'Export must include all 13 players despite the active one-player search',
    );
    assert.ok(!csv.includes('1990-01-01'), 'Names-only export must not include DOBs');
    console.log('PASS: all-players pagination, duplicate filter, deletion and ID search');
    console.log('PASS: download all player names while search is filtered');
    await context.close();
  }
  for (const scenario of ['add-unassigned', 'late-assignment']) {
    const { context, page, state } = await setup();
    const category = state.categories[0];
    await page.goto(`${baseURL}/admin/categories/${category.id}`);
    await page.getByRole('button', { name: 'Add player to slot 2', exact: true }).click();
    const dialog = page.getByRole('dialog');
    const search = dialog.getByRole('searchbox');
    await search.fill('DUPLICATE');
    await dialog.getByText('No matching unassigned players', { exact: true }).waitFor();
    await search.fill('Player 3');
    const add = dialog.getByRole('button', { name: 'Add Player 3 to A1 Batsman', exact: true });
    await add.waitFor();
    if (scenario === 'late-assignment') state.categories[1].player_ids.push(playerId(3));
    await add.click();
    if (scenario === 'late-assignment') {
      await dialog.getByRole('alert').waitFor();
      assert.match(await dialog.getByRole('alert').textContent(), /already assigned to A2 Batsman/);
      assert.equal(state.patches, 0);
    } else {
      await page.getByText('2/8 players', { exact: true }).waitFor();
      assert.equal(await page.getByRole('dialog').count(), 0);
      assert.equal(state.patches, 1);
      assert.deepEqual(state.categories[0].player_ids, [playerId(1), playerId(3)]);
    }
    console.log(`PASS: category popup ${scenario}`);
    await context.close();
  }
} finally {
  await browser.close();
}
