# Guide d'utilisation

Pour l'installation et les options, voir le [README](../README.md).

## Installer la commande `cern-job`

Pour lancer l'outil depuis n'importe quel dossier, sans écrire `node cern-job.js`, installez-le globalement depuis le dossier du projet :

```
npm install -g .
```

La commande s'utilise ensuite directement :

```
cern-job https://careers.cern/jobs/ep-atl-po-2026-200-ld-2/ -o planning-engineer.md
```

Cette installation crée un lien vers le dossier du projet. Ne déplacez ni ne supprimez ce dossier tant que la commande est installée.

Pour la désinstaller :

```
npm uninstall -g cern-job-description
```

## Traiter plusieurs offres

Le nom de fichier par défaut étant toujours le même, donnez un nom différent à chaque offre. En PowerShell :

```powershell
$offres = 'geotechnical-engineer', 'software-engineer'
foreach ($offre in $offres) {
    node cern-job.js "https://careers.cern/jobs/$offre/" -o "$offre.md"
}
```

La liste des offres ouvertes se trouve sur [careers.cern/jobs](https://careers.cern/jobs/).

## Conserver une offre

Une offre retirée du site n'est plus récupérable : son adresse peut renvoyer une erreur 404. Générez le fichier tant que l'offre est en ligne si vous voulez en garder une trace.

## Codes de sortie

| Code | Signification |
|---|---|
| `0` | Fichier créé, éventuellement avec des avertissements, ou aide affichée |
| `1` | Échec à l'exécution : réseau, page ou écriture du fichier |
| `2` | Commande incorrecte : l'aide est affichée après le message d'erreur |

Les erreurs et les avertissements sont écrits sur la sortie d'erreur (stderr).

## Résoudre les erreurs

| Message | Cause | Solution |
|---|---|---|
| `Expected exactly one job offer URL.` | Aucune adresse ou plusieurs adresses | Donnez une seule adresse par commande |
| `Invalid URL: ...` | Adresse mal formée ou ne commençant pas par `http://` ou `https://` | Copiez l'adresse complète depuis le navigateur |
| `Could not fetch ...: HTTP 404` | L'offre n'existe pas ou a été retirée | Vérifiez l'adresse sur le site. Un autre code HTTP indique un autre refus ou une panne du serveur |
| `This page is not a CERN job offer (no job title found).` | La page n'est pas une offre, ou le site a changé de structure | Vérifiez l'adresse. Si elle est bonne, voir [Si le site CERN change](architecture.md#si-le-site-cern-change) |
| `"..." already exists. Use --force ...` | Le fichier de sortie existe déjà | Ajoutez `--force` ou choisissez un autre nom avec `-o` |
| `fetch failed` | Connexion impossible (réseau, proxy, serveur injoignable) | Vérifiez que la page s'ouvre dans un navigateur depuis ce poste |
| `The operation was aborted due to timeout` | Pas de réponse complète après 30 secondes | Réessayez plus tard |
| `ENOENT: no such file or directory, open ...` | Le dossier indiqué dans `-o` n'existe pas (il n'est pas créé automatiquement) | Créez le dossier ou corrigez le chemin |

## Avertissements

Le fichier est créé même si un élément est introuvable sur la page. L'élément est omis et un message le signale :

```
Warning: section "Your skills" not found on the page.
Warning: field "Reference" not found on the page.
```

Vérifiez alors si l'élément manque aussi sur la page dans le navigateur. S'il y est bien affiché, le site a sans doute changé : voir [Si le site CERN change](architecture.md#si-le-site-cern-change).
