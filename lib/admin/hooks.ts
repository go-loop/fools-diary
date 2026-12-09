'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Query, onSnapshot } from 'firebase/firestore';

/** Live Firestore query → array of { id, ...data }. Pass a builder that returns null to skip. */
export function useQuery<T = any>(make: () => Query | null, deps: any[]) {
  const [data, setData] = useState<(T & { id: string })[] | null>(null), [error, setError] = useState<string | null>(null);
  useEffect(() => {
    setData(null);
    const q = make(); if (!q) return;
    return onSnapshot(q, (s) => { setError(null); setData(s.docs.map((d) => ({ id: d.id, ...d.data() }) as any)); }, (e) => setError(e.message));
  }, deps); // eslint-disable-line
  return { data, error, loading: data === null && !error };
}

/** Undo/redo for a value. Rapid edits with the same key are coalesced into a single history step. */
export function useHistory<T>(initial: T) {
  const st = useRef({ v: initial, past: [] as T[], future: [] as T[] }), last = useRef({ k: '', t: 0 });
  const [, tick] = useState(0);
  const set = useCallback((fn: T | ((p: T) => T), key = '') => {
    const s = st.current, nv = typeof fn === 'function' ? (fn as any)(s.v) : fn;
    if (nv === s.v) return;
    const now = Date.now(), co = !!key && last.current.k === key && now - last.current.t < 900;
    last.current = { k: key, t: now };
    st.current = { v: nv, past: co ? s.past : [...s.past.slice(-99), s.v], future: [] };
    tick((n) => n + 1);
  }, []);
  const undo = useCallback(() => { const s = st.current; if (!s.past.length) return; st.current = { v: s.past[s.past.length - 1], past: s.past.slice(0, -1), future: [s.v, ...s.future] }; last.current.k = ''; tick((n) => n + 1); }, []);
  const redo = useCallback(() => { const s = st.current; if (!s.future.length) return; st.current = { v: s.future[0], past: [...s.past, s.v], future: s.future.slice(1) }; last.current.k = ''; tick((n) => n + 1); }, []);
  const reset = useCallback((v: T) => { st.current = { v, past: [], future: [] }; tick((n) => n + 1); }, []);
  return { value: st.current.v, set, undo, redo, reset, canUndo: st.current.past.length > 0, canRedo: st.current.future.length > 0 };
}
