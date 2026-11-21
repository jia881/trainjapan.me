import { Source, Layer } from 'react-map-gl/mapbox';
import type { ExpressionSpecification, FilterSpecification } from 'mapbox-gl';

interface StationLayersProps {
  data: GeoJSON.FeatureCollection<GeoJSON.Point>;
  visible: boolean;
  reachabilityActive?: boolean;
}

const FONT = ['Open Sans Semibold', 'Arial Unicode MS Bold'] as const;

export const STATION_HIT_LAYER_IDS = [
  'rail-stations-hit-focus',
  'rail-stations-hit-hub',
  'rail-stations-hit-major',
  'rail-stations-hit-local',
] as const;

export default function StationLayers({ data, visible, reachabilityActive = false }: StationLayersProps) {
  if (!visible) return null;

  const isFocus: FilterSpecification = ['==', ['get', 'isFocus'], true];
  const isNormalHub: FilterSpecification = ['all', ['!=', ['get', 'isFocus'], true], ['==', ['get', 'tier'], 'hub']];
  const isNormalMajor: FilterSpecification = ['all', ['!=', ['get', 'isFocus'], true], ['==', ['get', 'tier'], 'major']];
  const isNormalLocal: FilterSpecification = ['all', ['!=', ['get', 'isFocus'], true], ['==', ['get', 'tier'], 'local']];

  const focusRingColor: ExpressionSpecification = [
    'case',
    ['==', ['get', 'isSelected'], true], '#c4623f',
    ['==', ['get', 'isHoveredEndpoint'], true], '#c4623f',
    ['==', ['get', 'isBoundaryActive'], true], '#d97706',
    ['==', ['get', 'isTripEndpoint'], true], '#4338ca',
    '#0f766e',
  ];

  const focusDotFill: ExpressionSpecification = [
    'case',
    ['==', ['get', 'isSelected'], true], '#c4623f',
    ['==', ['get', 'isHoveredEndpoint'], true], '#c4623f',
    ['==', ['get', 'isBoundaryActive'], true], '#f59e0b',
    ['==', ['get', 'isTripEndpoint'], true], '#4338ca',
    '#ffffff',
  ];

  const focusDotStroke: ExpressionSpecification = [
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

  const focusLabelColor: ExpressionSpecification = [
    'case',
    ['==', ['get', 'isSelected'], true], '#9c4527',
    ['==', ['get', 'isHoveredEndpoint'], true], '#9c4527',
    ['==', ['get', 'isBoundaryActive'], true], '#b45309',
    ['==', ['get', 'isTripEndpoint'], true], '#312e81',
    '#1f1e1d',
  ];

  const focusSortKey: ExpressionSpecification = [
    'case',
    ['==', ['get', 'isSelected'], true], 0,
    ['==', ['get', 'isHoveredEndpoint'], true], 1,
    ['==', ['get', 'isBoundaryActive'], true], 2,
    ['==', ['get', 'isTripEndpoint'], true], 3,
    4,
  ];

  const normalStrokeColor: ExpressionSpecification = [
    'case',
    ['==', ['get', 'isBoundary'], true], '#b45309',
    ['==', ['get', 'isShinkansen'], true], '#0f766e',
    '#44403c',
  ];

  const dotFillHub: ExpressionSpecification | string = reachabilityActive
    ? ['get', 'reachColor']
    : '#ffffff';
  const dotStrokeHub: ExpressionSpecification = reachabilityActive
    ? ['case', ['==', ['get', 'reachInBudget'], true], '#ffffff', '#e5e7eb']
    : normalStrokeColor;
  const dotOpacityReach: ExpressionSpecification | number = reachabilityActive
    ? ['case', ['==', ['get', 'reachInBudget'], true], 0.96, 0.24]
    : 1;
  const labelOpacityReach: ExpressionSpecification | number = reachabilityActive
    ? ['case', ['==', ['get', 'reachInBudget'], true], 1, 0.28]
    : 1;

  return (
    <Source id="rail-stations-src" type="geojson" data={data}>
      {/* Halo ring for selected, Pass-boundary, trip-endpoint, and selected-route stations */}
      <Layer
        id="rail-stations-focus-ring"
        type="circle"
        filter={isFocus}
        paint={{
          'circle-radius': [
            'case',
            ['any', ['==', ['get', 'isSelected'], true], ['==', ['get', 'isHoveredEndpoint'], true]],
            12,
            ['any', ['==', ['get', 'isBoundaryActive'], true], ['==', ['get', 'isTripEndpoint'], true]],
            10.5,
            8,
          ],
          'circle-color': focusRingColor,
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
          ],
          'circle-stroke-color': focusRingColor,
          'circle-stroke-width': [
            'case',
            ['any', ['==', ['get', 'isBoundaryActive'], true], ['==', ['get', 'isSelected'], true]],
            1.6,
            0.8,
          ],
          'circle-stroke-opacity': 0.85,
        }}
      />

      <Layer
        id="rail-stations-hit-focus"
        type="circle"
        filter={isFocus}
        paint={{ 'circle-radius': 13, 'circle-opacity': 0 }}
      />
      <Layer
        id="rail-stations-dot-focus"
        type="circle"
        filter={isFocus}
        paint={{
          'circle-radius': [
            'case',
            ['any', ['==', ['get', 'isSelected'], true], ['==', ['get', 'isHoveredEndpoint'], true]],
            6.5,
            ['any', ['==', ['get', 'isBoundaryActive'], true], ['==', ['get', 'isTripEndpoint'], true]],
            5.6,
            4.5,
          ],
          'circle-color': focusDotFill,
          'circle-stroke-color': focusDotStroke,
          'circle-stroke-width': 2,
        }}
      />
      <Layer
        id="rail-stations-label-focus"
        type="symbol"
        filter={isFocus}
        layout={{
          'text-field': ['get', 'label'],
          'text-font': [...FONT],
          'text-size': [
            'case',
            ['any', ['==', ['get', 'isSelected'], true], ['==', ['get', 'isBoundaryActive'], true], ['==', ['get', 'isTripEndpoint'], true]],
            12,
            11,
          ],
          'text-offset': [0, 1.0],
          'text-anchor': 'top',
          'text-allow-overlap': false,
          'text-padding': 4,
          'symbol-sort-key': focusSortKey,
        }}
        paint={{
          'text-color': focusLabelColor,
          'text-halo-color': 'rgba(255, 255, 255, 0.96)',
          'text-halo-width': 2,
        }}
      />

      {/* Hub stations (Shinkansen / multi-route junctions) */}
      <Layer
        id="rail-stations-hit-hub"
        type="circle"
        minzoom={reachabilityActive ? 4.2 : 5.4}
        filter={isNormalHub}
        paint={{ 'circle-radius': 11, 'circle-opacity': 0 }}
      />
      <Layer
        id="rail-stations-dot-hub"
        type="circle"
        minzoom={reachabilityActive ? 4.2 : 5.4}
        filter={isNormalHub}
        paint={{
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
          ],
          'circle-color': dotFillHub,
          'circle-opacity': dotOpacityReach,
          'circle-stroke-color': dotStrokeHub,
          'circle-stroke-opacity': dotOpacityReach,
          'circle-stroke-width': ['case', ['==', ['get', 'isBoundary'], true], 2.0, 1.6],
        }}
      />
      <Layer
        id="rail-stations-label-hub"
        type="symbol"
        minzoom={reachabilityActive ? 4.6 : 6.4}
        filter={isNormalHub}
        layout={{
          'text-field': ['get', reachabilityActive ? 'reachLabel' : 'name'],
          'text-font': [...FONT],
          'text-size': 11,
          'text-offset': [0, 0.9],
          'text-anchor': 'top',
          'text-allow-overlap': false,
          'text-padding': 5,
          'symbol-sort-key': 5,
        }}
        paint={{
          'text-color': '#292524',
          'text-opacity': labelOpacityReach,
          'text-halo-color': 'rgba(255, 255, 255, 0.94)',
          'text-halo-width': 1.7,
        }}
      />

      {/* Major regional stations */}
      <Layer
        id="rail-stations-hit-major"
        type="circle"
        minzoom={reachabilityActive ? 5.8 : 7.8}
        filter={isNormalMajor}
        paint={{ 'circle-radius': 10, 'circle-opacity': 0 }}
      />
      <Layer
        id="rail-stations-dot-major"
        type="circle"
        minzoom={reachabilityActive ? 5.8 : 7.8}
        filter={isNormalMajor}
        paint={{
          'circle-radius': ['interpolate', ['linear'], ['zoom'], 5.8, reachabilityActive ? 3.5 : 2.3, 11, 4.4],
          'circle-color': reachabilityActive ? ['get', 'reachColor'] : '#ffffff',
          'circle-opacity': dotOpacityReach,
          'circle-stroke-color': reachabilityActive ? '#ffffff' : normalStrokeColor,
          'circle-stroke-opacity': dotOpacityReach,
          'circle-stroke-width': 1.4,
        }}
      />
      <Layer
        id="rail-stations-label-major"
        type="symbol"
        minzoom={reachabilityActive ? 7.2 : 8.6}
        filter={isNormalMajor}
        layout={{
          'text-field': ['get', reachabilityActive ? 'reachLabel' : 'name'],
          'text-font': [...FONT],
          'text-size': 10.5,
          'text-offset': [0, 0.85],
          'text-anchor': 'top',
          'text-allow-overlap': false,
          'text-padding': 4,
          'symbol-sort-key': 6,
        }}
        paint={{
          'text-color': '#44403c',
          'text-opacity': labelOpacityReach,
          'text-halo-color': 'rgba(255, 255, 255, 0.94)',
          'text-halo-width': 1.6,
        }}
      />

      {/* Local / scenic line stations */}
      <Layer
        id="rail-stations-hit-local"
        type="circle"
        minzoom={10.5}
        filter={isNormalLocal}
        paint={{ 'circle-radius': 10, 'circle-opacity': 0 }}
      />
      <Layer
        id="rail-stations-dot-local"
        type="circle"
        minzoom={10.5}
        filter={isNormalLocal}
        paint={{
          'circle-radius': reachabilityActive ? 3.2 : 2.6,
          'circle-color': reachabilityActive ? ['get', 'reachColor'] : '#ffffff',
          'circle-opacity': dotOpacityReach,
          'circle-stroke-color': reachabilityActive ? '#ffffff' : '#78716c',
          'circle-stroke-opacity': dotOpacityReach,
          'circle-stroke-width': 1.2,
        }}
      />
      <Layer
        id="rail-stations-label-local"
        type="symbol"
        minzoom={11.4}
        filter={isNormalLocal}
        layout={{
          'text-field': ['get', reachabilityActive ? 'reachLabel' : 'name'],
          'text-font': [...FONT],
          'text-size': 10,
          'text-offset': [0, 0.8],
          'text-anchor': 'top',
          'text-allow-overlap': false,
          'text-padding': 4,
          'symbol-sort-key': 7,
        }}
        paint={{
          'text-color': '#57534e',
          'text-opacity': labelOpacityReach,
          'text-halo-color': 'rgba(255, 255, 255, 0.94)',
          'text-halo-width': 1.5,
        }}
      />
    </Source>
  );
}
