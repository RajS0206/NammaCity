import L from 'leaflet'
import { useEffect, useRef } from 'react'

const DEFAULT_BENGALURU: [number, number] = [12.9716, 77.5946]

function createPinIcon(): L.DivIcon {
  return L.divIcon({
    className: '',
    html: `<div style="display:flex;align-items:center;justify-content:center;width:32px;height:32px;border-radius:9999px;background:#064E3B;border:3px solid #F59E0B;box-shadow:0 4px 12px rgba(15,23,42,0.35);"><div style="width:8px;height:8px;border-radius:9999px;background:#ffffff;"></div></div>`,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
  })
}

export function LocationMapPicker({
  latitude,
  longitude,
  interactive = true,
  onLocationSelect,
}: {
  latitude?: number
  longitude?: number
  interactive?: boolean
  onLocationSelect: (lat: number, lng: number) => void
}) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const mapRef = useRef<L.Map | null>(null)
  const markerRef = useRef<L.Marker | null>(null)
  const onSelectRef = useRef(onLocationSelect)
  const interactiveRef = useRef(interactive)

  useEffect(() => {
    onSelectRef.current = onLocationSelect
  }, [onLocationSelect])

  useEffect(() => {
    interactiveRef.current = interactive
    if (markerRef.current) {
      if (interactive) markerRef.current.dragging?.enable()
      else markerRef.current.dragging?.disable()
    }
  }, [interactive])

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return

    const initialCenter: [number, number] =
      typeof latitude === 'number' && typeof longitude === 'number'
        ? [latitude, longitude]
        : DEFAULT_BENGALURU

    const map = L.map(containerRef.current, {
      center: initialCenter,
      zoom: typeof latitude === 'number' ? 16 : 12,
      zoomControl: true,
    })

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map)

    const marker = L.marker(initialCenter, {
      draggable: interactiveRef.current,
      icon: createPinIcon(),
    }).addTo(map)

    marker.on('dragend', () => {
      const pos = marker.getLatLng()
      onSelectRef.current(pos.lat, pos.lng)
    })

    map.on('click', (event: L.LeafletMouseEvent) => {
      if (!interactiveRef.current) return
      marker.setLatLng(event.latlng)
      onSelectRef.current(event.latlng.lat, event.latlng.lng)
    })

    mapRef.current = map
    markerRef.current = marker

    return () => {
      map.remove()
      mapRef.current = null
      markerRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (!mapRef.current || !markerRef.current) return
    if (typeof latitude !== 'number' || typeof longitude !== 'number') return
    const nextLatLng = L.latLng(latitude, longitude)
    markerRef.current.setLatLng(nextLatLng)
    mapRef.current.setView(nextLatLng, Math.max(mapRef.current.getZoom(), 15), {
      animate: true,
    })
  }, [latitude, longitude])

  return (
    <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
      <div ref={containerRef} className="z-0 h-60 w-full sm:h-64" />
      <div className="border-t border-slate-200 bg-white px-3.5 py-2 text-[11px] text-slate-500">
        {interactive
          ? 'Click anywhere on the map or drag the pin to adjust the exact spot.'
          : 'Location editing is locked. Click "Edit Location" above to move the pin.'}
      </div>
    </div>
  )
}
