# Melomania v3

Ton studio de musique de poche : audio et vidéo locales, liens YouTube, dossiers et
sous-dossiers ordonnés, playlists, banque d'images recadrées en carré, paroles synchronisées,
favoris, historique, tags, genres et recherche avancée.

## Lancer en local

```bash
npm install
npm run dev        # développement
npm run build      # version optimisée dans dist/
npm run preview    # teste la version optimisée (service worker actif)
```

## Mettre en ligne (GitHub Pages)

Le workflow `.github/workflows/deploy.yml` déploie automatiquement à chaque push sur `main`.

1. Pousse le dépôt sur GitHub.
2. Dans **Settings → Pages**, choisis **Source : GitHub Actions**.
3. L'adresse est `https://<ton-compte>.github.io/<nom-du-depot>/`.

## Installer comme appli sur téléphone

- **Android (Chrome)** : menu ⋮ → « Installer l'application ».
- **iPhone (Safari)** : Partager → « Sur l'écran d'accueil ».

Une fois installée, Melomania s'ouvre en plein écran, sans barre d'adresse, et son interface
fonctionne hors ligne. Les fichiers et images restent dans le stockage de l'appareil.

Pour une version « store » (Google Play / App Store), le plus simple est d'envelopper ce site
avec **Capacitor** (`npm i @capacitor/core @capacitor/cli`, puis `npx cap add android` ou `ios`).
Le code n'a pas besoin de changer.

## Fonctionnalités

| Domaine | Ce qu'on peut faire |
|---|---|
| Import | Audio et vidéo locaux, glisser-déposer, liens YouTube |
| Dossiers | Couleur, icône (banque de SVG), sous-dossiers, ordre des dossiers et des titres |
| Playlists | Création, pochette depuis la banque, réordonnancement, lecture |
| Images | Banque locale avec dossiers, recadrage carré (taille et position réglables, sortie 512 px) |
| Paroles | Texte collé, synchronisation ligne par ligne pendant la lecture, clic pour aller au passage |
| Favoris | Cœur, glisser vers la droite |
| Historique | Par jour, effaçable |
| Tri | Récents, titre, artiste, album, durée, ordre personnalisé |
| Filtres | Humeurs, genres, tags, favoris |
| Recherche | Mots, `#tag`, `@artiste`, `genre:`, `album:`, paroles |
| Lecture | Saut de 15 s, file « Joué ensuite » (glisser vers la gauche), veille, vitesse |
| Vidéo | Son coupé par défaut quand la musique joue |

## Limites réelles

- **Arrière-plan** : Android garde généralement la musique en lecture écran éteint. Sur iPhone,
  Safari suspend plus facilement la page.
- **YouTube** : lecture via le lecteur officiel, une connexion est nécessaire, et l'audio n'est
  jamais extrait.
- **Stockage** : limité par l'espace disponible du navigateur.
- **Formats** : dépend des codecs du navigateur (un `.mpa` contenant du MP3 se lit normalement).

## Structure

```
.github/workflows/deploy.yml   déploiement GitHub Pages
public/                        manifest, service worker, icône
src/
  App.jsx                      état, routes, import, images, paroles
  hooks/usePlayback.js         moteur de lecture (audio, YouTube, file, veille)
  lib/core.js                  tri, recherche, dossiers, constantes
  lib/icons.js                 banque d'icônes SVG
  lib/db.js                    IndexedDB (fichiers et images)
  components/                  écrans, lecteur, feuilles, navigation
  styles.css                   thème « studio d'écoute »
```
