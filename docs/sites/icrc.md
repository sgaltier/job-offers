# Profil ICRC

Profil : [`sites/icrc.js`](../../sites/icrc.js). Fixtures : [`test/fixtures/icrc/`](../../test/fixtures/icrc/).

Offres du Comité international de la Croix-Rouge (CICR, en anglais ICRC), publiées sur careers.icrc.org.

## Adresses acceptées

| | |
|---|---|
| Hôte | `careers.icrc.org` |
| Chemin | `/job/<intitulé>/<numéro>/`, la barre finale étant facultative |
| Exemple | `https://careers.icrc.org/job/Geneva-%28GVA%29-AI-Lead-34575/1467663233/` |

Les paramètres après `?` sont ignorés. Les listes d'offres (`/go/…`), une offre sans numéro et les autres pages du site sont refusées.

Les offres sont publiques : aucune connexion n'est nécessaire.

Le profil a été écrit pour les offres en anglais, à partir de l'offre de la fixture, et vérifié sur quatre autres offres ouvertes en décembre 2026 (Genève, Manille). Les intitulés des parties varient d'une offre à l'autre : le profil les reconnaît par des mots clés, voir [Regroupement des sections](#regroupement-des-sections).

## Format du fichier

```markdown
# <titre de l'offre>

> **Source :** [careers.icrc.org – ICRC Careers, <titre> (<numéro de l'offre>)](https://careers.icrc.org/job/<intitulé>/<numéro>/)

## At a glance

| Item | Detail |
|---|---|
| **Organization** | International Committee of the Red Cross (ICRC) |
| **Title** | <titre> |
| **Job family** | <famille de métiers> |
| **Programme** | <programme> |
| **Reporting to** | <supérieur> |
| **Type of contract** | <type> |
| **Length of assignment** | <durée> |
| **Activity rate** | <taux> |
| **Start date** | <date> |
| **Application deadline** | <date> |
| **Recruiter** | <nom> |
| **Location** | <lieu>, <pays> |

---

## About the ICRC

<texte libre>

### Context of the Role

<texte libre>

### Purpose of the Role

<texte libre>

---

## Main Duties & Responsibilities

### 1. <domaine>

- <élément>;
- <élément>.

---

## Your profile

### Education & Professional Background

- <élément>;
- <élément>.

### Skills & Competencies

- <élément>;
- <élément>.

---

## Our Values

<texte libre>

---

## How to Apply

<texte libre>

---

## Location

<lieu>, <pays>
```

### Informations clés

Elles viennent de trois endroits : la colonne latérale de la page (« Location », « Job Family », « Contract Type », « Title »), la liste « Libellé: valeur » de la partie « Additional Information » de la description, et le texte de la description.

| Champ | Contenu |
|---|---|
| `Organization` | Toujours `International Committee of the Red Cross (ICRC)` |
| `Title`, `Job family` | Colonne latérale |
| `Programme` | Premier nom en majuscules terminé par « Programme » dans la description, par exemple « End-to-End (E2E) Process Transformation Programme » |
| `Reporting to` | Repris de la phrase « … reports to the E2E Programme Manager (Head of Digitalization). » |
| `Type of contract` | « Contract Type » de la colonne latérale, sinon « Type of Contract » de la liste |
| `Length of assignment`, `Recruiter`, `Application deadline` | Libellé correspondant de la liste |
| `Activity rate` | « Activity Rate » ou « Working rate » de la liste |
| `Start date` | « Start date » ou « Starting date » de la liste |
| Autres libellés de la liste | Repris après `Recruiter`, dans l'ordre de la page, libellé en minuscules sauf la première lettre : par exemple `Gross monthly salary` |
| `Location` | Lieu de la colonne latérale, complété du pays donné dans la liste : « Geneva (GVA) » et « Geneva, Switzerland » donnent `Geneva (GVA), Switzerland` |

La casse des libellés de la page est ignorée. Le numéro de l'offre de la ligne `Source` est le dernier élément de l'adresse des métadonnées (« Geneva (GVA), CH, 34575 »), où le site le place comme code postal.

Les champs absents de l'offre donnent un avertissement : `Programme` et `Reporting to` manquent dans la plupart des offres, et la liste de « Additional Information » n'existe pas dans toutes.

### Regroupement des sections

La description est découpée en parties introduites par un titre `h2`. Le profil les regroupe ainsi :

- La première partie (« About the ICRC », « What We Do ») forme la première section, sous son nom. Les parties dont le nom commence par « Context » ou « Purpose » y sont ajoutées en sous-titres `###`.
- `Your profile` reprend, en sous-titres `###`, les parties dont le nom contient « profile », « background », « skills », « competenc », « education », « experience », « certification », « qualification » ou « language », à la place de la première d'entre elles.
- « Additional Information » ne forme pas de section : sa liste fournit les informations clés, un paragraphe qui contient le mot « apply » va dans `How to Apply` et les autres paragraphes, ainsi que les éléments de liste qui ne sont pas de la forme « Libellé: valeur », à la fin de `Our Values`.
- `Our Values` reprend la partie « Our Values », quelle que soit sa casse.
- Toute autre partie forme sa propre section, dans l'ordre de la page, sous son nom : par exemple « Main Duties & Responsibilities » ou « Reports to (role) ».
- `How to Apply` reprend les paragraphes de l'encadré « How to Apply? » de la colonne latérale.
- `Location` reprend le lieu des informations clés.

Une partie dont le titre ne contient aucune lettre, comme « . », continue la partie précédente. `Your profile`, `Our Values`, `How to Apply` ou `Location` absents de la page sont omis avec un avertissement.

### Texte libre

En plus des [règles communes](../output-format.md#conversion-du-texte) :

| Sur la page | Dans le fichier |
|---|---|
| Paragraphe entièrement en gras, de douze mots au plus et ne finissant pas par `.`, `!` ou `?`, par exemple « **1. AI in business transformation and solution design** » | Sous-titre, sans le `:` final. Une phrase plus longue reste un paragraphe en gras |
| Paragraphe de plusieurs lignes séparées par des sauts de ligne | Liste |
| Liste | Le point final de chaque élément, sauf le dernier, devient un point-virgule. Le dernier se termine par un point |
| Lien | Texte seul : les liens mènent à des pages générales du site, avec des mots comme « click here » |
| Caractère de remplissage U+FFA0, ajouté par le site à certaines valeurs | Retiré |

Les sous-titres sont de niveau `###` dans une section, `####` sous un sous-titre `###`.

### Parties non reprises

Les boutons « Apply now », le lien « All ICRC careers events », le texte sur la diversité répété dans un encadré de la colonne principale, les offres similaires et les menus du site.

## Sélecteurs HTML

| Donnée | Sélecteur |
|---|---|
| Titre | `meta[property="og:title"]`, si la page contient `.jobDisplay .jobdescription` |
| Parties | `h2` de `.jobDisplay .jobdescription`, dont le texte est dans l'élément qui suit son parent |
| Colonne latérale | `.jobColumnTwo .joblayouttoken-label`, valeur dans l'élément suivant |
| How to Apply | Paragraphes qui suivent `.cubeHowApply h4` |
| Numéro de l'offre | `meta[itemprop="streetAddress"]` |

## Fixtures

Page capturée le 19/12/2026.

| Fixture | Offre | Ce qu'elle couvre en particulier |
|---|---|---|
| `ai-lead` | 34575 | Programme et supérieur hiérarchique, faits de « Additional Information », lieu complété du pays, parties « Context » et « Purpose » sous « About the ICRC », partie « . », sous-titres numérotés en gras, liste issue des sauts de ligne, paragraphes répartis entre `Our Values` et `How to Apply`, liens réduits au texte |

Le fichier attendu a été fourni indépendamment de l'outil, puis aligné sur la page sur un point : « pre-requisites. » est écrit « pre requisites », sans point, comme sur la page.
