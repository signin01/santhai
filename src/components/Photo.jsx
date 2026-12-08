import { useState } from 'react';
import { isScene, photoSrc } from '../lib/photos.js';

// A product photograph. If the file is missing (for example before the photos have downloaded) a quiet grey block shows instead.
export default function Photo({ id, alt = '', size = 640, sizes = '(min-width: 900px) 25vw, 50vw', className, eager = false, ...rest }) {
  const [failed, setFailed] = useState(false);
  if (!id || failed) {
    return (
      <div className={`photo-missing ${className ?? ''}`} role="img" aria-label={alt}>
        <span aria-hidden="true">{alt.slice(0, 1)}</span>
      </div>
    );
  }
  return (
    <img
      className={className}
      src={photoSrc(id, size)}
      srcSet={`${photoSrc(id, 640)} 640w, ${photoSrc(id, 1200)} 1200w`}
      sizes={sizes}
      alt={alt}
      data-scene={isScene(id) ? '' : undefined}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      onError={() => setFailed(true)}
      {...rest}
    />
  );
}
