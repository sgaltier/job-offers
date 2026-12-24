# job-offer

Outil en ligne de commande qui crée un fichier Markdown à partir d'une offre d'emploi publiée sur un site connu.

L'outil ne traite que les sites sur lesquels il a été entraîné au préalable. Pour chacun, un **profil de site** décrit l'adresse des offres et la manière d'en extraire le contenu. Si l'adresse donnée ne correspond à aucun profil, l'outil répond qu'il ne sait pas traiter ce type d'offre, sans télécharger la page.

Le texte de l'offre est repris tel quel, donc dans la langue de la page.

## Sites connus

| Site | Adresse des offres | Détails |
|---|---|---|
| CERN | `https://careers.cern/jobs/<offre>/` | [Profil CERN](docs/sites/cern.md) |
| État de Genève | `https://www.ge.ch/offres-emploi-etat-geneve/liste-offres/<numéro>` | [Profil État de Genève](docs/sites/ge.md) |
| UNITAR | `https://e-recruitment.unitar.org/vacancies/<offre>` | [Profil UNITAR](docs/sites/unitar.md). Connexion obligatoire |
| ITU | `https://jobs.itu.int/job/<intitulé>/<numéro>/` | [Profil ITU](docs/sites/itu.md) |
| WIPO | `https://wipo.taleo.net/careersection/wp_2/jobdetail.ftl?job=<numéro>` | [Profil WIPO](docs/sites/wipo.md) |
| CICR (ICRC) | `https://careers.icrc.org/job/<intitulé>/<numéro>/` | [Profil ICRC](docs/sites/icrc.md) |
| OIT (ILO) | `https://jobs.ilo.org/job/<intitulé>/<numéro>-en_GB` | [Profil ILO](docs/sites/ilo.md) |

Pour entraîner l'outil sur un autre site, voir [Ajouter un site](docs/new-site.md).

## Prérequis

- [Node.js](https://nodejs.org/) 20.18.1 ou plus récent
- Un accès aux sites des offres à traiter

## Installation

Depuis le dossier du projet :

```
npm install
```

## Utilisation

```
node job-offer.js <url> [options]
```

Par exemple, pour créer `planning-engineer.md` dans le dossier courant :

```
node job-offer.js https://careers.cern/jobs/ep-atl-po-2026-200-ld-2/ -o planning-engineer.md
```

| Option | Effet |
|---|---|
| `-o`, `--output <fichier>` | Fichier à créer (par défaut : `Job description.md`, dans le dossier courant) |
| `-f`, `--force` | Écrase le fichier s'il existe déjà |
| `--html <fichier>` | Lit la page dans un fichier enregistré depuis le navigateur au lieu de la télécharger, pour les sites qui exigent une connexion |
| `-h`, `--help` | Affiche l'aide et la liste des offres connues |

Sans `--force`, l'outil refuse d'écraser un fichier existant. Pensez donc à utiliser `-o` si vous traitez plusieurs offres.

Les offres UNITAR ne sont visibles qu'une fois connecté : utilisez `--html`, ou la variable d'environnement `UNITAR_COOKIE`. Voir [Connexion obligatoire](docs/sites/unitar.md#connexion-obligatoire).

Avec une adresse inconnue, aucun fichier n'est créé :

```
> node job-offer.js https://www.example.org/jobs/123
Error: Unsupported job offer URL: https://www.example.org/jobs/123
This tool does not know how to process this type of offer. Known job offers:
  CERN: https://careers.cern/jobs/<offer>/
  State of Geneva: https://www.ge.ch/offres-emploi-etat-geneve/liste-offres/<number>
  UNITAR: https://e-recruitment.unitar.org/vacancies/<vacancy>
  ITU: https://jobs.itu.int/job/<title>/<number>/
  WIPO: https://wipo.taleo.net/careersection/wp_2/jobdetail.ftl?job=<number>
  ICRC: https://careers.icrc.org/job/<title>/<number>/
  ILO: https://jobs.ilo.org/job/<title>/<number>-en_GB
```

## Résultat

Le fichier commence par le titre et les informations clés de l'offre, suivis des sections propres au site. La présentation peut varier d'un site à l'autre : voir [Format du fichier généré](docs/output-format.md).

Pour une offre du CERN :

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

## Tests

```
npm test
```

Les tests fonctionnent hors ligne.

## Documentation

- [Guide d'utilisation](docs/usage.md) : commande globale, traitement de plusieurs offres, codes de sortie et résolution des erreurs
- [Format du fichier généré](docs/output-format.md) : structure commune à tous les sites et règles de conversion
- [Fonctionnement interne](docs/architecture.md) : organisation du code, profils de site et choix de conception
- [Ajouter un site](docs/new-site.md) : entraîner l'outil sur un nouveau site d'offres
- [Tests](docs/testing.md) : contenu de la suite, fixtures et ajout de nouveaux cas
- Profils de site : [CERN](docs/sites/cern.md), [État de Genève](docs/sites/ge.md), [UNITAR](docs/sites/unitar.md), [ITU](docs/sites/itu.md), [WIPO](docs/sites/wipo.md), [ICRC](docs/sites/icrc.md), [ILO](docs/sites/ilo.md)
