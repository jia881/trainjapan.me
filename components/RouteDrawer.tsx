"use client";

import { useEffect, useState, useRef } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { X, ChevronLeft, ChevronRight, ExternalLink, Heart, Plus, Check, TrainFront, Calendar, Eye, Luggage, Ticket, Stamp, Link2, Mountain, Sparkles, Compass } from 'lucide-react';
import { useMap } from 'react-map-gl/mapbox';
import SafeImage from '@/components/SafeImage';
import { ROUTE_TRANSLATIONS } from '@/data/routeTranslations';
import { FARE_LEGS } from '@/data/fare_legs';
import { ROUTE_OPERATIONS } from '@/data/rail_calendar';
import { SCENIC_CORRIDORS, ROUTE_ELEVATION_PROFILES, type ElevationStop } from '@/data/scenic_corridors';
import { findStationByName, type RailStation } from '@/lib/stationsData';
import type { Season } from '@/hooks/useMapState';
import { useTrip, tripActions } from '@/hooks/useTrip';

interface TrainType {
  name: string;
  desc: string;
}

interface RouteDetails {
  id: string;
  name: string;
  duration: string;
  stops: string[];
  trainTypes: TrainType[];
  description: string;
  images: string[];
  operator?: string;
  fare?: string;
  frequency?: string;
  reservation?: string;
  passCoverage?: string;
  amenities?: string[];
  website?: string;
  /** Date this entry was last fact-checked (YYYY-MM-DD) */
  verifiedAt?: string;
}

interface RouteDrawerProps {
  routeId: string | null;
  activeSeason?: Season;
  onSelectStation?: (stationId: string) => void;
  onClose: () => void;
  onOpenTrip: () => void;
}

const DRAWER_EASE = [0.32, 0.72, 0, 1] as const;

function Fact({ label, value, wide }: { label: string; value?: string; wide?: boolean }) {
  if (!value) return null;
  return (
    <div className={wide ? 'col-span-2' : 'col-span-2 sm:col-span-1'}>
      <dt className="text-[12px] text-muted">{label}</dt>
      <dd className="text-[14px] text-ink mt-0.5 leading-relaxed">{value}</dd>
    </div>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h3 className="font-serif text-[16px] font-bold text-ink">{children}</h3>;
}

const SEASON_LABELS: Record<Season, string> = {
  spring: '春季',
  summer: '夏季',
  autumn: '秋季',
  winter: '冬季',
};

export default function RouteDrawer({ routeId, activeSeason = 'spring', onSelectStation, onClose, onOpenTrip }: RouteDrawerProps) {
  const trip = useTrip();
  const { 'main-map': map } = useMap();
  const isSaved = !!routeId && trip.savedRoutes.includes(routeId);
  const isRidden = !!routeId && trip.riddenRoutes.includes(routeId);
  const ops = routeId ? ROUTE_OPERATIONS[routeId] : undefined;
  const isOperatingInActiveSeason = ops ? ops.seasons.includes(activeSeason) : true;
  const [routeDetails, setRouteDetails] = useState<RouteDetails | null>(null);
  const [currentImage, setCurrentImage] = useState(0);
  const [galleryPaused, setGalleryPaused] = useState(false);
  const [expandedRouteId, setExpandedRouteId] = useState<string | null>(null);
  const [copiedForRoute, setCopiedForRoute] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const sheetTouchStartYRef = useRef<number | null>(null);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (!routeDetails || routeDetails.images.length <= 1 || reduceMotion || galleryPaused) return;

    const interval = setInterval(() => {
      if (document.hidden) return;
      setCurrentImage((prev) => {
        const next = (prev + 1) % routeDetails.images.length;
        if (scrollRef.current) {
          const slideWidth = scrollRef.current.clientWidth;
          scrollRef.current.scrollTo({ left: next * slideWidth, behavior: 'smooth' });
        }
        return next;
      });
    }, 5000);

    return () => clearInterval(interval);
  }, [routeDetails, reduceMotion, galleryPaused]);

  const handleScroll = () => {
    if (!scrollRef.current) return;
    const index = Math.round(scrollRef.current.scrollLeft / scrollRef.current.clientWidth);
    if (index !== currentImage) setCurrentImage(index);
  };

  const scrollToImage = (index: number) => {
    if (!scrollRef.current) return;
    scrollRef.current.scrollTo({ left: index * scrollRef.current.clientWidth, behavior: 'smooth' });
    setCurrentImage(index);
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (routeId) window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [routeId, onClose]);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollLeft = 0;
  }, [routeId, routeDetails]);

  useEffect(() => {
    if (!routeId) return;
    let cancelled = false;
    import('@/data/route_details.json')
      .then((module) => {
        if (cancelled) return;
        const data = module.default as unknown as Record<string, RouteDetails>;
        setCurrentImage(0);
        setRouteDetails(data[routeId] || null);
      })
      .catch(err => {
        if (cancelled) return;
        console.error("Failed to load route details", err);
        setRouteDetails(null);
      });
    return () => {
      cancelled = true;
    };
  }, [routeId]);

  const handleJumpStation = (st: RailStation) => {
    onSelectStation?.(st.id);
    if (map) {
      const isWide = typeof window !== 'undefined' && window.innerWidth >= 900;
      map.flyTo({
        center: [st.lng, st.lat],
        zoom: st.tier === 'hub' ? 10.5 : 12,
        padding: isWide ? { top: 80, bottom: 80, left: 360, right: 460 } : { top: 80, bottom: 100, left: 24, right: 24 },
        duration: reduceMotion ? 0 : 1200,
        essential: true,
      });
    }
  };

  const t = routeId ? ROUTE_TRANSLATIONS[routeId] : undefined;
  // Names carry an English suffix like "桥立号 (Hashidate)"; the subtitle already shows it
  const title = (t?.zh ?? routeDetails?.name ?? '').replace(/\s*[(（][^()（）]*[)）]\s*$/, '');
  const isMobile = typeof window !== 'undefined' && window.innerWidth < 640;
  const mobileExpanded = !!routeId && expandedRouteId === routeId;
  const isCopied = !!routeId && copiedForRoute === routeId;
  const scenicCorridors = routeId ? SCENIC_CORRIDORS.filter((c) => c.routeId === routeId) : [];
  const elevationProfile = routeId ? ROUTE_ELEVATION_PROFILES[routeId] : undefined;

  const hidden = reduceMotion
    ? { opacity: 0 }
    : isMobile
      ? { transform: 'translateY(100%)' }
      : { transform: 'translateX(100%)' };
  const shown = reduceMotion ? { opacity: 1 } : { transform: 'translate3d(0, 0, 0)' };

  const handleCopyShareLink = () => {
    if (!routeId) return;
    const url = `${window.location.origin}${window.location.pathname}?route=${encodeURIComponent(routeId)}${window.location.hash}`;
    navigator.clipboard?.writeText(url).catch(() => undefined);
    setCopiedForRoute(routeId);
  };

  return (
    <AnimatePresence>
      {routeId && routeDetails && (
        <motion.aside
          aria-label={routeDetails.name}
          initial={hidden}
          animate={{ ...shown, transition: { duration: 0.42, ease: DRAWER_EASE } }}
          exit={{ ...hidden, transition: { duration: 0.24, ease: DRAWER_EASE } }}
          className={`fixed inset-x-0 bottom-0 sm:inset-x-auto sm:top-0 sm:right-0 sm:bottom-0 ${
            mobileExpanded ? 'h-[90dvh]' : 'h-[52dvh]'
          } sm:h-full w-full sm:w-[440px] z-[100] overflow-y-auto custom-scrollbar bg-paper rounded-t-3xl sm:rounded-none border-t sm:border-t-0 sm:border-l border-line shadow-[0_-18px_42px_-18px_rgb(31_30_29/0.28)] sm:shadow-[-24px_0_48px_-24px_rgb(31_30_29/0.25)] transition-[height] duration-300 ease-out text-ink select-text`}
        >
          {/* Mobile half-sheet grabber & swipe handle */}
          <div
            className="sm:hidden sticky top-0 z-20 flex items-center justify-center py-2 bg-paper/95 backdrop-blur-sm border-b border-line/60"
            onTouchStart={(e) => {
              sheetTouchStartYRef.current = e.touches[0]?.clientY ?? null;
            }}
            onTouchEnd={(e) => {
              const startY = sheetTouchStartYRef.current;
              const endY = e.changedTouches[0]?.clientY;
              sheetTouchStartYRef.current = null;
              if (startY == null || endY == null) return;
              const delta = endY - startY;
              if (delta < -32) setExpandedRouteId(routeId);
              else if (delta > 36) {
                if (mobileExpanded) setExpandedRouteId(null);
                else onClose();
              }
            }}
          >
            <button
              type="button"
              onClick={() => setExpandedRouteId(mobileExpanded ? null : routeId)}
              aria-label={mobileExpanded ? '收起为半屏详情卡片' : '展开全屏详情卡片'}
              className="flex items-center gap-2 px-4 py-0.5 text-[11px] font-medium text-muted cursor-pointer"
            >
              <span className="w-9 h-1 rounded-full bg-line-strong" />
              <span>{mobileExpanded ? '点击收起看地图' : '上拉/点击展开完整攻略'}</span>
            </button>
          </div>

          {/* Cover gallery */}
          <div
            className="relative w-full h-[188px] sm:h-[300px] bg-ink group select-none"
            onMouseEnter={() => setGalleryPaused(true)}
            onMouseLeave={() => setGalleryPaused(false)}
            onFocusCapture={() => setGalleryPaused(true)}
            onBlurCapture={() => setGalleryPaused(false)}
          >
            <div
              ref={scrollRef}
              onScroll={handleScroll}
              className="w-full h-full flex overflow-x-auto snap-x snap-mandatory hide-scrollbar"
            >
              {routeDetails.images.map((img, idx) => (
                <SafeImage
                  key={`${routeId}-${idx}`}
                  src={img}
                  alt={`${routeDetails.name} ${idx + 1}`}
                  loading={idx === 0 ? 'eager' : 'lazy'}
                  fetchPriority={idx === 0 ? 'high' : 'low'}
                  className="w-full h-full shrink-0 snap-center object-cover"
                  fallback={
                    <div className="w-full h-full shrink-0 snap-center flex items-center justify-center bg-wash text-muted">
                      <TrainFront size={32} />
                    </div>
                  }
                />
              ))}
            </div>
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-black/25" />

            <button
              onClick={onClose}
              className="tactile-btn absolute top-4 right-4 w-9 h-9 rounded-full bg-black/35 hover:bg-black/55 backdrop-blur-md text-white flex items-center justify-center"
              aria-label="关闭详情"
            >
              <X size={18} />
            </button>

            <div className="absolute top-4 left-4 flex items-center gap-1.5 flex-wrap max-w-[calc(100%-72px)]">
              <button
                onClick={() => routeId && tripActions.toggleSavedRoute(routeId)}
                aria-pressed={isSaved}
                className={`tactile-btn h-9 px-3 rounded-full backdrop-blur-md flex items-center gap-1.5 text-[13px] font-medium ${
                  isSaved ? 'bg-white text-clay' : 'bg-black/35 hover:bg-black/55 text-white'
                }`}
              >
                <Heart size={15} fill={isSaved ? 'currentColor' : 'none'} />
                {isSaved ? '已收藏' : '收藏'}
              </button>

              <button
                type="button"
                onClick={() => routeId && tripActions.toggleRiddenRoute(routeId)}
                aria-pressed={isRidden}
                className={`tactile-btn h-9 px-3 rounded-full backdrop-blur-md flex items-center gap-1.5 text-[13px] font-medium ${
                  isRidden ? 'bg-amber-600 text-white shadow-sm' : 'bg-black/35 hover:bg-black/55 text-white'
                }`}
              >
                <Stamp size={14} />
                {isRidden ? '已乘印章' : '打卡印章'}
              </button>

              <button
                type="button"
                onClick={handleCopyShareLink}
                aria-label="分享线路直达链接"
                className={`tactile-btn h-9 px-3 rounded-full backdrop-blur-md flex items-center gap-1.5 text-[13px] font-medium cursor-pointer ${
                  isCopied ? 'bg-emerald-600 text-white shadow-sm' : 'bg-black/35 hover:bg-black/55 text-white'
                }`}
              >
                {isCopied ? <Check size={14} /> : <Link2 size={14} />}
                {isCopied ? '已复制' : '分享'}
              </button>
            </div>

            {routeDetails.images.length > 1 && (
              <>
                <button
                  onClick={() => scrollToImage((currentImage - 1 + routeDetails.images.length) % routeDetails.images.length)}
                  className="tactile-btn absolute top-1/2 left-3 -translate-y-1/2 w-8 h-8 rounded-full bg-black/35 hover:bg-black/55 backdrop-blur-md text-white flex items-center justify-center opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity"
                  aria-label="上一张图片"
                >
                  <ChevronLeft size={18} />
                </button>
                <button
                  onClick={() => scrollToImage((currentImage + 1) % routeDetails.images.length)}
                  className="tactile-btn absolute top-1/2 right-3 -translate-y-1/2 w-8 h-8 rounded-full bg-black/35 hover:bg-black/55 backdrop-blur-md text-white flex items-center justify-center opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity"
                  aria-label="下一张图片"
                >
                  <ChevronRight size={18} />
                </button>
              </>
            )}

            <div className="pointer-events-none absolute bottom-0 left-0 right-0 px-6 pb-5 flex items-end justify-between gap-4">
              <div className="min-w-0">
                <h2 className="font-serif text-[28px] sm:text-[30px] font-bold leading-tight text-white">
                  {title}
                </h2>
                {t && (
                  <p className="mt-1 text-[13px] text-white/75 truncate">
                    {t.ja} · {t.en}
                  </p>
                )}
              </div>
              {routeDetails.images.length > 1 && (
                <div className="pointer-events-auto flex gap-1.5 pb-1.5 shrink-0">
                  {routeDetails.images.map((_, idx) => (
                    <button
                      key={idx}
                      onClick={() => scrollToImage(idx)}
                      className={`h-1.5 rounded-full transition-[width,background-color] duration-300 ${
                        idx === currentImage ? 'w-4 bg-white' : 'w-1.5 bg-white/45 hover:bg-white/75'
                      }`}
                      aria-label={`切换到图片 ${idx + 1}`}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="px-6 py-6 flex flex-col gap-7">
            {/* Key facts */}
            <dl className="grid grid-cols-2 gap-x-6 gap-y-4">
              <Fact label="全程耗时" value={routeDetails.duration} wide />
              <Fact label="参考票价" value={routeDetails.fare} wide />
              <Fact label="运营公司" value={routeDetails.operator} />
              <Fact label="发车频次" value={routeDetails.frequency} />
              <Fact label="座位与预订" value={routeDetails.reservation} wide />
            </dl>

            {routeDetails.passCoverage && (
              <div className="border-l-2 border-clay pl-4 py-0.5">
                <div className="text-[12px] font-medium text-clay">JR Pass 适用</div>
                <p className="text-[14px] text-ink-2 mt-1 leading-relaxed">{routeDetails.passCoverage}</p>
                {routeDetails.verifiedAt && (
                  <p className="text-[11px] text-faint mt-1.5">信息核对于 {routeDetails.verifiedAt}</p>
                )}
              </div>
            )}

            {ops && (
              <section className="rounded-2xl border border-line bg-wash/60 p-4 flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-1.5 text-[13px] font-medium text-ink">
                    <Calendar size={14} className="text-clay shrink-0" />
                    <span>运行规律与购票实操</span>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-medium border ${
                      isOperatingInActiveSeason
                        ? 'bg-emerald-500/12 text-emerald-800 border-emerald-500/25'
                        : 'bg-amber-500/12 text-amber-900 border-amber-500/30'
                    }`}
                  >
                    {isOperatingInActiveSeason
                      ? `${SEASON_LABELS[activeSeason]}正常运行`
                      : `${SEASON_LABELS[activeSeason]}例行停运 / 非开行季`}
                  </span>
                </div>

                <div className="text-[12.5px] text-ink-2 leading-relaxed space-y-1">
                  <div>
                    <span className="font-medium text-ink">运行频率：</span>
                    {ops.scheduleSummary}
                  </div>
                  <div className="text-muted">{ops.seasonalNote}</div>
                </div>

                {ops.scenicSeatTip && (
                  <div className="rounded-xl bg-white/80 border border-line px-3 py-2 text-[12px] text-ink-2 flex items-start gap-2">
                    <Eye size={14} className="text-clay shrink-0 mt-0.5" />
                    <div>
                      <span className="font-medium text-ink">风景佳侧选座：</span>
                      {ops.scenicSeatTip}
                    </div>
                  </div>
                )}

                {ops.oversizedBaggageRule && (
                  <div className="rounded-xl bg-amber-500/10 border border-amber-500/25 px-3 py-2 text-[12px] text-amber-950 flex items-start gap-2">
                    <Luggage size={14} className="text-amber-700 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-medium">特大行李规则：</span>
                      {ops.oversizedBaggageRule}
                    </div>
                  </div>
                )}

                <div className="rounded-xl bg-white/80 border border-line px-3 py-2.5 flex items-start justify-between gap-3">
                  <div className="min-w-0 text-[12px] leading-relaxed">
                    <div className="flex items-center gap-1.5 font-medium text-ink">
                      <Ticket size={13} className="text-clay shrink-0" />
                      <span className="truncate">订票渠道：{ops.booking.name}</span>
                    </div>
                    <p className="text-muted mt-0.5">{ops.booking.windowHint}</p>
                  </div>
                  <a
                    href={ops.booking.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="tactile-btn shrink-0 px-2.5 py-1 rounded-lg bg-clay/10 hover:bg-clay text-clay hover:text-white border border-clay/30 text-[11px] font-medium inline-flex items-center gap-1 transition-colors"
                  >
                    <span>入口</span>
                    <ExternalLink size={11} />
                  </a>
                </div>
              </section>
            )}

            {scenicCorridors.length > 0 && (
              <section className="rounded-2xl border border-amber-500/30 bg-amber-500/[0.07] p-4 space-y-3">
                <div className="flex items-center gap-1.5 text-[13px] font-semibold text-amber-950">
                  <Sparkles size={14} className="text-amber-600 shrink-0" />
                  <span>📸 黄金车窗绝景段 · 一键飞跃</span>
                </div>
                <div className="space-y-2.5">
                  {scenicCorridors.map((c) => (
                    <div
                      key={c.id}
                      className="rounded-xl bg-paper/90 border border-amber-500/20 p-3 space-y-1.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <span className="inline-block px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-900 text-[10.5px] font-medium mb-1">
                            {c.badge}
                          </span>
                          <div className="text-[13.5px] font-semibold text-ink">{c.title}</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            if (mobileExpanded) setExpandedRouteId(null);
                            map?.flyTo({
                              center: c.camera.center,
                              zoom: c.camera.zoom,
                              pitch: c.camera.pitch ?? 45,
                              bearing: c.camera.bearing ?? 0,
                              duration: reduceMotion ? 0 : 1200,
                              essential: true,
                            });
                          }}
                          className="tactile-btn shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-[11.5px] font-medium cursor-pointer shadow-xs"
                        >
                          <Compass size={12} />
                          <span>飞跃绝景镜头</span>
                        </button>
                      </div>
                      <p className="text-[12px] text-ink-2 leading-relaxed">{c.description}</p>
                      <p className="text-[11.5px] text-amber-900 bg-amber-500/10 rounded-lg px-2.5 py-1.5">
                        <span className="font-semibold">选座贴士：</span>
                        {c.seatSide}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {elevationProfile && elevationProfile.length >= 2 && (
              <ElevationProfileCard
                profile={elevationProfile}
                onJumpStation={handleJumpStation}
              />
            )}

            {routeId && <TripLegs key={routeId} routeId={routeId} onOpenTrip={onOpenTrip} />}

            <section className="flex flex-col gap-3">
              <div className="flex items-baseline justify-between gap-2">
                <SectionTitle>主要停靠站</SectionTitle>
                {onSelectStation && (
                  <span className="text-[11px] text-muted">点击站名可在地图定位</span>
                )}
              </div>
              <ol className="flex flex-wrap items-center gap-y-2 text-[14px] text-ink-2">
                {routeDetails.stops.map((stop, idx) => {
                  const matchedStation = onSelectStation ? findStationByName(stop) : null;
                  const dotClass =
                    idx === 0 || idx === routeDetails.stops.length - 1 ? 'bg-clay' : 'bg-line-strong';
                  return (
                    <li key={idx} className="flex items-center">
                      {matchedStation ? (
                        <button
                          type="button"
                          onClick={() => handleJumpStation(matchedStation)}
                          className="inline-flex items-center gap-1.5 px-2 py-0.5 -mx-1 rounded-md hover:bg-wash hover:text-clay transition-colors cursor-pointer"
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${dotClass}`} />
                          <span>{stop}</span>
                        </button>
                      ) : (
                        <span className="flex items-center gap-1.5">
                          <span className={`w-1.5 h-1.5 rounded-full ${dotClass}`} />
                          {stop}
                        </span>
                      )}
                      {idx < routeDetails.stops.length - 1 && <span className="w-4 h-px bg-line-strong mx-2" />}
                    </li>
                  );
                })}
              </ol>
            </section>

            <section className="flex flex-col gap-3">
              <SectionTitle>线路简介</SectionTitle>
              <p className="text-[15px] leading-[1.85] text-ink-2">{routeDetails.description}</p>
            </section>

            {routeDetails.trainTypes?.length > 0 && (
              <section className="flex flex-col gap-1">
                <SectionTitle>车型</SectionTitle>
                <ul className="divide-y divide-line">
                  {routeDetails.trainTypes.map((train, idx) => (
                    <li key={idx} className="py-3">
                      <div className="text-[14px] font-medium text-ink">{train.name}</div>
                      <p className="text-[13px] text-muted mt-0.5 leading-relaxed">{train.desc}</p>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {routeDetails.amenities && routeDetails.amenities.length > 0 && (
              <section className="flex flex-col gap-3">
                <SectionTitle>车上设施</SectionTitle>
                <div className="flex flex-wrap gap-1.5">
                  {routeDetails.amenities.map((item, idx) => (
                    <span key={idx} className="px-2.5 py-1 text-[12px] text-ink-2 bg-wash rounded-full">
                      {item}
                    </span>
                  ))}
                </div>
              </section>
            )}

            {routeDetails.website && (
              <a
                href={routeDetails.website}
                target="_blank"
                rel="noopener noreferrer"
                className="tactile-btn h-11 inline-flex items-center justify-center gap-2 rounded-xl bg-ink hover:bg-ink-2 text-white text-[14px] font-medium"
              >
                访问官网 <ExternalLink size={14} />
              </a>
            )}
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}

/** Common rides on this route, addable to the trip in one click */
function TripLegs({ routeId, onOpenTrip }: { routeId: string; onOpenTrip: () => void }) {
  const trip = useTrip();
  const [added, setAdded] = useState<Record<string, number>>({});
  const legs = FARE_LEGS.filter((l) => l.routeIds.includes(routeId));
  if (legs.length === 0) return null;

  // New rides go on the latest day that already has one, so a trip fills in order
  const day = trip.legs.reduce((d, l) => Math.max(d, l.day), 1);

  return (
    <section className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between">
        <SectionTitle>加入行程</SectionTitle>
        <button onClick={onOpenTrip} className="text-[12px] text-clay hover:text-clay-deep">
          打开行程 · Pass 计算
        </button>
      </div>
      <ul className="rounded-xl border border-line divide-y divide-line">
        {legs.map((l) => (
          <li key={l.id} className="flex items-center gap-3 px-3 py-2">
            <div className="flex-1 min-w-0">
              <div className="text-[14px] text-ink">{l.from} → {l.to}</div>
              <div className="text-[12px] text-muted tabular-nums">参考 ¥{l.fare.toLocaleString()} · {l.duration}</div>
            </div>
            {added[l.id] ? (
              <span className="text-[12px] text-clay flex items-center gap-1 shrink-0">
                <Check size={13} /> 已加入第 {added[l.id]} 天
              </span>
            ) : (
              <button
                onClick={() => {
                  tripActions.addLeg({ day, legId: l.id });
                  setAdded((a) => ({ ...a, [l.id]: day }));
                }}
                className="tactile-btn shrink-0 h-8 px-2.5 rounded-lg bg-wash hover:bg-clay-soft text-ink-2 hover:text-clay text-[12px] flex items-center gap-1"
              >
                <Plus size={13} /> 第 {day} 天
              </button>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Interactive SVG terrain elevation profile along notable mountain/coastal passes */
function ElevationProfileCard({
  profile,
  onJumpStation,
}: {
  profile: ElevationStop[];
  onJumpStation: (st: RailStation) => void;
}) {
  const width = 360;
  const height = 122;
  const padX = 28;
  const padTop = 22;
  const padBottom = 30;
  const chartW = width - padX * 2;
  const chartH = height - padTop - padBottom;

  const minM = Math.min(...profile.map((p) => p.elevationM));
  const maxM = Math.max(...profile.map((p) => p.elevationM));
  const spanM = Math.max(20, maxM - minM);

  const coords = profile.map((pt, i) => {
    const x = profile.length === 1 ? width / 2 : padX + (i / (profile.length - 1)) * chartW;
    const y = padTop + chartH - ((pt.elevationM - minM) / spanM) * chartH;
    return { ...pt, x, y };
  });

  const linePoints = coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');
  const areaPath =
    `M ${coords[0].x.toFixed(1)} ${(padTop + chartH).toFixed(1)} ` +
    coords.map((c) => `L ${c.x.toFixed(1)} ${c.y.toFixed(1)}`).join(' ') +
    ` L ${coords[coords.length - 1].x.toFixed(1)} ${(padTop + chartH).toFixed(1)} Z`;

  return (
    <section className="rounded-2xl border border-line bg-wash/55 p-4 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-[13px] font-semibold text-ink">
          <Mountain size={14} className="text-clay shrink-0" />
          <span>⛰️ 沿线海拔纵断面图</span>
        </div>
        <span className="text-[11px] text-muted tabular-nums">
          最高 {maxM}m · 最低 {minM}m
        </span>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto overflow-visible rounded-xl bg-paper/90 border border-hair p-1"
        role="img"
        aria-label="沿线车站海拔纵断面图"
      >
        <defs>
          <linearGradient id="rail-elev-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#c4623f" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#c4623f" stopOpacity="0.03" />
          </linearGradient>
        </defs>

        <line
          x1={padX}
          y1={padTop}
          x2={width - padX}
          y2={padTop}
          stroke="#e4ddd3"
          strokeDasharray="3 3"
          strokeWidth="1"
        />
        <line
          x1={padX}
          y1={padTop + chartH}
          x2={width - padX}
          y2={padTop + chartH}
          stroke="#d6cfc3"
          strokeWidth="1"
        />

        <path d={areaPath} fill="url(#rail-elev-grad)" />
        <polyline
          fill="none"
          stroke="#c4623f"
          strokeWidth="2.4"
          strokeLinejoin="round"
          strokeLinecap="round"
          points={linePoints}
        />

        {coords.map((pt, idx) => {
          const matched = findStationByName(pt.station);
          const isPeak = pt.elevationM === maxM;
          return (
            <g
              key={`${pt.station}-${idx}`}
              role={matched ? 'button' : undefined}
              tabIndex={matched ? 0 : undefined}
              onClick={() => matched && onJumpStation(matched)}
              onKeyDown={(e) => {
                if ((e.key === 'Enter' || e.key === ' ') && matched) {
                  e.preventDefault();
                  onJumpStation(matched);
                }
              }}
              className={matched ? 'cursor-pointer' : undefined}
            >
              <title>
                {pt.station} ({pt.elevationM}m){pt.note ? ` · ${pt.note}` : ''}
              </title>
              <circle
                cx={pt.x}
                cy={pt.y}
                r={isPeak ? 5 : 4}
                fill={isPeak ? '#c4623f' : '#ffffff'}
                stroke="#c4623f"
                strokeWidth="2"
              />
              <text
                x={pt.x}
                y={Math.max(11, pt.y - 8)}
                textAnchor="middle"
                fontSize="9.5"
                fontWeight={isPeak ? '700' : '500'}
                fill={isPeak ? '#a14322' : '#6c655c'}
              >
                {pt.elevationM}m
              </text>
              <text
                x={pt.x}
                y={padTop + chartH + 15}
                textAnchor="middle"
                fontSize="9.5"
                fill="#3d3832"
              >
                {pt.station}
              </text>
            </g>
          );
        })}
      </svg>

      <div className="flex flex-wrap gap-1.5">
        {profile.map((pt) => {
          const matched = findStationByName(pt.station);
          const badge = `${pt.station} ${pt.elevationM}m${pt.note ? ` · ${pt.note}` : ''}`;
          return matched ? (
            <button
              key={pt.station}
              type="button"
              onClick={() => onJumpStation(matched)}
              className="px-2 py-0.5 rounded-md bg-paper hover:bg-clay/10 border border-hair hover:border-clay/35 text-[11px] text-ink-2 hover:text-clay cursor-pointer transition-colors"
            >
              {badge}
            </button>
          ) : (
            <span
              key={pt.station}
              className="px-2 py-0.5 rounded-md bg-paper/75 border border-hair text-[11px] text-muted"
            >
              {badge}
            </span>
          );
        })}
      </div>
    </section>
  );
}
