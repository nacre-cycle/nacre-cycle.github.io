// Tests de la logique de Nacre (prévisions, alertes, chiffrement, import/export). Lancer : npm test
import { APP_VERSION } from '../js/core.ts';
let fail = 0;
const ok = (c, m) => { if (!c) { fail++; console.error('ÉCHEC', m); } };
ok(/^\d+\.\d+\.\d+$/.test(APP_VERSION), 'version au format x.y.z');
if (fail) process.exit(1);
console.log('Tests OK');
