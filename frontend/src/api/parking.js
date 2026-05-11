import http from './http'
import { mockParkingSlots } from '../mocks/parking'

const USE_MOCK = import.meta.env.VITE_USE_MOCK !== 'false'

const wait = (data) =>
  new Promise((resolve) => {
    window.setTimeout(() => resolve(data), 200)
  })

const copy = (data) => JSON.parse(JSON.stringify(data))

const buildSummary = (slots) => {
  const summary = {
    total: slots.length,
    available: 0,
    occupied: 0,
    reserved: 0,
    maintenance: 0,
  }

  slots.forEach((slot) => {
    const key = slot.status.toLowerCase()

    if (summary[key] !== undefined) {
      summary[key] += 1
    }
  })

  return summary
}

export const fetchParkingSlots = (params = {}) => {
  if (USE_MOCK) {
    const slots = mockParkingSlots.filter((slot) => {
      const matchZone = !params.zone || slot.zone === params.zone
      const matchStatus = !params.status || slot.status === params.status

      return matchZone && matchStatus
    })

    return wait({
      summary: buildSummary(slots),
      slots: copy(slots),
    })
  }

  // TODO backend: GET /parking/slots
  // Query params: zone, status
  // Expected response: { summary: ParkingSummary, slots: ParkingSlot[] }
  return http.get('/parking/slots', { params })
}
