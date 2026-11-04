# Tests

Les tests utilisent le lanceur intégré à Node.js (`node:test`) et ne nécessitent aucune dépendance supplémentaire.

## Lancer les tests

Tous les tests :

```
npm test
```

Un seul test, en filtrant sur son nom :

```
node --test --test-name-pattern="refuses to overwrite"
```

## Fonctionnement

[`test/cern-job.test.js`](../test/cern-job.test.js) lance le vrai programme comme le ferait un utilisateur :

- Un serveur HTTP local, sur un port libre choisi au démarrage, sert les pages de test. Aucun accès à Internet n'est nécessaire.
- Chaque test s'exécute dans son propre dossier temporaire, supprimé à la fin.
- Les vérifications portent sur le fichier créé, les messages et le code de sortie.

## Ce qui est couvert

| Groupe | Vérifications |
|---|---|
| `Markdown generated from real job pages` | Le fichier généré est identique au fichier attendu, sans aucun avertissement |
| `Rich text conversion` | Gras, italique, liens, entités HTML, espaces, listes, texte de `.content-more`, caractères `$&` |
| `Missing page parts` | Éléments omis, un avertissement pour chacun, fichier quand même écrit |
| `Output file` | Nom par défaut, refus d'écraser, `--force` |
| `Failures` | Arguments incorrects (code 2), erreur HTTP et page qui n'est pas une offre (code 1, aucun fichier créé) |
| `Help` | Aide affichée, code 0 |

## Fixtures

Le dossier [`test/fixtures/`](../test/fixtures/) contient, pour chaque cas, une page HTML et le fichier Markdown attendu. Les pages ont été capturées le 04/11/2026.

| Fixture | Ce qu'elle couvre en particulier |
|---|---|
| `planning-engineer` | Offre de référence, avec bloc « Employment conditions » |
| `event-reconstruction-physicist` | Texte sur plusieurs paragraphes, bloc « Medical hazard » avec sa mention |
| `short-term-internship` | Offre sans grade ni bloc détaillé, valeurs non datées (`To be discussed`, `1 to 6`) |

Les autres cas, comme les pages incomplètes, utilisent de petites pages HTML écrites directement dans le fichier de test.

## Ajouter une page réelle

Remplacez `<nom>` et `<url>` :

1. Capturez la page et générez le fichier attendu :

   ```
   node -e "fetch(process.argv[1]).then(r=>r.text()).then(t=>require('fs').writeFileSync(process.argv[2],t))" <url> test/fixtures/<nom>.html
   node cern-job.js <url> -o test/fixtures/<nom>.md
   ```

2. Relisez `test/fixtures/<nom>.md` en le comparant à la page. Ce fichier vient du programme lui-même : s'il contient une erreur, le test la validera.
3. Ajoutez `<nom>` à la liste `REAL_PAGES` dans `test/cern-job.test.js`.
4. Lancez `npm test`.

## Après un changement volontaire du format

Si vous modifiez le format de sortie, les tests sur les pages réelles échouent et affichent la différence. Une fois cette différence jugée correcte, corrigez les fichiers `.md` attendus à la main. Évitez de les régénérer sans les relire, car une régression passerait alors inaperçue.

## Fins de ligne

Les tests acceptent des fichiers attendus en CRLF : ils restent donc valides avec `core.autocrlf=true` sous Windows. Le programme, lui, écrit toujours en LF.

## Limite

Ces tests protègent contre les régressions du code, pas contre les changements du site CERN. Voir [Si le site CERN change](architecture.md#si-le-site-cern-change).
