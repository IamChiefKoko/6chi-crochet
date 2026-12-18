// Zone-based Nigerian delivery fee calculator (in NGN)

const FREE_SHIPPING_THRESHOLD = 150000; // Set to 0 to disable free shipping

const ZONE_RATES = {
  metro: 3500,      // Lagos & Ogun (dispatch rider)
  southwest: 5000,  // Nearby South-West / Edo / Delta
  majorHubs: 6500,  // Abuja (FCT), Rivers, South-East, South-South
  other: 7500,      // Northern & other states
};

const METRO_STATES = ['lagos', 'ogun'];

const SOUTHWEST_STATES = [
  'oyo',
  'osun',
  'ondo',
  'ekiti',
  'edo',
  'delta',
  'kwara',
];

const MAJOR_HUB_STATES = [
  'abuja',
  'fct',
  'federal capital territory',
  'rivers',
  'enugu',
  'anambra',
  'imo',
  'abia',
  'ebonyi',
  'akwa ibom',
  'cross river',
  'bayelsa',
];

/**
 * Calculate Nigerian delivery fee based on destination state and order subtotal.
 * @param {string} stateInput - Customer's state (e.g., "Lagos", "Ogun", "Abuja")
 * @param {number} subtotal - Cart/order items subtotal in NGN
 * @returns {number} Delivery fee in NGN
 */
function calculateDeliveryFee(stateInput = '', subtotal = 0) {
  if (FREE_SHIPPING_THRESHOLD > 0 && Number(subtotal) >= FREE_SHIPPING_THRESHOLD) {
    return 0;
  }

  const state = String(stateInput).trim().toLowerCase();
  if (!state) return ZONE_RATES.other;

  if (METRO_STATES.some((s) => state.includes(s))) {
    return ZONE_RATES.metro;
  }
  if (SOUTHWEST_STATES.some((s) => state.includes(s))) {
    return ZONE_RATES.southwest;
  }
  if (MAJOR_HUB_STATES.some((s) => state.includes(s))) {
    return ZONE_RATES.majorHubs;
  }

  return ZONE_RATES.other;
}

module.exports = {
  calculateDeliveryFee,
  ZONE_RATES,
  FREE_SHIPPING_THRESHOLD,
};