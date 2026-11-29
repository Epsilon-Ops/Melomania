import folderSvg from '../assets/icons/classic_icons/folder.svg?raw';
import musicSvg from '../assets/icons/classic_icons/music.svg?raw';
import starSvg from '../assets/icons/classic_icons/star.svg?raw';
import heartSvg from '../assets/icons/classic_icons/heart.svg?raw';
import discSvg from '../assets/icons/classic_icons/disc.svg?raw';
import micSvg from '../assets/icons/classic_icons/mic.svg?raw';
import noteSvg from '../assets/icons/music_icons/note.svg?raw';
import musicDiskSvg from '../assets/icons/music_icons/music_disk.svg?raw';
import musicFolderSvg from '../assets/icons/music_icons/music_folder.svg?raw';
import musicLibrarySvg from '../assets/icons/music_icons/music_library.svg?raw';
import musicPixelSvg from '../assets/icons/music_icons/music_pixel.svg?raw';
import sonicClassicSvg from '../assets/icons/sonic_icons/sonic_classic.svg?raw';
import sonicModernSvg from '../assets/icons/sonic_icons/sonic_modern.svg?raw';

// Couleurs proposées pour les dossiers : modifiez, ajoutez ou supprimez des entrées.
export const FOLDER_COLORS = [
  { id: 'coral', label: 'Corail', color: '#ff6b6b' },
  { id: 'amber', label: 'Ambre', color: '#ffb020' },
  { id: 'mint', label: 'Menthe', color: '#2ec4b6' },
  { id: 'sky', label: 'Ciel', color: '#4cc9f0' },
  { id: 'violet', label: 'Violet', color: '#7b61ff' },
  { id: 'pink', label: 'Rose', color: '#ff4da6' },
  { id: 'red', label: 'Rouge', color: '#ef4444' },
  { id: 'orange', label: 'Orange', color: '#f97316' },
  { id: 'yellow', label: 'Jaune', color: '#facc15' },
  { id: 'lime', label: 'Citron vert', color: '#a3e635' },
  { id: 'green', label: 'Vert', color: '#22c55e' },
  { id: 'emerald', label: 'Émeraude', color: '#10b981' },
  { id: 'teal', label: 'Turquoise', color: '#14b8a6' },
  { id: 'cyan', label: 'Cyan', color: '#06b6d4' },
  { id: 'blue', label: 'Bleu', color: '#3b82f6' },
  { id: 'indigo', label: 'Indigo', color: '#6366f1' },
  { id: 'purple', label: 'Pourpre', color: '#a855f7' },
  { id: 'fuchsia', label: 'Fuchsia', color: '#d946ef' },
  { id: 'magenta', label: 'Magenta', color: '#e879f9' },
  { id: 'lavender', label: 'Lavande', color: '#b197fc' },
  { id: 'peach', label: 'Pêche', color: '#ffb38a' },
  { id: 'salmon', label: 'Saumon', color: '#fa8072' },
  { id: 'brown', label: 'Marron', color: '#a16207' },
  { id: 'slate', label: 'Ardoise', color: '#64748b' },
];

// Icônes proposées : clé -> contenu SVG (fichiers dans src/assets/icons/<pack>/).
export const FOLDER_ICONS = {
  folder: folderSvg,
  music: musicSvg,
  star: starSvg,
  heart: heartSvg,
  disc: discSvg,
  mic: micSvg,
  note: noteSvg,
  sonic_classic: sonicClassicSvg,
  sonic_modern: sonicModernSvg,
  music_library: musicLibrarySvg,
  music_folder: musicFolderSvg,
  music_pixel: musicPixelSvg,
  music_disk: musicDiskSvg,
};

export const DEFAULT_FOLDER_STYLE = { color: 'coral', icon: 'folder' };

export const getFolderColor = (colorId) =>
  (FOLDER_COLORS.find((c) => c.id === colorId) ?? FOLDER_COLORS[0]).color;
