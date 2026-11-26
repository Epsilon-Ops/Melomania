import { useState } from 'react';
import Sheet from './Sheet';
import ChipInput from './ChipInput';

export default function ArtistForm({ artist, allTags, onSubmit, onDelete, onClose }) {
  const [name, setName] = useState(artist?.name ?? '');
  const [tags, setTags] = useState(artist?.tags ?? []);
  const valid = name.trim().length > 0;

  return (
    <Sheet
      title={artist ? 'Artiste' : 'Nouvel artiste'}
      onClose={onClose}
      right={
        <button className="link bold" disabled={!valid} onClick={() => valid && onSubmit({ name: name.trim(), tags })}>
          OK
        </button>
      }
    >
      <div className="group">
        <div className="field">
          <label>Nom</label>
          <input autoFocus value={name} placeholder="Nom de l’artiste" onChange={(e) => setName(e.target.value)} />
        </div>
      </div>

      <h4 className="section-label">Tags</h4>
      <ChipInput values={tags} onChange={setTags} suggestions={allTags} placeholder="Ajouter un tag" prefix="#" />

      {onDelete && (
        <div className="group" style={{ marginTop: 20 }}>
          <button className="row menu-item danger" onClick={onDelete}>
            Supprimer l’artiste
          </button>
        </div>
      )}
    </Sheet>
  );
}
