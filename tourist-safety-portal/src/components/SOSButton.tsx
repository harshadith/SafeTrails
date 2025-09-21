import React from 'react';
import L from 'leaflet';
import { db, auth } from '../firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';

interface SOSButtonProps {
  currentLocation: L.LatLng | null;
}

const SOSButton: React.FC<SOSButtonProps> = ({ currentLocation }) => {
  const handleSOS = async () => {
    if (!currentLocation) {
      alert('Could not determine your location. Please ensure location services are enabled.');
      return;
    }

    const user = auth.currentUser;
    if (user) {
      try {
        await addDoc(collection(db, 'incidents'), {
          userId: user.uid,
          reporterName: user.displayName || 'Anonymous',
          location: {
            lat: currentLocation.lat,
            lng: currentLocation.lng,
          },
          description: 'SOS Emergency',
          type: 'SOS',
          timestamp: serverTimestamp(),
        });
        alert('SOS signal sent. Help is on the way.');
      } catch (error) {
        console.error('Error sending SOS:', error);
        alert('Failed to send SOS signal. Please try again.');
      }
    }
  };

  return (
    <button
      onClick={handleSOS}
      style={{
        position: 'absolute',
        bottom: '20px',
        right: '20px',
        zIndex: 1000,
        background: 'red',
        color: 'white',
        border: 'none',
        borderRadius: '50%',
        width: '80px',
        height: '80px',
        fontSize: '24px',
        fontWeight: 'bold',
        cursor: 'pointer',
        boxShadow: '0 4px 8px rgba(0,0,0,0.3)',
      }}
    >
      SOS
    </button>
  );
};

export default SOSButton;
