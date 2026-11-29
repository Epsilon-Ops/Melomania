import { useState } from 'react';
import Sheet from './Sheet';
import Artwork from './Artwork';
import ChipInput from './ChipInput';
import CoverCropper from './CoverCropper';

const FIELDS = [
  ['title', 'Titre'],
  ['album', 'Album'],
  ['genre', 'Genre'],
  ['year', 'Année'],
  ['trackNo', 'N° piste'],
];

// Édition d'un ou plusieurs titres. Pochettes : banque, nouvelle image, recadrage.
export default function TrackEditor({
  tracks,
  artists,
  allTags,
  covers,
  resolveArtists,
  onAddCover,
  onRemoveCover,
  onSave,
  onClose,
}) {
  const multi = tracks.length > 1;
  const first = tracks[0];

  const [form, setForm] = useState(() =>
    Object.fromEntries(
      FIELDS.map(([k]) => {
        const vals = [...new Set(tracks.map((t) => String(t[k] ?? '')))];
        return [k, vals.length === 1 ? vals[0] : ''];
      })
    )
  );
  const [dirty, setDirty] = useState({});
  const [cover, setCover] = useState(undefined); // undefined inchangée, null retirée, Blob nouvelle
  const [crop, setCrop] = useState(null); // { source: Blob } quand le recadrage est ouvert
  const [names, setNames] = useState(() => (multi ? [] : first.artistNames ?? []));
  const [tags, setTags] = useState(() => (multi ? [] : first.tags ?? []));

  const preview = cover === undefined ? first.cover : cover;
  const artistNames = artists.map((a) => a.name);

  const change = (k, v) => {
    setForm((f) => ({ ...f, [k]: v }));
    setDirty((d) => ({ ...d, [k]: true }));
  };

  const pickFile = (e) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (f) setCrop({ source: f });
  };

  // Recadrage validé : pochette appliquée et copie ajoutée à la banque
  const cropDone = (blob) => {
    setCover(blob);
    onAddCover(blob);
    setCrop(null);
  };

  const save = () => {
    const set = {};
    for (const [k] of FIELDS) {
      if (!dirty[k]) continue;
      set[k] = k === 'trackNo' ? (form[k] === '' ? null : Number(form[k])) : form[k];
    }
    if (cover !== undefined) set.cover = cover;
    const ids = resolveArtists(names);
    if (multi) onSave({ set, addArtistIds: ids, addTags: tags });
    else onSave({ set: { ...set, artistIds: ids, tags }, addArtistIds: [], addTags: [] });
  };

  return (
    <Sheet
      title={multi ? `${tracks.length} titres` : 'Métadonnées'}
      onClose={onClose}
      right={
        <button className="link bold" onClick={save}>
          Enregistrer
        </button>
      }
    >
      <div className="meta-head">
        <Artwork blob={preview} seed={first.title} size={104} radius={24} />
        <div className="cover-actions">
          <label className="btn small alt">
            📷 Nouvelle image
            <input type="file" accept="image/*" hidden onChange={pickFile} />
          </label>
          {preview && (
            <button className="btn small alt" onClick={() => setCrop({ source: preview })}>
              ✂ Recadrer
            </button>
          )}
          {preview && (
            <button className="link danger" onClick={() => setCover(null)}>
              Retirer la pochette
            </button>
          )}
        </div>
      </div>

      <h4 className="section-label">Banque de pochettes</h4>
      <div className="bank">
        {covers.map((c) => (
          <div key={c.id} className="bank-item">
            <button
              className={`bank-pick ${preview === c.blob ? 'on' : ''}`}
              aria-label="Utiliser cette pochette"
              onClick={() => setCover(c.blob)}
            >
              <Artwork blob={c.blob} size={80} radius={20} />
            </button>
            <button className="bank-del" aria-label="Retirer de la banque" onClick={() => onRemoveCover(c.id)}>
              ×
            </button>
          </div>
        ))}
        {!covers.length && <p className="muted small">La banque se remplit à chaque pochette que vous posez.</p>}
      </div>

      <div className="group">
        {FIELDS.map(([k, label]) => (
          <div className="field" key={k}>
            <label>{label}</label>
            <input
              value={form[k]}
              placeholder={multi && !form[k] ? 'Valeurs multiples' : ''}
              inputMode={k === 'year' || k === 'trackNo' ? 'numeric' : 'text'}
              onChange={(e) => change(k, e.target.value)}
            />
          </div>
        ))}
      </div>

      <h4 className="section-label">Artistes {multi && '(ajoutés à tous)'}</h4>
      <ChipInput values={names} onChange={setNames} suggestions={artistNames} placeholder="Ajouter un artiste" />

      <h4 className="section-label">Tags {multi && '(ajoutés à tous)'}</h4>
      <ChipInput values={tags} onChange={setTags} suggestions={allTags} placeholder="Ajouter un tag" prefix="#" />

      {multi && <p className="muted small pad">Les champs laissés vides ne sont pas modifiés.</p>}

      {crop && <CoverCropper source={crop.source} onCancel={() => setCrop(null)} onDone={cropDone} />}
    </Sheet>
  );
}
