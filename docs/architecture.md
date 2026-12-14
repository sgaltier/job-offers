# Fonctionnement interne

La seule dépendance directe est [cheerio](https://cheerio.js.org/), qui analyse le HTML.

## Organisation du code

| Fichier | Rôle |
|---|---|
| [`job-offer.js`](../job-offer.js) | Ligne de commande : arguments, choix du profil, téléchargement, écriture du fichier |
| [`sites/index.js`](../sites/index.js) | Liste des sites connus (`SITES`) et recherche du profil d'une adresse (`findSite`) |
| [`sites/<site>.js`](../sites/) | Un profil par site : adresses acceptées et extraction du contenu |
| [`lib/markdown.js`](../lib/markdown.js) | Conversion HTML vers Markdown partagée par les profils, et construction du fichier |

Le code commun ne connaît aucun site en particulier : tout ce qui est propre à un site se trouve dans son profil.

## Déroulement

```
parseCommandLine  →  findSite  →  fetchPage  →  site.extract  →  renderOffer  →  writeFile
   arguments         profil       page HTML       données         Markdown        fichier
```

1. `parseCommandLine` valide les arguments et l'adresse. Une erreur à ce stade donne le code de sortie 2.
2. `findSite` cherche le profil dont l'hôte, le chemin et, s'il y a lieu, les paramètres correspondent à l'adresse. Sans profil, le programme s'arrête avec le code 3, **avant tout accès au réseau**, et affiche les formats d'adresse connus.
3. `fetchPage` télécharge la page, à l'adresse donnée par `downloadUrl` si le profil en a un, en suivant les redirections, avec un délai maximal de 30 secondes. Une réponse HTTP en erreur arrête le programme. Pour un profil avec `cookieEnv`, le cookie de session est envoyé s'il est défini, et un renvoi vers une page que le profil n'accepte pas, en pratique la page de connexion, arrête le programme. Avec `--html`, la page est lue dans le fichier indiqué et rien n'est téléchargé.
4. `site.extract` lit la page et renvoie les données de l'offre, sans mise en forme.
5. `renderOffer` construit le Markdown et signale les éléments manquants.
6. `main` écrit le fichier. Sans `--force`, l'écriture utilise le mode `wx`, qui échoue si le fichier existe : aucun contenu ne peut être écrasé par accident, même si le fichier apparaît juste avant l'écriture.

Le fichier n'est écrit qu'une fois la page récupérée et analysée. Un échec à ces étapes ne laisse donc aucun fichier.

## Profil de site

Un profil est un objet exporté par défaut par `sites/<site>.js` :

| Propriété | Rôle |
|---|---|
| `id` | Identifiant court, aussi nom du dossier de fixtures, par exemple `cern` |
| `name` | Nom affiché dans les messages, par exemple `CERN` |
| `urlFormat` | Format d'adresse affiché dans l'aide et dans le message d'offre non prise en charge |
| `hosts` | Noms d'hôte acceptés, comparés exactement (`www.` compris) |
| `path` | Expression régulière que doit vérifier le chemin de l'adresse, sans les paramètres après `?` |
| `params` | Facultatif, pour un site qui identifie ses offres par un paramètre. Expression régulière que doit vérifier chaque paramètre nommé, par exemple `{ job: /^[\w-]+$/ }`. Un paramètre absent est vide. Les autres paramètres sont ignorés |
| `layout` | Facultatif. Présentation du fichier, voir ci-dessous |
| `cookieEnv` | Facultatif, pour un site qui n'affiche ses offres qu'aux personnes connectées. Nom de la variable d'environnement dont le contenu est envoyé comme en-tête `Cookie`, par exemple `UNITAR_COOKIE` |
| `downloadUrl(url)` | Facultatif. Reçoit l'adresse demandée et renvoie celle à télécharger, par exemple avec un paramètre de fuseau horaire. Sans effet avec `--html` |
| `extract($, url)` | Reçoit la page chargée par cheerio et l'adresse demandée, et renvoie les données de l'offre |

Une adresse est acceptée si son hôte figure dans `hosts`, si son chemin vérifie `path` **et** si ses paramètres vérifient `params`. Le premier profil de `SITES` qui convient est retenu.

`extract` renvoie un objet de cette forme :

```js
{
  title: 'Planning Engineer',
  intro: [],
  summary: [['Reference', 'EP-ATL-PO-2026-200-LD'], ['Location', 'Geneva, Switzerland']],
  notes: [],
  sections: [
    { heading: "What you'll do", blocks: ['Paragraphe…', '- élément\n- élément'] },
    { heading: 'Your skills', items: ['Compétence…'] },
  ],
}
```

- `title` : chaîne vide si le titre est introuvable.
- `intro` : facultatif. Blocs Markdown placés tels quels sous le titre.
- `summary` : paires `[libellé, valeur]`, dans l'ordre d'affichage. Une valeur vide ou `undefined` est omise avec un avertissement.
- `notes` : facultatif. Blocs Markdown placés tels quels après les informations clés, avant le premier séparateur.
- `sections` : `blocks` pour du texte libre (paragraphes et listes déjà convertis en Markdown), `items` pour une liste. Une section sans contenu est omise avec un avertissement.

Sans `layout`, les informations clés forment une liste à puces et les parties sont séparées par une ligne vide. `layout` accepte deux propriétés :

| Propriété | Effet |
|---|---|
| `summaryTable` | `{ heading, columns }` : les informations clés forment un tableau sous le titre `## heading`, avec les en-têtes de colonnes `columns` |
| `separator` | Ligne insérée entre les informations clés et chaque section, par exemple `'---'` |

Le profil de l'État de Genève utilise les deux.

## Fonctions partagées

Dans [`lib/markdown.js`](../lib/markdown.js) :

| Fonction | Rôle |
|---|---|
| `renderOffer` | Vérifie le titre, assemble le fichier et signale les champs et sections manquants |
| `richTextBlocks` | Convertit du texte libre en paragraphes et en listes, pour `blocks` |
| `listItems` | Extrait les éléments d'une liste HTML, pour `items` |
| `bulletList` | Met des éléments en liste à puces, pour construire des `blocks` |
| `inlineMarkdown` | Convertit le gras, l'italique et les liens. Avec `{ plain: true }`, ne garde que le texte |
| `normalizeSpace` | Réduit les espaces et supprime les espaces de largeur nulle |

## Choix de conception

- **Liste fermée de sites :** une adresse inconnue est refusée plutôt que traitée au mieux. Un fichier extrait avec de mauvaises règles serait incomplet ou faux sans que rien ne le signale.
- **Reconnaissance par l'adresse seule :** le profil est choisi avant le téléchargement. Une adresse inconnue ne provoque donc aucun accès au réseau, et l'erreur est immédiate.
- **Profils écrits en code :** chaque site a ses particularités, comme la section `Conditions` du CERN ou les blocs imbriqués des pages de l'État de Genève. Un profil en JavaScript peut les traiter, avec les fonctions partagées pour le reste.
- **Titre manquant bloquant, autres éléments non :** sans titre, la page n'est probablement pas une offre et le programme s'arrête. Pour un autre élément manquant, un fichier partiel accompagné d'un avertissement reste utile.
- **Aucun enregistrement local :** chaque exécution télécharge la page, sauf avec `--html`.
- **Sites avec connexion :** l'outil ne se connecte pas lui-même et ne manipule aucun mot de passe. La page enregistrée depuis le navigateur (`--html`) n'expose rien à l'outil. Le cookie de session n'est lu que dans l'environnement, jamais dans une option qui resterait dans l'historique des commandes, et n'est jamais affiché. Le cookie n'étant pas transmis lors d'un renvoi vers un autre site, il ne part que vers le site du profil.
- **Tests sans code dédié dans le programme :** les tests chargent un module qui redirige les téléchargements vers un serveur local. Le programme reste inchangé et la reconnaissance des adresses est testée avec les vraies adresses. Voir [Tests](testing.md#fonctionnement).

## Si un site change

Les tests utilisent des pages figées et ne peuvent donc pas détecter un changement de site. Les signes d'un tel changement sont un avertissement ou l'erreur `This page is not a <site> job offer` sur une offre valide, ou l'erreur `Unsupported job offer URL` si le site a changé le format de ses adresses.

1. Lancez l'outil sur une offre actuellement ouverte et notez les éléments signalés comme manquants.
2. Ouvrez la page dans un navigateur et repérez la nouvelle structure avec l'inspecteur.
3. Mettez à jour le profil `sites/<site>.js` et sa page `docs/sites/<site>.md`.
4. [Ajoutez la nouvelle page comme fixture](testing.md#ajouter-une-page-réelle), pour que la nouvelle structure soit couverte.
5. Lancez `npm test`.

Une erreur peut aussi passer inaperçue : un sélecteur qui trouve autre chose que l'élément voulu ne déclenche aucun avertissement. Relisez donc de temps en temps un fichier généré.
