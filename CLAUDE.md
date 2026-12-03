# CLAUDE.md — contexte du projet Glyon

## Qui / langue
- Propriétaire du projet : **Communiquer en italien**, de façon simple et pas à pas : il n'est pas développeur.
- L'interface de l'app est en 4 langues ; la langue par défaut suit le téléphone (repli : français).

## Ce qu'est Glyon
PWA de carnet d'insuline + calculateur de bolus inspiré de *mylife App* (Ypsomed). Fonctionne hors ligne.
Avec un serveur Supabase configuré : écran de connexion, comptes (inscription avec e-mail de confirmation,
mot de passe oublié, changement de mot de passe), données par utilisateur synchronisées téléphone ↔ PC.
Sans serveur (`public/config.js` vide) : app 100 % locale (localStorage).

## Build
`python build.py` (Windows : `python`, macOS/Linux : `python3`) lit `src/app.html` et remplace les marqueurs :
- `<!--HEADEXTRA-->` manifest, icônes, `<script src="config.js">` (PWA seulement)
- `<!--AUTH-->` ← `src/auth.html` ; `<!--SYNCCARD-->` carte « Mon compte » ; `//SYNCJS` ← `src/sync.js`
- `<!--BACKUP-->` / `//BACKUPJS` sauvegarde/restauration JSON (PWA seulement)
Sorties : `dist/web/` (à publier) et `dist/claude-artifact.html` (ancienne version hébergée sur claude.ai, sans auth ni sync : marqueurs vidés ; elle utilise `window.claude` db quand disponible — ignorer pour la PWA).
**Après chaque modif de fichiers dans `public/`, incrémenter `CACHE` dans `public/sw.js`** (sinon les téléphones gardent l'ancienne version).

## Architecture de `src/app.html`
- Un seul `<script>` en bloc `{ … }` ; pas de dépendances externes à l'exécution (polices système arrondies, SVG inline).
- **i18n** : objet `K` = `clé: [fr, it, en, nl]` (ordre fixe `LANGS`). `t(clé, {vars})`. Attributs `data-t` (texte), `data-tp` (placeholder), `data-ta` (aria-label). Toute nouvelle chaîne doit avoir les 4 langues.
- **Thème** : variables CSS ; `S.theme` auto/light/dark → `data-mode` sur `<html>`. Palette : forêt `#2E5A43`, tilleul `#A8D14A`, crème `#F6F1E6`, blanc `#FFFDF8`, encre `#1D2B22`.
- **Responsive** : téléphone = barre d'onglets en bas + bouton « + » ; ≥ 900 px = barre latérale, grilles 2 colonnes.
- **Guide** : bouton « ? » (`#hlp`) dans l'en-tête → fenêtre `#guide` (sections `g1`…`g8`, clés `gN_t`/`gN_b` dans `K`, HTML simple ; `g7` compte/sync affichée seulement si Supabase configuré). Toute évolution de l'app doit être reflétée dans la guide, dans les 4 langues.
- **Routage** par hash : `#accueil`, `#dose`, `#journal`, `#analyse`, `#reglages`.
- **État** : `S` (réglages, `mergeS()` valide tout ce qui est chargé ; `S.ts` = horodatage pour la sync), `E` (journal : entrées `{id,t,ty:'b'|'l'|'g',m,gly(mg/dL),glu,calc,inj,rat,cf,tgt,ev,note}`).
  Clés localStorage : `ins-fr-reglages`, `ins-fr-journal`, `ins-sess`, `ins-outbox`, `ins-lastpull`, `ins-lastok`, `ins-pending-name` (ne pas renommer : données existantes).
- Glycémie stockée **toujours en mg/dL** ; affichage mmol/L via `gD/gIn/gV` (÷ 18,016).

## Calcul de dose (sensible — ne pas changer la logique sans tests)
- Réglages par plages horaires (comme mylife) : `S.ratios` (g de glucides / U), `S.cf` (mg/dL/U), `S.tgt` (mg/dL) — tableaux `{f:'HH:MM', v}` triés, le premier commence à `00:00`.
- Repas = glucides ÷ ratio ; correction = (glycémie − cible) ÷ CF (négative si sous la cible).
- Insuline active (IOB) : courbe exponentielle (pic 75 min, durée `S.dia` h, min 3 h) ; `S.iobm` = `corr` (déduite de la correction), `all` (de la dose), `off`.
- Situations : `S.ev` % (sport/maladie/stress). Arrondi `S.arr`. Plafond `S.max` (suggestion limitée + alerte).
- Sous `S.hypo` (glucose min. pour le calcul) : **aucune dose proposée**, protocole hypo affiché.
- App multi-utilisateurs : `DEF` contient des valeurs d'**exemple** génériques (ratio 10 g/U, CF 50, cible 120) et `S.cfg=false`. Tant que l'utilisateur n'a pas cliqué « Je confirme mes valeurs » (carte `#cfgcard` dans Réglages), `compute()` ne propose **aucune dose**. Chaque utilisateur saisit son propre nom.

## Synchronisation (`src/sync.js`)
- REST Supabase direct (`/auth/v1/*`, `/rest/v1/entries`, `/rest/v1/settings`), sans SDK.
- Écritures locales d'abord → file `outbox` → upsert `on_conflict=user_id,id` ; suppression = ligne `deleted=true` (tombstone).
- Pull incrémental par `updated_at` (trigger `clock_timestamp()` côté SQL). Réglages : dernier `S.ts` gagne ; au premier login on préfère le serveur.
- Retour des e-mails (implicit flow) : le hash `#access_token=…&type=signup|recovery` est traité par `handleAuthHash()` puis remplacé par `#accueil`.
- Déconnexion : efface les données locales de l'appareil ; si des saisies ne sont pas encore envoyées, on tente une sync puis on demande confirmation (`logout_pend`).
- Session expirée (refresh refusé) : `expiredLogout()` garde journal + outbox, mémorise `ins-prev-uid` ; reconnexion même compte → tout est renvoyé ; autre compte → données locales effacées avant sync.
- RLS : chaque utilisateur ne voit que ses lignes (`supabase.sql`).

## Tests
`tests/auth-sync.test.js` simule Supabase avec `page.route` (inscription non confirmée, confirmation par lien, mauvais mot de passe, mot de passe oublié + reset, sync PC/téléphone, déconnexion/reconnexion). Servir `dist/web` sur le port 8769 avant de lancer.
`tests/layout.test.js` produit des captures téléphone/PC de `dist/claude-artifact.html`.

## État de la mise en ligne (à reprendre avec le propriétaire, pas à pas)
1. [x] E-mail dédiée créée par le propriétaire (pas Gmail : impossible). Envoi des e-mails de l'app prévu via SMTP Brevo (ou équivalent).
2. [x] Compte GitHub `glyonapp-afk` + dépôt `glyon` (public) créés. [ ] Premier push + Pages via GitHub Actions → https://glyonapp-afk.github.io/glyon/
3. [ ] Supabase : projet (région UE), `supabase.sql`, URL Configuration, Confirm email ON, SMTP Gmail (mot de passe d'application, 2FA requis)
4. [x] `public/config.js` rempli (projet meozwsblewhparhqsqnk, région Europe ; tables + RLS + grants OK, Confirm email ON). [x] SMTP Gmail (mot de passe d'application) ; [x] push ; [x] test réel inscription + e-mail de confirmation OK (03/12/2026). Si beaucoup d'utilisateurs : passer à Brevo
5. [x] Confidentialité (RGPD) : texte `pv_b` (4 langues, `{c}` = `SYNC_CONFIG.contact`, `PV_DATE`), case de consentement obligatoire à l'inscription (`consent`/`consent_v` dans user_metadata), bouton « Supprimer mon compte » → RPC `delete_my_account` (supabase.sql). Si le texte change : mettre à jour `PV_DATE`. [ ] Idées en attente : modèles d'e-mails traduits ; vérifier la disponibilité du nom « Glyon » (marque).

## Règles
- Ne jamais mettre la clé `service_role`/`secret` dans le dépôt.
- Ne pas créer de comptes au nom du propriétaire ; le guider.
- Garder les avertissements « pas un dispositif médical ».
