const TRUCK_TYPES = {
  mini: { label: 'Mini Truck (up to 500kg)', base: 5, perKm: 1.2, capacity_kg: 500 },
  pickup: { label: 'Pickup Truck (up to 1000kg)', base: 8, perKm: 1.6, capacity_kg: 1000 },
  box: { label: 'Box Truck (up to 3000kg)', base: 15, perKm: 2.2, capacity_kg: 3000 },
  large: { label: 'Large Truck / Lorry (up to 10000kg)', base: 30, perKm: 3.5, capacity_kg: 10000 },
};

function haversineKm(lat1, lng1, lat2, lng2) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function estimatePrice(truckType, distanceKm) {
  const cfg = TRUCK_TYPES[truckType] || TRUCK_TYPES.mini;
  const price = cfg.base + cfg.perKm * distanceKm;
  return Math.round(price * 100) / 100;
}

module.exports = { TRUCK_TYPES, haversineKm, estimatePrice };
