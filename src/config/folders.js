import folderSvg from '../assets/icons/folder.svg?raw';
import musicSvg from '../assets/icons/music.svg?raw';
import starSvg from '../assets/icons/star.svg?raw';
import heartSvg from '../assets/icons/heart.svg?raw';
import discSvg from '../assets/icons/disc.svg?raw';
import micSvg from '../assets/icons/mic.svg?raw';

// Couleurs proposées pour les dossiers : modifiez, ajoutez ou supprimez des entrées.
export const FOLDER_COLORS = [
  { id: 'coral', label: 'Corail', color: '#ff6b6b' },
  { id: 'amber', label: 'Ambre', color: '#ffb020' },
  { id: 'mint', label: 'Menthe', color: '#2ec4b6' },
  { id: 'sky', label: 'Ciel', color: '#4cc9f0' },
  { id: 'violet', label: 'Violet', color: '#7b61ff' },
  { id: 'pink', label: 'Rose', color: '#ff4da6' },
];

// Icônes proposées : clé -> contenu SVG (fichiers dans src/assets/icons).
// Pour ajouter une icône : déposez un .svg dans assets/icons, importez-le ici et ajoutez-le à l'objet.
export const FOLDER_ICONS = {
  folder: folderSvg,
  music: musicSvg,
  star: starSvg,
  heart: heartSvg,
  disc: discSvg,
  mic: micSvg,
};

export const DEFAULT_FOLDER_STYLE = { color: 'coral', icon: 'folder' };

export const getFolderColor = (colorId) =>
  (FOLDER_COLORS.find((c) => c.id === colorId) ?? FOLDER_COLORS[0]).color;
