import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import { Layers, MapPin, ShieldAlert } from 'lucide-react';
import type { Emergency, ReliefRequest, RoutePlan, Supplier, SupplyItem, Vehicle } from '../types';

interface ResqMapProps {
  emergencies: Emergency[];
  supplies: SupplyItem[];
  suppliers: Supplier[];
  vehicles: Vehicle[];
  routes: RoutePlan[];
  reliefRequests: ReliefRequest[];
  heightClass?: string;
  selectedRouteId?: string | null;
  onSelectRoute?: (route: RoutePlan) => void;
}

type LayerKey = 'emergencies' | 'warehouses' | 'suppliers' | 'vehicles' | 'destinations' | 'routes';

export function ResqMap({
  emergencies,
  supplies,
  suppliers,
  vehicles,
  routes,
  reliefRequests,
  heightClass = 'h-[440px]',
  selectedRouteId,
  onSelectRoute,
}: ResqMapProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const leafletMapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  const [mapMode, setMapMode] = useState<'leaflet' | 'tactical'>('leaflet');
  const [tileError, setTileError] = useState(false);
  const [selectedTacticalLabel, setSelectedTacticalLabel] = useState<string | null>(null);
  const [activeLayers, setActiveLayers] = useState<Record<LayerKey, boolean>>({
    emergencies: true,
    warehouses: true,
    suppliers: true,
    vehicles: true,
    destinations: true,
    routes: true,
  });

  const toggleLayer = (key: LayerKey) => {
    setActiveLayers((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const uniqueWarehouses = useMemo(() => {
    const seen = new Map<string, SupplyItem>();
    supplies.forEach((s) => {
      if (!seen.has(s.warehouseName)) {
        seen.set(s.warehouseName, s);
      }
    });
    return Array.from(seen.values());
  }, [supplies]);

  // Initialize Leaflet map
  useEffect(() => {
    if (mapMode !== 'leaflet' || !mapContainerRef.current) return;
    if (leafletMapRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [13.08, 80.15],
      zoom: 10,
      zoomControl: true,
      attributionControl: true,
    });

    const tileLayer = L.tileLayer(
      'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
      {
        attribution: '&copy; OpenStreetMap &copy; CARTO',
        maxZoom: 18,
      }
    );

    tileLayer.on('tileerror', () => {
      setTileError(true);
    });

    tileLayer.addTo(map);
    const group = L.layerGroup().addTo(map);

    leafletMapRef.current = map;
    layerGroupRef.current = group;

    return () => {
      map.remove();
      leafletMapRef.current = null;
      layerGroupRef.current = null;
    };
  }, [mapMode]);

  // Render markers and routes onto Leaflet layerGroup
  useEffect(() => {
    if (mapMode !== 'leaflet') return;
    const map = leafletMapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();
    const boundsPoints: L.LatLngExpression[] = [];

    if (activeLayers.routes) {
      routes.forEach((rt) => {
        const isSelected = selectedRouteId === rt.id;
        const color = rt.humanVerified
          ? '#10B981'
          : rt.hazardStatus === 'Blocked' || rt.hazardStatus === 'Bridge Damage'
          ? '#EF4444'
          : '#F97316';
        const line = L.polyline(
          [
            [rt.originLat, rt.originLng],
            [rt.midLat, rt.midLng],
            [rt.destLat, rt.destLng],
          ],
          {
            color,
            weight: isSelected ? 5 : 3,
            opacity: isSelected ? 0.95 : 0.78,
            dashArray: rt.humanVerified ? undefined : '6 6',
          }
        );
        line.bindPopup(
          `<div style="min-width:210px;font-size:12px;line-height:1.45">
            <div style="font-weight:600;color:#f8fafc;margin-bottom:4px">${rt.name}</div>
            <div style="color:#cbd5e1">${rt.originName} &rarr; ${rt.destName}</div>
            <div style="color:#94a3b8;margin-top:4px">${rt.distanceKm} km · ${rt.estimatedMinutes} min</div>
            <div style="margin-top:4px;color:${rt.humanVerified ? '#34d399' : '#fb923c'}">
              ${rt.hazardStatus} ${rt.humanVerified ? '(Human Verified)' : '(Requires Verification)'}
            </div>
          </div>`
        );
        line.on('click', () => {
          onSelectRoute?.(rt);
        });
        line.addTo(group);
        boundsPoints.push([rt.originLat, rt.originLng], [rt.destLat, rt.destLng]);
      });
    }

    if (activeLayers.emergencies) {
      emergencies.forEach((em) => {
        const color =
          em.severity === 'Critical'
            ? '#EF4444'
            : em.severity === 'High'
            ? '#F97316'
            : '#EAB308';
        const marker = L.circleMarker([em.lat, em.lng], {
          radius: em.severity === 'Critical' ? 11 : 9,
          color: '#FCA5A5',
          weight: 2,
          fillColor: color,
          fillOpacity: 0.85,
        });
        marker.bindPopup(
          `<div style="min-width:210px;font-size:12px;line-height:1.45">
            <div style="font-weight:600;color:#f8fafc;margin-bottom:3px">${em.title}</div>
            <div style="color:#f87171">${em.disasterType} · ${em.severity} · ${em.status}</div>
            <div style="color:#cbd5e1;margin-top:4px">${em.locationName} (${em.region})</div>
            <div style="color:#94a3b8;margin-top:2px">Affected: ${em.affectedPeople.toLocaleString()} people</div>
          </div>`
        );
        marker.addTo(group);
        boundsPoints.push([em.lat, em.lng]);
      });
    }

    if (activeLayers.warehouses) {
      uniqueWarehouses.forEach((w) => {
        const marker = L.circleMarker([w.lat, w.lng], {
          radius: 7,
          color: '#93C5FD',
          weight: 2,
          fillColor: '#2563EB',
          fillOpacity: 0.9,
        });
        marker.bindPopup(
          `<div style="min-width:190px;font-size:12px;line-height:1.45">
            <div style="font-weight:600;color:#f8fafc">${w.warehouseName}</div>
            <div style="color:#60a5fa">Warehouse · ${w.region}</div>
            <div style="color:#cbd5e1;margin-top:4px">Lead item: ${w.name} (${w.availableQty} ${w.unit})</div>
          </div>`
        );
        marker.addTo(group);
        boundsPoints.push([w.lat, w.lng]);
      });
    }

    if (activeLayers.suppliers) {
      suppliers.forEach((sup) => {
        const marker = L.circleMarker([sup.lat, sup.lng], {
          radius: 7,
          color: '#6EE7B7',
          weight: 2,
          fillColor: '#10B981',
          fillOpacity: 0.85,
        });
        marker.bindPopup(
          `<div style="min-width:190px;font-size:12px;line-height:1.45">
            <div style="font-weight:600;color:#f8fafc">${sup.name}</div>
            <div style="color:#34d399">Supplier (${sup.status}) · ${sup.dispatchHubCode}</div>
            <div style="color:#cbd5e1;margin-top:4px">${sup.specialties.join(', ')}</div>
            <div style="color:#94a3b8;margin-top:2px">Lead time: ${sup.leadTimeHours}h · Reliability: ${sup.reliabilityScore}%</div>
          </div>`
        );
        marker.addTo(group);
        boundsPoints.push([sup.lat, sup.lng]);
      });
    }

    if (activeLayers.destinations) {
      reliefRequests.forEach((req) => {
        const marker = L.circleMarker([req.lat + 0.004, req.lng + 0.004], {
          radius: 5,
          color: '#FDBA74',
          weight: 1.5,
          fillColor: '#FB923C',
          fillOpacity: 0.9,
        });
        marker.bindPopup(
          `<div style="min-width:200px;font-size:12px;line-height:1.45">
            <div style="font-weight:600;color:#f8fafc">Delivery: ${req.destinationName}</div>
            <div style="color:#fdba74">${req.supplyCategory}: ${req.quantity} ${req.unit}</div>
            <div style="color:#cbd5e1;margin-top:3px">Status: ${req.status} · Priority: ${req.priority}</div>
          </div>`
        );
        marker.addTo(group);
      });
    }

    if (activeLayers.vehicles) {
      vehicles.forEach((v) => {
        const color = v.status === 'Delayed' ? '#EF4444' : v.status === 'En Route' ? '#38BDF8' : '#A78BFA';
        const marker = L.circleMarker([v.lat, v.lng], {
          radius: 6.5,
          color: '#E2E8F0',
          weight: 2,
          fillColor: color,
          fillOpacity: 0.95,
        });
        marker.bindPopup(
          `<div style="min-width:190px;font-size:12px;line-height:1.45">
            <div style="font-weight:600;color:#f8fafc">${v.callSign}</div>
            <div style="color:#38bdf8">${v.vehicleType} · ${v.status}</div>
            <div style="color:#cbd5e1;margin-top:4px">${v.currentLocation}</div>
            <div style="color:#94a3b8;margin-top:2px">Capacity: ${v.capacityKg} kg · Fuel: ${v.fuelPercent}%</div>
          </div>`
        );
        marker.addTo(group);
        boundsPoints.push([v.lat, v.lng]);
      });
    }

    if (boundsPoints.length > 0) {
      try {
        map.fitBounds(L.latLngBounds(boundsPoints), { padding: [36, 36], maxZoom: 12 });
      } catch {
        // Ignore bounds errors when single point
      }
    }
  }, [
    mapMode,
    activeLayers,
    emergencies,
    uniqueWarehouses,
    suppliers,
    vehicles,
    routes,
    reliefRequests,
    selectedRouteId,
    onSelectRoute,
  ]);

  // Projection helper for Simulated Tactical Grid SVG
  const projection = useMemo(() => {
    const allPoints = [
      ...emergencies.map((e) => ({ lat: e.lat, lng: e.lng })),
      ...uniqueWarehouses.map((w) => ({ lat: w.lat, lng: w.lng })),
      ...suppliers.map((s) => ({ lat: s.lat, lng: s.lng })),
      ...vehicles.map((v) => ({ lat: v.lat, lng: v.lng })),
    ];
    if (allPoints.length === 0) {
      return { minLat: 12.85, maxLat: 13.4, minLng: 79.85, maxLng: 80.35 };
    }
    const lats = allPoints.map((p) => p.lat);
    const lngs = allPoints.map((p) => p.lng);
    const padLat = 0.05;
    const padLng = 0.05;
    return {
      minLat: Math.min(...lats) - padLat,
      maxLat: Math.max(...lats) + padLat,
      minLng: Math.min(...lngs) - padLng,
      maxLng: Math.max(...lngs) + padLng,
    };
  }, [emergencies, uniqueWarehouses, suppliers, vehicles]);

  const toXY = (lat: number, lng: number) => {
    const x =
      ((lng - projection.minLng) / Math.max(0.01, projection.maxLng - projection.minLng)) * 740 + 30;
    const y =
      420 -
      (((lat - projection.minLat) / Math.max(0.01, projection.maxLat - projection.minLat)) * 380 + 20);
    return { x, y };
  };

  const layerButtons: Array<{ key: LayerKey; label: string; dotColor: string }> = [
    { key: 'emergencies', label: 'Emergencies', dotColor: 'bg-red-500' },
    { key: 'warehouses', label: 'Warehouses', dotColor: 'bg-blue-500' },
    { key: 'suppliers', label: 'Suppliers', dotColor: 'bg-emerald-500' },
    { key: 'vehicles', label: 'Vehicles', dotColor: 'bg-sky-400' },
    { key: 'destinations', label: 'Destinations', dotColor: 'bg-orange-400' },
    { key: 'routes', label: 'Routes', dotColor: 'bg-amber-400' },
  ];

  return (
    <div className="bg-[#0F172A] border border-slate-800 rounded-xl overflow-hidden">
      <div className="px-4 py-3 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <MapPin className="w-4 h-4 text-blue-400 shrink-0" />
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-slate-100 truncate">
              Operational Theater Map
            </h3>
            <p className="text-xs text-slate-400 truncate">
              {mapMode === 'leaflet' && !tileError
                ? 'Interactive Leaflet map · Simulated operational coordinates'
                : 'Simulated tactical grid view · Offline-resilient coordinates'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-[#080D1A] rounded-lg border border-slate-800">
            <button
              type="button"
              onClick={() => setMapMode('leaflet')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mapMode === 'leaflet'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Interactive Map
            </button>
            <button
              type="button"
              onClick={() => setMapMode('tactical')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mapMode === 'tactical'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Simulated Grid
            </button>
          </div>
        </div>
      </div>

      {/* Layer Filters */}
      <div className="px-4 py-2.5 border-b border-slate-800/80 bg-[#0B1222] flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs text-slate-400 mr-1">
          <Layers className="w-3.5 h-3.5" />
          Layers:
        </span>
        {layerButtons.map((btn) => (
          <button
            key={btn.key}
            type="button"
            onClick={() => toggleLayer(btn.key)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeLayers[btn.key]
                ? 'bg-slate-800/90 border-slate-700 text-slate-100'
                : 'bg-transparent border-slate-800 text-slate-500 hover:text-slate-300'
            }`}
          >
            <span className={`w-2 h-2 rounded-sm ${btn.dotColor} ${activeLayers[btn.key] ? 'opacity-100' : 'opacity-30'}`} />
            {btn.label}
          </button>
        ))}
      </div>

      {mapMode === 'leaflet' ? (
        <div className="relative">
          <div ref={mapContainerRef} className={`w-full ${heightClass} z-0`} />
          {tileError && (
            <div className="absolute top-3 right-3 z-[400] bg-[#0F172A]/95 border border-amber-500/40 rounded-lg px-3 py-2 text-xs text-amber-200 flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />
              <span>Map tiles unavailable; markers remain active or switch to Simulated Grid.</span>
              <button
                type="button"
                onClick={() => setMapMode('tactical')}
                className="underline font-medium text-amber-300 cursor-pointer whitespace-nowrap"
              >
                Switch
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className={`relative w-full ${heightClass} bg-[#070C17] overflow-hidden`}>
          <svg viewBox="0 0 800 440" className="w-full h-full">
            <defs>
              <pattern id="resq-grid" width="40" height="40" patternUnits="userSpaceOnUse">
                <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(148,163,184,0.08)" strokeWidth="1" />
              </pattern>
            </defs>
            <rect width="800" height="440" fill="url(#resq-grid)" />

            {activeLayers.routes &&
              routes.map((rt) => {
                const p1 = toXY(rt.originLat, rt.originLng);
                const pm = toXY(rt.midLat, rt.midLng);
                const p2 = toXY(rt.destLat, rt.destLng);
                const stroke = rt.humanVerified
                  ? '#10B981'
                  : rt.hazardStatus === 'Blocked' || rt.hazardStatus === 'Bridge Damage'
                  ? '#EF4444'
                  : '#F97316';
                return (
                  <g
                    key={rt.id}
                    className="cursor-pointer"
                    onClick={() => {
                      setSelectedTacticalLabel(
                        `${rt.name} (${rt.distanceKm} km · ${rt.estimatedMinutes}m · ${rt.hazardStatus})`
                      );
                      onSelectRoute?.(rt);
                    }}
                  >
                    <polyline
                      points={`${p1.x},${p1.y} ${pm.x},${pm.y} ${p2.x},${p2.y}`}
                      fill="none"
                      stroke={stroke}
                      strokeWidth={selectedRouteId === rt.id ? 4 : 2.5}
                      strokeDasharray={rt.humanVerified ? undefined : '6 5'}
                    />
                  </g>
                );
              })}

            {activeLayers.warehouses &&
              uniqueWarehouses.map((w) => {
                const { x, y } = toXY(w.lat, w.lng);
                return (
                  <g
                    key={w.warehouseName}
                    className="cursor-pointer"
                    onClick={() => setSelectedTacticalLabel(`Warehouse: ${w.warehouseName} (${w.region})`)}
                  >
                    <rect x={x - 6} y={y - 6} width={12} height={12} rx={2} fill="#2563EB" stroke="#93C5FD" strokeWidth={1.5} />
                    <text x={x + 10} y={y + 4} fontSize="10" fill="#93C5FD">
                      {w.warehouseName}
                    </text>
                  </g>
                );
              })}

            {activeLayers.suppliers &&
              suppliers.map((s) => {
                const { x, y } = toXY(s.lat, s.lng);
                return (
                  <g
                    key={s.id}
                    className="cursor-pointer"
                    onClick={() => setSelectedTacticalLabel(`Supplier: ${s.name} (${s.status})`)}
                  >
                    <circle cx={x} cy={y} r={6} fill="#10B981" stroke="#6EE7B7" strokeWidth={1.5} />
                    <text x={x + 9} y={y + 3} fontSize="10" fill="#6EE7B7">
                      {s.dispatchHubCode}
                    </text>
                  </g>
                );
              })}

            {activeLayers.vehicles &&
              vehicles.map((v) => {
                const { x, y } = toXY(v.lat, v.lng);
                const fill = v.status === 'Delayed' ? '#EF4444' : '#38BDF8';
                return (
                  <g
                    key={v.id}
                    className="cursor-pointer"
                    onClick={() => setSelectedTacticalLabel(`Vehicle: ${v.callSign} (${v.vehicleType} · ${v.status})`)}
                  >
                    <polygon points={`${x},${y - 7} ${x + 6},${y + 5} ${x - 6},${y + 5}`} fill={fill} stroke="#F8FAFC" strokeWidth={1.2} />
                    <text x={x + 9} y={y + 4} fontSize="10" fill="#E2E8F0">
                      {v.callSign}
                    </text>
                  </g>
                );
              })}

            {activeLayers.emergencies &&
              emergencies.map((em) => {
                const { x, y } = toXY(em.lat, em.lng);
                const fill = em.severity === 'Critical' ? '#EF4444' : '#F97316';
                return (
                  <g
                    key={em.id}
                    className="cursor-pointer"
                    onClick={() =>
                      setSelectedTacticalLabel(
                        `Emergency: ${em.title} (${em.severity} · ${em.affectedPeople.toLocaleString()} affected)`
                      )
                    }
                  >
                    <circle cx={x} cy={y} r={14} fill={fill} fillOpacity={0.2} />
                    <circle cx={x} cy={y} r={7} fill={fill} stroke="#FECACA" strokeWidth={2} />
                    <text x={x + 11} y={y - 6} fontSize="10.5" fontWeight="600" fill="#FCA5A5">
                      {em.locationName}
                    </text>
                  </g>
                );
              })}
          </svg>

          {selectedTacticalLabel && (
            <div className="absolute bottom-3 left-3 bg-[#0F172A]/95 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200">
              {selectedTacticalLabel}
            </div>
          )}
        </div>
      )}

      {/* Map Advisory Footer */}
      <div className="px-4 py-2.5 border-t border-slate-800 bg-[#0B1222] flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
        <div className="flex flex-wrap items-center gap-4">
          <span>Solid green line: Human Verified corridor</span>
          <span aria-hidden="true">·</span>
          <span>Dashed orange/red line: Unverified or hazard-flagged corridor</span>
        </div>
        <span className="text-amber-300">
          Simulated route estimates require human field verification before dispatch
        </span>
      </div>
    </div>
  );
}
