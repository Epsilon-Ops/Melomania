import { useState } from 'react';
import Sheet from './Sheet';
import Artwork from './Artwork';
import Icon from './Icon';
import { getFolderColor } from '../config/folders';

// folders : liste à plat avec depth (flattenFolders)
export default function TrackMenu({ track, playlists, folders, currentPlaylist, onClose, actions }) {
  const [sub, setSub] = useState(null); // 'folder' | 'playlist' | null

  // Ferme d'abord le menu, puis lance l'action (une action peut ouvrir une autre feuille)
  const run = (fn) => () => {
    onClose();
    fn();
  };
  const btn = (key, label, fn, cls = '') => (
    <button key={key} className={`row menu-item ${cls}`} onClick={run(fn)}>
      {label}
    </button>
  );
  const toggleSub = (k) => setSub((s) => (s === k ? null : k));

  return (
    <Sheet title={track.title} onClose={onClose}>
      <div className="menu-head">
        <Artwork blob={track.cover} seed={track.title} size={60} radius={16} />
        <div className="row-text">
          <div className="row-title">{track.title}</div>
          <div className="muted small">{track.artist || track.fileName}</div>
        </div>
      </div>

      <div className="group">
        {btn('play', '▶  Lire maintenant', actions.play)}
        {btn('next', 'Lire ensuite', actions.playNext)}
        {btn('queue', 'Ajouter à la file d’attente', actions.addToQueue)}
      </div>

      <div className="group">
        {btn('fav', track.favorite ? '★  Retirer des favoris' : '☆  Ajouter aux favoris', actions.toggleFav)}
        {btn('edit', 'Modifier (titre, artistes, tags, pochette)', actions.edit)}

        <button className="row menu-item" onClick={() => toggleSub('folder')}>
          Déplacer dans un dossier {sub === 'folder' ? '▴' : '▾'}
        </button>
        {sub === 'folder' &&
          [{ id: null, name: 'Aucun dossier', depth: 0 }, ...folders].map((f) => (
            <button
              key={f.id ?? 'none'}
              className="row menu-item"
              style={{ paddingLeft: 14 + (f.depth ?? 0) * 22 }}
              onClick={run(() => actions.toFolder(f.id))}
            >
              {f.color ? (
                <span className="pick-icon" style={{ background: `color-mix(in srgb, ${getFolderColor(f.color)} 22%, transparent)` }}>
                  <Icon name={f.icon} size={18} color={getFolderColor(f.color)} />
                </span>
              ) : (
                <span className="pick-icon">∅</span>
              )}
              {f.name}
            </button>
          ))}

        <button className="row menu-item" onClick={() => toggleSub('playlist')}>
          Ajouter à une playlist {sub === 'playlist' ? '▴' : '▾'}
        </button>
        {sub === 'playlist' &&
          (playlists.length ? (
            playlists.map((p) => btn(p.id, `   ${p.name}`, () => actions.addTo(p.id)))
          ) : (
            <p className="muted small pad">Aucune playlist. Créez-en une dans la barre latérale.</p>
          ))}
      </div>

      {currentPlaylist && (
        <div className="group">
          {btn('up', 'Monter dans la playlist', () => actions.move(-1))}
          {btn('down', 'Descendre dans la playlist', () => actions.move(1))}
          {btn('rm', 'Retirer de cette playlist', actions.removeFromPl)}
        </div>
      )}

      <div className="group">{btn('del', 'Supprimer de la bibliothèque', actions.remove, 'danger')}</div>
    </Sheet>
  );
}
