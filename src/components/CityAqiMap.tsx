import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { ChevronDown, ChevronUp, Compass, LocateFixed } from 'lucide-react';
import {
  buildCitySpatialAqiOverlay,
  type SpatialAqiZone,
} from '../utils/cityAqiMapData';

interface CityAqiMapProps {
  cityName: string;
  currentAqi: number;
}

function createSafeZonePopupElement(
  zone: SpatialAqiZone,
  cityName: string,
): HTMLElement {
  const container = document.createElement('div');
  container.className = 'text-xs leading-snug text-slate-800 max-w-[210px]';

  const cityEl = document.createElement('p');
  cityEl.className = 'text-[11px] font-medium text-slate-500 m-0';
  cityEl.textContent = cityName;
  container.appendChild(cityEl);

  const titleEl = document.createElement('p');
  titleEl.className = 'mt-0.5 font-semibold text-slate-900 m-0';
  titleEl.textContent = zone.name;
  container.appendChild(titleEl);

  const metricEl = document.createElement('p');
  metricEl.className = 'mt-1 font-mono font-semibold text-slate-900 m-0';
  metricEl.textContent = `AQI ${zone.aqi} (${zone.severity}) · ~${zone.pm25} µg/m³`;
  container.appendChild(metricEl);

  const noteEl = document.createElement('p');
  noteEl.className = 'mt-1 text-[11px] text-slate-600 m-0';
  noteEl.textContent = zone.guidanceNote;
  container.appendChild(noteEl);

  return container;
}

export const CityAqiMap: React.FC<CityAqiMapProps> = ({
  cityName,
  currentAqi,
}) => {
  const [isExpanded, setIsExpanded] = useState<boolean>(true);
  const [selectedZoneId, setSelectedZoneId] = useState<string>('zone-core');

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const overlayLayerRef = useRef<L.LayerGroup | null>(null);

  const overlay = useMemo(
    () => buildCitySpatialAqiOverlay(cityName, currentAqi),
    [cityName, currentAqi],
  );

  const activeZone = useMemo(
    () =>
      overlay.zones.find((z) => z.id === selectedZoneId) ?? overlay.zones[0],
    [overlay.zones, selectedZoneId],
  );

  useEffect(() => {
    if (!isExpanded || !mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      const map = L.map(mapContainerRef.current, {
        center: [overlay.center.lat, overlay.center.lng],
        zoom: 11,
        zoomControl: true,
        scrollWheelZoom: false,
      });

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap',
        maxZoom: 18,
      }).addTo(map);

      overlayLayerRef.current = L.layerGroup().addTo(map);
      mapInstanceRef.current = map;
    }

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
        overlayLayerRef.current = null;
      }
    };
  }, [isExpanded]);

  useEffect(() => {
    const map = mapInstanceRef.current;
    const layerGroup = overlayLayerRef.current;
    if (!isExpanded || !map || !layerGroup) return;

    layerGroup.clearLayers();

    overlay.zones.forEach((zone) => {
      const isCore = zone.zoneType === 'core';
      const circle = L.circle([zone.lat, zone.lng], {
        radius: zone.radiusMeters,
        color: zone.strokeColor,
        weight: isCore ? 2 : 1.5,
        opacity: 0.85,
        fillColor: zone.fillColor,
        fillOpacity: isCore ? 0.24 : 0.18,
      });

      const marker = L.circleMarker([zone.lat, zone.lng], {
        radius: isCore ? 8 : 6,
        color: '#FFFFFF',
        weight: 2,
        fillColor: zone.strokeColor,
        fillOpacity: 1,
      });

      const popupContent = createSafeZonePopupElement(zone, overlay.cityName);
      circle.bindPopup(popupContent);
      marker.bindPopup(popupContent);
      marker.bindTooltip(`${zone.name}: AQI ${zone.aqi}`, {
        direction: 'top',
        offset: [0, -6],
      });

      const onSelectZone = () => {
        setSelectedZoneId(zone.id);
      };
      circle.on('click', onSelectZone);
      marker.on('click', onSelectZone);

      circle.addTo(layerGroup);
      marker.addTo(layerGroup);
    });

    map.setView([overlay.center.lat, overlay.center.lng], 11, {
      animate: false,
    });
  }, [isExpanded, overlay]);

  const handleRecenter = () => {
    const map = mapInstanceRef.current;
    if (!map) return;
    setSelectedZoneId('zone-core');
    map.setView([overlay.center.lat, overlay.center.lng], 11, {
      animate: true,
    });
  };

  return (
    <div
      data-testid="city-aqi-map-card"
      className="flex h-full flex-col rounded-xl border border-slate-200 bg-slate-50/60 p-4"
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-1.5">
            <Compass className="h-4 w-4 text-teal-700" aria-hidden="true" />
            <h2 className="font-display text-sm font-semibold text-slate-900">
              Local AQI Spatial Map
            </h2>
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-600">
            <span>{overlay.cityName}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              Arterial peak: {overlay.hotspotAqi}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              Park buffer: {overlay.cleanestZoneAqi}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 self-start sm:self-center">
          {isExpanded && (
            <button
              type="button"
              onClick={handleRecenter}
              aria-label={`Recenter map on ${overlay.cityName}`}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LocateFixed className="h-3.5 w-3.5" aria-hidden="true" />
              Recenter
            </button>
          )}
          <button
            type="button"
            onClick={() => setIsExpanded((prev) => !prev)}
            aria-expanded={isExpanded}
            aria-controls="city-aqi-leaflet-map"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isExpanded ? (
              <>
                Hide Map
                <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
              </>
            ) : (
              <>
                Show Map
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              </>
            )}
          </button>
        </div>
      </div>

      {isExpanded && (
        <>
          <div
            id="city-aqi-leaflet-map"
            ref={mapContainerRef}
            data-testid="leaflet-map-container"
            aria-label={`Interactive AQI spatial overlay map for ${overlay.cityName}`}
            className="relative z-0 mt-3 h-40 w-full flex-1 min-h-[160px] overflow-hidden rounded-lg border border-slate-200 bg-slate-100"
          />

          <p
            data-testid="selected-map-zone-summary"
            className="mt-2 truncate text-xs text-slate-600 tabular-nums"
          >
            <span className="font-semibold text-slate-800">{activeZone.name}:</span>{' '}
            AQI {activeZone.aqi} ({activeZone.severity}) — {activeZone.guidanceNote}
          </p>
        </>
      )}
    </div>
  );
};
