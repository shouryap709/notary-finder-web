import { DeviceEventEmitter } from 'react-native';
import { Role } from '../RoleContext';
import { navigate } from '../navigation/navRef';

// Lazily required so the bundle still runs before the native module is linked.
let QuickActions: any = null;
try { QuickActions = require('react-native-quick-actions').default; } catch {}

const ITEMS: Record<Role, any[]> = {
  customer: [
    { type: 'post-job', title: 'Post a job', userInfo: { route: 'PostJob' } },
  ],
  notary: [
    { type: 'open-jobs', title: 'View open jobs', userInfo: { route: 'Main' } },
    { type: 'my-bids', title: 'My active bids', userInfo: { route: 'Bids' } },
  ],
};

function handle(item: any) {
  const route = item?.userInfo?.route;
  if (route === 'Bids') navigate('Main', { screen: 'Bids' });
  else if (route) navigate(route as any);
}

/** Register role-appropriate home-screen shortcuts + their tap handler. */
export function setupQuickActions(role: Role) {
  if (!QuickActions) return () => {};
  try { QuickActions.setShortcutItems(ITEMS[role]); } catch {}
  // Handle a shortcut that launched the app from a cold start.
  QuickActions.popInitialAction?.().then((item: any) => { if (item) handle(item); }).catch(() => {});
  const sub = DeviceEventEmitter.addListener('quickActionShortcut', handle);
  return () => sub.remove();
}
