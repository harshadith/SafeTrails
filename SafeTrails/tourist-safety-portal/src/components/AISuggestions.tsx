import React, { useState } from 'react';
import { useMap, Polygon, Popup } from 'react-leaflet';
import { Incident, Geofence } from '../types';
import L from 'leaflet';
import { GoogleGenerativeAI, HarmCategory, HarmBlockThreshold } from '@google/generative-ai';

const API_KEY = 'AIzaSyAKoal8qZpCbdFysJo1D-C-vDra4uuGPtg';

const genAI = new GoogleGenerativeAI(API_KEY);

interface AISuggestionsProps {
  incidents: Incident[];
  currentLocation: L.LatLng | null;
  onAddGeofence: (newGeofence: Omit<Geofence, 'id'>) => void;
}

const AISuggestions: React.FC<AISuggestionsProps> = ({ incidents, currentLocation, onAddGeofence }) => {
  const map = useMap();
  const [suggestion, setSuggestion] = useState<{ area: L.LatLngExpression[]; reason: string, name: string } | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleSuggestGeofences = async () => {
    if (!currentLocation) {
      alert('Current location not available. Please enable location services.');
      return;
    }

    /*
    if (API_KEY === 'YOUR_API_KEY') {
      alert('Please replace "YOUR_API_KEY" in AISuggestions.tsx with your actual Gemini API key.');
      return;
    }
    */

    setIsLoading(true);
    setSuggestion(null);

    const nearbyIncidents = incidents.filter(incident => {
      const incidentLatLng = new L.LatLng(incident.location.lat, incident.location.lng);
      return currentLocation.distanceTo(incidentLatLng) < 2000; // 2km radius
    });

    try {
      const model = genAI.getGenerativeModel({
        model: 'gemini-1.5-flash',
        generationConfig: { 
          responseMimeType: 'application/json',
          temperature: 0.7,
        },
        safetySettings: [
            { category: HarmCategory.HARM_CATEGORY_HARASSMENT, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE },
            { category: HarmCategory.HARM_CATEGORY_HATE_SPEECH, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE },
            { category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE },
            { category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE },
        ]
      });

      const prompt = `Based on the user's current location and a list of recent incidents, suggest a polygonal geofence to improve their safety. The geofence should be a reasonably sized area that covers a cluster of incidents or a high-risk zone. Prioritize areas around educational institutions and government facilities when relevant.\n\nCurrent Location: ${currentLocation.lat}, ${currentLocation.lng}\n\nNearby Incidents:\n${JSON.stringify(nearbyIncidents)}\n\nRespond with a JSON object containing the suggested geofence with a brief reason. The geofence should be an array of lat/lng coordinates. Example response:\n\n{\n  "geofence": {\n    "name": "High Theft Zone",\n    "reason": "This area has a high concentration of theft reports.",\n    "area": [\n      { "lat": 40.7128, "lng": -74.0060 },\n      { "lat": 40.7138, "lng": -74.0050 },\n      { "lat": 40.7148, "lng": -74.0070 },\n      { "lat": 40.7118, "lng": -74.0080 }\n    ]\n  }\n}\n`;

      const result = await model.generateContent(prompt);
      const response = await result.response;
      const text = response.text();
      
      console.log('Gemini Response:', text);

      try {
        const data = JSON.parse(text) as { geofence: { area: {lat: number, lng: number}[], reason: string, name: string } };

        if (data.geofence && data.geofence.area) {
          const validPoints = data.geofence.area.filter(p => p && p.lat != null && p.lng != null);

          if (validPoints.length > 2) { // A polygon needs at least 3 points
              const suggestionArea = validPoints.map(p => new L.LatLng(p.lat, p.lng));
              setSuggestion({ area: suggestionArea, reason: data.geofence.reason, name: data.geofence.name });
              const bounds = new L.LatLngBounds(suggestionArea).pad(0.2);
              map.flyToBounds(bounds);
          } else {
              alert("The AI returned a suggestion with invalid coordinates.");
              console.error("Invalid coordinates in AI response:", data.geofence.area);
          }
        } else {
          alert("The AI could not find a suggestion based on the current data.");
        }
      } catch (e) {
        console.error("Error parsing AI response:", text, e);
        alert("The AI returned an invalid response. See the console for more details.");
      }

    } catch (error) {
      console.error("Error calling Gemini API: ", error);
      if (error instanceof Error) {
        alert(`Could not get AI suggestion: ${error.message}`);
      } else {
        alert("Could not get AI suggestion. An unknown error occurred. See console for details.");
      }
    } finally {
      setIsLoading(false);
    }
  };
  
  const handleAddGeofence = () => {
    if (!suggestion) return;

    const newGeofence: Omit<Geofence, 'id'> = {
      name: suggestion.name,
      area: (suggestion.area as L.LatLng[]).map(p => ({ lat: p.lat, lng: p.lng }))
    };

    onAddGeofence(newGeofence);
    setSuggestion(null);
  };

  const handleDismiss = () => {
    setSuggestion(null);
  };

  return (
    <>
      <button
        onClick={handleSuggestGeofences}
        disabled={isLoading}
        style={{
          position: 'absolute',
          top: '100px',
          left: '10px',
          zIndex: 1000,
          background: 'white',
          border: '2px solid #ccc',
          borderRadius: '5px',
          padding: '5px',
        }}
      >
        {isLoading ? 'Thinking...' : 'Suggest Geofences'}
      </button>
      {suggestion && (
        <Polygon positions={suggestion.area} color="orange">
          <Popup>
            <div>
              <p><strong>{suggestion.name}</strong></p>
              <p>{suggestion.reason}</p>
              <button onClick={handleAddGeofence}>Add Geofence</button>
              <button onClick={handleDismiss} style={{ marginLeft: '10px' }}>Dismiss</button>
            </div>
          </Popup>
        </Polygon>
      )}
    </>
  );
};

export default AISuggestions;
