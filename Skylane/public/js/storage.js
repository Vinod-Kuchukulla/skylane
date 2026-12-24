import { itinerary } from './flights.js';

const key = 'skylane.trips.v1';

// Ignore invalid or obsolete records rather than breaking the whole page.
export function loadTrips() {
  try {
    return JSON.parse(localStorage.getItem(key) || '[]').filter(trip => {
      try {
        itinerary(trip.q, trip.picks);
        return /^SK[A-Z0-9]{6}$/.test(trip.id);
      } catch {
        return false;
      }
    });
  } catch {
    return [];
  }
}

export function saveTrips(trips) {
  try {
    localStorage.setItem(key, JSON.stringify(trips));
    return true;
  } catch {
    return false;
  }
}
