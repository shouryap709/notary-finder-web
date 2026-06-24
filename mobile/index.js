/** @format */
import { AppRegistry } from 'react-native';
import './src/i18n';
import { initSentry } from './src/lib/sentry';
import App from './App';
import { name as appName } from './app.json';

initSentry();

AppRegistry.registerComponent(appName, () => App);
