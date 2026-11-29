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

  // Pastel
  { id: 'baby-pink', label: 'Rose poudré', color: '#fbcfe8' },
  { id: 'baby-blue', label: 'Bleu pastel', color: '#bfdbfe' },
  { id: 'pastel-purple', label: 'Lilas pastel', color: '#ddd6fe' },
  { id: 'pastel-green', label: 'Vert pastel', color: '#bbf7d0' },
  { id: 'pastel-yellow', label: 'Jaune pastel', color: '#fef08a' },
  { id: 'pastel-orange', label: 'Orange pastel', color: '#fed7aa' },
  { id: 'pastel-cyan', label: 'Cyan pastel', color: '#a5f3fc' },
  { id: 'pastel-rose', label: 'Rose tendre', color: '#fda4af' },
  { id: 'pastel-mint', label: 'Menthe pastel', color: '#99f6e4' },
  { id: 'pastel-peach', label: 'Abricot', color: '#ffdab9' },

  // Couleurs foncées
  { id: 'dark-red', label: 'Rouge profond', color: '#991b1b' },
  { id: 'burgundy', label: 'Bordeaux', color: '#800020' },
  { id: 'wine', label: 'Vin', color: '#722f37' },
  { id: 'dark-orange', label: 'Orange brûlé', color: '#c2410c' },
  { id: 'dark-yellow', label: 'Moutarde', color: '#a16207' },
  { id: 'dark-green', label: 'Vert profond', color: '#166534' },
  { id: 'forest-green', label: 'Vert forêt', color: '#14532d' },
  { id: 'dark-teal', label: 'Bleu canard', color: '#115e59' },
  { id: 'dark-cyan', label: 'Cyan profond', color: '#155e75' },
  { id: 'navy', label: 'Bleu marine', color: '#1e3a8a' },
  { id: 'midnight-blue', label: 'Bleu nuit', color: '#172554' },
  { id: 'dark-indigo', label: 'Indigo profond', color: '#3730a3' },
  { id: 'dark-purple', label: 'Violet profond', color: '#581c87' },
  { id: 'plum', label: 'Prune', color: '#701a75' },
  { id: 'dark-pink', label: 'Rose profond', color: '#be185d' },
  { id: 'chocolate', label: 'Chocolat', color: '#78350f' },

  // Néon & électriques
  { id: 'neon-green', label: 'Vert néon', color: '#39ff14' },
  { id: 'neon-pink', label: 'Rose néon', color: '#ff10f0' },
  { id: 'neon-blue', label: 'Bleu électrique', color: '#00bfff' },
  { id: 'neon-purple', label: 'Violet électrique', color: '#bf00ff' },
  { id: 'neon-orange', label: 'Orange néon', color: '#ff5f1f' },
  { id: 'neon-yellow', label: 'Jaune fluo', color: '#dfff00' },
  { id: 'electric-cyan', label: 'Cyan électrique', color: '#00ffff' },
  { id: 'electric-lime', label: 'Lime électrique', color: '#aaff00' },

  // Nature & minéraux
  { id: 'sage', label: 'Sauge', color: '#9caf88' },
  { id: 'olive', label: 'Olive', color: '#808000' },
  { id: 'moss', label: 'Mousse', color: '#687d3b' },
  { id: 'seafoam', label: 'Écume', color: '#93e9be' },
  { id: 'ocean-blue', label: 'Océan', color: '#0077b6' },
  { id: 'turquoise-dark', label: 'Turquoise foncé', color: '#008b8b' },
  { id: 'terracotta', label: 'Terracotta', color: '#e2725b' },
  { id: 'rust', label: 'Rouille', color: '#b7410e' },
  { id: 'sand', label: 'Sable', color: '#c2b280' },
  { id: 'caramel', label: 'Caramel', color: '#c68642' },
  { id: 'copper', label: 'Cuivre', color: '#b87333' },
  { id: 'clay', label: 'Argile', color: '#cc8064' },

  // Métalliques & premium
  { id: 'gold', label: 'Or', color: '#d4af37' },
  { id: 'champagne', label: 'Champagne', color: '#f7e7ce' },
  { id: 'rose-gold', label: 'Or rose', color: '#b76e79' },
  { id: 'silver', label: 'Argent', color: '#c0c0c0' },
  { id: 'platinum', label: 'Platine', color: '#e5e4e2' },
  { id: 'bronze', label: 'Bronze', color: '#cd7f32' },
  { id: 'steel', label: 'Acier', color: '#71797e' },
  { id: 'pearl', label: 'Perle', color: '#f0ead6' },

  // Nuances modernes
  { id: 'graphite', label: 'Graphite', color: '#383838' },
  { id: 'charcoal', label: 'Anthracite', color: '#36454f' },
  { id: 'carbon', label: 'Carbone', color: '#222222' },
  { id: 'smoke', label: 'Fumée', color: '#708090' },
  { id: 'ash', label: 'Cendre', color: '#b2beb5' },
  { id: 'stone', label: 'Pierre', color: '#928e85' },
  { id: 'taupe', label: 'Taupe', color: '#8b8589' },
  { id: 'cream', label: 'Crème', color: '#fffdd0' },
  { id: 'ivory', label: 'Ivoire', color: '#fffff0' },
  { id: 'vanilla', label: 'Vanille', color: '#f3e5ab' },

  // Couleurs originales
  { id: 'raspberry', label: 'Framboise', color: '#e30b5d' },
  { id: 'cherry', label: 'Cerise', color: '#de3163' },
  { id: 'strawberry', label: 'Fraise', color: '#fc5a8d' },
  { id: 'watermelon', label: 'Pastèque', color: '#ff6f91' },
  { id: 'mango', label: 'Mangue', color: '#ffb347' },
  { id: 'papaya', label: 'Papaye', color: '#ff9a56' },
  { id: 'lemon', label: 'Citron', color: '#fff44f' },
  { id: 'pistachio', label: 'Pistache', color: '#93c572' },
  { id: 'blueberry', label: 'Myrtille', color: '#4f46e5' },
  { id: 'grape', label: 'Raisin', color: '#6f2da8' },
  { id: 'lilac', label: 'Lilas', color: '#c8a2c8' },
  { id: 'orchid', label: 'Orchidée', color: '#da70d6' },
  { id: 'periwinkle', label: 'Pervenche', color: '#ccccff' },
  { id: 'denim', label: 'Denim', color: '#1560bd' },
  { id: 'glacier', label: 'Glacier', color: '#b2f0e9' },
  { id: 'ice-blue', label: 'Bleu glacier', color: '#d6f1ff' },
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
