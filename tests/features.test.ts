import { test } from 'node:test';
import assert from 'node:assert/strict';
import { commentsClosed, renderComment, spamVerdict } from '../lib/comment-format';
import { makesLoop, normalizeFrom, normalizeTo } from '../lib/redirect-rules';
import { dateLocale, fill, strings, textDir } from '../lib/i18n';
import { seriesSlugOf } from '../lib/utils';
import { deviceName, gaId, isBot, sourceName } from '../lib/analytics';
import { emailLayout, parseFrom } from '../lib/server/mail';
import { clientIp, safeEqual, validEmail, validId } from '../lib/server/http';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { renderInline } from '../lib/richtext';
import { buildRenderCtx } from '../lib/render-ctx';
import { DEFAULT_SETTINGS } from '../lib/defaults';
import { Blocks } from '../components/render/BlockRenderer';

test('comment text can never become markup', () => {
  const html = renderComment('<img src=x onerror=alert(1)>\n\n$\\href{javascript:alert(1)}{x}$ `<script>` $\\htmlClass{a}{b}$');
  assert.ok(!/<img|<script|href="javascript/i.test(html), html);
  assert.ok(html.includes('&lt;img'));
});
test('comment maths renders; money does not', () => {
  assert.ok(renderComment('Euler: $e^{i\\pi}+1=0$').includes('class="katex"'));
  assert.ok(renderComment('$$\\int_0^1 x\\,dx$$').includes('katex-display'));
  assert.ok(!renderComment('It costs $5 and then $10 more').includes('katex'));
});
test('comment maths cannot be used to blow up the page', () => {
  assert.ok(renderComment('$\\rule{9999em}{9999em}$').length < 20_000);
  assert.ok(renderComment('$\\def\\a{\\a\\a}\\a$').length < 20_000);
  assert.ok(renderComment('$x$ '.repeat(500)).split('class="katex"').length - 1 <= 40);
});
test('spam heuristics', () => {
  const base = { name: 'A', body: 'A fine point.', elapsedMs: 10_000 };
  assert.equal(spamVerdict(base), 'ok');
  assert.equal(spamVerdict({ ...base, honeypot: 'x' }), 'spam');
  assert.equal(spamVerdict({ ...base, elapsedMs: 200 }), 'hold');
  assert.equal(spamVerdict({ ...base, body: 'see http://a.example' }), 'hold');
  assert.equal(spamVerdict({ ...base, blockedWords: 'fine\nother' }), 'spam');
  assert.equal(commentsClosed(Date.now() - 31 * 864e5, 30), true);
  assert.equal(commentsClosed(Date.now(), 0), false);
});
test('redirect rules', () => {
  assert.equal(normalizeFrom('https://old.example/posts/a/?x=1'), '/posts/a');
  assert.equal(normalizeFrom('/'), null);
  assert.equal(normalizeFrom('/API/setup'), null);
  assert.equal(normalizeTo('//evil.example'), null);
  assert.equal(normalizeTo('data:text/html,x'), null);
  assert.equal(makesLoop([{ from: '/b', to: '/a', permanent: true }], '/a', '/b'), true);
  assert.equal(makesLoop([], '/a', '/b'), false);
});
test('languages', () => {
  assert.equal(strings('hi-IN').comments, 'टिप्पणियाँ');
  assert.equal(strings('xx').comments, 'Comments');
  assert.equal(textDir('ur'), 'rtl');
  assert.equal(dateLocale('en'), 'en-GB');
  assert.equal(fill('Part {n} of {total}', { n: 1, total: 3 }), 'Part 1 of 3');
});
test('server input checks', () => {
  assert.ok(validEmail('a@b.co') && !validEmail('a@b.co,c@d.co') && !validEmail('a b@c.de'));
  assert.ok(validId('abc_1-2') && !validId('a/b') && !validId(''));
  assert.ok(safeEqual('x', 'x') && !safeEqual('x', 'y'));
  assert.equal(clientIp(new Request('https://x', { headers: { 'x-forwarded-for': 'spoofed, 9.9.9.9' } })), '9.9.9.9');
  assert.deepEqual(parseFrom("Fools' Diary <a@b.co>"), { name: "Fools' Diary", email: 'a@b.co' });
  assert.ok(!emailLayout({ title: '<x>', bodyHtml: '' }).includes('<x>'));
});
test('series addresses', () => {
  assert.equal(seriesSlugOf('Galois Theory'), 'galois-theory');
  assert.match(seriesSlugOf('गणित'), /^series-[a-z0-9]+$/);
  assert.equal(seriesSlugOf(''), '');
});
test('analytics helpers', () => {
  assert.equal(sourceName('https://www.google.co.in', null, 'diary.example'), 'Google');
  assert.equal(sourceName('https://t.co', null, 'diary.example'), 'X (Twitter)');
  assert.equal(sourceName('https://diary.example', null, 'diary.example'), 'Within this site');
  assert.equal(sourceName('', 'newsletter', 'diary.example'), 'Newsletter');
  assert.equal(sourceName('javascript:alert(1)', null, 'diary.example'), 'Other');
  assert.equal(sourceName('', null, 'diary.example'), 'Direct or unknown');
  assert.equal(deviceName('Mozilla/5.0 (iPhone) Mobile'), 'Phone');
  assert.equal(deviceName('Mozilla/5.0 (Linux; Android 14; SM-X700) Safari'), 'Tablet');
  assert.equal(deviceName('Mozilla/5.0 (Windows NT 10.0)'), 'Computer');
  assert.ok(isBot('Googlebot/2.1'));
  assert.equal(gaId(' g-ab12cd34 '), 'G-AB12CD34');
  assert.equal(gaId('G-1"></script>'), '');
});

// ---- Admin raw-LaTeX view (Ctrl+Shift+L): must stay invisible to readers ----
const rawBlocks: any[] = [
  { id: 'p1', type: 'paragraph', attrs: { html: 'Let <span class="imath" data-latex="x^2 &lt; 1"></span> hold.' } },
  { id: 'm1', type: 'math', attrs: { latex: '\\int_0^1 x\\,dx', mode: 'display' } },
  { id: 'd1', type: 'diagram', attrs: { kind: 'cd', source: 'A @>f>> B' } },
];
const rawCtx = () => buildRenderCtx(DEFAULT_SETTINGS as any, rawBlocks, {});
const render = (ctx: any) => renderToStaticMarkup(createElement(Blocks, { blocks: rawBlocks, ctx }));
test('raw maths flag off: public rendering is byte-for-byte what it was', () => {
  const base = rawCtx(), off = { ...base, rawMath: false }, un = { ...base, rawMath: undefined };
  const html = render(base);
  assert.equal(render(off), html); assert.equal(render(un), html);
  assert.ok(html.includes('class="katex"') && !html.includes('imath-src') && !html.includes('math-raw'));
  assert.equal(renderInline(rawBlocks[0].attrs.html, base), renderInline(rawBlocks[0].attrs.html, off));
});
test('raw maths flag on: inline, display and CD maths show their LaTeX source, escaped', () => {
  const html = render({ ...rawCtx(), rawMath: true });
  assert.ok(!html.includes('katex'), html);
  assert.ok(html.includes('<span class="imath-src">$x^2 &lt; 1$</span>'), html);
  assert.ok(html.includes('<pre>\\int_0^1 x\\,dx</pre>'), html);
  assert.ok(html.includes('<pre>A @&gt;f&gt;&gt; B</pre>'), html);
});
test('the raw flag is only ever set by the admin editor, never by the public site or /preview', () => {
  const files = (d: string): string[] => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? files(p) : [p]; });
  const publicFiles = [...files('app/(site)'), ...files('app/(preview)'), ...files('components/site'), ...files('app/api'), 'app/sitemap.ts', 'app/feed.xml/route.ts'].filter((p) => /\.tsx?$/.test(p));
  for (const p of publicFiles) assert.ok(!/rawMath/.test(readFileSync(p, 'utf8')), `${p} must not reference rawMath`);
  const screen = readFileSync('components/editor/EditorScreen.tsx', 'utf8');
  assert.ok(/role !== 'admin' \|\| mode !== 'edit'/.test(screen), 'shortcut must be admin + edit view only');
});
