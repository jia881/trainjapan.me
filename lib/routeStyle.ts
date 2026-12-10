import type { ExpressionSpecification } from 'mapbox-gl';

// Line features may be lane segments; the shinkansen test goes by the parent route id.
const ROUTE_KEY: ExpressionSpecification = ['coalesce', ['get', 'laneSegmentOf'], ['get', 'id']];

export const SHINKANSEN_IDS = [
  "sanyo-shinkansen",
  "sanyo-shinkansen-east",
  "sanyo-shinkansen-west",
  "tokaido-shinkansen",
  "tohoku-shinkansen",
  "tohoku-shinkansen-north",
  "tohoku-shinkansen-south",
  "hokkaido-shinkansen",
  "joetsu-shinkansen",
  "joetsu-shinkansen-north",
  "joetsu-shinkansen-south",
  "hokuriku-shinkansen",
  "hokuriku-shinkansen-east",
  "hokuriku-shinkansen-west",
  "kyushu-shinkansen",
  "kyushu-shinkansen-north",
  "kyushu-shinkansen-south",
  "nishi-kyushu-shinkansen",
  "akita-shinkansen",
  "yamagata-shinkansen"
];

export const IS_SHINKANSEN: ExpressionSpecification = ['in', ROUTE_KEY, ['literal', SHINKANSEN_IDS]];

/** width/dash values: shinkansen vs. ordinary line */
export const byKind = (shinkansen: number, ordinary: number): ExpressionSpecification =>
  ['case', IS_SHINKANSEN, shinkansen, ordinary];

/** Parallel routes are pre-assigned an overlapOffset; it scales in at mid zoom and converges back to true track at station/street zoom. */
export const LINE_OFFSET: ExpressionSpecification = [
  'interpolate', ['linear'], ['zoom'],
  4,    ['*', ['coalesce', ['get', 'overlapOffset'], 0], 0.25],
  8,    ['*', ['coalesce', ['get', 'overlapOffset'], 0], 0.65],
  12,   ['*', ['coalesce', ['get', 'overlapOffset'], 0], 1.0],
  13.5, ['*', ['coalesce', ['get', 'overlapOffset'], 0], 0.6],
  15,   ['*', ['coalesce', ['get', 'overlapOffset'], 0], 0.0],
];

/**
 * Label offsets [x em along the track, y em]. Routes sharing a corridor are staggered
 * symmetrically so their names never collide; anything not listed is centred.
 */
const LABEL_OFFSETS: Record<string, [number, number]> = {
  'sunrise-izumo': [-15, 0.1],
  'saphir-odoriko': [0,   0.1],
  'sunrise-seto': [15,  0.1],
  'tohoku-shinkansen-south': [0, -0.2],
  'tohoku-shinkansen-north': [0, -0.2],
  'joetsu-shinkansen-south#takasaki': [0, -0.2],
  'joetsu-shinkansen-north': [0, -0.2],
  'hokuriku-shinkansen-east': [0, -0.2],
  'hokuriku-shinkansen-west': [0, -0.2],
  'sonic': [-15, 0.1],
  'seven-stars': [0,   0.1],
  'yufuin-no-mori': [15,  0.1],
  'hinotori': [-15, 0.0],
  'shimakaze': [0,   0.0],
  'aoniyoshi': [15,  0.0],
  'kuroshio': [-11, 0.1],
  'haruka-express': [11,  0.1],
  'azusa': [-11, 0.1],
  'fuji-excursion': [11,  0.1],
  'hashidate': [-11, 0.1],
  'maizuru': [11,  0.1],
  'hida': [-11, 0.1],
  'nanki': [11,  0.1],
  'aso-boy': [-11, 0.1],
  'a-train': [11,  0.1],
  'shukura': [-11, 0.1],
  'setsugekka': [11,  0.1],
  'twilight-mizukaze': [-11, 0.1],
  'super-hakuto': [11,  0.1],
  'romancecar': [11,  0.1],
  'narita-express': [-11, 0.1],
  'nichirin#3': [-14, 0.1],
  'umisachi-yamasachi': [0, 0.1],
  'kirishima#2': [14, 0.1],
  'yakumo': [-12, 0.1],
  'nanpu#2': [12, 0.1],
  'ozora#2': [11, 0.1],
  'midori#2': [12, 0.1],
};

export const LABEL_OFFSET: ExpressionSpecification = [
  'match', ['get', 'id'],
  ...Object.entries(LABEL_OFFSETS).flatMap(([id, offset]) => [id, ['literal', offset]]),
  ['literal', [0, 0]],
] as ExpressionSpecification;
