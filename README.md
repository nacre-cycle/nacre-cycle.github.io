# Nacre

Application de suivi des règles, **privée par conception**.

- Les données restent sur l'appareil, chiffrées (AES-256-GCM, WebCrypto). Pas de compte, pas de serveur, pas de publicité, pas de traceur.
- Une politique de sécurité du contenu (CSP) empêche toute connexion vers l'extérieur.
- Prévisions honnêtes en fourchette, avec un niveau de confiance et « Pourquoi ces dates ? ».
- Alertes santé calmes et sourcées (FIGO 2018, ACOG, Bull 2019, Wilcox 1995), jamais de diagnostic.
- Bibliothèque de plus de 100 articles sourcés, parcours guidés, exercices, quiz et lexique, en 6 langues, lisibles sans connexion.
- Grossesse, essais, après la naissance, périménopause, traitement hormonal : l'app s'adapte à la situation.
- Sauvegarde chiffrée `.nacre`, import depuis Flo, Clue et drip, export CSV, rapport pour un ou une professionnelle de santé.

Version web en construction : https://nacre-cycle.github.io/

Nacre est une aide au suivi, pas un dispositif médical, et ne doit pas servir de contraception.

## Développement

```
npm install
npm run dev     # serveur local
npm test        # vérification TypeScript + tests de la logique
npm run build   # site prêt à publier dans dist/
```

Chaque envoi sur `main` est vérifié (tests) puis publié automatiquement sur GitHub Pages.
