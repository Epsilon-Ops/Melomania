import { useEffect, useRef, useState } from 'react';
import { FILE_ACCEPT, PALETTE, descendantsOf, formatTime, pathOf, uniqSorted } from '../lib/core.js';
import { ICON_KEYS } from '../lib/icons.js';
import { Cover, Glyph, Sheet } from './ui.jsx';

function Swatches({ value, onChange }) {
  return (
    <div className="swatches" role="group" aria-label="Couleur">
      {PALETTE.map((c) => (
        <button key={c} type="button" className="swatch" style={{ '--c': c }} aria-pressed={value === c} aria-label={`Couleur ${c}`} onClick={() => onChange(c)} />
      ))}
    </div>
  );
}

function IconPicker({ value, onChange, color }) {
  return (
    <div className="icon-grid" role="group" aria-label="Icône">
      {ICON_KEYS.map((k) => (
        <button key={k} type="button" className={`icon-pick${value === k ? ' is-on' : ''}`} style={{ '--c': color }} aria-pressed={value === k} aria-label={k} onClick={() => onChange(k)}>
          <Glyph name={k} size={22} />
        </button>
      ))}
    </div>
  );
}

export function AddSheet({ onClose, onFiles, onYouTube, onFolder, onPlaylist, onMood }) {
  const opts = [
    { label: 'Nouvelle playlist', text: 'Une liste ordonnée, avec sa pochette', icon: 'list', tone: 'lime', run: onPlaylist },
    { label: 'Nouveau dossier', text: 'Regroupe, imbrique, ordonne', icon: 'folder', tone: 'sun', run: onFolder },
    { label: 'Lien YouTube', text: 'Colle un lien, la vidéo rejoint ta bibliothèque', icon: 'youtube', tone: 'sky', run: onYouTube },
    { label: 'Nouvelle humeur', text: 'Ta propre ambiance, couleur et icône', icon: 'smile', tone: 'pink', run: onMood },
  ];
  return (
    <Sheet title="Ajouter" onClose={onClose}>
      <div className="opt-list">
        <label className="opt">
          <span className="opt-ico lime">
            <Glyph name="upload" size={22} />
          </span>
          <span className="opt-text">
            <strong>Importer des fichiers</strong>
            <small>Audio ou vidéo, depuis ton appareil</small>
          </span>
          <input
            type="file"
            multiple
            accept={FILE_ACCEPT}
            hidden
            onChange={(e) => {
              const files = [...(e.target.files ?? [])];
              e.target.value = '';
              onFiles(files);
            }}
          />
        </label>
        {opts.map((o) => (
          <button key={o.label} type="button" className="opt" onClick={o.run}>
            <span className={`opt-ico ${o.tone}`}>
              <Glyph name={o.icon} size={22} />
            </span>
            <span className="opt-text">
              <strong>{o.label}</strong>
              <small>{o.text}</small>
            </span>
          </button>
        ))}
      </div>
    </Sheet>
  );
}

export function YouTubeSheet({ onClose, onSubmit }) {
  const [url, setUrl] = useState('');
  const [err, setErr] = useState(null);
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!url.trim()) return;
    setLoading(true);
    setErr(null);
    const result = await onSubmit(url);
    setLoading(false);
    if (result) setErr(result);
  };

  return (
    <Sheet title="Lien YouTube" onClose={onClose}>
      <form className="stack" onSubmit={submit}>
        <div className="field">
          <label htmlFor="yt-url">Lien de la vidéo</label>
          <input id="yt-url" className="input" autoFocus inputMode="url" placeholder="https://youtu.be/…" value={url} onChange={(e) => setUrl(e.target.value)} />
        </div>
        {err && <p className="error">{err}</p>}
        <p className="hint">La vidéo est lue par le lecteur officiel de YouTube. Une connexion est nécessaire.</p>
        <button type="submit" className="btn btn--sky btn--block" disabled={loading || !url.trim()}>
          {loading ? 'Ajout…' : 'Ajouter à Melomania'}
        </button>
      </form>
    </Sheet>
  );
}

export function FolderSheet({ folder, parentId, folders, onClose, onSave, onDelete }) {
  const [name, setName] = useState(folder?.name ?? '');
  const [color, setColor] = useState(folder?.color ?? PALETTE[0]);
  const [icon, setIcon] = useState(folder?.icon ?? 'music');
  const [parent, setParent] = useState(folder?.parentId ?? parentId ?? '');
  const blocked = folder ? descendantsOf(folders, folder.id) : [];
  const options = folders.filter((f) => !blocked.includes(f.id));

  return (
    <Sheet
      title={folder ? 'Modifier le dossier' : 'Nouveau dossier'}
      onClose={onClose}
      footer={
        <>
          {folder ? (
            <button type="button" className="btn btn--dark" onClick={onDelete}>
              <Glyph name="trash" size={18} /> Supprimer
            </button>
          ) : (
            <span />
          )}
          <button type="button" className="btn btn--lime" disabled={!name.trim()} onClick={() => onSave({ name: name.trim(), color, icon, parentId: parent || null })}>
            Enregistrer
          </button>
        </>
      }
    >
      <div className="folder-preview" style={{ '--c': color }}>
        <span className="folder-icon">
          <Glyph name={icon} size={30} />
        </span>
        <strong>{name.trim() || 'Mon dossier'}</strong>
      </div>
      <div className="field">
        <label htmlFor="fo-name">Nom</label>
        <input id="fo-name" className="input" value={name} maxLength={30} onChange={(e) => setName(e.target.value)} />
      </div>
      <div className="field">
        <span className="field-label">Couleur</span>
        <Swatches value={color} onChange={setColor} />
      </div>
      <div className="field">
        <span className="field-label">Icône</span>
        <IconPicker value={icon} onChange={setIcon} color={color} />
      </div>
      <div className="field">
        <label htmlFor="fo-parent">Emplacement</label>
        <select id="fo-parent" className="input" value={parent} onChange={(e) => setParent(e.target.value)}>
          <option value="">Racine (aucun dossier parent)</option>
          {options.map((f) => (
            <option key={f.id} value={f.id}>
              Dans « {f.name} »
            </option>
          ))}
        </select>
      </div>
    </Sheet>
  );
}

export function PlaylistSheet({ playlist, tracks = [], moods = [], onClose, onSave, onDelete, onOpenImagePicker }) {
  const [name, setName] = useState(playlist?.name ?? '');
  const [color, setColor] = useState(playlist?.color ?? PALETTE[1]);
  const [icon, setIcon] = useState(playlist?.icon ?? 'list');
  const [description, setDescription] = useState(playlist?.description ?? '');
  const [kind, setKind] = useState(playlist?.kind ?? 'manual'); // manual | smart | random
  const [rules, setRules] = useState(playlist?.rules ?? { fav: false, hidden: false, unheard: false, genre: '', tags: [], moods: [] });
  const [randomCount, setRandomCount] = useState(15);
  const allTags = uniqSorted(tracks.flatMap((t) => t.tags ?? []));
  const setRule = (patch) => setRules({ ...rules, ...patch });
  const toggleIn = (list, v) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

  return (
    <Sheet
      title={playlist ? 'Modifier la playlist' : 'Nouvelle playlist'}
      onClose={onClose}
      footer={
        <>
          {playlist ? (
            <button type="button" className="btn btn--dark" onClick={onDelete}>
              <Glyph name="trash" size={18} /> Supprimer
            </button>
          ) : (
            <span />
          )}
          <button
            type="button"
            className="btn btn--lime"
            disabled={!name.trim()}
            onClick={() =>
              onSave({
                name: name.trim(),
                color,
                icon,
                description: description.trim(),
                kind: kind === 'random' ? 'manual' : kind,
                rules: kind === 'smart' ? rules : null,
                randomCount: kind === 'random' && !playlist ? randomCount : 0,
              })
            }
          >
            Enregistrer
          </button>
        </>
      }
    >
      <div className="folder-preview" style={{ '--c': color }}>
        <span className="folder-icon">
          <Glyph name={icon} size={30} />
        </span>
        <strong>{name.trim() || 'Ma playlist'}</strong>
      </div>
      <div className="field">
        <label htmlFor="pl-name">Nom</label>
        <input id="pl-name" className="input" value={name} maxLength={40} onChange={(e) => setName(e.target.value)} />
      </div>
      <div className="field">
        <label htmlFor="pl-desc">Description</label>
        <textarea id="pl-desc" className="input textarea" rows={2} maxLength={240} value={description} onChange={(e) => setDescription(e.target.value)} />
      </div>
      <div className="field">
        <span className="field-label">Type</span>
        <div className="chips" role="group" aria-label="Type de playlist">
          {[
            { id: 'manual', label: 'Manuelle' },
            { id: 'smart', label: 'Intelligente (règles)' },
            ...(playlist ? [] : [{ id: 'random', label: 'Aléatoire' }]),
          ].map((k) => (
            <button key={k.id} type="button" className={`chip${kind === k.id ? ' is-on' : ''}`} aria-pressed={kind === k.id} onClick={() => setKind(k.id)}>
              {k.label}
            </button>
          ))}
        </div>
      </div>

      {kind === 'smart' && (
        <div className="rules">
          <label className="check-row"><input type="checkbox" checked={rules.fav} onChange={(e) => setRule({ fav: e.target.checked })} /><span>Seulement les favoris</span></label>
          <label className="check-row"><input type="checkbox" checked={rules.unheard} onChange={(e) => setRule({ unheard: e.target.checked })} /><span>Jamais écoutés</span></label>
          <label className="check-row"><input type="checkbox" checked={rules.hidden === false} onChange={(e) => setRule({ hidden: e.target.checked ? false : undefined })} /><span>Sans les titres masqués</span></label>
          <div className="field">
            <label htmlFor="rule-genre">Genre contient</label>
            <input id="rule-genre" className="input" value={rules.genre} onChange={(e) => setRule({ genre: e.target.value })} placeholder="Jazz, rock…" />
          </div>
          <span className="field-label">Tags (tous requis)</span>
          <div className="chips">
            {allTags.map((t) => (
              <button key={t} type="button" className={`chip is-tag${rules.tags.includes(t) ? ' is-on' : ''}`} aria-pressed={rules.tags.includes(t)} onClick={() => setRule({ tags: toggleIn(rules.tags, t) })}>
                #{t}
              </button>
            ))}
          </div>
          <span className="field-label">Humeurs (au moins une)</span>
          <div className="chips">
            {moods.map((m) => (
              <button key={m.id} type="button" className={`chip${rules.moods.includes(m.id) ? ' is-on' : ''}`} onClick={() => setRule({ moods: toggleIn(rules.moods, m.id) })}>
                {m.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {kind === 'random' && !playlist && (
        <div className="field">
          <label htmlFor="rand-n">Nombre de titres au hasard · {randomCount}</label>
          <input id="rand-n" type="range" min="5" max="60" step="5" value={randomCount} onChange={(e) => setRandomCount(Number(e.target.value))} />
        </div>
      )}

      <div className="field">
        <span className="field-label">Couleur</span>
        <Swatches value={color} onChange={setColor} />
      </div>
      <div className="field">
        <span className="field-label">Icône</span>
        <IconPicker value={icon} onChange={setIcon} color={color} />
      </div>
      {playlist && (
        <button type="button" className="btn btn--ghost btn--block" onClick={() => onOpenImagePicker(playlist.id)}>
          <Glyph name="image" size={18} /> Choisir la pochette dans la banque
        </button>
      )}
    </Sheet>
  );
}

export function MoodSheet({ mood, onClose, onSave, onDelete }) {
  const [label, setLabel] = useState(mood?.label ?? '');
  const [color, setColor] = useState(mood?.color ?? PALETTE[2]);
  const [icon, setIcon] = useState(mood?.icon ?? 'sparkle');
  return (
    <Sheet
      title={mood ? 'Modifier l’humeur' : 'Nouvelle humeur'}
      onClose={onClose}
      footer={
        <>
          {mood ? (
            <button type="button" className="btn btn--dark" onClick={onDelete}>
              <Glyph name="trash" size={18} /> Supprimer
            </button>
          ) : (
            <span />
          )}
          <button type="button" className="btn btn--lime" disabled={!label.trim()} onClick={() => onSave({ label: label.trim(), color, icon })}>
            Enregistrer
          </button>
        </>
      }
    >
      <div className="folder-preview" style={{ '--c': color }}>
        <span className="folder-icon">
          <Glyph name={icon} size={30} />
        </span>
        <strong>{label.trim() || 'Mon humeur'}</strong>
      </div>
      <div className="field">
        <label htmlFor="mo-label">Nom de l’humeur</label>
        <input id="mo-label" className="input" value={label} maxLength={24} placeholder="Ex. Pluie sur la fenêtre" onChange={(e) => setLabel(e.target.value)} />
      </div>
      <div className="field">
        <span className="field-label">Couleur</span>
        <Swatches value={color} onChange={setColor} />
      </div>
      <div className="field">
        <span className="field-label">Icône</span>
        <IconPicker value={icon} onChange={setIcon} color={color} />
      </div>
    </Sheet>
  );
}

export function TrackSheet({ track, folders, moods, genres, allTags, coverUrl, onClose, onSave, onToggleFolder, onOpenImagePicker, onOpenLyrics, onRemoveImage, onToggleHidden, onDelete }) {
  const [title, setTitle] = useState(track.title);
  const [artists, setArtists] = useState(track.artists);
  const [album, setAlbum] = useState(track.album ?? '');
  const [genre, setGenre] = useState(track.genre ?? '');
  const [tags, setTags] = useState(track.tags ?? []);
  const [tagDraft, setTagDraft] = useState('');
  const [mds, setMds] = useState(track.moods);

  const toggleMood = (id) => setMds((l) => (l.includes(id) ? l.filter((x) => x !== id) : [...l, id]));

  const addTag = (raw) => {
    const t = raw.replace(/^#/, '').trim().toLowerCase();
    if (t && !tags.includes(t)) setTags([...tags, t]);
    setTagDraft('');
  };

  const suggestions = (allTags ?? []).filter((t) => !tags.includes(t) && t.startsWith(tagDraft.replace(/^#/, '').toLowerCase()) && tagDraft).slice(0, 6);

  return (
    <Sheet
      title="Infos du titre"
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn--dark" onClick={onDelete}>
            <Glyph name="trash" size={18} /> Retirer
          </button>
          <button
            type="button"
            className="btn btn--lime"
            onClick={() =>
              onSave({
                title: title.trim() || track.title,
                artists: artists.trim() || 'Artiste inconnu',
                album: album.trim(),
                genre: genre.trim(),
                tags,
                moods: mds,
              })
            }
          >
            Enregistrer
          </button>
        </>
      }
    >
      <div className="track-edit-head">
        <Cover track={track} url={coverUrl} size="lg" />
        <div className="cover-actions">
          <button type="button" className="btn btn--ghost btn--sm" onClick={onOpenImagePicker}>
            <Glyph name="image" size={16} /> Pochette
          </button>
          {track.imageId && (
            <button type="button" className="link-btn" onClick={onRemoveImage}>
              Retirer l’image
            </button>
          )}
          <button type="button" className="link-btn" onClick={onToggleHidden}>
            {track.hidden ? 'Ré-afficher ce titre' : 'Masquer ce titre (sans le supprimer)'}
          </button>
          <button type="button" className="link-btn" onClick={onOpenLyrics}>
            Paroles et synchronisation
          </button>
        </div>
      </div>

      <div className="field">
        <label htmlFor="tr-title">Titre</label>
        <input id="tr-title" className="input" value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} />
      </div>
      <div className="field">
        <label htmlFor="tr-artists">Artiste ou artistes</label>
        <input id="tr-artists" className="input" value={artists} placeholder="Ex. Daft Punk, Nile Rodgers" onChange={(e) => setArtists(e.target.value)} />
      </div>
      <div className="field-row">
        <div className="field">
          <label htmlFor="tr-album">Album</label>
          <input id="tr-album" className="input" value={album} onChange={(e) => setAlbum(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="tr-genre">Genre</label>
          <input id="tr-genre" className="input" list="genre-list" value={genre} placeholder="Jazz, rock…" onChange={(e) => setGenre(e.target.value)} />
          <datalist id="genre-list">
            {(genres ?? []).map((g) => (
              <option key={g} value={g} />
            ))}
          </datalist>
        </div>
      </div>

      <div className="field">
        <span className="field-label">Tags</span>
        <div className="tag-input">
          {tags.map((t) => (
            <span key={t} className="tag is-tag">
              #{t}
              <button type="button" onClick={() => setTags(tags.filter((x) => x !== t))} aria-label={`Retirer ${t}`}>
                ×
              </button>
            </span>
          ))}
          <input
            className="tag-draft"
            value={tagDraft}
            placeholder={tags.length ? 'Ajouter…' : 'Ex. #révisions #soirée'}
            onChange={(e) => setTagDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ',') {
                e.preventDefault();
                if (tagDraft.trim()) addTag(tagDraft);
              } else if (e.key === 'Backspace' && !tagDraft && tags.length) {
                setTags(tags.slice(0, -1));
              }
            }}
            aria-label="Ajouter un tag"
          />
        </div>
        {suggestions.length > 0 && (
          <div className="chips">
            {suggestions.map((s) => (
              <button key={s} type="button" className="chip is-tag" onClick={() => addTag(s)}>
                #{s}
              </button>
            ))}
          </div>
        )}
        <small className="hint">Entrée pour valider. Les tags servent à retrouver le titre dans la recherche : #tag.</small>
      </div>

      <div className="field">
        <span className="field-label">Humeurs</span>
        <div className="chips">
          {moods.map((m) => (
            <button key={m.id} type="button" className={`chip${mds.includes(m.id) ? ' is-on' : ''}`} style={{ '--c': m.color }} aria-pressed={mds.includes(m.id)} onClick={() => toggleMood(m.id)}>
              <Glyph name={m.icon} size={16} />
              {m.label}
            </button>
          ))}
        </div>
      </div>

      <div className="field">
        <span className="field-label">Dossiers</span>
        {folders.length ? (
          <div className="chips">
            {folders.map((f) => {
              const on = f.trackIds.includes(track.id);
              const crumb = pathOf(folders, f.id).map((p) => p.name).join(' / ');
              return (
                <button key={f.id} type="button" className={`chip${on ? ' is-on' : ''}`} style={{ '--c': f.color }} aria-pressed={on} title={crumb} onClick={() => onToggleFolder(f.id)}>
                  <Glyph name={f.icon} size={16} />
                  {f.name}
                </button>
              );
            })}
          </div>
        ) : (
          <small className="hint">Crée un dossier pour y ranger ce titre.</small>
        )}
      </div>
    </Sheet>
  );
}

export function PickSheet({ title, tracks, selected, onToggle, onClose }) {
  const [q, setQ] = useState('');
  const s = q.trim().toLowerCase();
  const list = tracks.filter((t) => `${t.title} ${t.artists} ${t.album ?? ''}`.toLowerCase().includes(s));
  return (
    <Sheet title={title} onClose={onClose}>
      <label className="search search--block">
        <Glyph name="search" size={18} />
        <input type="search" placeholder="Rechercher" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Rechercher un titre" />
      </label>
      {tracks.length === 0 ? (
        <p className="hint">Aucun titre pour l’instant. Importe-en depuis « + Ajouter ».</p>
      ) : (
        <ul className="pick-list">
          {list.map((t) => {
            const on = selected.includes(t.id);
            return (
              <li key={t.id}>
                <button type="button" className={`pick${on ? ' is-on' : ''}`} aria-pressed={on} onClick={() => onToggle(t.id)}>
                  <Cover track={t} size="sm" />
                  <span className="pick-text">
                    <strong>{t.title}</strong>
                    <small>{t.type === 'video' ? 'Vidéo' : t.artists}</small>
                  </span>
                  <span className="pick-check">{on && <Glyph name="check" size={18} />}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </Sheet>
  );
}

export function ImagePickerSheet({ images, folders, imgUrl, onClose, onPick, onImport }) {
  const fileRef = useRef(null);
  const label = (img) => {
    if (!img.parentId) return 'Racine';
    return pathOf(folders, img.parentId)
      .map((p) => p.name)
      .join(' / ');
  };
  return (
    <Sheet
      title="Pochette"
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn--ghost" onClick={() => onPick(null)}>
            Sans pochette
          </button>
          <button type="button" className="btn btn--lime" onClick={() => fileRef.current?.click()}>
            <Glyph name="upload" size={18} /> Importer
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = '';
              if (f) onImport(f);
            }}
          />
        </>
      }
    >
      {images.length === 0 ? (
        <p className="hint">La banque est vide. Importe une image : elle sera recadrée en carré.</p>
      ) : (
        <div className="img-picker">
          {images.map((im) => (
            <button key={im.id} type="button" className="img-pick" onClick={() => onPick(im.id)} aria-label={im.name}>
              <span className="img-square">{imgUrl(im.id) ? <img src={imgUrl(im.id)} alt="" loading="lazy" /> : <Glyph name="image" size={24} />}</span>
              <span className="img-pick-name truncate">{im.name}</span>
              <small className="truncate">{label(im)}</small>
            </button>
          ))}
        </div>
      )}
    </Sheet>
  );
}

// Recadrage carré : cadre toujours carré, taille et position réglables.
export function CropSheet({ file, onClose, onConfirm }) {
  const [src, setSrc] = useState(null);
  const [dims, setDims] = useState(null); // { w, h }
  const [side, setSide] = useState(0);
  const [center, setCenter] = useState({ x: 0, y: 0 });
  const [busy, setBusy] = useState(false);
  const drag = useRef(null);
  const V = Math.min((typeof window !== 'undefined' ? window.innerWidth : 360) - 72, 340);

  useEffect(() => {
    const url = URL.createObjectURL(file);
    setSrc(url);
    const img = new Image();
    img.onload = () => {
      const s = Math.min(img.naturalWidth, img.naturalHeight);
      setDims({ w: img.naturalWidth, h: img.naturalHeight });
      setSide(s);
      setCenter({ x: img.naturalWidth / 2, y: img.naturalHeight / 2 });
    };
    img.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file]);

  if (!dims) return <Sheet title="Recadrer" onClose={onClose}><p className="hint">Chargement…</p></Sheet>;

  const clamp = (cx, cy, s) => ({
    x: Math.max(s / 2, Math.min(dims.w - s / 2, cx)),
    y: Math.max(s / 2, Math.min(dims.h - s / 2, cy)),
  });
  const k = V / side;
  const minSide = Math.max(40, Math.round(Math.min(dims.w, dims.h) * 0.2));
  const maxSide = Math.min(dims.w, dims.h);

  const changeSide = (s) => {
    setSide(s);
    setCenter((c) => clamp(c.x, c.y, s));
  };

  const onDown = (e) => {
    e.currentTarget.setPointerCapture?.(e.pointerId);
    drag.current = { x: e.clientX, y: e.clientY, c: center };
  };
  const onMove = (e) => {
    const d = drag.current;
    if (!d) return;
    const nx = d.c.x - (e.clientX - d.x) / k;
    const ny = d.c.y - (e.clientY - d.y) / k;
    setCenter(clamp(nx, ny, side));
  };
  const onUp = () => {
    drag.current = null;
  };

  const confirm = async () => {
    setBusy(true);
    const img = new Image();
    img.src = src;
    await img.decode();
    const out = document.createElement('canvas');
    out.width = 512;
    out.height = 512;
    const ctx = out.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, center.x - side / 2, center.y - side / 2, side, side, 0, 0, 512, 512);
    out.toBlob(
      (blob) => {
        setBusy(false);
        if (blob) onConfirm(blob, file.name.replace(/\.[^.]+$/, '') || 'Image');
      },
      'image/jpeg',
      0.9
    );
  };

  const scaleW = dims.w * k;
  const scaleH = dims.h * k;

  return (
    <Sheet
      title="Recadrer en carré"
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn--ghost" onClick={onClose}>
            Annuler
          </button>
          <button type="button" className="btn btn--lime" onClick={confirm} disabled={busy}>
            {busy ? '…' : 'Enregistrer'}
          </button>
        </>
      }
    >
      <div className="crop-wrap">
        <div className="crop-frame" style={{ width: V, height: V }} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
          <img
            src={src}
            alt=""
            draggable={false}
            style={{ width: scaleW, height: scaleH, transform: `translate3d(${V / 2 - center.x * k}px, ${V / 2 - center.y * k}px, 0)` }}
          />
          <span className="crop-grid" aria-hidden="true" />
        </div>
      </div>
      <div className="field">
        <label htmlFor="crop-size">Taille du cadre · {Math.round((side / maxSide) * 100)} %</label>
        <input id="crop-size" type="range" min={minSide} max={maxSide} step="1" value={side} onChange={(e) => changeSide(Number(e.target.value))} />
        <small className="hint">Fais glisser l’image pour la centrer. Le cadre reste toujours carré. Sortie : 512 × 512.</small>
      </div>
    </Sheet>
  );
}

export function LyricsSheet({ track, isCurrent, time, onClose, onSave }) {
  const [lines, setLines] = useState(() => (track.lyrics?.lines ?? []).map((l) => ({ t: l.t ?? null, text: l.text })));
  const [paste, setPaste] = useState('');

  const stampNext = () => {
    const i = lines.findIndex((l) => l.t == null);
    if (i < 0) return;
    setLines(lines.map((l, k) => (k === i ? { ...l, t: Math.round(time * 10) / 10 } : l)));
  };
  const update = (i, patch) => setLines(lines.map((l, k) => (k === i ? { ...l, ...patch } : l)));
  const remove = (i) => setLines(lines.filter((_, k) => k !== i));
  const move = (i, d) => {
    const j = i + d;
    if (j < 0 || j >= lines.length) return;
    const copy = [...lines];
    [copy[i], copy[j]] = [copy[j], copy[i]];
    setLines(copy);
  };

  const synced = lines.filter((l) => l.t != null).length;

  return (
    <Sheet
      title="Paroles"
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn--dark" onClick={() => onSave(null)}>
            Retirer
          </button>
          <button
            type="button"
            className="btn btn--lime"
            onClick={() => onSave(lines.length ? { lines: lines.map((l) => ({ t: l.t, text: l.text })) } : null)}
          >
            Enregistrer
          </button>
        </>
      }
    >
      {lines.length === 0 ? (
        <div className="field">
          <label htmlFor="ly-paste">Colle les paroles, une ligne par ligne</label>
          <textarea id="ly-paste" className="input textarea" rows={7} value={paste} onChange={(e) => setPaste(e.target.value)} />
          <button
            type="button"
            className="btn btn--sky btn--block"
            disabled={!paste.trim()}
            onClick={() => setLines(paste.split('\n').map((text) => ({ t: null, text: text.trimEnd() })))}
          >
            Créer les lignes
          </button>
        </div>
      ) : (
        <>
          <div className="lyrics-status">
            <span>
              {synced}/{lines.length} lignes calées
            </span>
            {isCurrent ? (
              <span className="live-dot">En lecture · {formatTime(time)}</span>
            ) : (
              <span className="hint">Lance le titre pour caler les lignes sur la musique.</span>
            )}
          </div>
          <div className="lyrics-actions">
            <button type="button" className="btn btn--sun btn--sm" disabled={!isCurrent || synced === lines.length} onClick={stampNext}>
              <Glyph name="sparkle" size={16} /> Caler la suivante
            </button>
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => setLines(lines.map((l) => ({ ...l, t: null })))}>
              Effacer les temps
            </button>
          </div>
          <ol className="lyrics-edit">
            {lines.map((l, i) => (
              <li key={i} className={l.t != null ? 'is-timed' : ''}>
                <input type="number" step="0.1" min="0" className="input time-in" value={l.t ?? ''} placeholder="—" onChange={(e) => update(i, { t: e.target.value === '' ? null : Number(e.target.value) })} aria-label={`Temps de la ligne ${i + 1}`} />
                <button type="button" className="ico-btn sm" disabled={!isCurrent} onClick={() => update(i, { t: Math.round(time * 10) / 10 })} aria-label="Caler à la position actuelle">
                  <Glyph name="clock" size={15} />
                </button>
                <input className="input line-in" value={l.text} onChange={(e) => update(i, { text: e.target.value })} aria-label={`Ligne ${i + 1}`} />
                <div className="lyrics-row-btns">
                  <button type="button" className="ico-btn sm" onClick={() => move(i, -1)} aria-label="Monter la ligne">
                    <Glyph name="up" size={14} />
                  </button>
                  <button type="button" className="ico-btn sm" onClick={() => move(i, 1)} aria-label="Descendre la ligne">
                    <Glyph name="down" size={14} />
                  </button>
                  <button type="button" className="ico-btn sm" onClick={() => remove(i)} aria-label="Supprimer la ligne">
                    <Glyph name="close" size={14} />
                  </button>
                </div>
              </li>
            ))}
          </ol>
          <button type="button" className="btn btn--ghost btn--sm sub-add" onClick={() => setLines([...lines, { t: null, text: '' }])}>
            <Glyph name="plus" size={16} /> Ajouter une ligne
          </button>
        </>
      )}
    </Sheet>
  );
}

export { Cover };
