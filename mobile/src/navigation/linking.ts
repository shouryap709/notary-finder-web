import { LinkingOptions } from '@react-navigation/native';
import { RootStackParamList } from '../../App';

/**
 * Deep-link configuration for the notaryfinder:// URL scheme.
 *   notaryfinder://job/:id          → JobDetail
 *   notaryfinder://notification/:id → Notifications
 * Push notifications carrying a `link` payload (e.g. "notaryfinder://job/abc")
 * open the matching screen on cold start, foreground, and background.
 */
export const linking: LinkingOptions<RootStackParamList> = {
  prefixes: ['notaryfinder://', 'https://notaryfinder.com'],
  config: {
    screens: {
      JobDetail: 'job/:jobId',
      Notifications: 'notification/:id',
      Chat: 'chat/:jobId',
      PostJob: 'post-job',
      Main: {
        screens: {
          Home: 'home',
          Bids: 'bids',
          MyJobs: 'my-jobs',
          Messages: 'messages',
          Profile: 'profile',
        },
      },
    },
  },
};
