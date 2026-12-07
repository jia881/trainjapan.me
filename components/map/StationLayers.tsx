import { memo, useMemo } from 'react';
import { Source, Layer } from 'react-map-gl/mapbox';
import type { ExpressionSpecification, FilterSpecification } from 'mapbox-gl';

interface StationLayersProps {
  data: GeoJSON.FeatureCollection<GeoJSON.Point>;
  visible: boolean;
  reachabilityActive?: boolean;
}

const FONT = ['Open Sans Semibold', 'Arial Unicode MS Bold'];

export const STATION_HIT_LAYER_IDS = [
  'rail-stations-hit-focus',
  'rail-stations-hit-hub',
  'rail-stations-hit-major',
  'rail-stations-hit-local',
] as const;

const IS_FOCUS: FilterSpecification = ['==', ['get', 'isFocus'], true];
const IS_NORMAL_HUB: FilterSpecification = ['all', ['!=', ['get', 'isFocus'], true], ['==', ['get', 'tier'], 'hub']];
const IS_NORMAL_MAJOR: FilterSpecification = ['all', ['!=', ['get', 'isFocus'], true], ['==', ['get', 'tier'], 'major']];
const IS_NORMAL_LOCAL: FilterSpecification = ['all', ['!=', ['get', 'isFocus'], true], ['==', ['get', 'tier'], 'local']];

const FOCUS_RING_COLOR: ExpressionSpecification = [
  'case',
  ['==', ['get', 'isSelected'], true], '#c4623f',
  ['==', ['get', 'isHoveredEndpoint'], true], '#c4623f',
  ['==', ['get', 'isBoundaryActive'], true], '#d97706',
  ['==', ['get', 'isTripEndpoint'], true], '#4338ca',
  '#0f766e',
];

const FOCUS_DOT_FILL: ExpressionSpecification = [
  'case',
  ['==', ['get', 'isSelected'], true], '#c4623f',
  ['==', ['get', 'isHoveredEndpoint'], true], '#c4623f',
  ['==', ['get', 'isBoundaryActive'], true], '#f59e0b',
  ['==', ['get', 'isTripEndpoint'], true], '#4338ca',
  '#ffffff',
];

const FOCUS_DOT_STROKE: ExpressionSpecification = [
  'case',
  ['any',
    ['==', ['get', 'isSelected'], true],
    ['==', ['get', 'isHoveredEndpoint'], true],
    ['==', ['get', 'isBoundaryActive'], true],
    ['==', ['get', 'isTripEndpoint'], true],
  ], '#ffffff',
  ['==', ['get', 'isShinkansen'], true], '#0f766e',
  '#1f1e1d',
];

const FOCUS_LABEL_COLOR: ExpressionSpecification = [
  'case',
  ['==', ['get', 'isSelected'], true], '#9c4527',
  ['==', ['get', 'isHoveredEndpoint'], true], '#9c4527',
  ['==', ['get', 'isBoundaryActive'], true], '#b45309',
  ['==', ['get', 'isTripEndpoint'], true], '#312e81',
  '#1f1e1d',
];

const FOCUS_SORT_KEY: ExpressionSpecification = [
  'case',
  ['==', ['get', 'isSelected'], true], 0,
  ['==', ['get', 'isHoveredEndpoint'], true], 1,
  ['==', ['get', 'isBoundaryActive'], true], 2,
  ['==', ['get', 'isTripEndpoint'], true], 3,
  4,
];

const NORMAL_STROKE_COLOR: ExpressionSpecification = [
  'case',
  ['==', ['get', 'isBoundary'], true], '#b45309',
  ['==', ['get', 'isShinkansen'], true], '#0f766e',
  '#44403c',
];

const FOCUS_RING_PAINT = {
  'circle-radius': [
    'case',
    ['any', ['==', ['get', 'isSelected'], true], ['==', ['get', 'isHoveredEndpoint'], true]],
    12,
    ['any', ['==', ['get', 'isBoundaryActive'], true], ['==', ['get', 'isTripEndpoint'], true]],
    10.5,
    8,
  ] as ExpressionSpecification,
  'circle-color': FOCUS_RING_COLOR,
  'circle-opacity': [
    'case',
    ['any',
      ['==', ['get', 'isSelected'], true],
      ['==', ['get', 'isHoveredEndpoint'], true],
      ['==', ['get', 'isBoundaryActive'], true],
      ['==', ['get', 'isTripEndpoint'], true],
    ],
    0.22,
    0.12,
  ] as ExpressionSpecification,
  'circle-stroke-color': FOCUS_RING_COLOR,
  'circle-stroke-width': [
    'case',
    ['any', ['==', ['get', 'isBoundaryActive'], true], ['==', ['get', 'isSelected'], true]],
    1.6,
    0.8,
  ] as ExpressionSpecification,
  'circle-stroke-opacity': 0.85,
};

const FOCUS_HIT_PAINT = { 'circle-radius': 13, 'circle-opacity': 0 };

const FOCUS_DOT_PAINT = {
  'circle-radius': [
    'case',
    ['any', ['==', ['get', 'isSelected'], true], ['==', ['get', 'isHoveredEndpoint'], true]],
    6.5,
    ['any', ['==', ['get', 'isBoundaryActive'], true], ['==', ['get', 'isTripEndpoint'], true]],
    5.6,
    4.5,
  ] as ExpressionSpecification,
  'circle-color': FOCUS_DOT_FILL,
  'circle-stroke-color': FOCUS_DOT_STROKE,
  'circle-stroke-width': 2,
};

const FOCUS_LABEL_LAYOUT = {
  'text-field': ['get', 'label'] as ExpressionSpecification,
  'text-font': FONT,
  'text-size': [
    'case',
    ['any', ['==', ['get', 'isSelected'], true], ['==', ['get', 'isBoundaryActive'], true], ['==', ['get', 'isTripEndpoint'], true]],
    12,
    11,
  ] as ExpressionSpecification,
  'text-offset': [0, 1.0] as [number, number],
  'text-anchor': 'top' as const,
  'text-allow-overlap': false,
  'text-padding': 4,
  'symbol-sort-key': FOCUS_SORT_KEY,
};

const FOCUS_LABEL_PAINT = {
  'text-color': FOCUS_LABEL_COLOR,
  'text-halo-color': 'rgba(255, 255, 255, 0.96)',
  'text-halo-width': 2,
};

const HIT_HUB_PAINT = { 'circle-radius': 11, 'circle-opacity': 0 };
const HIT_MAJOR_PAINT = { 'circle-radius': 10, 'circle-opacity': 0 };
const HIT_LOCAL_PAINT = { 'circle-radius': 10, 'circle-opacity': 0 };

function StationLayers({ data, visible, reachabilityActive = false }: StationLayersProps) {
  const styles = useMemo(() => {
    const dotFillHub: ExpressionSpecification | string = reachabilityActive
      ? ['get', 'reachColor']
      : '#ffffff';
    const dotStrokeHub: ExpressionSpecification = reachabilityActive
      ? ['case', ['==', ['get', 'reachInBudget'], true], '#ffffff', '#e5e7eb']
      : NORMAL_STROKE_COLOR;
    const dotOpacityReach: ExpressionSpecification | number = reachabilityActive
      ? ['case', ['==', ['get', 'reachInBudget'], true], 0.96, 0.24]
      : 1;
    const labelOpacityReach: ExpressionSpecification | number = reachabilityActive
      ? ['case', ['==', ['get', 'reachInBudget'], true], 1, 0.28]
      : 1;
    const labelField: ExpressionSpecification = ['get', reachabilityActive ? 'reachLabel' : 'name'];

    return {
      hubDotPaint: {
        'circle-radius': [
          'interpolate',
          ['linear'],
          ['zoom'],
          4.2,
          reachabilityActive ? 4.6 : 2.6,
          5.4,
          reachabilityActive ? 5.2 : 3.0,
          9,
          reachabilityActive ? 6.4 : 4.4,
        ] as ExpressionSpecification,
        'circle-color': dotFillHub,
        'circle-opacity': dotOpacityReach,
        'circle-stroke-color': dotStrokeHub,
        'circle-stroke-opacity': dotOpacityReach,
        'circle-stroke-width': ['case', ['==', ['get', 'isBoundary'], true], 2.0, 1.6] as ExpressionSpecification,
      },
      hubLabelLayout: {
        'text-field': labelField,
        'text-font': FONT,
        'text-size': 11,
        'text-offset': [0, 0.9] as [number, number],
        'text-anchor': 'top' as const,
        'text-allow-overlap': false,
        'text-padding': 5,
        'symbol-sort-key': 5,
      },
      hubLabelPaint: {
        'text-color': '#292524',
        'text-opacity': labelOpacityReach,
        'text-halo-color': 'rgba(255, 255, 255, 0.94)',
        'text-halo-width': 1.7,
      },
      majorDotPaint: {
        'circle-radius': ['interpolate', ['linear'], ['zoom'], 5.8, reachabilityActive ? 3.5 : 2.3, 11, 4.4] as ExpressionSpecification,
        'circle-color': (reachabilityActive ? ['get', 'reachColor'] : '#ffffff') as ExpressionSpecification | string,
        'circle-opacity': dotOpacityReach,
        'circle-stroke-color': reachabilityActive ? '#ffffff' : NORMAL_STROKE_COLOR,
        'circle-stroke-opacity': dotOpacityReach,
        'circle-stroke-width': 1.4,
      },
      majorLabelLayout: {
        'text-field': labelField,
        'text-font': FONT,
        'text-size': 10.5,
        'text-offset': [0, 0.85] as [number, number],
        'text-anchor': 'top' as const,
        'text-allow-overlap': false,
        'text-padding': 4,
        'symbol-sort-key': 6,
      },
      majorLabelPaint: {
        'text-color': '#44403c',
        'text-opacity': labelOpacityReach,
        'text-halo-color': 'rgba(255, 255, 255, 0.94)',
        'text-halo-width': 1.6,
      },
      localDotPaint: {
        'circle-radius': reachabilityActive ? 3.2 : 2.6,
        'circle-color': (reachabilityActive ? ['get', 'reachColor'] : '#ffffff') as ExpressionSpecification | string,
        'circle-opacity': dotOpacityReach,
        'circle-stroke-color': reachabilityActive ? '#ffffff' : '#78716c',
        'circle-stroke-opacity': dotOpacityReach,
        'circle-stroke-width': 1.2,
      },
      localLabelLayout: {
        'text-field': labelField,
        'text-font': FONT,
        'text-size': 10,
        'text-offset': [0, 0.8] as [number, number],
        'text-anchor': 'top' as const,
        'text-allow-overlap': false,
        'text-padding': 4,
        'symbol-sort-key': 7,
      },
      localLabelPaint: {
        'text-color': '#57534e',
        'text-opacity': labelOpacityReach,
        'text-halo-color': 'rgba(255, 255, 255, 0.94)',
        'text-halo-width': 1.5,
      },
    };
  }, [reachabilityActive]);

  if (!visible) return null;

  return (
    <Source id="rail-stations-src" type="geojson" data={data}>
      {/* Halo ring for selected, Pass-boundary, trip-endpoint, and selected-route stations */}
      <Layer
        id="rail-stations-focus-ring"
        type="circle"
        filter={IS_FOCUS}
        paint={FOCUS_RING_PAINT}
      />

      <Layer
        id="rail-stations-hit-focus"
        type="circle"
        filter={IS_FOCUS}
        paint={FOCUS_HIT_PAINT}
      />
      <Layer
        id="rail-stations-dot-focus"
        type="circle"
        filter={IS_FOCUS}
        paint={FOCUS_DOT_PAINT}
      />
      <Layer
        id="rail-stations-label-focus"
        type="symbol"
        filter={IS_FOCUS}
        layout={FOCUS_LABEL_LAYOUT}
        paint={FOCUS_LABEL_PAINT}
      />

      {/* Hub stations (Shinkansen / multi-route junctions) */}
      <Layer
        id="rail-stations-hit-hub"
        type="circle"
        minzoom={reachabilityActive ? 4.2 : 5.4}
        filter={IS_NORMAL_HUB}
        paint={HIT_HUB_PAINT}
      />
      <Layer
        id="rail-stations-dot-hub"
        type="circle"
        minzoom={reachabilityActive ? 4.2 : 5.4}
        filter={IS_NORMAL_HUB}
        paint={styles.hubDotPaint}
      />
      <Layer
        id="rail-stations-label-hub"
        type="symbol"
        minzoom={reachabilityActive ? 4.6 : 6.4}
        filter={IS_NORMAL_HUB}
        layout={styles.hubLabelLayout}
        paint={styles.hubLabelPaint}
      />

      {/* Major regional stations */}
      <Layer
        id="rail-stations-hit-major"
        type="circle"
        minzoom={reachabilityActive ? 5.8 : 7.8}
        filter={IS_NORMAL_MAJOR}
        paint={HIT_MAJOR_PAINT}
      />
      <Layer
        id="rail-stations-dot-major"
        type="circle"
        minzoom={reachabilityActive ? 5.8 : 7.8}
        filter={IS_NORMAL_MAJOR}
        paint={styles.majorDotPaint}
      />
      <Layer
        id="rail-stations-label-major"
        type="symbol"
        minzoom={reachabilityActive ? 7.2 : 8.6}
        filter={IS_NORMAL_MAJOR}
        layout={styles.majorLabelLayout}
        paint={styles.majorLabelPaint}
      />

      {/* Local / scenic line stations */}
      <Layer
        id="rail-stations-hit-local"
        type="circle"
        minzoom={10.5}
        filter={IS_NORMAL_LOCAL}
        paint={HIT_LOCAL_PAINT}
      />
      <Layer
        id="rail-stations-dot-local"
        type="circle"
        minzoom={10.5}
        filter={IS_NORMAL_LOCAL}
        paint={styles.localDotPaint}
      />
      <Layer
        id="rail-stations-label-local"
        type="symbol"
        minzoom={11.4}
        filter={IS_NORMAL_LOCAL}
        layout={styles.localLabelLayout}
        paint={styles.localLabelPaint}
      />
    </Source>
  );
}

export default memo(StationLayers);
