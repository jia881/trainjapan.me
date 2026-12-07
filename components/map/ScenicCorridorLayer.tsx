'use client';

import { memo } from 'react';
import { Source, Layer } from 'react-map-gl/mapbox';
import type { ExpressionSpecification } from 'mapbox-gl';

export const SCENIC_RIBBON_HIT_LAYER_ID = 'scenic-corridor-hit';

const AURA_PAINT = {
  'line-color': '#f59e0b',
  'line-width': ['interpolate', ['linear'], ['zoom'], 4, 10, 8, 15, 12, 22] as ExpressionSpecification,
  'line-blur': ['interpolate', ['linear'], ['zoom'], 4, 5, 8, 8, 12, 11] as ExpressionSpecification,
  'line-opacity': 0.34,
};
const AURA_LAYOUT = { 'line-cap': 'round' as const, 'line-join': 'round' as const };

const PIN_RING_PAINT = {
  'circle-radius': ['interpolate', ['linear'], ['zoom'], 4, 8, 8, 11, 12, 13] as ExpressionSpecification,
  'circle-color': '#f59e0b',
  'circle-opacity': 0.24,
};
const PIN_DOT_PAINT = {
  'circle-radius': ['interpolate', ['linear'], ['zoom'], 4, 4.8, 8, 6.2, 12, 7.6] as ExpressionSpecification,
  'circle-color': '#fffbeb',
  'circle-stroke-color': '#d97706',
  'circle-stroke-width': 1.8,
};
const PIN_HIT_PAINT = {
  'circle-radius': 16,
  'circle-color': '#000000',
  'circle-opacity': 0,
};
const PIN_LABEL_LAYOUT = {
  'text-field': ['get', 'pinLabel'] as ExpressionSpecification,
  'text-font': ['Open Sans Semibold', 'Arial Unicode MS Bold'],
  'text-size': 11,
  'text-variable-anchor': ['left', 'right', 'top', 'bottom'] as ('left' | 'right' | 'top' | 'bottom')[],
  'text-radial-offset': 0.85,
  'text-justify': 'auto' as const,
  'text-optional': true,
};
const PIN_LABEL_PAINT = {
  'text-color': '#92400e',
  'text-halo-color': '#fffbeb',
  'text-halo-width': 2.0,
};

/**
 * Rendered UNDERNEATH <RouteLayers /> so the railway track keeps 100% of its native
 * solid/Shinkansen cartography while a soft warm ambient halo hints at the scenic stretch.
 */
export const ScenicCorridorAura = memo(function ScenicCorridorAura({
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
        paint={AURA_PAINT}
        layout={AURA_LAYOUT}
      />
    </Source>
  );
});

/**
 * Rendered ABOVE <RouteLayers /> as a single compact viewpoint dot + smart-placed label
 * at the midpoint of the scenic section (clickable to fly to the 3D viewpoint).
 */
export const ScenicCorridorPins = memo(function ScenicCorridorPins({
  data,
}: {
  data: GeoJSON.FeatureCollection<GeoJSON.Point>;
}) {
  if (data.features.length === 0) return null;

  return (
    <Source id="scenic-corridor-pins" type="geojson" data={data}>
      <Layer id="scenic-corridor-pin-ring" type="circle" paint={PIN_RING_PAINT} />
      <Layer id="scenic-corridor-pin-dot" type="circle" paint={PIN_DOT_PAINT} />
      <Layer id={SCENIC_RIBBON_HIT_LAYER_ID} type="circle" paint={PIN_HIT_PAINT} />
      <Layer id="scenic-corridor-pin-label" type="symbol" layout={PIN_LABEL_LAYOUT} paint={PIN_LABEL_PAINT} />
    </Source>
  );
});
