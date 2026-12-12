# Profil UNITAR

Profil : [`sites/unitar.js`](../../sites/unitar.js). Fixtures : [`test/fixtures/unitar/`](../../test/fixtures/unitar/).

## Adresses acceptées

| | |
|---|---|
| Hôte | `e-recruitment.unitar.org` |
| Chemin | `/vacancies/<offre>`, la barre finale étant facultative |
| Exemple | `https://e-recruitment.unitar.org/vacancies/chief-information-and-communication-technology-section-p5-0` |

Les paramètres après `?` sont ignorés. La liste des offres (`/vacancies`), la page de connexion et les autres pages du site sont refusées.

## Connexion obligatoire

Le site n'affiche les offres qu'aux personnes connectées. Sans session, toute page, y compris la liste des offres, renvoie vers la page de connexion, et l'outil s'arrête avec ce message :

```
Error: UNITAR redirected https://e-recruitment.unitar.org/vacancies/<offre> to https://e-recruitment.unitar.org/user/login?destination=/vacancies/<offre>: its offers require signing in. Set UNITAR_COOKIE to a valid session cookie, or save the page from your browser and use --html.
```

Deux solutions :

### Page enregistrée depuis le navigateur (recommandée)

1. Connectez-vous au site dans le navigateur et ouvrez l'offre.
2. Enregistrez la page (Ctrl+S). Les types « Page Web, HTML uniquement » et « Page Web, complète » conviennent tous les deux.
3. Donnez le fichier avec `--html`, et toujours l'adresse de l'offre, qui choisit le profil et sert de lien `Source` :

```
node job-offer.js https://e-recruitment.unitar.org/vacancies/<offre> --html offre.html -o offre.md
```

Rien n'est téléchargé. Le fichier enregistré contient des données de votre compte (nom, identifiant) : ne le partagez pas tel quel.

### Cookie de session

L'outil envoie le contenu de la variable d'environnement `UNITAR_COOKIE` comme en-tête `Cookie`, uniquement aux adresses UNITAR. Pour le trouver, connectez-vous au site, ouvrez les outils de développement (F12), onglet **Application** (Chrome) ou **Stockage** (Firefox), rubrique **Cookies** : copiez le nom et la valeur du cookie dont le nom commence par `SSESS`. En PowerShell :

```powershell
$env:UNITAR_COOKIE = 'SSESS<suite du nom>=<valeur>'
node job-offer.js https://e-recruitment.unitar.org/vacancies/<offre> -o offre.md
```

Ce cookie donne accès à votre compte, comme un mot de passe : ne l'écrivez pas dans un script ni dans un fichier partagé, et fermez le terminal ensuite. Il expire avec la session : en cas de nouveau renvoi vers la page de connexion, reconnectez-vous et copiez la nouvelle valeur.

## Format du fichier

```markdown
# <titre de l'offre>

> **Source :** [e-recruitment.unitar.org – UNITAR e-recruitment, vacancy <numéro>](https://e-recruitment.unitar.org/vacancies/<offre>)

## At a glance

| Item | Detail |
|---|---|
| **Vacancy number** | <numéro> |
| **Grade** | <grade> |
| **Start date for applications** | <date> (<fuseau>) |
| **Deadline for submission of applications** | <date> (<fuseau>) |
| **Category of position** | <catégorie> |
| **Duration of the contract** | <durée> |
| **Number of positions** | <nombre> |
| **Organizational Unit** | <unité> |
| **Qualification requirements** | <diplômes> |
| **Minimum years of experience** | <années> |
| **Duty Station** | <lieu> |
| **Workflow application** | <état> |
| **Request specific qualification?** | <Yes ou No> |
| **Notify the hiring manager of the publication of the vacancy** | <On ou Off> |

---

## Description of the vacancy

<texte libre, avec des sous-titres ###>

---

## Accountabilities

<texte libre, avec des sous-titres ###>

---

## Your profile

### Minimum requirements

#### <catégorie, par exemple Education>

- <élément>

### Competencies

- **<compétence>:** <description>

---

## Special Notice

<texte libre>

---

## Considerations

<texte libre, avec des sous-titres ###>

---

## How to apply

<texte libre>

---

## Duty Station

<lieu>
```

### Informations clés

Les valeurs sont reprises telles qu'affichées, avec ces exceptions :

| Champ | Contenu |
|---|---|
| `Vacancy number` | Numéro affiché au-dessus des informations, par exemple `S/P/2026/014`. Il figure aussi dans la ligne `Source` |
| `Grade` | Absent de la page en tant que champ : repris de la fin du titre, après le tiret, par exemple `P5` pour « … Section – P5 ». Un titre sans grade donne un avertissement |
| Dates | Date suivie du fuseau entre parenthèses : `10/12/2026 (GMT+2, Geneva time)` |
| `Number of positions` | Champ « Number of position for this vacancy » de la page |
| `Qualification requirements` | Plusieurs diplômes sont séparés par une virgule |

### Regroupement des sections

Sur la page, la description est une suite de paragraphes nommés (« Organizational Context: », « Accountabilities: », « Results Expected: »…), suivie d'un cadre « Minimum requirements » et d'une seconde suite de paragraphes (« Special Notice: », « Considerations: », « No Fee: »). Le profil les regroupe ainsi :

- Le paragraphe sans nom ouvre `Description of the vacancy`.
- `Accountabilities`, `Special Notice` et `Considerations` ouvrent chacun leur section.
- `Competencies` est placé dans `Your profile`, après les exigences minimales.
- Tout autre paragraphe nommé devient un sous-titre `###` de la section qui le précède : par exemple « Organizational Context » dans `Description of the vacancy`, « Results Expected » dans `Accountabilities`, « No Fee » dans `Considerations`.

Le `:` final des noms est retiré. Une section absente de la page est omise avec un avertissement.

### Texte libre

En plus des [règles communes](../output-format.md#conversion-du-texte) :

| Sur la page | Dans le fichier |
|---|---|
| Paragraphe contenant uniquement du gras, par exemple « **Education**: » | Sous-titre, sans le `:` |
| Élément de liste contenant un titre en gras et une sous-liste | Sous-titre suivi de la sous-liste |
| Liste ordinaire | Le point final de chaque élément, sauf le dernier, devient un point-virgule |
| Liste de définitions, dont chaque élément commence par du gras (`Competencies`) | Ponctuation conservée |
| Paragraphe entièrement en italique (`How to apply`) | Texte seul, sans italique |
| Apostrophes et guillemets courbes (`’`, `“ ”`) | Apostrophes et guillemets droits (`'`, `"`) |

Les sous-titres sont de niveau `###` dans une section, `####` sous un sous-titre `###`.

### Parties non reprises

Le bouton « Apply », les menus du compte et le bandeau des cookies.

## Sélecteurs HTML

| Donnée | Sélecteur |
|---|---|
| Titre | `#block-unitar-hr-page-title h1` |
| Numéro de l'offre | `.vacancy-code` de `article.node--type-vacancy` |
| Informations clés | `.tags .field` dont le premier `.field__label` contient le libellé : valeur dans `.field__item`, fuseau dans `.gmt-geneva-time` |
| Paragraphes de la description | `.paragraph--type--section-text` de `.description .field--name-field-paragraphs` : nom dans `.field--name-field-name`, texte dans `.field--name-field-description` |
| Exigences minimales | `.requirements .card` : titre dans `.card-header`, texte dans `.card-body` |
| Paragraphes suivants | `.paragraph--type--section-text` du premier `.field--name-field-paragraphs-custom` |
| How to apply | `.field--name-field-how-to-apply > .field__item` |

Le texte de « No Fee » est imbriqué dans un second `.field--name-field-paragraphs-custom` : seuls les paragraphes qui ne sont pas contenus dans un autre paragraphe sont lus.

## Fixtures

Page capturée le 12/12/2026, depuis un compte connecté. Le menu du compte, les scripts, les formulaires et leurs jetons ont été retirés de la page enregistrée.

| Fixture | Offre | Ce qu'elle couvre en particulier |
|---|---|---|
| `chief-ict-section` | S/P/2026/014 | Sous-titres issus d'une liste numérotée dans `Accountabilities`, exigences minimales, compétences, « No Fee » imbriqué, « How to apply » en italique. Le fichier attendu a été fourni indépendamment de l'outil |
