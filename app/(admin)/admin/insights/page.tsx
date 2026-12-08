'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api } from '@/lib/firebase/client';
import { fmtDate } from '@/lib/utils';
import { PageHead, Spinner } from '@/components/admin/ui';

const cell = (c: unknown) => { const s = String(c); return `"${(/^[=+\-@]/.test(s) ? "'" + s : s).replace(/"/g, '""')}"`; };

function Breakdown({ title, rows }: { title: string; rows: [string, number][] }) {
  const total = rows.reduce((n, [, v]) => n + v, 0);
  return (
    <section className="a-card"><h2>{title}</h2>
      {total ? <ul className="a-meters">{rows.map(([name, v]) => <li key={name}><span>{name}</span><span>{v} · {Math.round((v / total) * 100)}%</span><i style={{ width: `${(v / total) * 100}%` }} /></li>)}</ul> : <p className="a-help">Nothing yet for this period.</p>}
    </section>
  );
}

export default function Insights() {
  const [range, setRange] = useState(30), [data, setData] = useState<any>(null), [err, setErr] = useState('');
  useEffect(() => {
    let live = true;
    setErr('');
    api(`/api/admin/stats?days=${range}`, undefined, 'GET').then((d) => live && setData(d)).catch((e) => live && setErr(e.message));
    return () => { live = false; };
  }, [range]);
  if (err) return <div className="a-page"><p className="a-err">{err}</p></div>;
  if (!data) return <div className="a-center"><Spinner /></div>;
  const t = data.totals, max = Math.max(1, ...data.days.map((d: any) => d.views));
  const change = data.previousViews ? Math.round(((t.views - data.previousViews) / data.previousViews) * 100) : null;
  const download = () => {
    const rows = [['Article', 'Published', `Views, last ${data.range} days`, 'Views, all time', 'Finished reads', 'Applause'], ...data.posts.map((p: any) => [p.title, fmtDate(p.publishedAt), p.recent, p.views, p.reads, p.likes])];
    const url = URL.createObjectURL(new Blob(['﻿' + rows.map((r) => r.map(cell).join(',')).join('\n')], { type: 'text/csv' }));
    const a = document.createElement('a'); a.href = url; a.download = 'insights.csv'; a.click(); URL.revokeObjectURL(url);
  };
  return (
    <div className="a-page">
      <PageHead title="Insights" sub="Anonymous counts, no cookies. Your own visits are left out. Days are counted in UTC." />
      <div className="a-row wrap" role="group" aria-label="Period">{[7, 30, 90].map((n) => <button key={n} type="button" className={n === range ? 'a-btn sm primary' : 'a-btn sm'} aria-pressed={n === range} onClick={() => setRange(n)}>{n} days</button>)}</div>
      <div className="a-stats">
        <div className="a-stat"><strong>{t.views}</strong><span>Views{change === null ? '' : ` · ${change >= 0 ? '+' : ''}${change}% on the previous ${data.range} days`}</span></div>
        <div className="a-stat"><strong>{t.reads}</strong><span>Finished reads{t.views ? ` · ${Math.min(100, Math.round((t.reads / t.views) * 100))}% of views` : ''}</span></div>
        <div className="a-stat"><strong>{t.likes}</strong><span>Applause</span></div>
        {data.subscribers ? <div className="a-stat"><strong>{data.subscribers.total}</strong><span>Subscribers · {data.subscribers.recent} new</span></div> : null}
        {data.comments ? <div className="a-stat"><strong>{data.comments.approved}</strong><span>Comments · {data.comments.pending} waiting</span></div> : null}
      </div>
      <section className="a-card"><h2>Views per day</h2>
        <div className="a-bars" role="img" aria-label={`Daily views over ${data.range} days, busiest day ${max}`}>{data.days.map((d: any) => <span key={d.day} title={`${d.day}: ${d.views} views`} style={{ height: `${Math.max(2, (d.views / max) * 100)}%` }} />)}</div>
        <p className="a-help">{data.days[0].day} to {data.days[data.days.length - 1].day} · {t.views ? `busiest day ${max} views` : 'no views yet'}</p></section>
      {data.sources.length || data.devices.length ? <div className="a-cols"><Breakdown title="Where readers came from" rows={data.sources} /><Breakdown title="Devices" rows={data.devices} /></div> : null}
      <div className="a-row"><button type="button" className="a-btn sm" onClick={download} disabled={!data.posts.length}>Download CSV</button></div>
      <div className="table-wrap"><table className="a-table"><thead><tr><th>Article</th><th>Published</th><th>Last {data.range} days</th><th>All views</th><th>Finished</th><th>Applause</th></tr></thead><tbody>
        {data.posts.map((p: any) => <tr key={p.id}><td><Link className="a-rowtitle" href={`/admin/${p.type === 'page' ? 'pages' : 'posts'}/${p.id}`}>{p.title}</Link></td><td>{fmtDate(p.publishedAt)}</td><td>{p.recent}</td><td>{p.views}</td><td>{p.reads}</td><td>{p.likes}</td></tr>)}
      </tbody></table></div>
    </div>
  );
}
