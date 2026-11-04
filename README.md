# cern-job

Outil en ligne de commande qui crée un fichier Markdown à partir d'une offre d'emploi publiée sur [careers.cern](https://careers.cern/jobs/).

Le texte de l'offre est repris tel quel, donc dans la langue de la page (en général l'anglais).

## Prérequis

- [Node.js](https://nodejs.org/) 20.18.1 ou plus récent
- Un accès à `careers.cern`

## Installation

Depuis le dossier du projet :

```
npm install
```

## Utilisation

```
node cern-job.js <url> [options]
```

Par exemple, pour créer `planning-engineer.md` dans le dossier courant :

```
node cern-job.js https://careers.cern/jobs/ep-atl-po-2026-200-ld-2/ -o planning-engineer.md
```

| Option | Effet |
|---|---|
| `-o`, `--output <fichier>` | Fichier à créer (par défaut : `Job description.md`, dans le dossier courant) |
| `-f`, `--force` | Écrase le fichier s'il existe déjà |
| `-h`, `--help` | Affiche l'aide |

Sans `--force`, l'outil refuse d'écraser un fichier existant. Pensez donc à utiliser `-o` si vous traitez plusieurs offres.

## Résultat

Le fichier commence par le titre et les informations clés de l'offre :

```markdown
# Planning Engineer

- Reference: EP-ATL-PO-2026-200-LD
- Location: Geneva, Switzerland
- Application deadline: 02/11/2026 at 23:59 (Geneva Time)
- Apply: https://jobs.smartrecruiters.com/oneclick-ui/company/CERN/publication/e72caca1-cb22-4dfc-8fd1-728716a42073?dcr_ci=CERN

## What you'll do

As a Planning Engineer within the ATLAS Technical Coordination, ...

## Your responsibilities
- Develop and maintain the ATLAS installation schedules ...
```

Viennent ensuite les sections `Your profile`, `Your skills` et `Conditions`.

## Tests

```
npm test
```

Les tests fonctionnent hors ligne.

## Documentation

- [Guide d'utilisation](docs/usage.md) : commande globale, traitement de plusieurs offres, codes de sortie et résolution des erreurs
- [Format du fichier généré](docs/output-format.md) : contenu de chaque section et règles de conversion
- [Fonctionnement interne](docs/architecture.md) : organisation du code, sélecteurs HTML et marche à suivre si le site CERN change
- [Tests](docs/testing.md) : contenu de la suite, fixtures et ajout de nouveaux cas
