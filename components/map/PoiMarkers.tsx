'use client';

import { memo } from 'react';
import { Marker } from 'react-map-gl/mapbox';
import { MapPin } from 'lucide-react';
import SafeImage from '@/components/SafeImage';
import type { Attraction, Season } from '@/hooks/useMapState';
import { formatDurationCompact, type AttractionReachability } from '@/lib/chronotrainsMeta';
import {
  getAttractionCover,
  getLandmarkBadgeSeason,
  SEASON_THEME_CONFIG,
  splitLandmarkName,
} from '@/lib/landmarks';

interface PoiMarkersProps {
  pois: Attraction[];
  activeSeason: Season;
  zoomLevel: number;
  selectedId?: string;
  onSelect: (poi: Attraction) => void;
  reachabilityMap?: ReadonlyMap<string, AttractionReachability> | null;
  reachabilityMaxMinutes?: number | null;
}

function PoiMarkers({
  pois,
  activeSeason,
  zoomLevel,
  selectedId,
  onSelect,
  reachabilityMap,
  reachabilityMaxMinutes,
}: PoiMarkersProps) {
  const showAllLabels = zoomLevel >= 7.2;

  return pois.map((poi) => {
    const isSelected = selectedId === poi.id;
    const badgeSeason = getLandmarkBadgeSeason(poi.season_tags, activeSeason);
    const theme = SEASON_THEME_CONFIG[badgeSeason];
    const { title } = splitLandmarkName(poi.name);
    const reach = reachabilityMap?.get(poi.id);
    const reachOutOfBudget =
      !!reachabilityMap &&
      (reach?.minutes == null ||
        (reachabilityMaxMinutes != null && reach.minutes > reachabilityMaxMinutes));

    return (
      <Marker
        key={poi.id}
        longitude={poi.lng}
        latitude={poi.lat}
        anchor="center"
        style={{ zIndex: isSelected ? 25 : 5 }}
        onClick={(e) => {
          e.originalEvent.stopPropagation();
          onSelect(poi);
        }}
      >
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onSelect(poi);
          }}
          aria-label={title}
          className={`group relative flex items-center justify-center cursor-pointer focus:outline-none transition-[opacity,filter,transform] duration-200 ${
            reachOutOfBudget && !isSelected ? 'opacity-25 grayscale scale-90' : ''
          }`}
        >
          {/* Circular photo medallion */}
          <span
            className={`relative block w-9 h-9 rounded-full overflow-hidden border-2 border-paper bg-wash transition-[transform,box-shadow] duration-200 ease-[var(--ease-out)] ${
              isSelected
                ? 'scale-[1.22] shadow-[0_6px_18px_rgb(31_30_29/0.35)]'
                : 'shadow-[0_3px_10px_rgb(31_30_29/0.24)] [@media(hover:hover)]:group-hover:scale-110'
            }`}
            style={{
              boxShadow: isSelected
                ? `0 0 0 2.5px ${theme.accent}, 0 8px 20px rgb(31 30 29 / 0.34)`
                : `0 0 0 1px ${theme.accent}55, 0 3px 10px rgb(31 30 29 / 0.24)`,
            }}
          >
            <SafeImage
              src={getAttractionCover(poi)}
              alt={title}
              loading="lazy"
              fetchPriority="low"
              className="w-full h-full object-cover"
              fallback={
                <span className="w-full h-full flex items-center justify-center text-muted">
                  <MapPin size={15} />
                </span>
              }
            />
          </span>

          {/* Traditional seasonal hanko pip (春 / 夏 / 秋 / 冬) */}
          <span
            aria-hidden="true"
            className={`absolute -bottom-0.5 -right-0.5 w-[15px] h-[15px] rounded-full border border-paper flex items-center justify-center text-[8.5px] leading-none font-serif font-bold text-white shadow-sm transition-transform duration-200 ${
              isSelected
                ? 'scale-110'
                : '[@media(hover:hover)]:group-hover:scale-110'
            }`}
            style={{ backgroundColor: theme.accent }}
          >
            {theme.sealChar}
          </span>

          {/* Crisp washi pill label (shown when selected, hovered, or zoomed into region) */}
          <span
            className={`pointer-events-none absolute top-full mt-1.5 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full text-[11px] font-medium whitespace-nowrap border shadow-sm transition-[opacity,transform] duration-150 ${
              isSelected
                ? 'opacity-100 translate-y-0 text-white border-transparent'
                : showAllLabels
                  ? 'opacity-100 translate-y-0 bg-paper/95 border-line text-ink backdrop-blur-sm'
                  : 'opacity-0 -translate-y-0.5 bg-paper/95 border-line text-ink backdrop-blur-sm [@media(hover:hover)]:group-hover:opacity-100 [@media(hover:hover)]:group-hover:translate-y-0'
            }`}
            style={
              isSelected
                ? { backgroundColor: theme.accent }
                : undefined
            }
          >
            {title}
            {reachabilityMap && !reachOutOfBudget && reach?.minutes != null && (
              <span className="ml-1 opacity-80 font-normal">· {formatDurationCompact(reach.minutes)}</span>
            )}
          </span>
        </button>
      </Marker>
    );
  });
}

export default memo(PoiMarkers);
