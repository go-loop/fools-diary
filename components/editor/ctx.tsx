'use client';
import { createContext, useContext } from 'react';
import type { Block, BlockStyle, Dict, Media, ReusableBlock, SiteSettings } from '@/lib/types';
import type { RenderCtx } from '@/lib/render-ctx';

export interface InsertTarget { afterId?: string | null; parentId?: string | null; replaceId?: string }
export interface EditorApi {
  blocks: Block[]; selectedId: string | null; select: (id: string | null) => void;
  patch: (id: string, p: { attrs?: Dict; style?: BlockStyle; children?: Block[] }, key?: string) => void;
  remove: (id: string) => void; move: (id: string, d: -1 | 1) => void; duplicate: (id: string) => void; reorder: (from: string, to: string) => void;
  insert: (block: Block, t: InsertTarget) => void; splitBlock: (id: string, before: string, after: string) => void; removeAndFocusPrev: (id: string) => void;
  openInserter: (t: InsertTarget) => void; pickMedia: () => Promise<Media | null>; askText: (title: string, initial?: string, label?: string) => Promise<string | null>;
  editMath: (latex: string) => Promise<string | null>; toReusable: (id: string) => void;
  /** Admin-only: show LaTeX source instead of rendered maths. toggleRawMath is undefined where the editor does not offer the toggle. */
  rawMath: boolean; toggleRawMath?: () => void;
  renderCtx: RenderCtx; settings: SiteSettings; role: string; reusable: Record<string, ReusableBlock>; macroNames: string[];
  dragId: string | null; setDragId: (id: string | null) => void; undo: () => void; redo: () => void; canUndo: boolean; canRedo: boolean;
}
export const EdCtx = createContext<EditorApi>(null as any);
export const useEd = () => useContext(EdCtx);
