export interface Location {
  address: string;
  lat: number;
  lng: number;
}

export interface LocationWithTimestamp extends Location {
  timestamp: number;
}

export interface DirectionStep {
  instruction: string;
  distance: string;
}

export interface Route {
  summary: string;
  steps: DirectionStep[];
  polyline: [number, number][];
}