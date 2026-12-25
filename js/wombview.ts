// « Je n'ai plus d'utérus », à l'écran : la carte de l'accueil, les précisions dans « Ma situation », la ligne du rapport.
import { S, commit, on, onInput } from './app.ts';
import { today } from './core.ts';
import { fmtShort, t } from './i18n.ts';
import type { State } from './model.ts';
import { articleTitle } from './library.ts';
import { askDate, autoAt, noWomb } from './womb.ts';

const early = () => `<button class="link" data-a="art-open" data-page="earlymeno">${articleTitle('earlymeno')}</button>`;
export function wombCard(): string {
  if (S.state.settings.discreet) return `<section class="card glass"><h3>${t('Pas de prévision pour l\'instant')}</h3><button class="link" data-a="open" data-sheet="mode">${t('Ma situation')}</button></section>`;
  return `<section class="card glass"><p class="eyebrow">${t('Ma situation')}</p><h3>${t('Sans règles ni prévisions')}</h3><p class="muted">${t('Tu peux noter tes symptômes, ton moral et tes traitements. Ton historique et ton rapport restent là.')}</p><p class="small" style="margin-top:8px">${t('Un saignement, même léger ? Note-le et demande un avis médical.')}</p><button class="link" data-a="art-open" data-page="hyster">${articleTitle('hyster')}</button>${S.state.profile.noOvary ? ' ' + early() : ''}</section>`;
}
/** Une année tapée à moitié (« 0024 ») n'est pas une date d'opération. */
const minAt = () => `${Math.max(1940, S.state.profile.birthYear || 0)}-01-01`;
export function wombSub(sw: (act: string, on: boolean) => string): string {
  const p = S.state.profile;
  return `<label class="lab" for="w-at">${t('Date de l\'opération')}</label><input class="field" type="date" id="w-at" min="${minAt()}" max="${today()}" value="${p.wombAuto ? '' : p.wombAt || ''}" data-in="w-at" data-on="change"><p class="small">${t('Facultatif, même approximative.')}</p>${askDate(S.state) ? `<p class="small" style="margin-top:6px">${t('Un saignement récent est noté. S\'il est venu après l\'opération, demande un avis médical et indique la date ici.')}</p>` : ''}
  <div class="li" style="padding:12px 0"><span class="lt"><b>${t('Mes deux ovaires ont été retirés aussi')}</b></span>${sw('w-ov', !!p.noOvary)}</div>${p.noOvary ? `<p class="small" style="margin:0 0 4px">${t('Avant la ménopause, elle commence alors dès l\'opération. Un traitement hormonal est souvent proposé : parles-en à ton équipe.')}</p>${early()}` : ''}`;
}
on('w-ov', () => commit((s) => { if (s.profile.noOvary) delete s.profile.noOvary; else s.profile.noOvary = true; }));
onInput('w-at', (el) => { const v = (el as HTMLInputElement).value; if (v && (v < minAt() || v > today())) return; commit((s) => { const p = s.profile; if (v) { p.wombAt = v; delete p.wombAuto; } else { p.wombAt = autoAt(s.days); p.wombAuto = true; } }); });
/** Pour le rapport. */
export function wombFact(s: State): string {
  const p = s.profile; if (!noWomb(p)) return '';
  const d = p.wombAuto || !p.wombAt ? '' : fmtShort(p.wombAt);
  return p.noOvary ? (d ? t('Utérus et ovaires retirés le {d}.', { d }) : t('Utérus et ovaires retirés.')) : d ? t('Utérus retiré le {d}.', { d }) : t('Utérus retiré.');
}
