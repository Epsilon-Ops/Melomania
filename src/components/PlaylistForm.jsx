import { useState } from 'react';
import Sheet from './Sheet';

export default function PlaylistForm({ title, initial = '', onSubmit, onDelete, onClose }) {
  const [name, setName] = useState(initial);
  const valid = name.trim().length > 0;

  const submit = () => {
    if (valid) onSubmit(name.trim());
  };

  return (
    <Sheet
      title={title}
      onClose={onClose}
      right={
        <button className="link bold" disabled={!valid} onClick={submit}>
          OK
        </button>
      }
    >
      <div className="group">
        <div className="field">
          <label>Nom</label>
          <input
            autoFocus
            value={name}
            placeholder="Ma playlist"
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && submit()}
          />
        </div>
      </div>

      {onDelete && (
        <div className="group">
          <button className="row menu-item danger" onClick={onDelete}>
            Supprimer la playlist
          </button>
        </div>
      )}
    </Sheet>
  );
}
