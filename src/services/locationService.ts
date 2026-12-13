export interface ReverseGeocodeResult {
  displayName: string
  streetAddress: string
  landmark: string
  ward: string
  city: string
  state: string
  pincode: string
}

interface NominatimResponse {
  display_name?: string
  address?: {
    house_number?: string
    road?: string
    neighbourhood?: string
    suburb?: string
    city_district?: string
    city?: string
    town?: string
    village?: string
    state?: string
    postcode?: string
    amenity?: string
    park?: string
  }
}

export async function reverseGeocodeCoordinates(
  lat: number,
  lng: number,
  signal?: AbortSignal,
): Promise<ReverseGeocodeResult> {
  const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lng)}&addressdetails=1`
  const response = await fetch(url, {
    signal,
    headers: {
      Accept: 'application/json',
    },
  })

  if (!response.ok) {
    throw new Error(`Reverse geocoding failed (${response.status}).`)
  }

  const data = (await response.json()) as NominatimResponse
  const addr = data.address ?? {}

  const roadParts = [addr.house_number, addr.road, addr.neighbourhood]
    .filter(Boolean)
    .join(', ')
  const locality = addr.suburb || addr.city_district || addr.neighbourhood || ''
  const streetAddress =
    roadParts ||
    locality ||
    data.display_name?.split(',').slice(0, 2).join(',').trim() ||
    `${lat.toFixed(5)}, ${lng.toFixed(5)}`

  const city = addr.city || addr.town || addr.village || 'Bengaluru'
  const state = addr.state || 'Karnataka'
  const pincode = (addr.postcode ?? '').replace(/\D/g, '').slice(0, 6)
  const landmark = addr.amenity || addr.park || ''

  return {
    displayName: data.display_name || streetAddress,
    streetAddress,
    landmark,
    ward: locality || 'Bengaluru Ward',
    city,
    state,
    pincode: pincode.length === 6 ? pincode : '560001',
  }
}

export function calculateDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180
  const earthRadiusKm = 6371
  const dLat = toRad(lat2 - lat1)
  const dLng = toRad(lng2 - lng1)
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  return earthRadiusKm * c
}

export function formatDistanceLabel(km: number): string {
  if (km < 1) {
    return `${Math.max(10, Math.round(km * 1000))} m away`
  }
  return `${km.toFixed(1)} km away`
}
