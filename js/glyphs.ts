// Les perles de saisie (0.106) : un visage par humeur, un dessin par symptôme, une couleur par famille. Dessinés pour Nacre, dans le code.
// Le dessin ne porte jamais le sens à lui seul : le mot est toujours écrit dessous (lecteurs d'écran, daltonisme).
import { esc } from './core.ts';

type Tint = 'rose' | 'red' | 'peach' | 'gold' | 'mint' | 'blue' | 'lilac' | 'grey';
const EYES = '<circle cx="8.3" cy="10" r="1.15" fill="currentColor" stroke="none"/><circle cx="15.7" cy="10" r="1.15" fill="currentColor" stroke="none"/>';
const DOWN = '<path d="M6.8 9.8c.7 1.1 2.3 1.1 3 0M14.2 9.8c.7 1.1 2.3 1.1 3 0"/>', UP = '<path d="M6.8 10.6c.7-1.2 2.3-1.2 3 0M14.2 10.6c.7-1.2 2.3-1.2 3 0"/>';
const OPEN = '<path d="M7.8 13.4h8.4c-.3 2.6-2 4.2-4.2 4.2s-3.9-1.6-4.2-4.2Z" fill="currentColor"/>', SMILE = '<path d="M8.4 14.2c.9 1.5 2.1 2.2 3.6 2.2s2.7-.7 3.6-2.2"/>', FROWN = '<path d="M8.6 16.6c.8-1.4 2-2 3.4-2s2.6.6 3.4 2"/>';
const heart = (x: number) => `<path d="M${x} 12.2s-2.5-1.5-2.5-3.2c0-.8.6-1.3 1.2-1.3.6 0 1 .3 1.3.8.3-.5.7-.8 1.3-.8.6 0 1.2.5 1.2 1.3 0 1.7-2.5 3.2-2.5 3.2Z" fill="currentColor" stroke="none"/>`;
const BOWL = '<path d="M5.5 11.5h13c0 4.6-2.4 7.5-6.5 7.5s-6.5-2.9-6.5-7.5Z"/>';
const HIPS = '<path d="M6.6 3.8c-.4 3-1.8 4.6-1.8 8.4M17.4 3.8c.4 3 1.8 4.6 1.8 8.4M4.8 12.2c0 4.7 3 8 7.2 8s7.2-3.3 7.2-8"/>';
const FLAME = '<path d="M12 3.6c.6 3 4.9 5 4.9 10a4.9 4.9 0 0 1-9.8 0c0-2.2 1-3.4 2-4.6.4 1.2.9 1.9 1.8 2.2-.3-2.6.1-5.2 1.1-7.6Z"/>';
const DROP = '<path d="M12 4c2.7 3.6 4.8 6.3 4.8 9.3a4.8 4.8 0 0 1-9.6 0C7.2 10.3 9.3 7.6 12 4Z"/>';
const HEAD = '<path d="M12.4 4a6.6 6.6 0 0 0-6.7 6.5c0 2.4.9 3.9 2 5.1v4.4h6.1v-2.3h1.9c1 0 1.5-.6 1.5-1.5v-2l1.5-.7-1.3-3.2C17.2 6.7 15.4 4 12.4 4Z"/>';

const G: Record<string, [Tint, string]> = {
  // Humeurs
  calm: ['mint', DOWN + SMILE], happy: ['gold', EYES + OPEN], energetic: ['peach', UP + OPEN], confident: ['lilac', '<circle cx="8.3" cy="10" r="1.15" fill="currentColor" stroke="none"/><path d="M14 10.2h3.2M9 15.4c2.2 1.2 5 .6 6.3-1.5"/>'],
  motivated: ['gold', EYES + '<path d="M6.6 7c.8-.9 2-1.1 3-.7M17.4 7c-.8-.9-2-1.1-3-.7"/>' + SMILE], loving: ['rose', heart(8.3) + heart(15.7) + SMILE], social: ['peach', '<circle cx="8.6" cy="9.2" r="3"/><circle cx="16" cy="10" r="2.4"/><path d="M3.8 18.2c.5-2.9 2.4-4.4 4.8-4.4s4.3 1.5 4.8 4.4M15.4 14.6c2.5-.3 4.3.9 4.9 3.4"/>'],
  irritable: ['gold', EYES + '<path d="m6.4 6.9 3.3 1.2M17.6 6.9l-3.3 1.2M8.4 15.6h7.2"/>'], angry: ['red', EYES + '<path d="m6.2 6.3 3.7 2.1M17.8 6.3l-3.7 2.1"/>' + FROWN], anxious: ['blue', '<circle cx="8.2" cy="9.7" r="2"/><circle cx="15.8" cy="9.7" r="2"/><path d="m7.6 16 1.5-1.3 1.5 1.3 1.5-1.3 1.5 1.3 1.5-1.3 1.3 1.2"/>'],
  sad: ['blue', EYES + FROWN + '<path d="M17.3 12.3c.7 1 1.2 1.7 1.2 2.4a1.2 1.2 0 0 1-2.4 0c0-.7.5-1.4 1.2-2.4Z" fill="currentColor" stroke="none"/>'], sensitive: ['lilac', '<circle cx="8.3" cy="10" r="1.7" fill="currentColor" stroke="none"/><circle cx="15.7" cy="10" r="1.7" fill="currentColor" stroke="none"/><path d="M9.8 15.2c.7.8 1.5.9 2.2.2.7.7 1.5.6 2.2-.2"/>'],
  low: ['grey', '<path d="M6.5 9.5h3.6M13.9 9.5h3.6"/><path d="M7 9.8a1.3 1.3 0 0 0 2.6 0ZM14.4 9.8a1.3 1.3 0 0 0 2.6 0Z" fill="currentColor"/><path d="M9.2 15.8h5.6"/>'], swings: ['lilac', EYES + '<path d="M7.4 14.6c1 2 3.3 2.2 4.6.6s3.6-1.4 4.6.6"/>'],
  overwhelmed: ['red', '<path d="m6.9 8.3 2.7 1.3-2.7 1.3M17.1 8.3l-2.7 1.3 2.7 1.3"/><path d="M8.2 16.7c.4-1.7 1.9-2.6 3.8-2.6s3.4.9 3.8 2.6Z"/>'], restless: ['peach', EYES + '<path d="M8 15.4c1-1.2 2-1.2 2.7 0s1.7 1.2 2.6 0 1.9-1.2 2.7 0M3.7 8.4v3.4M20.3 8.4v3.4"/>'],
  lonely: ['blue', '<circle cx="7.3" cy="10.6" r="1.1" fill="currentColor" stroke="none"/><circle cx="13.9" cy="10.6" r="1.1" fill="currentColor" stroke="none"/><path d="M8.6 15.7h3.8"/>'], guilty: ['grey', '<path d="M7 11.2c.7.5 1.9.5 2.6 0M14.4 11.2c.7.5 1.9.5 2.6 0M6.4 7.8l2.6-.9M17.6 7.8 15 6.9M9.4 16.3c1.5-.9 3.3-1 5-.3"/>'],
  unmotivated: ['grey', '<path d="M6.9 10.2h2.8M14.3 10.2h2.8M8.8 15.6h6.4"/>'], dark: ['grey', '<path d="M7.5 15.5a3.7 3.7 0 0 1-.3-7.4 5 5 0 0 1 9.5.9 3.3 3.3 0 0 1-.4 6.5Z"/><path d="M9.2 18.3v1.2M12.2 18.3v1.2M15.2 18.3v1.2"/>'],
  // Douleurs
  cramps: ['rose', HIPS + '<path d="m13 8.6-2.7 3.9h3.6L11.3 16.4"/>'], headache: ['rose', HEAD + '<path d="m12.5 7.3-2 2.8h2.8l-1.9 2.7"/>'], migraine: ['rose', HEAD + '<path d="M9 9.5h2.4M12.8 7.2v2.4M9.8 13l1.7-1.2M15 12.5l-1.4-1"/>'],
  backache: ['rose', '<path d="M12 3.5v17M8.7 6h6.6M8 9.2h8M8 12.4h8M8.7 15.6h6.6M9.8 18.6h4.4"/>'], breasts: ['rose', '<path d="M3.8 6.5c-.6 6.3.8 10.5 4.4 10.5 2.4 0 3.8-1.8 3.8-4 0 2.2 1.4 4 3.8 4 3.6 0 5-4.2 4.4-10.5"/><circle cx="8" cy="13" r=".9" fill="currentColor" stroke="none"/><circle cx="16" cy="13" r=".9" fill="currentColor" stroke="none"/>'],
  spotting_pain: ['rose', '<ellipse cx="11" cy="13" rx="6.5" ry="5.2"/><circle cx="12.6" cy="12" r="2.2"/><path d="M17.6 7.3 19.8 5M15.2 6l.6-2.7M19 9.8l2.5-.8"/>'], pelvic: ['rose', HIPS + '<path d="M12 7.5v7M9.3 12l2.7 2.7 2.7-2.7"/>'],
  neck: ['rose', '<circle cx="12" cy="6.8" r="3.3"/><path d="M10.2 10v2.6c-3 .5-5.2 2.3-5.7 6.4M13.8 10v2.6c3 .5 5.2 2.3 5.7 6.4M9.3 16.3l1.4-1.4M13.3 16.3l1.4-1.4"/>'], joints: ['rose', '<path d="M8 3.5v5.6a3.9 3.9 0 0 0 1.5 3 3.9 3.9 0 0 0-1.5 3v5.4M16 3.5v5.6a3.9 3.9 0 0 1-1.5 3 3.9 3.9 0 0 1 1.5 3v5.4"/><path d="M4.5 10.2 3 9.3M4.5 14l-1.5.9M19.5 10.2l1.5-.9M19.5 14l1.5.9"/>'],
  muscles: ['rose', '<path d="M4.5 17.5c0-5 1.3-9.7 3.2-12.6l3.2.7-.9 3.9c4.6-1.3 9.5.4 9.5 4.6 0 3-2.6 4.6-6.5 4.6-3.2 0-5.8-.3-8.5-1.2Z"/><path d="M10 9.5c-.2 1.5.2 2.7 1.2 3.5"/>'], legs: ['rose', '<path d="M8 3.5c.6 4 .3 7.3-.4 10.3-.4 2-.4 3.8-.2 5.7h3.2c.5-3.5 1.2-6 1.4-9M16 3.5c-.6 4-.3 7.3.4 10.3.4 2 .4 3.8.2 5.7h-3.2c-.5-3.5-1.2-6-1.4-9"/>'],
  // Digestion
  bloating: ['gold', '<path d="M9 3.8c.2 2.5-3.7 4.3-3.7 9.2 0 4.4 3 7.2 6.7 7.2s6.7-2.8 6.7-7.2c0-4.9-3.9-6.7-3.7-9.2"/><circle cx="12" cy="13.2" r=".9" fill="currentColor" stroke="none"/><path d="M8.7 13.3c0-1.9 1-3.3 2.3-3.9"/>'], digestive: ['gold', '<path d="M9.5 3.5v3.7c0 2-3.8 2.6-3.8 7.1 0 3.5 2.5 6 5.7 6 5 0 7.3-3.8 7.3-7.7 0-3.3-1.9-4.9-4-4.9-1.4 0-2.2.5-2.2-1.3V3.5"/>'],
  nausea: ['mint', EYES + '<path d="M7.8 15.2c1.3-1 2.3 1 3.5.3s1.8-1.5 3-.5 1.4.5 2 .1M4.8 13.3h1.4M17.8 13.3h1.4"/>'], vomit: ['mint', '<path d="m6.9 8.3 2.7 1.3-2.7 1.3M17.1 8.3l-2.7 1.3 2.7 1.3"/><path d="M9.6 14.2h4.8v3.2a1 1 0 0 1-2 0v-.6a.9.9 0 0 0-1.8 0v2a.7.7 0 0 1-1 0Z" fill="currentColor"/>'],
  gas: ['gold', '<path d="M4 9.5h9.2a2.5 2.5 0 1 0-2.4-3.2M4 13h13.6a2.6 2.6 0 1 1-2.5 3.3M4 16.5h6.4a2 2 0 1 1-1.9 2.6"/>'], heartburn: ['gold', FLAME], constipation: ['gold', '<path d="M6.5 5.5h11a2.3 2.3 0 0 1 0 4.6h-11a2.3 2.3 0 0 0 0 4.6h7.3"/><path d="M17 12.9v3.6M15.2 14.7h3.6M6.5 18.5h5"/>'],
  diarrhea: ['gold', '<path d="M7.5 3.8h9v5.4h-9zM5.6 9.2h12.8c0 3.7-2 5.6-4.4 6.2l.5 4.8h-5l.5-4.8c-2.4-.6-4.4-2.5-4.4-6.2Z"/>'], cravings: ['gold', '<path d="M7.3 11.5 8.4 20h7.2l1.1-8.5ZM6.3 11.5a2.7 2.7 0 0 1 1.6-4.4 4.2 4.2 0 0 1 8.2 0 2.7 2.7 0 0 1 1.6 4.4ZM10.5 14.5l.3 3M13.5 14.5l-.3 3"/>'],
  appetite: ['gold', BOWL + '<path d="M9 8.7c-.8-1.2.8-2 0-3.3M12.3 8.7c-.8-1.2.8-2 0-3.3M15.6 8.7c-.8-1.2.8-2 0-3.3"/>'], noappetite: ['gold', BOWL + '<path d="m8.7 4.6 6.6 4M15.3 4.6l-6.6 4"/>'],
  // Énergie et tête
  fatigue: ['lilac', '<rect x="3.5" y="8" width="15" height="8.6" rx="2.2"/><path d="M20.7 10.8v3"/><rect x="5.6" y="10.2" width="2.6" height="4.2" rx=".8" fill="currentColor" stroke="none"/>'], sleepy: ['lilac', DOWN + '<ellipse cx="12" cy="15.7" rx="2" ry="1.6"/><path d="M17.2 3.8h2.9l-2.9 3h2.9"/>'], insomnia: ['lilac', '<path d="M18.5 14.2A7.3 7.3 0 0 1 9.7 5.4a7.3 7.3 0 1 0 8.8 8.8Z"/><path d="m14.3 4.5 4.7 4.7M19 4.5l-4.7 4.7"/>'],
  dreams: ['lilac', '<path d="M7.5 16.2a3.7 3.7 0 0 1-.3-7.4 5 5 0 0 1 9.5.9 3.3 3.3 0 0 1-.4 6.5Z"/><circle cx="8" cy="19.2" r="1"/><path d="m12 9.8.6 1.3 1.4.2-1 1 .2 1.4-1.2-.7-1.2.7.2-1.4-1-1 1.4-.2Z" fill="currentColor" stroke="none"/>'], brainfog: ['lilac', '<path d="M7.5 12.5a3.7 3.7 0 0 1-.3-7.4 5 5 0 0 1 9.5.9 3.3 3.3 0 0 1-.4 6.5ZM5 15.5h11M8 18.5h11"/>'],
  dizziness: ['lilac', '<path d="M12 12.3a1.2 1.2 0 1 1 1.2-1.2c0 2-1.6 3.3-3.5 3.3a4 4 0 0 1-3.9-4c0-3.2 2.6-5.7 6-5.7 4 0 7 3 7 6.9 0 4.4-3.5 7.9-8 7.9"/>'], palpit: ['lilac', '<path d="M12 19.7s-7.2-4.2-7.2-9.5A3.9 3.9 0 0 1 12 8a3.9 3.9 0 0 1 7.2 2.2c0 5.3-7.2 9.5-7.2 9.5Z"/><path d="M6.5 12.8h3l1.3-2.5 2 4 1.2-1.5h3.5"/>'], clumsy: ['lilac', '<path d="M8 6.5h8v5.8a4 4 0 0 1-8 0ZM16 8h1.5a2 2 0 0 1 0 4H16" transform="rotate(24 12 11)"/><path d="M5 17.8c1.2-.8 2.4-.8 3.6 0s2.4.8 3.6 0M14.5 19.5h2.8"/>'],
  // Peau et cheveux
  acne: ['peach', '<circle cx="12" cy="12" r="8.2"/><circle cx="9" cy="10" r="1.2" fill="currentColor" stroke="none"/><circle cx="14.8" cy="9" r=".9" fill="currentColor" stroke="none"/><circle cx="14" cy="14.6" r="1.4" fill="currentColor" stroke="none"/><circle cx="9.5" cy="15.2" r=".8" fill="currentColor" stroke="none"/>'], oilyskin: ['peach', DROP + '<path d="M14.7 13.4a2.7 2.7 0 0 1-2.4 2.5M18.5 4.5v3M17 6h3"/>'],
  dryskin: ['peach', '<rect x="4" y="5" width="16" height="14" rx="4"/><path d="m9 5 1.5 4-2 3 2.5 3-1 4M10.5 9l4 1.5 1-2.5M11 15l4-1 2 2"/>'], itchskin: ['peach', '<path d="M5.5 6 9 18M10 5l3.5 13M14.5 5 18 17M4 13.5l1.5 1M19 8l1.5 1"/>'], hairloss: ['peach', '<path d="M6 4.5c5 2 5 6 2.5 8.5S6 18.5 9 20M12.5 4.5c4 2.5 3.5 6 1.5 8.5"/><path d="M17.5 13v5.5M15.5 16.7l2 2 2-2"/>'], hair: ['peach', '<path d="M4.5 18.5h15M7 18.5c0-3 .3-6-1-9M11 18.5c0-4 .7-8-.3-12.5M15 18.5c0-3.5 1.2-6.5 2.5-9"/>'],
  // Vulve et vessie
  dryness: ['blue', DROP + '<path d="m6 19 12-14"/>'], vitch: ['blue', '<path d="M12 4c-4 2.7-6 5.5-6 9 0 3.7 2.5 6.5 6 7.5 3.5-1 6-3.8 6-7.5 0-3.5-2-6.3-6-9Z"/><path d="M12 9v7M9.5 11.5 9 14M14.5 11.5 15 14"/>'], vburn: ['blue', '<path d="M12 3.8c-4 2.7-6.3 5.5-6.3 9 0 3.9 2.7 6.7 6.3 7.7 3.6-1 6.3-3.8 6.3-7.7 0-3.5-2.3-6.3-6.3-9Z"/><path d="M12 9.2c.3 1.5 2.2 2.5 2.2 4.7a2.2 2.2 0 0 1-4.4 0c0-1.9 1.7-2.6 2.2-4.7Z" fill="currentColor" stroke="none"/>'],
  vodor: ['blue', '<path d="M8 18.5c-2-2.5 2-4.3 0-7s2-4.3 0-7M13 18.5c-2-2.5 2-4.3 0-7s2-4.3 0-7M18 18.5c-2-2.5 2-4.3 0-7s2-4.3 0-7"/>'], peeoften: ['blue', '<path d="M9.5 5c1.9 2.6 3.5 4.5 3.5 6.7a3.5 3.5 0 0 1-7 0C6 9.5 7.6 7.6 9.5 5Z"/><path d="M15 17.5a4.7 4.7 0 1 0 1-6M16 8.7v2.9h2.9"/>'], peeburn: ['blue', '<path d="M8.7 4.5c2.3 3.1 4.2 5.4 4.2 8a4.2 4.2 0 0 1-8.4 0c0-2.6 1.9-4.9 4.2-8Z"/><path d="M17 10.5c.3 1.9 2.7 3.2 2.7 5.9a2.7 2.7 0 0 1-5.4 0c0-2.3 2.1-3.3 2.7-5.9Z"/>'],
  leaks: ['blue', '<path d="M4.5 6h9a4 4 0 0 1 4 4v1.5M4.5 10h9M15.8 11.5h3.5"/><path d="M17.5 14.3c1 1.4 1.7 2.2 1.7 3.2a1.7 1.7 0 0 1-3.4 0c0-1 .7-1.8 1.7-3.2Z" fill="currentColor" stroke="none"/>'],
  // Température et corps
  hotflash: ['red', '<circle cx="12" cy="13" r="4.2"/><path d="M12 3.5v2.3M4.7 6.3l1.7 1.6M19.3 6.3l-1.7 1.6M3 13h2.3M18.7 13H21M8 20c1-.8 1-.8 2 0s1 .8 2 0 1-.8 2 0 1 .8 2 0"/>'], chills: ['blue', '<path d="M12 3.5v17M4.6 7.8l14.8 8.4M19.4 7.8 4.6 16.2M9.8 4.9 12 7l2.2-2.1M9.8 19.1 12 17l2.2 2.1"/>'], fever: ['red', '<path d="M10 14.3V5.5a2 2 0 0 1 4 0v8.8a4 4 0 1 1-4 0Z"/><path d="M12 9v8"/><circle cx="12" cy="17.3" r="1.5" fill="currentColor" stroke="none"/><path d="M17 6h2.5M17 9h1.7"/>'],
  swelling: ['peach', '<path d="M8 12.5V6.2a1.5 1.5 0 0 1 3 0V11M11 10.5V4.9a1.5 1.5 0 0 1 3 0v5.6M14 10.7V6.4a1.5 1.5 0 0 1 3 0v7.4c0 3.9-2 6.4-5.2 6.4-2.7 0-4-1.3-5.2-3.9l-1.7-3.5c-.6-1.4 1.1-2.2 2-1.1L8 12.9"/>'], cold: ['blue', EYES + '<path d="M10.3 13.3h3.4M9 16.5h6M12 17.8c.8 1.1 1.2 1.7 1.2 2.3a1.2 1.2 0 0 1-2.4 0c0-.6.4-1.2 1.2-2.3Z"/>'],
};
/** Les visages occupent le milieu du dessin : on s'en approche. */
const FACE = new Set(['calm', 'happy', 'energetic', 'confident', 'motivated', 'loving', 'irritable', 'angry', 'anxious', 'sad', 'sensitive', 'low', 'swings', 'overwhelmed', 'restless', 'lonely', 'guilty', 'unmotivated', 'nausea', 'vomit', 'sleepy']);
/** Une perle, sans son mot : dans le calendrier, les bilans, les listes. */
export const pearl = (k: string, size = 46, cls = '') => {
  const g = G[k], letter = [...k.trim()][0]?.toLocaleUpperCase() || '•';
  return `<span class="prl t-${g ? g[0] : 'lilac'} ${cls}" style="--s:${size}px" aria-hidden="true">${g ? `<svg viewBox="${FACE.has(k) ? '3.5 3.5 17 17' : '0 0 24 24'}" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${g[1]}</svg>` : `<b>${esc(letter)}</b>`}</span>`;
};
/** Coupe les mots longs entre deux syllabes (trait d'union invisible) : sans dictionnaire, le navigateur coupait « Ballonneme-nts ». */
const V = 'aeiouyàâäáãéèêëíìîïóòôöõúùûüœæ', NEXT = `(?=(?:[bcdfgkpt]r|[bcfgkp]l|ch|sch|qu|gn|ph|th|(?<!c)[hk]|[bcdfgjlmnpqrstvwxz])[${V}])`;
const CUT = new RegExp(`(?<=[${V}]|[${V}][lrnms])${NEXT}|(?=schmerz|beschwerd|schwank|brenn|jucken|druck|verlust|ausfall|losigkeit|wallung|störung|geruch|spannung|schwellung|heaviness|ache)`, 'giu');
export const soft = (s: string) => s.replace(/[\p{L}]{10,}/gu, (w) => (/schmerz|beschwerd|schwank|ausfall|losigkeit|wallung/i.test(w) ? w.replace(/(?=schmerz|beschwerd|schwank|ausfall|losigkeit|wallung)/gi, '\u00AD') : w.replace(CUT, (_, i: number) => (i >= 3 && w.length - i >= 4 ? '\u00AD' : ''))));
/** Une perle à toucher : le mot dessous, la perle s'allume quand c'est noté. */
export const pearlBtn = (act: string, k: string, label: string, on: boolean, extra = '', strong = false) =>
  `<button class="pbtn${strong ? ' hi' : ''}" data-a="${act}" data-v="${esc(k)}" ${extra} aria-pressed="${on}">${pearl(k, 50)}<span class="pl">${soft(label)}</span>${strong ? `<span class="hi-b" aria-hidden="true">++</span>` : ''}</button>`;
/** « Tout voir » : la perle vide, au bout de la rangée. */
export const pearlMore = (ic: string, label: string, attrs: string) => `<button class="pbtn more" data-a="open" ${attrs}><span class="prl" style="--s:50px" aria-hidden="true">${ic}</span><span class="pl">${label}</span></button>`;
/** Une perle, son mot et son nombre : ce qui revient le plus. */
export const pearlTop = (k: string, label: string, n: number | string = '') => `<span class="ptop">${pearl(k, 40)}<span class="pl">${soft(label)}</span>${n === '' ? '' : `<b>${n}</b>`}</span>`;
export const tintOf = (k: string): Tint => G[k]?.[0] ?? 'lilac';
export const hasGlyph = (k: string) => k in G;
