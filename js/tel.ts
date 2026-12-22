// Appeler tout de suite, en un geste : le 15 (en français) et le 112.
import { icon } from './icons.ts';
import { getLang, t } from './i18n.ts';
export const telBtns = () => ['15', '112'].filter((n) => n !== '15' || getLang() === 'fr').map((n) => `<a class="btn soft tel-btn" href="tel:${n}">${icon('phone', 18)} ${t('Appeler le {n}', { n })}</a>`).join('');
