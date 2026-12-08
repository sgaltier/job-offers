# Profil CERN

Profil : [`sites/cern.js`](../../sites/cern.js). Fixtures : [`test/fixtures/cern/`](../../test/fixtures/cern/).

## Adresses acceptées

| | |
|---|---|
| Hôte | `careers.cern` |
| Chemin | `/jobs/<offre>/`, la barre finale étant facultative |
| Exemple | `https://careers.cern/jobs/ep-atl-po-2026-200-ld-2/` |

Les paramètres après `?` sont ignorés. La liste des offres (`https://careers.cern/jobs/`) et les autres pages du site sont refusées.

La liste des offres ouvertes se trouve sur [careers.cern/jobs](https://careers.cern/jobs/).

## Format du fichier

```markdown
# <titre de l'offre>

- Reference: <référence>
- Location: <lieu>
- Application deadline: <date limite>
- Apply: <lien pour postuler>

## What you'll do

<texte libre>

## Your responsibilities
- <élément>

## Your profile
- <élément>

## Your skills
- <élément>

## Conditions
- <élément>
```

`What you'll do` est la seule section de texte libre. Le texte masqué derrière « View more » est repris intégralement.

### Informations clés

| Champ | Contenu |
|---|---|
| `Reference` | Référence de l'offre, par exemple `EP-ATL-PO-2026-200-LD` |
| `Location` | Lieu de travail |
| `Application deadline` | Date limite telle qu'affichée, sans le mot « Before ». Les dates sont au format du site, JJ/MM/AAAA |
| `Apply` | Adresse complète du bouton « Apply now » |

La date de début souhaitée figure dans la section `Conditions`, pas dans ce bloc.

### Contenu de la section Conditions

La section regroupe, dans cet ordre :

1. **Les informations courtes de l'offre**, avec leur libellé d'origine : `Ideal start date:`, `Contract duration (in months):`, `Grade range:`, `Benchmark job:`, `Job flexibility:`. `Team supervision` n'a pas de valeur : sa présence signifie que le poste comporte de l'encadrement.
2. **Les blocs détaillés**, qui varient selon les offres :
   - Les éléments d'« Employment conditions » sont repris sans préfixe.
   - Les éléments des autres blocs sont préfixés par le titre du bloc, car ils perdraient sinon leur sens.
   - Une mention associée à un bloc devient un élément de liste à part.

Exemple pour une offre avec un risque médical :

```markdown
## Conditions
- Ideal start date: 01/01/2027
- Contract duration (in months): 24
- Job flexibility: Hybrid
- Team supervision
- Medical hazard: Shift work
- Given the occupational health risks associated with this position, the selected candidate must obtain medical clearance before a contract offer is confirmed.
- Participation in a regular stand-by duty, including nights, Sundays and official holidays.
- Work during nights, Sundays and official holidays.
```

Toutes les offres n'ont pas toutes ces lignes. Un stage peut par exemple ne pas avoir de grade ni de bloc détaillé.

### Parties non reprises

Département, avantages, critères d'éligibilité, documents à fournir et foire aux questions.

## Sélecteurs HTML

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

La classe `employment-conditions` distingue le bloc dont les éléments sont repris sans préfixe.

## Fixtures

Pages capturées le 04/11/2026 :

| Fixture | Ce qu'elle couvre en particulier |
|---|---|
| `planning-engineer` | Offre de référence, avec bloc « Employment conditions » |
| `event-reconstruction-physicist` | Texte sur plusieurs paragraphes, bloc « Medical hazard » avec sa mention |
| `short-term-internship` | Offre sans grade ni bloc détaillé, valeurs non datées (`To be discussed`, `1 to 6`) |
