import type { Location, LocationWithTimestamp } from '../types';

const HISTORY_KEY = 'geo-navigator-history';

/**
 * Retrieves the location history from localStorage.
 * @returns An array of location history entries, sorted by most recent first.
 */
export const getHistory = (): LocationWithTimestamp[] => {
  try {
    const historyJson = localStorage.getItem(HISTORY_KEY);
    if (!historyJson) {
      return [];
    }
    const history = JSON.parse(historyJson) as LocationWithTimestamp[];
    // Sort descending by timestamp to show newest first
    return history.sort((a, b) => b.timestamp - a.timestamp);
  } catch (error) {
    console.error("Failed to parse location history from localStorage", error);
    return [];
  }
};

/**
 * Saves a new location to the history in localStorage.
 * @param location The location object to save.
 * @returns The new history entry with a timestamp.
 */
export const saveLocation = (location: Location): LocationWithTimestamp => {
  const currentHistory = getHistory();
  const newEntry: LocationWithTimestamp = {
    ...location,
    timestamp: Date.now()
  };
  
  // We store it sorted by oldest first, but return sorted by newest
  const updatedHistory = [...currentHistory, newEntry].sort((a, b) => a.timestamp - b.timestamp);

  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(updatedHistory));
  } catch (error) {
    console.error("Failed to save location to localStorage", error);
  }

  return newEntry;
};

/**
 * Clears all location history from localStorage.
 */
export const clearHistory = (): void => {
  try {
    localStorage.removeItem(HISTORY_KEY);
  } catch (error) {
    console.error("Failed to clear location history from localStorage", error);
  }
};