# Roadmap Melomania — état après la v4

Légende : [x] fait · [~] partiel · [ ] pas encore · [!] impossible sur le web (explication)

## Écoute
- [x] Écouter la musique (audio local, YouTube)
- [x] Musique écoutée même appli fermée (Media Session, PWA) — dépend du navigateur, voir architecture.md
- [x] Vidéos enregistrées, son de la vidéo coupé quand la musique joue
- [x] Fondu enchaîné (0 à 12 s), fondu d'entrée et de sortie réglables
- [x] Minuteur de veille
- [x] Vitesse de lecture (musique et vidéo)
- [x] Égaliseur 5 bandes, booster de basses, 8 préréglages (Web Audio)
- [x] Boucle A-B
- [x] Répéter un titre N fois (2, 3, 4, 5 ou 10)
- [x] File « Ensuite » : réordonner, retirer, ajouter sans toucher aux playlists
- [x] Lecture aléatoire d'un dossier, d'une playlist, d'un album ou d'un artiste
- [x] Découverte aléatoire (titres jamais écoutés en priorité, bouton « Autres »)
- [~] Visualiseur audio-réactif (barres ou onde) + pulsation de la pochette sur les basses.
      Le visualiseur ne s'affiche pas sur l'image vidéo.
- [!] Sauter automatiquement à la reprise des écouteurs : le navigateur ne peut pas détecter les écouteurs.
- [!] Personnaliser l'écran verrouillé : seules les infos (titre, artiste, pochette) sont transmises.
- [!] Convertir une vidéo YouTube en MP3 pour l'écouter hors ligne : extraire l'audio d'YouTube viole ses conditions d'utilisation.

## Bibliothèque
- [x] Pochettes depuis une banque d'images carrées (recadrage libre, taille réglable)
- [x] Dossiers et sous-dossiers, couleurs, icônes, ordre des dossiers et des titres
- [x] Ordre d'écoute personnalisé (tri « Perso »)
- [x] Tags multiples, genres, humeurs
- [x] Paroles synchronisées ligne par ligne
- [x] Titres masqués sans suppression (réglage « afficher les masqués »)
- [x] Jamais écoutés (filtre, tri et règle de playlist)
- [x] Modifier titre, artiste, album, genre, tags
- [x] Recherche : mots, #tag, @artiste, genre:, album:, paroles
- [x] Albums et artistes : pages dédiées
- [x] Détecteur de doublons (même titre et mêmes artistes)
- [x] Corbeille : annulation pendant 24 h
- [x] Multi-sélection : favoris, file, masquer, playlist, dossier, corbeille
- [x] Tri : ajoutés, modifiés, titre, artiste, album, durée, personnalisé
- [ ] Multi-sélection de dossiers
- [x] Sauvegarde et restauration des métadonnées (JSON)
- [~] Import de musiques depuis le stockage : c'est l'import classique (les fichiers sont à réimporter après une restauration)

## Playlists et dossiers
- [x] Playlists manuelles, couleurs, pochettes, descriptions
- [x] Playlists intelligentes (favoris, jamais écoutés, genre, tags, humeurs, sans masqués)
- [x] Playlist aléatoire (5 à 60 titres)
- [x] Playlist depuis des titres sélectionnés
- [x] Tri d'une playlist, durée et nombre de lectures
- [ ] Playlist depuis un dossier (raccourci à ajouter dans le menu du dossier)
- [ ] Dossiers de playlists et sous-playlists
- [ ] Playlists collaboratives (demande un serveur)
- [ ] Import de playlists séparé (la sauvegarde complète les couvre pour l'instant)

## Accueil
- [x] Sections affichées, masquées et réordonnées
- [x] 6 titres récemment écoutés, 5 titres récemment ajoutés
- [x] Favoris récents

## Statistiques
- [x] Temps d'écoute : aujourd'hui, semaine, mois, année, total
- [x] Nombre de lectures par titre, titres, albums et artistes les plus écoutés
- [x] Série de jours d'écoute
- [x] Titre passé avant la moitié (compteur de passages)
- [x] Pourcentage moyen écouté
- [x] Dernier titre joué
- [x] Carte d'activité des 12 dernières semaines
- [ ] Bilan annuel personnel
- [ ] Objectifs d'écoute par mois

## Vidéo
- [x] Plein écran, vitesse, image dans l'image
- [x] Moments mémorisés avec repères horodatés
- [ ] Visualiseurs (ondes, particules, spectre) sur l'image vidéo
- [ ] Transitions vidéo et effets synchronisés sur la musique

## Apparence
- [x] Thèmes : Nuit, Jour, Automne, Océan, Sakura, Synthwave, Hiver, Braise
- [x] Polices : Outfit, arrondie, élégante, technique
- [x] Anneaux autour de la pochette : pulsation, spectre, points, aucun
- [x] Mélo : 6 expressions selon l'ambiance (joyeux, excité, concentré, détendu, endormi)
- [x] Animation à chaque changement de titre
- [ ] Polices importées par l'utilisateur (fichiers personnalisés)

## Applications
- [x] PWA installable, hors ligne pour les fichiers locaux
- [ ] Application native (Capacitor) : voir architecture.md
