// Modèle de données de Nacre : tout ce que l'utilisatrice note, ses réglages, et l'état par défaut.
import { today, isIso } from './core.ts';

export type Flow = 'spotting' | 'light' | 'medium' | 'heavy' | 'xheavy';
export const FLOWS: Flow[] = ['spotting', 'light', 'medium', 'heavy', 'xheavy'];
export const BLEED: Flow[] = ['light', 'medium', 'heavy', 'xheavy'];
export const FLOW_RANK: Record<Flow, number> = { spotting: 0, light: 1, medium: 2, heavy: 3, xheavy: 4 };

/** Une journée notée. Tous les champs sont facultatifs. */
export interface Day {
  flow?: Flow;
  auto?: boolean; // jour de règles rempli automatiquement (« Mes règles sont finies »)
  pain?: number; // 0 aucune · 1 légère · 2 moyenne · 3 forte
  painAreas?: string[];
  painKind?: string[]; // type de douleur (0.73)
  painWhen?: string[]; // moments : rapport, selle, urine…
  painImpact?: number; // 0 rien · 1 gêne · 2 activités annulées · 3 au lit
  moodHit?: number; // ce que le moral a empêché, sans douleur : 0 rien · 1 gêne · 2 activités annulées · 3 au lit (0.152)
  painRelief?: number; // médicament : 1 n'a pas soulagé · 2 un peu · 3 oui
  sym?: string[];
  symHi?: string[]; // symptômes d'intensité forte (appui long, 0.67)
  mood?: string[];
  energy?: number; // 1 basse · 2 moyenne · 3 haute
  sleep?: number; // 1 mauvais · 2 moyen · 3 bon
  dis?: string; // pertes
  sex?: string; // 'protected' | 'unprotected' | 'none'
  sexy?: string[]; // précisions : seul, orgasme, douleur, saignement… (0.99)
  pill?: 'taken' | 'missed';
  meds?: string[];
  temp?: number; // température basale (°C)
  tempOut?: boolean; // mesure exclue (fièvre, nuit courte, réveil tardif…)
  lh?: 'neg' | 'pos';
  mucus?: string;
  ptest?: 'neg' | 'pos';
  hot?: number; // bouffées de chaleur (nombre)
  night?: boolean; // sueurs nocturnes
  lochia?: string; // saignements après l'accouchement
  end?: boolean; // dernier jour de règles déclarées finies
  note?: string;
  weight?: number; // kg
  sleepH?: number; // heures de sommeil
  tags?: string[]; // étiquettes libres
  water?: number; // verres d'eau
  act?: string[]; // activité physique
  libido?: number; // 1 basse · 2 normale · 3 haute
  stress?: number; // 1 faible · 2 moyen · 3 élevé
  prod?: string[]; // protections utilisées
  bleedOff?: number; // journée perturbée à cause du saignement, sans parler de douleur : 2 activités annulées · 3 au lit (0.148)
  pbac?: Partial<Record<'pl' | 'pm' | 'ph' | 'tl' | 'tm' | 'th' | 'cs' | 'cl' | 'fl', number>>; // protections comptées (score de flux)
  kicks?: { t: number; n: number; s: number }[]; // mouvements du bébé : début, nombre, durée (s)
  contr?: { s: number; e: number }[]; // contractions : début, fin (ms)
  feAuto?: boolean; // fer ajouté aux médicaments par « Mes traitements »
  tx?: Record<string, string[]>; // traitements pris : identifiant → moments cochés (0.102)
  bp?: { t: number; s: number; d: number; p?: number }[]; // tension (0.101) : heure, haut, bas, pouls
  baby?: { k: 'l' | 'r' | 'bo' | 'wet' | 'dirty' | 'sleep'; t: number; e?: number; ml?: number }[]; // carnet du bébé (0.101) : quoi, début, fin, quantité
  u?: number; // dernière modification (fusion des imports)
}

export type Contra =
  | 'none' | 'condom' | 'copper' | 'pill' | 'hiud' | 'implant' | 'injection' | 'ring' | 'patch' | 'other_h' | 'other_nh';
export const HORMONAL: Contra[] = ['pill', 'hiud', 'implant', 'injection', 'ring', 'patch', 'other_h'];
const CONTRAS: string[] = ['none', 'condom', 'copper', 'pill', 'hiud', 'implant', 'injection', 'ring', 'patch', 'other_h', 'other_nh'];
export type Mode = 'standard' | 'perimenopause' | 'postpartum' | 'pregnancy' | 'conception' | 'hormone';

export interface Profile {
  birthYear?: number;
  cycleLen?: number; // durée déclarée
  periodLen?: number;
  variable?: boolean; // « très variable » déclaré
  irregular?: boolean; // cycles irréguliers connus (SOPK…)
  lastStart?: string; // dernières règles déclarées à l'accueil
  notYet?: boolean; // pas encore de premières règles, dit à la première ouverture ; sans effet dès qu'un saignement est noté
  contra: Contra;
  regimen?: '21_7' | '24_4' | 'cont'; // pilule, anneau, patch
  injs?: { d: string; w: number }[]; // injections d'avant celle de `contraDate`, dans l'ordre, chacune avec son intervalle en semaines (0 : inconnu)
  packPrev?: string; // plaquette d'avant, quand la date a été corrigée
  packStart?: string; // 1er jour de la plaquette actuelle
  contraSince?: string; // jour où la méthode a été choisie
  contraFrom?: string; // jour où la méthode actuelle a été choisie (contraSince : début de la période sous hormones)
  hormoStart?: string; // début de la dernière période sous hormones, retenu à son arrêt (0.101.1)
  hormoFrom?: string; // première contraception hormonale choisie dans Nacre (absente si elle est plus ancienne)
  contraPrev?: Contra; // méthode hormonale arrêtée à cette date
  contraStop?: string; // arrêt d'une contraception hormonale
  before?: { m: Contra; to: string; from?: string; last?: string; /** dates de choix d'alors, pour revenir en arrière le jour même */ cf?: string; cs?: string; /** jour où l'arrêt a été dit */ on?: string; /** semaines d'intervalle, pour une injection */ w?: number }[]; // méthodes quittées dans Nacre : jusqu'à quand, depuis quand si c'est connu, dernière injection ou pose (0.135)
  mode: Mode;
  birth?: string; // date de l'accouchement (post-partum)
  birthAuto?: boolean; // date mise par défaut au choix du mode, jamais confirmée
  pregIn?: string; // jour où le mode grossesse a été choisi
  pregEnd?: string; // fin d'une grossesse sans naissance (fausse couche, IVG) : les règles d'avant ne disent plus rien
  losses?: { a: string; b: string; end: string }[]; // grossesses arrêtées d'avant : premier et dernier saignement, date de fin (0.138). Leurs saignements ne redeviennent jamais des règles
  breastfeeding?: boolean;
  noWomb?: boolean; // plus d'utérus : le mode est « hormone », avec d'autres mots (js/womb.ts)
  wombAt?: string; // date de l'opération, ou jour où elle a été dite
  wombAuto?: boolean; // date mise par défaut, jamais confirmée
  noOvary?: boolean; // les deux ovaires retirés aussi
  loss?: boolean; // bébé décédé : Nacre ne parle plus de bébé, d'allaitement ni de nouvelle grossesse
  pregStart?: string; // 1er jour des dernières règles avant la grossesse
  dueBy?: string; // la date du terme donnée par le suivi : pregStart en est déduit, ce n'est pas la date des dernières règles
  contraDate?: string; // pose (stérilet, implant) ou dernière injection
  contraYears?: number; // durée de validité (stérilet, implant)
  injWeeks?: number; // intervalle entre deux injections (semaines)
  pillStock?: { n: number; from: string; /** stock et dates d'avant le dernier changement, pour revenir en arrière */ was?: { start: string; n: number; from: string; prev?: string } }; // plaquettes qu'il restait (celle en cours comprise) quand on l'a noté, et début de la plaquette en cours ce jour-là
}

export interface Settings {
  lang: string;
  theme: 'auto' | 'light' | 'dark';
  fertile: boolean;
  fertileAck: boolean;
  show: { dis: boolean; sex: boolean; temp: boolean; energy: boolean; meds: boolean; weight: boolean; sleepH: boolean; water: boolean; act: boolean; libido: boolean; stress: boolean; prod: boolean };
  tags: string[]; // « Mes étiquettes »
  hiddenSym: string[];
  customSym: string[];
  hiddenMood: string[];
  customMood: string[];
  disabledAlerts: string[];
  ptestOff?: string; // test positif (date) que l'on a dit ne plus être d'actualité
  autolock: number; // secondes (0 = immédiat)
  discreet: boolean;
  cover?: boolean; // page de garde neutre à l'ouverture (mode discret)
  remind: { period: boolean; periodDays: number; pill: boolean; export: boolean; daily: boolean; contra: boolean; habits: boolean; hard: boolean; strings: boolean; breast: boolean };
  visits?: import('./visits.ts').Visit[]; // Nacre+ : carnet de consultation
  moments?: import('./moments.ts').Moment[]; // Nacre+ : événements à venir
  myRem?: import('./myrem.ts').MyRem[]; // mes rappels personnalisés
  gest?: string; // dernier geste d'anneau ou de patch confirmé (sa date prévue)
  gestLate?: string; // anneau ou patch posé en retard (ce jour-là) : préservatif 7 jours
  dateOff?: string; // « Date de ta dernière injection ? » masquée, pour cette contraception
  remDone?: Record<string, string>; // rappels mensuels déjà faits (clé → AAAA-MM)
  yearSeen?: string;
  noticeSeen?: Record<string, string>; // « Nacre a remarqué » : phrase → premier jour où elle a été montrée
  noticeOff?: string[]; // phrases écartées (« Pas utile »)
  iosSnooze?: string; // « Tes notes peuvent s'effacer » : remis à plus tard ce jour-là
  lastExport?: number;
  exportSnooze?: number;
  ring?: 'simple'; // accueil : le cercle simple à la place du collier de perles (0.159)
  ringHint?: boolean; // l'astuce « touche le cercle » a servi
  plus?: boolean; // Nacre+ activé (test, pas de paiement pour l'instant)
  palette?: 'perle' | 'lagon' | 'sauge' | 'aurore' | 'nuit'; // couleurs de l'app (Nacre+)
  quickExit?: boolean; // bouton « sortie rapide » toujours visible
  lastDay?: string; // dernier jour d'ouverture (garde-fou de l'effacement automatique)
  autoErase?: number; // effacer les jours de plus de N ans (0 = jamais)
  textSize?: number; // 0 normale · 1 grande · 2 très grande (0.66)
  seenLog?: string; // dernière version (x.y) dont les nouveautés ont été vues
  ba?: { date: string; label: string }; // comparaison « avant / après »
  kit?: { items: string[]; done: string[]; for: string }; // kit des règles (cases cochées pour le cycle « for »)
  recapSeen?: string; // résumé de fin de règles déjà masqué (début des règles)
  gapSeen?: string; // carte « rien à signaler ? » masquée, jusqu'à ce jour
  testSeen?: string; // carte « un test est fiable » masquée, jusqu'à ce rapport compris
  riskFrom?: string; // le plus ancien des rapports signalés avec `riskOpen` : ceux d'avant étaient couverts
  lates?: string[]; // jours où un anneau ou un patch a été posé en retard : 7 jours sans protection sûre
  riskOpen?: string; // rapport non protégé déjà signalé quand une contraception a été choisie : elle ne le couvre pas
  bornSeen?: string; // « Tes règles sont revenues » remis à plus tard ce jour-là (0.148)
  missSeen?: string; // carte « oubli de pilule » masquée, jusqu'à cet oubli compris
  riskSeen?: string; // carte « rapport non protégé » masquée, jusqu'à ce rapport compris
  reviewSeen?: string; // bilan du cycle déjà vu (début du cycle)
  read?: string[]; // articles de la bibliothèque déjà lus
  treat?: import('./treat.ts').Treat[]; // mes traitements (0.102)
  ttc?: string; // mois du début des essais, AAAA-MM
  prodT?: { k: string; at: number; h: number }; // minuteur de protection : laquelle, depuis quand, heures avant rappel
  exams?: Record<string, string>; // examens de prévention : AAAA-MM de la dernière fois
  examFirst?: boolean; // le dernier frottis était le tout premier (à refaire au bout d'un an en France)
  examOff?: string; // mois où la carte a été remise à plus tard
  points?: Record<string, { at: string; yes: number[]; un?: number }>; // « Faire le point » : date et questions répondues oui
  bag?: { done: string[]; own: string[] }; // valise de maternité
  birthplan?: { a: Record<string, number[]>; note?: string }; // souhaits pour la naissance
  babyRun?: { k: 'l' | 'r' | 'sleep'; t: number }; // tétée ou sommeil en cours
  ex?: { pelvic?: string[]; stretch?: string[] }; // jours où un exercice a été fait
  sndVol?: number; // volume des sons apaisants
  health?: string[]; // santé déclarée (0.102), clés de js/health.ts
  lossSaid?: string; // fin de grossesse dite par le bouton (sa date) : on ne demande pas « si ton bébé est né »
  lossKind?: 'mis' | 'ab'; // fausse couche ou IVG, si la personne veut le dire : ne montre que les messages qui la concernent
  lossOff?: string; // accompagnement après une fin de grossesse masqué (sa date)
  healthOk?: string; // mise en garde vue sur l'accueil
  saved?: string[]; // articles gardés pour plus tard (0.99)
  storySeen?: string; // dernier jour où les cartes du jour ont été ouvertes
  paths?: Record<string, { done: number[]; at: string }>; // parcours : étapes faites, dernier jour
  home?: string[]; // accueil : ordre des cartes (0.74)
  homeOff?: string[]; // cartes masquées
  noDaily?: boolean; // ne plus proposer « À lire aujourd'hui »
  notif?: boolean; // notifications (best effort)
  notifBg?: boolean; // rappels en arrière-plan acceptés par le navigateur
}

export interface State {
  v: 1;
  created: string;
  onboarded: boolean;
  profile: Profile;
  days: Record<string, Day>;
  settings: Settings;
  cycles: { excluded: string[]; kept: string[] };
  alerts: { dismissed: Record<string, string>; log: { id: string; at: string; key: string }[] };
  obDraft?: { v?: number; step: number; draft: Record<string, unknown> }; // premières questions en cours (jamais le code)
  obPending?: boolean; // première ouverture interrompue par un import : les questions restent à poser
  periodDone?: string; // début des règles déclarées « finies »
  demo?: boolean;
  decoyOn?: boolean; // un faux code est choisi (connu du vrai carnet seulement)
}

export const SYMPTOMS = ['cramps', 'headache', 'bloating', 'breasts', 'acne', 'fatigue', 'digestive', 'cravings', 'backache', 'nausea'];
/** Symptômes en plus, masqués au départ (à afficher dans « Mes symptômes »). */
export const SYMPTOMS_MORE = ['fever', 'constipation', 'diarrhea', 'dizziness', 'insomnia', 'oilyskin', 'hairloss', 'appetite', 'migraine', 'hotflash', 'spotting_pain',
  'pelvic', 'neck', 'joints', 'muscles', 'legs', 'vomit', 'gas', 'heartburn', 'noappetite', 'sleepy', 'dreams', 'brainfog', 'palpit', 'clumsy', 'dryskin', 'itchskin', 'hair',
  'dryness', 'vitch', 'vburn', 'vodor', 'peeoften', 'peeburn', 'leaks', 'chills', 'swelling', 'cold'];
export const MOODS = ['calm', 'happy', 'irritable', 'anxious', 'sad', 'sensitive', 'low'];
/** Humeurs en plus (0.99), dans « Toutes les humeurs ». */
export const MOODS_MORE = ['energetic', 'confident', 'motivated', 'loving', 'social', 'angry', 'swings', 'overwhelmed', 'restless', 'lonely', 'guilty', 'unmotivated', 'dark'];
/** Humeurs à montrer dans une prévision, un bilan ou une image : « idées noires » ne se prédit pas et ne se résume pas. */
export const shownMood = (xs?: string[]) => (xs || []).filter((k) => k !== 'dark');
/** Humeurs basses, pour les repères de santé. */
export const LOW_MOODS = ['sad', 'low', 'anxious', 'overwhelmed', 'lonely', 'guilty', 'unmotivated', 'dark'];
export const PAIN_AREAS = ['belly', 'back', 'head', 'breasts', 'legs'];
export const DISCHARGE = ['dry', 'sticky', 'creamy', 'eggwhite', 'unusual'];
export const MEDS = ['painkiller', 'antiinflam', 'iron', 'other'];

export function defaultState(lang = 'fr'): State {
  return {
    v: 1,
    created: today(),
    onboarded: false,
    profile: { contra: 'none', mode: 'standard' },
    days: {},
    settings: {
      lang,
      theme: 'auto',
      fertile: true,
      fertileAck: false,
      show: { dis: false, sex: false, temp: false, energy: true, meds: true, weight: false, sleepH: false, water: false, act: false, libido: false, stress: false, prod: false },
      tags: [],
      hiddenSym: [],
      customSym: [],
      hiddenMood: [],
      customMood: [],
      disabledAlerts: [],
      autolock: 60,
      discreet: false,
      remind: { period: true, periodDays: 2, pill: true, export: true, daily: false, contra: true, habits: true, hard: false, strings: true, breast: false },
    },
    cycles: { excluded: [], kept: [] },
    alerts: { dismissed: {}, log: [] },
  };
}

/** Deux jours du mois, de 1 à 31. */
const okMd = (m: any) => Array.isArray(m) && m.length === 2 && m.every((n: any) => Number.isInteger(n) && n >= 1 && n <= 31);
/** Complète un état ancien ou importé avec les valeurs par défaut (jamais de champ manquant). */
export function normalize(s: any): State {
  const d = defaultState(s?.settings?.lang);
  if (!s || typeof s !== 'object') return d;
  const settings = typed(d.settings, s.settings);
  settings.show = typed(d.settings.show, s.settings?.show);
  settings.remind = typed(d.settings.remind, s.settings?.remind);
  const st = settings as any; // réglages facultatifs (absents des valeurs par défaut)
  if (st.ptestOff !== undefined && !isIso(st.ptestOff)) delete st.ptestOff;
  if (st.noticeSeen !== undefined && !obj(st.noticeSeen)) delete st.noticeSeen;
  if (st.noticeSeen) for (const k in st.noticeSeen) if (!/^\d{4}-\d\d-\d\d$/.test(String(st.noticeSeen[k]))) delete st.noticeSeen[k];
  for (const k of ['read', 'health', 'saved', 'home', 'homeOff', 'noticeOff']) if (st[k] !== undefined && !Array.isArray(st[k])) delete st[k];
  for (const k of ['storySeen', 'seenLog', 'recapSeen', 'reviewSeen', 'riskSeen', 'missSeen', 'riskOpen', 'testSeen', 'gapSeen', 'dateOff', 'riskFrom', 'gestLate']) if (st[k] !== undefined && typeof st[k] !== 'string') delete st[k];
  for (const k of ['textSize', 'lastExport']) if (st[k] !== undefined && !(typeof st[k] === 'number' && isFinite(st[k]))) delete st[k];
  if (st.ring !== undefined && st.ring !== 'simple') delete st.ring;
  for (const k of ['noDaily', 'notif', 'notifBg']) if (st[k] !== undefined && typeof st[k] !== 'boolean') delete st[k];
  if (st.ex !== undefined) { const e = st.ex; st.ex = {}; if (obj(e)) for (const k of ['pelvic', 'stretch']) if (Array.isArray(e[k])) st.ex[k] = e[k].filter(isIso); }
  if (st.sndVol !== undefined && !(typeof st.sndVol === 'number' && st.sndVol >= 0 && st.sndVol <= 100)) delete st.sndVol;
  if (st.paths !== undefined) { const ok: any = {}; if (obj(st.paths)) for (const k in st.paths) { const p = st.paths[k]; if (/^[\w-]{1,30}$/.test(k) && obj(p) && Array.isArray(p.done)) ok[k] = { done: p.done.filter((n: any) => Number.isInteger(n) && n >= 0 && n < 100), at: isIso(p.at) ? p.at : '' }; } st.paths = ok; }
  if (st.ba !== undefined && !(obj(st.ba) && isIso(st.ba.date))) delete st.ba;
  if (st.kit !== undefined && !(obj(st.kit) && Array.isArray(st.kit.items) && Array.isArray(st.kit.done))) delete st.kit;
  // 0.70.59 : listes Nacre+ et listes perso, élément par élément (un moment sans date faisait planter l'accueil).
  const str = (x: unknown) => typeof x === 'string';
  // 0.99 → 0.101 : exercices, minuteur, examens, réponses, valise, souhaits.
  const strs = (x: unknown) => (Array.isArray(x) ? x.filter(str) : []) as string[], nums = (x: unknown) => (Array.isArray(x) ? x.filter((n: any) => Number.isInteger(n) && n >= 0 && n < 200) : []);
  if (st.prodT !== undefined && !(obj(st.prodT) && ['pad', 'tampon', 'cup', 'underwear', 'disc', 'liner'].includes(st.prodT.k) && okMs(st.prodT.at) && st.prodT.h > 0 && st.prodT.h <= 24)) delete st.prodT;
  if (st.babyRun !== undefined && !(obj(st.babyRun) && ['l', 'r', 'sleep'].includes(st.babyRun.k) && okMs(st.babyRun.t))) delete st.babyRun;
  if (st.ttc !== undefined && !(str(st.ttc) && /^\d{4}-(0[1-9]|1[0-2])$/.test(st.ttc))) delete st.ttc;
  if (st.treat !== undefined) st.treat = (Array.isArray(st.treat) ? st.treat : []).filter((x: any) => obj(x) && str(x.id) && /^[\w-]{1,40}$/.test(x.id) && str(x.name) && isIso(x.from) && Array.isArray(x.times)).map((x: any) => ({ ...x, times: x.times.filter((k: any) => ['am', 'noon', 'pm', 'night'].includes(k)), dose: str(x.dose) ? x.dose : undefined, to: isIso(x.to) ? x.to : undefined, seen: isIso(x.seen) ? x.seen : undefined, every: [2, 3, 4, 12].includes(x.every) ? x.every : undefined, nx: obj(x.nx) && isIso(x.nx.d) && isIso(x.nx.at) ? { d: x.nx.d, at: x.nx.at, ...(isIso(x.nx.l) ? { l: x.nx.l } : {}) } : undefined, md: okMd(x.md) ? x.md : undefined, past: Array.isArray(x.past) ? x.past.filter((p: any) => obj(p) && isIso(p.to) && Array.isArray(p.times) && p.times.every((k: any) => typeof k === 'string')).map((p: any) => ({ to: p.to, times: p.times.filter((k: string) => ['am', 'noon', 'pm', 'night'].includes(k)), ...(okMd(p.md) ? { md: p.md } : {}), ...(Array.isArray(p.days) ? { days: p.days.filter((n: any) => Number.isInteger(n) && n >= 0 && n < 7) } : {}) })) : undefined, days: Array.isArray(x.days) ? x.days.filter((n: any) => Number.isInteger(n) && n >= 0 && n < 7) : undefined })).filter((x: any) => x.times.length);
  if (st.examOff !== undefined && !str(st.examOff)) delete st.examOff;
  if (st.exams !== undefined) st.exams = obj(st.exams) ? Object.fromEntries(Object.entries(st.exams).filter(([k, v]) => /^[\w-]{1,40}$/.test(k) && str(v) && /^\d{4}-(0[1-9]|1[0-2])$/.test(v as string))) : {};
  if (st.points !== undefined) st.points = obj(st.points) ? Object.fromEntries(Object.entries(st.points).filter(([k, v]: any) => /^[\w-]{1,40}$/.test(k) && obj(v) && isIso(v.at)).map(([k, v]: any) => [k, { at: v.at, yes: nums(v.yes), ...(v.un > 0 && v.un < 100 ? { un: v.un } : {}) }])) : {};
  if (st.bag !== undefined) st.bag = { done: strs(st.bag?.done), own: strs(st.bag?.own) };
  if (st.birthplan !== undefined) st.birthplan = { a: obj(st.birthplan?.a) ? Object.fromEntries(Object.entries(st.birthplan.a).filter(([k]) => /^\d{1,3}$/.test(k)).map(([k, v]) => [k, nums(v)])) : {}, ...(str(st.birthplan?.note) ? { note: st.birthplan.note } : {}) };
  const list = (k: string, ok: (x: any) => boolean) => { if (st[k] !== undefined) st[k] = Array.isArray(st[k]) ? st[k].filter((x: any) => obj(x) && ok(x)) : []; };
  list('moments', (m) => str(m.id) && str(m.label) && isIso(m.from) && isIso(m.to));
  list('myRem', (r) => str(r.id) && str(r.label) && isIso(r.date) && ['none', 'week', 'month', 'cycle'].includes(r.rep) && (r.done === undefined || Array.isArray(r.done)));
  list('visits', (v) => str(v.id) && isIso(v.date) && str(v.who) && Array.isArray(v.q) && v.q.every((q: any) => obj(q) && str(q.x)) && (v.notes === undefined || str(v.notes)));
  for (const k of ['tags', 'customSym', 'customMood', 'hiddenSym', 'hiddenMood', 'home', 'homeOff']) if (Array.isArray(st[k])) st[k] = st[k].filter(str);
  const profile = typed(d.profile, s.profile);
  // 0.70.57 : mêmes bornes que les réglages (15 à 90 j, 1 à 15 j) ; une valeur hors limites (sauvegarde modifiée) faussait les prévisions.
  for (const [k, lo, hi] of [['cycleLen', 15, 90], ['periodLen', 1, 15]] as const) {
    const v = (profile as any)[k];
    if (v !== undefined && !(typeof v === 'number' && isFinite(v) && v >= lo && v <= hi)) delete (profile as any)[k];
    else if (v !== undefined) (profile as any)[k] = Math.round(v);
  }
  // 0.70.58 : dates du profil au bon format, choix connus (sinon valeur par défaut) ; pas de contrôle « dans le futur »
  // ici (une horloge de téléphone qui recule rendrait fausses des dates justes).
  const pr = profile as any;
  for (const k of ['lastStart', 'packStart', 'contraStop', 'birth', 'pregStart', 'contraDate', 'packPrev', 'contraSince', 'contraFrom', 'hormoFrom', 'hormoStart', 'pregIn', 'pregEnd', 'dueBy']) if (pr[k] !== undefined && !isIso(pr[k])) delete pr[k];
  if (st.lates !== undefined) { if (Array.isArray(st.lates)) st.lates = st.lates.filter((x: any) => isIso(x)).sort().slice(-8); else delete st.lates; }
  if (pr.losses !== undefined) { if (Array.isArray(pr.losses)) pr.losses = pr.losses.filter((x: any) => obj(x) && isIso(x.a) && isIso(x.b) && isIso(x.end) && x.a <= x.b).map((x: any) => ({ a: x.a, b: x.b, end: x.end })).slice(-8); else delete pr.losses; }
  if (pr.before !== undefined) { if (Array.isArray(pr.before)) pr.before = pr.before.filter((x: any) => obj(x) && CONTRAS.includes(x.m) && isIso(x.to)).map((x: any) => ({ m: x.m, to: x.to, ...(isIso(x.from) ? { from: x.from } : {}), ...(isIso(x.last) ? { last: x.last } : {}), ...(isIso(x.cf) ? { cf: x.cf } : {}), ...(isIso(x.cs) ? { cs: x.cs } : {}), ...(isIso(x.on) ? { on: x.on } : {}), ...(Number.isInteger(x.w) && x.w >= 4 && x.w <= 13 ? { w: x.w } : {}) })).slice(-6); else delete pr.before; }
  if (pr.injs !== undefined) { if (Array.isArray(pr.injs)) pr.injs = pr.injs.filter((x: any) => obj(x) && isIso(x.d) && typeof x.w === 'number' && x.w >= 0 && x.w < 100).map((x: any) => ({ d: x.d, w: x.w })).sort((a: any, b: any) => (a.d < b.d ? -1 : 1)).slice(-8); else delete pr.injs; }
  if (!['standard', 'perimenopause', 'postpartum', 'pregnancy', 'conception', 'hormone'].includes(pr.mode)) pr.mode = 'standard';
  for (const k of ['noWomb', 'wombAuto', 'noOvary']) if (pr[k] !== undefined && pr[k] !== true) delete pr[k];
  if (pr.wombAt !== undefined && !isIso(pr.wombAt)) delete pr.wombAt;
  if (!CONTRAS.includes(pr.contra)) pr.contra = 'none';
  if (pr.regimen !== undefined && !['21_7', '24_4', 'cont'].includes(pr.regimen)) delete pr.regimen;
  if (pr.regimen === '24_4' && (pr.contra === 'ring' || pr.contra === 'patch')) pr.regimen = '21_7'; // rythme d'une pilule d'avant : ni l'anneau ni le patch n'en ont un de 24 jours (0.127)
  if (pr.birthYear !== undefined && !(Number.isInteger(pr.birthYear) && pr.birthYear >= 1900 && pr.birthYear <= 2100)) delete pr.birthYear;
  for (const k of ['loss', 'birthAuto', 'breastfeeding', 'variable', 'irregular']) if (pr[k] !== undefined && typeof pr[k] !== 'boolean') delete pr[k];
  if (pr.contraPrev !== undefined && typeof pr.contraPrev !== 'string') delete pr.contraPrev;
  for (const k of ['contraYears', 'injWeeks']) if (pr[k] !== undefined && !(typeof pr[k] === 'number' && pr[k] > 0 && pr[k] < 100)) delete pr[k];
  if (obj(pr.pillStock) && pr.pillStock.was !== undefined && !(obj(pr.pillStock.was) && isIso(pr.pillStock.was.start) && isIso(pr.pillStock.was.from) && Number.isFinite(pr.pillStock.was.n) && (pr.pillStock.was.prev === undefined || isIso(pr.pillStock.was.prev)))) delete pr.pillStock.was;
  if (pr.pillStock !== undefined && !(obj(pr.pillStock) && Number.isFinite(pr.pillStock.n) && isIso(pr.pillStock.from))) delete pr.pillStock;
  // Identifiants repris dans des attributs HTML : lettres, chiffres et tirets seulement.
  for (const k of ['moments', 'myRem', 'visits']) if (Array.isArray(st[k])) for (const x of st[k]) if (!/^[\w-]{1,40}$/.test(x.id)) x.id = 'x' + Math.random().toString(36).slice(2, 10);
  const alerts = typed(d.alerts, s.alerts);
  alerts.log = alerts.log.filter((l: any) => l && typeof l === 'object' && typeof l.id === 'string');
  return {
    ...d,
    ...(obj(s) ? s : {}),
    profile,
    settings,
    cycles: typed(d.cycles, s.cycles),
    alerts,
    days: cleanDays(s.days),
  };
}

const obj = (v: unknown): v is Record<string, any> => !!v && typeof v === 'object' && !Array.isArray(v);
/** 0.70.41 : fusionne avec les valeurs par défaut ; une valeur connue du mauvais type (liste attendue, nombre…) reprend la valeur par défaut. */
function typed<T extends object>(def: T, v: unknown): T {
  const out: any = { ...def };
  if (!obj(v)) return out;
  for (const k of Object.keys(v)) {
    const want = (def as any)[k], got = v[k];
    if (want === undefined) { out[k] = got; continue; }
    if (Array.isArray(want)) { if (Array.isArray(got)) out[k] = got; continue; }
    if (obj(want)) { if (obj(got)) out[k] = { ...want, ...got }; continue; }
    if (typeof got === typeof want && !(typeof got === 'number' && !isFinite(got))) out[k] = got;
  }
  return out;
}

// 0.70.41 : une sauvegarde abîmée ou modifiée à la main (symptômes en texte, température « abc », date impossible…)
// faisait planter l'affichage. On garde tout ce qui est lisible et on écarte seulement les valeurs du mauvais type.
const LISTS = ['sexy', 'painAreas', 'painKind', 'painWhen', 'sym', 'symHi', 'mood', 'meds', 'tags', 'act', 'prod'];
const NUMS = ['pain', 'bleedOff', 'moodHit', 'painImpact', 'painRelief', 'energy', 'sleep', 'temp', 'hot', 'weight', 'sleepH', 'water', 'libido', 'stress', 'u'];
const TEXTS = ['dis', 'sex', 'pill', 'lh', 'mucus', 'ptest', 'lochia', 'note'];
/** Horodatage plausible (de 1970 à 2096) : au-delà, l'affichage d'une heure plante. */
const okMs = (n: unknown): n is number => typeof n === 'number' && n > 0 && n < 4e12;
const okDate = (k: string) => isIso(k);
export function cleanDay(v: any): Day | null {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return null;
  const d: any = { ...v };
  if (d.flow !== undefined && !FLOWS.includes(d.flow)) delete d.flow;
  for (const k of LISTS) if (d[k] !== undefined) {
    if (!Array.isArray(d[k])) delete d[k];
    else d[k] = d[k].filter((x: unknown) => typeof x === 'string');
  }
  for (const k of NUMS) if (d[k] !== undefined && !(typeof d[k] === 'number' && isFinite(d[k]))) delete d[k];
  for (const k of TEXTS) if (d[k] !== undefined && typeof d[k] !== 'string') delete d[k];
  for (const k of ['auto', 'tempOut', 'night', 'end', 'feAuto']) if (d[k] !== undefined && typeof d[k] !== 'boolean') delete d[k];
  if (d.pbac !== undefined && (typeof d.pbac !== 'object' || !d.pbac || Array.isArray(d.pbac))) delete d.pbac;
  if (d.pbac) d.pbac = Object.fromEntries(Object.entries(d.pbac).filter(([, n]) => typeof n === 'number' && isFinite(n)));
  if (d.tx !== undefined) { const x: any = {}; if (obj(d.tx)) for (const k in d.tx) if (/^[\w-]{1,40}$/.test(k) && Array.isArray(d.tx[k])) { const l = d.tx[k].filter((y: any) => ['am', 'noon', 'pm', 'night'].includes(y)); if (l.length) x[k] = l; } if (Object.keys(x).length) d.tx = x; else delete d.tx; }
  if (d.bp !== undefined) { const nb = (n: any, a: number, b: number) => Number.isFinite(n) && n >= a && n <= b; d.bp = Array.isArray(d.bp) ? d.bp.filter((x: any) => x && okMs(x.t) && nb(x.s, 60, 260) && nb(x.d, 30, 160) && x.s - x.d >= 10).map((x: any) => ({ t: x.t, s: x.s, d: x.d, ...(nb(x.p, 30, 220) ? { p: x.p } : {}) })) : []; if (!d.bp.length) delete d.bp; }
  if (d.baby !== undefined) { d.baby = Array.isArray(d.baby) ? d.baby.filter((x: any) => x && ['l', 'r', 'bo', 'wet', 'dirty', 'sleep'].includes(x.k) && okMs(x.t) && (x.e === undefined || okMs(x.e)) && (x.ml === undefined || Number.isFinite(x.ml))) : []; if (!d.baby.length) delete d.baby; }
  for (const k of ['kicks', 'contr']) if (d[k] !== undefined) {
    if (!Array.isArray(d[k])) delete d[k];
    else d[k] = d[k].filter((x: any) => x && typeof x === 'object' && typeof x.s === 'number');
  }
  return d;
}
export function cleanDays(days: any): Record<string, Day> {
  if (!days || typeof days !== 'object' || Array.isArray(days)) return {};
  const out: Record<string, Day> = {};
  for (const k of Object.keys(days)) {
    if (!okDate(k)) continue;
    const d = cleanDay(days[k]);
    if (d) out[k] = d;
  }
  return out;
}

/** Un jour est-il vide (rien de noté) ? */
/** Un jour rempli d'un appui par « Rien à signaler » (rattrapage) : il s'efface devant toute vraie saisie, même importée. */
export const isCalmDay = (d: Day | undefined) => !!d && d.u === 1 && d.pain === 0 && Object.keys(d).every((k) => ['u', 'pain', 'end', 'auto', 'feAuto'].includes(k));
/** Ce qui reste d'un jour calme face à une vraie saisie : la saisie, et la fin des règles si elle était dite. */
export const overCalm = (calm: Day, real: Day): Day => (calm.end && !real.end ? { ...real, end: true } : real);
export const isEmptyDay = (d: Day | undefined) => !d || Object.keys(d).filter((k) => k !== 'u' && k !== 'auto' && k !== 'end' && k !== 'feAuto').every((k) => {
  const v = (d as any)[k];
  return v === undefined || v === null || v === '' || (Array.isArray(v) && !v.length);
});

/** Symptômes d'un jour, bouffées de chaleur comptées comprises : en périménopause elles sont notées en nombre (`hot`), et la recherche disait « rien de noté » (0.131). « Aucune » (0) ne compte pas. */
export const symsOf = (d: Day | undefined): string[] => (!d ? [] : (d.hot || 0) > 0 && !d.sym?.includes('hotflash') ? [...(d.sym || []), 'hotflash'] : d.sym || []);
