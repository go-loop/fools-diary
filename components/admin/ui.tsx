'use client';
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AlertTriangle, Check, X } from 'lucide-react';
import { cn } from '@/lib/utils';

type Toast = { id: number; msg: string; kind: 'ok' | 'err' };
interface Dialogs {
  toast: (msg: string, kind?: 'ok' | 'err') => void;
  confirm: (o: { title: string; body?: string; danger?: boolean; ok?: string }) => Promise<boolean>;
  ask: (o: { title: string; label?: string; initial?: string; placeholder?: string; ok?: string; multiline?: boolean }) => Promise<string | null>;
}
const Ctx = createContext<Dialogs>({ toast: () => {}, confirm: async () => false, ask: async () => null });
export const useDialogs = () => useContext(Ctx);
export const useToast = () => useContext(Ctx).toast;

export function Modal({ title, onClose, children, wide, footer }: { title: string; onClose: () => void; children: React.ReactNode; wide?: boolean; footer?: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    ref.current?.querySelector<HTMLElement>('input,textarea,select,button')?.focus();
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    addEventListener('keydown', k);
    return () => { removeEventListener('keydown', k); prev?.focus?.(); };
  }, []);
  return (
    <div className="a-modal-back" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={cn('a-modal', wide && 'wide')} role="dialog" aria-modal="true" aria-label={title} ref={ref}>
        <header><h2>{title}</h2><button className="a-icon" onClick={onClose} aria-label="Close"><X size={18} /></button></header>
        <div className="a-modal-body">{children}</div>
        {footer ? <footer>{footer}</footer> : null}
      </div>
    </div>
  );
}

export function DialogProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [dlg, setDlg] = useState<any>(null);
  const [text, setText] = useState('');
  const toast = useCallback((msg: string, kind: 'ok' | 'err' = 'ok') => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, msg, kind }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), kind === 'err' ? 7000 : 3500);
  }, []);
  const confirm = useCallback((o: any) => new Promise<boolean>((res) => setDlg({ ...o, type: 'confirm', res })), []);
  const ask = useCallback((o: any) => new Promise<string | null>((res) => { setText(o.initial || ''); setDlg({ ...o, type: 'ask', res }); }), []);
  const close = (v: any) => { dlg?.res(v); setDlg(null); };
  return (
    <Ctx.Provider value={{ toast, confirm, ask }}>
      {children}
      <div className="a-toasts" role="status" aria-live="polite">{toasts.map((t) => <div key={t.id} className={cn('a-toast', t.kind)}>{t.kind === 'ok' ? <Check size={16} /> : <AlertTriangle size={16} />}<span>{t.msg}</span></div>)}</div>
      {dlg ? (
        <Modal title={dlg.title} onClose={() => close(dlg.type === 'ask' ? null : false)}
          footer={<><button className="a-btn" onClick={() => close(dlg.type === 'ask' ? null : false)}>Cancel</button><button className={cn('a-btn', dlg.danger ? 'danger' : 'primary')} onClick={() => close(dlg.type === 'ask' ? text : true)}>{dlg.ok || (dlg.type === 'ask' ? 'OK' : 'Confirm')}</button></>}>
          {dlg.type === 'confirm' ? <p>{dlg.body}</p> : (
            <label className="a-field">{dlg.label ? <span>{dlg.label}</span> : null}
              {dlg.multiline ? <textarea value={text} rows={5} onChange={(e) => setText(e.target.value)} placeholder={dlg.placeholder} /> : <input value={text} onChange={(e) => setText(e.target.value)} placeholder={dlg.placeholder} onKeyDown={(e) => e.key === 'Enter' && close(text)} />}
            </label>
          )}
        </Modal>
      ) : null}
    </Ctx.Provider>
  );
}
export const Spinner = () => <span className="a-spin" role="status" aria-label="Loading" />;
export function Empty({ title, children }: { title: string; children?: React.ReactNode }) { return <div className="a-empty"><h3>{title}</h3>{children}</div>; }
export function Tabs({ tabs, value, onChange }: { tabs: [string, string][]; value: string; onChange: (v: string) => void }) {
  return <div className="a-tabs" role="tablist">{tabs.map(([k, l]) => <button key={k} role="tab" aria-selected={value === k} className={cn(value === k && 'on')} onClick={() => onChange(k)}>{l}</button>)}</div>;
}
export function PageHead({ title, children, sub }: { title: string; sub?: string; children?: React.ReactNode }) {
  return <header className="a-pagehead"><div><h1>{title}</h1>{sub ? <p>{sub}</p> : null}</div><div className="a-actions">{children}</div></header>;
}
