import { memo, useMemo } from 'react';
import { Source, Layer } from 'react-map-gl/mapbox';
import type { ExpressionSpecification } from 'mapbox-gl';

interface SeasonCitiesLayerProps {
  data: GeoJSON.FeatureCollection;
  season: 'spring' | 'autumn';
  selectedCityId: string | null;
}

const FONT = ['Open Sans Semibold', 'Arial Unicode MS Bold'];
const HIT_PAINT = { 'circle-radius': 13, 'circle-opacity': 0 };

function SeasonCitiesLayer({ data, season, selectedCityId }: SeasonCitiesLayerProps) {
  const styles = useMemo(() => {
    const activeId = selectedCityId ?? '';
    const isSelected: ExpressionSpecification = ['==', ['get', 'id'], activeId];
    const baseColor = season === 'spring' ? '#b84a68' : '#a8362a';

    return {
      dotPaint: {
        'circle-radius': ['case', isSelected, 6.5, 3.6] as ExpressionSpecification,
        'circle-color': ['case', isSelected, '#c4623f', baseColor] as ExpressionSpecification,
        'circle-stroke-color': '#ffffff',
        'circle-stroke-width': 1.5,
      },
      labelLayout: {
        'text-field': ['get', 'label'] as ExpressionSpecification,
        'text-font': FONT,
        'text-size': 11,
        'text-offset': [0, 1.0] as [number, number],
        'text-anchor': 'top' as const,
        'text-allow-overlap': false,
        'text-padding': 6,
        'symbol-sort-key': ['case', isSelected, 0, 1] as ExpressionSpecification,
      },
      labelPaint: {
        'text-color': ['case', isSelected, '#9c4527', baseColor] as ExpressionSpecification,
        'text-halo-color': 'rgba(255, 255, 255, 0.94)',
        'text-halo-width': 1.6,
      },
    };
  }, [season, selectedCityId]);

  return (
    <Source id="season-cities-src" type="geojson" data={data}>
      <Layer
        id="season-cities-hit"
        type="circle"
        paint={HIT_PAINT}
      />
      <Layer
        id="season-cities-dot"
        type="circle"
        paint={styles.dotPaint}
      />
      <Layer
        id="season-cities-label"
        type="symbol"
        layout={styles.labelLayout}
        paint={styles.labelPaint}
      />
    </Source>
  );
}

export default memo(SeasonCitiesLayer);
