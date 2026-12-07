import React from 'react';
import type { CodeEntry } from '@/lib/types';
import { PageCtx, SAFE_MODE_JS, codeApplies, guardCss, guardJs, parseHeadHtml } from '@/lib/code';
import { loadCode } from '@/lib/data/public';

const tag = (e: CodeEntry) => ({ 'data-fd-code': e.id });
function node(e: CodeEntry, where: 'head' | 'body-start' | 'footer'): React.ReactNode {
  if (e.type === 'css') return <style key={e.id} {...tag(e)} dangerouslySetInnerHTML={{ __html: guardCss(e.content) }} />;
  if (e.type === 'js') return <script key={e.id} {...tag(e)} dangerouslySetInnerHTML={{ __html: guardJs(e.content, e.id) }} />;
  if (where === 'head') return parseHeadHtml(e.content).map((n, i) => {
    const p: any = { key: `${e.id}${i}`, ...n.attrs, 'data-fd-code': e.id };
    if (n.tag === 'script' || n.tag === 'style') return React.createElement(n.tag, { ...p, dangerouslySetInnerHTML: { __html: n.inner || '' } });
    return React.createElement(n.tag, p);
  });
  return <div key={e.id} {...tag(e)} style={{ display: 'contents' }} dangerouslySetInnerHTML={{ __html: e.content }} />;
}
const at = (e: CodeEntry): 'head' | 'body-start' | 'footer' => (e.type === 'css' ? 'head' : e.type === 'js' ? (e.location === 'head' ? 'head' : 'footer') : e.location === 'head' ? 'head' : e.location === 'body-start' ? 'body-start' : 'footer');

/** Site-wide entries, split by injection point (rendered by the root layout). */
export async function globalCode() {
  const all = (await loadCode()).filter((e) => e.scope.kind === 'global' && e.location !== 'inline');
  const by = (w: string) => all.filter((e) => at(e) === w).map((e) => node(e, w as any));
  return { head: by('head'), bodyStart: by('body-start'), footer: [...by('footer'), <script key="safe" dangerouslySetInnerHTML={{ __html: SAFE_MODE_JS }} />] };
}
/** Page-, post-, category-, tag- and path-scoped entries (rendered inside the page body). */
export async function ScopedCode({ ctx }: { ctx: PageCtx }) {
  const list = (await loadCode()).filter((e) => e.scope.kind !== 'global' && e.location !== 'inline' && codeApplies(e, ctx));
  return <>{list.map((e) => node(e, e.type === 'css' ? 'footer' : at(e) === 'head' ? 'footer' : at(e)))}</>;
}
/** Published inline HTML snippets that trusted "snippet" blocks may reference. */
export async function snippetMap(ids: string[]) {
  if (!ids.length) return {};
  const all = await loadCode();
  return Object.fromEntries(all.filter((e) => e.type === 'html' && e.location === 'inline' && ids.includes(e.id)).map((e) => [e.id, e.content]));
}
