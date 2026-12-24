# Profil ILO

Profil : [`sites/ilo.js`](../../sites/ilo.js). Fixtures : [`test/fixtures/ilo/`](../../test/fixtures/ilo/).

Offres de l'Organisation internationale du Travail (OIT, en anglais ILO), publiées sur jobs.ilo.org. Le site publie aussi celles de l'Association internationale de la sécurité sociale (AISS, en anglais ISSA).

## Adresses acceptées

| | |
|---|---|
| Hôte | `jobs.ilo.org` |
| Chemin | `/job/<intitulé>/<numéro>-en_GB` ou `/job/<intitulé>/<numéro long>/`, la barre finale étant facultative |
| Exemple | `https://jobs.ilo.org/job/Information-Technology-Manager-P4/14032-en_GB` |

Le site donne deux adresses à chaque offre : la seconde, par exemple `https://jobs.ilo.org/job/Geneva-Information-Technology-Manager-P4/1466430733/`, renvoie vers la première. Les paramètres après `?` sont ignorés. Les listes d'offres (`/go/…`), la recherche (`/search/`), une offre sans numéro et les autres pages du site sont refusées.

Les offres sont publiques : aucune connexion n'est nécessaire.

Le profil a été écrit pour les offres en anglais, à partir de l'offre de la fixture, et vérifié sur huit autres offres ouvertes en décembre 2026 (Genève, Beyrouth, Dacca, Dili, Djouba, Le Caire, Suva). Une adresse en français ou en espagnol (`-fr_FR`, `-es_ES`) est refusée. L'adresse à numéro long n'indique pas la langue : pour une offre qui n'est pas en anglais, le fichier est mal présenté et des avertissements signalent les informations clés manquantes.

## Format du fichier

```markdown
# <titre de l'offre>

> **Source :** [jobs.ilo.org – ILO Jobs, vacancy no. <référence>](https://jobs.ilo.org/job/<intitulé>/<numéro>-en_GB)

## At a glance

| Item | Detail |
|---|---|
| **Organization** | International Labour Organization (ILO) |
| **Vacancy no.** | <référence> |
| **Job ID** | <numéro> |
| **Grade** | <grade> |
| **Publication date** | <date> |
| **Application deadline** | <date> (midnight Geneva time) |
| **Contract type** | <type> |
| **Contract duration** | <durée> |
| **Department** | <département> |
| **Organization Unit** | <unité> |
| **Branch** | <branche> |
| **Reporting to** | <supérieur> |
| **Location** | <lieu> |

---

## Introduction

<texte libre>

---

## Description of Duties

### 1. <domaine>

- <élément>;
- <élément>.

---

## Your profile

### Required qualifications

#### Education

- <élément>;
- <élément>.

#### Experience

- <élément>;
- <élément>.

#### Languages

- <élément>;
- <élément>.

### Technical competencies

- <élément>;
- <élément>.

---

## Conditions of employment

<texte libre>

### Nature of the appointment

<texte libre>

### Important Information

<texte libre>

---

## Recruitment process

### Eligibility

<texte libre>

### How to apply

<texte libre>

### Background verification

<texte libre>

### Fraud warning

<texte libre>

---

## Location

<lieu>
```

### Informations clés

Elles viennent des lignes « Libellé: valeur » du haut de la page, sauf :

| Champ | Contenu |
|---|---|
| `Organization` | `International Labour Organization (ILO)`, suivi de ` – International Social Security Association (ISSA)` si le département est `ISSA` |
| `Application deadline` | Date suivie de la note du libellé : « Application deadline (midnight Geneva time): 18 January 2027 » donne `18 January 2027 (midnight Geneva time)` |
| `Branch` | Repris de la description, première mention de la forme « located in the Resources and Services Branch (RES) » |
| `Reporting to` | Repris de la description : « under the direct supervision of the Director of RES, » ou « reports to the Secretary General. » |

Les champs absents de l'offre donnent un avertissement : `Branch` manque dans la plupart des offres.

### Regroupement des sections

La page est faite de trois textes : l'en-tête, la description et le bas de page.

La **description** est découpée en parties introduites par un titre `h2`, dont le numéro romain et le `:` final sont retirés :

- `Your profile` reprend, à la place de la première d'entre elles, la partie dont le nom contient « qualifications » ou « minimum requirements » en sous-titre `###`, « Education », « Experience » et « Languages » en sous-titres `####`, et les parties dont le nom contient « competenc » en sous-titre `###`. Si ces compétences sont déjà réparties sous des sous-titres (« Technical competencies »…), ceux-ci remplacent le nom de la partie.
- Toute autre partie forme sa propre section, dans l'ordre de la page, sous son nom.
- Une partie dont le titre ne contient aucune lettre, comme « . », ou s'appelle « optional section (if needed) », intitulé oublié du modèle de page, continue la partie précédente.

L'**en-tête**, sans titres, et le **bas de page** forment les deux sections suivantes :

- `Conditions of employment` reprend la partie de ce nom, puis `Nature of the appointment`, le texte de l'en-tête qui ne concerne pas les candidatures admises, puis les parties qui suivent sur la page, comme « Important Information ».
- `Recruitment process` commence par `Eligibility` : les listes de l'en-tête et les paragraphes sur les candidatures admises, le recrutement local et la diversité. Suivent `How to apply`, le texte de la partie « Recruitment process », `Background verification`, les paragraphes sur l'exploitation sexuelle et la vérification des antécédents, puis les autres parties, comme « Fraud warning » ou « Disclaimer ».

`Nature of the appointment`, `Eligibility`, `How to apply` et `Background verification` sont des intitulés du profil, absents de la page. `Location` reprend le lieu des informations clés.

### Texte libre

En plus des [règles communes](../output-format.md#conversion-du-texte) :

| Sur la page | Dans le fichier |
|---|---|
| Paragraphe de douze mots au plus ne finissant pas par `.`, `!`, `?` ou `;`, entièrement en gras, numéroté (« 1. Data warehouse and business intelligence ») ou placé juste avant une liste | Sous-titre, sans le `:` final. S'il finit par `:` sans être en gras, seulement s'il a quatre mots au plus |
| Paragraphes qui suivent un sous-titre numéroté, ou sous « Education », « Experience » et « Languages » | Liste, un élément par phrase |
| Paragraphe de deux lignes séparées par un saut de ligne | Deux paragraphes. À partir de trois lignes, une liste |
| Listes qui se suivent | Une seule liste |
| Liste | Le point final de chaque élément, sauf le dernier, devient un point-virgule, sauf si l'élément compte plusieurs phrases. Le dernier se termine par un point. Le « and » final d'un élément est retiré |
| Liste contenant d'autres listes | Sous-titres suivis de leur liste |
| Paragraphe de plusieurs phrases sans point final | Point ajouté |
| Adresse seule dans un paragraphe, après un paragraphe finissant par `:` | Réunie à celui-ci |
| Lien vers une adresse e-mail ou vers la page de connexion | Texte seul |
| Guillemets et apostrophes courbes | Droits |
| `*` d'une note | Échappé (`\*`) |

### Parties non reprises

Le logo, les boutons « Apply now » et les menus du site.

## Sélecteurs HTML

| Donnée | Sélecteur |
|---|---|
| Titre | `.jobDisplay [itemprop="title"]` |
| En-tête, description, bas de page | Les trois `.jobDisplay [itemprop="description"]`, dans cet ordre |
| Informations clés | Paragraphes de l'en-tête contenant un libellé connu |
| Parties de la description | `h2`, dont le texte est dans l'élément qui suit son parent |

## Fixtures

Page capturée le 24/12/2026.

| Fixture | Offre | Ce qu'elle couvre en particulier |
|---|---|---|
| `information-technology-manager` | 14032 | Organisation hébergée par l'ILO, branche et supérieur hiérarchique, partie « . », domaines numérotés, phrases mises en listes, compétences en listes imbriquées, en-tête réparti entre `Nature of the appointment` et `Eligibility`, adresse réunie au paragraphe précédent, liens réduits au texte |

Le fichier attendu a été fourni indépendamment de l'outil et repris sans modification.
