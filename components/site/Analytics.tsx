'use client';
import React, { useEffect, useState } from 'react';
import { strings } from '@/lib/i18n';

const KEY = 'fd-consent';
const read = (k: string) => { try { return localStorage.getItem(k); } catch (e) { return null; } };

function dropCookies() {
  const parts = location.hostname.split('.');
  const domains = ['', ...parts.map((_, i) => `; domain=.${parts.slice(i).join('.')}`)];
  document.cookie.split(';').map((c) => c.split('=')[0].trim()).filter((n) => n.startsWith('_ga'))
    .forEach((n) => domains.forEach((d) => { document.cookie = `${n}=; max-age=0; path=/${d}`; }));
}

/** Google Analytics. With `ask` on, nothing is requested from Google until the reader accepts. */
export function Analytics({ id, ask, lang }: { id: string; ask: boolean; lang?: string }) {
  const t = strings(lang), [choice, setChoice] = useState<string | null>(null), [state, setState] = useState<'wait' | 'reader' | 'staff'>('wait');
  useEffect(() => { setChoice(read(KEY)); setState(read('fd-staff') ? 'staff' : 'reader'); }, []);
  const allowed = state === 'reader' && (!ask || choice === 'yes');
  useEffect(() => {
    const w = window as any;
    w[`ga-disable-${id}`] = !allowed;
    if (!allowed || document.getElementById('fd-ga')) return;
    w.dataLayer = w.dataLayer || [];
    w.gtag = function () { w.dataLayer.push(arguments); }; // gtag needs the arguments object itself
    w.gtag('js', new Date());
    w.gtag('config', id);
    const s = document.createElement('script');
    s.id = 'fd-ga'; s.async = true; s.src = `https://www.googletagmanager.com/gtag/js?id=${id}`;
    document.head.appendChild(s);
  }, [allowed, id]);
  const choose = (v: string | null) => {
    try { v ? localStorage.setItem(KEY, v) : localStorage.removeItem(KEY); } catch (e) { /* private mode */ }
    if (v === 'no') dropCookies();
    setChoice(v);
  };
  if (!ask || state !== 'reader') return null;
  if (choice) return <p className="consent-link"><button type="button" className="link-btn" onClick={() => choose(null)}>{t.cookieChoices}</button></p>;
  return (
    <div className="consent" role="region" aria-label={t.cookieChoices}>
      <p>{t.consentText}</p>
      <div><button type="button" className="btn" onClick={() => choose('no')}>{t.decline}</button><button type="button" className="btn" onClick={() => choose('yes')}>{t.accept}</button></div>
    </div>
  );
}
