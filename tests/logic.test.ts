// @ts-nocheck — logic tests for the pure modules. Run with `npm test` (uses the real KaTeX from node_modules).
import test from 'node:test';
import assert from 'node:assert';
import * as K from '../lib/math/katex';
import * as N from '../lib/math/numbering';
import * as R from '../lib/richtext';
import * as C from '../lib/css';
import * as CD from '../lib/code';
import * as BU from '../lib/blocks/utils';
import * as TH from '../lib/theme';
import * as F from '../lib/fonts';
import * as D from '../lib/defaults';
import * as RC from '../lib/render-ctx';
import * as U from '../lib/utils';
import * as S from '../lib/math/symbols';
import * as REG from '../lib/blocks/registry';
import { PACKAGES } from '../lib/math/packages';
const t = (name: string, fn: () => void) => test(name, fn);

t('preamble: newcommand/args/operators/def/comments', () => {
  const r = K.parsePreamble('% c\n\\newcommand{\\R}{\\mathbb{R}}\n\\newcommand\\abs[1]{\\left|#1\\right|} % tail\n\\DeclareMathOperator*{\\argmin}{arg\\,min}\n\\def\\half#1{\\frac{#1}{2}}\n\\renewcommand{\\vec}[1]{\\mathbf{#1}}\n\\foo bar\n');
  assert.equal(r.macros['\\R'], '\\mathbb{R}'); assert.equal(r.macros['\\abs'], '\\left|#1\\right|'); assert.equal(r.macros['\\argmin'], '\\operatorname*{arg\\,min}');
  assert.equal(r.macros['\\half'], '\\frac{#1}{2}'); assert.equal(r.macros['\\vec'], '\\mathbf{#1}'); assert.equal(r.issues.length, 1); assert.equal(r.issues[0].line, 7);
});
t('preamble: nested braces + unbalanced', () => {
  const r = K.parsePreamble('\\newcommand{\\f}[2]{\\frac{#1}{\\sqrt{#2}}}\n\\newcommand{\\g}{\\frac{1}{2}');
  assert.equal(r.macros['\\f'], '\\frac{#1}{\\sqrt{#2}}'); assert.ok(r.issues.some((i) => /unbalanced/.test(i.message)));
});
t('buildMacros: packages + site + post, later overrides earlier', () => {
  const c = K.buildMacros({ macros: '\\newcommand{\\R}{\\mathbf{R}}', packages: ['numbersets', 'delimiters', 'nope'], customPackages: [] }, '\\newcommand{\\Q}{Q!}');
  assert.equal(c.macros['\\R'], '\\mathbf{R}'); assert.equal(c.macros['\\N'], '\\mathbb{N}'); assert.ok(c.macros['\\abs'].includes('#1')); assert.equal(c.macros['\\Q'], 'Q!'); assert.equal(c.issues.length, 0);
});
t('all built-in packages parse without issues', () => {
  const c = K.buildMacros({ macros: '', packages: PACKAGES.map((p) => p.id), customPackages: [] });
  assert.equal(c.issues.length, 0, JSON.stringify(c.issues)); assert.ok(Object.keys(c.macros).length > 80);
});
t('renderMath: ok + error with hint', () => {
  const ctx = { macros: {}, key: 'k', settings: { output: 'html', leqno: false, fleqn: false, maxExpand: 1000 } };
  assert.ok(K.renderMath('x^2', false, ctx).html.includes('class="katex"')); const e = K.renderMath('\\bad{x}', true, ctx);
  assert.ok(e.error && /Undefined control/.test(e.error.message) && e.error.hint && e.html.includes('math-error')); assert.equal(e.error.position, 0);
});
t('splitRows ignores nested envs and braces', () => {
  const r = N.splitRows('a &= \\begin{cases} 1 \\\\ 2 \\end{cases} \\\\[2pt] b &= {x \\\\ y} \\\\ c'); assert.equal(r.rows.length, 3); assert.equal(r.seps[0], '\\\\[2pt]');
});
let k = 0; const next = () => String(++k);
t('processMath: align with labels, nonumber, tag', () => {
  k = 0; const r = N.processMath('a &= b \\label{eq:one} \\\\ c &= d \\nonumber \\\\ e &= f \\label{eq:three}', 'align', false, next);
  assert.ok(r.latex.startsWith('\\begin{align*}') && r.latex.endsWith('\\end{align*}')); assert.deepEqual(r.labels.map((l) => [l.label, l.number]), [['eq:one', '1'], ['eq:three', '2']]);
  assert.ok(r.latex.includes('\\tag{\\htmlId{eq-one}{1}}') && !r.latex.includes('\\label') && !r.latex.includes('nonumber'));
});
t('processMath: raw environments, starred, auto label, display', () => {
  k = 0; assert.equal(N.processMath('x^2', 'display', false, next).latex, 'x^2');
  let r = N.processMath('E=mc^2 \\label{eq:e}', 'display', false, next); assert.ok(r.latex.startsWith('\\begin{equation*}') && r.labels[0].number === '1');
  r = N.processMath('\\begin{gather}a\\\\b\\end{gather}', 'display', false, next); assert.ok(r.latex.startsWith('\\begin{gather*}') && (r.latex.match(/\\tag/g) || []).length === 2);
  r = N.processMath('\\begin{align*}a\\label{x}\\end{align*}', 'display', false, next); assert.ok(r.warnings.length === 1 && !r.latex.includes('\\tag'));
  r = N.processMath('\\begin{alignat}{2}a&=b&c&=d\\end{alignat}', 'display', false, next); assert.ok(r.latex.startsWith('\\begin{alignat*}{2}'));
  r = N.processMath('a \\\\ b \\\\ c', 'multline', false, next); assert.ok(r.latex.startsWith('\\begin{gather*}') && (r.latex.match(/\\tag/g) || []).length === 1);
  r = N.processMath('a \\tag{*} \\label{eq:star}', 'equation', false, next); assert.equal(r.labels[0].number, '*');
});
const P = (html) => ({ id: 'p' + Math.random(), type: 'paragraph', attrs: { html } });
const opts = (o = {}) => ({ ms: { numberWithin: 'none', sharedCounter: true, theoremKinds: D.BUILTIN_THEOREMS, ...o }, numberSections: true });
t('buildNumbering: sections, theorems (shared), equations, figures, cites, duplicate labels', () => {
  const blocks = [
    { id: 'h1', type: 'heading', attrs: { level: 2, html: 'Intro', label: 'sec:intro' } }, { id: 't1', type: 'theorem', attrs: { kind: 'theorem', label: 'thm:a', numbered: true }, children: [P('x')] },
    { id: 't2', type: 'theorem', attrs: { kind: 'lemma', label: 'lem:b', numbered: true }, children: [] }, { id: 'h2', type: 'heading', attrs: { level: 3, html: 'Sub' } },
    { id: 'm1', type: 'math', attrs: { latex: 'a=b \\label{eq:a}', mode: 'equation' } }, { id: 'i1', type: 'image', attrs: { numbered: true, label: 'fig:x', url: 'u' } },
    { id: 'h3', type: 'heading', attrs: { level: 2, html: 'Next' } }, { id: 'd1', type: 'theorem', attrs: { kind: 'definition', numbered: true, label: 'thm:a' }, children: [] },
    { id: 'b', type: 'bibliography', attrs: { entries: [{ key: 'knuth' }, { key: 'lamport' }] } }];
  const n = N.buildNumbering(blocks, opts());
  assert.equal(n.byBlock.h1.number, '1'); assert.equal(n.byBlock.h2.number, '1.1'); assert.equal(n.byBlock.h3.number, '2');
  assert.equal(n.labels['thm:a'].text, 'Theorem 1'); assert.equal(n.labels['lem:b'].text, 'Lemma 2'); assert.equal(n.labels['eq:a'].text, 'Equation (1)'); assert.equal(n.labels['fig:x'].text, 'Figure 1');
  assert.equal(n.cites.lamport, 2); assert.ok(n.warnings.some((w) => /Duplicate label/.test(w.message)));
  assert.equal(N.resolveRef(n, 'eqref', 'eq:a').text, '(1)'); assert.equal(N.resolveRef(n, 'ref', 'thm:a').text, '1'); assert.equal(N.resolveRef(n, 'autoref', 'lem:b').text, 'Lemma 2'); assert.equal(N.resolveRef(n, 'ref', 'nope').ok, false); assert.equal(N.resolveRef(n, 'cite', 'knuth').text, '[1]');
});
t('buildNumbering: numberWithin section + per-type counters', () => {
  const blocks = [{ id: 'h', type: 'heading', attrs: { level: 2, html: 'A' } }, { id: 'a', type: 'theorem', attrs: { kind: 'theorem', numbered: true }, children: [] }, { id: 'b', type: 'theorem', attrs: { kind: 'lemma', numbered: true }, children: [] }, { id: 'm', type: 'math', attrs: { latex: 'x', mode: 'equation' } },
    { id: 'h2', type: 'heading', attrs: { level: 2, html: 'B' } }, { id: 'c', type: 'theorem', attrs: { kind: 'theorem', numbered: true }, children: [] }, { id: 'm2', type: 'math', attrs: { latex: 'y', mode: 'equation' } }];
  const n = N.buildNumbering(blocks, opts({ numberWithin: 'section', sharedCounter: false }));
  assert.equal(n.byBlock.a.text, 'Theorem 1.1'); assert.equal(n.byBlock.b.text, 'Lemma 1.1'); assert.equal(n.byBlock.c.text, 'Theorem 2.1'); assert.ok(n.math.m.latex.includes('{1.1}') || n.math.m.latex.includes('\\tag{1.1}')); assert.ok(n.math.m2.latex.includes('2.1'));
});
t('sanitizeInline: strips scripts/handlers/js urls, keeps allowed, balances tags', () => {
  const s = R.sanitizeInline('<b onclick="x()">hi</b><script>alert(1)</script><a href="javascript:alert(1)">x</a><a href="https://e.com" target="_blank" onmouseover=1>y</a><i>open<img src=x onerror=1><span class="evil">z</span> <u>');
  assert.ok(!/script|alert|onclick|onerror|javascript|onmouseover|<img|evil/i.test(s), s);
  assert.ok(s.includes('<a href="https://e.com" target="_blank" rel="noopener noreferrer">y</a>')); assert.ok(s.endsWith('</u></i>')); assert.ok(!s.includes('<a href="javascript'));
  const m = R.sanitizeInline('a <span class="imath" data-latex="x^2 &amp; &quot;q&quot;" onclick="1"><span class="katex">junk</span></span> b'); assert.equal(m, 'a <span class="imath" data-latex="x^2 &amp; &quot;q&quot;"></span> b');
  assert.equal(R.sanitizeInline('1 < 2 & 3 > 2 &amp; &copy;'), '1 &lt; 2 &amp; 3 &gt; 2 &amp; &copy;');
});
t('renderInline: math atoms, refs, cites, missing refs', () => {
  const ctx = { math: { macros: {}, key: 'k', settings: { output: 'html', leqno: false, fleqn: false, maxExpand: 9 } }, numbering: N.buildNumbering([{ id: 'm', type: 'math', attrs: { latex: 'a \\label{eq:a}', mode: 'equation' } }, { id: 'b', type: 'bibliography', attrs: { entries: [{ key: 'k1' }, { key: 'k2' }] } }], opts()) };
  const h = R.renderInline('See \\eqref{eq:a} and <span class="imath" data-latex="\\eqref{eq:a}+1"></span> and \\cite{k1,k2}, \\ref{zzz}', ctx);
  assert.ok(h.includes('<a class="xref" href="#eq-a">(1)</a>')); assert.ok(h.includes('href="#eq-a"') && h.includes('<span class="imath"><span class="katex"')); assert.ok(h.includes('[<a class="xref" href="#ref-k1">1</a>, <a class="xref" href="#ref-k2">2</a>]')); assert.ok(h.includes('xref-missing'));
});
t('css: declarations allowlist', () => {
  const s = C.declarationsToStyle('color: red; background: url(http://evil/x.png); letter-spacing: .05em; position: fixed; behavior: x; --brand: #fff; margin-top: 4px; width: expression(alert(1)); font-family: "A", serif');
  assert.equal(s.color, 'red'); assert.equal(s.letterSpacing, '.05em'); assert.equal(s.marginTop, '4px'); assert.equal(s['--brand'], '#fff'); assert.ok(!s.background && !s.behavior && !s.width && s.position === 'fixed');
  const b = C.blockStyle({ bg: 'red; x', color: '#123', mt: 10, css: 'opacity:.5' }); assert.equal(b.color, '#123'); assert.ok(!b.background || b.background === undefined); assert.equal(b.opacity, '.5'); assert.equal(b.marginTop, 10);
});
t('code: scope matching, guards, head parsing, secrets', () => {
  const e = (scope) => ({ id: 'c1', scope }); const page = { kind: 'post', id: 'P', slug: 's', categorySlugs: ['alg'], tagSlugs: ['t'], path: '/posts/s' };
  assert.ok(CD.codeApplies(e({ kind: 'global' }), page)); assert.ok(CD.codeApplies(e({ kind: 'posts' }), page)); assert.ok(!CD.codeApplies(e({ kind: 'pages' }), page)); assert.ok(CD.codeApplies(e({ kind: 'post', value: 'P' }), page)); assert.ok(!CD.codeApplies(e({ kind: 'post', value: 'Q' }), page));
  assert.ok(CD.codeApplies(e({ kind: 'category', value: 'alg' }), page)); assert.ok(CD.codeApplies(e({ kind: 'path', value: '/posts/*' }), page)); assert.ok(!CD.codeApplies(e({ kind: 'path', value: '/about' }), page)); assert.ok(CD.codeApplies(e({ kind: 'tag', value: 't' }), { kind: 'tag', slug: 't' }));
  const g = CD.guardJs('var a=1;</script><script>', 'abc'); assert.ok(!/<\/script/i.test(g) && g.includes('nocustom') && g.includes('"abc"')); assert.ok(!/<\/style/i.test(CD.guardCss('a{}</style><script>')));
  const h = CD.parseHeadHtml('<meta name="x" content="y"/><link rel="preconnect" href="https://a"><script async src="https://s/x.js"></script><style>a{b:c}</style><div>ignored</div>'); assert.deepEqual(h.map((n) => n.tag), ['meta', 'link', 'script', 'style']); assert.equal(h[2].attrs.src, 'https://s/x.js'); assert.equal(h[3].inner, 'a{b:c}');
  assert.ok(CD.scanSecrets('const k="-----BEGIN PRIVATE KEY-----"').length && CD.scanSecrets('process.env.CRON_SECRET').length && CD.scanSecrets('const x = 1;').length === 0);
});
t('blocks utils: instantiate, expandReusable, move, reorder, text', () => {
  const th = BU.makeBlock('theorem'); assert.equal(th.children.length, 1); assert.equal(th.children[0].type, 'paragraph'); assert.equal(BU.makeBlock('columns').children.length, 2); assert.equal(BU.makeBlock('columns').children[0].children.length, 1);
  const a = BU.makeBlock('paragraph', { html: 'one <b>two</b>' }), b = BU.makeBlock('heading', { html: 'H' }), c = BU.makeBlock('reusable', { ref: 'R' });
  assert.deepEqual(BU.moveBlock([a, b], a.id, 1).map((x) => x.id), [b.id, a.id]); assert.deepEqual(BU.reorder([a, b, c], a.id, c.id).map((x) => x.id), [b.id, c.id, a.id]);
  const ex = BU.expandReusable([c], { R: { id: 'R', title: 'T', blocks: [a], updatedAt: 1 } }); assert.equal(ex[0].type, 'group'); assert.equal(ex[0].children[0].id, a.id); assert.equal(BU.expandReusable([c], {})[0].attrs.missing, true);
  assert.equal(BU.blocksToText([a, b]), 'one two H'); assert.equal(BU.collectRefs([c, th], 'reusable')[0], 'R'); assert.equal(BU.findBlock([th], th.children[0].id).type, 'paragraph');
  const cl = BU.cloneBlock(th); assert.notEqual(cl.id, th.id); assert.notEqual(cl.children[0].id, th.children[0].id); assert.equal(BU.removeBlock([a, b], a.id).length, 1); assert.equal(BU.insertAfter([a, b], a.id, c)[1].id, c.id);
  assert.equal(BU.patchBlock([a], a.id, { attrs: { html: 'z' } })[0].attrs.html, 'z');
});
t('theme: css output, contrast, fonts', () => {
  const css = TH.themeToCss(D.THEME_PRESETS[0]); assert.ok(css.includes('--fd-bg:#eef2ee') && css.includes('prefers-color-scheme:dark') && css.includes('[data-theme=dark]')); assert.ok(TH.themeToCss(D.THEME_PRESETS[2]).includes(':not([data-theme=light])'));
  assert.ok(TH.themeToCss(D.THEME_PRESETS[0], '.x').startsWith('.x{')); assert.ok(TH.contrast('#000000', '#ffffff') > 20 && TH.contrast('#777777', '#888888') < 2);
  const evil = JSON.parse(JSON.stringify(D.THEME_PRESETS[0])); evil.vars = [{ name: '--ok', value: 'red;}body{x' }, { name: 'bad name', value: '1' }]; const ec = TH.themeToCss(evil); assert.ok(ec.includes('--ok:redbodyx;') && !ec.includes('bad name'));
  const h = F.fontsHref([D.THEME_PRESETS[0].fonts.body, D.THEME_PRESETS[0].fonts.heading, 'Georgia, serif', "'Some Font', sans-serif"]); assert.ok(h.startsWith('https://fonts.googleapis.com/css2?') && h.includes('Newsreader') && h.includes('Fraunces') && h.includes('Some+Font') && !h.includes('Georgia'));
});
t('render-ctx + settings merge + utils', () => {
  const ctx = RC.buildRenderCtx(D.DEFAULT_SETTINGS, [{ id: 'x', type: 'heading', attrs: { level: 2, html: 'A' } }], { design: { numberSections: 'yes' } }); assert.equal(ctx.numbering.byBlock.x.number, '1'); assert.ok(ctx.math.macros['\\R']);
  const m = U.deepMerge(D.DEFAULT_SETTINGS, { general: { title: 'T' }, nav: { primary: [] } }); assert.equal(m.general.title, 'T'); assert.equal(m.general.tagline, D.DEFAULT_SETTINGS.general.tagline); assert.equal(m.nav.primary.length, 0);
  assert.equal(U.slugify('Hölder’s  Inequality!'), 'holder-s-inequality'); assert.equal(U.setPath({ a: { b: 1 } }, 'a.c', 2).a.c, 2); assert.equal(U.getPath({ a: [{ b: 3 }] }, 'a.0.b'), 3); assert.equal(U.uid(12).length, 12);
});


t('real KaTeX: every package macro, palette template, CD template and numbering case renders', () => {
  const ctx = K.makeMathCtx({ ...D.DEFAULT_SETTINGS.math, packages: PACKAGES.map((p) => p.id) });
  const fails: string[] = [];
  for (const p of PACKAGES) for (const [name, body] of Object.entries(K.parsePreamble(p.macros).macros)) {
    const n = Math.max(0, ...[...String(body).matchAll(/#(\d)/g)].map((m) => +m[1])); const r = K.renderMath(name + '{x}'.repeat(n), false, ctx); if (r.error) fails.push(`${p.id} ${name}: ${r.error.message}`);
  }
  const ph = (s: string) => s.replace(/\$\{\d+(?::([^}]*))?\}/g, (_, d) => d || 'x');
  for (const g of S.PALETTE) for (const it of g.items) { const r = K.renderMath(ph(it.snippet), true, ctx); if (r.error && !/align|gather/.test(it.snippet)) fails.push(`palette ${it.label}: ${r.error.message}`); }
  for (const c of S.CD_TEMPLATES) { const r = K.renderMath('\\begin{CD}' + c.source + '\\end{CD}', true, ctx); if (r.error) fails.push(`CD ${c.name}: ${r.error.message}`); }
  const cases: [string, string][] = [['align', '(a+b)^2 &= a^2 \\label{eq:b} \\\\\n&\\ge 4ab'], ['align', 'a &= b \\\\[3pt] c &= d \\\\'], ['gather', 'a=b \\label{x} \\\\ c=d'], ['equation', '\\begin{split}a&=b\\\\&=c\\end{split} \\label{eq:s}'], ['multline', 'a+b \\\\ +c \\\\ +d'], ['display', '\\begin{alignat}{2}a&=b&c&=d\\end{alignat}'], ['display', '\\begin{cases}1&x>0\\\\0&\\text{else}\\end{cases} \\label{eq:c}'], ['display', 'x \\tag{custom} \\label{eq:t}'], ['equation', 'y \\notag']];
  for (const [mode, s] of cases) { let n = 0; const r = K.renderMath(N.processMath(s, mode, false, () => String(++n)).latex, true, ctx); if (r.error) fails.push(`pipeline ${mode}: ${r.error.message}`); }
  assert.deepEqual(fails, []);
  assert.ok(K.renderMath('\\begin{align*}a&=b\\tag{\\htmlId{eq-x}{1}}\\end{align*}', true, ctx).html.includes('id="eq-x"'));
});
