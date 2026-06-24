import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type Role = 'notary' | 'customer';

type RoleValue = { role: Role; setRole: (r: Role) => void };

const STORAGE_KEY = 'userRole';
const RoleContext = createContext<RoleValue>({ role: 'notary', setRole: () => {} });

export function RoleProvider({ children }: { children: React.ReactNode }) {
  const [role, setRoleState] = useState<Role>('notary');

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then(v => { if (v === 'notary' || v === 'customer') setRoleState(v); });
  }, []);

  const setRole = (r: Role) => { setRoleState(r); AsyncStorage.setItem(STORAGE_KEY, r).catch(() => {}); };

  const value = useMemo(() => ({ role, setRole }), [role]);
  return <RoleContext.Provider value={value}>{children}</RoleContext.Provider>;
}

export function useRole() { return useContext(RoleContext); }
