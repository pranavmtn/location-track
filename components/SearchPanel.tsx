import React, { useState, useEffect, useCallback, useRef } from 'react';
import type { Location, Route, LocationWithTimestamp } from '../types';
import { getSuggestions } from '../services/geminiService';
import { SearchIcon } from './icons/SearchIcon';
import { DirectionsIcon } from './icons/DirectionsIcon';
import { SpinnerIcon } from './icons/SpinnerIcon';
import { ExternalLinkIcon } from './icons/ExternalLinkIcon';
import { TrashIcon } from './icons/TrashIcon';

// Debounce hook
const useDebounce = (value: string, delay: number) => {
  const [debouncedValue, setDebouncedValue] = useState(value);
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);
    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);
  return debouncedValue;
};

interface SearchPanelProps {
  onSearch: (query: string) => void;
  onGetDirections: () => void;
  location: Location | null;
  currentLocation: Location | null;
  route: Route | null;
  isLoading: boolean;
  isDirectionsLoading: boolean;
  error: string | null;
  locationHistory: LocationWithTimestamp[];
  onClearHistory: () => void;
}

export const SearchPanel: React.FC<SearchPanelProps> = ({ 
  onSearch, 
  onGetDirections,
  location, 
  currentLocation,
  route, 
  isLoading, 
  isDirectionsLoading,
  error,
  locationHistory,
  onClearHistory,
}) => {
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [isSuggestionsLoading, setIsSuggestionsLoading] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const debouncedQuery = useDebounce(query, 300);
  const searchContainerRef = useRef<HTMLDivElement>(null);


  useEffect(() => {
    const fetchSuggestions = async () => {
      if (debouncedQuery.length > 2) {
        setIsSuggestionsLoading(true);
        const result = await getSuggestions(debouncedQuery);
        setSuggestions(result);
        setIsSuggestionsLoading(false);
      } else {
        setSuggestions([]);
      }
    };
    fetchSuggestions();
  }, [debouncedQuery]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(event.target as Node)) {
        setSuggestions([]);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if(query) {
        onSearch(query);
        setSuggestions([]);
    }
  };
  
  const handleSuggestionClick = (suggestion: string) => {
      setQuery(suggestion);
      onSearch(suggestion);
      setSuggestions([]);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex(prev => (prev < suggestions.length - 1 ? prev + 1 : prev));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex(prev => (prev > 0 ? prev - 1 : 0));
    } else if (e.key === 'Enter') {
      if (activeIndex > -1 && suggestions[activeIndex]) {
        e.preventDefault();
        handleSuggestionClick(suggestions[activeIndex]);
      } else {
        handleSearchSubmit(e);
      }
      setActiveIndex(-1);
    } else if (e.key === 'Escape') {
      setSuggestions([]);
    }
  };

  const openInGoogleMaps = () => {
    if (!location || !currentLocation) return;
    const url = `https://www.google.com/maps/dir/?api=1&origin=${currentLocation.lat},${currentLocation.lng}&destination=${location.lat},${location.lng}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const canGetDirections = location && currentLocation;

  return (
    <div className="flex flex-col h-full space-y-4">
      <header>
        <h1 className="text-3xl font-bold text-cyan-600">GeoNavigator AI</h1>
        <p className="text-gray-500 mt-1">AI-powered map search for India</p>
      </header>
      
      <div className="relative" ref={searchContainerRef}>
        <form onSubmit={handleSearchSubmit} className="flex items-center space-x-2">
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(-1);
            }}
            onKeyDown={handleKeyDown}
            placeholder="e.g., Taj Mahal, Agra"
            className="flex-grow bg-gray-100 text-gray-800 rounded-md p-3 border-2 border-transparent focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-transparent transition"
            disabled={isLoading}
            autoComplete="off"
          />
          <button 
            type="submit" 
            className="bg-cyan-500 hover:bg-cyan-600 text-white font-bold p-3 rounded-md transition duration-200 flex items-center justify-center disabled:bg-gray-400 disabled:cursor-not-allowed"
            disabled={isLoading || !query}
          >
            {isLoading ? <SpinnerIcon /> : <SearchIcon />}
          </button>
        </form>
        { (suggestions.length > 0 || isSuggestionsLoading) && (
            <ul className="absolute top-full left-0 right-0 mt-2 bg-white border border-gray-200 rounded-md shadow-lg z-20 overflow-hidden">
                {isSuggestionsLoading && <li className="px-4 py-2 text-gray-500">Loading...</li>}
                {!isSuggestionsLoading && suggestions.map((s, index) => (
                    <li 
                        key={s} 
                        className={`px-4 py-2 cursor-pointer text-gray-800 hover:bg-gray-100 ${index === activeIndex ? 'bg-gray-100' : ''}`}
                        onClick={() => handleSuggestionClick(s)}
                    >
                        {s}
                    </li>
                ))}
            </ul>
        )}
      </div>
      
      {error && <div className="bg-red-100 text-red-700 p-3 rounded-md">{error}</div>}

      <div className="flex-grow overflow-y-auto space-y-4 pr-1 custom-scrollbar">
        {location && !route && (
          <div className="bg-gray-50 p-4 rounded-lg animate-fade-in border border-gray-200">
            <h2 className="text-xl font-semibold text-gray-800">{location.address.split(',')[0]}</h2>
            <p className="text-gray-600">{location.address}</p>
            <p className="text-sm text-gray-400 mt-2">Lat: {location.lat.toFixed(4)}, Lng: {location.lng.toFixed(4)}</p>
            <div className="relative group mt-4">
              <button 
                onClick={onGetDirections}
                className="w-full bg-indigo-500 hover:bg-indigo-600 text-white font-bold py-2 px-4 rounded-md transition duration-200 flex items-center justify-center space-x-2 disabled:bg-gray-400 disabled:cursor-not-allowed"
                disabled={isDirectionsLoading || !canGetDirections}
              >
                {isDirectionsLoading ? <SpinnerIcon /> : <DirectionsIcon />}
                <span>Get Directions</span>
              </button>
              {!canGetDirections && (
                 <div className="absolute bottom-full mb-2 hidden group-hover:block w-full text-center">
                    <span className="relative z-10 p-2 text-xs leading-none text-white whitespace-no-wrap bg-black shadow-lg rounded-md">
                        Use the crosshair button on the map to start tracking your location first.
                    </span>
                    <div className="w-3 h-3 -mt-2 rotate-45 bg-black mx-auto"></div>
                </div>
              )}
            </div>
          </div>
        )}
        
        {route && location && (
          <div className="bg-gray-50 p-4 rounded-lg animate-fade-in border border-gray-200">
            <h2 className="text-xl font-semibold text-gray-800">Directions to {location.address.split(',')[0]}</h2>
            <p className="text-indigo-600 font-medium mb-3">{route.summary}</p>
            <ol className="space-y-3 list-decimal list-inside text-gray-700 max-h-48 overflow-y-auto custom-scrollbar">
              {route.steps.map((step, index) => (
                <li key={index}>
                  <span>{step.instruction}</span>
                  <span className="text-sm text-gray-500 ml-2">({step.distance})</span>
                </li>
              ))}
            </ol>
             <button 
              onClick={openInGoogleMaps}
              className="mt-4 w-full bg-gray-600 hover:bg-gray-700 text-white font-bold py-2 px-4 rounded-md transition duration-200 flex items-center justify-center space-x-2"
            >
              <ExternalLinkIcon />
              <span>Open in Google Maps</span>
            </button>
          </div>
        )}

        {locationHistory.length > 0 && (
          <div className="bg-gray-50 p-4 rounded-lg animate-fade-in border border-gray-200">
              <div className="flex justify-between items-center mb-2">
                  <h2 className="text-xl font-semibold text-gray-800">Location History</h2>
                  <button onClick={onClearHistory} title="Clear History" className="p-1 text-gray-500 hover:text-red-600 transition-colors">
                      <TrashIcon />
                  </button>
              </div>
              <ul className="space-y-2 text-gray-700 max-h-48 overflow-y-auto custom-scrollbar">
                  {locationHistory.map((entry) => (
                      <li key={entry.timestamp} className="text-sm border-b border-gray-200 pb-1">
                          <p className="font-mono">Lat: {entry.lat.toFixed(4)}, Lng: {entry.lng.toFixed(4)}</p>
                          <p className="text-xs text-gray-400">{new Date(entry.timestamp).toLocaleString()}</p>
                      </li>
                  ))}
              </ul>
          </div>
        )}
        
        {!isLoading && !location && locationHistory.length === 0 && (
           <div className="text-center text-gray-400 pt-10">
              <p>Search for a location or start tracking to begin.</p>
           </div>
        )}
      </div>
    </div>
  );
};

const style = document.createElement('style');
style.innerHTML = `
  @keyframes fade-in {
    from { opacity: 0; transform: translateY(-10px); }
    to { opacity: 1; transform: translateY(0); }
  }
  .animate-fade-in {
    animation: fade-in 0.5s ease-out forwards;
  }
  .custom-scrollbar::-webkit-scrollbar {
    width: 8px;
  }
  .custom-scrollbar::-webkit-scrollbar-track {
    background: #f7fafc; /* gray-100 */
  }
  .custom-scrollbar::-webkit-scrollbar-thumb {
    background: #cbd5e0; /* gray-400 */
    border-radius: 4px;
  }
  .custom-scrollbar::-webkit-scrollbar-thumb:hover {
    background: #a0aec0; /* gray-500 */
  }
`;
document.head.appendChild(style);