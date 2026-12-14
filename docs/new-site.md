# Ajouter un site

L'outil ne traite que les offres des sites sur lesquels il a été entraîné. Entraîner l'outil sur un nouveau site consiste à lui ajouter un profil : le format d'adresse de ses offres et les règles pour en extraire le contenu.

Le contrat d'un profil est décrit dans [Fonctionnement interne](architecture.md#profil-de-site). Deux profils servent d'exemples complets : [CERN](../sites/cern.js), qui utilise la présentation par défaut, et [État de Genève](../sites/ge.js), qui modifie la présentation et convertit lui-même un texte libre aux blocs imbriqués.

Dans les étapes ci-dessous, remplacez `<site>` par un identifiant court en minuscules, par exemple `epfl`.

## 1. Réunir des offres types

Choisissez au moins deux ou trois offres ouvertes, aussi différentes que possible : CDI et stage, texte court et long, sections facultatives présentes ou absentes. Notez leurs adresses.

## 2. Définir le format d'adresse

Comparez les adresses des offres et celles des autres pages du site (liste des offres, recherche, page d'accueil). Le format doit accepter toutes les offres et refuser tout le reste.

- `hosts` : chaque nom d'hôte utilisé par les offres, par exemple `['jobs.example.org']`. Ajoutez la variante en `www.` seulement si le site l'utilise.
- `path` : une expression régulière sur le chemin, ancrée au début (`^`) et à la fin (`$`), par exemple `/^\/offres\/\d+\/?$/`.

Le chemin ne comprend pas les paramètres après `?`. Pour un site qui identifie ses offres par un paramètre (`/job?id=123`), ajoutez `params`, par exemple `{ id: /^\d+$/ }`, sur le modèle du [profil WIPO](sites/wipo.md).

## 3. Repérer la structure des pages

Ouvrez chaque offre dans un navigateur et, avec l'inspecteur, repérez pour chaque donnée un sélecteur CSS qui la désigne sur toutes les offres : titre, informations clés, puis sections.

Vérifiez dans le HTML téléchargé, et pas seulement à l'écran, que le contenu est bien présent : l'outil ne lance pas le JavaScript de la page. Un site dont les offres sont construites par JavaScript ne peut pas être traité tel quel.

Si le téléchargement aboutit à une page de connexion, le site n'affiche ses offres qu'aux personnes connectées : donnez au profil une propriété `cookieEnv`, sur le modèle du [profil UNITAR](sites/unitar.md#connexion-obligatoire), et travaillez sur des pages enregistrées depuis le navigateur avec `--html`.

Choisissez les intitulés des champs et des sections. Reprendre ceux du site rend le fichier plus facile à comparer avec la page.

Si vous avez un exemple du fichier Markdown à obtenir, ajoutez-le comme fichier attendu à l'étape 6 : le test indique tout écart. Choisissez aussi la présentation (`layout`), voir [Fonctionnement interne](architecture.md#profil-de-site).

## 4. Écrire le profil

Créez `sites/<site>.js` :

```js
import { listItems, normalizeSpace, richTextBlocks } from '../lib/markdown.js';

export default {
  id: '<site>',
  name: 'Example',
  urlFormat: 'https://jobs.example.org/offres/<id>/',
  hosts: ['jobs.example.org'],
  path: /^\/offres\/\d+\/?$/,

  extract($, url) {
    return {
      title: normalizeSpace($('h1.offer-title').text()),
      summary: [
        ['Location', normalizeSpace($('.offer-location').text())],
        ['Deadline', normalizeSpace($('.offer-deadline').text())],
      ],
      sections: [
        { heading: 'Description', blocks: richTextBlocks($, $('.offer-description').toArray()) },
        { heading: 'Requirements', items: listItems($, $('.offer-requirements ul').first()) },
      ],
    };
  },
};
```

Puis ajoutez-le à la liste `SITES` de [`sites/index.js`](../sites/index.js) :

```js
import cern from './cern.js';
import ge from './ge.js';
import example from './<site>.js';

export const SITES = [cern, ge, example];
```

Si deux profils peuvent accepter la même adresse, le premier de la liste est retenu : rendez plutôt leurs formats exclusifs.

## 5. Vérifier sur les offres types

Lancez l'outil sur chaque offre réunie à l'étape 1 :

```
node job-offer.js <url> -o test.md
```

Il ne doit afficher aucun avertissement, sauf pour un élément réellement absent de la page. Comparez chaque fichier à la page dans le navigateur. Vérifiez aussi qu'une page du site qui n'est pas une offre est refusée avec le code 3.

## 6. Ajouter les tests

Ajoutez au moins une offre comme fixture, dans `test/fixtures/<site>/`, en suivant [Ajouter une page réelle](testing.md#ajouter-une-page-réelle). Si l'on vous a fourni le fichier attendu, utilisez-le plutôt que celui généré par l'outil. Le test `Known sites` échoue tant qu'un site connu n'a aucune page capturée.

Ajoutez aussi au test `Unsupported job offers` une page du site qui n'est pas une offre, par exemple sa liste d'offres.

Si le profil a des règles propres au site, couvrez-les avec une petite page écrite dans le fichier de test, sur le modèle de `State of Geneva layout`.

## 7. Documenter

1. Créez `docs/sites/<site>.md` sur le modèle de [Profil CERN](sites/cern.md) : adresses acceptées, format du fichier, sélecteurs et fixtures.
2. Ajoutez le site au tableau « Sites connus » et à la liste « Profils de site » du [README](../README.md), ainsi qu'à la liste des profils de [Format du fichier généré](output-format.md).
