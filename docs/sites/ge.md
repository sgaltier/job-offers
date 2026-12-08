# Profil État de Genève

Profil : [`sites/ge.js`](../../sites/ge.js). Fixtures : [`test/fixtures/ge/`](../../test/fixtures/ge/).

## Adresses acceptées

| | |
|---|---|
| Hôte | `www.ge.ch` |
| Chemin | `/offres-emploi-etat-geneve/liste-offres/<numéro>`, la barre finale étant facultative |
| Exemple | `https://www.ge.ch/offres-emploi-etat-geneve/liste-offres/2439` |

Les paramètres après `?` sont ignorés. La liste des offres et les autres pages du site sont refusées, de même que `ge.ch` sans `www.` : cette adresse renvoie vers la page d'accueil du site.

La liste des offres ouvertes se trouve sur [ge.ch/offres-emploi-etat-geneve/liste-offres](https://www.ge.ch/offres-emploi-etat-geneve/liste-offres).

## Format du fichier

```markdown
# <titre de l'offre>

> **Source :** [ge.ch – Offres d'emploi de l'État de Genève, offre n° <numéro>](https://www.ge.ch/offres-emploi-etat-geneve/liste-offres/<numéro>)

## En bref

| Élément | Détail |
|---|---|
| **Date de publication** | <date> |
| **Rémunération** | <classe> |
| **Taux d'activité** | <taux> |
| **Type de contrat** | <contrat> |
| **Délai d'inscription** | <date> |
| **Entrée en fonction** | <date ou « Dès que possible »> |
| **Lieu de travail** | <adresse> |
| **Auteur** | <département et service> |
| **Mise à jour** | <date> |

---

## Votre mission

<texte libre>

---

## Votre profil

<texte libre>

---

## Vos avantages

<texte libre>

---

## Observations

<texte libre>

---

## Lieu de travail

<adresse>
```

Le lien de la ligne `Source` est construit à partir du numéro de l'offre. Il ne dépend donc pas de la forme exacte de l'adresse donnée. Les valeurs sont reprises telles qu'affichées sur la page, par exemple `4 décembre 2026` ou `28.12.2026`. `Lieu de travail` reprend le contenu de la section du même nom.

Certaines offres n'ont pas de section `Lieu de travail`. Le champ et la section sont alors omis, avec deux avertissements.

### Texte libre

Les sections sont saisies avec un éditeur qui imbrique librement paragraphes, blocs et listes. Le profil les convertit avec ses propres règles, qui reproduisent la mise en page affichée :

| Sur la page | Dans le fichier |
|---|---|
| Paragraphe (`p`) | Paragraphe séparé par une ligne vide |
| Blocs de texte (`div`) qui se suivent | Lignes séparées par un simple retour à la ligne |
| Bloc ou paragraphe vide | Fin du paragraphe en cours |
| Bloc contenant uniquement du gras | Sous-titre `### …`, sauf s'il se termine par `.`, `!` ou `?` : c'est alors une phrase, reprise comme texte |
| Liste (`ul`, `ol`) | Liste à puces `-` |
| Gras, italique, lien | Texte seul, sans mise en forme ni adresse |

### Parties non reprises

Le bouton « Postuler », le type de publication et les données structurées de la page.

## Sélecteurs HTML

| Donnée | Sélecteur |
|---|---|
| Titre | `#block-gech-front-page-title h1` |
| Date de publication | premier `p.text-label-large` de `#block-gech-front-content`, sans « Date de publication : » |
| Rémunération, taux, contrat, délai, entrée en fonction | `p` dont le `span.text-label-large` contient le libellé suivi de « : », sans ce `span` |
| Sections | `h2` de `.rich-content`, et le `.text-body-large` qui le suit |
| Auteur, Mise à jour | `aside .text-body-medium` précédé d'un bloc contenant le libellé |

Le texte des sections contient des espaces de largeur nulle (U+200B), supprimés lors de la conversion.

## Fixtures

Pages capturées le 08/12/2026 :

| Fixture | Offre | Ce qu'elle couvre en particulier |
|---|---|---|
| `chef-service-relation-utilisateurs` | n° 2439 | Sous-titres dans `Votre profil`, blocs imbriqués, lignes consécutives dans `Vos avantages`. Le fichier attendu a été fourni indépendamment de l'outil |
| `apprenti-agent-exploitation` | n° 634 | Apprentissage, profil sans liste, liste dans `Observations` |
