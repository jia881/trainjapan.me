'use client';

import { Source, Layer } from 'react-map-gl/mapbox';

export const SCENIC_RIBBON_HIT_LAYER_ID = 'scenic-corridor-hit';

/**
 * Rendered UNDERNEATH <RouteLayers /> so the railway track keeps 100% of its native
 * solid/Shinkansen cartography while a soft warm ambient halo hints at the scenic stretch.
 */
export function ScenicCorridorAura({
  data,
}: {
  data: GeoJSON.FeatureCollection<GeoJSON.LineString>;
}) {
  if (data.features.length === 0) return null;

  return (
    <Source id="scenic-corridor-aura" type="geojson" data={data}>
      <Layer
        id="scenic-corridor-glow"
        type="line"
        paint={{
          'line-color': '#f59e0b',
          'line-width': ['interpolate', ['linear'], ['zoom'], 4, 10, 8, 15, 12, 22],
          'line-blur': ['interpolate', ['linear'], ['zoom'], 4, 5, 8, 8, 12, 11],
          'line-opacity': 0.34,
        }}
        layout={{ 'line-cap': 'round', 'line-join': 'round' }}
      />
    </Source>
  );
}

/**
 * Rendered ABOVE <RouteLayers /> as a single compact viewpoint dot + smart-placed label
 * at the midpoint of the scenic section (clickable to fly to the 3D viewpoint).
 */
export function ScenicCorridorPins({
  data,
}: {
  data: GeoJSON.FeatureCollection<GeoJSON.Point>;
}) {
  if (data.features.length === 0) return null;

  return (
    <Source id="scenic-corridor-pins" type="geojson" data={data}>
      <Layer
        id="scenic-corridor-pin-ring"
        type="circle"
        paint={{
          'circle-radius': ['interpolate', ['linear'], ['zoom'], 4, 8, 8, 11, 12, 13],
          'circle-color': '#f59e0b',
          'circle-opacity': 0.24,
        }}
      />
      <Layer
        id="scenic-corridor-pin-dot"
        type="circle"
        paint={{
          'circle-radius': ['interpolate', ['linear'], ['zoom'], 4, 4.8, 8, 6.2, 12, 7.6],
          'circle-color': '#fffbeb',
          'circle-stroke-color': '#d97706',
          'circle-stroke-width': 1.8,
        }}
      />
      <Layer
        id={SCENIC_RIBBON_HIT_LAYER_ID}
        type="circle"
        paint={{
          'circle-radius': 16,
          'circle-color': '#000000',
          'circle-opacity': 0,
        }}
      />
      <Layer
        id="scenic-corridor-pin-label"
        type="symbol"
        layout={{
          'text-field': ['get', 'pinLabel'],
          'text-font': ['Open Sans Semibold', 'Arial Unicode MS Bold'],
          'text-size': 11,
          'text-variable-anchor': ['left', 'right', 'top', 'bottom'],
          'text-radial-offset': 0.85,
          'text-justify': 'auto',
          'text-optional': true,
        }}
        paint={{
          'text-color': '#92400e',
          'text-halo-color': '#fffbeb',
          'text-halo-width': 2.0,
        }}
      />
    </Source>
  );
}
