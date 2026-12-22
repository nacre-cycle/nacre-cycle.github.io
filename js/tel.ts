// Appeler tout de suite, en un geste : le 15 et le 112 (en portugais du Brésil : 192 ; en anglais : 999, 911 ou 112).
import { icon } from './icons.ts';
import { getLang, t } from './i18n.ts';
export const telBtns = () => (({ fr: ['15', '112'], pt: ['192'], en: ['999', '911', '112'] } as Record<string, string[]>)[getLang()] || ['112']).map((n) => `<a class="btn soft tel-btn" href="tel:${n}">${icon('phone', 18)} ${t('Appeler le {n}', { n })}</a>`).join('');
