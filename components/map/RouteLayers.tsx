import { Source, Layer } from 'react-map-gl/mapbox';
import type { ExpressionSpecification } from 'mapbox-gl';
import { IS_SHINKANSEN, LABEL_OFFSET, LINE_OFFSET, byKind } from '@/lib/routeStyle';

interface RouteLayersProps {
  data: GeoJSON.FeatureCollection;
  opacity: ExpressionSpecification | number;
  glowOpacity: ExpressionSpecification | number;
  labelOpacity: ExpressionSpecification | number;
}

const ZOOM = ['interpolate', ['linear'], ['zoom']] as const;
const ROUND = { 'line-cap': 'round', 'line-join': 'round' } as const;

export default function RouteLayers({ data, opacity, glowOpacity, labelOpacity }: RouteLayersProps) {
  const casingOpacity: ExpressionSpecification | number =
    typeof opacity === 'number' ? +(opacity * 0.45).toFixed(3) : ['*', opacity, 0.45];

  return (
    <Source id="train-routes" type="geojson" data={data}>
      <Layer
        id="train-routes-glow"
        type="line"
        paint={{
          'line-color': ['get', 'color'],
          'line-width': [...ZOOM, 4, byKind(5.5, 2.5), 8, byKind(8.5, 4.0), 12, byKind(11.5, 6.0)],
          'line-blur': byKind(4, 2),
          'line-offset': LINE_OFFSET,
          'line-opacity': glowOpacity,
        }}
        layout={ROUND}
      />
      {/* 墨褐细微外描边衬底：确保海幸山幸、Spacia X、东北 EMOTION 等浅色线路在和纸/雪白底图上始终清晰可辨 */}
      <Layer
        id="train-routes-casing"
        type="line"
        paint={{
          'line-color': '#2c241b',
          'line-width': [...ZOOM, 4, byKind(4.4, 3.0), 8, byKind(6.4, 4.0), 12, byKind(8.5, 5.0)],
          'line-offset': LINE_OFFSET,
          'line-opacity': casingOpacity,
        }}
        layout={ROUND}
      />
      {/* 线路基底与外轨层：在来线/特急为实线，新干线为彩色外轨 */}
      <Layer
        id="train-routes-core"
        type="line"
        paint={{
          'line-color': ['get', 'color'],
          'line-width': [...ZOOM, 4, byKind(3.2, 1.8), 8, byKind(4.8, 2.4), 12, byKind(6.5, 3.2)],
          'line-offset': LINE_OFFSET,
          'line-opacity': opacity,
        }}
        layout={ROUND}
      />
      {/* 新干线中空白色路基槽层：呈现标准双线轨道中空效果 */}
      <Layer
        id="train-routes-shinkansen-bed"
        type="line"
        filter={IS_SHINKANSEN}
        paint={{
          'line-color': '#ffffff',
          'line-width': [...ZOOM, 4, 1.8, 8, 3.0, 12, 4.2],
          'line-offset': LINE_OFFSET,
          'line-opacity': opacity,
        }}
        layout={{ 'line-cap': 'butt', 'line-join': 'round' }}
      />
      {/* 新干线实心交替色块层：经典矩形切块，与中空白色槽交替 */}
      <Layer
        id="train-routes-shinkansen-dash"
        type="line"
        filter={IS_SHINKANSEN}
        paint={{
          'line-color': ['get', 'color'],
          'line-dasharray': [2.8, 2.8],
          'line-width': [...ZOOM, 4, 3.2, 8, 4.8, 12, 6.5],
          'line-offset': LINE_OFFSET,
          'line-opacity': opacity,
        }}
        layout={{ 'line-cap': 'butt', 'line-join': 'round' }}
      />
      {/* 透明的宽命中层：线路本身只有 2~6px，单独加一层方便点击/悬停 */}
      <Layer
        id="train-routes-hit"
        type="line"
        paint={{
          'line-color': '#000',
          'line-width': 14,
          'line-opacity': 0,
          'line-offset': LINE_OFFSET,
        }}
      />
      <Layer
        id="train-routes-label"
        type="symbol"
        layout={{
          'symbol-placement': 'line',
          'symbol-spacing': 480,
          'text-field': ['get', 'name'],
          'text-font': ['Open Sans Semibold', 'Arial Unicode MS Bold'],
          'text-size': 11,
          'text-letter-spacing': 0.1,
          'text-keep-upright': true,
          'text-max-angle': 25,
          'text-padding': 1,
          'text-pitch-alignment': 'viewport',
          'text-offset': LABEL_OFFSET,
        }}
        paint={{
          'text-color': '#000000',
          'text-halo-color': '#ffffff',
          'text-halo-width': 1.5,
          'text-opacity': labelOpacity,
        }}
      />
    </Source>
  );
}
