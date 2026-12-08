import { PHOTOS } from '../../shared/photos.js';

export const photoSrc = (id, size = 640) => `/photos/${id}-${size}.jpg`;
export const heroSrc = (id) => `/photos/${id}-hero.jpg`;

// Photos taken in a real setting (not on a plain background) are shown as they are, without the tint blend.
const SCENES = new Set(PHOTOS.filter((p) => p.mode === 'scene').map((p) => String(p.id)));
export const isScene = (id) => SCENES.has(String(id));
