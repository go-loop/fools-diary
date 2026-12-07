'use client';
import { createContext, useContext, useEffect, useState } from 'react';
import { User, onAuthStateChanged, signOut } from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import { fbAuth, fbDb } from '@/lib/firebase/client';
import type { Role } from '@/lib/types';

interface Auth { user: User | null; role: Role | null; ready: boolean; logout: () => Promise<void>; refresh: () => Promise<void> }
const Ctx = createContext<Auth>({ user: null, role: null, ready: false, logout: async () => {}, refresh: async () => {} });
export const useAuth = () => useContext(Ctx);
export const can = (role: Role | null, ...allowed: Role[]) => !!role && allowed.includes(role);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null), [role, setRole] = useState<Role | null>(null), [ready, setReady] = useState(false);
  const read = async (u: User | null) => { setUser(u); setRole(u ? (((await u.getIdTokenResult()).claims.role as Role) || null) : null); setReady(true); };
  useEffect(() => onAuthStateChanged(fbAuth(), (u) => { read(u); }), []);
  // If an administrator changes this user's role, pick up the new custom claim without a manual sign-out.
  useEffect(() => {
    if (!user) return;
    return onSnapshot(doc(fbDb(), 'users', user.uid), async (s) => {
      const r = s.data()?.role;
      if (r && r !== role) { await user.getIdToken(true); await read(user); }
    }, () => {});
  }, [user, role]);
  return <Ctx.Provider value={{ user, role, ready, logout: () => signOut(fbAuth()), refresh: async () => { if (user) { await user.getIdToken(true); await read(user); } } }}>{children}</Ctx.Provider>;
}
