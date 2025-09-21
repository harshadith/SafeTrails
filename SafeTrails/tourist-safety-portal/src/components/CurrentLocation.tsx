import React, { useState, useEffect, useRef } from 'react';
import { useMap, CircleMarker, Popup } from 'react-leaflet';
import { Geofence } from '../types';
import inside from 'point-in-polygon';
import L from 'leaflet';
import { db, auth } from '../firebase';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';

interface CurrentLocationProps {
  geofences: Geofence[];
  onLocationUpdate: (location: L.LatLng) => void;
  isAdmin?: boolean;
}

const CurrentLocation: React.FC<CurrentLocationProps> = ({ geofences, onLocationUpdate, isAdmin }) => {
  const map = useMap();
  const [position, setPosition] = useState<L.LatLng | null>(null);
  const [isInsideGeofence, setIsInsideGeofence] = useState(false);
  const notifiedRef = useRef(false);

  useEffect(() => {
    if (position) {
      onLocationUpdate(position);
      let currentlyInside = false;
      for (const geofence of geofences) {
        const polygon = geofence.area.map(point => [point.lat, point.lng]);
        if (inside([position.lat, position.lng], polygon)) {
          currentlyInside = true;
          break;
        }
      }

      if (currentlyInside && !notifiedRef.current) {
        alert('Warning: You have entered a geofenced area.');
        notifiedRef.current = true;
      } else if (!currentlyInside) {
        notifiedRef.current = false; // Reset when user leaves the area
      }
      setIsInsideGeofence(currentlyInside);

      // Update user location in Firestore
      const user = auth.currentUser;
      if (user && !isAdmin) {
        setDoc(doc(db, 'locations', user.uid), {
          userId: user.uid,
          displayName: user.displayName,
          location: {
            lat: position.lat,
            lng: position.lng,
          },
          timestamp: serverTimestamp(),
        });
      }
    }
  }, [position, geofences, onLocationUpdate, isAdmin]);

  useEffect(() => {
    const onLocationFound = (e: L.LocationEvent) => {
      setPosition(e.latlng);
    };

    map.on('locationfound', onLocationFound);

    // Start watching location
    map.locate({ watch: true, enableHighAccuracy: true });

    // Cleanup
    return () => {
      map.off('locationfound', onLocationFound);
      map.stopLocate();
    };
  }, [map]);

  const handleClick = () => {
    if (position) {
      map.flyTo(position, 16);
    } else {
      map.locate({ enableHighAccuracy: true });
    }
  };

  return (
    <>
      <button 
        onClick={handleClick} 
        style={{
          position: 'absolute',
          top: '60px',
          left: '10px',
          zIndex: 1000,
          background: 'white',
          border: '2px solid #ccc',
          borderRadius: '5px',
          padding: '5px'
        }}
      >
        Go to my location
      </button>
      {position && (
        <CircleMarker
          center={position}
          pathOptions={{ color: isInsideGeofence ? 'red' : 'blue', fillColor: isInsideGeofence ? 'red' : 'blue', fillOpacity: 0.5 }}
          radius={5}
        >
          <Popup>You are here</Popup>
        </CircleMarker>
      )}
    </>
  );
};

export default CurrentLocation;
