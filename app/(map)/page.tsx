"use client";

import { useState, useCallback, useEffect, useMemo, useRef, type CSSProperties } from "react";
import dynamic from "next/dynamic";
import { useMapState, ATTRACTION_BY_ID, Attraction, getRouteKey, type Season, type SeasonDataMode } from "@/hooks/useMapState";
import { useExtraMessages } from "@/lib/i18n/ui";
import { getActiveThemeTokens } from "@/lib/landmarks";
import { fetchAmedasWithFallback, type AmedasSnapshot } from "@/lib/amedas";
import {
  fetchLiveKoyoWithFallback,
  fetchLiveSakuraWithFallback,
  type LiveKoyoSnapshot,
  type LiveSakuraSnapshot,
} from "@/lib/liveSeasons";
import { decodeItineraryFromHash, SharedItinerary, tripActions, useTrip } from "@/hooks/useTrip";
import { FARE_LEG_BY_ID } from "@/data/fare_legs";
import { JR_PASSES } from "@/data/jr_passes";
import { getRouteBounds, loadRoutes } from "@/lib/routesData";
import { findStationByName, STATION_BY_ID } from "@/lib/stationsData";
import type { RailPathResult } from "@/lib/railPathfinder";
import { seasonClock } from "@/lib/seasonClock";
import { liveTrainClock } from "@/lib/liveTrainClock";
import {
  getTokyoNowMinutes,
  parsePlainDate,
  plainDateToDoy,
  seasonFromMonth,
  type RailCategory,
} from "@/lib/plainDate";
import type { TripHighlightState } from "@/components/Map";
import SplashScreen from "@/components/SplashScreen";
import SeasonAtmosphereOverlay, { hasSeasonAtmosphereVideo } from "@/components/ui/SeasonAtmosphereOverlay";
import Navbar from "@/components/Navbar";
import RegionalDock from "@/components/RegionalDock";
import ControlPanel from "@/components/ControlPanel";
import SearchBox from "@/components/SearchBox";
import { MapProvider } from "react-map-gl/mapbox";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

// Split ~1.8 MB mapbox-gl chunk out of initial hydration so the splash poster renders immediately
const Map = dynamic(() => import("@/components/Map"), {
  ssr: false,
  loading: () => <div className="w-full h-full bg-paper" aria-hidden="true" />,
});

// Lazy-load secondary drawers and panels that are closed on initial load to shrink critical JS
const PathfinderBar = dynamic(() => import("@/components/PathfinderBar"), { ssr: false });
const TripPanel = dynamic(() => import("@/components/TripPanel"), { ssr: false });
const StationPopover = dynamic(() => import("@/components/StationPopover"), { ssr: false });
const AttractionDrawer = dynamic(() => import("@/components/AttractionDrawer"), { ssr: false });
const RouteDrawer = dynamic(() => import("@/components/RouteDrawer"), { ssr: false });

const INACTIVE_TRIP_HIGHLIGHT: TripHighlightState = {
  active: false,
  routeIds: [],
  stationIds: [],
  hoveredRouteIds: [],
  hoveredStationIds: [],
  fitRequest: null,
};

export default function Home() {
  const [isUiVisible, setIsUiVisible] = useState(true);
  const [atmosphereEnabled, setAtmosphereEnabled] = useState(true);
  const [isMapReady, setIsMapReady] = useState(false);
  const handleMapReady = useCallback(() => setIsMapReady(true), []);
  const ex = useExtraMessages();

  const { 
    season, 
    setSeason, 
    climateVisible,
    setClimateVisible,
    climateMode,
    setClimateMode,
    seasonDataMode,
    setSeasonDataMode,
    selectedSeasonCityId,
    setSelectedSeasonCityId,
    amedasMetric,
    setAmedasMetric,
    selectedStationId,
    setSelectedStationId,
    attractions,
    selectedPOI,
    setSelectedPOI,
    clearSelectedPOI,
    isPOIVisibleInSeason,
    activeLayers,
    toggleLayer,
    enableLayer,
    isTransitLayerActive,
    selectedRouteId,
    setSelectedRouteId,
    clearSelectedRoute,
    selectedJrPassId,
    setSelectedJrPassId
  } = useMapState({ initialLayers: ['transit'] });

  const [amedasSnapshot, setAmedasSnapshot] = useState<AmedasSnapshot | null>(null);
  const [amedasLoading, setAmedasLoading] = useState(false);
  const [amedasError, setAmedasError] = useState<string | null>(null);
  const [liveSakura, setLiveSakura] = useState<LiveSakuraSnapshot | null>(null);
  const [liveKoyo, setLiveKoyo] = useState<LiveKoyoSnapshot | null>(null);
  const [phenologyLoading, setPhenologyLoading] = useState(false);
  const [phenologyError, setPhenologyError] = useState<string | null>(null);

  const loadAmedas = useCallback(async (force = false) => {
    setAmedasLoading(true);
    setAmedasError(null);
    try {
      const res = await fetchAmedasWithFallback(force);
      if (res.snapshot) {
        setAmedasSnapshot(res.snapshot);
      }
      if (res.error) {
        console.error('[AMeDAS] Fetch failed:', res.error);
        setAmedasError(ex.errors.amedasFetch);
      }
    } finally {
      setAmedasLoading(false);
    }
  }, [ex.errors.amedasFetch]);

  const loadSakura = useCallback(async (force = false) => {
    if (!force && liveSakura && !liveSakura.isFallback) return;
    setPhenologyLoading(true);
    setPhenologyError(null);
    try {
      const res = await fetchLiveSakuraWithFallback(force);
      setLiveSakura(res.snapshot);
      if (res.usedFallback) {
        console.error('[Sakura] Fetch failed, using normals fallback:', res.error);
        setPhenologyError(ex.errors.sakuraFetch);
      }
    } finally {
      setPhenologyLoading(false);
    }
  }, [liveSakura, ex.errors.sakuraFetch]);

  const loadKoyo = useCallback(async (force = false) => {
    if (!force && liveKoyo && !liveKoyo.isFallback) return;
    setPhenologyLoading(true);
    setPhenologyError(null);
    try {
      const res = await fetchLiveKoyoWithFallback(force);
      setLiveKoyo(res.snapshot);
      if (res.usedFallback) {
        console.error('[Koyo] Fetch failed, using normals fallback:', res.error);
        setPhenologyError(ex.errors.koyoFetch);
      }
    } finally {
      setPhenologyLoading(false);
    }
  }, [liveKoyo, ex.errors.koyoFetch]);

  const handleRetryPhenology = useCallback(() => {
    if (season === 'spring') {
      void loadSakura(true);
    } else if (season === 'autumn') {
      void loadKoyo(true);
    }
  }, [season, loadSakura, loadKoyo]);

  const handleSwitchToNormals = useCallback(() => {
    setClimateMode('season');
    setSeasonDataMode('normals');
    setSelectedStationId(null);
    setSelectedSeasonCityId(null);
  }, [setClimateMode, setSeasonDataMode, setSelectedStationId, setSelectedSeasonCityId]);

  const syncSeasonSource = useCallback((targetSeason: Season, targetDataMode: SeasonDataMode) => {
    if (targetDataMode !== 'live') return;
    if (targetSeason === 'spring') {
      void loadSakura();
    } else if (targetSeason === 'autumn') {
      void loadKoyo();
    } else if (!amedasSnapshot && !amedasLoading) {
      void loadAmedas(false);
    }
  }, [loadSakura, loadKoyo, amedasSnapshot, amedasLoading, loadAmedas]);

  const handleClimateVisibleChange = useCallback((visible: boolean) => {
    setClimateVisible(visible);
    if (!visible) {
      setSelectedStationId(null);
      setSelectedSeasonCityId(null);
      return;
    }
    if (climateMode === 'amedas') {
      if (!amedasSnapshot && !amedasLoading) void loadAmedas(false);
    } else {
      syncSeasonSource(season, seasonDataMode);
    }
  }, [setClimateVisible, setSelectedStationId, setSelectedSeasonCityId, climateMode, amedasSnapshot, amedasLoading, loadAmedas, syncSeasonSource, season, seasonDataMode]);

  const handleClimateModeChange = useCallback((mode: 'season' | 'amedas') => {
    setClimateMode(mode);
    setClimateVisible(true);
    if (mode === 'amedas') {
      if (!amedasSnapshot && !amedasLoading) void loadAmedas(false);
    } else {
      syncSeasonSource(season, seasonDataMode);
    }
  }, [setClimateMode, setClimateVisible, amedasSnapshot, amedasLoading, loadAmedas, syncSeasonSource, season, seasonDataMode]);

  const handleSeasonChange = useCallback((next: Season) => {
    setSeason(next);
    syncSeasonSource(next, seasonDataMode);
  }, [setSeason, syncSeasonSource, seasonDataMode]);

  const handleSeasonDataModeChange = useCallback((mode: SeasonDataMode) => {
    setSeasonDataMode(mode);
    syncSeasonSource(season, mode);
  }, [setSeasonDataMode, syncSeasonSource, season]);

  const selectedStation = useMemo(
    () => (amedasSnapshot && selectedStationId
      ? amedasSnapshot.stations.find((s) => s.id === selectedStationId) ?? null
      : null),
    [amedasSnapshot, selectedStationId]
  );

  const selectedSakuraCity = useMemo(
    () => (liveSakura && selectedSeasonCityId
      ? liveSakura.cities.find((c) => c.id === selectedSeasonCityId) ?? null
      : null),
    [liveSakura, selectedSeasonCityId]
  );

  const selectedKoyoCity = useMemo(
    () => (liveKoyo && selectedSeasonCityId
      ? liveKoyo.cities.find((c) => c.id === selectedSeasonCityId) ?? null
      : null),
    [liveKoyo, selectedSeasonCityId]
  );

  const enableBaseLayer = useCallback(() => {
    enableLayer('base');
  }, [enableLayer]);

  const enableTransitLayer = useCallback(() => {
    enableLayer('transit');
  }, [enableLayer]);

  const trip = useTrip();
  const [isTripOpen, setIsTripOpen] = useState(false);
  const [pendingImport, setPendingImport] = useState<SharedItinerary | null>(null);
  const [selectedRailStationId, setSelectedRailStationId] = useState<string | null>(null);
  const [focusedTripDay, setFocusedTripDay] = useState<number | null>(null);
  const [keepMapHighlight, setKeepMapHighlight] = useState(false);
  const [hoveredTripLegUid, setHoveredTripLegUid] = useState<string | null>(null);
  const [tripFitRequest, setTripFitRequest] = useState<{ key: number; bounds: [number, number, number, number] } | null>(null);
  const [railCategory, setRailCategory] = useState<RailCategory>('all');
  const [onlyOperatingInSeason, setOnlyOperatingInSeason] = useState(true);
  const prefersReducedMotion = useReducedMotion();

  // Phase 6: A -> B rail pathfinder state & URL deep-link sync guard
  const [pathFromId, setPathFromId] = useState<string | null>(null);
  const [pathToId, setPathToId] = useState<string | null>(null);
  const urlReadyRef = useRef(false);
  const defaultSeasonRef = useRef<Season>('spring');
  const [railPathState, setRailPathState] = useState<{
    key: string;
    result: RailPathResult | null;
  } | null>(null);
  const railPathKey = pathFromId && pathToId ? `${pathFromId}|${pathToId}` : null;

  useEffect(() => {
    if (!pathFromId || !pathToId || !railPathKey) return;
    let cancelled = false;
    import("@/lib/railPathfinder")
      .then(({ findRailPath }) => {
        if (!cancelled) {
          setRailPathState({ key: railPathKey, result: findRailPath(pathFromId, pathToId) });
        }
      })
      .catch((err) => console.error('[Pathfinder] Load failed:', err));
    return () => { cancelled = true; };
  }, [pathFromId, pathToId, railPathKey]);

  const activeRailPath =
    railPathKey && railPathState?.key === railPathKey ? railPathState.result : null;

  const pathHighlight = useMemo(
    () =>
      activeRailPath
        ? { routeIds: activeRailPath.routeIds, stationIds: activeRailPath.stationIds }
        : null,
    [activeRailPath]
  );

  const handleSetPathFrom = useCallback((stationId: string) => {
    enableTransitLayer();
    setPathFromId(stationId);
  }, [enableTransitLayer]);

  const handleSetPathTo = useCallback((stationId: string) => {
    enableTransitLayer();
    setPathToId(stationId);
  }, [enableTransitLayer]);

  const handleStartPathfinding = useCallback((fromId: string, toId: string) => {
    enableTransitLayer();
    setPathFromId(fromId);
    setPathToId(toId);
    setSelectedRailStationId(null);
  }, [enableTransitLayer]);

  // Phase 3.1: Chronotrains reachability state
  const [reachabilityOriginId, setReachabilityOriginId] = useState<string | null>(null);
  const [reachabilityMaxMinutes, setReachabilityMaxMinutes] = useState<number | null>(null);

  const handleSetReachabilityOrigin = useCallback((hubId: string | null) => {
    setReachabilityOriginId(hubId);
    if (hubId) enableTransitLayer();
  }, [enableTransitLayer]);

  // Phase 3.2: Timetable-interpolated live train simulation (default OFF per static-first design)
  const [liveTrainsEnabled, setLiveTrainsEnabled] = useState(false);
  const [liveTrainsPlaying, setLiveTrainsPlaying] = useState(true);
  const [liveTrainsSpeed, setLiveTrainsSpeed] = useState<1 | 60 | 300>(60);

  const handleToggleLiveTrains = useCallback(() => {
    const next = !liveTrainsEnabled;
    setLiveTrainsEnabled(next);
    if (next) {
      enableTransitLayer();
      liveTrainClock.set(getTokyoNowMinutes());
      setLiveTrainsPlaying(!prefersReducedMotion);
    }
  }, [liveTrainsEnabled, enableTransitLayer, prefersReducedMotion]);

  useEffect(() => {
    if (!liveTrainsEnabled || !liveTrainsPlaying) return;
    const tickMs = 250;
    const stepMinutes = (liveTrainsSpeed / 60) * (tickMs / 1000);
    const id = window.setInterval(() => {
      if (document.hidden) return;
      liveTrainClock.set((liveTrainClock.get() + stepMinutes) % 1440);
    }, tickMs);
    return () => window.clearInterval(id);
  }, [liveTrainsEnabled, liveTrainsPlaying, liveTrainsSpeed]);

  const handleSyncSeasonToDate = useCallback((isoDate: string) => {
    const pd = parsePlainDate(isoDate);
    if (!pd) return;
    const nextSeason = seasonFromMonth(pd.month);
    setSeason(nextSeason);
    setClimateVisible(true);
    setClimateMode('season');
    syncSeasonSource(nextSeason, seasonDataMode);
    const rawDoy = plainDateToDoy(pd);
    const clampedDoy =
      nextSeason === 'spring'
        ? Math.max(15, Math.min(151, rawDoy))
        : nextSeason === 'autumn'
          ? Math.max(258, Math.min(365, rawDoy))
          : rawDoy;
    seasonClock.set(clampedDoy);
  }, [setSeason, setClimateVisible, setClimateMode, syncSeasonSource, seasonDataMode]);

  const closeTrip = useCallback(() => {
    setIsTripOpen(false);
    setHoveredTripLegUid(null);
  }, []);

  // Global shortcut: restore UI panels if user presses Cmd/Ctrl+K while in immersion mode
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k' && !isUiVisible) {
        e.preventDefault();
        setIsUiVisible(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isUiVisible]);

  // Share links carry the itinerary in the hash: #trip=... or #tripz=... (on load, or pasted into an open tab)
  useEffect(() => {
    let cancelled = false;
    let seq = 0;
    const readHash = () => {
      const currentSeq = ++seq;
      const hash = window.location.hash;
      if (!/^#tripz?=/.test(hash)) return;
      void decodeItineraryFromHash(hash).then((shared) => {
        if (cancelled || currentSeq !== seq || !shared) return;
        setPendingImport(shared);
        setIsTripOpen(true);
      });
    };
    window.addEventListener('hashchange', readHash);
    const initial = setTimeout(readHash, 0);
    return () => {
      cancelled = true;
      window.removeEventListener('hashchange', readHash);
      clearTimeout(initial);
    };
  }, []);

  const resolveImport = useCallback((accept: boolean) => {
    if (accept && pendingImport) tripActions.importItinerary(pendingImport);
    setPendingImport(null);
    history.replaceState(null, '', window.location.pathname + window.location.search);
  }, [pendingImport]);

  // URL Deep-Linking: hydrate initial query params (?route=, ?station=, ?poi=, ?pass=, ?season=, ?from=, ?to=)
  // while preserving #trip= hashes cleanly.
  useEffect(() => {
    const applySearchParams = () => {
      const params = new URLSearchParams(window.location.search);
      const calendarSeason = seasonFromMonth(new Date().getMonth() + 1);
      defaultSeasonRef.current = calendarSeason;
      const seasonParam = params.get('season');
      if (
        seasonParam === 'spring' ||
        seasonParam === 'summer' ||
        seasonParam === 'autumn' ||
        seasonParam === 'winter'
      ) {
        setSeason(seasonParam as Season);
      } else {
        setSeason(calendarSeason);
      }

      const passParam = params.get('pass');
      if (passParam && JR_PASSES.some((p) => p.id === passParam)) {
        enableTransitLayer();
        setSelectedJrPassId(passParam);
      }

      const fromParam = params.get('from');
      const toParam = params.get('to');
      if (fromParam && STATION_BY_ID[fromParam]) {
        enableTransitLayer();
        setPathFromId(fromParam);
      }
      if (toParam && STATION_BY_ID[toParam]) {
        enableTransitLayer();
        setPathToId(toParam);
      }

      const routeParam = params.get('route');
      if (routeParam) {
        enableTransitLayer();
        setSelectedRouteId(routeParam);
      }

      const stationParam = params.get('station');
      if (stationParam && STATION_BY_ID[stationParam]) {
        enableTransitLayer();
        setSelectedRailStationId(stationParam);
      }

      const poiParam = params.get('poi');
      if (poiParam) {
        const matchedPoi = ATTRACTION_BY_ID[poiParam];
        if (matchedPoi) {
          enableBaseLayer();
          setSelectedPOI(matchedPoi);
        }
      }

      urlReadyRef.current = true;
    };

    const timer = setTimeout(applySearchParams, 0);
    window.addEventListener('popstate', applySearchParams);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('popstate', applySearchParams);
    };
  }, [
    enableBaseLayer,
    enableTransitLayer,
    setSeason,
    setSelectedJrPassId,
    setSelectedPOI,
    setSelectedRouteId,
  ]);

  // Keep shareable URL query params synced with active view state while preserving #trip=
  useEffect(() => {
    if (!urlReadyRef.current) return;
    const params = new URLSearchParams(window.location.search);
    if (selectedRouteId) params.set('route', selectedRouteId);
    else params.delete('route');
    if (selectedRailStationId) params.set('station', selectedRailStationId);
    else params.delete('station');
    if (selectedPOI) params.set('poi', String(selectedPOI.id));
    else params.delete('poi');
    if (selectedJrPassId) params.set('pass', selectedJrPassId);
    else params.delete('pass');
    if (season !== defaultSeasonRef.current) params.set('season', season);
    else params.delete('season');
    if (pathFromId) params.set('from', pathFromId);
    else params.delete('from');
    if (pathToId) params.set('to', pathToId);
    else params.delete('to');

    const qs = params.toString();
    const nextUrl = `${window.location.pathname}${qs ? `?${qs}` : ''}${window.location.hash}`;
    const currentUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    if (nextUrl !== currentUrl) {
      history.replaceState(null, '', nextUrl);
    }
  }, [
    selectedRouteId,
    selectedRailStationId,
    selectedPOI,
    selectedJrPassId,
    season,
    pathFromId,
    pathToId,
  ]);

  const isPhone = () => window.matchMedia('(max-width: 639px)').matches;

  // RouteDrawer, AttractionDrawer, and TripPanel share the right edge so only one stays open at a time
  const selectPOI = useCallback((poi: Attraction | null) => {
    if (poi) {
      setIsTripOpen(false);
      setSelectedRailStationId(null);
      clearSelectedRoute();
    }
    setSelectedPOI(poi);
  }, [clearSelectedRoute, setSelectedPOI]);

  const selectRoute = useCallback((routeId: string | null) => {
    if (routeId) {
      setIsTripOpen(false);
      setSelectedRailStationId(null);
      clearSelectedPOI();
    }
    setSelectedRouteId(routeId);
  }, [clearSelectedPOI, setSelectedRouteId]);

  const selectedRailStation = selectedRailStationId ? (STATION_BY_ID[selectedRailStationId] ?? null) : null;

  const handleSelectRailStation = useCallback((stationId: string | null) => {
    setSelectedRailStationId(stationId);
    if (stationId) {
      enableTransitLayer();
    }
  }, [enableTransitLayer]);

  const openTripDrawer = useCallback(() => {
    clearSelectedRoute();
    clearSelectedPOI();
    setIsTripOpen(true);
  }, [clearSelectedRoute, clearSelectedPOI]);

  const tripHighlight = useMemo<TripHighlightState>(() => {
    const active = (isTripOpen || keepMapHighlight) && trip.legs.length > 0;
    if (!active) {
      if (!tripFitRequest) return INACTIVE_TRIP_HIGHLIGHT;
      return { active: false, routeIds: [], stationIds: [], hoveredRouteIds: [], hoveredStationIds: [], fitRequest: tripFitRequest };
    }
    const targetLegs =
      focusedTripDay !== null
        ? trip.legs.filter((l) => l.day === focusedTripDay)
        : trip.legs;
    const legsToHighlight = targetLegs.length > 0 ? targetLegs : trip.legs;

    const routeSet = new Set<string>();
    const stationSet = new Set<string>();
    for (const leg of legsToHighlight) {
      const known = leg.legId ? FARE_LEG_BY_ID[leg.legId] : undefined;
      if (known) {
        for (const rId of known.routeIds) routeSet.add(rId);
        const fromSt = findStationByName(known.from);
        const toSt = findStationByName(known.to);
        if (fromSt) stationSet.add(fromSt.id);
        if (toSt) stationSet.add(toSt.id);
      } else if (leg.routeIds) {
        for (const rId of leg.routeIds) routeSet.add(rId);
      }
    }

    const hoveredRouteSet = new Set<string>();
    const hoveredStationSet = new Set<string>();
    if (hoveredTripLegUid) {
      const hLeg = trip.legs.find((l) => l.uid === hoveredTripLegUid);
      const known = hLeg?.legId ? FARE_LEG_BY_ID[hLeg.legId] : undefined;
      if (known) {
        for (const rId of known.routeIds) hoveredRouteSet.add(rId);
        const fromSt = findStationByName(known.from);
        const toSt = findStationByName(known.to);
        if (fromSt) hoveredStationSet.add(fromSt.id);
        if (toSt) hoveredStationSet.add(toSt.id);
      } else if (hLeg?.routeIds) {
        for (const rId of hLeg.routeIds) hoveredRouteSet.add(rId);
      }
    }

    return {
      active: true,
      routeIds: Array.from(routeSet),
      stationIds: Array.from(stationSet),
      hoveredRouteIds: Array.from(hoveredRouteSet),
      hoveredStationIds: Array.from(hoveredStationSet),
      fitRequest: tripFitRequest,
    };
  }, [isTripOpen, keepMapHighlight, trip.legs, focusedTripDay, hoveredTripLegUid, tripFitRequest]);

  const handleFitTrip = useCallback((day?: number | null) => {
    const scopeLegs =
      day !== undefined && day !== null
        ? trip.legs.filter((l) => l.day === day)
        : trip.legs;
    const effectiveLegs = scopeLegs.length > 0 ? scopeLegs : trip.legs;
    if (effectiveLegs.length === 0) return;

    const routeIdSet = new Set<string>();
    const pts: [number, number][] = [];
    for (const leg of effectiveLegs) {
      const known = leg.legId ? FARE_LEG_BY_ID[leg.legId] : undefined;
      if (known) {
        for (const rId of known.routeIds) routeIdSet.add(rId);
        const fromSt = findStationByName(known.from);
        const toSt = findStationByName(known.to);
        if (fromSt) pts.push([fromSt.lng, fromSt.lat]);
        if (toSt) pts.push([toSt.lng, toSt.lat]);
      } else if (leg.routeIds) {
        for (const rId of leg.routeIds) routeIdSet.add(rId);
      }
    }

    loadRoutes()
      .then((fc) => {
        let minLng = Infinity, minLat = Infinity, maxLng = -Infinity, maxLat = -Infinity;
        for (const [lng, lat] of pts) {
          if (lng < minLng) minLng = lng;
          if (lat < minLat) minLat = lat;
          if (lng > maxLng) maxLng = lng;
          if (lat > maxLat) maxLat = lat;
        }
        if (routeIdSet.size > 0) {
          const matching = fc.features.filter((f) => routeIdSet.has(getRouteKey(f.properties ?? {})));
          const b = getRouteBounds(matching);
          if (b) {
            const [[rMinLng, rMinLat], [rMaxLng, rMaxLat]] = b;
            if (rMinLng < minLng) minLng = rMinLng;
            if (rMinLat < minLat) minLat = rMinLat;
            if (rMaxLng > maxLng) maxLng = rMaxLng;
            if (rMaxLat > maxLat) maxLat = rMaxLat;
          }
        }
        if (Number.isFinite(minLng)) {
          setTripFitRequest((prev) => ({ key: (prev?.key ?? 0) + 1, bounds: [minLng, minLat, maxLng, maxLat] }));
        }
      })
      .catch(() => {});
  }, [trip.legs]);

  const openRoute = useCallback((routeId: string) => {
    enableTransitLayer();
    selectRoute(routeId);
  }, [enableTransitLayer, selectRoute]);

  const openAttractionFromTrip = useCallback((poi: Attraction) => {
    enableBaseLayer();
    selectPOI(poi);
  }, [enableBaseLayer, selectPOI]);

  const themeTokens = useMemo(
    () => getActiveThemeTokens(season, climateMode, climateVisible),
    [season, climateMode, climateVisible]
  );

  const seasonThemeStyle = useMemo(
    () =>
      ({
        '--color-clay': themeTokens.accent,
        '--color-clay-deep': themeTokens.deep,
        '--color-clay-soft': themeTokens.soft,
      }) as CSSProperties,
    [themeTokens]
  );

  return (
    <MapProvider>
      <main
        className="w-full h-dvh relative overflow-hidden bg-paper"
        style={seasonThemeStyle}
      >
        <Map 
          season={season} 
          climateVisible={climateVisible}
          climateMode={climateMode}
          seasonDataMode={seasonDataMode}
          liveSakura={liveSakura}
          liveKoyo={liveKoyo}
          selectedSeasonCityId={selectedSeasonCityId}
          setSelectedSeasonCityId={setSelectedSeasonCityId}
          amedasMetric={amedasMetric}
          amedasSnapshot={amedasSnapshot}
          selectedStationId={selectedStationId}
          setSelectedStationId={setSelectedStationId}
          selectedRailStationId={selectedRailStationId}
          setSelectedRailStationId={handleSelectRailStation}
          isTransitLayerActive={isTransitLayerActive}
          attractions={attractions}
          selectedPOI={selectedPOI}
          setSelectedPOI={selectPOI}
          selectedRouteId={selectedRouteId}
          setSelectedRouteId={selectRoute}
          selectedJrPassId={selectedJrPassId}
          railCategory={railCategory}
          onlyOperatingInSeason={onlyOperatingInSeason}
          isPOIVisibleInSeason={isPOIVisibleInSeason}
          tripHighlight={tripHighlight}
          pathHighlight={pathHighlight}
          hasRightDrawer={!!(selectedPOI || selectedRouteId || isTripOpen)}
          reachabilityOriginId={reachabilityOriginId}
          reachabilityMaxMinutes={reachabilityMaxMinutes}
          liveTrainsEnabled={liveTrainsEnabled}
          onMapReady={handleMapReady}
        />

        <SeasonAtmosphereOverlay
          season={season}
          isImmersive={!isUiVisible}
          enabled={atmosphereEnabled}
        />

        <SplashScreen
          isMapReady={isMapReady}
          season={season}
          kigo={themeTokens.kigo || undefined}
        />

        <div className="contents no-print">
          {/* Floating Top Navbar with Brand & Immersion Toggle */}
          <Navbar 
            isUiVisible={isUiVisible} 
            setIsUiVisible={setIsUiVisible}
            onOpenTrip={openTripDrawer}
            kigo={themeTokens.kigo || undefined}
            atmosphereEnabled={atmosphereEnabled}
            onToggleAtmosphere={() => setAtmosphereEnabled((v) => !v)}
            hasSeasonAtmosphere={hasSeasonAtmosphereVideo(season)}
          />

          {/* Floating Search & Control Panels with AnimatePresence */}
          <AnimatePresence>
            {isUiVisible && (
              // Fade only: a transform here would become the containing block of the fixed panels inside
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.15, ease: 'easeOut' }}
              >
                <SearchBox 
                  enableBaseLayer={enableBaseLayer}
                  enableTransitLayer={enableTransitLayer}
                  setSelectedPOI={selectPOI}
                  clearSelectedPOI={clearSelectedPOI}
                  setSelectedRouteId={selectRoute}
                  clearSelectedRoute={clearSelectedRoute}
                  setSelectedRailStationId={handleSelectRailStation}
                  onStartPathfinding={handleStartPathfinding}
                />

                {(pathFromId || pathToId) && (
                  <PathfinderBar
                    fromStationId={pathFromId}
                    toStationId={pathToId}
                    path={activeRailPath}
                    onSwap={() => {
                      setPathFromId(pathToId);
                      setPathToId(pathFromId);
                    }}
                    onClear={() => {
                      setPathFromId(null);
                      setPathToId(null);
                    }}
                    onSelectRoute={openRoute}
                    onOpenTrip={openTripDrawer}
                  />
                )}

                <ControlPanel
                  season={season}
                  setSeason={handleSeasonChange}
                  climateVisible={climateVisible}
                  setClimateVisible={handleClimateVisibleChange}
                  climateMode={climateMode}
                  setClimateMode={handleClimateModeChange}
                  seasonDataMode={seasonDataMode}
                  setSeasonDataMode={handleSeasonDataModeChange}
                  liveSakura={liveSakura}
                  liveKoyo={liveKoyo}
                  phenologyLoading={phenologyLoading}
                  phenologyError={phenologyError}
                  selectedSakuraCity={selectedSakuraCity}
                  selectedKoyoCity={selectedKoyoCity}
                  onClearSeasonCity={() => setSelectedSeasonCityId(null)}
                  amedasMetric={amedasMetric}
                  setAmedasMetric={setAmedasMetric}
                  amedasSnapshot={amedasSnapshot}
                  amedasLoading={amedasLoading}
                  amedasError={amedasError}
                  onRefreshAmedas={() => void loadAmedas(true)}
                  onRetryPhenology={handleRetryPhenology}
                  onSwitchToNormals={handleSwitchToNormals}
                  selectedStation={selectedStation}
                  onClearStation={() => setSelectedStationId(null)}
                  activeLayers={activeLayers}
                  toggleLayer={toggleLayer}
                  selectedJrPassId={selectedJrPassId}
                  setSelectedJrPassId={setSelectedJrPassId}
                  railCategory={railCategory}
                  setRailCategory={setRailCategory}
                  onlyOperatingInSeason={onlyOperatingInSeason}
                  onToggleOnlyOperatingInSeason={() => setOnlyOperatingInSeason((v) => !v)}
                  reachabilityOriginId={reachabilityOriginId}
                  setReachabilityOriginId={handleSetReachabilityOrigin}
                  reachabilityMaxMinutes={reachabilityMaxMinutes}
                  setReachabilityMaxMinutes={setReachabilityMaxMinutes}
                  liveTrainsEnabled={liveTrainsEnabled}
                  onToggleLiveTrains={handleToggleLiveTrains}
                  liveTrainsPlaying={liveTrainsPlaying}
                  onToggleLiveTrainsPlaying={() => setLiveTrainsPlaying((p) => !p)}
                  liveTrainsSpeed={liveTrainsSpeed}
                  setLiveTrainsSpeed={setLiveTrainsSpeed}
                />

                {/* Bottom Regional Navigation Dock */}
                <RegionalDock />
              </motion.div>
            )}
          </AnimatePresence>
          
          {/* Station Info Popover */}
          {selectedRailStation && (
            <StationPopover
              station={selectedRailStation}
              selectedJrPassId={selectedJrPassId}
              hasRightDrawerOpen={!!(selectedPOI || selectedRouteId || isTripOpen)}
              reachabilityOriginId={reachabilityOriginId}
              onSetReachabilityOrigin={handleSetReachabilityOrigin}
              pathFromId={pathFromId}
              pathToId={pathToId}
              onSetPathFrom={handleSetPathFrom}
              onSetPathTo={handleSetPathTo}
              onSelectRoute={openRoute}
              onOpenTrip={openTripDrawer}
              onClose={() => setSelectedRailStationId(null)}
            />
          )}

          {/* Drawers */}
          {selectedPOI && (
            <AttractionDrawer 
              attraction={selectedPOI}
              activeSeason={season}
              liveSakura={liveSakura}
              liveKoyo={liveKoyo}
              amedasSnapshot={amedasSnapshot}
              onSelectRoute={openRoute}
              onSelectStation={handleSelectRailStation}
              onOpenTrip={openTripDrawer}
              onFocusMap={() => { if (isPhone()) clearSelectedPOI(); }}
              onClose={clearSelectedPOI}
            />
          )}

          {selectedRouteId && (
            <RouteDrawer
              routeId={selectedRouteId}
              activeSeason={season}
              onSelectStation={handleSelectRailStation}
              onClose={clearSelectedRoute}
              onOpenTrip={openTripDrawer}
            />
          )}
        </div>

        {(isTripOpen || !!pendingImport) && (
          <TripPanel
            open={isTripOpen}
            onClose={closeTrip}
            onOpenRoute={openRoute}
            onOpenAttraction={openAttractionFromTrip}
            pendingImport={pendingImport}
            onResolveImport={resolveImport}
            focusedTripDay={focusedTripDay}
            onChangeFocusedDay={setFocusedTripDay}
            keepMapHighlight={keepMapHighlight}
            onToggleKeepMapHighlight={() => setKeepMapHighlight((v) => !v)}
            onFitTrip={handleFitTrip}
            onHoverLeg={setHoveredTripLegUid}
            onSyncSeasonToDate={handleSyncSeasonToDate}
          />
        )}
      </main>
    </MapProvider>
  );
}
