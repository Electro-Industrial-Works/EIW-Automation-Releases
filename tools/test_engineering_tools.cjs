'use strict';
// Run node tools/test_engineering_tools.cjs [path-to-engineering-tools] with playwright-core and Chrome.
const {chromium} = require('playwright-core');
const assert = require('node:assert/strict');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const root = path.resolve(process.argv[2] || path.join(__dirname, '..', 'engineering-tools'));
const failures = [];
const counts = {};
function check(id, lang, test, actual, expected) {
  try {
    assert.deepEqual(actual, expected);
    counts[id] = (counts[id] || 0) + 1;
  } catch (e) {
    failures.push({id, lang, test, actual, expected});
  }
}
async function open(page, id, lang) {
  await page.goto(pathToFileURL(path.join(root, id, 'index.html')).href + '?lang=' + lang);
  assert.equal(await page.locator('html').getAttribute('lang'), lang);
}
async function plc(page, lang) {
  await open(page, 'et38', lang);
  for (const type of ['WORD', 'DWORD']) {
    await page.selectOption('#typ', type);
    const wide = type === 'DWORD';
    for (const [input, hex, unsigned] of [
      ['0B10', '0B10', 2832], ['0b10', '0B10', 2832], ['0BCD', '0BCD', 3021],
      ['0bcd', '0BCD', 3021], ['0B', '0B', 11], ['0B_10', '0B10', 2832],
      ['16#0B10', '0B10', 2832], ['0x0B10', '0B10', 2832], ['2#10', '2', 2],
      ['10#10', 'A', 10], ['2#102', null], ['0BZZ', null], ['-1', null],
      [wide ? 'FFFFFFFF' : 'FFFF', wide ? 'FFFFFFFF' : 'FFFF', wide ? 4294967295 : 65535],
      [wide ? '100000000' : '10000', null]
    ]) {
      await page.fill('#val', input);
      const actual = await page.evaluate(() => {
        const tiles = Object.fromEntries(Array.from(document.querySelectorAll('#tiles .tile'),
          el => [el.querySelector('b').textContent, el.querySelector('span').textContent]));
        const invalid = !!document.querySelector('#msg .err');
        return invalid && !Object.keys(tiles).length ? null :
          [tiles.HEX, tiles.UINT ?? tiles.UDINT, tiles.WORD ?? tiles.DWORD];
      });
      const padded = hex && hex.padStart(wide ? 8 : 4, '0');
      check('ET38', lang, type+' '+input, actual, hex ? [padded, String(unsigned), '16#'+padded] : null);
    }
  }
  for (const [type, input, expected] of [
    ['UINT','0b10','0002'], ['INT','-0B10','FFFE'], ['DINT','0B10','00000002'],
    ['DWORD','0B10ABCD','0B10ABCD'], ['UDINT','0x0B10','00000B10'], ['REAL','1','3F800000']
  ]) {
    await page.selectOption('#typ', type);
    await page.fill('#val', input);
    const hex = await page.locator('#tiles').evaluate(el=>el.querySelector('.tile span')?.textContent ?? null);
    check('ET38', lang, type+' '+input, hex, expected);
  }
}
async function fill(page, lang, fields) {
  for (const [name, value] of Object.entries(fields)) {
    const str = String(value);
    await page.fill('#f-'+name, lang==='vi' ? str.replace('.', ',') : str);
  }
}
async function output(page) {
  return page.locator('#results').evaluate(el => {
    const rows = Object.fromEntries(Array.from(el.querySelectorAll('dt'),
      dt => [dt.textContent, dt.nextElementSibling.textContent.trim()]));
    return {rows, warning:el.querySelector('.warn')?.textContent || '', primary:el.querySelector('.number')?.innerText.trim()};
  });
}
async function motor(page, lang) {
  await open(page, 'et05', lang);
  const vi = lang==='vi';
  const cb = vi ? 'Cấp CB tham khảo' : 'Reference breaker rating';
  const ac = vi ? 'Contactor AC-3 tham khảo' : 'Reference AC-3 rating';
  const cable = vi ? 'Cấp CB kế tiếp' : 'Next breaker';
  const range = vi ? 'Một hoặc nhiều dòng' : 'One or more targets';
  for (const [i, iz, b, c, expectedWarning] of [
    [562.5,630,'630 A','630 A',''], [562.49,630,'630 A','630 A',''],
    [562.5,629.99,null,'630 A',cable], [562.5,629.9999999999999,null,'630 A',cable],
    [562.51,630,null,null,range], [562.50000001,630,null,null,range]
  ]) {
    await fill(page, lang, {i,iz,kb:1.12,kc:1.12});
    const {rows,warning,primary} = await output(page);
    check('ET05',lang,{i,iz},[rows[cb]??null,rows[ac]??null,
      expectedWarning ? warning.startsWith(expectedWarning) : warning==='', i!==562.5 || primary==='630 A'],
      [b,c,true,true]);
  }
}
async function correction(page, lang) {
  await open(page, 'et21', lang);
  await page.selectOption('#f-ph','3');
  const vi = lang==='vi';
  const bank = vi ? 'Cấp tụ bù tham khảo (làm tròn lên)' : 'Reference bank size (rounded up)';
  const over = vi ? 'Cấp làm tròn lên sẽ bù dư' : 'Rounding up would overcompensate';
  const range = vi ? 'Q꜀ vượt dãy' : 'Q꜀ exceeds';
  for (const [p,pf1,pf2,size,expectedWarning] of [
    [30,0.6,1,'40 kVAr',''], [29.99,0.6,1,null,over], [30.01,0.6,1,null,over],
    [40,0.8,1,'30 kVAr',''], [100,0.8,0.95,'50 kVAr',''], [451,0.6,1,null,range],
    [29.99999999,0.6,1,null,over], [30.00000001,0.6,1,null,over]
  ]) {
    await fill(page,lang,{p,u:380,pf1,pf2});
    const {rows,warning,primary} = await output(page);
    check('ET21',lang,{p,pf1,pf2},[rows[bank]??null,
      expectedWarning ? warning.startsWith(expectedWarning) : warning==='', p!==30 || primary==='40 kVAr'],
      [size,true,true]);
  }
}
(async()=>{
  const browser = await chromium.launch({channel:process.env.EIW_BROWSER || 'chrome'});
  try {
    const page = await browser.newPage({offline:true});
    page.setDefaultTimeout(4000);
    page.on('pageerror', e=>failures.push({url:page.url(),error:e.message}));
    for (const lang of ['vi','en']) {
      await plc(page,lang);
      await motor(page,lang);
      await correction(page,lang);
    }
    console.log(browser.version(), 'PASS', counts, 'FAIL', failures.length);
    if (failures.length) {
      console.error(JSON.stringify(failures,null,2));
      process.exitCode=1;
    }
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1});
