import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { Search, MapPin, CheckCircle2, AlertCircle } from 'lucide-react';

// Fix for default marker icon in Leaflet
const markerIcon = 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png';
const markerShadow = 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png';

let DefaultIcon = L.icon({
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41]
});
L.Marker.prototype.options.icon = DefaultIcon;

interface Props {
  cep: string;
  onLocationConfirmed: (lat: number, lng: number, address: string) => void;
}

const ChangeView = ({ center }: { center: [number, number] }) => {
  const map = useMap();
  map.setView(center, 16);
  return null;
};

const CepLocationFinder: React.FC<Props> = ({ cep, onLocationConfirmed }) => {
  {/* CRITICAL: DO NOT CHANGE THE LOCATION SEARCH LOGIC OR MAP CONFIG WITHOUT EXPLICIT USER APPROVAL */}
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [location, setLocation] = useState<[number, number] | null>(null);
  const [addressInfo, setAddressInfo] = useState<string>('');
  const [confirmed, setConfirmed] = useState(false);

  const searchLocation = async () => {
    if (cep.length < 8) return;
    
    setLoading(true);
    setError(null);
    setConfirmed(false);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000); // 5 second timeout

    try {
      // 1. ViaCEP
      const viaCepRes = await fetch(`https://viacep.com.br/ws/${cep}/json/`, { signal: controller.signal });
      if (!viaCepRes.ok) throw new Error('Erro ao conectar ao serviço de CEP');
      const viaCepData = await viaCepRes.json();

      if (viaCepData.erro) {
        throw new Error('CEP não encontrado ou inválido');
      }

      const fullAddress = `${viaCepData.logradouro}, ${viaCepData.bairro}, ${viaCepData.localidade} - ${viaCepData.uf}`;
      setAddressInfo(fullAddress);

      // 2. Nominatim (OSM) for Lat/Lng - Using postalcode for speed and accuracy
      const nominatimUrl = `https://nominatim.openstreetmap.org/search?format=json&postalcode=${cep}&country=Brazil&limit=1`;
      const nominatimRes = await fetch(nominatimUrl, {
        signal: controller.signal,
        headers: {
          'User-Agent': 'DomCarSSA_App/1.1'
        }
      });
      
      if (!nominatimRes.ok) {
        throw new Error('Serviço de mapas lento ou indisponível. Usando localização padrão.');
      }

      const nominatimData = await nominatimRes.json();

      if (nominatimData && nominatimData.length > 0) {
        setLocation([parseFloat(nominatimData[0].lat), parseFloat(nominatimData[0].lon)]);
      } else {
        // Fallback: Try searching by address if postalcode fails
        const addressQuery = `${viaCepData.logradouro}, Salvador, BA, Brasil`;
        const fallbackRes = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(addressQuery)}&limit=1`, {
          signal: controller.signal,
          headers: { 'User-Agent': 'DomCarSSA_App/1.1' }
        });
        
        if (!fallbackRes.ok) throw new Error('Erro ao buscar coordenadas. Usando localização padrão.');
        
        const fallbackData = await fallbackRes.json();
        
        if (fallbackData && fallbackData.length > 0) {
          setLocation([parseFloat(fallbackData[0].lat), parseFloat(fallbackData[0].lon)]);
        } else {
          // Final fallback to Salvador center
          setLocation([-12.9714, -38.5014]);
          setError('Localização exata não encontrada automaticamente. Por favor, ajuste o marcador no mapa.');
        }
      }
    } catch (err: any) {
      if (err.name === 'AbortError') {
        setError('A busca demorou muito. Tente novamente ou ajuste o mapa manualmente.');
      } else {
        setError(err.message || 'Erro ao buscar localização. Verifique o CEP.');
      }
      // Fallback location so the user isn't stuck
      if (!location) setLocation([-12.9714, -38.5014]);
    } finally {
      clearTimeout(timeoutId);
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      if (cep.length === 8) {
        searchLocation();
      }
    }, 500); // 500ms debounce

    return () => clearTimeout(timer);
  }, [cep]);

  const handleConfirm = () => {
    if (location) {
      onLocationConfirmed(location[0], location[1], addressInfo);
      setConfirmed(true);
    }
  };

  return (
    <div className="space-y-6">
      {loading && (
        <div className="flex items-center gap-3 text-blue-600 font-bold bg-blue-50 p-4 rounded-2xl border border-blue-100">
          <div className="w-5 h-5 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
          Buscando localização exata...
        </div>
      )}

      {error && (
        <div className="p-4 bg-amber-50 border border-amber-100 rounded-2xl flex gap-3 items-center">
          <AlertCircle className="text-amber-600 shrink-0" size={20} />
          <p className="text-sm text-amber-800 font-medium">{error}</p>
        </div>
      )}

      {location && (
        <div className="space-y-6">
          <div className="bg-slate-50 p-6 rounded-2xl border border-slate-200 flex gap-4 items-center shadow-sm">
            <div className="bg-blue-100 p-2 rounded-xl">
              <MapPin className="text-blue-600" size={20} />
            </div>
            <p className="text-sm text-slate-700 font-medium">{addressInfo}</p>
          </div>

          <div className="h-72 rounded-[2rem] overflow-hidden border-4 border-white shadow-xl z-0 relative">
            <MapContainer center={location} zoom={16} style={{ height: '100%', width: '100%' }}>
              <TileLayer
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              />
              <Marker 
                position={location} 
                draggable={true}
                eventHandlers={{
                  dragend: (e) => {
                    const marker = e.target;
                    const position = marker.getLatLng();
                    setLocation([position.lat, position.lng]);
                  },
                }}
              />
              <ChangeView center={location} />
            </MapContainer>
          </div>

          <p className="text-xs text-slate-500 text-center italic">
            Dica: Você pode arrastar o marcador no mapa para ajustar a localização exata.
          </p>

          {!confirmed ? (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-blue-600 font-bold justify-center animate-bounce">
                <ArrowDown size={18} />
                <span className="text-xs uppercase tracking-widest">Confirme no botão abaixo</span>
                <ArrowDown size={18} />
              </div>
              <button
                type="button"
                onClick={handleConfirm}
                className="w-full bg-slate-900 text-white py-5 rounded-2xl font-bold flex items-center justify-center gap-3 hover:bg-slate-800 transition-all shadow-xl shadow-slate-900/20"
              >
                <CheckCircle2 size={22} />
                Confirmar Localização no Mapa
              </button>
            </div>
          ) : (
            <div className="w-full bg-emerald-50 text-emerald-700 py-4 rounded-2xl font-bold flex items-center justify-center gap-3 border border-emerald-100 shadow-sm">
              <CheckCircle2 className="text-emerald-500" size={20} />
              Localização Confirmada com Sucesso
            </div>
          )}
        </div>
      )}
    </div>
  );
};

const ArrowDown = ({ size }: { size: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 5v14"/><path d="m19 12-7 7-7-7"/>
  </svg>
);

export default CepLocationFinder;
