import React, { useState, useEffect } from 'react';
import { collection, onSnapshot, QuerySnapshot, DocumentData, doc, deleteDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { Marker, Popup } from 'react-leaflet';
import L from 'leaflet';

const userLocationIcon = new L.Icon({
    iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-blue.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
    shadowSize: [41, 41]
});

interface UserLocation {
    id: string;
    userId: string;
    displayName: string;
    location: {
        lat: number;
        lng: number;
    };
    timestamp: any;
}

interface UserLocationsProps {
    isAdmin?: boolean;
}

const UserLocations: React.FC<UserLocationsProps> = ({ isAdmin }) => {
    const [userLocations, setUserLocations] = useState<UserLocation[]>([]);

    useEffect(() => {
        const unsubscribe = onSnapshot(collection(db, 'locations'), (snapshot: QuerySnapshot<DocumentData>) => {
            const locationsData = snapshot.docs.map((doc) => ({
                id: doc.id,
                ...(doc.data() as Omit<UserLocation, 'id'>),
            }));
            setUserLocations(locationsData);
        });

        return () => unsubscribe();
    }, []);

    const handleDeleteUserLocation = async (locationId: string) => {
        try {
            await deleteDoc(doc(db, 'locations', locationId));
        } catch (error) {
            console.error("Error deleting user location: ", error);
        }
    };

    return (
        <>
            {userLocations.map((userLocation) => (
                <Marker key={userLocation.id} position={[userLocation.location.lat, userLocation.location.lng]} icon={userLocationIcon}>
                    <Popup>
                        <b>User: {userLocation.displayName}</b><br />
                        Last updated: {new Date(userLocation.timestamp?.toDate()).toLocaleString()}
                        {isAdmin && (
                            <div style={{ marginTop: '10px' }}>
                                <button onClick={() => handleDeleteUserLocation(userLocation.id)}>Delete</button>
                            </div>
                        )}
                    </Popup>
                </Marker>
            ))}
        </>
    );
};

export default UserLocations;
