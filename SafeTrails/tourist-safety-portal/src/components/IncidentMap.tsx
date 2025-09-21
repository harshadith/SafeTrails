import React, { useState, useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, FeatureGroup, useMapEvents, Polygon } from 'react-leaflet';
import { collection, onSnapshot, QuerySnapshot, DocumentData, addDoc, doc, updateDoc, deleteDoc, serverTimestamp } from 'firebase/firestore';
import { db, auth } from '../firebase';
import { getIncidentIcon } from '../getIncidentIcon';
import { Incident, Geofence, incidentTypes } from '../types';
import { EditControl } from 'react-leaflet-draw';
import 'leaflet-draw/dist/leaflet.draw.css';
import L from 'leaflet';
import CurrentLocation from './CurrentLocation';
import AISuggestions from './AISuggestions';
import inside from 'point-in-polygon';
import UserLocations from './UserLocation';
import SOSButton from './SOSButton';

interface IncidentMapProps {
  geofences: Geofence[];
  onAddGeofence: (newGeofence: Omit<Geofence, 'id'>) => void;
  isReportEnabled?: boolean;
  isAdmin?: boolean;
  showUserLocations?: boolean;
}

const ReportPopup = ({ position, geofences, onClose }: { position: L.LatLng, geofences: Geofence[], onClose: () => void }) => {
    const [description, setDescription] = useState('');
    const [incidentType, setIncidentType] = useState<typeof incidentTypes[number]>('Other');
    const [error, setError] = useState('');

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!description) {
            setError('Please provide a description.');
            return;
        }

        try {
            const user = auth.currentUser;
            if (user) {
                await addDoc(collection(db, 'incidents'), {
                    userId: user.uid,
                    reporterName: user.displayName || 'Anonymous',
                    location: {
                        lat: position.lat,
                        lng: position.lng,
                    },
                    description,
                    type: incidentType,
                    timestamp: serverTimestamp(),
                });

                for (const geofence of geofences) {
                    const polygon = geofence.area.map(point => [point.lat, point.lng]);
                    if (inside([position.lat, position.lng], polygon)) {
                        alert('An incident has been reported inside a geofenced area!');
                        break;
                    }
                }
                onClose();
            }
        } catch (err) {
            console.error(err);
            setError('Failed to report incident. Please try again.');
        }
    };

    return (
        <Popup position={position}>
            <form onSubmit={handleSubmit}>
                <h3>Report an Incident</h3>
                <p>Location: {position.lat.toFixed(4)}, {position.lng.toFixed(4)}</p>
                <div style={{ marginBottom: '1rem' }}>
                    <label htmlFor="incident-type">Incident Type:</label>
                    <select id="incident-type" value={incidentType} onChange={(e) => setIncidentType(e.target.value as typeof incidentTypes[number])} style={{ width: '100%', padding: '0.5rem' }}>
                        {incidentTypes.map((type) => (
                            <option key={type} value={type}>{type}</option>
                        ))}
                    </select>
                </div>
                <textarea placeholder="Description" value={description} onChange={(e) => setDescription(e.target.value)} style={{ width: '100%', minHeight: '80px' }}></textarea>
                <button type="submit">Submit Report</button>
                {error && <p style={{ color: 'red' }}>{error}</p>}
            </form>
        </Popup>
    );
};

const GeofenceNamePopup = ({ onSave, onCancel }: { onSave: (name: string) => void; onCancel: () => void }) => {
    const [name, setName] = useState('');

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (name.trim()) {
            onSave(name.trim());
        }
    };

    return (
        <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', backgroundColor: 'white', padding: '2rem', zIndex: 2000, border: '1px solid #ccc', borderRadius: '5px', boxShadow: '0 2px 10px rgba(0,0,0,0.1)' }}>
            <form onSubmit={handleSubmit}>
                <h3>Name New Geofence</h3>
                <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Enter name"
                    required
                    style={{ width: '100%', padding: '0.5rem', marginBottom: '1rem' }}
                />
                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                    <button type="button" onClick={onCancel} style={{ marginRight: '0.5rem' }}>Cancel</button>
                    <button type="submit">Save</button>
                </div>
            </form>
        </div>
    );
};


const IncidentMap: React.FC<IncidentMapProps> = ({ geofences, onAddGeofence, isReportEnabled, isAdmin, showUserLocations }) => {
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [currentLocation, setCurrentLocation] = useState<L.LatLng | null>(null);
  const [newIncidentLocation, setNewIncidentLocation] = useState<L.LatLng | null>(null);
  const [newGeofence, setNewGeofence] = useState<{ layer: L.Polygon; area: { lat: number; lng: number }[] } | null>(null);
  const featureGroupRef = useRef<L.FeatureGroup>(null);
  const layerToGeofenceId = useRef(new Map<number, string>());

  const MapEvents = () => {
    useMapEvents({
      click(e) {
        if (isReportEnabled && !isAdmin) {
            setNewIncidentLocation(e.latlng);
        }
      },
    });
    return null;
  }

  useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, 'incidents'), (snapshot: QuerySnapshot<DocumentData>) => {
      const incidentsData = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...(doc.data() as Omit<Incident, 'id'>),
      }));
      setIncidents(incidentsData);
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (featureGroupRef.current) {
      layerToGeofenceId.current.clear();
      featureGroupRef.current.clearLayers();
      geofences.forEach(geofence => {
        const polygon = new L.Polygon(geofence.area.map(p => [p.lat, p.lng]), { color: '#970097' });
        polygon.bindPopup(`<b>${geofence.name || 'Unnamed Geofence'}</b>`);
        featureGroupRef.current?.addLayer(polygon);
        layerToGeofenceId.current.set((polygon as any)._leaflet_id, geofence.id);
      });
    }
  }, [geofences]);

  const onCreated = (e: any) => {
    const layer = e.layer as L.Polygon;
    const latlngs = layer.getLatLngs()[0] as L.LatLng[];
    const area = latlngs.map((latlng: L.LatLng) => ({ lat: latlng.lat, lng: latlng.lng }));
    setNewGeofence({ layer, area });
  };

  const handleSaveNewGeofence = (name: string) => {
    if (!newGeofence) return;
    onAddGeofence({
        name,
        area: newGeofence.area,
    });
    newGeofence.layer.remove();
    setNewGeofence(null);
  };

  const handleCancelNewGeofence = () => {
      if (!newGeofence) return;
      newGeofence.layer.remove();
      setNewGeofence(null);
  };

  const onEdited = (e: any) => {
    e.layers.eachLayer(async (layer: any) => {
      const geofenceId = layerToGeofenceId.current.get(layer._leaflet_id);
      if (geofenceId) {
        const latlngs = layer.getLatLngs()[0] as L.LatLng[];
        const area = latlngs.map((latlng: L.LatLng) => ({ lat: latlng.lat, lng: latlng.lng }));
        try {
          await updateDoc(doc(db, 'geofences', geofenceId), { area });
        } catch (error) {
          console.error("Error editing geofence: ", error);
        }
      }
    });
  };

  const onDeleted = (e: any) => {
    e.layers.eachLayer(async (layer: any) => {
      const geofenceId = layerToGeofenceId.current.get(layer._leaflet_id);
      if (geofenceId) {
        try {
          await deleteDoc(doc(db, 'geofences', geofenceId));
          layerToGeofenceId.current.delete(layer._leaflet_id);
        } catch (error) {
          console.error("Error deleting geofence: ", error);
        }
      }
    });
  };

  const handleDeleteIncident = async (incidentId: string) => {
    try {
      await deleteDoc(doc(db, 'incidents', incidentId));
    } catch (error) {
      console.error("Error deleting incident: ", error);
    }
  };

  return (
    <MapContainer center={[51.505, -0.09]} zoom={13} style={{ height: '100%', width: '100%' }}>
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      />
      <CurrentLocation geofences={geofences} onLocationUpdate={setCurrentLocation} isAdmin={isAdmin} />
       {isAdmin && <AISuggestions incidents={incidents} currentLocation={currentLocation} onAddGeofence={onAddGeofence} />}
      <MapEvents />
      { isAdmin ?
        <FeatureGroup ref={featureGroupRef}>
            <EditControl
            position="topright"
            onCreated={onCreated}
            onEdited={onEdited}
            onDeleted={onDeleted}
            draw={{
                rectangle: false,
                polyline: false,
                circle: false,
                circlemarker: false,
                marker: false,
                polygon: {
                allowIntersection: false,
                drawError: {
                    color: '#e1e100',
                    message: '<strong>Oh snap!</strong> you can\'t draw that!',
                },
                shapeOptions: {
                    color: '#970097',
                },
                },
            }}
            />
        </FeatureGroup>
        : <SOSButton currentLocation={currentLocation} />
      }
      {incidents.map((incident) => (
        <Marker
          key={incident.id}
          position={[incident.location.lat, incident.location.lng]}
          icon={getIncidentIcon(incident.type)}
        >
          <Popup>
            <b>{incident.type}</b>
            <p>{incident.description}</p>
            <p><small>Reported by: {incident.reporterName}</small></p>
            <p><small>Time: {new Date(incident.timestamp?.toDate()).toLocaleString()}</small></p>
            { isAdmin && <button onClick={() => handleDeleteIncident(incident.id)}>Delete</button>}
          </Popup>
        </Marker>
      ))}
      {newIncidentLocation && <ReportPopup position={newIncidentLocation} geofences={geofences} onClose={() => setNewIncidentLocation(null)} />}
      {newGeofence && <GeofenceNamePopup onSave={handleSaveNewGeofence} onCancel={handleCancelNewGeofence} />}
      {showUserLocations && <UserLocations isAdmin={isAdmin} />}
    </MapContainer>
  );
};

export default IncidentMap;
