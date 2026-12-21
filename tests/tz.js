// Relance tous les tests dans des fuseaux horaires extrêmes (0.70.38). Lancer : npm run test:tz
// La variable TZ de l'environnement est ignorée par Node sous Windows : on la fixe dans le processus, avant tout calcul de date.
import { execFileSync } from 'node:child_process';
const ZONES = ['UTC', 'America/Los_Angeles', 'Pacific/Honolulu', 'Asia/Kathmandu', 'Pacific/Kiritimati', 'Australia/Lord_Howe'];
let bad = 0;
for (const tz of ZONES) {
  try {
    const out = execFileSync(process.execPath, ['--input-type=module', '-e', `process.env.TZ=${JSON.stringify(tz)}; await import('./tests/run.js');`], { encoding: 'utf8' });
    console.log(tz.padEnd(22), out.trim().split('\n').pop());
  } catch (e) { bad++; console.log(tz.padEnd(22), 'ÉCHEC'); console.log(String(e.stdout || '').split('\n').filter((l) => l.startsWith('ÉCHEC')).join('\n')); }
}
process.exit(bad ? 1 : 0);
