// Mots longs (0.155) : où couper un mot quand sa case est trop étroite. Rien ne se voit tant que le mot tient sur sa ligne.
const CUT: Record<string, string> = { Folliculaire: 'Folli-cu-laire', Follicular: 'Folli-cu-lar', Folicular: 'Foli-cu-lar', Follicolare: 'Folli-co-lare', Follikelphase: 'Follikel-phase', Lutealphase: 'Luteal-phase', Fruchtbar: 'Frucht-bar', 'menstruação': 'menstrua-ção', Schwangerschaftsmodus: 'Schwangerschafts-modus' };
export const cut = (x: string): string => x.replace(/[\p{L}]+/gu, (w) => (CUT[w] ? CUT[w].replace(/-/g, '\u00ad') : w));
