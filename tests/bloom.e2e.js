/* Bloom end-to-end checks.
   Run from the project folder:  python3 -m http.server 8123  (in one terminal)
                                 node tests/bloom.e2e.js        (in another; needs the playwright package)
   Each check prints PASS or FAIL. The process exits with code 1 if anything fails. */
const { chromium } = require('playwright');
const URL = process.env.BLOOM_URL || 'http://localhost:8123/index.html';
const KEY = 'bloom-planner-v1';
let fails = 0, passes = 0;
function check(name, ok, extra) {
  if (ok) { passes++; console.log('PASS  ' + name); }
  else { fails++; console.log('FAIL  ' + name + (extra !== undefined ? '  -> ' + JSON.stringify(extra) : '')); }
}
const wait = (p, ms) => p.waitForTimeout(ms);

async function fresh(browser, opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, ...opts });
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', e => page.errors.push(e.message));
  return page;
}
async function enter(page) {
  await page.goto(URL);
  await page.waitForSelector('#enterBtn', { state: 'visible', timeout: 8000 });
  await page.click('#enterBtn');
  await wait(page, 900);
}
async function state(page) { return page.evaluate(k => JSON.parse(localStorage.getItem(k) || 'null'), KEY); }
async function storageDump(page) { return page.evaluate(() => JSON.stringify(Object.keys(localStorage).sort().map(k => [k, localStorage.getItem(k)]))); }
/* writes a real saved state and reloads, skipping the welcome screen */
async function seed(page, build) {
  await page.evaluate(([k, src]) => {
    const pad = n => String(n).padStart(2, '0');
    const d = new Date(), today = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
    const iso = off => new Date(today + off * 864e5).toISOString().slice(0, 10);
    const s = (new Function('iso', 'return (' + src + ')(iso)'))(iso);
    localStorage.setItem(k, JSON.stringify(s));
    localStorage.setItem('bloom-tour', 'done');
    sessionStorage.setItem('bloom-splash', '1');
    sessionStorage.removeItem('bloom-demo');
  }, [KEY, build.toString()]);
  await page.goto(URL + '#today');
  await page.reload();
  await wait(page, 900);
}
const AM = [{ id: 'a1', name: 'Cleanser' }, { id: 'a2', name: 'Moisturiser' }, { id: 'a3', name: 'SPF' }];
const PM = [{ id: 'p1', name: 'Cleanser' }, { id: 'p2', name: 'Moisturiser' }];

(async () => {
  const browser = await chromium.launch();

  /* 1. brand-new visitor and the first-time journey */
  {
    const p = await fresh(browser);
    await p.goto(URL);
    await p.waitForSelector('#enterBtn', { state: 'visible', timeout: 8000 });
    check('welcome shows Enter the Garden', (await p.innerText('#enterBtn')) === 'Enter the Garden');
    check('welcome shows Try the demo', (await p.innerText('#demoBtn')) === 'Try the demo');
    check('welcome explains Bloom', /12 weeks/.test(await p.innerText('#splashIntro')));
    const domText = await p.evaluate(() => document.body.innerText);
    check('new visitor DOM has no completion or full-bloom text', !/full bloom|12 weeks are complete|finished all 12|Start a new 12 weeks/i.test(domText));
    await p.click('#enterBtn'); await wait(p, 1200);
    check('Enter opens the how-it-works step', /Welcome to Bloom/.test(await p.innerText('#tourH')));
    check('how-it-works lists the 3 steps', (await p.locator('.tour-how li').count()) === 3);
    await p.click('#tourNext'); await wait(p, 300);
    check('routine builder opens', /Create your routine/.test(await p.innerText('#tourH')));
    await p.click('#optA [data-tsug="a"][data-n="Toner"]');
    await p.fill('form[data-w="p"] input', 'Lip balm'); await p.press('form[data-w="p"] input', 'Enter');
    await p.fill('#optA .tour-edit input >> nth=0', 'Gentle cleanser'); await p.keyboard.press('Tab');
    await p.click('#optA [data-mv="1"] >> nth=0');
    await p.click('#optA [data-rm] >> nth=2');
    const amNames = await p.$$eval('#optA .tour-edit input', e => e.map(x => x.value));
    check('builder: suggestion, rename, reorder, delete', JSON.stringify(amNames) === JSON.stringify(['Moisturiser', 'Gentle cleanser', 'Toner']), amNames);
    await p.reload(); await p.waitForSelector('#tourH', { timeout: 6000 });
    check('setup progress survives refresh', (await p.$$eval('#optA .tour-edit input', e => e.map(x => x.value))).join() === amNames.join());
    await p.click('#tourNext'); await wait(p, 300);
    check('review step shows both routines', (await p.locator('.tour-sum li').count()) === 3 + 3);
    await p.dblclick('#tourPlant'); await p.click('#tourPlant', { force: true }).catch(() => {});
    await wait(p, 1700);
    let s = await state(p);
    const todayIso = await p.evaluate(() => { const d = new Date(), z = n => String(n).padStart(2, '0'); return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()); });
    check('plant sets local start date', s.start === todayIso, s.start);
    check('plant creates exactly one routine version', s.ver.length === 1 && s.ver[0].am.length === 3 && s.ver[0].pm.length === 3);
    check('plant starts with empty progress', Object.keys(s.log).length === 0);
    await p.click('#tourGo'); await wait(p, 700);
    check('dashboard: no onboarding or finish card when active', (await p.locator('#onboard h2').count()) === 0 && (await p.locator('#finish h2').count()) === 0);
    check('dashboard: seed stage at start', (await p.innerText('#stageName')) === 'Seed');

    /* 2. daily tracker: tick, untick, no duplicates, persistence */
    const item = '#routines .cl-item[data-w="a"] >> nth=0';
    await p.click(item); await wait(p, 200);
    check('tick updates step state', (await p.getAttribute(item, 'aria-checked')) === 'true');
    check('tick updates daily progress', /^1 of 6 steps/.test(await p.innerText('#dprogT')), await p.innerText('#dprogT'));
    check('first tick makes a sprout', (await p.innerText('#stageName')) === 'Sprout');
    await p.click(item); await wait(p, 200);
    check('untick clears the step', (await p.getAttribute(item, 'aria-checked')) === 'false' && /^0 of 6/.test(await p.innerText('#dprogT')));
    for (let k = 0; k < 4; k++) { await p.click(item); }
    await wait(p, 300);
    s = await state(p);
    const k0 = Object.keys(s.log)[0];
    check('repeated clicks never duplicate a record', s.log[k0] === undefined || (s.log[k0].a.length + s.log[k0].af.length) <= 1, s.log[k0]);
    check('completion stored against today', !s.log[k0] || k0 === todayIso, k0);
    // complete the morning with the flashcards and the checklist together
    await p.click('#fcPass'); await wait(p, 650);
    while (await p.locator('#routines .cl-item[data-w="a"][aria-checked="false"]').count()) { await p.click('#routines .cl-item[data-w="a"][aria-checked="false"] >> nth=0'); await wait(p, 120); }
    check('morning checklist complete', (await p.locator('#routines .cl-item[data-w="a"][aria-checked="true"]').count()) === 3);
    await p.reload(); await wait(p, 900);
    check('progress survives refresh', /^3 of 6 steps/.test(await p.innerText('#dprogT')), await p.innerText('#dprogT'));
    check('no page errors in first-time journey', p.errors.length === 0, p.errors);
    await p.context().close();
  }

  /* 3. evening steps open 4 hours after the morning ones (unless it is evening already) */
  {
    const p = await fresh(browser);
    await p.clock.install({ time: new Date(new Date().setHours(9, 0, 0, 0)) });
    await p.goto(URL);
    await seed(p, iso => ({ v: 1, start: iso(0), am: [{ id: 'a1', name: 'Cleanser' }], pm: [{ id: 'p1', name: 'Moisturiser' }], log: {}, t: 0 }));
    await p.click('#routines .cl-item[data-w="a"]'); await wait(p, 300);
    check('evening checklist locked after morning at 09:00', await p.locator('#routines .cl-item[data-w="p"]').isDisabled());
    await p.clock.fastForward(4 * 36e5 + 2000); await wait(p, 1500);
    check('evening opens after 4 hours', !(await p.locator('#routines .cl-item[data-w="p"]').isDisabled()));
    await p.context().close();
  }

  /* 4. progress maths, missed days, streaks, growth never reversed by a missed day */
  {
    const p = await fresh(browser);
    await p.goto(URL);
    await seed(p, iso => {
      const am = [{ id: 'a1', name: 'C' }, { id: 'a2', name: 'M' }, { id: 'a3', name: 'S' }], pm = [{ id: 'p1', name: 'C' }, { id: 'p2', name: 'M' }];
      const log = {};
      for (let i = 0; i < 10; i++) if (i !== 4) log[iso(-10 + i)] = { a: ['a1', 'a2', 'a3'], p: ['p1', 'p2'], af: [], pf: [], at: 0 };
      log[iso(5)] = { a: ['a1'], p: [], af: [], pf: [], at: 0 }; // a future record must never count
      return { v: 1, start: iso(-10), am, pm, log, t: 0 };
    });
    check('expected steps = 84 x 5 = 420', /of 420 steps/.test(await p.innerText('#stPct')), await p.innerText('#stPct'));
    check('completed steps = 9 days x 5 = 45 (future ignored)', /45 of 420/.test(await p.innerText('#stPct')), await p.innerText('#stPct'));
    check('percentage = 45/420 = 11%', /^11%/.test(await p.innerText('#stPct')));
    check('stage at 11% is Growing', (await p.innerText('#stageName')) === 'Growing');
    check('streak counts back from yesterday (5 days)', (await p.innerText('#streakN')) === '5');
    await p.click('#tab-weeks'); await wait(p, 600);
    const miss = await p.$('.day[data-i="4"]');
    check('missed day shown as missed', /missed/.test(await miss.getAttribute('aria-label')));
    check('future days disabled', await p.locator('.day[data-i="15"]').isDisabled());
    check('today marked', (await p.locator('.day.today').count()) === 1);
    await miss.click(); await wait(p, 300);
    check('missed day detail is gentle', /kept what it had grown/.test(await p.innerText('#dayDetail')));
    await p.click('#dayDetail [data-fix="a"][data-v="p"] >> nth=0'); await wait(p, 300);
    check('historical edit counts', /46 of 420/.test(await p.innerText('#ovT')), await p.innerText('#ovT'));
    await p.click('#dayDetail [data-fix="a"][data-v="p"] >> nth=0'); await wait(p, 300);
    check('historical edit can be cleared', /45 of 420/.test(await p.innerText('#ovT')));
    check('milestones list 6 stages', (await p.locator('.miles li').count()) === 6);
    await p.context().close();
  }

  /* 5. editing the routine midway keeps history accurate */
  {
    const p = await fresh(browser);
    await p.goto(URL);
    await seed(p, iso => {
      const am = [{ id: 'a1', name: 'C' }, { id: 'a2', name: 'M' }, { id: 'a3', name: 'S' }], pm = [{ id: 'p1', name: 'C' }, { id: 'p2', name: 'M' }];
      const log = {};
      for (let i = 0; i < 14; i++) log[iso(-14 + i)] = { a: ['a1', 'a2', 'a3'], p: ['p1', 'p2'], af: [], pf: [], at: 0 };
      return { v: 1, start: iso(-14), am, pm, log, t: 0 };
    });
    await p.click('#tab-routine'); await wait(p, 400);
    await p.fill('#add-a', 'Eye cream'); await p.press('#add-a', 'Enter'); await wait(p, 200);
    check('edits wait for review', (await p.locator('.rv-card').count()) === 1 && ((await state(p)).ver || [0]).length === 1 && (await state(p)).am.length === 3);
    check('review lists the change', /add .Eye cream/.test(await p.innerText('.rv-card')));
    await p.click('#rvSave'); await wait(p, 300);
    const s = await state(p);
    check('a new version starts today', s.ver.length === 2 && s.ver[1].am.length === 4 && s.ver[0].am.length === 3);
    await p.click('#tab-weeks'); await wait(p, 500);
    check('earlier days stay complete', (await p.locator('.day.full').count()) === 14);
    check('expected = 14x5 + 70x6 = 490', /of 490 steps/.test(await p.innerText('#ovT')), await p.innerText('#ovT'));
    await p.click('.day[data-i="3"]'); await wait(p, 300);
    check('old day shows the routine it had', /routine you had then \(5 steps\)/.test(await p.innerText('#dayDetail')));
    await p.click('#tab-routine'); await wait(p, 300);
    await p.click('#v-routine [data-rm="a"] >> nth=0'); await p.click('#rvDiscard'); await wait(p, 200);
    check('discard leaves routine unchanged', (await state(p)).am.length === 4);
    await p.context().close();
  }

  /* 6. growth stages from real progress */
  {
    const p = await fresh(browser);
    await p.goto(URL);
    const expect = [[0, 'Seed'], [1, 'Sprout'], [10, 'Growing'], [27, 'Budding'], [50, 'Blooming'], [74, 'Full Bloom']];
    for (const [days, name] of expect) {
      await seed(p, new Function('iso', 'const log = {}; for (let i = 0; i < ' + days + '; i++) log[iso(-83 + i)] = { a: ["a1"], p: ["p1"], af: [], pf: [], at: 0 }; return { v: 1, start: iso(-83), am: [{ id: "a1", name: "C" }], pm: [{ id: "p1", name: "M" }], log, t: 0 };'));
      check('stage with ' + days + ' full days is ' + name, (await p.innerText('#stageName')) === name, await p.innerText('#stageName'));
    }
    await p.context().close();
  }

  /* 7. completed journey and starting again */
  {
    const p = await fresh(browser);
    await p.goto(URL);
    await seed(p, iso => { const log = {}; for (let i = 0; i < 84; i++) log[iso(-85 + i)] = { a: ['a1'], p: ['p1'], af: [], pf: [], at: 0 }; return { v: 1, start: iso(-85), am: [{ id: 'a1', name: 'C' }], pm: [{ id: 'p1', name: 'M' }], log, t: 0 }; });
    check('completion celebration', /full bloom/i.test(await p.innerText('#finishH')));
    check('completion: no onboarding', (await p.locator('#onboard h2').count()) === 0);
    check('progress never exceeds 100%', /^100%/.test(await p.innerText('#stPct')));
    await p.click('#finNew'); check('new journey asks first', (await p.locator('#finYes').count()) === 1 && Object.keys((await state(p)).log).length === 84);
    await p.click('#finYes'); await wait(p, 400);
    const s = await state(p);
    check('new journey resets cleanly', Object.keys(s.log).length === 0 && (await p.innerText('#stageName')) === 'Seed' && (await p.locator('#finish h2').count()) === 0);
    await seed(p, iso => { return { v: 1, start: iso(-90), am: [{ id: 'a1', name: 'C' }], pm: [], log: {}, t: 0 }; });
    check('journey over with no progress is honest', /complete/.test(await p.innerText('#finishH')) && !/full bloom/i.test(await p.innerText('#finishH')));
    await p.context().close();
  }

  /* 8. demo mode is interactive and never saves */
  for (const existing of [false, true]) {
    const p = await fresh(browser);
    await p.goto(URL);
    if (existing) {
      await seed(p, iso => ({ v: 1, start: iso(-3), am: [{ id: 'a1', name: 'Mine' }], pm: [], log: { [iso(-1)]: { a: ['a1'], p: [], af: [], pf: [], at: 0 } }, t: 5 }));
      await p.evaluate(() => { sessionStorage.removeItem('bloom-splash'); });
    }
    const before = await storageDump(p);
    await p.goto(URL); await p.waitForSelector('#demoBtn', { state: 'visible', timeout: 8000 });
    await p.click('#demoBtn'); await wait(p, 1000);
    const who = existing ? 'existing user: ' : 'visitor: ';
    check(who + 'demo bar visible', await p.isVisible('#demoBar') && /won.t be saved/.test(await p.innerText('#demoBar')));
    check(who + 'demo has example routine', /Gentle cleanser/.test(await p.innerText('#routines')));
    check(who + 'demo has history (budding)', /Budding|Growing|Blooming/.test(await p.innerText('#stageName')), await p.innerText('#stageName'));
    const n = await p.locator('#routines .cl-item').count();
    for (let k = 0; k < n; k++) { await p.click('#routines .cl-item[aria-checked="false"] >> nth=0'); await wait(p, 80); }
    await wait(p, 400);
    check(who + 'demo ticks update progress', /^6 of 6/.test(await p.innerText('#dprogT')), await p.innerText('#dprogT'));
    check(who + 'demo nudge after a completed day', await p.isVisible('#demoCta') && /grow your own/.test(await p.innerText('#demoCta')));
    await p.click('#routines .cl-item >> nth=0'); await wait(p, 200);
    check(who + 'demo untick works', /^5 of 6/.test(await p.innerText('#dprogT')));
    await p.click('#tab-weeks'); await wait(p, 500);
    check(who + 'demo calendar has all states', (await p.locator('.day.full').count()) > 5 && (await p.locator('.day.some').count()) > 3 && (await p.locator('.day:not(.future)[aria-label*="missed"]').count()) > 1);
    await p.click('.day[data-i="5"]'); await wait(p, 200);
    check(who + 'demo old day shows earlier routine', /routine you had then/.test(await p.innerText('#dayDetail')));
    await p.click('#tab-routine'); await wait(p, 300);
    await p.click('#v-routine [data-sug="p"][data-n="Toner"]'); await p.click('#rvSave'); await wait(p, 200);
    check(who + 'demo routine edit works', /Toner/.test(await p.innerText('#v-routine')) && (await p.locator('#acct').count()) === 0);
    await p.click('#dmView'); await wait(p, 600);
    check(who + 'demo full-bloom preview', /full bloom/i.test(await p.innerText('#finishH')));
    check(who + 'nothing saved during demo', (await storageDump(p)) === before);
    await p.reload(); await wait(p, 1000);
    check(who + 'refresh keeps demo but resets it', await p.isVisible('#demoBar') && /^0 of 6/.test(await p.innerText('#dprogT')), await p.innerText('#dprogT'));
    await p.click('#routines .cl-item >> nth=0'); await wait(p, 150);
    await p.click('#dmExit'); await wait(p, 200);
    check(who + 'exit asks because of changes', (await p.locator('#dmLeave').count()) === 1);
    await p.click('#dmLeave'); await wait(p, 600);
    check(who + 'exit returns to welcome', await p.isVisible('#enterBtn'));
    check(who + 'real data unchanged after demo', (await storageDump(p)) === before);
    await p.click('#enterBtn'); await wait(p, 1200);
    if (existing) check(who + 'own garden back after demo', (await p.innerText('#routines')).includes('Mine'));
    else check(who + 'setup starts after leaving demo', /Welcome to Bloom/.test(await p.innerText('#tourH')));
    check(who + 'no page errors in demo', p.errors.length === 0, p.errors);
    await p.context().close();
  }

  /* 9. dates in other time zones are stored against the local day */
  for (const tz of ['Pacific/Auckland', 'America/Los_Angeles']) {
    const p = await fresh(browser, { timezoneId: tz });
    await p.goto(URL);
    await seed(p, iso => ({ v: 1, start: iso(0), am: [{ id: 'a1', name: 'C' }], pm: [], log: {}, t: 0 }));
    await p.click('#routines .cl-item'); await wait(p, 200);
    const s = await state(p);
    const local = await p.evaluate(() => { const d = new Date(), z = n => String(n).padStart(2, '0'); return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()); });
    check('time zone ' + tz + ': stored on the local date', Object.keys(s.log)[0] === local, [Object.keys(s.log), local]);
    await p.context().close();
  }

  /* 10. keyboard and layout */
  {
    const p = await fresh(browser);
    await p.goto(URL);
    await seed(p, iso => ({ v: 1, start: iso(-2), am: [{ id: 'a1', name: 'C' }], pm: [{ id: 'p1', name: 'M' }], log: {}, t: 0 }));
    await p.focus('#routines .cl-item'); await p.keyboard.press('Space'); await wait(p, 200);
    check('keyboard toggles a step', (await p.getAttribute('#routines .cl-item', 'aria-checked')) === 'true');
    for (const [w, h] of [[320, 640], [390, 844], [820, 1180], [1280, 800]]) {
      await p.setViewportSize({ width: w, height: h });
      let over = false;
      for (const v of ['today', 'weeks', 'routine']) { await p.evaluate(v => { location.hash = '#' + v; }, v); await wait(p, 350); over = over || await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1); }
      check('no sideways scroll at ' + w + 'px', !over);
    }
    await p.context().close();
  }

  await browser.close();
  console.log('\n' + passes + ' passed, ' + fails + ' failed');
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
