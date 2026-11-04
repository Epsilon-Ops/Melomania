import { Fragment, useRef, useState } from 'react';
import { isImageFile, pathOf } from '../lib/core.js';
import { Empty, Glyph, PageHeader } from './ui.jsx';

export default function ImagesPage({ ctx, folderId }) {
  const fileRef = useRef(null);
  const [newName, setNewName] = useState(null);
  const folder = folderId ? ctx.imageFolders.find((f) => f.id === folderId) : null;
  const subs = ctx.imageFolders.filter((f) => (f.parentId ?? null) === (folderId ?? null));
  const imgs = ctx.images.filter((i) => (i.parentId ?? null) === (folderId ?? null));
  const path = pathOf(ctx.imageFolders, folderId);

  const onPick = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file && isImageFile(file)) ctx.openSheet({ type: 'crop', file, target: {}, parentId: folderId ?? null });
  };

  return (
    <div className="page">
      <nav className="crumbs" aria-label="Chemin de la banque">
        <button type="button" className="crumb" onClick={() => ctx.go({ name: 'images' })}>
          Banque d’images
        </button>
        {path.map((p) => (
          <Fragment key={p.id}>
            <span className="crumb-sep" aria-hidden="true">
              /
            </span>
            <button type="button" className="crumb" aria-current={p.id === folderId ? 'page' : undefined} onClick={() => ctx.go({ name: 'images', id: p.id })}>
              {p.name}
            </button>
          </Fragment>
        ))}
      </nav>

      <PageHeader
        title={folder ? folder.name : 'Banque d’images'}
        subtitle="Des images locales à mettre en pochette, en carré. Elles restent sur ton appareil."
        onBack={folder ? () => ctx.go({ name: 'images', id: folder.parentId ?? null }) : undefined}
        actions={
          <>
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => setNewName('')}>
              <Glyph name="folder" size={16} /> Dossier
            </button>
            <button type="button" className="btn btn--lime btn--sm" onClick={() => fileRef.current?.click()}>
              <Glyph name="upload" size={16} /> Image
            </button>
            <input ref={fileRef} type="file" accept="image/*" hidden onChange={onPick} />
          </>
        }
      />

      {newName !== null && (
        <form
          className="inline-form"
          onSubmit={(e) => {
            e.preventDefault();
            if (!newName.trim()) return;
            ctx.upsertImageFolder({ name: newName.trim(), parentId: folderId ?? null });
            setNewName(null);
          }}
        >
          <input className="input" autoFocus value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Nom du dossier d’images" maxLength={30} aria-label="Nom du dossier" />
          <button type="submit" className="btn btn--lime btn--sm" disabled={!newName.trim()}>
            Créer
          </button>
          <button type="button" className="btn btn--ghost btn--sm" onClick={() => setNewName(null)}>
            Annuler
          </button>
        </form>
      )}

      {subs.length > 0 && (
        <div className="img-folders">
          {subs.map((f) => {
            const count = ctx.images.filter((i) => i.parentId === f.id).length;
            return (
              <div key={f.id} className="img-folder">
                <button type="button" className="img-folder-open" onClick={() => ctx.go({ name: 'images', id: f.id })}>
                  <Glyph name="folder" size={22} />
                  <span>
                    <strong>{f.name}</strong>
                    <small>{count} image{count > 1 ? 's' : ''}</small>
                  </span>
                </button>
                <button
                  type="button"
                  className="ico-btn sm"
                  onClick={() => window.confirm(`Supprimer « ${f.name} » et ses images ?`) && ctx.removeImageFolder(f.id)}
                  aria-label={`Supprimer ${f.name}`}
                >
                  <Glyph name="trash" size={15} />
                </button>
              </div>
            );
          })}
        </div>
      )}

      {imgs.length ? (
        <div className="img-grid">
          {imgs.map((im) => {
            const url = ctx.imgUrl(im.id);
            const used = ctx.tracks.filter((t) => t.imageId === im.id).length;
            return (
              <figure key={im.id} className="img-tile">
                <span className="img-square">{url ? <img src={url} alt={im.name} loading="lazy" /> : <Glyph name="image" size={32} />}</span>
                <figcaption>
                  <span className="truncate">{im.name}</span>
                  <small>{used ? `utilisée ×${used}` : 'libre'}</small>
                </figcaption>
                <button
                  type="button"
                  className="img-del"
                  onClick={() => window.confirm('Supprimer cette image ? Les titres qui l’utilisent perdront leur pochette.') && ctx.removeImage(im.id)}
                  aria-label={`Supprimer ${im.name}`}
                >
                  <Glyph name="trash" size={15} />
                </button>
              </figure>
            );
          })}
        </div>
      ) : (
        subs.length === 0 && <Empty title="Banque vide" text="Importe une image : tu la recadres en carré, elle devient utilisable pour n’importe quel titre." />
      )}
    </div>
  );
}
