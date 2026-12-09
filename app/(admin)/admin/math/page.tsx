'use client';
import { useEffect, useMemo, useState } from 'react';
import type { MathSettings } from '@/lib/types';
import { PACKAGES } from '@/lib/math/packages';
import { buildMacros, katexVersion, makeMathCtx, renderMath } from '@/lib/math/katex';
import { processMath } from '@/lib/math/numbering';
import { uid } from '@/lib/utils';
import { CodeEditor } from '@/components/admin/CodeEditor';
import { Field, SchemaForm } from '@/components/admin/SchemaForm';
import { useSite } from '@/components/admin/SiteProvider';
import { PageHead, Spinner, useDialogs } from '@/components/admin/ui';

const SAMPLE = '\\begin{align}\n  \\nabla \\cdot \\mathbf{E} &= \\frac{\\rho}{\\varepsilon_0} \\label{eq:gauss} \\\\\n  \\oint_{\\partial V} \\mathbf{E}\\cdot d\\mathbf{S} &= \\frac{Q}{\\varepsilon_0} \\nonumber\n\\end{align}';
export default function MathPage() {
  const { settings, ready, save } = useSite(), { toast } = useDialogs();
  const [m, setM] = useState<MathSettings | null>(null), [src, setSrc] = useState(SAMPLE), [busy, setBusy] = useState(false);
  useEffect(() => { if (ready && !m) setM(settings.math); }, [ready]); // eslint-disable-line
  const compiled = useMemo(() => (m ? buildMacros(m) : null), [m]);
  const out = useMemo(() => { if (!m) return null; let n = 0; const r = processMath(src, 'display', false, () => String(++n)); return renderMath(r.latex, true, makeMathCtx(m)); }, [m, src]);
  if (!m || !compiled) return <div className="a-center"><Spinner /></div>;
  const fields: Field[] = [
    { t: 'code', k: 'macros', label: 'Site-wide macros (LaTeX preamble)', lang: 'latex', height: 280, help: 'Supported: \\newcommand, \\renewcommand, \\providecommand, \\def, \\DeclareMathOperator (and the * form). Available in every article, in the editor and on the site.' },
    { t: 'checks', k: 'packages', label: 'Macro packages', options: [...PACKAGES.map((p) => [p.id, `${p.name} — ${p.description}`] as [string, string]), ...m.customPackages.map((p) => [p.id, `${p.name} (custom)`] as [string, string])] },
    { t: 'repeat', k: 'customPackages', label: 'Custom packages (enable them above)', titleKey: 'name', item: () => ({ id: 'pkg-' + uid(4), name: 'My package', description: '', macros: '' }), fields: [{ t: 'text', k: 'name', label: 'Name' }, { t: 'text', k: 'id', label: 'ID' }, { t: 'text', k: 'description', label: 'Description' }, { t: 'code', k: 'macros', label: 'Macros', lang: 'latex', height: 160 }] },
    { t: 'group', label: 'Rendering', open: true, fields: [{ t: 'select', k: 'output', label: 'Output', options: [['htmlAndMathml', 'HTML + MathML (best accessibility)'], ['html', 'HTML only'], ['mathml', 'MathML only']] }, { t: 'toggle', k: 'leqno', label: 'Equation numbers on the left' }, { t: 'toggle', k: 'fleqn', label: 'Left-align display equations' }, { t: 'number', k: 'maxExpand', label: 'Macro expansion limit', help: 'Protects against runaway recursive macros.' }] },
    { t: 'group', label: 'Numbering and theorems', open: true, fields: [{ t: 'select', k: 'numberWithin', label: 'Restart equation/theorem numbers', options: [['none', 'Never (1, 2, 3…)'], ['section', 'In every section (2.1, 2.2…)']] }, { t: 'toggle', k: 'sharedCounter', label: 'Theorems, lemmas and definitions share one counter' }, { t: 'toggle', k: 'numberSections', label: 'Number section headings by default' },
      { t: 'repeat', k: 'theoremKinds', label: 'Environments', titleKey: 'label', item: () => ({ id: 'env-' + uid(3), label: 'New environment', style: 'plain' }), fields: [{ t: 'text', k: 'label', label: 'Label (as printed)' }, { t: 'text', k: 'id', label: 'ID' }, { t: 'select', k: 'style', label: 'Style', options: [['plain', 'Plain (italic body)'], ['definition', 'Definition (upright)'], ['remark', 'Remark (light)']] }] }] },
  ];
  const go = async () => { setBusy(true); try { await save({ ...settings, math: m }, 'Mathematics settings'); toast('Saved. Articles re-render within a minute.'); } catch (e: any) { toast(e.message, 'err'); } setBusy(false); };
  return (
    <div className="a-page">
      <PageHead title="Mathematics" sub={`KaTeX ${katexVersion} renders on the server: no flash, no client-side JavaScript for readers.`}><button className="a-btn primary" disabled={busy} onClick={go}>{busy ? 'Saving…' : 'Save'}</button></PageHead>
      <div className="a-cols two">
        <section className="a-card"><SchemaForm fields={fields} value={m} onChange={setM} />
          {compiled.issues.length ? <ul className="a-checklist">{compiled.issues.map((i, k) => <li key={k} className="bad">Line {i.line}: {i.message}</li>)}</ul> : <p className="a-ok">{Object.keys(compiled.macros).length} macros compiled without problems.</p>}</section>
        <section className="a-card sticky"><h2>Test bench</h2><p className="a-help">Uses the settings on the left, unsaved. Numbering and labels work exactly as in articles.</p>
          <CodeEditor value={src} onChange={setSrc} language="latex" mathCtx={makeMathCtx(m)} userMacros={Object.keys(compiled.macros)} minHeight={140} height={260} />
          <div className="be-math-prev big" aria-live="polite">{out?.error ? <p className="a-err">{out.error.message}{out.error.hint ? <><br /><em>{out.error.hint}</em></> : null}</p> : <div dangerouslySetInnerHTML={{ __html: out?.html || '' }} />}</div></section>
      </div>
    </div>
  );
}
