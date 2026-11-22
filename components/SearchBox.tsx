"use client";

import { useState, useEffect, useRef, useMemo, useId } from 'react';
import { Search, Command, Compass, MapPin, TrainFront, X } from 'lucide-react';
import SafeImage from '@/components/SafeImage';
import { useMap } from 'react-map-gl/mapbox';
import { motion, AnimatePresence } from 'framer-motion';
import { ATTRACTIONS, Attraction, RouteFeature, getRouteKey } from '@/hooks/useMapState';
import { ROUTE_TRANSLATIONS } from '@/data/routeTranslations';
import { getRouteBounds, loadLowResRoutes } from '@/lib/routesData';
import { getAttractionCover, splitLandmarkName } from '@/lib/landmarks';
import { RAIL_STATIONS, type RailStation } from '@/lib/stationsData';

interface SearchBoxProps {
  enableBaseLayer: () => void;
  enableTransitLayer: () => void;
  setSelectedPOI: (poi: Attraction) => void;
  clearSelectedPOI: () => void;
  setSelectedRouteId: (routeId: string) => void;
  clearSelectedRoute: () => void;
  setSelectedRailStationId?: (stationId: string | null) => void;
  onStartPathfinding?: (fromStationId: string, toStationId: string) => void;
}

type SearchResult =
  | {
      type: 'path';
      id: string;
      name: string;
      description: string;
      fromId: string;
      toId: string;
    }
  | {
      type: 'poi';
      id: string;
      name: string;
      description: string;
      data: Attraction;
      category?: string;
    }
  | {
      type: 'route';
      id: string;
      name: string;
      description: string;
      data: RouteFeature;
      color?: string;
    }
  | {
      type: 'station';
      id: string;
      name: string;
      description: string;
      data: RailStation;
    };

const TIER_RANK: Record<RailStation['tier'], number> = {
  hub: 0,
  major: 1,
  local: 2,
};

function findBestStationMatch(rawToken: string): RailStation | null {
  const token = rawToken.trim().toLowerCase().replace(/[站駅]$/u, '').trim();
  if (token.length < 1) return null;
  const exact = RAIL_STATIONS.filter(
    (st) =>
      st.name.toLowerCase() === token ||
      st.ja.toLowerCase() === token ||
      st.id.toLowerCase() === token ||
      (st.aliases?.some((a) => a.toLowerCase() === token) ?? false)
  ).sort((a, b) => TIER_RANK[a.tier] - TIER_RANK[b.tier]);
  if (exact.length > 0) return exact[0];
  if (token.length < 2) return null;
  const partial = RAIL_STATIONS.filter(
    (st) =>
      st.name.toLowerCase().includes(token) ||
      st.ja.toLowerCase().includes(token) ||
      st.id.replace(/-/g, ' ').includes(token) ||
      (st.aliases?.some((a) => a.toLowerCase().includes(token)) ?? false)
  ).sort((a, b) => TIER_RANK[a.tier] - TIER_RANK[b.tier]);
  return partial[0] ?? null;
}

export default function SearchBox({
  enableBaseLayer,
  enableTransitLayer,
  setSelectedPOI,
  clearSelectedPOI,
  setSelectedRouteId,
  clearSelectedRoute,
  setSelectedRailStationId,
  onStartPathfinding,
}: SearchBoxProps) {
  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const listboxId = useId();

  // routes.low.json (~44KB gz) is enough for route search & bounds fitting; full routes load on route selection
  const [routes, setRoutes] = useState<RouteFeature[]>([]);
  const routesRequested = useRef(false);
  const requestRoutes = () => {
    if (routesRequested.current) return;
    routesRequested.current = true;
    loadLowResRoutes()
      .then((data) => setRoutes(data.features))
      .catch((err) => {
        routesRequested.current = false;
        console.error('Failed to load routes', err);
      });
  };

  const { 'main-map': map } = useMap();

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const results = useMemo<SearchResult[]>(() => {
    const trimmed = query.trim();
    if (!trimmed) return [];

    const lowerQuery = trimmed.toLowerCase();
    const stationQuery = lowerQuery.replace(/[站駅]$/u, '') || lowerQuery;

    const pathResults: SearchResult[] = [];
    if (onStartPathfinding) {
      const twoPartMatch = trimmed.match(/^(.+?)\s*(?:->|→|➡|至|到|-|—|\s+)\s*(.+)$/);
      if (twoPartMatch) {
        const fromSt = findBestStationMatch(twoPartMatch[1]);
        const toSt = findBestStationMatch(twoPartMatch[2]);
        if (fromSt && toSt && fromSt.id !== toSt.id) {
          pathResults.push({
            type: 'path',
            id: `${fromSt.id}->${toSt.id}`,
            name: `🧭 铁道寻路：${fromSt.name} → ${toSt.name}`,
            description: '自动规划最快换乘路径 · 支持一键加入行程单',
            fromId: fromSt.id,
            toId: toSt.id,
          });
        }
      }
    }

    const poiResults: SearchResult[] = ATTRACTIONS.filter(
      (poi) =>
        poi.name.toLowerCase().includes(lowerQuery) ||
        poi.description.toLowerCase().includes(lowerQuery)
    ).map((poi) => ({
      type: 'poi',
      id: poi.id,
      name: poi.name,
      description: poi.description,
      data: poi,
      category: poi.category,
    }));

    const seenRoutes = new Set<string>();
    const routeResults: SearchResult[] = [];
    for (const route of routes) {
      const rid = getRouteKey(route.properties);
      if (!rid || seenRoutes.has(rid)) continue;
      const t = ROUTE_TRANSLATIONS[rid];
      const rawName = route.properties?.name ?? '';
      const matches =
        rawName.toLowerCase().includes(lowerQuery) ||
        (route.properties?.description?.toLowerCase().includes(lowerQuery) ?? false) ||
        (!!t &&
          (t.zh.toLowerCase().includes(lowerQuery) ||
            t.ja.toLowerCase().includes(lowerQuery) ||
            t.en.toLowerCase().includes(lowerQuery)));
      if (!matches) continue;
      seenRoutes.add(rid);
      const displayName =
        (!rawName || rawName === rid || route.properties.isPassSegment) && t
          ? t.zh
          : rawName || rid;
      const fallbackDesc = t ? `${t.ja} · ${t.en}` : '';
      routeResults.push({
        type: 'route',
        id: rid,
        name: displayName,
        description: route.properties.description || fallbackDesc,
        data: route,
        color: route.properties.color,
      });
    }

    const matchedStations = RAIL_STATIONS.filter((st) => {
      const idText = st.id.replace(/-/g, ' ');
      return (
        st.name.toLowerCase().includes(stationQuery) ||
        st.ja.toLowerCase().includes(stationQuery) ||
        idText.includes(stationQuery) ||
        (st.aliases?.some((a) => a.toLowerCase().includes(stationQuery)) ?? false)
      );
    })
      .sort((a, b) => {
        const aExact =
          a.name.toLowerCase() === stationQuery ||
          a.ja.toLowerCase() === stationQuery ||
          a.id === stationQuery
            ? 0
            : 1;
        const bExact =
          b.name.toLowerCase() === stationQuery ||
          b.ja.toLowerCase() === stationQuery ||
          b.id === stationQuery
            ? 0
            : 1;
        if (aExact !== bExact) return aExact - bExact;
        return TIER_RANK[a.tier] - TIER_RANK[b.tier];
      })
      .slice(0, 8);

    const stationResults: SearchResult[] = matchedStations.map((st) => {
      const routeLabels = st.routes
        .slice(0, 3)
        .map((rid) => splitLandmarkName(ROUTE_TRANSLATIONS[rid]?.zh ?? rid).title)
        .join(' · ');
      return {
        type: 'station',
        id: st.id,
        name: `${st.name}站 (${st.ja})`,
        description: routeLabels
          ? `${st.isShinkansen ? '新干线 · ' : ''}${routeLabels}`
          : 'MLIT 官方铁道站位',
        data: st,
      };
    });

    return [...pathResults, ...poiResults, ...routeResults, ...stationResults];
  }, [query, routes, onStartPathfinding]);

  const clampedIndex = results.length > 0 ? Math.min(activeIndex, results.length - 1) : -1;
  const showDropdown = isOpen && query.trim() !== '';

  useEffect(() => {
    if (!showDropdown || clampedIndex < 0 || !listRef.current) return;
    const item = listRef.current.children[clampedIndex] as HTMLElement | undefined;
    item?.scrollIntoView({ block: 'nearest' });
  }, [clampedIndex, showDropdown]);

  const handleSelect = (result: SearchResult) => {
    setQuery('');
    setIsOpen(false);
    setActiveIndex(0);
    inputRef.current?.blur();

    if (result.type === 'path') {
      enableTransitLayer();
      clearSelectedPOI();
      clearSelectedRoute();
      setSelectedRailStationId?.(null);
      onStartPathfinding?.(result.fromId, result.toId);
    } else if (result.type === 'poi') {
      const poi = result.data;
      enableBaseLayer();
      clearSelectedRoute();
      setSelectedRailStationId?.(null);
      setSelectedPOI(poi);
      map?.flyTo({ center: [poi.lng, poi.lat], zoom: 14, duration: 1800, essential: true });
    } else if (result.type === 'route') {
      const route = result.data;
      enableTransitLayer();
      clearSelectedPOI();
      setSelectedRailStationId?.(null);
      setSelectedRouteId(result.id);
      const matching = routes.filter((f) => getRouteKey(f.properties) === result.id);
      const bounds = getRouteBounds(matching.length > 0 ? matching : [route]);
      if (bounds && map) {
        const isWide = typeof window !== 'undefined' && window.innerWidth >= 900;
        map.fitBounds(bounds, {
          padding: isWide ? { top: 80, bottom: 80, left: 380, right: 460 } : 48,
          maxZoom: 12,
          duration: 1600,
          essential: true,
        });
      }
    } else {
      const st = result.data;
      enableTransitLayer();
      clearSelectedPOI();
      clearSelectedRoute();
      setSelectedRailStationId?.(st.id);
      map?.flyTo({
        center: [st.lng, st.lat],
        zoom: st.tier === 'hub' ? 10.5 : 12,
        duration: 1400,
        essential: true,
      });
    }
  };

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      setIsOpen(false);
      inputRef.current?.blur();
      return;
    }
    if (!showDropdown || results.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % results.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + results.length) % results.length);
    } else if (e.key === 'Enter' && clampedIndex >= 0) {
      e.preventDefault();
      handleSelect(results[clampedIndex]);
    }
  };

  const activeOptionId =
    showDropdown && clampedIndex >= 0 ? `${listboxId}-opt-${clampedIndex}` : undefined;

  return (
    <div className="fixed top-3 left-16 right-16 sm:top-5 sm:left-1/2 sm:right-auto sm:-translate-x-1/2 sm:w-[440px] z-40 pointer-events-auto">
      <div
        className={`relative rounded-2xl overflow-hidden surface transition-[border-color,box-shadow] duration-150 ${
          isFocused
            ? 'border-clay/45! ring-2 ring-clay/15 shadow-[0_12px_32px_-12px_rgb(31_30_29/0.22)]!'
            : ''
        }`}
      >
        <div className="flex items-center h-11 px-3.5">
          <Search
            aria-hidden="true"
            className={`w-4 h-4 mr-2.5 shrink-0 transition-colors ${
              isFocused ? 'text-clay' : 'text-faint'
            }`}
            strokeWidth={2}
          />
          <input
            ref={inputRef}
            type="text"
            role="combobox"
            aria-label="搜索日本铁道路线、车站或四季景点"
            aria-expanded={showDropdown}
            aria-controls={showDropdown ? listboxId : undefined}
            aria-autocomplete="list"
            aria-activedescendant={activeOptionId}
            className="flex-1 min-w-0 bg-transparent border-none outline-none text-ink text-[14px] placeholder:text-faint"
            placeholder="搜索线路、车站或景点"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
              setIsOpen(e.target.value.trim() !== '');
            }}
            onFocus={() => {
              setIsFocused(true);
              requestRoutes();
              if (query.trim()) {
                setIsOpen(true);
              }
            }}
            onBlur={() => {
              setIsFocused(false);
              setIsOpen(false);
            }}
            onKeyDown={handleInputKeyDown}
          />
          {query ? (
            <button
              type="button"
              aria-label="清空搜索词"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                setQuery('');
                setActiveIndex(0);
                setIsOpen(false);
                inputRef.current?.focus();
              }}
              className="w-6 h-6 rounded-full hover:bg-wash text-muted hover:text-ink flex items-center justify-center ml-1 shrink-0 cursor-pointer"
            >
              <X size={14} />
            </button>
          ) : (
            <kbd className="hidden sm:flex items-center gap-0.5 text-[11px] text-faint border border-line rounded-md px-1.5 py-0.5 ml-2 shrink-0 pointer-events-none font-sans">
              <Command size={10} />K
            </kbd>
          )}
        </div>

        <AnimatePresence>
          {showDropdown && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
              className="border-t border-line max-h-[55vh] overflow-y-auto custom-scrollbar"
              onMouseDown={(e) => e.preventDefault()}
            >
              {results.length > 0 ? (
                <ul
                  ref={listRef}
                  id={listboxId}
                  role="listbox"
                  aria-label="搜索结果"
                  className="p-1.5"
                >
                  {results.map((result, idx) => {
                    const isActive = idx === clampedIndex;
                    const poiData = result.type === 'poi' ? result.data : null;
                    const { title, subtitle } = splitLandmarkName(result.name);
                    const badgeLabel =
                      result.type === 'path'
                        ? '寻路'
                        : result.type === 'route'
                          ? '线路'
                          : result.type === 'station'
                            ? '车站'
                            : '景点';
                    return (
                      <li
                        id={`${listboxId}-opt-${idx}`}
                        role="option"
                        aria-selected={isActive}
                        key={`${result.type}-${result.id}`}
                        className={`flex items-center gap-3 px-2.5 py-2 rounded-xl cursor-pointer transition-colors ${
                          isActive ? 'bg-wash ring-1 ring-clay/25' : 'hover:bg-wash'
                        }`}
                        onMouseEnter={() => setActiveIndex(idx)}
                        onClick={() => handleSelect(result)}
                      >
                        <div className="w-8 h-8 shrink-0 rounded-full overflow-hidden flex items-center justify-center bg-wash border border-line">
                          {result.type === 'path' ? (
                            <Compass size={14} className="text-clay" strokeWidth={2} />
                          ) : result.type === 'route' ? (
                            <span
                              className="w-2.5 h-2.5 rounded-full"
                              style={{ backgroundColor: result.color || 'var(--color-muted)' }}
                            />
                          ) : result.type === 'station' ? (
                            <TrainFront size={14} className="text-clay" strokeWidth={2} />
                          ) : (
                            <SafeImage
                              src={poiData ? getAttractionCover(poiData) : undefined}
                              alt={title}
                              loading="lazy"
                              fetchPriority="low"
                              className="w-full h-full object-cover"
                              fallback={<MapPin size={14} className="text-clay" strokeWidth={2} />}
                            />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-[14px] text-ink truncate">
                            {title}
                            {subtitle && (
                              <span className="ml-1.5 text-[11px] text-faint font-normal">
                                {subtitle}
                              </span>
                            )}
                          </div>
                          {result.description && (
                            <div className="text-[12px] text-muted truncate">
                              {result.description}
                            </div>
                          )}
                        </div>
                        <span className="text-[11px] text-faint shrink-0">{badgeLabel}</span>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <div role="status" className="px-4 py-8 text-center text-muted text-[13px]">
                  没有找到与「{query}」相关的线路、车站或景点
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
