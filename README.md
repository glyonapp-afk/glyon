# Glyon

Carnet d'insuline et calculateur de bolus — PWA hors ligne, multilingue (FR · IT · EN · NL),
thème clair/sombre, comptes utilisateurs et synchronisation téléphone ↔ PC via Supabase.

> Outil d'aide au calcul, pas un dispositif médical certifié.

## Démarrage rapide

```bash
npm install            # installe Playwright (tests uniquement)
npm run build          # src/ + public/  →  dist/web/ (PWA) et dist/claude-artifact.html
npm run serve          # http://localhost:8769
npm run test:auth      # inscription / confirmation / mot de passe oublié / sync (serveur Supabase simulé)
npm run test:layout    # captures téléphone + PC
```

## Arborescence

| Chemin | Rôle |
|---|---|
| `src/app.html` | L'application (HTML + CSS + JS, un seul fichier) avec marqueurs de build |
| `src/auth.html` | Écran de connexion / inscription / mot de passe oublié (PWA) |
| `src/sync.js` | Comptes + synchronisation Supabase (PWA) |
| `public/` | Fichiers statiques copiés tels quels : `sw.js`, `manifest.webmanifest`, icônes, `config.js` |
| `supabase.sql` | Schéma de base + règles RLS, à exécuter une fois dans Supabase |
| `brand/` | Logo Glyon (SVG/PNG) et scripts de génération |
| `build.py` | Assemble `dist/` |
| `.github/workflows/pages.yml` | Déploiement automatique sur GitHub Pages à chaque push sur `main` |
| `LEGGIMI.txt` | Guide pas à pas en italien (GitHub Pages, Supabase, Gmail SMTP) |

## Déploiement

1. Pousser le dépôt sur GitHub (branche `main`).
2. GitHub › Settings › Pages › Source : **GitHub Actions**.
3. Remplir `public/config.js` (URL du projet Supabase + clé *anon/publishable*, jamais la clé *service_role*).
4. Supabase : exécuter `supabase.sql`, régler *Site URL* / *Redirect URLs* sur l'adresse de l'app, garder *Confirm email*, configurer un SMTP (Gmail + mot de passe d'application).

Détails complets : `LEGGIMI.txt`.
