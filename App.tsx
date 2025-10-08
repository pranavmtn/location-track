import React, { useState, useCallback, useRef, useEffect } from 'react';
import { SearchPanel } from './components/SearchPanel';
import { Map } from './components/Map';
import type { Location, Route, LocationWithTimestamp } from './types';
import { findLocation, getDirections } from './services/geminiService';
import { getHistory, saveLocation, clearHistory } from './services/locationHistoryService';


export default function App() {
  const [location, setLocation] = useState<Location | null>(null);
  const [currentLocation, setCurrentLocation] = useState<Location | null>(null);
  const [route, setRoute] = useState<Route | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isDirectionsLoading, setIsDirectionsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [mapCenter, setMapCenter] = useState<[number, number]>([20.5937, 78.9629]); // Default to center of India
  const [zoom, setZoom] = useState<number>(5);

  const [isTracking, setIsTracking] = useState<boolean>(false);
  const [locationHistory, setLocationHistory] = useState<LocationWithTimestamp[]>([]);
  const watchIdRef = useRef<number | null>(null);

  useEffect(() => {
    setLocationHistory(getHistory());
  }, []);

  const handleToggleTracking = useCallback(() => {
    if (isTracking) {
      // Stop tracking
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
      setIsTracking(false);
    } else {
      // Start tracking
      if (!navigator.geolocation) {
        setError("Geolocation is not supported by your browser.");
        return;
      }
      const watchId = navigator.geolocation.watchPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          const userLocation: Location = {
            lat: latitude,
            lng: longitude,
            address: "Your Current Location"
          };
          setCurrentLocation(userLocation);

          // Save to history "database"
          const newHistoryEntry = saveLocation(userLocation);
          setLocationHistory(prevHistory => [newHistoryEntry, ...prevHistory]);


          // Center map on first location fix
          if (!isTracking) {
            setMapCenter([latitude, longitude]);
            setZoom(14);
          }
          setError(null);
        },
        () => {
          setError("Unable to retrieve your location. Please enable location services.");
          setIsTracking(false);
        },
        { enableHighAccuracy: true, timeout: 5000, maximumAge: 0 }
      );
      watchIdRef.current = watchId;
      setIsTracking(true);
    }
  }, [isTracking]);
  
  const handleClearHistory = useCallback(() => {
    clearHistory();
    setLocationHistory([]);
  }, []);

  useEffect(() => {
    // Cleanup function to stop tracking when component unmounts
    return () => {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, []);

  const handleSearch = useCallback(async (query: string) => {
    if (!query) return;
    setIsLoading(true);
    setError(null);
    setRoute(null);
    setLocation(null);

    try {
      const foundLocation = await findLocation(query);
      setLocation(foundLocation);
      setMapCenter([foundLocation.lat, foundLocation.lng]);
      setZoom(13);
    } catch (e) {
      console.error(e);
      setError('Could not find location. Please try a different search term.');
    } finally {
      setIsLoading(false);
    }
  }, []);


  const handleGetDirections = useCallback(async () => {
    if (!location || !currentLocation) return;
    setIsDirectionsLoading(true);
    setError(null);
    setRoute(null);

    try {
      const newRoute = await getDirections(currentLocation, location);
      setRoute(newRoute);
    } catch (e) {
      console.error(e);
      setError('Could not generate directions. Please try again later.');
    } finally {
      setIsDirectionsLoading(false);
    }
  }, [location, currentLocation]);

  return (
    <div className="flex h-screen w-screen bg-gray-100 text-gray-900 font-sans">
      <div className="w-full md:w-1/3 lg:w-1/4 h-full p-4 overflow-y-auto bg-white shadow-2xl z-20 flex flex-col border-r border-gray-200">
        <SearchPanel 
          onSearch={handleSearch}
          onGetDirections={handleGetDirections}
          location={location}
          currentLocation={currentLocation}
          route={route}
          isLoading={isLoading}
          isDirectionsLoading={isDirectionsLoading}
          error={error}
          locationHistory={locationHistory}
          onClearHistory={handleClearHistory}
        />
      </div>
      <div className="flex-1 h-full bg-gray-200 relative z-10">
        <Map 
          center={mapCenter} 
          zoom={zoom} 
          destination={location ? [location.lat, location.lng] : null}
          currentLocation={currentLocation ? [currentLocation.lat, currentLocation.lng] : null}
          routePolyline={route ? route.polyline.map(p => [p[1], p[0]]) as [number, number][] : null}
          onToggleTracking={handleToggleTracking}
          isTracking={isTracking}
        />
      </div>
    </div>
  );
}