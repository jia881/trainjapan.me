import { Source, Layer } from 'react-map-gl/mapbox';
import type { ExpressionSpecification } from 'mapbox-gl';

interface SeasonCitiesLayerProps {
  data: GeoJSON.FeatureCollection;
  season: 'spring' | 'autumn';
  selectedCityId: string | null;
}

const FONT = ['Open Sans Semibold', 'Arial Unicode MS Bold'] as const;

export default function SeasonCitiesLayer({ data, season, selectedCityId }: SeasonCitiesLayerProps) {
  const activeId = selectedCityId ?? '';
  const isSelected: ExpressionSpecification = ['==', ['get', 'id'], activeId];
  const baseColor = season === 'spring' ? '#b84a68' : '#a8362a';

  return (
    <Source id="season-cities-src" type="geojson" data={data}>
      <Layer
        id="season-cities-hit"
        type="circle"
        paint={{ 'circle-radius': 13, 'circle-opacity': 0 }}
      />
      <Layer
        id="season-cities-dot"
        type="circle"
        paint={{
          'circle-radius': ['case', isSelected, 6.5, 3.6],
          'circle-color': ['case', isSelected, '#c4623f', baseColor],
          'circle-stroke-color': '#ffffff',
          'circle-stroke-width': 1.5,
        }}
      />
      <Layer
        id="season-cities-label"
        type="symbol"
        layout={{
          'text-field': ['get', 'label'],
          'text-font': [...FONT],
          'text-size': 11,
          'text-offset': [0, 1.0],
          'text-anchor': 'top',
          'text-allow-overlap': false,
          'text-padding': 6,
          'symbol-sort-key': ['case', isSelected, 0, 1],
        }}
        paint={{
          'text-color': ['case', isSelected, '#9c4527', baseColor],
          'text-halo-color': 'rgba(255, 255, 255, 0.94)',
          'text-halo-width': 1.6,
        }}
      />
    </Source>
  );
}
