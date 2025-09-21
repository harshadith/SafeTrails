import { Timestamp } from 'firebase/firestore';

export const incidentTypes = [
  'SOS',
  'Theft',
  'Vandalism',
  'Assault',
  'Lost Item',
  'Other',
] as const;

export interface Incident {
  id: string;
  userId: string;
  reporterName?: string;
  location: {
    lat: number;
    lng: number;
  };
  description: string;
  type: typeof incidentTypes[number];
  timestamp: Timestamp;
}

export interface Geofence {
  id: string;
  name: string;
  area: { lat: number; lng: number }[];
}

export const landmarkTypes = ['Military', 'Restricted'] as const;

export interface Landmark {
    id: string;
    name: string;
    type: typeof landmarkTypes[number];
    area: { lat: number; lng: number }[];
}
