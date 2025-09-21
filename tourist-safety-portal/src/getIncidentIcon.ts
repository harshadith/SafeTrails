import L from 'leaflet';

const createIcon = (color: string) => {
  return new L.Icon({
    iconUrl: `https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-${color}.png`,
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
    shadowSize: [41, 41],
  });
};

const iconAssault = createIcon("red");
const iconTheft = createIcon("orange");
const iconVandalism = createIcon("yellow");
const iconSOS = createIcon("violet");
const iconOther = createIcon("grey");

export const getIncidentIcon = (type: string) => {
  switch (type) {
    case "Assault":
      return iconAssault;
    case "Theft":
      return iconTheft;
    case "Vandalism":
      return iconVandalism;
    case "SOS":
      return iconSOS;
    default:
      return iconOther;
  }
};
