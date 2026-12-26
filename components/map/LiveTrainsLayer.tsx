'use client';

import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { Source, Layer, useMap } from 'react-map-gl/mapbox';
import type { ExpressionSpecification, GeoJSONSource } from 'mapbox-gl';
import type { RouteCollection, Season } from '@/hooks/useMapState';
import { liveTrainClock } from '@/lib/liveTrainClock';
import { useLocalizedData } from '@/hooks/useLocalizedData';
import type { RailCategory } from '@/lib/plainDate';

interface LiveTrainsLayerProps {
  visible: boolean;
  routes: GeoJSON.FeatureCollection | null;
  season: Season;
  railCategory: RailCategory;
  onlyOperatingInSeason: boolean;
  allowedRouteIds: ReadonlySet<string> | null;
}

type LiveTimetableModule = typeof import('@/data/live_timetable');
let cachedTimetableMod: LiveTimetableModule | null = null;

const FONT = ['Open Sans Semibold', 'Arial Unicode MS Bold'];
const EMPTY_POINT_FC: GeoJSON.FeatureCollection<GeoJSON.Point> = {
  type: 'FeatureCollection',
  features: [],
};

export const LIVE_TRAINS_HIT_LAYER_ID = 'rail-live-trains-hit';

const HALO_PAINT = {
  'circle-radius': ['match', ['get', 'kind'], 'shinkansen', 11, 'sleeper', 12, 9.5] as ExpressionSpecification,
  'circle-color': ['get', 'color'] as ExpressionSpecification,
  'circle-opacity': 0.26,
  'circle-stroke-color': ['get', 'color'] as ExpressionSpecification,
  'circle-stroke-width': 1,
  'circle-stroke-opacity': 0.55,
};

const DOT_PAINT = {
  'circle-radius': ['match', ['get', 'kind'], 'shinkansen', 6, 'sleeper', 6.5, 5] as ExpressionSpecification,
  'circle-color': ['get', 'color'] as ExpressionSpecification,
  'circle-stroke-color': '#ffffff',
  'circle-stroke-width': 2,
};

const HIT_PAINT = {
  'circle-radius': 15,
  'circle-opacity': 0,
};

const LABEL_LAYOUT = {
  'text-field': ['get', 'trainName'] as ExpressionSpecification,
  'text-font': FONT,
  'text-size': 10.5,
  'text-offset': [0, -1.2] as [number, number],
  'text-anchor': 'bottom' as const,
  'text-allow-overlap': false,
  'text-padding': 4,
  'symbol-sort-key': 1,
};

const LABEL_PAINT = {
  'text-color': '#1f1e1d',
  'text-halo-color': 'rgba(250, 249, 245, 0.96)',
  'text-halo-width': 2,
};

function ActiveLiveTrainsLayer({
  routes,
  season,
  railCategory,
  onlyOperatingInSeason,
  allowedRouteIds,
}: Omit<LiveTrainsLayerProps, 'visible'>) {
  const { current: mapRef } = useMap();
  const locData = useLocalizedData('detail');
  const [mod, setMod] = useState<LiveTimetableModule | null>(() => cachedTimetableMod);
  const locDataRef = useRef(locData);

  useEffect(() => {
    locDataRef.current = locData;
  }, [locData]);

  useEffect(() => {
    if (mod) return;
    let cancelled = false;
    import('@/data/live_timetable')
      .then((loaded) => {
        cachedTimetableMod = loaded;
        if (!cancelled) setMod(loaded);
      })
      .catch((err) => console.error('[LiveTrains] Load failed:', err));
    return () => {
      cancelled = true;
    };
  }, [mod]);

  const stitchedTracks = useMemo(
    () => (mod && routes ? mod.buildRouteTracks(routes as unknown as RouteCollection) : null),
    [mod, routes]
  );

  // Imperatively push updated GeoJSON directly to Mapbox on each 250ms simulation tick
  // so the simulation avoids React re-renders and full VDOM/prop diffs.
  useEffect(() => {
    if (!mod || !stitchedTracks) return;
    const pushFrame = () => {
      const map = mapRef?.getMap();
      if (!map) return;
      const src = map.getSource('rail-live-trains-src') as GeoJSONSource | undefined;
      if (!src || typeof src.setData !== 'function') return;

      const list = mod.computeActiveTrains(
        liveTrainClock.get(),
        stitchedTracks,
        season,
        railCategory,
        onlyOperatingInSeason,
        allowedRouteIds
      );
      const fc = mod.toLiveTrainsGeoJSON(list);
      const localized = locDataRef.current?.liveTrains;
      try {
        if (!localized) {
          src.setData(fc);
          return;
        }
        src.setData({
          ...fc,
          features: fc.features.map((f) => {
            const sid = String(f.properties?.serviceId ?? '');
            const lt = localized[sid];
            if (!lt) return f;
            return {
              ...f,
              properties: {
                ...f.properties,
                trainName: lt.trainName,
                directionLabel: lt.directionLabel,
                scheduleNote: lt.scheduleNote,
              },
            };
          }),
        });
      } catch {
        // Ignore transient style-reload errors so the clock subscription keeps running
      }
    };

    pushFrame();
    return liveTrainClock.subscribe(pushFrame);
  }, [mapRef, mod, stitchedTracks, season, railCategory, onlyOperatingInSeason, allowedRouteIds, locData]);

  return (
    <Source id="rail-live-trains-src" type="geojson" data={EMPTY_POINT_FC}>
      {/* Warm outer halo to distinguish active simulated trains from static stations */}
      <Layer id="rail-live-trains-halo" type="circle" paint={HALO_PAINT} />
      <Layer id="rail-live-trains-dot" type="circle" paint={DOT_PAINT} />
      <Layer id={LIVE_TRAINS_HIT_LAYER_ID} type="circle" paint={HIT_PAINT} />
      <Layer id="rail-live-trains-label" type="symbol" minzoom={5.5} layout={LABEL_LAYOUT} paint={LABEL_PAINT} />
    </Source>
  );
}

function LiveTrainsLayer({ visible, ...rest }: LiveTrainsLayerProps) {
  if (!visible) return null;
  return <ActiveLiveTrainsLayer {...rest} />;
}

export default memo(LiveTrainsLayer);
