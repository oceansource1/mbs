const db = require('../db/knex')

function fmtTime(d) {
  if (!d) return null
  const dt = new Date(d)
  const pad = n => String(n).padStart(2, '0')
  return `${dt.getFullYear()}-${pad(dt.getMonth()+1)}-${pad(dt.getDate())} ${pad(dt.getHours())}:${pad(dt.getMinutes())}`
}

async function listSlots({ zone, status }) {
  let q = db('parking_slots').orderBy('code', 'asc')
  if (zone) q = q.where({ zone })
  if (status) q = q.where({ status })

  const [summary] = await db('parking_slots').select(
    db.raw("COUNT(*) AS total"),
    db.raw("COUNT(*) FILTER (WHERE status = 'Available') AS available"),
    db.raw("COUNT(*) FILTER (WHERE status = 'Occupied') AS occupied"),
    db.raw("COUNT(*) FILTER (WHERE status = 'Reserved') AS reserved"),
    db.raw("COUNT(*) FILTER (WHERE status = 'Maintenance') AS maintenance"),
  )

  const slots = await q
  return {
    summary: {
      total: parseInt(summary.total),
      available: parseInt(summary.available),
      occupied: parseInt(summary.occupied),
      reserved: parseInt(summary.reserved),
      maintenance: parseInt(summary.maintenance),
    },
    slots: slots.map(s => ({
      id: s.id, code: s.code, zone: s.zone, status: s.status,
      plateNumber: s.plate_number, orderNo: s.order_no,
      vehicleType: s.vehicle_type, occupiedSince: fmtTime(s.occupied_since),
    })),
  }
}

module.exports = { listSlots }
