import { APP_VERSION } from './core.ts';
const v = document.getElementById('version');
if (v) v.textContent = 'v' + APP_VERSION;
