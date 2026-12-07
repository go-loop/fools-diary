'use client';
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { addDoc, collection, doc, onSnapshot, setDoc } from 'firebase/firestore';
import { fbDb, revalidate } from '@/lib/firebase/client';
import { DEFAULT_SETTINGS } from '@/lib/defaults';
import { deepMerge } from '@/lib/utils';
import type { SiteSettings } from '@/lib/types';
import { useAuth } from './AuthProvider';

interface Site { settings: SiteSettings; ready: boolean; save: (next: SiteSettings, label?: string) => Promise<void> }
const Ctx = createContext<Site>({ settings: DEFAULT_SETTINGS, ready: false, save: async () => {} });
export const useSite = () => useContext(Ctx);

export function SiteProvider({ children }: { children: React.ReactNode }) {
  const { user, role } = useAuth();
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SETTINGS), [ready, setReady] = useState(false);
  useEffect(() => {
    if (!user || !role) return;
    return onSnapshot(doc(fbDb(), 'settings', 'site'), (s) => { setSettings(deepMerge(DEFAULT_SETTINGS, s.data() || {})); setReady(true); }, () => setReady(true));
  }, [user, role]);
  /** Writes the settings, records a history snapshot (for rollback) and refreshes the public site's caches. */
  const save = useCallback(async (next: SiteSettings, label = 'Settings updated') => {
    await setDoc(doc(fbDb(), 'settings', 'site'), JSON.parse(JSON.stringify(next)));
    await addDoc(collection(fbDb(), 'settingsHistory'), { at: Date.now(), by: user?.email || user?.uid || '', label, data: JSON.stringify(next) });
    await revalidate(['settings']);
  }, [user]);
  return <Ctx.Provider value={{ settings, ready, save }}>{children}</Ctx.Provider>;
}
