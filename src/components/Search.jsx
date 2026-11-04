import { useMemo, useState } from 'react';
import { matchTrack, parseQuery, uniqSorted } from '../lib/core.js';
import { Empty, Glyph, PageHeader } from './ui.jsx';
import { TrackRows } from './Library.jsx';

const HINTS = ['#rock', '@daft', 'genre:jazz', 'album:', 'soleil'];

export default function SearchPage({ ctx, initialQuery = '' }) {
  const [q, setQ] = useState(initialQuery);

  const tokens = useMemo(() => parseQuery(q), [q]);
  const results = useMemo(() => {
    if (!tokens.length) return [];
    return ctx.tracks.filter((t) => (ctx.showHidden || !t.hidden) && matchTrack(t, tokens));
  }, [ctx.tracks, tokens]);

  // Artistes et tags proposés pour affiner la recherche.
  const artists = useMemo(
    () => uniqSorted(ctx.tracks.flatMap((t) => t.artists.split(/,|&| feat\.? /i))).slice(0, 24),
    [ctx.tracks]
  );
  const tags = useMemo(() => uniqSorted(ctx.tracks.flatMap((t) => t.tags ?? [])).slice(0, 24), [ctx.tracks]);

  const addToken = (tok) => setQ((v) => (v.trim() ? `${v.trim()} ${tok}` : tok));
  const playable = results.filter((t) => t.type !== 'video');

  return (
    <div className="page">
      <PageHeader title="Recherche" subtitle="Tape un mot, un #tag, un @artiste, ou genre:, album:." />

      <label className="search search--big">
        <Glyph name="search" size={22} />
        <input
          type="search"
          autoFocus
          value={q}
          placeholder="Titre, artiste, #tag, genre:jazz…"
          onChange={(e) => setQ(e.target.value)}
          aria-label="Rechercher une musique"
        />
        {q && (
          <button type="button" className="ico-btn sm" onClick={() => setQ('')} aria-label="Effacer">
            <Glyph name="close" size={16} />
          </button>
        )}
      </label>

      {!tokens.length && (
        <>
          <div className="search-hints">
            {HINTS.map((h) => (
              <button key={h} type="button" className="chip" onClick={() => addToken(h)}>
                {h}
              </button>
            ))}
          </div>
          {tags.length > 0 && (
            <section className="section">
              <div className="section-head">
                <h2 className="h-small">Tags</h2>
              </div>
              <div className="chips chips--scroll">
                {tags.map((t) => (
                  <button key={t} type="button" className="chip is-tag" onClick={() => addToken(`#${t}`)}>
                    #{t}
                  </button>
                ))}
              </div>
            </section>
          )}
          {artists.length > 0 && (
            <section className="section">
              <div className="section-head">
                <h2 className="h-small">Artistes</h2>
              </div>
              <div className="chips chips--scroll">
                {artists.map((a) => (
                  <button key={a} type="button" className="chip" onClick={() => addToken(`@${a.split(' ')[0]}`)}>
                    {a}
                  </button>
                ))}
              </div>
            </section>
          )}
        </>
      )}

      {tokens.length > 0 &&
        (results.length ? (
          <section className="section">
            <div className="section-head">
              <h2 className="h-small">
                {results.length} résultat{results.length > 1 ? 's' : ''}
              </h2>
            </div>
            <TrackRows list={results} ctx={ctx} playIds={playable.map((t) => t.id)} />
          </section>
        ) : (
          <Empty title="Rien trouvé" text="Essaie un autre mot, ou retire un filtre." mascot={false} small />
        ))}
    </div>
  );
}
