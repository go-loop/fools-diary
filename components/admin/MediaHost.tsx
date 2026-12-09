'use client';
import { createContext, useCallback, useContext, useState } from 'react';
import type { Media } from '@/lib/types';
import { Modal } from './ui';
import { MediaLibrary } from './MediaLibrary';

const Ctx = createContext<{ pick: () => Promise<Media | null> }>({ pick: async () => null });
/** Opens the media library as a modal and resolves with the chosen file (or null). */
export const useMediaPicker = () => useContext(Ctx).pick;
export function MediaHost({ children }: { children: React.ReactNode }) {
  const [res, setRes] = useState<((m: Media | null) => void) | null>(null);
  const pick = useCallback(() => new Promise<Media | null>((r) => setRes(() => r)), []);
  const done = (m: Media | null) => { res?.(m); setRes(null); };
  return <Ctx.Provider value={{ pick }}>{children}{res ? <Modal title="Media library" wide onClose={() => done(null)}><MediaLibrary mode="picker" onPick={done} /></Modal> : null}</Ctx.Provider>;
}
