# Profil ITU

Profil : [`sites/itu.js`](../../sites/itu.js). Fixtures : [`test/fixtures/itu/`](../../test/fixtures/itu/).

Offres de l'Union internationale des télécommunications (UIT, en anglais ITU), publiées sur jobs.itu.int.

## Adresses acceptées

| | |
|---|---|
| Hôte | `jobs.itu.int` |
| Chemin | `/job/<intitulé>/<numéro>/`, la barre finale étant facultative |
| Exemple | `https://jobs.itu.int/job/Geneva-Software-Engineer/1376462955/` |

Les paramètres après `?` sont ignorés. La recherche des offres (`/search/`), les listes par catégorie (`/go/…`) et les autres pages du site sont refusées.

Les offres sont publiques : aucune connexion n'est nécessaire.

Le site publie chaque offre en anglais et en français, sous deux numéros différents. Le profil a été écrit pour les offres en anglais : sur une offre en français, ni les informations clés ni le regroupement des sections ne sont reconnus, et le fichier est mal présenté. Les avertissements le signalent. Utilisez la version anglaise de l'offre.

## Format du fichier

```markdown
# <titre de l'offre>

> **Source :** [jobs.itu.int – ITU Careers, vacancy notice no. <numéro>](https://jobs.itu.int/job/<intitulé>/<numéro>/)

## At a glance

| Item | Detail |
|---|---|
| **Organization** | International Telecommunication Union (ITU) |
| **Vacancy notice no.** | <numéro> |
| **Position number** | <numéro du poste> |
| **Grade** | <grade> |
| **Sector** | <sigle> (<nom complet>) |
| **Department** | <sigle> (<nom complet>) |
| **Division** | <nom> (<sigle>) |
| **Type of contract** | <type> |
| **Duration of contract** | <durée> |
| **Recruitment open to** | <External ou Internal> |
| **Application deadline** | <date> (Midnight Geneva Time) |
| **Annual salary** | From $ <salaire> + post adjustment $ <indemnité> |
| **Country of contract** | <pays> |
| **Duty station** | <lieu> |

---

## About ITU

<présentation de l'UIT>

### Organizational Unit

<texte libre>

### Organizational Context

<texte libre>

---

## Duties and Responsibilities

- <élément>;
- <élément>.

---

## Your profile

### Qualifications Required

#### Education

<texte libre>

#### Experience

<texte libre>

#### Languages

<texte libre>

### Core Competencies

- <compétence>;
- <compétence>.

### Functional Competencies

- <compétence>;
- <compétence>.

### Technical Competencies

<texte libre, avec des sous-titres ####>

---

## Benefits and Entitlements

### Salary

<texte libre>

---

## Information on Recruitment Process

<texte libre>

---

## Duty Station

<ville, pays>
```

### Informations clés

Sur la page, les informations clés sont deux paragraphes de lignes « Libellé: valeur », placés sous le titre de l'offre. Les valeurs sont reprises telles qu'affichées, avec ces exceptions :

| Champ | Contenu |
|---|---|
| `Organization` | Toujours `International Telecommunication Union (ITU)` |
| `Vacancy notice no.` | Champ « Vacancy notice no » de la page. Il figure aussi dans la ligne `Source` |
| `Sector`, `Department` | Sigle suivi du nom complet, si la partie « Organizational Unit » ou « Organizational Context » le donne sous la forme « Radiocommunication Bureau (BR) ». Sinon, valeur seule |
| `Division` | Absent de la page en tant que champ : repris de la partie « Organizational Context », première mention de la forme « Common Software Platform Division (CSP) ». Une offre qui n'en mentionne pas donne un avertissement |
| `Application deadline` | Date suivie de la note du libellé : « Application deadline (Midnight Geneva Time): 11 January 2027 » donne `11 January 2027 (Midnight Geneva Time)` |
| `Annual salary` | Repris de la ligne « Annual salary from … » de la partie « Benefits and Entitlements ». Les offres de consultant et de stage n'en ont pas et donnent un avertissement |

Une valeur fictive laissée par le modèle de page, comme `[[positionNumber]]`, est traitée comme absente.

### Regroupement des sections

La page commence par une présentation de l'UIT, suivie de parties introduites par un paragraphe en majuscules (« ORGANIZATIONAL UNIT », « INFORMATION ON RECRUITMENT PROCESS ») ou par un titre `h2` (« DUTIES AND RESPONSIBILITIES », « CORE COMPETENCIES »…). Le profil les regroupe ainsi :

- `About ITU` reprend la présentation, puis « Organizational Unit », « Organizational Context » et « Background Information » en sous-titres `###`.
- `Your profile` reprend, en sous-titres `###` et dans cet ordre, « Qualifications Required » (ou « Qualification Required »), « Competencies », « Core Competencies », « Functional Competencies » et « Technical Competencies ». La section prend la place de la première de ces parties sur la page.
- Toute autre partie forme sa propre section, dans l'ordre de la page : par exemple « Duties and Responsibilities », « Terms of Reference » ou « Benefits and Entitlements ». Une partie répétée, éventuellement suivie de « (continuation) », est réunie à la première.
- `Duty Station` reprend le lieu indiqué dans les métadonnées de la page, par exemple `Geneva, Switzerland`.

Les noms des parties, en majuscules sur la page, sont mis en casse de titre. `About ITU`, `Your profile` ou `Duty Station` absents de la page sont omis avec un avertissement.

### Texte libre

En plus des [règles communes](../output-format.md#conversion-du-texte) :

| Sur la page | Dans le fichier |
|---|---|
| Paragraphe terminé par `:` entièrement en gras, par exemple « **Education:** » | Sous-titre, sans le `:` |
| Paragraphe terminé par `:` de quatre mots au plus, hors parenthèses, par exemple « Core engineering (essential): » | Sous-titre, sans le `:`. Une phrase plus longue, comme « The following would be an advantage: », reste un paragraphe |
| Paragraphe d'au moins trois éléments courts séparés par `;` (« Core Competencies ») | Liste, sans le « and » final d'un élément |
| Suite de lignes `div` (« Functional Competencies ») | Liste |
| Paragraphe de plusieurs lignes séparées par des sauts de ligne | Liste, sans les puces `•` du texte. Une ligne courte terminée par `:` devient un sous-titre |
| Liste | Le point final de chaque élément, sauf le dernier, devient un point-virgule. Le dernier se termine par un point |
| Paragraphe entièrement en gras ou en italique | Texte seul |
| Phrase répétée immédiatement | Gardée une fois |
| Lien | Texte seul : les liens du modèle de page sont cassés |

Les sous-titres sont de niveau `###` dans une section, `####` sous un sous-titre `###`.

### Parties non reprises

Le bandeau « INTERNATIONAL TELECOMMUNICATION UNION », le titre répété dans la description, les boutons « Apply now », les menus du site et les offres similaires.

## Sélecteurs HTML

| Donnée | Sélecteur |
|---|---|
| Titre | `meta[property="og:title"]`, si la page contient `.jobDisplayShell .jobdescription` |
| Description | `.jobDisplayShell .jobdescription`, lue enfant par enfant |
| Informations clés | Paragraphes de la description, avant la première partie, contenant un `strong` terminé par `:` |
| Parties | Paragraphe en majuscules, ou `h2` dont le texte est dans l'élément qui suit son parent |
| Duty Station | `meta[itemprop="streetAddress"]` |

## Fixtures

Page capturée le 12/12/2026.

| Fixture | Offre | Ce qu'elle couvre en particulier |
|---|---|---|
| `software-engineer` | 2454 | Secteur et département avec nom complet, division, salaire, sous-titres issus du gras et des libellés courts, listes issues des points-virgules, des lignes `div` et des sauts de ligne, phrase répétée, liens cassés réduits au texte |

Le fichier attendu a été fourni indépendamment de l'outil, puis aligné sur le texte de la page là où il le corrigeait ou le remettait en forme : fautes de frappe (« fourDivisions », « onpremises »), paragraphe « Languages » découpé en liste et en note en italique, ligne du salaire entièrement en gras, point ajouté après « What We Offer », paragraphe de « Information on Recruitment Process » coupé en deux.
