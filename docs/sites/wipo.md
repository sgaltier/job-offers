# Profil WIPO

Profil : [`sites/wipo.js`](../../sites/wipo.js). Fixtures : [`test/fixtures/wipo/`](../../test/fixtures/wipo/).

Offres de l'Organisation mondiale de la propriété intellectuelle (OMPI, en anglais WIPO), publiées sur le site Taleo wipo.taleo.net.

## Adresses acceptées

| | |
|---|---|
| Hôte | `wipo.taleo.net` |
| Chemin | `/careersection/wp_2/jobdetail.ftl` |
| Paramètre | `job`, la référence de l'offre : lettres, chiffres, `-` et `_` |
| Exemple | `https://wipo.taleo.net/careersection/wp_2/jobdetail.ftl?job=26333-FT_LT` |

Les autres paramètres sont ignorés. La liste des offres (`jobsearch.ftl`), une offre sans paramètre `job`, les autres espaces carrière (`/careersection/<autre>/`) et les autres pages du site sont refusés.

Les offres sont publiques : aucune connexion n'est nécessaire.

### Fuseau horaire

Le site donne la date limite dans le fuseau indiqué par les paramètres `tz` ou `tzname` de l'adresse, que le navigateur ajoute. Sans eux, le fuseau varie d'une requête à l'autre. Le profil télécharge donc toujours la page avec `tzname=Europe/Zurich`, à la place de `tz` et `tzname` s'ils sont présents : la date limite est en heure de Genève.

Avec `--html`, la page enregistrée garde le fuseau du navigateur, mais le fichier indique tout de même `(Geneva time)`.

## Format du fichier

```markdown
# <titre de l'offre>

> **Source :** [wipo.taleo.net – WIPO Staff Recruitment, vacancy <référence>](https://wipo.taleo.net/careersection/wp_2/jobdetail.ftl?job=<référence>)

## At a glance

| Item | Detail |
|---|---|
| **Organization** | World Intellectual Property Organization (WIPO) |
| **Vacancy reference** | <référence> |
| **Grade** | <grade> |
| **Type of post** | <type> |
| **Contract duration** | <durée> |
| **Publication date** | <date> |
| **Application deadline** | <date et heure> (Geneva time) |
| **Total annual salary** | <total> (annual salary <salaire> + post adjustment <indemnité>) |
| **Division** | <nom> (<sigle>) |
| **Department** | <nom> (<sigle>) |
| **Sector** | <nom> |
| **Reporting to** | <supérieur> |
| **Duty station** | <lieu> |

> **Important notice regarding application deadline:** <avis>

---

## Organizational Context

### Organizational Setting

<texte libre>

---

## Duties and Responsibilities

<texte libre>

- **<libellé>:** <élément>;
- <élément>.

---

## Your profile

### Requirements

#### Education (Essential)

- <élément>;
- <élément>.

### Job Related Competencies (Essential)

- **<libellé>:** <élément>.

### Organizational Competencies

1. <compétence>.
2. <compétence>.

---

## Information

### Annual Salary

<texte libre>

| Grade | Annual salary | Post adjustment | Total salary | Currency |
|---|---|---|---|---|
| <grade> | <salaire> | <indemnité> | <total> | <devise> |

### Additional Information

<texte libre>

---

## Observations

<texte libre>

---

## Duty Station

<lieu>
```

### Informations clés

Le site ne place pas les données de l'offre dans la page elle-même : un script de la page les remplit au chargement. Le profil les lit dans ce script, chacune d'après sa clé.

| Champ | Contenu |
|---|---|
| `Organization` | Toujours `World Intellectual Property Organization (WIPO)` |
| `Vacancy reference` | Référence de l'offre. Elle figure aussi dans la ligne `Source` |
| `Grade`, `Contract duration` | Champs propres à l'espace carrière de l'OMPI (clés `G20105120713` et `G170105120713`) |
| `Type of post` | Repris de la phrase « This post is a limited-term fixed-term post. » placée avant la première partie |
| `Application deadline` | Date et heure, en heure de Genève (voir [Fuseau horaire](#fuseau-horaire)) |
| `Total annual salary` | Repris du tableau des salaires. Absent, avec un avertissement, si le tableau n'a pas de total, de salaire ou d'indemnité de poste |
| `Division`, `Department`, `Sector` | Unité administrative (clé `G170205120713`), découpée aux virgules, chaque partie classée d'après son dernier mot. Le sigle est ajouté si la description le donne, sous la forme « Application Incubator Division (AID) » |
| `Reporting to` | Repris de la phrase « … works under the supervision of the Director, Application Incubator Division. » |
| `Duty station` | Lieu principal, par exemple `CH-Geneva` |

L'avis en gras placé en tête de la description, comme « IMPORTANT NOTICE REGARDING APPLICATION DEADLINE: … », suit le tableau en citation, avec son libellé en minuscules.

### Regroupement des sections

La description est encodée avec la fonction JavaScript `escape`, que le profil décode. Elle est découpée en parties introduites par un paragraphe en gras numéroté, comme « **1. Organizational Context** ». Le profil les regroupe ainsi :

- `Your profile` reprend « Requirements » et « Organizational Competencies » en sous-titres `###`, à la place de la première des deux. Les sous-titres de « Requirements » sont de niveau `####`, sauf ceux des compétences (« Job Related Competencies (Essential) »), placés au niveau `###` à côté de « Organizational Competencies ».
- `Observations` reprend les paragraphes qui suivent la ligne de soulignés en fin de description.
- Toute autre partie forme sa propre section, dans l'ordre de la page, sous son nom : « Organizational Context », « Duties and Responsibilities », « Information ».
- `Duty Station` reprend le lieu principal.

`Your profile` ou `Duty Station` absents de la page sont omis avec un avertissement.

### Texte libre

En plus des [règles communes](../output-format.md#conversion-du-texte) :

| Sur la page | Dans le fichier |
|---|---|
| Paragraphe en gras, éventuellement précédé d'une lettre (« a. **Organizational Setting** ») | Sous-titre, sans la lettre ni le `:` final. Chaque mot commence par une majuscule, sauf les petits mots (`and`, `of`…) |
| Paragraphe commençant par un libellé en gras terminé par `:`, de quatre mots au plus (« **Mobility:** WIPO staff… ») | Sous-titre, suivi du reste en paragraphe |
| Paragraphes successifs commençant par une lettre (« a. », « b. ») | Liste, sans les lettres |
| Paragraphes successifs commençant par un numéro (« 1. ») | Liste numérotée |
| Paragraphe de plusieurs lignes séparées par des sauts de ligne, ou paragraphe de `Your profile` | Liste, une ligne par élément |
| Élément de liste commençant par un libellé de six mots au plus suivi de `:` | Libellé en gras |
| Liste à puces | Le point final de chaque élément, sauf le dernier, devient un point-virgule. Le dernier se termine par un point |
| Gras, italique, soulignement | Texte seul : ils ne servent qu'à la mise en page |
| Lien | Gardé |
| Tableau des salaires, une ligne par libellé | Tableau d'une ligne, une colonne par libellé : la première ligne donne le grade, la dernière la devise (« Currency USD ») |
| `*`, `-` ou `+` suivi d'une espace en début de paragraphe | Échappé, par exemple en `\*`, pour ne pas former une liste |
| Apostrophes et guillemets typographiques | Droits |

Les sous-titres sont de niveau `###` dans une section, `####` sous un sous-titre `###`.

### Parties non reprises

Les menus et boutons du site, l'adresse complète du lieu (« WIPO Headquarters, 34, chemin des Colombettes… ») et la ligne de soulignés.

## Sélecteurs et données

| Donnée | Emplacement |
|---|---|
| Données de l'offre | Appel `api.fillList('requisitionDescriptionInterface', 'descRequisition', […])` des scripts de la page, valeurs associées aux clés de la liste `_hlid` de `descRequisition` |
| Titre | Clé `reqlistitem.title` |
| Référence | Clé `reqlistitem.contestnumber` |
| Dates | Clés `reqlistitem.postingdate` et `reqlistitem.unpostingdate` |
| Lieu | Clé `reqlistitem.primarylocation` |
| Description | Clé `reqlistitem.description`, sans le préfixe `!*!`, décodée |

Une page sans ces données, par exemple celle d'une offre retirée, n'a pas de titre : le programme s'arrête avec l'erreur `This page is not a WIPO job offer`.

## Fixtures

Page capturée le 14/12/2026, à l'adresse de téléchargement (avec `&tzname=Europe%2FZurich`).

| Fixture | Offre | Ce qu'elle couvre en particulier |
|---|---|---|
| `senior-innovation-portfolio-manager` | 26333-FT_LT | Avis sur la date limite, type de poste, division et département avec sigle, supérieur hiérarchique, sous-titres lettrés et numérotés, listes lettrées avec libellés, listes de `Your profile`, compétences au niveau `###`, liste numérotée, tableau des salaires, liens, `Observations` |

Le fichier attendu a été fourni indépendamment de l'outil, puis aligné sur la page là où il s'en écartait : point final ajouté après « 80.3% » et « fixed-term appointments », liens de « WIPO's Staff Regulation and Rules » et « unrepresented Member States » retirés (celui de whed.net était gardé), date limite indiquée en « local time of the applicant's location » au lieu de l'heure de Genève.
