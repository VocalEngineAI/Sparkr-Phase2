import { colors } from "@sparkr/ui";
import type { GeoPoint } from "@sparkr/shared";

// Shared by RadiusMap.tsx (WebView) and RadiusMap.web.tsx (iframe): one small Leaflet page,
// keyless (Esri's light-grey canvas; they need no key or Referer, so they load inside a WebView too), that draws the search centre, a radius circle and a
// pin per place. The app pushes new state in with `update(state)`; a tap on the map is sent
// back as `{ type: "pick", lat, lng }`. With a backend this can move to react-native-maps.

export type RadiusMapPin = { id: string; location: GeoPoint; inRange: boolean };
export type RadiusMapState = { center: GeoPoint; radiusMi: number | null; pins: RadiusMapPin[] };
export type RadiusMapProps = RadiusMapState & {
  /** Called with the tapped point; leave it out for a map you can only look at. */
  onPick?: (p: GeoPoint) => void;
};

const MILE_M = 1609.34;

export function radiusMapHtml(initial: RadiusMapState) {
  const theme = {
    ring: colors.primaryDeep,
    fill: colors.primary,
    on: colors.primaryDeep,
    off: colors.textMuted,
    me: colors.coral,
    bg: colors.muted,
  };
  return `<!DOCTYPE html><html><head>
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"/>
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<style>
html,body,#m{margin:0;height:100%;background:${theme.bg}}
.leaflet-control-attribution{font-size:9px}
.leaflet-bar{border:0!important;border-radius:12px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,.18)}
.leaflet-bar a{width:32px!important;height:32px!important;line-height:32px!important;color:${theme.ring}}
.pin{width:12px;height:12px;border-radius:50%;border:2px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.35)}
.me{width:16px;height:16px;border-radius:50%;background:${theme.me};border:3px solid #fff;box-shadow:0 1px 6px rgba(0,0,0,.35)}
</style></head><body><div id="m"></div><script>
var T=${JSON.stringify(theme)};
var map=L.map('m',{zoomControl:false,scrollWheelZoom:false,attributionControl:true});
L.control.zoom({position:'bottomright'}).addTo(map);
var esri='https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_';
L.tileLayer(esri+'Base/MapServer/tile/{z}/{y}/{x}',{maxZoom:16,attribution:'Tiles &copy; Esri'}).addTo(map);
L.tileLayer(esri+'Reference/MapServer/tile/{z}/{y}/{x}',{maxZoom:16}).addTo(map);
var pins=L.layerGroup().addTo(map),circle=null,me=null;
function dot(cls,bg,size){return L.divIcon({className:'',html:'<div class="'+cls+'"'+(bg?' style="background:'+bg+'"':'')+'></div>',iconSize:[size,size],iconAnchor:[size/2,size/2]});}
function update(s){
  var c=[s.center.lat,s.center.lng];
  pins.clearLayers();
  s.pins.forEach(function(p){L.marker([p.location.lat,p.location.lng],{icon:dot('pin',p.inRange?T.on:T.off,12),interactive:false,keyboard:false,opacity:p.inRange?1:.55}).addTo(pins);});
  if(me){me.setLatLng(c);}else{me=L.marker(c,{icon:dot('me',null,16),interactive:false,keyboard:false,zIndexOffset:1000}).addTo(map);}
  if(circle){map.removeLayer(circle);circle=null;}
  if(s.radiusMi){
    circle=L.circle(c,{radius:s.radiusMi*${MILE_M},color:T.ring,weight:2,fillColor:T.fill,fillOpacity:.14,interactive:false}).addTo(map);
    map.fitBounds(circle.getBounds(),{padding:[14,14]});
  }else{
    var b=L.latLngBounds([c]);s.pins.forEach(function(p){b.extend([p.location.lat,p.location.lng]);});
    map.fitBounds(b,{padding:[24,24],maxZoom:14});
  }
}
function send(o){if(window.ReactNativeWebView)window.ReactNativeWebView.postMessage(JSON.stringify(o));else parent.postMessage({radiusMap:o},'*');}
map.on('click',function(e){send({type:'pick',lat:e.latlng.lat,lng:e.latlng.lng});});
window.addEventListener('message',function(e){var d=e.data;if(d&&d.type==='update')update(d.state);});
update(${JSON.stringify(initial)});
</script></body></html>`;
}
