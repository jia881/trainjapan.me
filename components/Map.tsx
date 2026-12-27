"use client";

import { memo, useState, useMemo, useEffect, useRef, useCallback, useSyncExternalStore } from 'react';
import MapGL from 'react-map-gl/mapbox';
import type { MapRef, MapEvent } from 'react-map-gl/mapbox';
import mapboxgl from 'mapbox-gl';
import type { CanvasSource, ExpressionSpecification, Map as MapboxMap } from 'mapbox-gl';
import { Season, ClimateMode, SeasonDataMode, Attraction, RouteCollection, RouteFeature, RouteFeatureProperties, getRouteKey } from '@/hooks/useMapState';
import { PASS_BY_ID } from '@/data/jr_passes';
import { liveTrainClock } from '@/lib/liveTrainClock';
import type { StationReachability, AttractionReachability } from '@/lib/chronotrainsMeta';
import type { RailCategory } from '@/lib/plainDate';
import type { ScenicOverlayData } from '@/data/scenic_corridors';
import {
  FIELD_CORNERS,
  FIELD_SIZE,
  buildField,
  buildPointsField,
  landIndices,
  paintField,
  paintMetricField,
  rasterizeMask,
  type Field,
} from '@/lib/seasonField';
import type { AmedasMetric } from '@/lib/seasonPaint';
import {
  extractMetricPoints,
  findNearestStation,
  toStationsGeoJSON,
  type AmedasSnapshot,
} from '@/lib/amedas';
import {
  extractLiveKoyoPoints,
  extractLiveSakuraPoints,
  findNearestSeasonCity,
  toSeasonCitiesGeoJSON,
  type LiveKoyoSnapshot,
  type LiveSakuraSnapshot,
} from '@/lib/liveSeasons';
import { seasonClock } from '@/lib/seasonClock';
import { getRouteBounds, loadLowResRoutes, loadRoutes } from '@/lib/routesData';
import { isCompactViewport, isConstrainedNetwork } from '@/lib/network';
import { applyBasemapTheme, applyDeferredBasemapTextures, resolveBasemapTheme } from '@/lib/basemapThemes';
import { useLocale, useMessages } from '@/hooks/useLocale';
import { useLocalizedData } from '@/hooks/useLocalizedData';
import type { Locale } from '@/lib/i18n/types';
import { getLocalizedRouteName } from '@/lib/i18n/helpers';
import { splitLandmarkName } from '@/lib/landmarks';
import RouteLayers from '@/components/map/RouteLayers';
import {
  ScenicCorridorAura,
  ScenicCorridorPins,
  SCENIC_RIBBON_HIT_LAYER_ID,
} from '@/components/map/ScenicCorridorLayer';
import StationLayers, { STATION_HIT_LAYER_IDS } from '@/components/map/StationLayers';
import LiveTrainsLayer, { LIVE_TRAINS_HIT_LAYER_ID } from '@/components/map/LiveTrainsLayer';
import PoiMarkers from '@/components/map/PoiMarkers';
import AmedasLayer from '@/components/map/AmedasLayer';
import SeasonCitiesLayer from '@/components/map/SeasonCitiesLayer';
import { toRailStationsGeoJSON } from '@/lib/stationsData';

function positionHoveredTrainTooltip(el: HTMLDivElement, x: number, y: number) {
  const left = Math.max(
    12,
    Math.min(
      typeof window !== 'undefined' ? window.innerWidth - 275 : x + 14,
      x + 14
    )
  );
  const top =
    typeof window !== 'undefined' && y + 140 > window.innerHeight
      ? Math.max(12, y - 126)
      : Math.max(12, y - 12);
  el.style.transform = `translate3d(${left}px, ${top}px, 0)`;
}

export interface TripHighlightState {
  active: boolean;
  routeIds: string[];
  stationIds: string[];
  hoveredRouteIds: string[];
  hoveredStationIds: string[];
  fitRequest?: { key: number; bounds: [number, number, number, number] } | null;
}

interface MapProps {
  season: Season;
  climateVisible: boolean;
  climateMode: ClimateMode;
  seasonDataMode: SeasonDataMode;
  liveSakura: LiveSakuraSnapshot | null;
  liveKoyo: LiveKoyoSnapshot | null;
  selectedSeasonCityId: string | null;
  setSelectedSeasonCityId: (id: string | null) => void;
  amedasMetric: AmedasMetric;
  amedasSnapshot: AmedasSnapshot | null;
  selectedStationId: string | null;
  setSelectedStationId: (id: string | null) => void;
  selectedRailStationId: string | null;
  setSelectedRailStationId: (id: string | null) => void;
  isTransitLayerActive: boolean;
  attractions: Attraction[];
  selectedPOI: Attraction | null;
  setSelectedPOI: (poi: Attraction | null) => void;
  selectedRouteId: string | null;
  setSelectedRouteId: (id: string | null) => void;
  isPOIVisibleInSeason: (poi: Attraction, season?: Season) => boolean;
  selectedJrPassId: string | null;
  railCategory?: RailCategory;
  onlyOperatingInSeason?: boolean;
  reachabilityOriginId?: string | null;
  reachabilityMaxMinutes?: number | null;
  liveTrainsEnabled?: boolean;
  tripHighlight?: TripHighlightState | null;
  pathHighlight?: { routeIds: string[]; stationIds: string[] } | null;
  hasRightDrawer?: boolean;
  onMapReady?: () => void;
}


const INITIAL_VIEW_STATE = {
  longitude: 139.6917,
  latitude: 35.6895,
  zoom: 5
};

const EMPTY_FC: GeoJSON.FeatureCollection = { type: 'FeatureCollection', features: [] };
const EMPTY_POINT_FC: GeoJSON.FeatureCollection<GeoJSON.Point> = { type: 'FeatureCollection', features: [] };
const EMPTY_LINE_FC: GeoJSON.FeatureCollection<GeoJSON.LineString> = { type: 'FeatureCollection', features: [] };
const EMPTY_SCENIC_OVERLAY: ScenicOverlayData = { lines: EMPTY_LINE_FC, points: EMPTY_POINT_FC };

type ChronotrainsModule = typeof import('@/data/chronotrains');
type ScenicCorridorsModule = typeof import('@/data/scenic_corridors');
type RailCalendarModule = typeof import('@/data/rail_calendar');

let cachedChronotrainsMod: ChronotrainsModule | null = null;
let cachedScenicMod: ScenicCorridorsModule | null = null;
let cachedRailCalendarMod: RailCalendarModule | null = null;

function scheduleIdleTask(cb: () => void, timeoutMs: number, fallbackMs: number): () => void {
  if (typeof window.requestIdleCallback === 'function') {
    const idleId = window.requestIdleCallback(cb, { timeout: timeoutMs });
    return () => window.cancelIdleCallback(idleId);
  }
  const timer = window.setTimeout(cb, fallbackMs);
  return () => window.clearTimeout(timer);
}

const OVERLAY_SOURCE = 'climate-overlay-src';
const OVERLAY_WASH = 'climate-overlay-wash';
const FIELD_SOURCE = 'season-field-src';
const FIELD_LAYER = 'season-field';
const SEASONS: Season[] = ['spring', 'summer', 'autumn', 'winter'];
// Overlay goes under the basemap's water layers, so the sea and lakes clip it at the coastline
const OVERLAY_BEFORE_IDS = ['waterway-shadow', 'water-shadow', 'water'];
const ORIGIN_LABELS: Record<Locale, string> = {
  'zh-CN': '出发',
  'zh-TW': '出發',
  ja: '出発',
  ko: '출발',
  en: 'Origin',
};
const BOUNDARY_LABELS: Record<Locale, string> = {
  'zh-CN': '边界',
  'zh-TW': '邊界',
  ja: '境界',
  ko: '경계',
  en: 'Boundary',
};
const EMPTY_SUBSCRIBE = () => () => {};
const GET_CLIENT_TRUE = () => true;
const GET_SERVER_FALSE = () => false;

function Map({ 
  season, 
  climateVisible,
  climateMode,
  seasonDataMode,
  liveSakura,
  liveKoyo,
  selectedSeasonCityId,
  setSelectedSeasonCityId,
  amedasMetric,
  amedasSnapshot,
  selectedStationId,
  setSelectedStationId,
  selectedRailStationId,
  setSelectedRailStationId,
  isTransitLayerActive, 
  attractions, 
  selectedPOI,
  setSelectedPOI,
  selectedRouteId,
  setSelectedRouteId,
  isPOIVisibleInSeason,
  selectedJrPassId,
  railCategory = 'all',
  onlyOperatingInSeason = false,
  reachabilityOriginId = null,
  reachabilityMaxMinutes = null,
  liveTrainsEnabled = false,
  tripHighlight = null,
  pathHighlight = null,
  hasRightDrawer = false,
  onMapReady,
}: MapProps) {
  // Uncontrolled camera: zoom quantized in 0.2 steps (supporting fractional thresholds like 7.2
  // for Kyushu/Shikoku/Hokuriku docks while avoiding 60fps React re-renders during smooth pan/zoom).
  const [zoomLevel, setZoomLevel] = useState<number>(INITIAL_VIEW_STATE.zoom);

  const mapRef = useRef<MapRef>(null);
  const paperOverlayRef = useRef<HTMLDivElement>(null);
  const paperRestoreTimerRef = useRef<number | null>(null);
  const deferredBasemapCleanupRef = useRef<(() => void) | null>(null);
  const [basemapTheme] = useState(resolveBasemapTheme);
  // Recolour on style.load rather than onLoad: 'load' waits for every tile, so the
  // stock style would flash first
  const setMapRef = useCallback((ref: MapRef | null) => {
    mapRef.current = ref;
    if (!ref || !basemapTheme) return;
    const map = ref.getMap();
    const apply = () => applyBasemapTheme(map, basemapTheme);
    if (map.isStyleLoaded()) apply();
    else map.once('style.load', apply);
  }, [basemapTheme]);
  const mounted = useSyncExternalStore(EMPTY_SUBSCRIBE, GET_CLIENT_TRUE, GET_SERVER_FALSE);
  const [mapLoaded, setMapLoaded] = useState(false);
  const [mapIdle, setMapIdle] = useState(false);
  const [routesSettled, setRoutesSettled] = useState(false);
  const hoveredRouteKeyRef = useRef<string | null>(null);
  const hoverRafRef = useRef<number | null>(null);
  const lastHoverPointRef = useRef<{ x: number; y: number } | null>(null);
  const paperIdleListenerRef = useRef<(() => void) | null>(null);
  const [hoveredTrain, setHoveredTrain] = useState<{
    instanceId: string;
    serviceId: string;
    trainName: string;
    directionLabel: string;
    depLabel: string;
    arrLabel: string;
    progressPct: number;
    scheduleNote: string;
  } | null>(null);
  const hoveredTrainPosRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const hoveredTrainTooltipRef = useRef<HTMLDivElement | null>(null);
  const hoveredTrainProgressRef = useRef<HTMLSpanElement | null>(null);
  const hoveredTrainProgressValueRef = useRef<number>(0);
  const setHoveredTrainProgressEl = useCallback((el: HTMLSpanElement | null) => {
    hoveredTrainProgressRef.current = el;
    if (el) {
      el.textContent = `${hoveredTrainProgressValueRef.current}%`;
    }
  }, []);
  const setHoveredTrainTooltipEl = useCallback((el: HTMLDivElement | null) => {
    hoveredTrainTooltipRef.current = el;
    if (el) {
      positionHoveredTrainTooltip(
        el,
        hoveredTrainPosRef.current.x,
        hoveredTrainPosRef.current.y
      );
    }
  }, []);
  const [climateZones, setClimateZones] = useState<GeoJSON.FeatureCollection | null>(null);
  const locale = useLocale();
  const t = useMessages();
  const locData = useLocalizedData(selectedRouteId || liveTrainsEnabled ? 'detail' : 'core');
  const [routes, setRoutes] = useState<GeoJSON.FeatureCollection | null>(null);
  const hasFullRoutesRef = useRef(false);
  // Fetch climate zones once
  useEffect(() => {
    let cancelled = false;
    fetch('/climate-zones.json')
      .then(r => {
        if (!r.ok) throw new Error(`climate-zones.json: ${r.status}`);
        return r.json();
      })
      .then(data => { if (!cancelled) setClimateZones(data); })
      .catch(err => console.error('[Map] Failed to load climate-zones:', err));
    return () => { cancelled = true; };
  }, []);

  const [chronotrainsMod, setChronotrainsMod] = useState<ChronotrainsModule | null>(() => cachedChronotrainsMod);
  const [scenicMod, setScenicMod] = useState<ScenicCorridorsModule | null>(() => cachedScenicMod);
  const [railCalendarMod, setRailCalendarMod] = useState<RailCalendarModule | null>(() => cachedRailCalendarMod);

  const effectiveHighlight = useMemo(() => {
    if (tripHighlight?.active && tripHighlight.routeIds.length > 0) return tripHighlight;
    if (pathHighlight && pathHighlight.routeIds.length > 0) {
      return {
        active: true,
        routeIds: pathHighlight.routeIds,
        stationIds: pathHighlight.stationIds,
        hoveredRouteIds: [] as string[],
        hoveredStationIds: [] as string[],
      };
    }
    return tripHighlight;
  }, [tripHighlight, pathHighlight]);

  const needsAnyRoutes =
    isTransitLayerActive ||
    !!selectedRouteId ||
    liveTrainsEnabled ||
    !!(effectiveHighlight?.active && effectiveHighlight.routeIds.length > 0);

  const needsFullRoutesNow =
    (isTransitLayerActive && zoomLevel >= 7.5) ||
    !!selectedRouteId ||
    liveTrainsEnabled ||
    !!(effectiveHighlight?.active && effectiveHighlight.routeIds.length > 0);

  // Dual-stage on-demand LOD: avoid competing with Mapbox tiles when transit layer is off;
  // fetch lightweight ~251KB routes.low.json (47KB gz) immediately when needed, and only fetch full 3.5MB
  // routes.json when zoomed in (>=7.5), selecting a route/train, or highlighting trips.
  useEffect(() => {
    let cancelled = false;
    if (needsFullRoutesNow && !hasFullRoutesRef.current) {
      loadRoutes()
        .then((data) => {
          if (!cancelled) {
            hasFullRoutesRef.current = true;
            setRoutes(data as unknown as GeoJSON.FeatureCollection);
            setRoutesSettled(true);
          }
        })
        .catch((err) => {
          console.error('[Map] Failed to upgrade full routes:', err);
          if (!cancelled) setRoutesSettled(true);
        });
      return () => { cancelled = true; };
    }
    if (needsAnyRoutes && !routes && !hasFullRoutesRef.current) {
      loadLowResRoutes()
        .then((data) => {
          if (!cancelled && !hasFullRoutesRef.current) {
            setRoutes(data as unknown as GeoJSON.FeatureCollection);
            setRoutesSettled(true);
          }
        })
        .catch((err) => {
          console.error('[Map] Failed to load low-res routes:', err);
          if (!cancelled) setRoutesSettled(true);
        });
      return () => { cancelled = true; };
    }
    return undefined;
  }, [needsAnyRoutes, needsFullRoutesNow, routes]);

  // Idle prewarming: warm routes.low.json after map loads, and upgrade to full routes once transit is active.
  useEffect(() => {
    if (!mapLoaded || hasFullRoutesRef.current) return;
    let cancelled = false;
    if (!routes) {
      const cancelIdle = scheduleIdleTask(() => {
        loadLowResRoutes()
          .then((data) => {
            if (!cancelled && !hasFullRoutesRef.current) {
              setRoutes(data as unknown as GeoJSON.FeatureCollection);
            }
          })
          .catch(() => {});
      }, 3000, 1500);
      return () => {
        cancelled = true;
        cancelIdle();
      };
    }
    if (isTransitLayerActive && !isConstrainedNetwork() && !isCompactViewport()) {
      const cancelIdle = scheduleIdleTask(() => {
        loadRoutes()
          .then((data) => {
            if (!cancelled) {
              hasFullRoutesRef.current = true;
              setRoutes(data as unknown as GeoJSON.FeatureCollection);
            }
          })
          .catch(() => {});
      }, 4000, 2500);
      return () => {
        cancelled = true;
        cancelIdle();
      };
    }
    return undefined;
  }, [mapLoaded, routes, isTransitLayerActive]);

  useEffect(() => {
    if (!reachabilityOriginId || chronotrainsMod) return;
    let cancelled = false;
    import('@/data/chronotrains')
      .then((m) => {
        cachedChronotrainsMod = m;
        if (!cancelled) setChronotrainsMod(m);
      })
      .catch((err) => console.error('[Map] Failed to load chronotrains:', err));
    return () => { cancelled = true; };
  }, [reachabilityOriginId, chronotrainsMod]);

  useEffect(() => {
    if (!selectedRouteId || scenicMod) return;
    let cancelled = false;
    import('@/data/scenic_corridors')
      .then((m) => {
        cachedScenicMod = m;
        if (!cancelled) setScenicMod(m);
      })
      .catch((err) => console.error('[Map] Failed to load scenic_corridors:', err));
    return () => { cancelled = true; };
  }, [selectedRouteId, scenicMod]);

  const isRouteFilterActive = railCategory !== 'all' || onlyOperatingInSeason;

  useEffect(() => {
    if (!isRouteFilterActive || railCalendarMod) return;
    let cancelled = false;
    import('@/data/rail_calendar')
      .then((m) => {
        cachedRailCalendarMod = m;
        if (!cancelled) setRailCalendarMod(m);
      })
      .catch((err) => console.error('[Map] Failed to load rail_calendar:', err));
    return () => { cancelled = true; };
  }, [isRouteFilterActive, railCalendarMod]);

  const lastFittedRouteRef = useRef<string | null>(null);
  useEffect(() => {
    if (!selectedRouteId) {
      lastFittedRouteRef.current = null;
      return;
    }
    if (!mapLoaded || !routes || lastFittedRouteRef.current === selectedRouteId) return;
    const map = mapRef.current?.getMap();
    if (!map) return;

    const matching = (routes.features as unknown as RouteFeature[]).filter(
      (f) => getRouteKey(f.properties) === selectedRouteId
    );
    const bounds = getRouteBounds(matching);
    if (!bounds) return;

    lastFittedRouteRef.current = selectedRouteId;
    const isWide = typeof window !== 'undefined' && window.innerWidth >= 900;
    const isPhone = typeof window !== 'undefined' && window.innerWidth < 640;
    map.fitBounds(bounds, {
      padding: isWide
        ? { top: 80, bottom: 80, left: 380, right: 460 }
        : isPhone
          ? { top: 68, bottom: 380, left: 28, right: 28 }
          : { top: 80, bottom: 110, left: 36, right: 36 },
      maxZoom: 11.5,
      duration: 1200,
      essential: true,
    });
  }, [selectedRouteId, routes, mapLoaded]);

  const lastFitKeyRef = useRef<number | null>(null);
  useEffect(() => {
    const req = tripHighlight?.fitRequest;
    if (!req || !mapLoaded || !mapRef.current || lastFitKeyRef.current === req.key) return;
    lastFitKeyRef.current = req.key;
    const [minLng, minLat, maxLng, maxLat] = req.bounds;
    const isPhone = typeof window !== 'undefined' && window.innerWidth < 640;
    const isSinglePoint = Math.abs(maxLng - minLng) < 0.01 && Math.abs(maxLat - minLat) < 0.01;
    if (isSinglePoint) {
      mapRef.current.flyTo({
        center: [(minLng + maxLng) / 2, (minLat + maxLat) / 2],
        zoom: 10,
        padding: isPhone ? { top: 70, bottom: 90, left: 28, right: 28 } : { top: 80, bottom: 90, left: 370, right: hasRightDrawer ? 490 : 80 },
        duration: 950,
        essential: true,
      });
    } else {
      mapRef.current.fitBounds(
        [[minLng, minLat], [maxLng, maxLat]],
        {
          padding: isPhone ? { top: 70, bottom: 90, left: 32, right: 32 } : { top: 80, bottom: 90, left: 370, right: hasRightDrawer ? 490 : 80 },
          maxZoom: 11,
          duration: 950,
          essential: true,
        }
      );
    }
  }, [tripHighlight?.fitRequest, mapLoaded, hasRightDrawer]);

  // ===== IMPERATIVE MAPBOX API: season layer =====
  // Interpolated station grid painted into a canvas (lib/seasonField). Fields are built once
  // per season and only recoloured as the date moves.
  const fieldCanvas = useMemo(() => {
    if (typeof document === 'undefined') return null;
    const c = document.createElement('canvas');
    c.width = FIELD_SIZE.width;
    c.height = FIELD_SIZE.height;
    return c;
  }, []);
  const fieldPauseRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const fieldsRef = useRef<{ land: Uint32Array; image: ImageData; bySeason: Partial<Record<Season, Field>> } | null>(null);
  const amedasFieldsRef = useRef<{ observedAt: string; byMetric: Partial<Record<AmedasMetric, Field>> } | null>(null);
  const livePhenologyFieldsRef = useRef<{ springYear?: number; koyoUpdated?: string; spring?: Field; autumn?: Field }>({});
  const seasonRef = useRef(season);
  const climateVisibleRef = useRef(climateVisible);
  const climateModeRef = useRef(climateMode);
  const seasonDataModeRef = useRef(seasonDataMode);
  const amedasMetricRef = useRef(amedasMetric);
  const hasLiveWinterSnowRef = useRef(false);

  // Recolour the canvas for the active season/day or live AMeDAS metric.
  const paintOverlay = useCallback(() => {
    const cache = fieldsRef.current;
    if (!cache || !fieldCanvas) return;

    if (climateModeRef.current === 'amedas') {
      const amedasField = amedasFieldsRef.current?.byMetric[amedasMetricRef.current];
      if (amedasField) {
        paintMetricField(amedasField, amedasMetricRef.current, cache.image);
      } else {
        cache.image.data.fill(0);
      }
    } else if (seasonDataModeRef.current === 'live' && seasonRef.current === 'summer') {
      const liveTemp = amedasFieldsRef.current?.byMetric.temp;
      const fallback = cache.bySeason.summer;
      if (liveTemp) paintMetricField(liveTemp, 'temp', cache.image);
      else if (fallback) paintField(fallback, 'summer', seasonClock.get(), cache.image);
      else return;
    } else if (seasonDataModeRef.current === 'live' && seasonRef.current === 'winter' && hasLiveWinterSnowRef.current) {
      const liveSnow = amedasFieldsRef.current?.byMetric.snow;
      const fallback = cache.bySeason.winter;
      if (liveSnow) paintMetricField(liveSnow, 'snow', cache.image);
      else if (fallback) paintField(fallback, 'winter', seasonClock.get(), cache.image);
      else return;
    } else {
      const liveField =
        seasonDataModeRef.current === 'live' && (seasonRef.current === 'spring' || seasonRef.current === 'autumn')
          ? livePhenologyFieldsRef.current[seasonRef.current]
          : undefined;
      const field = liveField ?? cache.bySeason[seasonRef.current];
      if (!field) return;
      paintField(field, seasonRef.current, seasonClock.get(), cache.image);
    }

    fieldCanvas.getContext('2d')!.putImageData(cache.image, 0, 0);

    // A non-animated canvas source is read once; let it play briefly to upload the new
    // pixels. A short window rather than one frame, so an update landing while the source
    // is still loading isn't lost; playback ticks keep extending it.
    const map = mapRef.current?.getMap();
    const src = map?.getSource(FIELD_SOURCE) as CanvasSource | undefined;
    if (src) {
      src.play();
      map?.triggerRepaint();
      clearTimeout(fieldPauseRef.current);
      fieldPauseRef.current = setTimeout(() => src.pause(), 300);
    }
  }, [fieldCanvas]);

  useEffect(() => () => clearTimeout(fieldPauseRef.current), []);

  useEffect(() => seasonClock.subscribe(() => {
    if (climateVisibleRef.current && climateModeRef.current === 'season') paintOverlay();
  }), [paintOverlay]);

  const hasLiveWinterSnow = useMemo(
    () => !!amedasSnapshot?.stations.some((s) => (s.snow ?? 0) > 0),
    [amedasSnapshot]
  );

  useEffect(() => {
    const map = mapRef.current?.getMap();
    if (!map || !mapLoaded || !climateZones || !fieldCanvas) return;
    seasonRef.current = season;
    climateVisibleRef.current = climateVisible;
    climateModeRef.current = climateMode;
    seasonDataModeRef.current = seasonDataMode;
    amedasMetricRef.current = amedasMetric;
    hasLiveWinterSnowRef.current = hasLiveWinterSnow;

    const setOverlayVisibility = (vis: 'visible' | 'none') => {
      if (map.getLayer(OVERLAY_WASH)) map.setLayoutProperty(OVERLAY_WASH, 'visibility', vis);
      if (map.getLayer(FIELD_LAYER)) map.setLayoutProperty(FIELD_LAYER, 'visibility', vis);
    };

    if (!climateVisible) {
      setOverlayVisibility('none');
      if (map.isStyleLoaded() || (map.getLayer(OVERLAY_WASH) && map.getLayer(FIELD_LAYER))) {
        return;
      }
      const hideOnReady = () => {
        if (map.getLayer(OVERLAY_WASH) || map.getLayer(FIELD_LAYER)) {
          setOverlayVisibility('none');
          map.off('styledata', hideOnReady);
        }
      };
      map.on('styledata', hideOnReady);
      return () => { map.off('styledata', hideOnReady); };
    }

    const ensureAmedasMetric = (metric: AmedasMetric, land: Uint32Array) => {
      if (!amedasSnapshot) return;
      if (amedasFieldsRef.current?.observedAt !== amedasSnapshot.observedAtIso) {
        amedasFieldsRef.current = { observedAt: amedasSnapshot.observedAtIso, byMetric: {} };
      }
      const localized = metric !== 'temp';
      amedasFieldsRef.current.byMetric[metric] ??= buildPointsField(
        extractMetricPoints(amedasSnapshot, metric),
        land,
        localized ? 95 : 180,
        localized
      );
    };

    const hasOverlaySources = () =>
      Boolean(map.getSource(OVERLAY_SOURCE) && map.getSource(FIELD_SOURCE));

    const applyOverlay = (): { done: boolean; cleanup?: () => void } => {
      fieldsRef.current ??= {
        land: landIndices(rasterizeMask(climateZones)),
        image: fieldCanvas.getContext('2d')!.createImageData(FIELD_SIZE.width, FIELD_SIZE.height),
        bySeason: {},
      };
      const cache = fieldsRef.current;

      if (climateMode === 'season') {
        if (seasonDataMode === 'live' && season === 'spring' && liveSakura) {
          if (livePhenologyFieldsRef.current.springYear !== liveSakura.year) {
            livePhenologyFieldsRef.current.spring = buildPointsField(extractLiveSakuraPoints(liveSakura), cache.land, 320);
            livePhenologyFieldsRef.current.springYear = liveSakura.year;
          }
        } else if (seasonDataMode === 'live' && season === 'autumn' && liveKoyo) {
          if (livePhenologyFieldsRef.current.koyoUpdated !== liveKoyo.lastUpdatedLabel) {
            livePhenologyFieldsRef.current.autumn = buildPointsField(extractLiveKoyoPoints(liveKoyo), cache.land, 320);
            livePhenologyFieldsRef.current.koyoUpdated = liveKoyo.lastUpdatedLabel;
          }
        } else {
          cache.bySeason[season] ??= buildField(season, climateZones, cache.land);
          if (seasonDataMode === 'live') {
            if (season === 'summer') {
              ensureAmedasMetric('temp', cache.land);
            } else if (season === 'winter' && hasLiveWinterSnow) {
              ensureAmedasMetric('snow', cache.land);
            }
          }
        }
      } else {
        ensureAmedasMetric(amedasMetric, cache.land);
      }

      // Paint before checking style readiness: once the canvas source exists,
      // updating its pixels does not require map.isStyleLoaded() to be true.
      paintOverlay();

      if (!hasOverlaySources()) {
        if (!map.isStyleLoaded()) {
          return { done: false };
        }
        // getStyle() serializes the whole style, so it is only called here, once.
        const beforeId =
          OVERLAY_BEFORE_IDS.find((id) => map.getLayer(id)) ??
          map.getStyle()?.layers?.find((l) => l.type === 'symbol')?.id;
        map.addSource(OVERLAY_SOURCE, { type: 'geojson', data: climateZones });
        // Paper wash mutes the basemap's greens over Japan so the season tint reads cleanly
        map.addLayer({
          id: OVERLAY_WASH,
          type: 'fill',
          source: OVERLAY_SOURCE,
          paint: { 'fill-color': basemapTheme?.land ?? '#f6f1e6', 'fill-opacity': 0.55, 'fill-antialias': false },
        }, beforeId);
        map.addSource(FIELD_SOURCE, { type: 'canvas', canvas: fieldCanvas, coordinates: FIELD_CORNERS, animate: false });
        map.addLayer({
          id: FIELD_LAYER,
          type: 'raster',
          source: FIELD_SOURCE,
          paint: {
            // Strong at country scale, a light tint once zoomed in so terrain and labels stay readable
            'raster-opacity': ['interpolate', ['linear'], ['zoom'], 6, 1, 10, 0.45],
            'raster-resampling': 'linear',
            'raster-fade-duration': 0,
          },
        }, beforeId);
      }

      setOverlayVisibility('visible');

      // Pre-build remaining seasons during idle time on desktop/unconstrained networks,
      // yielding between each season so user input stays responsive.
      if (climateMode === 'season' && !isConstrainedNetwork() && !isCompactViewport()) {
        let cancelled = false;
        const yieldToMain = (): Promise<void> => {
          const sched = (window as unknown as { scheduler?: { yield?: () => Promise<void> } }).scheduler;
          if (typeof sched?.yield === 'function') return sched.yield();
          return new Promise((resolve) => window.setTimeout(resolve, 0));
        };
        const runPrewarm = async () => {
          for (const s of SEASONS) {
            if (cancelled) return;
            if (!cache.bySeason[s]) {
              cache.bySeason[s] = buildField(s, climateZones, cache.land);
              await yieldToMain();
            }
          }
        };
        const cancelIdle = scheduleIdleTask(() => { void runPrewarm(); }, 2500, 2500);
        return {
          done: true,
          cleanup: () => {
            cancelled = true;
            cancelIdle();
          },
        };
      }
      return { done: true };
    };

    const initial = applyOverlay();
    if (initial.done) {
      return initial.cleanup;
    }

    // Sources aren't mounted yet and style is still loading — keep listening until mount succeeds
    let cleanupIdle: (() => void) | undefined;
    const onStyleReady = () => {
      const res = applyOverlay();
      if (res.done) {
        cleanupIdle = res.cleanup;
        map.off('styledata', onStyleReady);
      }
    };
    map.on('styledata', onStyleReady);
    return () => {
      map.off('styledata', onStyleReady);
      cleanupIdle?.();
    };
  }, [climateVisible, climateMode, season, seasonDataMode, liveSakura, liveKoyo, amedasMetric, amedasSnapshot, hasLiveWinterSnow, mapLoaded, climateZones, basemapTheme, fieldCanvas, paintOverlay]);

  // Memoised so hovering a route (which re-renders this component) leaves the markers alone
  const visiblePOIs = useMemo(() => attractions.filter(poi => {
    if (!isPOIVisibleInSeason(poi, season)) return false;
    if (poi.category === 'transit' && !isTransitLayerActive) return false;
    if (selectedPOI?.id === poi.id) return true;
    return !(poi.minZoom && zoomLevel < poi.minZoom);
  }), [attractions, isPOIVisibleInSeason, season, isTransitLayerActive, zoomLevel, selectedPOI?.id]);

  const tripHighlightActive = !!effectiveHighlight?.active;
  const tripRouteIdsKey =
    tripHighlightActive && effectiveHighlight?.routeIds ? effectiveHighlight.routeIds.join(',') : '';

  const { routesGeoJSON, routeKeyToFeatureIds } = useMemo<{
    routesGeoJSON: GeoJSON.FeatureCollection;
    routeKeyToFeatureIds: ReadonlyMap<string, number[]>;
  }>(() => {
    const keyToIds = new globalThis.Map<string, number[]>();
    if (!routes) {
      return { routesGeoJSON: EMPTY_FC, routeKeyToFeatureIds: keyToIds };
    }
    const tripRouteSet = new Set(tripRouteIdsKey ? tripRouteIdsKey.split(',') : []);
    let filteredFeatures: GeoJSON.Feature[];
    if (isTransitLayerActive) {
      if (!isRouteFilterActive || !railCalendarMod) {
        filteredFeatures = routes.features;
      } else {
        filteredFeatures = routes.features.filter((f) => {
          const rk = getRouteKey(f.properties ?? {});
          if (tripRouteSet.has(rk)) return true;
          if (!railCalendarMod.matchesRailCategory(rk, railCategory)) return false;
          if (onlyOperatingInSeason && !railCalendarMod.isRouteOperatingInSeason(rk, season)) return false;
          return true;
        });
      }
    } else if (tripHighlightActive && tripRouteSet.size > 0) {
      filteredFeatures = routes.features.filter((f) => tripRouteSet.has(getRouteKey(f.properties ?? {})));
    } else {
      return { routesGeoJSON: EMPTY_FC, routeKeyToFeatureIds: keyToIds };
    }

    const withIds = filteredFeatures.map((f, idx) => {
      const fid = idx + 1;
      const rk = getRouteKey(f.properties ?? {});
      if (rk) {
        const list = keyToIds.get(rk);
        if (list) list.push(fid);
        else keyToIds.set(rk, [fid]);
      }
      if (locale === 'zh-CN') {
        return { ...f, id: fid };
      }
      const rawName = String(f.properties?.name ?? rk);
      const locName = splitLandmarkName(getLocalizedRouteName(rk, locale, rawName)).title;
      if (locName === rawName) return { ...f, id: fid };
      return {
        ...f,
        id: fid,
        properties: {
          ...f.properties,
          name: locName,
        },
      };
    });

    return {
      routesGeoJSON: { type: 'FeatureCollection', features: withIds },
      routeKeyToFeatureIds: keyToIds,
    };
  }, [routes, isTransitLayerActive, isRouteFilterActive, railCalendarMod, railCategory, onlyOperatingInSeason, season, tripHighlightActive, tripRouteIdsKey, locale]);

  const setHoveredRouteState = useCallback(
    (nextKey: string | null) => {
      const prevKey = hoveredRouteKeyRef.current;
      if (prevKey === nextKey) return;
      hoveredRouteKeyRef.current = nextKey;
      const map = mapRef.current?.getMap();
      if (!map || !map.getSource('train-routes')) return;
      if (prevKey) {
        const prevIds = routeKeyToFeatureIds.get(prevKey);
        if (prevIds) {
          for (let i = 0; i < prevIds.length; i++) {
            map.setFeatureState({ source: 'train-routes', id: prevIds[i] }, { hover: false });
          }
        }
      }
      if (nextKey) {
        const nextIds = routeKeyToFeatureIds.get(nextKey);
        if (nextIds) {
          for (let i = 0; i < nextIds.length; i++) {
            map.setFeatureState({ source: 'train-routes', id: nextIds[i] }, { hover: true });
          }
        }
      }
    },
    [routeKeyToFeatureIds]
  );

  // Cancel pending hover rAF and clear stale feature-state when route collection rebuilds
  useEffect(() => {
    if (hoverRafRef.current !== null) {
      window.cancelAnimationFrame(hoverRafRef.current);
      hoverRafRef.current = null;
    }
    hoveredRouteKeyRef.current = null;
    const map = mapRef.current?.getMap();
    if (map && map.getSource('train-routes')) {
      try {
        map.removeFeatureState({ source: 'train-routes' });
      } catch {
        // Ignore if style is still reloading
      }
    }
  }, [routesGeoJSON]);

  const scenicOverlay = useMemo<ScenicOverlayData>(() => {
    if (!routes || !selectedRouteId || !scenicMod) {
      return EMPTY_SCENIC_OVERLAY;
    }
    const base = scenicMod.buildScenicOverlayGeoJSON(routes as unknown as RouteCollection, selectedRouteId);
    if (!locData?.scenicCorridors || base.points.features.length === 0) return base;
    return {
      ...base,
      points: {
        ...base.points,
        features: base.points.features.map((f) => {
          const id = String(f.properties?.corridorId ?? f.properties?.id ?? '');
          const locC = locData.scenicCorridors?.[id];
          if (!locC) return f;
          return {
            ...f,
            properties: {
              ...f.properties,
              pinLabel: locC.badge || locC.title || f.properties?.pinLabel,
            },
          };
        }),
      },
    };
  }, [routes, selectedRouteId, scenicMod, locData]);

  // JR Pass 覆盖路线计算
  const passFilterState = useMemo(() => {
    if (!selectedJrPassId) return null;
    const pass = PASS_BY_ID[selectedJrPassId];
    if (!pass) return null;
    return {
      coveredIds: pass.coveredRouteIds,
      coveredPrivateSegments: (pass.coveredPrivateSegments && pass.coveredPrivateSegments.length > 0) ? pass.coveredPrivateSegments : ['__none__'],
      excludedPassSegments: (pass.excludedPassSegments && pass.excludedPassSegments.length > 0) ? pass.excludedPassSegments : ['__none__'],
      color: pass.color,
    };
  }, [selectedJrPassId]);


  // 路线与轨道文字不透明度计算（选中/行程走表达式，悬停走 feature-state 避免 React 提交与全网重算）
  const { routeOpacity, routeGlowOpacity, routeLabelOpacity } = useMemo(() => {
    const activeRoute = selectedRouteId;
    const hasTripRoutes = !!effectiveHighlight?.active && effectiveHighlight.routeIds.length > 0;
    const hasHoveredTripLeg = hasTripRoutes && effectiveHighlight.hoveredRouteIds.length > 0;

    const matchActive = activeRoute
      ? ['any', ['==', ['get', 'id'], activeRoute], ['==', ['get', 'parentRoute'], activeRoute], ['==', ['get', 'laneSegmentOf'], activeRoute]]
      : false;

    const matchTripRoute: ExpressionSpecification | false = hasTripRoutes
      ? ['any',
          ['in', ['get', 'id'], ['literal', effectiveHighlight!.routeIds]],
          ['in', ['coalesce', ['get', 'laneSegmentOf'], ''], ['literal', effectiveHighlight!.routeIds]],
          ['in', ['coalesce', ['get', 'parentRoute'], ''], ['literal', effectiveHighlight!.routeIds]],
        ]
      : false;

    const matchHoveredTripRoute: ExpressionSpecification | false = hasHoveredTripLeg
      ? ['any',
          ['in', ['get', 'id'], ['literal', effectiveHighlight!.hoveredRouteIds]],
          ['in', ['coalesce', ['get', 'laneSegmentOf'], ''], ['literal', effectiveHighlight!.hoveredRouteIds]],
          ['in', ['coalesce', ['get', 'parentRoute'], ''], ['literal', effectiveHighlight!.hoveredRouteIds]],
        ]
      : false;

    const isCoveredByPass = passFilterState
      ? ['all',
          ['any',
            ['in', ['get', 'id'], ['literal', passFilterState.coveredIds]],
            ['in', ['coalesce', ['get', 'laneSegmentOf'], ''], ['literal', passFilterState.coveredIds]],
            ['in', ['coalesce', ['get', 'parentRoute'], ''], ['literal', passFilterState.coveredIds]]
          ],
          ['any',
            ['!=', ['get', 'privateSegment'], true],
            ['in', ['coalesce', ['get', 'laneSegmentOf'], ['get', 'id']], ['literal', passFilterState.coveredPrivateSegments]]
          ],
          ['!', ['in', ['coalesce', ['get', 'passSegment'], ''], ['literal', passFilterState.excludedPassSegments]]]
        ]
      : true;

    const isHoveredExpr: ExpressionSpecification = ['boolean', ['feature-state', 'hover'], false];

    const baseRouteExpr: ExpressionSpecification = activeRoute
      ? ['case', matchActive, 1.0, isHoveredExpr, 0.72, 0.16]
      : hasTripRoutes && matchTripRoute
        ? hasHoveredTripLeg && matchHoveredTripRoute
          ? ['case', matchHoveredTripRoute, 1.0, matchTripRoute, 0.42, isHoveredExpr, 0.6, 0.12]
          : ['case', matchTripRoute, 1.0, isHoveredExpr, 0.6, 0.14]
        : ['case', isHoveredExpr, 1.0, passFilterState ? 0.92 : 0.84];

    const baseGlowExpr: ExpressionSpecification = activeRoute
      ? ['case', matchActive, 0.72, isHoveredExpr, 0.48, 0.08]
      : hasTripRoutes && matchTripRoute
        ? hasHoveredTripLeg && matchHoveredTripRoute
          ? ['case', matchHoveredTripRoute, 0.92, matchTripRoute, 0.18, isHoveredExpr, 0.4, 0.0]
          : ['case', matchTripRoute, 0.78, isHoveredExpr, 0.4, 0.02]
        : ['case', isHoveredExpr, 0.78, passFilterState ? 0.45 : 0.25];

    const baseLabelExpr: ExpressionSpecification | number = activeRoute
      ? ['case', matchActive, 1.0, isHoveredExpr, 1.0, 0.0]
      : hasTripRoutes && matchTripRoute
        ? ['case', matchTripRoute, 1.0, isHoveredExpr, 1.0, 0.0]
        : 1.0;

    // 主干线路不透明度
    const finalRouteOpacity: ExpressionSpecification | number = passFilterState
      ? ['case', isCoveredByPass, baseRouteExpr, 0.0]
      : baseRouteExpr;

    // 光晕不透明度
    const finalGlowOpacity: ExpressionSpecification | number = passFilterState
      ? ['case', isCoveredByPass, baseGlowExpr, 0.0]
      : baseGlowExpr;

    // 线路文字标签不透明度
    const finalLabelOpacity: ExpressionSpecification | number = passFilterState
      ? ['case', isCoveredByPass, baseLabelExpr, 0.0]
      : baseLabelExpr;

    return { routeOpacity: finalRouteOpacity, routeGlowOpacity: finalGlowOpacity, routeLabelOpacity: finalLabelOpacity };
  }, [selectedRouteId, passFilterState, effectiveHighlight]);

  // Same rule as the isCoveredByPass paint expression, for click/hover handling
  const isFeatureCovered = useCallback((p: Partial<RouteFeatureProperties>) => {
    if (!passFilterState) return true;
    if (p.passSegment && passFilterState.excludedPassSegments.includes(p.passSegment)) return false;
    const ids = [p.id, p.laneSegmentOf, p.parentRoute].filter((id): id is string => !!id);
    if (!ids.some(id => passFilterState.coveredIds.includes(id))) return false;
    return p.privateSegment !== true ||
      passFilterState.coveredPrivateSegments.includes(p.laneSegmentOf || p.id || '');
  }, [passFilterState]);

  // Uncovered routes are drawn transparent but still hit-testable, so skip past them
  // to the first visible route under the cursor without allocating intermediate arrays.
  const pickCoveredRouteFeature = useCallback(
    (features?: { layer?: { id?: string }; properties: GeoJSON.GeoJsonProperties }[]) => {
      if (!features) return null;
      for (let i = 0; i < features.length; i++) {
        const f = features[i];
        if (f.layer?.id !== 'train-routes-hit') continue;
        const p = f.properties as Partial<RouteFeatureProperties> | null;
        if (p?.id && isFeatureCovered(p)) return p;
      }
      return null;
    },
    [isFeatureCovered]
  );

  const liveAmedasLayerMetric = useMemo<AmedasMetric | null>(() => {
    if (!climateVisible) return null;
    if (climateMode === 'amedas') return amedasMetric;
    if (climateMode === 'season' && seasonDataMode === 'live') {
      if (season === 'summer') return 'temp';
      if (season === 'winter' && hasLiveWinterSnow) return 'snow';
    }
    return null;
  }, [climateVisible, climateMode, seasonDataMode, season, amedasMetric, hasLiveWinterSnow]);

  const amedasStationsGeoJSON = useMemo<GeoJSON.FeatureCollection | null>(() => {
    if (!liveAmedasLayerMetric || !amedasSnapshot) return null;
    return toStationsGeoJSON(amedasSnapshot, liveAmedasLayerMetric);
  }, [liveAmedasLayerMetric, amedasSnapshot]);

  const seasonCitiesGeoJSON = useMemo<GeoJSON.FeatureCollection | null>(() => {
    if (!climateVisible || climateMode !== 'season' || seasonDataMode !== 'live') return null;
    if (season !== 'spring' && season !== 'autumn') return null;
    return toSeasonCitiesGeoJSON(season, liveSakura, liveKoyo);
  }, [climateVisible, climateMode, seasonDataMode, season, liveSakura, liveKoyo]);

  const reachabilityStationMap = useMemo<Map<string, StationReachability> | null>(
    () => (reachabilityOriginId && chronotrainsMod ? chronotrainsMod.computeStationReachability(reachabilityOriginId) : null),
    [reachabilityOriginId, chronotrainsMod]
  );

  const reachabilityAttractionMap = useMemo<Map<string, AttractionReachability> | null>(
    () => (reachabilityStationMap && chronotrainsMod ? chronotrainsMod.computeAttractionReachability(attractions, reachabilityStationMap) : null),
    [attractions, reachabilityStationMap, chronotrainsMod]
  );

  const allowedLiveRouteIds = useMemo<ReadonlySet<string> | null>(() => {
    if (!isTransitLayerActive) return new Set<string>();
    if (!passFilterState) return null;
    const set = new Set<string>();
    for (const id of passFilterState.coveredIds) {
      set.add(id.replace(/-(east|west|south|north)$/, ''));
    }
    for (const seg of passFilterState.coveredPrivateSegments) {
      if (seg !== '__none__') {
        set.add(seg.replace(/-(east|west|south|north)$/, ''));
      }
    }
    return set;
  }, [isTransitLayerActive, passFilterState]);

  const showRailStations = isTransitLayerActive || !!effectiveHighlight?.active || !!reachabilityOriginId;

  const visibleRouteIdsForStations = useMemo<ReadonlySet<string> | null>(() => {
    if (!isTransitLayerActive || !isRouteFilterActive || !railCalendarMod) return null;
    const set = new Set<string>();
    for (const f of routesGeoJSON.features) {
      const rk = getRouteKey(f.properties ?? {});
      if (rk) set.add(rk);
    }
    return set;
  }, [isTransitLayerActive, isRouteFilterActive, railCalendarMod, routesGeoJSON]);

  const railStationsGeoJSON = useMemo<GeoJSON.FeatureCollection<GeoJSON.Point>>(() => {
    if (!showRailStations) return EMPTY_POINT_FC;
    const tripIds = new Set(effectiveHighlight?.active ? effectiveHighlight.stationIds : []);
    const hoveredIds = new Set(effectiveHighlight?.active ? effectiveHighlight.hoveredStationIds : []);
    return toRailStationsGeoJSON({
      selectedStationId: selectedRailStationId,
      selectedRouteId,
      selectedJrPassId,
      tripEndpointIds: tripIds,
      hoveredTripEndpointIds: hoveredIds,
      visibleRouteIds: visibleRouteIdsForStations,
      reachabilityMap: reachabilityStationMap,
      reachabilityOriginId,
      reachabilityMaxMinutes,
      stationNames: locData?.stations,
      originLabel: ORIGIN_LABELS[locale],
      boundaryLabel: BOUNDARY_LABELS[locale],
    });
  }, [
    showRailStations,
    selectedRailStationId,
    selectedRouteId,
    selectedJrPassId,
    effectiveHighlight,
    visibleRouteIdsForStations,
    reachabilityStationMap,
    reachabilityOriginId,
    reachabilityMaxMinutes,
    locData,
    locale,
  ]);

  const interactiveLayers = useMemo(() => {
    const ids: string[] = [];
    if (liveTrainsEnabled && isTransitLayerActive) ids.push(LIVE_TRAINS_HIT_LAYER_ID);
    if (showRailStations) ids.push(...STATION_HIT_LAYER_IDS);
    if (scenicOverlay.points.features.length > 0) ids.push(SCENIC_RIBBON_HIT_LAYER_ID);
    // NOTE: train-routes-hit is intentionally excluded from interactiveLayerIds so react-map-gl
    // does not run queryRenderedFeatures on every mousemove; route hit-testing runs in rAF & onClick.
    if (amedasStationsGeoJSON) {
      ids.push('amedas-stations-hit-primary', 'amedas-stations-hit-minor');
    }
    if (seasonCitiesGeoJSON) {
      ids.push('season-cities-hit');
    }
    return ids;
  }, [liveTrainsEnabled, showRailStations, scenicOverlay.points.features.length, isTransitLayerActive, amedasStationsGeoJSON, seasonCitiesGeoJSON]);

  const mapboxToken = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;

  const routesReadyForSplash = !needsAnyRoutes || routes !== null || routesSettled;

  useEffect(() => {
    if (!mapLoaded || !routesReadyForSplash || mapIdle) return;
    const map = mapRef.current?.getMap();
    if (!map) {
      const t = window.setTimeout(() => setMapIdle(true), 0);
      return () => window.clearTimeout(t);
    }
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      setMapIdle(true);
    };
    const onIdle = () => finish();
    map.once('idle', onIdle);
    const safetyTimer = window.setTimeout(finish, 1500);
    return () => {
      settled = true;
      map.off('idle', onIdle);
      window.clearTimeout(safetyTimer);
    };
  }, [mapLoaded, routesReadyForSplash, mapIdle]);

  useEffect(() => {
    if ((mounted && !mapboxToken) || (mapLoaded && routesReadyForSplash && mapIdle)) {
      onMapReady?.();
    }
  }, [mapLoaded, routesReadyForSplash, mapIdle, mounted, mapboxToken, onMapReady]);

  useEffect(() => {
    return () => {
      if (paperRestoreTimerRef.current !== null) {
        window.clearTimeout(paperRestoreTimerRef.current);
      }
      if (hoverRafRef.current !== null) {
        window.cancelAnimationFrame(hoverRafRef.current);
      }
      paperIdleListenerRef.current?.();
      document.documentElement.classList.remove('is-map-moving');
      deferredBasemapCleanupRef.current?.();
    };
  }, []);

  // Keep stationary live-train tooltip synced to the exact train instance after each setData frame renders
  useEffect(() => {
    if (!hoveredTrain) return;
    const activeInstanceId = hoveredTrain.instanceId;
    let cancelled = false;
    let detachPending: (() => void) | null = null;

    const clearPending = () => {
      detachPending?.();
      detachPending = null;
    };

    const inspectRenderedFrame = () => {
      if (cancelled) return;
      const map = mapRef.current?.getMap();
      if (!map || !map.getLayer(LIVE_TRAINS_HIT_LAYER_ID)) {
        setHoveredTrain(null);
        return;
      }
      try {
        const { x, y } = hoveredTrainPosRef.current;
        const hits = map.queryRenderedFeatures([x, y], { layers: [LIVE_TRAINS_HIT_LAYER_ID] });
        const match = hits.find((f) => String(f.properties?.instanceId ?? '') === activeInstanceId);
        if (!match?.properties) {
          setHoveredTrain(null);
          return;
        }
        const nextPct = Number(match.properties.progressPct ?? 0);
        hoveredTrainProgressValueRef.current = nextPct;
        if (hoveredTrainProgressRef.current) {
          hoveredTrainProgressRef.current.textContent = `${nextPct}%`;
        }
      } catch {
        // Ignore transient style-reload query errors
      }
    };

    const unsub = liveTrainClock.subscribe(() => {
      if (cancelled) return;
      const map = mapRef.current?.getMap();
      if (!map) return;
      clearPending();

      const onRender = () => {
        clearPending();
        inspectRenderedFrame();
      };
      const onSourceData = (evt: { sourceId?: string; isSourceLoaded?: boolean }) => {
        if (evt.sourceId !== 'rail-live-trains-src' || !evt.isSourceLoaded) return;
        map.off('sourcedata', onSourceData);
        map.once('render', onRender);
        detachPending = () => map.off('render', onRender);
      };
      map.on('sourcedata', onSourceData);
      detachPending = () => {
        map.off('sourcedata', onSourceData);
        map.off('render', onRender);
      };
    });

    return () => {
      cancelled = true;
      clearPending();
      unsub();
    };
  }, [hoveredTrain]);

  const handleMoveStart = useCallback(() => {
    if (paperRestoreTimerRef.current !== null) {
      window.clearTimeout(paperRestoreTimerRef.current);
      paperRestoreTimerRef.current = null;
    }
    paperIdleListenerRef.current?.();
    paperIdleListenerRef.current = null;
    if (hoverRafRef.current !== null) {
      window.cancelAnimationFrame(hoverRafRef.current);
      hoverRafRef.current = null;
    }
    lastHoverPointRef.current = null;
    setHoveredRouteState(null);
    setHoveredTrain(null);
    document.documentElement.classList.add('is-map-moving');
    const el = paperOverlayRef.current;
    if (el) {
      el.style.opacity = '0';
      el.style.visibility = 'hidden';
    }
  }, [setHoveredRouteState]);

  const handleMoveEnd = useCallback(() => {
    const map = mapRef.current?.getMap();
    if (map) {
      const quantized = Math.round(map.getZoom() * 5) / 5;
      setZoomLevel((prev) => (prev === quantized ? prev : quantized));
    }
    if (paperRestoreTimerRef.current !== null) {
      window.clearTimeout(paperRestoreTimerRef.current);
      paperRestoreTimerRef.current = null;
    }
    paperIdleListenerRef.current?.();
    paperIdleListenerRef.current = null;

    const revealAfterSettle = () => {
      if (paperRestoreTimerRef.current !== null) {
        window.clearTimeout(paperRestoreTimerRef.current);
        paperRestoreTimerRef.current = null;
      }
      paperIdleListenerRef.current?.();
      paperIdleListenerRef.current = null;
      document.documentElement.classList.remove('is-map-moving');
      if (basemapTheme && basemapTheme.paperOpacity > 0) {
        const el = paperOverlayRef.current;
        if (el) {
          el.style.visibility = 'visible';
          el.style.opacity = String(basemapTheme.paperOpacity);
        }
      }
    };

    if (!map || map.areTilesLoaded()) {
      paperRestoreTimerRef.current = window.setTimeout(revealAfterSettle, 120);
      return;
    }
    const onIdle = () => revealAfterSettle();
    map.once('idle', onIdle);
    paperIdleListenerRef.current = () => map.off('idle', onIdle);
    // Safety cap so blur & paper texture never stay suspended if a tile hangs
    paperRestoreTimerRef.current = window.setTimeout(revealAfterSettle, 1200);
  }, [basemapTheme]);

  const handleLoad = useCallback((evt: MapEvent) => {
    const map = evt.target as MapboxMap & { setLanguage?: (l: string) => void; getLanguage?: () => string };
    if (typeof map.setLanguage === 'function') {
      if (typeof map.getLanguage !== 'function' || map.getLanguage() !== 'ja') {
        map.setLanguage('ja');
      }
    }
    setMapLoaded(true);
    if (basemapTheme) {
      deferredBasemapCleanupRef.current?.();
      let cancelled = false;
      const enableDem = !isConstrainedNetwork() && !isCompactViewport();
      const runDeferred = () => {
        if (!cancelled) applyDeferredBasemapTextures(map, basemapTheme, enableDem);
      };
      // Stagger DEM hillshade & ocean pattern after splash exit so they don't compete with splash video decode
      const timer = window.setTimeout(() => {
        if (typeof window.requestIdleCallback === 'function') {
          const idleId = window.requestIdleCallback(runDeferred, { timeout: 1200 });
          deferredBasemapCleanupRef.current = () => {
            cancelled = true;
            window.cancelIdleCallback(idleId);
          };
        } else {
          runDeferred();
        }
      }, 1600);
      deferredBasemapCleanupRef.current = () => {
        cancelled = true;
        window.clearTimeout(timer);
      };
    }
  }, [basemapTheme]);

  

  if (!mounted) {
    return <div className="w-full h-full bg-paper" aria-hidden="true" />;
  }

  if (!mapboxToken) {
    return (
      <div className="absolute inset-0 w-full h-full bg-neutral-900 flex items-center justify-center p-4">
        <div className="bg-neutral-800 text-white p-6 rounded-xl border border-neutral-700 shadow-2xl max-w-md w-full text-center">
          <h2 className="text-xl font-semibold mb-2">Mapbox Token Missing</h2>
          <p className="text-neutral-400 text-sm mb-4 leading-relaxed">
            Please configure your <code className="bg-black/50 px-1.5 py-0.5 rounded text-neutral-300 font-mono">NEXT_PUBLIC_MAPBOX_TOKEN</code> in the <code className="bg-black/50 px-1.5 py-0.5 rounded text-neutral-300 font-mono">.env.local</code> file.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="absolute inset-0 w-full h-full bg-[#faf9f6]" style={basemapTheme ? { backgroundColor: basemapTheme.land } : undefined}>
      <MapGL
        ref={setMapRef}
        id="main-map"
        mapLib={mapboxgl}
        reuseMaps
        language="ja"
        initialViewState={INITIAL_VIEW_STATE}
        onMoveStart={handleMoveStart}
        onMoveEnd={handleMoveEnd}
        onLoad={handleLoad}
        onError={(evt) => {
          console.warn('[Mapbox Notice]', evt.error?.message || evt);
        }}
        mapStyle="mapbox://styles/mapbox/outdoors-v12"
        mapboxAccessToken={mapboxToken}
        style={{ width: '100%', height: '100%' }}
        interactiveLayerIds={interactiveLayers}
        onClick={(e) => {
          const liveTrainFeature = e.features?.find((f) => f.layer?.id === LIVE_TRAINS_HIT_LAYER_ID);
          const liveRouteId = liveTrainFeature?.properties?.routeId;
          if (typeof liveRouteId === 'string') {
            setSelectedRailStationId(null);
            setSelectedRouteId(liveRouteId);
            return;
          }
          const railStationFeature = e.features?.find((f) => f.layer?.id?.startsWith('rail-stations-hit'));
          const railHitId = railStationFeature?.properties?.id;
          if (typeof railHitId === 'string') {
            setSelectedRailStationId(railHitId);
            return;
          }
          const scenicFeature = e.features?.find((f) => f.layer?.id === SCENIC_RIBBON_HIT_LAYER_ID);
          if (scenicFeature?.properties) {
            const props = scenicFeature.properties as Record<string, unknown>;
            const camLng = Number(props.camLng);
            const camLat = Number(props.camLat);
            const camZoom = Number(props.camZoom);
            if (Number.isFinite(camLng) && Number.isFinite(camLat)) {
              const reduceMotion = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
              mapRef.current?.flyTo({
                center: [camLng, camLat],
                zoom: Number.isFinite(camZoom) ? camZoom : 9.8,
                pitch: Number.isFinite(Number(props.camPitch)) ? Number(props.camPitch) : 44,
                bearing: Number.isFinite(Number(props.camBearing)) ? Number(props.camBearing) : 0,
                duration: reduceMotion ? 0 : 1200,
                essential: true,
              });
              return;
            }
          }
          const routeMap = e.target;
          if (routeMap.getLayer('train-routes-hit')) {
            const routeHits = routeMap.queryRenderedFeatures(e.point, { layers: ['train-routes-hit'] });
            const p = pickCoveredRouteFeature(routeHits);
            if (p) {
              setSelectedRailStationId(null);
              setSelectedRouteId(getRouteKey(p));
              return;
            }
          }
          if (selectedRailStationId) {
            setSelectedRailStationId(null);
          }
          if (liveAmedasLayerMetric && amedasSnapshot) {
            const stationFeature = e.features?.find((f) => f.layer?.id?.startsWith('amedas-stations-hit'));
            const hitId = stationFeature?.properties?.id;
            if (typeof hitId === 'string') {
              setSelectedStationId(hitId);
              return;
            }
            const nearest = findNearestStation(amedasSnapshot, e.lngLat.lng, e.lngLat.lat);
            setSelectedStationId(nearest ? nearest.id : null);
            return;
          }
          if (seasonCitiesGeoJSON) {
            const cityFeature = e.features?.find((f) => f.layer?.id === 'season-cities-hit');
            const hitId = cityFeature?.properties?.id;
            if (typeof hitId === 'string') {
              setSelectedSeasonCityId(hitId);
              return;
            }
            const cities: { id: string; lat: number; lon: number }[] | undefined =
              season === 'spring' ? liveSakura?.cities : liveKoyo?.cities;
            if (cities) {
              const nearest = findNearestSeasonCity(cities, e.lngLat.lng, e.lngLat.lat);
              setSelectedSeasonCityId(nearest ? nearest.id : null);
            }
          }
        }}
        onMouseMove={(e) => {
          if (document.documentElement.classList.contains('is-map-moving')) return;
          const trainHits = e.features?.filter((f) => f.layer?.id === LIVE_TRAINS_HIT_LAYER_ID);
          let liveTrainFeature = trainHits?.[0];
          if (trainHits && trainHits.length > 1) {
            let bestDistSq = Infinity;
            for (const f of trainHits) {
              const coords = (f.geometry as GeoJSON.Point | undefined)?.coordinates;
              if (!coords) continue;
              const projected = e.target.project([coords[0], coords[1]]);
              const dx = projected.x - e.point.x;
              const dy = projected.y - e.point.y;
              const d2 = dx * dx + dy * dy;
              if (d2 < bestDistSq) {
                bestDistSq = d2;
                liveTrainFeature = f;
              }
            }
          }
          if (liveTrainFeature?.properties) {
            const props = liveTrainFeature.properties as Record<string, unknown>;
            if (hoverRafRef.current !== null) {
              window.cancelAnimationFrame(hoverRafRef.current);
              hoverRafRef.current = null;
            }
            lastHoverPointRef.current = null;
            e.target.getCanvas().style.cursor = 'pointer';
            setHoveredRouteState(null);
            hoveredTrainPosRef.current = { x: e.point.x, y: e.point.y };
            if (hoveredTrainTooltipRef.current) {
              positionHoveredTrainTooltip(hoveredTrainTooltipRef.current, e.point.x, e.point.y);
            }
            const nextInstanceId = String(props.instanceId ?? props.serviceId ?? '');
            const nextServiceId = String(props.serviceId ?? '');
            const nextTrainName = String(props.trainName ?? '');
            const nextDirectionLabel = String(props.directionLabel ?? '');
            const nextDepLabel = String(props.depLabel ?? '');
            const nextArrLabel = String(props.arrLabel ?? '');
            const nextProgressPct = Number(props.progressPct ?? 0);
            const nextScheduleNote = String(props.scheduleNote ?? '');
            hoveredTrainProgressValueRef.current = nextProgressPct;
            if (hoveredTrainProgressRef.current) {
              hoveredTrainProgressRef.current.textContent = `${nextProgressPct}%`;
            }
            setHoveredTrain((prev) => {
              if (
                prev &&
                prev.instanceId === nextInstanceId &&
                prev.serviceId === nextServiceId &&
                prev.trainName === nextTrainName &&
                prev.directionLabel === nextDirectionLabel &&
                prev.depLabel === nextDepLabel &&
                prev.arrLabel === nextArrLabel &&
                prev.scheduleNote === nextScheduleNote
              ) {
                return prev;
              }
              return {
                instanceId: nextInstanceId,
                serviceId: nextServiceId,
                trainName: nextTrainName,
                directionLabel: nextDirectionLabel,
                depLabel: nextDepLabel,
                arrLabel: nextArrLabel,
                progressPct: nextProgressPct,
                scheduleNote: nextScheduleNote,
              };
            });
            return;
          }
          if (hoveredTrain) setHoveredTrain(null);
          const px = e.point.x;
          const py = e.point.y;
          const prevPt = lastHoverPointRef.current;
          if (prevPt && Math.abs(px - prevPt.x) < 4 && Math.abs(py - prevPt.y) < 4) {
            return;
          }
          lastHoverPointRef.current = { x: px, y: py };
          const hasRailStation = !!e.features?.some((f) => f.layer?.id?.startsWith('rail-stations-hit'));
          const hasScenic = !!e.features?.some((f) => f.layer?.id === SCENIC_RIBBON_HIT_LAYER_ID);
          const hasOtherPoint = !!e.features?.some((f) => f.layer?.id?.startsWith('amedas-stations-hit') || f.layer?.id === 'season-cities-hit');
          const map = e.target;
          const canvas = map.getCanvas();
          if (hoverRafRef.current !== null) {
            window.cancelAnimationFrame(hoverRafRef.current);
          }
          hoverRafRef.current = window.requestAnimationFrame(() => {
            hoverRafRef.current = null;
            let routeId: string | null = null;
            if (!hasRailStation && map.getLayer('train-routes-hit')) {
              const routeHits = map.queryRenderedFeatures([px, py], { layers: ['train-routes-hit'] });
              const p = pickCoveredRouteFeature(routeHits);
              routeId = p ? getRouteKey(p) : null;
            }
            const hasPoint = hasRailStation || hasScenic || (!routeId && hasOtherPoint);
            canvas.style.cursor = routeId || hasPoint ? 'pointer' : '';
            setHoveredRouteState(routeId);
          });
        }}
        onMouseLeave={(e) => {
          if (hoverRafRef.current !== null) {
            window.cancelAnimationFrame(hoverRafRef.current);
            hoverRafRef.current = null;
          }
          lastHoverPointRef.current = null;
          e.target.getCanvas().style.cursor = '';
          setHoveredRouteState(null);
          setHoveredTrain(null);
        }}
      >
        {/* NOTE: Season overlay is now added imperatively via useEffect above. */}
        {/* Do NOT add a declarative <Source>/<Layer> for the season overlay here. */}

        <ScenicCorridorAura data={scenicOverlay.lines} />

        <RouteLayers
          data={routesGeoJSON}
          opacity={routeOpacity}
          glowOpacity={routeGlowOpacity}
          labelOpacity={routeLabelOpacity}
        />

        <ScenicCorridorPins data={scenicOverlay.points} />

        <StationLayers
          data={railStationsGeoJSON}
          visible={showRailStations}
          reachabilityActive={!!reachabilityStationMap}
        />

        <LiveTrainsLayer
          visible={liveTrainsEnabled && isTransitLayerActive}
          routes={routes}
          season={season}
          railCategory={railCategory}
          onlyOperatingInSeason={onlyOperatingInSeason}
          allowedRouteIds={allowedLiveRouteIds}
        />

        {amedasStationsGeoJSON && liveAmedasLayerMetric && (
          <AmedasLayer
            data={amedasStationsGeoJSON}
            metric={liveAmedasLayerMetric}
            selectedStationId={selectedStationId}
          />
        )}

        {seasonCitiesGeoJSON && (season === 'spring' || season === 'autumn') && (
          <SeasonCitiesLayer
            data={seasonCitiesGeoJSON}
            season={season}
            selectedCityId={selectedSeasonCityId}
          />
        )}
        
        <PoiMarkers
          pois={visiblePOIs}
          activeSeason={season}
          zoomLevel={zoomLevel}
          selectedId={selectedPOI?.id}
          onSelect={setSelectedPOI}
          reachabilityMap={reachabilityAttractionMap}
          reachabilityMaxMinutes={reachabilityMaxMinutes}
        />
      </MapGL>
      {basemapTheme && basemapTheme.paperOpacity > 0 && (
        <div
          ref={paperOverlayRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[1] transition-opacity duration-150"
          style={{
            backgroundImage: "url('/textures/watercolor_paper.webp')",
            backgroundRepeat: 'repeat',
            backgroundSize: '360px 360px',
            mixBlendMode: 'multiply',
            opacity: basemapTheme.paperOpacity,
          }}
        />
      )}
      {hoveredTrain && (() => {
        const locTrain = locData?.liveTrains?.[hoveredTrain.serviceId];
        return (
        <div
          ref={setHoveredTrainTooltipEl}
          className="pointer-events-none fixed left-0 top-0 z-50 max-w-[260px] rounded-2xl glass-clear px-3.5 py-2.5 text-[11.5px] text-ink will-change-transform"
        >
          <div className="font-serif font-bold text-[13px] text-ink">{locTrain?.trainName ?? hoveredTrain.trainName}</div>
          <div className="text-ink-2 mt-0.5 flex items-center justify-between gap-2">
            <span>{locTrain?.directionLabel ?? hoveredTrain.directionLabel}</span>
            <span ref={setHoveredTrainProgressEl} className="tabular-nums font-medium text-clay" />
          </div>
          <div className="text-[11px] text-muted tabular-nums mt-0.5">
            {hoveredTrain.depLabel} {t.map.depLabel} → {hoveredTrain.arrLabel} {t.map.arrLabel}
          </div>
          <div className="text-[10.5px] text-faint mt-1 leading-snug">{locTrain?.scheduleNote ?? hoveredTrain.scheduleNote}</div>
        </div>
        );
      })()}
    </div>
  );
}

export default memo(Map);
