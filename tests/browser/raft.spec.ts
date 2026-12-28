import {expect, test, type Page} from '@playwright/test';

const lesson = 'learn/distributed-systems/consensus-with-raft/';

test('the flow player steps by keyboard and stops at the end', async ({page}) => {
  await page.goto(lesson);
  const player = page.getByRole('figure', {name: 'One write, from request to commit'});
  const back = player.getByRole('button', {name: 'Back'});
  const next = player.getByRole('button', {name: 'Next'});
  await expect(back).toBeDisabled();
  await next.focus();
  for (let step = 2; step <= 6; step += 1) {
    await page.keyboard.press('Enter');
    await expect(player.getByRole('img', {name: `Step ${step}:`})).toBeVisible();
  }
  await expect(next).toBeDisabled();
  await expect(player.getByRole('button', {name: 'Play again'})).toBeVisible();
});

test.describe('simulator', () => {
  test.use({contextOptions: {reducedMotion: 'reduce'}});

  const open = async (page: Page) => {
    await page.goto(lesson);
    await page.locator('#try-to-break-it').scrollIntoViewIfNeeded();
    const simulator = page.getByRole('figure', {name: 'Raft simulator'});
    const rows = simulator.getByRole('list', {name: 'Servers'}).getByRole('listitem');
    const row = (name: string) => rows.filter({hasText: new RegExp(`^${name} `)});
    const until = async (text: RegExp) => {
      for (let i = 0; i < 12; i += 1) {
        await simulator.getByRole('button', {name: 'Next event'}).click();
        if (text.test((await simulator.getByRole('log').getByRole('listitem').first().textContent()) ?? '')) return;
      }
      throw new Error(`No event matching ${text}`);
    };
    const leader = async () => {
      const text = (await rows
        .filter({hasText: / leader, term/})
        .first()
        .textContent())!;
      return text.slice(0, 2);
    };
    return {simulator, row, until, leader};
  };

  test('experiment 1: a committed write survives the loss of the leader', async ({page}) => {
    const {simulator, row, until, leader} = await open(page);
    await until(/becomes leader/);
    const old = await leader();
    await simulator.getByRole('button', {name: `Write to ${old}`}).click();
    await until(/commits it/);
    await simulator.getByRole('button', {name: `Crash ${old}`}).click();
    await until(/becomes leader/);
    const now = await leader();
    expect(now).not.toBe(old);
    await expect(row(now)).toContainText('x=1');
  });

  test('experiment 3: after a split heals, only the majority’s write is left', async ({page}) => {
    const {simulator, row, until, leader} = await open(page);
    await until(/becomes leader/);
    const old = await leader();
    await simulator.getByRole('button', {name: 'Cut the leader off'}).click();
    await simulator.getByRole('button', {name: `Write to ${old}`}).click();
    await until(/becomes leader/);
    await expect(row(old)).toContainText('leader (out of date)');
    const now = await leader();
    await simulator.getByRole('button', {name: `Write to ${now}`}).click();
    await until(/commits it/);
    await expect(row(old)).toContainText('x=1 t1 not known to be committed');
    await simulator.getByRole('button', {name: 'Heal the network'}).click();
    await until(/never committed/);
    await expect(row(old)).toContainText('x=2 t2');
    await expect(row(old)).not.toContainText('x=1');
  });

  test('says when no majority is left', async ({page}) => {
    const {simulator} = await open(page);
    await expect(simulator).toContainText('so writes can commit');
    for (const name of ['S1', 'S2', 'S3']) await simulator.getByRole('button', {name: `Crash ${name}`}).click();
    await expect(simulator).toContainText('so nothing can commit');
  });
});

test('the quiz explains a wrong answer and a right one', async ({page}) => {
  await page.goto(lesson);
  const quiz = page.locator('form').first();
  await quiz.getByLabel('Write on both sides').check();
  await quiz.getByRole('button', {name: 'Check answer'}).click();
  await expect(quiz.getByRole('status')).toContainText('Not quite.');
  await quiz.getByLabel('Write only through the group of three').check();
  await quiz.getByRole('button', {name: 'Check answer'}).click();
  await expect(quiz.getByRole('status')).toContainText('Correct.');
});

test('search finds the lesson and opens it', async ({page}) => {
  await page.goto('');
  await page.getByRole('button', {name: 'Search'}).click();
  await page
    .getByRole('dialog')
    .getByRole('searchbox')
    .or(page.getByRole('dialog').getByRole('textbox'))
    .fill('election timeout');
  await page.getByRole('dialog').getByRole('link', {name: /Raft/}).first().click();
  await expect(page).toHaveURL(/consensus-with-raft/);
  await expect(page.getByRole('heading', {level: 1})).toHaveText('Consensus with Raft');
});

test.describe('without JavaScript', () => {
  test.use({javaScriptEnabled: false});

  test('the steps, the simulator text and the quiz answers can all be read', async ({page}) => {
    await page.goto(lesson);
    const open = async (summary: string | RegExp) => page.locator('summary', {hasText: summary}).first().click();
    await open(/Read all 6 steps/);
    await expect(page.getByText('The old leader returns and steps aside.', {exact: true})).toBeVisible();
    await open('Read what the simulator shows');
    await expect(page.getByText('The simulator shows three to five servers')).toBeVisible();
    await open('Show the answer');
    await expect(page.getByText('Three of five is a majority')).toBeVisible();
  });
});
