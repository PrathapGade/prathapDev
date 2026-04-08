'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type AuthUser = {
  id: number;
  email: string;
  tenantId: number | null;
  roles: string[];
  isSuperAdmin: boolean;
};

type State = {
  accessToken: string | null;
  user: AuthUser | null;
  activeTenantId: number | null;
  setAuth: (accessToken: string, user: AuthUser) => void;
  setActiveTenantId: (id: number | null) => void;
  logout: () => void;
};

export const useAuthStore = create<State>()(
  persist(
    (set) => ({
      accessToken: null,
      user: null,
      activeTenantId: null,
      setAuth: (accessToken, user) =>
        set({
          accessToken,
          user,
          activeTenantId: user.tenantId ?? null,
        }),
      setActiveTenantId: (id) => set({ activeTenantId: id }),
      logout: () => set({ accessToken: null, user: null, activeTenantId: null }),
    }),
    { name: 'vep-auth' }
  )
);
