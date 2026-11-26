import { FOLDER_ICONS } from '../config/folders';

// Affiche une icône SVG (fichiers dans assets/icons) teintée via currentColor
export default function Icon({ name = 'folder', size = 20, color, className = '' }) {
  return (
    <span
      className={`icon ${className}`}
      style={{ width: size, height: size, color }}
      dangerouslySetInnerHTML={{ __html: FOLDER_ICONS[name] ?? FOLDER_ICONS.folder }}
    />
  );
}
