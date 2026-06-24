/**
 * Thin wrapper around react-native-haptic-feedback with a global on/off
 * preference persisted in AsyncStorage. Import the helpers anywhere; they
 * are no-ops when the user has disabled haptics in Settings.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import ReactNativeHapticFeedback from 'react-native-haptic-feedback';

const STORAGE_KEY = 'nf_haptics_enabled';
let enabled = true;

const options = { enableVibrateFallback: true, ignoreAndroidSystemSettings: false };

/** Load the saved preference once at app start. */
export async function loadHapticsPref(): Promise<boolean> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (raw != null) enabled = raw === '1';
  } catch {}
  return enabled;
}

export function isHapticsEnabled() { return enabled; }

export async function setHapticsEnabled(v: boolean) {
  enabled = v;
  try { await AsyncStorage.setItem(STORAGE_KEY, v ? '1' : '0'); } catch {}
}

function trigger(type: string) {
  if (!enabled) return;
  try { ReactNativeHapticFeedback.trigger(type, options); } catch {}
}

/** Light tap — primary CTA presses, bid success, accepted-bid notifications. */
export function hapticLight() { trigger('impactLight'); }

/** Heavy tap — errors and destructive-action confirmations. */
export function hapticHeavy() { trigger('impactHeavy'); }
