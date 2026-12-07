import { memo, useMemo } from 'react';
import { Source, Layer } from 'react-map-gl/mapbox';
import type { ExpressionSpecification, FilterSpecification } from 'mapbox-gl';
import type { AmedasMetric } from '@/lib/seasonPaint';

interface AmedasLayerProps {
  data: GeoJSON.FeatureCollection;
  metric: AmedasMetric;
  selectedStationId: string | null;
}

const FONT = ['Open Sans Semibold', 'Arial Unicode MS Bold'];
const HIT_PRIMARY_PAINT = { 'circle-radius': 13, 'circle-opacity': 0 };
const HIT_MINOR_PAINT = { 'circle-radius': 12, 'circle-opacity': 0 };

function stationColorExpr(metric: AmedasMetric, isSelected: ExpressionSpecification): ExpressionSpecification {
  if (metric === 'temp') {
    return [
      'case',
      isSelected, '#c4623f',
      [
        'interpolate', ['linear'], ['get', 'value'],
        -5, '#3a6b9c',
        2, '#6fa3c7',
        10, '#6aa9b3',
        18, '#b5b867',
        24, '#e59a3c',
        30, '#df7444',
        35, '#b8352c',
      ],
    ];
  }
  if (metric === 'precipitation1h') {
    return [
      'case',
      isSelected, '#c4623f',
      ['<=', ['get', 'value'], 0], '#64748b',
      [
        'interpolate', ['linear'], ['get', 'value'],
        0.2, '#38bdf8',
        3, '#2563eb',
        10, '#1e40af',
        30, '#7a3b7e',
      ],
    ];
  }
  return [
    'case',
    isSelected, '#c4623f',
    ['<=', ['get', 'value'], 0], '#94a3b8',
    [
      'interpolate', ['linear'], ['get', 'value'],
      1, '#38bdf8',
      30, '#0284c7',
      100, '#1d4ed8',
      250, '#312e81',
    ],
  ];
}

function AmedasLayer({ data, metric, selectedStationId }: AmedasLayerProps) {
  const styles = useMemo(() => {
    const activeId = selectedStationId ?? '';
    const isSelected: ExpressionSpecification = ['==', ['get', 'id'], activeId];
    const showOverview: FilterSpecification = [
      'any',
      ['==', ['get', 'isPrimary'], true],
      ['==', ['get', 'isActiveEvent'], true],
      ['==', ['get', 'id'], activeId],
    ];
    const minorOnly: FilterSpecification = [
      'all',
      ['!=', ['get', 'isPrimary'], true],
      ['!=', ['get', 'isActiveEvent'], true],
      ['!=', ['get', 'id'], activeId],
    ];

    const dotColor = stationColorExpr(metric, isSelected);
    const sortKey: ExpressionSpecification = [
      'case',
      isSelected, 0,
      ['==', ['get', 'isActiveEvent'], true], 1,
      ['==', ['get', 'isPrimary'], true], 2,
      3,
    ];
    const textColor: ExpressionSpecification = [
      'case',
      isSelected, '#9c4527',
      ['==', ['get', 'isActiveEvent'], true], '#1d4ed8',
      '#1f1e1d',
    ];

    return {
      showOverview,
      minorOnly,
      primaryDotPaint: {
        'circle-radius': [
          'case',
          isSelected, 7,
          ['==', ['get', 'isActiveEvent'], true], 5.8,
          4.2,
        ] as ExpressionSpecification,
        'circle-color': dotColor,
        'circle-stroke-color': '#ffffff',
        'circle-stroke-width': 1.6,
      },
      primaryLabelLayout: {
        'text-field': ['get', 'label'] as ExpressionSpecification,
        'text-font': FONT,
        'text-size': 11,
        'text-offset': [0, 1.05] as [number, number],
        'text-anchor': 'top' as const,
        'text-allow-overlap': false,
        'text-padding': 5,
        'symbol-sort-key': sortKey,
      },
      primaryLabelPaint: {
        'text-color': textColor,
        'text-halo-color': 'rgba(255, 255, 255, 0.96)',
        'text-halo-width': 1.8,
      },
      minorDotPaint: {
        'circle-radius': 3.1,
        'circle-color': dotColor,
        'circle-stroke-color': '#ffffff',
        'circle-stroke-width': 1.2,
      },
      allLabelLayout: {
        'text-field': ['get', 'label'] as ExpressionSpecification,
        'text-font': FONT,
        'text-size': 11,
        'text-offset': [0, 0.95] as [number, number],
        'text-anchor': 'top' as const,
        'text-allow-overlap': false,
        'text-padding': 4,
        'symbol-sort-key': sortKey,
      },
      allLabelPaint: {
        'text-color': textColor,
        'text-halo-color': 'rgba(255, 255, 255, 0.96)',
        'text-halo-width': 1.6,
      },
    };
  }, [metric, selectedStationId]);

  return (
    <Source id="amedas-stations-src" type="geojson" data={data}>
      {/* Primary JMA observatories, active rain/snow stations, and selected station */}
      <Layer
        id="amedas-stations-hit-primary"
        type="circle"
        filter={styles.showOverview}
        paint={HIT_PRIMARY_PAINT}
      />
      <Layer
        id="amedas-stations-dot-primary"
        type="circle"
        filter={styles.showOverview}
        paint={styles.primaryDotPaint}
      />
      <Layer
        id="amedas-stations-label-primary"
        type="symbol"
        maxzoom={8}
        filter={styles.showOverview}
        layout={styles.primaryLabelLayout}
        paint={styles.primaryLabelPaint}
      />

      {/* Secondary AMeDAS automated stations visible on zoom-in */}
      <Layer
        id="amedas-stations-hit-minor"
        type="circle"
        minzoom={8}
        filter={styles.minorOnly}
        paint={HIT_MINOR_PAINT}
      />
      <Layer
        id="amedas-stations-dot-minor"
        type="circle"
        minzoom={8}
        filter={styles.minorOnly}
        paint={styles.minorDotPaint}
      />
      <Layer
        id="amedas-stations-label-all"
        type="symbol"
        minzoom={8}
        layout={styles.allLabelLayout}
        paint={styles.allLabelPaint}
      />
    </Source>
  );
}

export default memo(AmedasLayer);
