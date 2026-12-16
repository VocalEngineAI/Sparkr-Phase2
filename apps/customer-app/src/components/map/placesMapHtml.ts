import { colors } from "@sparkr/ui";
import type { GeoPoint } from "@sparkr/shared";

// The interactive map (Feature 19) as one small Leaflet page, shared by PlacesMap.tsx (WebView)
// and PlacesMap.web.tsx (iframe). Keyless light-grey tiles, as on the business side's radius
// map; with a backend and a Maps key this moves to Google Maps (react-native-maps). The app pushes
// state in with `update(state)`; taps come back as `{ type: "pin", id }` or `{ type: "map" }`.
// `locked` (set once, for a map inside a scrolling page) turns off drag and zoom so a swipe
// over it scrolls the page; pins and taps still work.

export type MapPin = { id: string; location: GeoPoint; color: string; label: string; selected?: boolean; live?: boolean };
export type PlacesMapState = {
  me: GeoPoint;
  pins: MapPin[];
  radiusMi: number | null;
  /** Change it to re-frame the map (a new filter); selection changes keep the view. */
  fitKey: string;
  /** A pin to bring into view (pans only if it's off screen). */
  focus?: string | null;
  /** With a card over the map's lower part: where the focused pin should sit, as a fraction of the height from the top. */
  focusTop?: number;
  /** Frame only these pins (and the customer), e.g. the nearest few; others stay on the map. */
  fitIds?: string[];
};
export type PlacesMapProps = PlacesMapState & { onPin: (id: string) => void; onMap?: () => void; locked?: boolean };

const MILE_M = 1609.34;

export function placesMapHtml(initial: PlacesMapState, locked = false) {
  const T = { ring: colors.primaryDeep, fill: colors.primary, me: colors.primaryDeep, bg: colors.muted, live: colors.green, ink: colors.text };
  return `<!DOCTYPE html><html><head>
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"/>
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<style>
html,body,#m{margin:0;height:100%;background:${T.bg};font-family:-apple-system,Roboto,sans-serif}
.leaflet-control-attribution{font-size:9px}
.pin{display:flex;align-items:center;gap:4px;transform:translate(-50%,-100%);white-space:nowrap}
.dot{width:30px;height:30px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);border:3px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.3);display:flex;align-items:center;justify-content:center}
.dot span{transform:rotate(45deg);color:#fff;font-weight:800;font-size:11px}
.sel .dot{width:40px;height:40px;border-width:4px}
.sel .dot span{font-size:13px}
.live{position:absolute;top:-3px;right:-3px;width:11px;height:11px;border-radius:50%;background:${T.live};border:2px solid #fff}
.tag{background:#fff;color:${T.ink};font-weight:700;font-size:11px;padding:3px 7px;border-radius:999px;box-shadow:0 1px 4px rgba(0,0,0,.2);display:none}
.sel .tag{display:block}
${locked ? ".leaflet-container{touch-action:pan-y!important}" : ""}
.me{width:18px;height:18px;border-radius:50%;background:${T.me};border:3px solid #fff;box-shadow:0 0 0 8px rgba(11,134,216,.18),0 1px 6px rgba(0,0,0,.35)}
</style></head><body><div id="m"></div><script>
var T=${JSON.stringify(T)};
var map=L.map('m',${locked ? "{zoomControl:false,attributionControl:true,dragging:false,touchZoom:false,scrollWheelZoom:false,doubleClickZoom:false,boxZoom:false,keyboard:false}" : "{zoomControl:false,attributionControl:true}"});
var esri='https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_';
L.tileLayer(esri+'Base/MapServer/tile/{z}/{y}/{x}',{maxZoom:16,attribution:'Tiles &copy; Esri'}).addTo(map);
L.tileLayer(esri+'Reference/MapServer/tile/{z}/{y}/{x}',{maxZoom:16}).addTo(map);
var pins=L.layerGroup().addTo(map),circle=null,me=null,lastFit=null,lastFocus=null;
function send(o){if(window.ReactNativeWebView)window.ReactNativeWebView.postMessage(JSON.stringify(o));else parent.postMessage({placesMap:o},'*');}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function initials(s){return s.replace(/^The /,'').split(' ').map(function(w){return w[0];}).join('').slice(0,2).toUpperCase();}
function update(s){
  pins.clearLayers();
  s.pins.forEach(function(p){
    var html='<div class="pin'+(p.selected?' sel':'')+'"><div style="position:relative"><div class="dot" style="background:'+p.color+'"><span>'+esc(initials(p.label))+'</span></div>'+(p.live?'<div class="live"></div>':'')+'</div><div class="tag">'+esc(p.label)+'</div></div>';
    var m=L.marker([p.location.lat,p.location.lng],{icon:L.divIcon({className:'',html:html,iconSize:[0,0]}),zIndexOffset:p.selected?1000:0});
    m.on('click',function(e){L.DomEvent.stopPropagation(e);send({type:'pin',id:p.id});});
    m.addTo(pins);
  });
  var c=[s.me.lat,s.me.lng];
  if(me){me.setLatLng(c);}else{me=L.marker(c,{icon:L.divIcon({className:'',html:'<div class="me"></div>',iconSize:[18,18],iconAnchor:[9,9]}),interactive:false,keyboard:false}).addTo(map);}
  if(circle){map.removeLayer(circle);circle=null;}
  if(s.radiusMi){circle=L.circle(c,{radius:s.radiusMi*${MILE_M},color:T.ring,weight:2,fillColor:T.fill,fillOpacity:.08,interactive:false}).addTo(map);}
  if(s.fitKey!==lastFit){
    lastFit=s.fitKey;
    if(circle){map.fitBounds(circle.getBounds(),{padding:[20,20]});}
    else{var b=L.latLngBounds([c]);s.pins.forEach(function(p){if(!s.fitIds||s.fitIds.indexOf(p.id)>=0)b.extend([p.location.lat,p.location.lng]);});map.fitBounds(b,{padding:[48,48],maxZoom:14});}
  }
  if(s.focus&&s.focus!==lastFocus){
    var f=s.pins.filter(function(p){return p.id===s.focus;})[0];
    if(f){
      var ll=L.latLng(f.location.lat,f.location.lng);
      if(s.focusTop!=null){
        var sz=map.getSize(),pt=map.latLngToContainerPoint(ll),ty=sz.y*s.focusTop;
        if(pt.y>ty+24||pt.y<56||pt.x<sz.x*0.12||pt.x>sz.x*0.88)map.panBy([pt.x-sz.x/2,pt.y-ty],{animate:true});
      }else if(!map.getBounds().pad(-0.15).contains(ll))map.panTo(ll,{animate:true});
    }
  }
  lastFocus=s.focus||null;
}
map.on('click',function(){send({type:'map'});});
window.addEventListener('message',function(e){var d=e.data;if(d&&d.type==='update')update(d.state);});
update(${JSON.stringify(initial)});
</script></body></html>`;
}
