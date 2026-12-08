import { useEffect, useRef, useState } from 'react';
import { TLink } from '../components/Nav.jsx';
import Photo from '../components/Photo.jsx';
import { useReveals, MaskTitle } from '../components/Reveals.jsx';
import { PHOTOS, photoById, photoPage, siteOf, unsplashPage } from '../../shared/photos.js';
import { usePageTitle } from '../lib/title.js';

const SITES = [
  { key: 'pexels', name: 'Pexels' },
  { key: 'unsplash', name: 'Unsplash' },
];

// Every backup photo, once. They are only used when a main photo cannot be downloaded.
const BACKUPS = [...new Set(PHOTOS.flatMap((p) => p.backups ?? []))];

// The image script writes public/photos/backups-used.json when it had to use a backup photo.
// If there is no such file the request simply fails quietly and every main photo is credited as usual.
function useReplacedPhotos() {
  const [replaced, setReplaced] = useState({});
  useEffect(() => {
    let live = true;
    fetch('/photos/backups-used.json')
      .then((res) => (res.ok ? res.json() : {}))
      .then((data) => {
        if (!live || !data || typeof data !== 'object' || Array.isArray(data)) return;
        setReplaced(Object.fromEntries(Object.entries(data).filter(([id, backup]) => photoById[id] && /^[\w-]{11}$/.test(backup))));
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []);
  return replaced;
}

export default function Credits() {
  usePageTitle('Photo credits');
  const root = useRef(null);
  const replaced = useReplacedPhotos();
  useReveals(root, []);
  return (
    <div className="page wrap credits" ref={root}>
      <MaskTitle as="h1" className="page-title display">
        <span>Photo credits</span>
      </MaskTitle>
      <div className="credits-intro">
        <p>
          Every photograph in Santhai is a real photograph from{' '}
          <a href="https://www.pexels.com" target="_blank" rel="noreferrer">
            Pexels
          </a>{' '}
          or{' '}
          <a href="https://unsplash.com" target="_blank" rel="noreferrer">
            Unsplash
          </a>
          , used under the{' '}
          <a href="https://www.pexels.com/license/" target="_blank" rel="noreferrer">
            Pexels licence
          </a>{' '}
          and the{' '}
          <a href="https://unsplash.com/license" target="_blank" rel="noreferrer">
            Unsplash licence
          </a>
          . Thank you to every photographer below. Tap a photo to see the original.
        </p>
        <p className="muted">
          Santhai is a demo store. Prices, discounts, ratings and stock are made up, no real payment is taken, and no order is shipped. Each product is named after what its photograph shows: where the
          photographer's title or description names a brand and model we use it, and otherwise the product has a plain name and the brand "Generic". Brand names are used only to describe the item in the
          picture, and the brands have no connection with this store. A photo may show a slightly different model from the one named.
        </p>
      </div>
      {SITES.map((site) => {
        const photos = PHOTOS.filter((p) => siteOf(p) === site.key);
        return (
          <section key={site.key} className="credit-site" aria-labelledby={`credits-${site.key}`}>
            <h2 id={`credits-${site.key}`}>{site.name}</h2>
            <p className="muted">{photos.length} photos</p>
            <ul className="credit-grid">
              {photos.map((p) => {
                const swapped = replaced[p.id];
                return (
                  <li key={p.id} data-reveal>
                    <a href={swapped ? unsplashPage(swapped) : photoPage(p)} target="_blank" rel="noreferrer" className="credit-photo">
                      <Photo id={p.id} alt={swapped ? 'Backup photo from Unsplash' : `Photo by ${p.by}`} size={640} sizes="(min-width: 900px) 16vw, 33vw" />
                    </a>
                    <p>
                      {swapped ? (
                        <>
                          Backup photo on <strong>Unsplash</strong>
                        </>
                      ) : (
                        <>
                          Photo by <strong>{p.by}</strong>
                        </>
                      )}
                    </p>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
      {BACKUPS.length > 0 && (
        <details className="credit-backups">
          <summary>Backup photos ({BACKUPS.length})</summary>
          <p className="muted">
            These Unsplash photos are only used when a main photo above cannot be downloaded. Each link opens the photo's page, which names its photographer.
          </p>
          <ul>
            {BACKUPS.map((id) => (
              <li key={id}>
                <a href={unsplashPage(id)} target="_blank" rel="noreferrer">
                  {id}
                </a>
              </li>
            ))}
          </ul>
        </details>
      )}
      <p className="fine credits-foot">
        The type is Archivo, by Omnibus-Type, under the SIL Open Font Licence. <TLink to="/shop">Back to the shop</TLink>
      </p>
    </div>
  );
}
