import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { supabase, unreadNotifCount, currentUserId } from './lib/supabase';

type NotifValue = { count: number; refresh: () => void };

const NotifContext = createContext<NotifValue>({ count: 0, refresh: () => {} });

export function NotifProvider({ children }: { children: React.ReactNode }) {
  const [count, setCount] = useState(0);

  const refresh = useCallback(() => {
    unreadNotifCount().then(setCount).catch(() => {});
  }, []);

  useEffect(() => {
    let channel: any;
    currentUserId().then(uid => {
      if (!uid) return;
      refresh();
      // Live badge updates on new / changed notifications for this user.
      channel = supabase
        .channel('notif:' + uid)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'notifications', filter: 'user_id=eq.' + uid }, () => refresh())
        .subscribe();
    });
    return () => { if (channel) supabase.removeChannel(channel); };
  }, [refresh]);

  const value = useMemo(() => ({ count, refresh }), [count, refresh]);
  return <NotifContext.Provider value={value}>{children}</NotifContext.Provider>;
}

export function useNotif() { return useContext(NotifContext); }
