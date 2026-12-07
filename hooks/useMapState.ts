"use client";

import { useState, useCallback } from 'react';
import attractionsRaw from '@/data/attractions.json';
import type { AmedasMetric } from '@/lib/seasonPaint';

export type Season = 'spring' | 'summer' | 'autumn' | 'winter';
export type ClimateMode = 'season' | 'amedas';
export type SeasonDataMode = 'live' | 'normals';

export interface Attraction {
  id: string;
  name: string;
  lng: number;
  lat: number;
  image: string;
  images?: string[];
  description: string;
  season_tags: Season[];
  category: string;
  minZoom?: number;
}

export interface RouteFeatureProperties {
  id: string;
  name: string;
  type: string;
  color: string;
  description?: string;
  laneSegmentOf?: string;
  parentRoute?: string;
  isPassSegment?: boolean;
  privateSegment?: boolean;
  passSegment?: string;
}

/**
 * A route is stored as several features (lane segments `x#2`, pass segments
 * `x-east`/`x-west`). This returns the id the detail drawer is keyed by.
 */
export function getRouteKey(p: Partial<RouteFeatureProperties>): string {
  if (p.isPassSegment && p.parentRoute) return p.parentRoute;
  return p.laneSegmentOf || p.id || '';
}

export interface RouteFeature {
  type: 'Feature';
  properties: RouteFeatureProperties;
  geometry: GeoJSON.LineString | GeoJSON.MultiLineString;
}

export interface RouteCollection {
  type: 'FeatureCollection';
  features: RouteFeature[];
}

export const ATTRACTIONS: Attraction[] = attractionsRaw as Attraction[];

export const ALL_CATEGORIES: string[] = Array.from(
  new Set(ATTRACTIONS.map((poi) => poi.category))
);

export interface UseMapStateOptions {
  initialSeason?: Season;
  initialPOI?: Attraction | null;
  initialLayers?: string[];
}

export function useMapState(options: UseMapStateOptions = {}) {
  const {
    initialSeason = 'spring',
    initialPOI = null,
    initialLayers = [],
  } = options;

  const [season, setSeason] = useState<Season>(initialSeason);
  const [climateVisible, setClimateVisible] = useState<boolean>(true);
  const [climateMode, setClimateMode] = useState<ClimateMode>('season');
  const [seasonDataMode, setSeasonDataMode] = useState<SeasonDataMode>('normals');
  const [selectedSeasonCityId, setSelectedSeasonCityId] = useState<string | null>(null);
  const [amedasMetric, setAmedasMetric] = useState<AmedasMetric>('temp');
  const [selectedStationId, setSelectedStationId] = useState<string | null>(null);
  const [selectedPOI, setSelectedPOI] = useState<Attraction | null>(initialPOI);
  const [activeLayers, setActiveLayers] = useState<string[]>(initialLayers);
  

  const [selectedRouteId, setSelectedRouteId] = useState<string | null>(null);
  const [selectedJrPassId, setSelectedJrPassId] = useState<string | null>(null);

  const clearSelectedPOI = useCallback(() => {
    setSelectedPOI(null);
  }, []);

  const clearSelectedRoute = useCallback(() => {
    setSelectedRouteId(null);
  }, []);

  const toggleLayer = useCallback((layer: string) => {
    setActiveLayers((current) => {
      if (current.includes(layer)) {
        return current.filter((l) => l !== layer);
      }
      return [...current, layer];
    });
  }, []);

  const enableLayer = useCallback((layer: string) => {
    setActiveLayers((current) => (current.includes(layer) ? current : [...current, layer]));
  }, []);

  const isLayerActive = useCallback(
    (layer: string) => {
      return activeLayers.includes(layer);
    },
    [activeLayers]
  );

  const isTransitLayerActive = isLayerActive('transit');

  const isPOIVisible = useCallback(
    (poi: Attraction, targetSeason: Season = season, filterBySeason = climateVisible) => {
      const matchesSeason = !filterBySeason || selectedPOI?.id === poi.id || poi.season_tags.includes(targetSeason);
      const matchesCategory = activeLayers.includes(poi.category);
      return matchesSeason && matchesCategory;
    },
    [season, climateVisible, activeLayers, selectedPOI?.id]
  );

  const isPOIVisibleInSeason = useCallback(
    (poi: Attraction, targetSeason: Season = season, filterBySeason = climateVisible) => {
      return isPOIVisible(poi, targetSeason, filterBySeason);
    },
    [isPOIVisible, season, climateVisible]
  );

  return {
    // Primary State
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
    selectedPOI,
    setSelectedPOI,
    activeLayers,
    setActiveLayers,
    selectedRouteId,
    setSelectedRouteId,
    selectedJrPassId,
    setSelectedJrPassId,

    // Actions & Helpers
    clearSelectedPOI,
    clearSelectedRoute,
    toggleLayer,
    enableLayer,
    isLayerActive,
    isPOIVisible,
    isPOIVisibleInSeason,
    isTransitLayerActive,

    // Data references
    attractions: ATTRACTIONS,
    allCategories: ALL_CATEGORIES,
  };
}

export type MapState = ReturnType<typeof useMapState>;

