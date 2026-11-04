# Fonctionnement interne

Tout le code se trouve dans [`cern-job.js`](../cern-job.js). La seule dépendance directe est [cheerio](https://cheerio.js.org/), qui analyse le HTML.

## Déroulement

```
parseCommandLine  →  fetchPage  →  jobToMarkdown  →  writeFile
   arguments         page HTML       Markdown        fichier
```

1. `parseCommandLine` valide les arguments et l'adresse. Une erreur à ce stade donne le code de sortie 2.
2. `fetchPage` télécharge la page, en suivant les redirections, avec un délai maximal de 30 secondes. Une réponse HTTP en erreur arrête le programme.
3. `jobToMarkdown` extrait les données et construit le texte.
4. `main` écrit le fichier. Sans `--force`, l'écriture utilise le mode `wx`, qui échoue si le fichier existe : aucun contenu ne peut être écrasé par accident, même si le fichier apparaît juste avant l'écriture.

Le fichier n'est écrit qu'une fois la page récupérée et analysée. Un échec à ces étapes ne laisse donc aucun fichier.

## Fonctions d'extraction

| Fonction | Rôle |
|---|---|
| `jobToMarkdown` | Vérifie le titre, assemble les sections et signale celles qui manquent |
| `summaryItems` | Construit le bloc d'informations clés et signale les champs manquants |
| `conditionItems` | Construit le contenu de la section `Conditions` |
| `richTextBlocks` | Convertit du texte libre en paragraphes et en listes |
| `listItems` | Extrait les éléments d'une liste HTML |
| `inlineMarkdown` | Convertit le gras, l'italique et les liens |
| `bulletList`, `normalizeSpace` | Mettent en forme les listes et les espaces |

## Sélecteurs HTML

L'outil dépend de la structure HTML du site CERN :

| Donnée | Sélecteur |
|---|---|
| Titre | `h1.job-offer__title` |
| Référence | `.job-offer__header-infos .ref` |
| Lieu | `.job-offer__header-infos .location` |
| Date limite | `.job-offer__header-infos .before` |
| Lien pour postuler | attribut `href` de `.job-offer__header-infos a.apply` |
| What you'll do | `.job-offer__missions .content` |
| Your responsibilities | premier `ul` de `.job-offer__responsibilities` |
| Your profile | premier `ul` de `.job-offer__profile-list` |
| Your skills | premier `ul` de `.job-offer__skills` |
| Conditions, informations courtes | `.job-offer__conditions-top .item` : premier `strong` pour le libellé, premier `span` pour la valeur |
| Conditions, blocs détaillés | `.job-offer__conditions-table-item` : `h3` pour le titre, `ul` pour les éléments, `.notice` pour la mention |

Deux détails de la page comptent :

- **Texte masqué :** la suite d'un texte long est dans un second bloc, `.content.content-more`, que le sélecteur `.content` inclut aussi.
- **Éléments de liste masqués :** les éléments `li.hidden` sont présents dans le HTML et cachés seulement à l'affichage. Ils sont donc extraits comme les autres.

La classe `employment-conditions` distingue le bloc dont les éléments sont repris sans préfixe. Voir [Contenu de la section Conditions](output-format.md#contenu-de-la-section-conditions).

## Choix de conception

- **Titre manquant bloquant, autres éléments non :** sans titre, la page n'est probablement pas une offre et le programme s'arrête. Pour un autre élément manquant, un fichier partiel accompagné d'un avertissement reste utile.
- **Aucune restriction sur le domaine :** seules comptent la validité de l'adresse (`http` ou `https`) et la structure de la page. Cela permet aussi aux tests d'utiliser un serveur local.
- **Aucun enregistrement local :** chaque exécution télécharge la page.

## Si le site CERN change

Les tests utilisent des pages figées et ne peuvent donc pas détecter un changement du site. Le signe d'un tel changement est un avertissement ou l'erreur `This page is not a CERN job offer` sur une offre valide.

1. Lancez l'outil sur une offre actuellement ouverte et notez les éléments signalés comme manquants.
2. Ouvrez la page dans un navigateur et repérez la nouvelle structure avec l'inspecteur.
3. Mettez à jour les sélecteurs dans `cern-job.js` et le tableau ci-dessus.
4. [Ajoutez la nouvelle page comme fixture](testing.md#ajouter-une-page-réelle), pour que la nouvelle structure soit couverte.
5. Lancez `npm test`.

Une erreur peut aussi passer inaperçue : un sélecteur qui trouve autre chose que l'élément voulu ne déclenche aucun avertissement. Relisez donc de temps en temps un fichier généré.
