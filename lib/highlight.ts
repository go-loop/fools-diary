import hljs from 'highlight.js/lib/core';
import javascript from 'highlight.js/lib/languages/javascript';
import typescript from 'highlight.js/lib/languages/typescript';
import python from 'highlight.js/lib/languages/python';
import bash from 'highlight.js/lib/languages/bash';
import json from 'highlight.js/lib/languages/json';
import xml from 'highlight.js/lib/languages/xml';
import css from 'highlight.js/lib/languages/css';
import latex from 'highlight.js/lib/languages/latex';
import haskell from 'highlight.js/lib/languages/haskell';
import cpp from 'highlight.js/lib/languages/cpp';
import rust from 'highlight.js/lib/languages/rust';
import julia from 'highlight.js/lib/languages/julia';
import ocaml from 'highlight.js/lib/languages/ocaml';
import sql from 'highlight.js/lib/languages/sql';
import markdown from 'highlight.js/lib/languages/markdown';
import yaml from 'highlight.js/lib/languages/yaml';
import { escapeHtml } from './utils';

const L: Record<string, any> = { javascript, typescript, python, bash, json, xml, css, latex, haskell, cpp, rust, julia, ocaml, sql, markdown, yaml };
Object.entries(L).forEach(([k, v]) => hljs.registerLanguage(k, v));
export const LANGUAGES = ['plaintext', ...Object.keys(L)];
export function highlight(code: string, lang?: string) {
  try { if (lang && L[lang]) return hljs.highlight(code, { language: lang, ignoreIllegals: true }).value; } catch (e) { /* fall through */ }
  return escapeHtml(code);
}
