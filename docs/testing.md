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

[`test/job-offer.test.js`](../test/job-offer.test.js) lance le vrai programme comme le ferait un utilisateur, avec les vraies adresses des offres, par exemple `https://careers.cern/jobs/…` :

- Le programme est lancé avec `node --import test/helpers/local-fetch.js`. Ce module, chargé avant le programme, redirige chaque téléchargement vers un serveur HTTP local et lui transmet l'adresse demandée dans l'en-tête `X-Original-Url`. Aucun accès à Internet n'est nécessaire, et le programme ne contient aucun code propre aux tests.
- Le serveur local, sur un port libre choisi au démarrage, sert la page correspondant à l'adresse demandée, ou une erreur 404. Il enregistre aussi les adresses demandées, ce qui permet de vérifier qu'une offre non prise en charge n'est pas téléchargée, et les cookies reçus. Pour simuler une session absente, il renvoie certaines adresses vers sa propre page `/user/login`.
- La variable `UNITAR_COOKIE` de votre environnement n'est pas transmise au programme testé.
- Chaque test s'exécute dans son propre dossier temporaire, supprimé à la fin.
- Les vérifications portent sur le fichier créé, les messages et le code de sortie.

## Ce qui est couvert

| Groupe | Vérifications |
|---|---|
| `Known sites` | Chaque site connu a au moins une page capturée, dont l'adresse est reconnue par son profil |
| `Markdown generated from real job pages` | Le fichier généré est identique au fichier attendu, sans aucun avertissement |
| `Rich text conversion` | Gras, italique, liens, entités HTML, espaces, listes, texte de `.content-more`, caractères `$&` |
| `State of Geneva layout` | Tableau des informations clés avec barre verticale échappée, séparateurs, sous-titres, phrase en gras gardée comme texte, lignes et paragraphes, liens et gras réduits au texte, espaces de largeur nulle, lieu absent signalé |
| `UNITAR layout` | Regroupement des paragraphes en sections, sous-titres issus du gras et des listes imbriquées, points-virgules des listes, définitions inchangées, italique retiré, guillemets droits, date et fuseau, diplômes multiples, grade et section absents signalés |
| `ITU layout` | Informations clés lues dans les lignes « Libellé : valeur », note du libellé après la valeur, valeur fictive `[[…]]` ignorée, nom complet du secteur, division, salaire, regroupement des parties dans `About ITU` et `Your profile`, partie « (continuation) » réunie, sous-titres issus du gras et des libellés courts, listes issues des points-virgules, des lignes `div` et des sauts de ligne, puces `•`, points-virgules des listes, phrase répétée retirée, italique retiré, liens réduits au texte, champs et section absents signalés |
| `WIPO layout` | Données de l'offre lues dans le script de la page, description décodée (`escape`), page téléchargée avec le fuseau de Genève, type de poste, sigle de la division, supérieur hiérarchique, avis en citation après les informations clés, regroupement des parties dans `Your profile`, compétences au niveau `###`, sous-titres issus du gras et de la lettre « a. », éléments « a. » et « 1. » en listes, libellés en gras dans les listes, lignes en liste sous `Your profile`, gras et italique retirés, liens gardés, tableau des salaires remis en ligne, `*` échappé, guillemets droits, partie `Observations` après la ligne de soulignés, champs absents signalés |
| `ICRC layout` | Champs de la colonne latérale, caractère de remplissage U+FFA0 retiré, numéro de l'offre, programme et supérieur hiérarchique lus dans le texte, faits « Libellé : valeur » de « Additional information » sous leurs libellés du fichier, fait inconnu ajouté, lieu complété du pays, regroupement des parties sous la première et dans `Your profile`, partie « . » réunie à la précédente, sous-titre issu d'un paragraphe en gras, phrase en gras gardée, listes issues des sauts de ligne, points-virgules des listes, paragraphes de « Additional information » répartis entre `Our Values` et `How to Apply`, liens réduits au texte, champs absents signalés |
| `ILO layout` | Informations clés de l'en-tête, note du libellé après la valeur, organisation hébergée, branche et supérieur hiérarchique lus dans le texte, regroupement des parties dans `Your profile`, numéros romains retirés, parties « . » et « optional section » réunies à la précédente, sous-titres issus du gras, des libellés courts et des domaines numérotés, phrases mises en listes, listes consécutives réunies, listes imbriquées et sauts de ligne, points-virgules des listes, en-tête et bas de page répartis entre `Conditions of employment` et `Recruitment process`, adresse réunie au paragraphe précédent, liens réduits au texte, `*` échappé, guillemets droits, champs et sections absents signalés |
| `Pages that require signing in` | Cookie de session envoyé au site concerné et à lui seul, renvoi vers la page de connexion (code 1, aucun fichier créé), `--html` sans aucun téléchargement, fichier `--html` absent |
| `Missing page parts` | Éléments omis, un avertissement pour chacun, fichier quand même écrit |
| `Output file` | Nom par défaut, refus d'écraser, `--force` |
| `Unsupported job offers` | Site inconnu, hôte ressemblant, liste des offres d'un site connu, `ge.ch` sans `www.`, liste des offres et page de connexion UNITAR, recherche des offres ITU et offre ITU sans numéro, liste des offres WIPO, offre WIPO sans numéro ou d'un autre espace carrière, liste des offres ICRC et offre ICRC sans numéro, liste des offres ILO, offre ILO sans numéro ou en français : code 3, offres connues listées, aucun téléchargement, aucun fichier |
| `Failures` | Arguments incorrects (code 2), erreur HTTP et page qui n'est pas une offre (code 1, aucun fichier créé) |
| `Help` | Aide affichée avec les offres connues, code 0 |

## Fixtures

Le dossier [`test/fixtures/`](../test/fixtures/) contient un sous-dossier par site, nommé d'après l'`id` de son profil. Chaque cas y a une page HTML et le fichier Markdown attendu.

La liste `REAL_PAGES` du fichier de test associe chaque fixture à son site et à l'adresse à laquelle elle est servie.

Le contenu des fixtures de chaque site est décrit dans sa page de profil : [CERN](sites/cern.md#fixtures), [État de Genève](sites/ge.md#fixtures), [UNITAR](sites/unitar.md#fixtures), [ITU](sites/itu.md#fixtures), [WIPO](sites/wipo.md#fixtures), [ICRC](sites/icrc.md#fixtures), [ILO](sites/ilo.md#fixtures).

Les autres cas, comme les pages incomplètes, utilisent de petites pages HTML écrites directement dans le fichier de test, avec des adresses de sites connus.

## Ajouter une page réelle

Remplacez `<site>`, `<nom>` et `<url>` :

1. Capturez la page et générez le fichier attendu :

   ```
   node -e "fetch(process.argv[1]).then(r=>r.text()).then(t=>require('fs').writeFileSync(process.argv[2],t))" <url> test/fixtures/<site>/<nom>.html
   node job-offer.js <url> -o test/fixtures/<site>/<nom>.md
   ```

   Pour un site qui exige une connexion, enregistrez plutôt la page depuis le navigateur, retirez-en les données du compte (menus, scripts, formulaires et leurs jetons), puis générez le fichier attendu avec `--html`.

2. Relisez `test/fixtures/<site>/<nom>.md` en le comparant à la page. Ce fichier vient du programme lui-même : s'il contient une erreur, le test la validera. Si vous disposez du fichier attendu, rédigé indépendamment de l'outil, utilisez-le à la place.
3. Ajoutez `['<site>', '<nom>', '<url>']` à la liste `REAL_PAGES` dans `test/job-offer.test.js`.
4. Décrivez la fixture dans `docs/sites/<site>.md`.
5. Lancez `npm test`.

## Après un changement volontaire du format

Si vous modifiez le format de sortie, les tests sur les pages réelles échouent et affichent la différence. Une fois cette différence jugée correcte, corrigez les fichiers `.md` attendus à la main. Évitez de les régénérer sans les relire, car une régression passerait alors inaperçue.

## Fins de ligne

Les tests acceptent des fichiers attendus en CRLF : ils restent donc valides avec `core.autocrlf=true` sous Windows. Le programme, lui, écrit toujours en LF.

## Limite

Ces tests protègent contre les régressions du code, pas contre les changements des sites. Voir [Si un site change](architecture.md#si-un-site-change).
