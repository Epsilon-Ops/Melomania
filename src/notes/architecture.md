# Architecture Melomania

## Arborescence

```
app/            point d'entrée (main.jsx) et état global (App.jsx : reducer, routes, feuilles)
components/     écrans et composants visuels (Library, Home, Player, Stats, Extras...)
hooks/          usePlayback (lecture), useSettings (réglages), utilitaires
services/audio/ moteur audio : AudioEngine (deux decks), Equalizer, QueueManager, CrossfadeManager
store/          réglages persistants (thème, police, égaliseur, accueil) — settingsStore.js
lib/            utilitaires : core (tri, recherche, dossiers), db (IndexedDB), icons, youtube
types/          documentation des structures de données (JSDoc)
features/       réservé aux regroupements par fonctionnalité (non utilisé pour l'instant)
db/             réservé à une future couche de dépôts (non utilisé : l'état est dans localStorage + IndexedDB)
notes/          feuille de route et cette note
styles/         CSS modulaire : global, components, pages, responsive, themes
```

## Moteur audio

- Deux éléments `<audio>` (deux « decks ») créés une seule fois. Le deck actif joue le titre ;
  pour un fondu enchaîné, le second deck démarre pendant que le premier baisse.
- Chaîne Web Audio : deck → gain (fondus) → booster de basses → 5 bandes → analyseur → sortie.
- Sans Web Audio (anciens navigateurs), les éléments jouent directement sans égaliseur ni fondus.
- YouTube passe par son lecteur officiel (IFrame API) : pas d'égaliseur ni de fondu sur ces titres.

## État

- `App.jsx` : un reducer avec tout l'état utilisateur (titres, dossiers, playlists, humeurs,
  images, historique, corbeille). Sauvegardé dans `localStorage` (`melomania:v3`, métadonnées)
  et les fichiers dans IndexedDB (`lib/db.js`).
- `store/settingsStore.js` : réglages séparés (non inclus dans la sauvegarde).
- Historique : chaque lecture ajoute une entrée `{ id, at, sec, skipped }`. Le temps écouté
  est ajouté toutes les 5 secondes, et les statistiques sont calculées à la lecture de la page.

## Limites connues

- Les fichiers audio restent sur l'appareil : une sauvegarde ne contient que les métadonnées.
- La lecture en arrière-plan dépend du système (Android garde la musique, iOS suspend plus facilement).
- Le fondu enchaîné suppose que le titre suivant est un fichier audio local.
