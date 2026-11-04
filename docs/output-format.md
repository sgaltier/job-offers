# Format du fichier généré

## Structure

Le fichier suit toujours cet ordre :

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

Seule la section `What you'll do` a une ligne vide après son titre, car elle contient du texte libre. Dans les sections en liste, le premier élément suit directement le titre.

Le fichier est encodé en UTF-8, avec des fins de ligne LF.

## Contenu des informations clés

| Champ | Contenu |
|---|---|
| `Reference` | Référence de l'offre, par exemple `EP-ATL-PO-2026-200-LD` |
| `Location` | Lieu de travail |
| `Application deadline` | Date limite telle qu'affichée, sans le mot « Before ». Les dates sont au format du site, JJ/MM/AAAA |
| `Apply` | Adresse complète du bouton « Apply now » |

La date de début souhaitée figure dans la section `Conditions`, pas dans ce bloc.

## Contenu de la section Conditions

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

## Conversion du texte

| Sur la page | Dans le fichier |
|---|---|
| Gras (`strong`, `b`) | `**texte**` |
| Italique (`em`, `i`) | `*texte*` |
| Lien (`a`) | `[texte](adresse)` |
| Paragraphe (`p`) | Paragraphe séparé par une ligne vide |
| Liste (`ul`, `ol`) | Liste à puces `-`, même si la liste d'origine est numérotée |
| Saut de ligne (`br`) | Espace |
| Entité HTML (`&amp;`, `&#039;`) | Caractère correspondant |
| Texte masqué par « View more » | Repris intégralement |

Les autres règles sont les suivantes :

- Les espaces et les retours à la ligne multiples sont réduits à une seule espace.
- Les éléments de liste vides sont ignorés.
- La typographie de la page est conservée, y compris les apostrophes courbes (`’`).

## Limites

- Une liste imbriquée dans un élément de liste est aplatie sur une seule ligne.
- Les caractères spéciaux Markdown présents dans le texte d'origine, comme `*` ou `_`, ne sont pas échappés.
- Le reste de la page n'est pas repris : département, avantages, critères d'éligibilité, documents à fournir et foire aux questions.

Si un élément est absent de la page, il est omis et un avertissement s'affiche, voir le [guide d'utilisation](usage.md#avertissements).
