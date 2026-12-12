# Guide d'utilisation

Pour l'installation et les options, voir le [README](../README.md).

## Installer la commande `job-offer`

Pour lancer l'outil depuis n'importe quel dossier, sans écrire `node job-offer.js`, installez-le globalement depuis le dossier du projet :

```
npm install -g .
```

La commande s'utilise ensuite directement :

```
job-offer https://careers.cern/jobs/ep-atl-po-2026-200-ld-2/ -o planning-engineer.md
```

Cette installation crée un lien vers le dossier du projet. Ne déplacez ni ne supprimez ce dossier tant que la commande est installée.

Pour la désinstaller :

```
npm uninstall -g job-offer
```

Si vous aviez installé l'ancienne commande `cern-job`, désinstallez-la avec `npm uninstall -g cern-job-description`.

## Savoir quelles offres sont prises en charge

L'aide affiche la liste des offres connues, avec le format d'adresse attendu pour chacune :

```
job-offer --help
```

Une offre n'est traitée que si son adresse correspond exactement à l'un de ces formats. Par exemple, pour le CERN, l'adresse d'une offre est acceptée, mais pas celle de la liste des offres (`https://careers.cern/jobs/`). Le détail des adresses acceptées par chaque site figure dans sa page de profil, par exemple [Profil CERN](sites/cern.md).

## Traiter plusieurs offres

Le nom de fichier par défaut étant toujours le même, donnez un nom différent à chaque offre. En PowerShell :

```powershell
$offres = @{
    'planning-engineer' = 'https://careers.cern/jobs/ep-atl-po-2026-200-ld-2/'
    'chef-service-ocsin' = 'https://www.ge.ch/offres-emploi-etat-geneve/liste-offres/2439'
}
foreach ($nom in $offres.Keys) {
    node job-offer.js $offres[$nom] -o "$nom.md"
    if ($LASTEXITCODE -eq 3) { Write-Warning "Offre non prise en charge : $($offres[$nom])" }
}
```

Les offres de sites différents peuvent être mélangées dans une même liste : chaque adresse est traitée avec le profil du site correspondant.

## Offres qui exigent une connexion

Certains sites, comme UNITAR, n'affichent leurs offres qu'aux personnes connectées. Enregistrez alors la page depuis le navigateur et donnez-la avec `--html`, en plus de l'adresse de l'offre :

```
job-offer https://e-recruitment.unitar.org/vacancies/<offre> --html offre.html -o offre.md
```

L'autre solution, un cookie de session dans une variable d'environnement, est décrite dans la page du profil : [UNITAR](sites/unitar.md#connexion-obligatoire).

## Conserver une offre

Une offre retirée d'un site n'est plus récupérable : son adresse peut renvoyer une erreur 404. Générez le fichier tant que l'offre est en ligne si vous voulez en garder une trace.

## Codes de sortie

| Code | Signification |
|---|---|
| `0` | Fichier créé, éventuellement avec des avertissements, ou aide affichée |
| `1` | Échec à l'exécution : réseau, connexion exigée, page, lecture du fichier `--html` ou écriture du fichier |
| `2` | Commande incorrecte : l'aide est affichée après le message d'erreur |
| `3` | Offre non prise en charge : l'adresse ne correspond à aucun site connu. Rien n'est téléchargé |

Les erreurs et les avertissements sont écrits sur la sortie d'erreur (stderr).

## Résoudre les erreurs

| Message | Cause | Solution |
|---|---|---|
| `Expected exactly one job offer URL.` | Aucune adresse ou plusieurs adresses | Donnez une seule adresse par commande |
| `Invalid URL: ...` | Adresse mal formée ou ne commençant pas par `http://` ou `https://` | Copiez l'adresse complète depuis le navigateur |
| `Unsupported job offer URL: ...` | L'adresse ne correspond à aucun format d'offre connu : site inconnu, ou page d'un site connu qui n'est pas une offre | Vérifiez l'adresse par rapport aux formats listés. Pour un nouveau site, voir [Ajouter un site](new-site.md) |
| `Could not fetch ...: HTTP 404` | L'offre n'existe pas ou a été retirée | Vérifiez l'adresse sur le site. Un autre code HTTP indique un autre refus ou une panne du serveur |
| `<site> redirected ... its offers require signing in.` | Le site n'affiche ses offres qu'aux personnes connectées, et aucune session valide n'a été envoyée | Utilisez `--html` ou la variable de cookie indiquée, voir par exemple [Connexion obligatoire](sites/unitar.md#connexion-obligatoire) pour UNITAR |
| `This page is not a <site> job offer (no job title found).` | La page n'est pas une offre, ou le site a changé de structure | Vérifiez l'adresse. Si elle est bonne, voir [Si un site change](architecture.md#si-un-site-change) |
| `"..." already exists. Use --force ...` | Le fichier de sortie existe déjà | Ajoutez `--force` ou choisissez un autre nom avec `-o` |
| `fetch failed` | Connexion impossible (réseau, proxy, serveur injoignable) | Vérifiez que la page s'ouvre dans un navigateur depuis ce poste |
| `The operation was aborted due to timeout` | Pas de réponse complète après 30 secondes | Réessayez plus tard |
| `ENOENT: no such file or directory, open ...` | Le fichier indiqué dans `--html` n'existe pas, ou le dossier indiqué dans `-o` n'existe pas (il n'est pas créé automatiquement) | Corrigez le chemin ou créez le dossier |

## Avertissements

Le fichier est créé même si un élément est introuvable sur la page. L'élément est omis et un message le signale :

```
Warning: section "Your skills" not found on the page.
Warning: field "Reference" not found on the page.
```

Vérifiez alors si l'élément manque aussi sur la page dans le navigateur. S'il y est bien affiché, le site a sans doute changé : voir [Si un site change](architecture.md#si-un-site-change).
