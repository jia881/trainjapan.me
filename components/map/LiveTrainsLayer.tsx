import { Source, Layer } from 'react-map-gl/mapbox';

interface LiveTrainsLayerProps {
  data: GeoJSON.FeatureCollection<GeoJSON.Point>;
  visible: boolean;
}

const FONT = ['Open Sans Semibold', 'Arial Unicode MS Bold'] as const;

export const LIVE_TRAINS_HIT_LAYER_ID = 'rail-live-trains-hit';

export default function LiveTrainsLayer({ data, visible }: LiveTrainsLayerProps) {
  if (!visible) return null;

  return (
    <Source id="rail-live-trains-src" type="geojson" data={data}>
      {/* Warm outer halo to distinguish active simulated trains from static stations */}
      <Layer
        id="rail-live-trains-halo"
        type="circle"
        paint={{
          'circle-radius': ['match', ['get', 'kind'], 'shinkansen', 11, 'sleeper', 12, 9.5],
          'circle-color': ['get', 'color'],
          'circle-opacity': 0.26,
          'circle-stroke-color': ['get', 'color'],
          'circle-stroke-width': 1,
          'circle-stroke-opacity': 0.55,
        }}
      />
      <Layer
        id="rail-live-trains-dot"
        type="circle"
        paint={{
          'circle-radius': ['match', ['get', 'kind'], 'shinkansen', 6, 'sleeper', 6.5, 5],
          'circle-color': ['get', 'color'],
          'circle-stroke-color': '#ffffff',
          'circle-stroke-width': 2,
        }}
      />
      <Layer
        id="rail-live-trains-hit"
        type="circle"
        paint={{
          'circle-radius': 15,
          'circle-opacity': 0,
        }}
      />
      <Layer
        id="rail-live-trains-label"
        type="symbol"
        minzoom={5.5}
        layout={{
          'text-field': ['get', 'trainName'],
          'text-font': [...FONT],
          'text-size': 10.5,
          'text-offset': [0, -1.2],
          'text-anchor': 'bottom',
          'text-allow-overlap': false,
          'text-padding': 4,
          'symbol-sort-key': 1,
        }}
        paint={{
          'text-color': '#1f1e1d',
          'text-halo-color': 'rgba(250, 249, 245, 0.96)',
          'text-halo-width': 2,
        }}
      />
    </Source>
  );
}
