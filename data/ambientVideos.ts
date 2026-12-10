export interface AmbientVideoEntry {
  /** Public path to the muted looping H.264 MP4 clip under public/videos/ */
  src: string;
  /** Matching high-res static photo used as poster & reduced-motion fallback */
  poster: string;
}

/**
 * Curated Flow (Veo) ambient live-photo clips for flagship railway routes.
 * Mapped by routeId (matches data/route_details.json keys).
 */
export const ROUTE_AMBIENT_VIDEOS: Record<string, AmbientVideoEntry> = {
  'tokaido-shinkansen': {
    src: '/videos/routes/tokaido-shinkansen.mp4',
    poster: '/photo/tokaido-shinkansen_2.jpg',
  },
};

/**
 * Curated Flow (Veo) cinemagraph ambient clips for flagship attractions.
 * Mapped by attraction id (matches data/attractions.json ids).
 */
export const ATTRACTION_AMBIENT_VIDEOS: Record<string, AmbientVideoEntry> = {
  'itsukushima-shrine': {
    src: '/videos/attractions/itsukushima-shrine.mp4',
    poster: '/images/attractions/itsukushima-shrine_1.jpg',
  },
};
