import React, { useRef, useEffect } from 'react';
import { CurrentLocationIcon } from './icons/CurrentLocationIcon';

declare const L: any;

interface MapProps {
  center: [number, number];
  zoom: number;
  destination: [number, number] | null;
  currentLocation: [number, number] | null;
  routePolyline: [number, number][] | null;
  onToggleTracking: () => void;
  isTracking: boolean;
}

export const Map: React.FC<MapProps> = ({ center, zoom, destination, currentLocation, routePolyline, onToggleTracking, isTracking }) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const destinationMarkerRef = useRef<any>(null);
  const currentLocationMarkerRef = useRef<any>(null);
  const routePolylineRef = useRef<any>(null);

  useEffect(() => {
    if (mapContainerRef.current && !mapInstanceRef.current) {
      const map = L.map(mapContainerRef.current, { zoomControl: false }).setView(center, zoom);
      
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 19
      }).addTo(map);

      L.control.zoom({ position: 'topright' }).addTo(map);

      mapInstanceRef.current = map;
    }
  }, []);

  useEffect(() => {
    if (mapInstanceRef.current && !routePolyline && !isTracking) { // Only auto-pan/zoom if no route is displayed and not tracking
      mapInstanceRef.current.setView(center, zoom, {
        animate: true,
        pan: { duration: 1 }
      });
    }
  }, [center, zoom]);

  useEffect(() => {
    if (mapInstanceRef.current) {
      if (destinationMarkerRef.current) {
        mapInstanceRef.current.removeLayer(destinationMarkerRef.current);
        destinationMarkerRef.current = null;
      }

      if (destination) {
        const marker = L.marker(destination).addTo(mapInstanceRef.current);
        destinationMarkerRef.current = marker;
      }
    }
  }, [destination]);

  useEffect(() => {
    if (mapInstanceRef.current) {
      // If marker exists, just update its position
      if (currentLocation && currentLocationMarkerRef.current) {
        currentLocationMarkerRef.current.setLatLng(currentLocation);
      }
      // If marker doesn't exist and we have a location, create it
      else if (currentLocation && !currentLocationMarkerRef.current) {
        const icon = L.divIcon({
          className: 'current-location-marker',
          html: '<div class="pulse"></div><div class="dot"></div>',
          iconSize: [20, 20],
        });
        const marker = L.marker(currentLocation, { icon }).addTo(mapInstanceRef.current);
        currentLocationMarkerRef.current = marker;
      } 
      // If no location, remove marker
      else if (!currentLocation && currentLocationMarkerRef.current) {
        mapInstanceRef.current.removeLayer(currentLocationMarkerRef.current);
        currentLocationMarkerRef.current = null;
      }
    }
  }, [currentLocation]);

  useEffect(() => {
    if (mapInstanceRef.current) {
       if (routePolylineRef.current) {
        mapInstanceRef.current.removeLayer(routePolylineRef.current);
        routePolylineRef.current = null;
      }

      if (routePolyline && routePolyline.length > 0) {
        const polyline = L.polyline(routePolyline, { 
            color: '#4f46e5',
            weight: 5,
            opacity: 0.7,
        }).addTo(mapInstanceRef.current);
        
        mapInstanceRef.current.fitBounds(polyline.getBounds(), { padding: [50, 50] });
        routePolylineRef.current = polyline;
      }
    }
  }, [routePolyline]);
  
  const trackingButtonClasses = `absolute top-4 right-12 p-2 rounded-md shadow-lg transition duration-200 z-[1000] ${
    isTracking 
      ? 'bg-blue-500 text-white hover:bg-blue-600' 
      : 'bg-white text-gray-700 hover:bg-gray-100'
  }`;


  return (
    <div className="w-full h-full relative">
      <div ref={mapContainerRef} className="w-full h-full" id="map"></div>
      <button 
        onClick={onToggleTracking}
        className={trackingButtonClasses}
        aria-label={isTracking ? "Stop tracking location" : "Start tracking my location"}
        title={isTracking ? "Stop tracking" : "Track my location"}
      >
        <CurrentLocationIcon />
      </button>
    </div>
  );
};

const style = document.createElement('style');
style.innerHTML = `
  .current-location-marker .dot {
    background-color: #3B82F6; /* blue-500 */
    width: 1rem;
    height: 1rem;
    border-radius: 9999px;
    border: 2px solid white;
    box-shadow: 0 0 5px rgba(0,0,0,0.5);
    transform: translate(-50%, -50%);
  }
  .current-location-marker .pulse {
    width: 2.5rem;
    height: 2.5rem;
    border-radius: 9999px;
    background-color: #3B82F6; /* blue-500 */
    opacity: 0.3;
    animation: pulse-animation 2s infinite;
    transform: translate(-50%, -50%);
  }

  @keyframes pulse-animation {
    0% {
      transform: translate(-50%, -50%) scale(0.1);
      opacity: 0.3;
    }
    70% {
      transform: translate(-50%, -50%) scale(1);
      opacity: 0;
    }
    100% {
      opacity: 0;
    }
  }
`;
document.head.appendChild(style);