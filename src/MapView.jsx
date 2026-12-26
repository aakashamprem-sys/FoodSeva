import { useEffect, useRef } from "react";
import L from "leaflet";

const icon = (cls, diet) =>
  L.divIcon({
    className: "",
    html: `<div class="pin ${cls}"><b class="pd ${diet}"></b></div>`,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
  });

const meIcon = L.divIcon({
  className: "",
  html: '<div class="me-dot"></div>',
  iconSize: [18, 18],
  iconAnchor: [9, 9],
});

// posts: [{id,lat,lng,status,diet}], picker: enable tap-to-set location
export default function MapView({ center, posts = [], selectedId, onSelect, picker, onPick, pickedPos }) {
  const el = useRef(null);
  const map = useRef(null);
  const layer = useRef(null);

  useEffect(() => {
    map.current = L.map(el.current, { zoomControl: false }).setView([center.lat, center.lng], 14);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "© OpenStreetMap",
      maxZoom: 19,
    }).addTo(map.current);
    layer.current = L.layerGroup().addTo(map.current);
    if (picker) map.current.on("click", (e) => onPick?.({ lat: e.latlng.lat, lng: e.latlng.lng }));
    setTimeout(() => map.current.invalidateSize(), 50);
    return () => map.current.remove();
    // eslint-disable-next-line
  }, []);

  useEffect(() => {
    const g = layer.current;
    g.clearLayers();
    L.marker([center.lat, center.lng], { icon: meIcon, interactive: false }).addTo(g);
    posts.forEach((p) => {
      const cls = `${p.status === "low" ? "low" : "ok"} ${selectedId === p.id ? "sel" : ""}`;
      L.marker([p.lat, p.lng], { icon: icon(cls, p.diet) })
        .on("click", () => onSelect?.(p.id))
        .addTo(g);
    });
    if (pickedPos) L.marker([pickedPos.lat, pickedPos.lng], { icon: icon("ok sel", "pick") }).addTo(g);
  }, [posts, selectedId, center, pickedPos]);

  useEffect(() => {
    if (pickedPos) map.current.setView([pickedPos.lat, pickedPos.lng]);
  }, [pickedPos]);

  useEffect(() => {
    const p = posts.find((x) => x.id === selectedId);
    if (p) map.current.panTo([p.lat, p.lng]);
  }, [selectedId]);

  return <div ref={el} className="map" />;
}
