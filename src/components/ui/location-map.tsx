import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Loader2, Search, X } from 'lucide-react';
import { useTheme } from '@/components/ThemeProvider';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

interface SearchResult {
  place_id: number;
  display_name: string;
  lat: string;
  lon: string;
}

export interface LocationMapProps {
  /** Center / office location latitude */
  latitude: number;
  /** Center / office location longitude */
  longitude: number;
  /** Geofence radius in meters */
  radiusMeters: number;
  /** Allow clicking/dragging to reposition the office marker (picker mode) */
  interactive?: boolean;
  /** Callback when office marker moves (picker mode) */
  onChange?: (lat: number, lng: number) => void;
  /** When set, switches to check-in preview mode with a separate user position pin */
  userLocation?: { lat: number; lng: number } | null;
  /** Callback when user clicks/drags their position pin in check-in mode */
  onUserLocationChange?: (lat: number, lng: number) => void;
  /** Visual distinction when user is inside vs outside radius (check-in mode) */
  withinRadius?: boolean;
  /** Show OpenStreetMap Nominatim search input above the map */
  showSearch?: boolean;
  searchPlaceholder?: string;
  searchEmptyLabel?: string;
  searchErrorLabel?: string;
  className?: string;
}

function makeOfficeIcon(isDark: boolean) {
  const fill = isDark ? '#ffffff' : '#000000';
  const stroke = isDark ? '#000000' : '#ffffff';
  return L.divIcon({
    className: 'qubera-map-pin',
    html: `<div style="width:18px;height:18px;border-radius:9999px;background:${fill};border:3px solid ${stroke};box-shadow:0 2px 8px rgba(0,0,0,0.45);"></div>`,
    iconSize: [18, 18],
    iconAnchor: [9, 9]
  });
}

function makeUserIcon(isDark: boolean) {
  const bg = isDark ? '#000000' : '#ffffff';
  const border = isDark ? '#ffffff' : '#000000';
  return L.divIcon({
    className: 'qubera-map-pin',
    html: `<div style="width:16px;height:16px;border-radius:9999px;background:${bg};border:3px solid ${border};box-shadow:0 0 0 4px ${isDark ? 'rgba(255,255,255,0.22)' : 'rgba(0,0,0,0.16)'};"></div>`,
    iconSize: [16, 16],
    iconAnchor: [8, 8]
  });
}

const OSM_TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';

function circleStyle(isDark: boolean, dashed: boolean) {
  const color = isDark ? '#ffffff' : '#111111';
  return {
    color,
    weight: dashed ? 1.5 : 2,
    dashArray: dashed ? '6 5' : undefined,
    fillColor: color,
    fillOpacity: dashed ? 0.06 : 0.14
  };
}

function isValidCoord(lat: number, lng: number) {
  return Number.isFinite(lat) && Number.isFinite(lng) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180;
}

export function LocationMap({
  latitude,
  longitude,
  radiusMeters,
  interactive = true,
  onChange,
  userLocation,
  onUserLocationChange,
  withinRadius = true,
  showSearch = false,
  searchPlaceholder = 'Search location or street...',
  searchEmptyLabel = 'No places found.',
  searchErrorLabel = 'Search unavailable.',
  className
}: LocationMapProps) {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileRef = useRef<L.TileLayer | null>(null);
  const officeMarkerRef = useRef<L.Marker | null>(null);
  const userMarkerRef = useRef<L.Marker | null>(null);
  const circleRef = useRef<L.Circle | null>(null);
  const lineRef = useRef<L.Polyline | null>(null);

  const isCheckInMode = userLocation !== undefined;
  const safeLat = isValidCoord(latitude, longitude) ? latitude : -6.2;
  const safeLng = isValidCoord(latitude, longitude) ? longitude : 106.8;
  const safeRadius = Number.isFinite(radiusMeters) && radiusMeters >= 10 ? radiusMeters : 100;

  const onChangeRef = useRef(onChange);
  const onUserChangeRef = useRef(onUserLocationChange);
  const interactiveRef = useRef(interactive);
  const isCheckInModeRef = useRef(isCheckInMode);
  const lastProgrammaticFitRef = useRef<string>('');

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    onUserChangeRef.current = onUserLocationChange;
  }, [onUserLocationChange]);

  useEffect(() => {
    interactiveRef.current = interactive;
  }, [interactive]);

  useEffect(() => {
    isCheckInModeRef.current = isCheckInMode;
  }, [isCheckInMode]);

  // Search state (Nominatim)
  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [results, setResults] = useState<SearchResult[]>([]);
  const [searchMessage, setSearchMessage] = useState<string | null>(null);
  const [showResults, setShowResults] = useState(false);

  async function runSearch() {
    const trimmed = query.trim();
    if (trimmed.length < 2) return;
    setSearching(true);
    setSearchMessage(null);
    setShowResults(true);
    try {
      const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&q=${encodeURIComponent(trimmed)}`;
      const res = await fetch(url, {
        headers: { 'Accept-Language': 'id,en' }
      });
      if (!res.ok) throw new Error('Search failed');
      const items = (await res.json()) as SearchResult[];
      setResults(items);
      if (items.length === 0) setSearchMessage(searchEmptyLabel);
    } catch {
      setResults([]);
      setSearchMessage(searchErrorLabel);
    } finally {
      setSearching(false);
    }
  }

  function handleSearchKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') {
      e.preventDefault();
      e.stopPropagation();
      void runSearch();
    }
  }

  function handleSelectResult(item: SearchResult) {
    const lat = Number(item.lat);
    const lng = Number(item.lon);
    if (!isValidCoord(lat, lng)) return;
    setShowResults(false);
    setQuery(item.display_name.split(',').slice(0, 2).join(', '));
    onChangeRef.current?.(Number(lat.toFixed(6)), Number(lng.toFixed(6)));
    if (mapRef.current && circleRef.current) {
      officeMarkerRef.current?.setLatLng([lat, lng]);
      circleRef.current.setLatLng([lat, lng]);
      mapRef.current.fitBounds(circleRef.current.getBounds(), {
        padding: [28, 28],
        maxZoom: 18,
        animate: true
      });
    }
  }

  // Initialize Leaflet map once
  useEffect(() => {
    const el = containerRef.current;
    if (!el || mapRef.current) return;

    const map = L.map(el, {
      center: [safeLat, safeLng],
      zoom: 16,
      zoomControl: true,
      attributionControl: true,
      scrollWheelZoom: true
    });

    const tiles = L.tileLayer(OSM_TILE_URL, {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors'
    }).addTo(map);

    const circle = L.circle([safeLat, safeLng], {
      radius: safeRadius,
      ...circleStyle(isDark, isCheckInMode && !withinRadius)
    }).addTo(map);

    const officeMarker = L.marker([safeLat, safeLng], {
      icon: makeOfficeIcon(isDark),
      draggable: interactive && !isCheckInMode
    }).addTo(map);

    officeMarker.on('dragend', () => {
      const pos = officeMarker.getLatLng();
      circle.setLatLng(pos);
      onChangeRef.current?.(Number(pos.lat.toFixed(6)), Number(pos.lng.toFixed(6)));
    });

    map.on('click', (e: L.LeafletMouseEvent) => {
      if (!interactiveRef.current) return;
      const lat = Number(e.latlng.lat.toFixed(6));
      const lng = Number(e.latlng.lng.toFixed(6));
      if (isCheckInModeRef.current) {
        onUserChangeRef.current?.(lat, lng);
      } else {
        officeMarker.setLatLng([lat, lng]);
        circle.setLatLng([lat, lng]);
        onChangeRef.current?.(lat, lng);
      }
    });

    mapRef.current = map;
    tileRef.current = tiles;
    circleRef.current = circle;
    officeMarkerRef.current = officeMarker;

    // Fit nicely to initial radius circle
    map.fitBounds(circle.getBounds(), { padding: [28, 28], maxZoom: 18, animate: false });

    // Crucial for Radix Dialog opening animation & responsive resizes
    const invalidate = () => {
      map.invalidateSize({ animate: false });
    };
    const raf = requestAnimationFrame(invalidate);
    const timer = window.setTimeout(invalidate, 180);
    const ro = new ResizeObserver(invalidate);
    ro.observe(el);

    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(timer);
      ro.disconnect();
      map.remove();
      mapRef.current = null;
      tileRef.current = null;
      officeMarkerRef.current = null;
      userMarkerRef.current = null;
      circleRef.current = null;
      lineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync theme icon & circle styles (tiles adapt instantaneously via CSS filter)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    officeMarkerRef.current?.setIcon(makeOfficeIcon(isDark));
    userMarkerRef.current?.setIcon(makeUserIcon(isDark));
    circleRef.current?.setStyle(circleStyle(isDark, isCheckInMode && !withinRadius));
    lineRef.current?.setStyle({ color: isDark ? '#a1a1aa' : '#52525b' });
  }, [isDark, isCheckInMode, withinRadius]);

  // Sync office coordinates & radius
  useEffect(() => {
    const map = mapRef.current;
    const officeMarker = officeMarkerRef.current;
    const circle = circleRef.current;
    if (!map || !officeMarker || !circle) return;

    const currentOffice = officeMarker.getLatLng();
    const moved =
      Math.abs(currentOffice.lat - safeLat) > 0.00001 ||
      Math.abs(currentOffice.lng - safeLng) > 0.00001;
    const prevRadius = circle.getRadius();
    const radiusChanged = Math.abs(prevRadius - safeRadius) >= 1;

    if (moved) {
      officeMarker.setLatLng([safeLat, safeLng]);
      circle.setLatLng([safeLat, safeLng]);
    }
    if (radiusChanged) {
      circle.setRadius(safeRadius);
    }

    const fitKey = `${safeLat.toFixed(5)},${safeLng.toFixed(5)},${Math.round(safeRadius)}`;
    if ((moved || radiusChanged) && fitKey !== lastProgrammaticFitRef.current) {
      lastProgrammaticFitRef.current = fitKey;
      if (userLocation && isValidCoord(userLocation.lat, userLocation.lng)) {
        const bounds = circle.getBounds().extend([userLocation.lat, userLocation.lng]);
        map.fitBounds(bounds, { padding: [32, 32], maxZoom: 18, animate: false });
      } else {
        map.fitBounds(circle.getBounds(), { padding: [28, 28], maxZoom: 18, animate: false });
      }
    }
  }, [safeLat, safeLng, safeRadius, userLocation]);

  // Sync draggable state on office marker
  useEffect(() => {
    const marker = officeMarkerRef.current;
    if (!marker?.dragging) return;
    if (interactive && !isCheckInMode) {
      marker.dragging.enable();
    } else {
      marker.dragging.disable();
    }
  }, [interactive, isCheckInMode]);

  // Sync user marker & connecting line (check-in mode)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (!userLocation || !isValidCoord(userLocation.lat, userLocation.lng)) {
      userMarkerRef.current?.remove();
      userMarkerRef.current = null;
      lineRef.current?.remove();
      lineRef.current = null;
      return;
    }

    if (!userMarkerRef.current) {
      const marker = L.marker([userLocation.lat, userLocation.lng], {
        icon: makeUserIcon(isDark),
        draggable: interactive
      }).addTo(map);
      marker.on('dragend', () => {
        const pos = marker.getLatLng();
        onUserChangeRef.current?.(Number(pos.lat.toFixed(6)), Number(pos.lng.toFixed(6)));
      });
      userMarkerRef.current = marker;
    } else {
      userMarkerRef.current.setLatLng([userLocation.lat, userLocation.lng]);
      if (userMarkerRef.current.dragging) {
        if (interactive) userMarkerRef.current.dragging.enable();
        else userMarkerRef.current.dragging.disable();
      }
    }

    const linePts: L.LatLngExpression[] = [
      [safeLat, safeLng],
      [userLocation.lat, userLocation.lng]
    ];
    if (!lineRef.current) {
      lineRef.current = L.polyline(linePts, {
        color: isDark ? '#a1a1aa' : '#52525b',
        weight: 1.5,
        dashArray: '4 4'
      }).addTo(map);
    } else {
      lineRef.current.setLatLngs(linePts);
    }
  }, [userLocation, safeLat, safeLng, interactive, isDark]);

  return (
    <div className="space-y-2">
      {showSearch && (
        <div className="relative z-20">
          <div className="flex gap-1.5">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  if (!e.target.value.trim()) {
                    setResults([]);
                    setSearchMessage(null);
                    setShowResults(false);
                  }
                }}
                onKeyDown={handleSearchKeyDown}
                placeholder={searchPlaceholder}
                className="h-8 pl-8 pr-7 text-xs"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    setResults([]);
                    setSearchMessage(null);
                    setShowResults(false);
                  }}
                  aria-label="Clear search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  <X className="size-3.5" />
                </button>
              )}
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8 px-2.5 text-xs"
              disabled={searching || query.trim().length < 2}
              onClick={() => void runSearch()}
            >
              {searching ? <Loader2 className="size-3.5 animate-spin" /> : <Search className="size-3.5" />}
            </Button>
          </div>

          {showResults && (results.length > 0 || searchMessage) && (
            <div className="absolute left-0 right-0 top-9 z-30 max-h-44 overflow-y-auto rounded-md border bg-popover p-1 shadow-md">
              {searchMessage && results.length === 0 ? (
                <p className="px-2 py-1.5 text-xs text-muted-foreground">{searchMessage}</p>
              ) : (
                results.map((item) => (
                  <button
                    key={item.place_id}
                    type="button"
                    onClick={() => handleSelectResult(item)}
                    className="block w-full rounded-sm px-2 py-1.5 text-left text-xs hover:bg-accent hover:text-accent-foreground"
                  >
                    <span className="line-clamp-2">{item.display_name}</span>
                  </button>
                ))
              )}
            </div>
          )}
        </div>
      )}

      <div
        ref={containerRef}
        className={cn(
          'qubera-leaflet-container isolate z-0 h-56 w-full overflow-hidden rounded-lg border bg-muted',
          className
        )}
      />
    </div>
  );
}
