import React, { useState, useEffect } from 'react';
import { signOut } from 'firebase/auth';
import { auth, db } from '../firebase';
import { collection, onSnapshot, QuerySnapshot, DocumentData, addDoc } from 'firebase/firestore';
import IncidentMap from '../components/IncidentMap';
import { Geofence } from '../types';

const AdminDashboard = () => {
  const [geofences, setGeofences] = useState<Geofence[]>([]);

  useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, 'geofences'), (snapshot: QuerySnapshot<DocumentData>) => {
      const geofencesData = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...(doc.data() as Omit<Geofence, 'id'>),
      }));
      setGeofences(geofencesData);
    });

    return () => unsubscribe();
  }, []);

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (err) {
      console.error('Failed to log out', err);
    }
  };

  const handleAddGeofence = async (newGeofence: Omit<Geofence, 'id'>) => {
    try {
      await addDoc(collection(db, 'geofences'), newGeofence);
    } catch (err) {
      console.error("Error adding geofence: ", err);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh' }}>
      <div style={{ backgroundColor: '#333', color: 'white', padding: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2>Admin Dashboard</h2>
        <button onClick={handleLogout} style={{ backgroundColor: 'transparent', border: '1px solid white', color: 'white', padding: '0.5rem 1rem', borderRadius: '5px' }}>Log out</button>
      </div>
      <div style={{ flex: 1 }}>
        <IncidentMap geofences={geofences} onAddGeofence={handleAddGeofence} isReportEnabled={true} isAdmin={true} showUserLocations={true} />
      </div>
    </div>
  );
};

export default AdminDashboard;
