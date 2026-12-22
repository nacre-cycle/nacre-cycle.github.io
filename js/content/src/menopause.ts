const s: Record<string, [string, string][]> = {
  hotflashes: [
    ['Ameli — Ménopause : définition, symptômes et diagnostic', 'https://www.ameli.fr/assure/sante/themes/menopause/symptomes-diagnostic'],
    ['Ameli — Bien vivre la ménopause', 'https://www.ameli.fr/assure/sante/themes/menopause/vivre-lors-menopause'],
    ['Inserm — Ménopause', 'https://www.inserm.fr/dossier/menopause/'],
    ['NHS — Things you can do to help menopause symptoms', 'https://www.nhs.uk/conditions/menopause-and-perimenopause/things-you-can-do/'],
  ],
  mht: [
    ['Ameli — Périménopause et ménopause : mode de vie et traitement', 'https://www.ameli.fr/assure/sante/themes/menopause/traitement'],
    ['Santé.fr — Les traitements pour la ménopause', 'https://www.sante.fr/menopause-perimenopause/traitements-pour-menopause'],
    ['Inserm — Ménopause', 'https://www.inserm.fr/dossier/menopause/'],
    ['NHS — Benefits and risks of HRT', 'https://www.nhs.uk/medicines/hormone-replacement-therapy-hrt/benefits-and-risks-of-hormone-replacement-therapy-hrt/'],
  ],
  nohormones: [
    ['NICE — Menopause (NG23), recommandations', 'https://www.nice.org.uk/guidance/ng23/chapter/Recommendations'],
    ['Ameli — Périménopause et ménopause : mode de vie et traitement', 'https://www.ameli.fr/assure/sante/themes/menopause/traitement'],
    ['Santé.fr — Les traitements pour la ménopause', 'https://www.sante.fr/menopause-perimenopause/traitements-pour-menopause'],
    ['Inserm — Ménopause', 'https://www.inserm.fr/dossier/menopause/'],
  ],
  vagdry: [
    ['NHS — Vaginal dryness', 'https://www.nhs.uk/symptoms/vaginal-dryness/'],
    ['NICE — Menopause (NG23), recommandations', 'https://www.nice.org.uk/guidance/ng23/chapter/Recommendations'],
    ['Santé.fr — Les traitements pour la ménopause', 'https://www.sante.fr/menopause-perimenopause/traitements-pour-menopause'],
    ['NHS — Symptoms of menopause and perimenopause', 'https://www.nhs.uk/conditions/menopause-and-perimenopause/symptoms/'],
  ],
  bones: [
    ['Ameli — Comprendre l\'ostéoporose', 'https://www.ameli.fr/assure/sante/themes/osteoporose/comprendre-osteoporose'],
    ['Ameli — Ostéoporose : diagnostic et évolution', 'https://www.ameli.fr/assure/sante/themes/osteoporose/diagnostic-evolution'],
    ['Ameli — Ménopause : quelles répercussions sur la santé ?', 'https://www.ameli.fr/assure/sante/themes/menopause/menopause-quelles-repercussions-sur-la-sante'],
    ['NHS — Osteoporosis', 'https://www.nhs.uk/conditions/osteoporosis/'],
  ],
  heart: [
    ['Ameli — Ménopause : quelles répercussions sur la santé ?', 'https://www.ameli.fr/assure/sante/themes/menopause/menopause-quelles-repercussions-sur-la-sante'],
    ['Ameli — Facteurs de risque d\'infarctus chez la femme', 'https://www.ameli.fr/assure/sante/themes/infarctus-myocarde-femme/facteurs-risque'],
    ['Ameli — Infarctus chez la femme : symptômes et prise en charge', 'https://www.ameli.fr/assure/sante/themes/infarctus-myocarde-femme/infarctus-du-myocarde-chez-la-femme-particularites-des-symptomes-et-prise-en-charge'],
    ['ACOG — Heart Health for Women', 'https://www.acog.org/womens-health/faqs/heart-health-for-women'],
  ],
  menosleep: [
    ['Ameli — Ménopause et troubles du sommeil : pourquoi ?', 'https://www.ameli.fr/assure/sante/themes/menopause/le-sommeil-la-menopause/menopause-et-troubles-du-sommeil-pourquoi'],
    ['Ameli — Mieux dormir à la ménopause', 'https://www.ameli.fr/assure/sante/themes/menopause/le-sommeil-la-menopause/mieux-dormir-la-menopause'],
    ['NHS — Insomnia', 'https://www.nhs.uk/conditions/insomnia/'],
  ],
  menomind: [
    ['Ameli — Ménopause : quelles répercussions sur la santé ?', 'https://www.ameli.fr/assure/sante/themes/menopause/menopause-quelles-repercussions-sur-la-sante'],
    ['Inserm — Ménopause', 'https://www.inserm.fr/dossier/menopause/'],
    ['NICE — Menopause (NG23), recommandations', 'https://www.nice.org.uk/guidance/ng23/chapter/Recommendations'],
    ['3114 — Numéro national de prévention du suicide', 'https://3114.fr/'],
  ],
  pericontra: [
    ['NHS — Who can take the combined pill', 'https://www.nhs.uk/contraception/methods-of-contraception/combined-pill/who-can-take-it/'],
    ['Ameli — Périménopause : symptômes et contraception', 'https://www.ameli.fr/assure/sante/themes/menopause/perimenopause-premenopause-symptomes-et-contraception'],
    ['HAS — Contraception chez la femme adulte et l\'adolescente', 'https://www.has-sante.fr/jcms/c_1752542/fr/contraception-chez-la-femme-adulte-et-de-l-adolescente-en-age-de-procreer-hors-post-partum-et-post-ivg'],
    ['NHS — Symptoms of menopause and perimenopause', 'https://www.nhs.uk/conditions/menopause-and-perimenopause/symptoms/'],
  ],
  earlymeno: [
    ['NHS — Early or premature menopause', 'https://www.nhs.uk/conditions/early-or-premature-menopause/'],
    ['Ameli — Ménopause : définition, symptômes et diagnostic', 'https://www.ameli.fr/assure/sante/themes/menopause/symptomes-diagnostic'],
    ['HAS — Insuffisance ovarienne prématurée, synthèse du PNDS (PDF)', 'https://www.has-sante.fr/upload/docs/application/pdf/2021-05/synthese_mg_insuffisance_ovarienne_prematuree.pdf'],
    ['NICE — Menopause (NG23), recommandations', 'https://www.nice.org.uk/guidance/ng23/chapter/Recommendations'],
  ],
};
export default s;
