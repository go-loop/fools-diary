'use client';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import type { PublicComment } from '@/lib/types';
import { dateLocale, fill, strings } from '@/lib/i18n';
import { fmtDate } from '@/lib/utils';
import { Avatar } from './Avatar';

const store = {
  get: (k: string) => { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set: (k: string, v: string) => { try { localStorage.setItem(k, v); } catch (e) { /* private mode */ } },
};
async function send(url: string, body?: unknown) {
  const res = await fetch(url, body === undefined ? undefined : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const j = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(j.error || 'Something went wrong.');
  return j;
}

export function ReadingProgress() {
  const bar = useRef<HTMLDivElement>(null), [top, setTop] = useState(false);
  useEffect(() => {
    const on = () => {
      const el = document.querySelector('article.post') as HTMLElement | null;
      if (!el || !bar.current) return;
      const r = el.getBoundingClientRect(), total = r.height - innerHeight;
      bar.current.style.transform = `scaleX(${total <= 0 ? 1 : Math.min(1, Math.max(0, -r.top / total))})`;
      setTop(scrollY > innerHeight * 1.5);
    };
    on(); addEventListener('scroll', on, { passive: true }); addEventListener('resize', on);
    return () => { removeEventListener('scroll', on); removeEventListener('resize', on); };
  }, []);
  return <><div className="read-progress" aria-hidden="true"><div ref={bar} /></div>{top ? <button type="button" className="to-top" onClick={() => scrollTo({ top: 0 })} aria-label="Back to top">↑</button> : null}</>;
}

/** Adds a copy button to every code block on the page. */
export function CodeCopy({ lang }: { lang?: string }) {
  const path = usePathname();
  useEffect(() => {
    const t = strings(lang), added: HTMLElement[] = [];
    // The button is appended to a wrapper React renders for us; React's own nodes are never moved.
    document.querySelectorAll<HTMLElement>('article.post .code-wrap').forEach((wrap) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'code-copy'; b.textContent = t.copyCode;
      b.onclick = () => navigator.clipboard?.writeText(wrap.querySelector('code')?.textContent || '').then(() => { b.textContent = t.copied; setTimeout(() => (b.textContent = t.copyCode), 1600); });
      wrap.appendChild(b); added.push(b);
    });
    return () => added.forEach((b) => b.remove());
  }, [path, lang]);
  return null;
}

let landed = false; // document.referrer describes how the visit began, so use it only once

export function ViewPing({ postId }: { postId: string }) {
  useEffect(() => {
    if (store.get('fd-staff')) return; // writers' own visits are not readership
    const today = new Date().toISOString().slice(0, 10), opened = Date.now();
    const once = (kind: 'view' | 'read', more?: object) => {
      const key = `fd-${kind}-${postId}`;
      if (store.get(key) === today) return;
      store.set(key, today);
      send('/api/engage', { postId, kind, ...more }).catch(() => {});
    };
    const view = setTimeout(() => {
      let ref = landed ? 'internal' : '';
      try { if (!ref && document.referrer) ref = new URL(document.referrer).origin; } catch (e) { /* unknown */ }
      once('view', { ref, tag: new URLSearchParams(location.search).get('utm_source') });
      landed = true;
    }, 5000);
    // A finished read: the end of the text came into view, counted no sooner than 20 seconds after opening.
    let read: ReturnType<typeof setTimeout> | undefined;
    const end = document.querySelector('[data-read-end]');
    const watch = end ? new IntersectionObserver(([x]) => {
      if (!x.isIntersecting || read) return;
      read = setTimeout(() => once('read'), Math.max(0, 20000 - (Date.now() - opened)));
    }) : null;
    if (end) watch!.observe(end);
    return () => { clearTimeout(view); clearTimeout(read); watch?.disconnect(); };
  }, [postId]);
  return null;
}

export function ActionBar({ postId, title, url, lang, likes, share }: { postId: string; title: string; url: string; lang?: string; likes: boolean; share: boolean }) {
  const t = strings(lang), [count, setCount] = useState<number | null>(null), [liked, setLiked] = useState(false), [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!likes) return;
    setLiked(!!store.get(`fd-like-${postId}`));
    send(`/api/engage?post=${encodeURIComponent(postId)}`).then((j) => setCount(j.likes)).catch(() => {});
  }, [postId, likes]);
  const like = () => {
    if (liked) return;
    setLiked(true); setCount((c) => (c ?? 0) + 1); store.set(`fd-like-${postId}`, '1');
    send('/api/engage', { postId, kind: 'like' }).catch(() => { setLiked(false); setCount((c) => (c ?? 1) - 1); store.set(`fd-like-${postId}`, ''); });
  };
  const copy = () => navigator.clipboard?.writeText(url).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1800); });
  const native = () => (navigator.share ? navigator.share({ title, url }).catch(() => {}) : copy());
  const u = encodeURIComponent(url), tt = encodeURIComponent(title);
  if (!likes && !share) return null;
  return (
    <div className="actions">
      {likes ? <button type="button" className="btn like" onClick={like} aria-pressed={liked}><span aria-hidden="true">{liked ? '♥' : '♡'}</span> {liked ? t.liked : t.like}{count ? <span className="like-count">{count}</span> : null}</button> : null}
      {share ? (
        <div className="share">
          <button type="button" className="btn" onClick={native}>{t.share}</button>
          <button type="button" className="btn" onClick={copy}><span aria-live="polite">{copied ? t.copied : t.copyLink}</span></button>
          <a className="btn" href={`https://wa.me/?text=${tt}%20${u}`} target="_blank" rel="noopener noreferrer">WhatsApp</a>
          <a className="btn" href={`https://x.com/intent/post?text=${tt}&url=${u}`} target="_blank" rel="noopener noreferrer">X</a>
          <a className="btn" href={`mailto:?subject=${tt}&body=${u}`}>{t.email}</a>
        </div>
      ) : null}
    </div>
  );
}

function CommentForm({ postId, parent, lang, onDone, onCancel }: { postId: string; parent: PublicComment | null; lang?: string; onDone: (status: string) => void; onCancel?: () => void }) {
  const t = strings(lang), started = useRef(Date.now());
  const [f, setF] = useState({ name: '', email: '', body: '', website_url: '' }), [busy, setBusy] = useState(false), [err, setErr] = useState('');
  useEffect(() => { setF((x) => ({ ...x, name: x.name || store.get('fd-name') || '', email: x.email || store.get('fd-email') || '' })); }, []);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setErr('');
    try {
      const r = await send('/api/comments', { ...f, postId, parentId: parent?.id || null, elapsedMs: Date.now() - started.current });
      store.set('fd-name', f.name); store.set('fd-email', f.email);
      setF({ ...f, body: '' }); started.current = Date.now(); onDone(r.status);
    } catch (x: any) { setErr(x.message); }
    setBusy(false);
  };
  const id = parent?.id || 'new';
  return (
    <form className="comment-form" onSubmit={submit}>
      {parent ? <p className="muted">{fill(t.replyingTo, { name: parent.name })}</p> : null}
      <div className="cf-row">
        <label htmlFor={`cn-${id}`}>{t.name}<input id={`cn-${id}`} type="text" required maxLength={60} autoComplete="name" value={f.name} onChange={set('name')} /></label>
        <label htmlFor={`ce-${id}`}>{t.email}<input id={`ce-${id}`} type="email" required maxLength={254} autoComplete="email" value={f.email} onChange={set('email')} /><small>{t.emailPrivate}</small></label>
      </div>
      <label htmlFor={`cb-${id}`}>{t.comment}<textarea id={`cb-${id}`} required rows={parent ? 3 : 5} maxLength={3000} value={f.body} onChange={set('body')} /><small>{t.mathHint}</small></label>
      <div className="hp" aria-hidden="true"><label>Leave this empty<input type="text" tabIndex={-1} autoComplete="off" value={f.website_url} onChange={set('website_url')} /></label></div>
      {err ? <p className="form-err" role="alert">{err}</p> : null}
      <div className="cf-actions"><button className="btn btn-primary" disabled={busy}>{busy ? t.sending : t.post}</button>{onCancel ? <button type="button" className="btn" onClick={onCancel}>{t.cancel}</button> : null}</div>
    </form>
  );
}

/** Comments load only when the reader scrolls near them, which keeps articles fast. */
export function Comments({ postId, lang }: { postId: string; lang?: string }) {
  const t = strings(lang), ref = useRef<HTMLElement>(null);
  const [list, setList] = useState<PublicComment[] | null>(null), [open, setOpen] = useState(true), [failed, setFailed] = useState(false), [reply, setReply] = useState<string | null>(null), [note, setNote] = useState('');
  const load = useCallback(() => {
    setFailed(false);
    send(`/api/comments?post=${encodeURIComponent(postId)}`).then((j) => { setList(j.comments); setOpen(j.open); }).catch(() => setFailed(true));
  }, [postId]);
  useEffect(() => {
    if (!ref.current || typeof IntersectionObserver === 'undefined') { load(); return; }
    const io = new IntersectionObserver((es) => { if (es[0].isIntersecting) { io.disconnect(); load(); } }, { rootMargin: '600px' });
    io.observe(ref.current);
    return () => io.disconnect();
  }, [load]);
  const done = (status: string) => { setReply(null); setNote(status === 'approved' ? t.posted : t.held); if (status === 'approved') load(); };
  const item = (c: PublicComment, children: PublicComment[] = []) => (
    <li key={c.id} id={`comment-${c.id}`}>
      <div className="comment">
        <Avatar seed={c.avatar || c.name} size={c.parentId ? 32 : 42} />
        <div className="comment-main">
          <p className="comment-head"><strong>{c.name}</strong>{c.isStaff ? <span className="badge">{t.author}</span> : null}<time dateTime={new Date(c.createdAt).toISOString()}>{fmtDate(c.createdAt, undefined, dateLocale(lang))}</time></p>
          {/* Server-rendered from plain text: escaped, with KaTeX in untrusted mode. */}
          <div className="comment-body" dangerouslySetInnerHTML={{ __html: c.html }} />
          {open && !c.parentId ? <button type="button" className="link-btn" onClick={() => setReply(reply === c.id ? null : c.id)}>{t.reply}</button> : null}
        </div>
      </div>
      {children.length ? <ol className="replies">{children.map((r) => item(r))}</ol> : null}
      {reply === c.id ? <CommentForm postId={postId} parent={c} lang={lang} onDone={done} onCancel={() => setReply(null)} /> : null}
    </li>
  );
  return (
    <section className="comments" id="comments" ref={ref} aria-label={t.comments}>
      <h2>{t.comments}{list?.length ? ` (${list.length})` : ''}</h2>
      {failed ? <p className="muted">{t.loadFailed} <button type="button" className="link-btn" onClick={load}>{t.retry}</button></p> : null}
      {list && !list.length && open ? <p className="muted">{t.noComments}</p> : null}
      {list?.length ? <ol className="comment-list">{list.filter((c) => !c.parentId).map((c) => item(c, list.filter((r) => r.parentId === c.id)))}</ol> : null}
      {note ? <p className="form-ok" role="status">{note}</p> : null}
      {!open ? <p className="muted">{t.closed}</p> : <><h3>{t.leaveComment}</h3><CommentForm postId={postId} parent={null} lang={lang} onDone={done} /></>}
    </section>
  );
}

export function SubscribeForm({ lang, heading, blurb, id = 'sub' }: { lang?: string; heading?: string; blurb?: string; id?: string }) {
  const t = strings(lang), [email, setEmail] = useState(''), [hp, setHp] = useState(''), [state, setState] = useState<'idle' | 'busy' | 'done'>('idle'), [err, setErr] = useState('');
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setState('busy'); setErr('');
    try { await send('/api/newsletter/subscribe', { email, website_url: hp }); setState('done'); }
    catch (x: any) { setErr(x.message); setState('idle'); }
  };
  return (
    <div className="subscribe">
      {heading ? <p className="subscribe-title">{heading}</p> : null}
      {blurb ? <p className="muted">{blurb}</p> : null}
      {state === 'done' ? <p className="form-ok" role="status">{t.checkInbox}</p> : (
        <form onSubmit={submit}>
          <label className="sr-only" htmlFor={id}>{t.yourEmail}</label>
          <input id={id} type="email" required placeholder={t.yourEmail} autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <div className="hp" aria-hidden="true"><input type="text" tabIndex={-1} autoComplete="off" aria-label="Leave this empty" value={hp} onChange={(e) => setHp(e.target.value)} /></div>
          <button className="btn btn-primary" disabled={state === 'busy'}>{t.subscribe}</button>
        </form>
      )}
      {err ? <p className="form-err" role="alert">{err}</p> : null}
    </div>
  );
}

/** The button on the confirm / unsubscribe pages (a click is required, so mail scanners cannot trigger it). */
export function NewsletterAction({ action, lang }: { action: 'confirm' | 'unsubscribe'; lang?: string }) {
  const t = strings(lang), [state, setState] = useState<'idle' | 'busy' | 'done'>('idle'), [err, setErr] = useState('');
  const go = async () => {
    setState('busy'); setErr('');
    const q = new URLSearchParams(location.search);
    q.set('action', action);
    try { await send(`/api/newsletter/manage?${q.toString()}`, {}); setState('done'); }
    catch (x: any) { setErr(x.message); setState('idle'); }
  };
  if (state === 'done') return <p className="form-ok" role="status">{action === 'confirm' ? t.confirmed : t.unsubbed}</p>;
  return <><button type="button" className="btn btn-primary" onClick={go} disabled={state === 'busy'}>{action === 'confirm' ? t.confirmButton : t.unsubButton}</button>{err ? <p className="form-err" role="alert">{err}</p> : null}</>;
}
