# Format du fichier généré

## Structure commune

Quel que soit le site, le fichier suit toujours cette structure :

```markdown
# <titre de l'offre>

- <libellé>: <valeur>
- <libellé>: <valeur>

## <section de texte libre>

<paragraphe>

<paragraphe>

## <section en liste>
- <élément>
- <élément>
```

- **Titre :** obligatoire. Sans titre, aucun fichier n'est créé.
- **Informations clés :** une liste de champs courts (référence, lieu, date limite…). Les champs et leur ordre dépendent du site.
- **Sections :** dans l'ordre défini par le profil du site. Une section est soit du texte libre, soit une liste.

Une section de texte libre a une ligne vide après son titre, et ses paragraphes ou listes sont séparés par une ligne vide. Dans une section en liste, le premier élément suit directement le titre.

Les champs et les sections propres à chaque site sont décrits dans sa page de profil :

- [CERN](sites/cern.md#format-du-fichier)

Le fichier est encodé en UTF-8, avec des fins de ligne LF.

## Conversion du texte

Ces règles valent pour tous les sites :

| Sur la page | Dans le fichier |
|---|---|
| Gras (`strong`, `b`) | `**texte**` |
| Italique (`em`, `i`) | `*texte*` |
| Lien (`a`) | `[texte](adresse)` |
| Paragraphe (`p`) | Paragraphe séparé par une ligne vide |
| Liste (`ul`, `ol`) | Liste à puces `-`, même si la liste d'origine est numérotée |
| Saut de ligne (`br`) | Espace |
| Entité HTML (`&amp;`, `&#039;`) | Caractère correspondant |

Les autres règles sont les suivantes :

- Les espaces et les retours à la ligne multiples sont réduits à une seule espace.
- Les éléments de liste vides sont ignorés.
- La typographie de la page est conservée, y compris les apostrophes courbes (`’`).

## Limites

- Une liste imbriquée dans un élément de liste est aplatie sur une seule ligne.
- Les caractères spéciaux Markdown présents dans le texte d'origine, comme `*` ou `_`, ne sont pas échappés.
- Seules les parties de la page prévues par le profil du site sont reprises.

Si un champ ou une section est absent de la page, il est omis et un avertissement s'affiche, voir le [guide d'utilisation](usage.md#avertissements).
