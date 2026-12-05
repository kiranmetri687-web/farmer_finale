import { useState, useEffect } from 'react';
import { Profile, Crop } from '../../types';
import { dbService } from '../../lib/supabase';
import { OrderModal } from './OrderModal';
import { Search, MapPin, Phone, MessageSquare, Scale, IndianRupee, ShoppingCart, Sparkles } from 'lucide-react';

interface BuyerMarketplaceProps {
  profile: Profile;
  onOrderPlaced: () => void;
  refreshKey?: number;
}

export function BuyerMarketplace({ profile, onOrderPlaced, refreshKey = 0 }: BuyerMarketplaceProps) {
  const [crops, setCrops] = useState<Crop[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCropForOrder, setSelectedCropForOrder] = useState<Crop | null>(null);

  const fetchCrops = async () => {
    setLoading(true);
    const fetched = await dbService.getCrops();
    setCrops(fetched);
    setLoading(false);
  };

  useEffect(() => {
    fetchCrops();
  }, [refreshKey]);

  const handleStockUpdated = (cropId: string, orderedQuantityKg: number) => {
    setCrops(prev =>
      prev.map(c =>
        c.id === cropId
          ? {
              ...c,
              quantity_kg: Math.max(0, Math.round((Number(c.quantity_kg) - orderedQuantityKg) * 100) / 100),
            }
          : c
      )
    );
    fetchCrops();
  };

  // Filter crops based on search query (PIN, village, district, state, crop name)
  const query = searchQuery.toLowerCase().trim();
  const filteredCrops = crops.filter(crop => {
    if (!query) return true;
    const farmer = crop.farmer;
    return (
      crop.crop_name.toLowerCase().includes(query) ||
      farmer?.village.toLowerCase().includes(query) ||
      farmer?.district.toLowerCase().includes(query) ||
      farmer?.state.toLowerCase().includes(query) ||
      farmer?.pincode.toLowerCase().includes(query) ||
      farmer?.full_name.toLowerCase().includes(query)
    );
  });

  // Sort crops: prioritize matching buyer's pincode or village first
  const sortedCrops = [...filteredCrops].sort((a, b) => {
    const aMatch = a.farmer?.pincode === profile.pincode || a.farmer?.village.toLowerCase() === profile.village.toLowerCase() ? 1 : 0;
    const bMatch = b.farmer?.pincode === profile.pincode || b.farmer?.village.toLowerCase() === profile.village.toLowerCase() ? 1 : 0;
    return bMatch - aMatch;
  });

  if (loading) {
    return <div className="text-center py-12 text-slate-500">Loading marketplace crops...</div>;
  }

  return (
    <div className="max-w-7xl mx-auto space-y-8">
      {/* Hero Banner */}
      <div className="relative rounded-3xl overflow-hidden bg-emerald-900 text-white p-8 md:p-12 shadow-lg">
        <div className="absolute inset-0 opacity-30 mix-blend-overlay">
          <img
            src="/src/assets/images/farmers_market_hero_1796357614957.jpg"
            alt="Market"
            className="w-full h-full object-cover"
            referrerPolicy="no-referrer"
          />
        </div>
        <div className="relative z-10 max-w-xl space-y-4">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-800/80 text-emerald-200 text-xs font-semibold backdrop-blur-xs">
            <Sparkles className="w-3.5 h-3.5" />
            Direct From Local Farms
          </span>
          <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight">
            Fresh Produce, Fair Prices, Zero Middlemen
          </h1>
          <p className="text-emerald-100 text-sm">
            Browse fresh crops harvested by local farmers in your district ({profile.district}, PIN: {profile.pincode}). Connect directly or order online.
          </p>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <div className="bg-white p-4 rounded-2xl shadow-xs border border-slate-200 flex flex-col sm:flex-row gap-4 items-center justify-between">
        <div className="relative w-full sm:max-w-md">
          <Search className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search by crop name, village, district, or PIN code..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-emerald-500 focus:outline-none transition-colors"
          />
        </div>

        <div className="text-xs text-slate-500 whitespace-nowrap">
          Showing <strong className="text-slate-900">{sortedCrops.length}</strong> available crops
        </div>
      </div>

      {/* Crops Grid */}
      {sortedCrops.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-2xl border border-slate-200 p-8">
          <p className="text-slate-500 text-sm">No crops found matching your search criteria.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {sortedCrops.map((crop) => {
            const farmer = crop.farmer;
            const isLocal = farmer?.pincode === profile.pincode || farmer?.village.toLowerCase() === profile.village.toLowerCase();
            const discountedPrice = Math.round(crop.price_per_kg * (1 - (crop.discount_percent || 0) / 100));
            const isOutOfStock = Number(crop.quantity_kg) <= 0;

            return (
              <div key={crop.id} className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs hover:shadow-md transition-shadow flex flex-col justify-between">
                <div>
                  <div className="relative h-48 bg-slate-100">
                    <img
                      src={crop.photo_url}
                      alt={crop.crop_name}
                      className={`w-full h-full object-cover ${isOutOfStock ? 'grayscale opacity-75' : ''}`}
                      referrerPolicy="no-referrer"
                    />
                    {isOutOfStock && (
                      <span className="absolute bottom-3 left-3 bg-rose-700 text-white font-bold text-xs px-3 py-1 rounded-lg shadow-md">
                        Out of Stock
                      </span>
                    )}
                    {isLocal && (
                      <span className="absolute top-3 right-3 bg-emerald-600 text-white font-semibold text-xs px-2.5 py-1 rounded-lg shadow-sm">
                        Nearby Farmer
                      </span>
                    )}
                    {crop.discount_percent > 0 && (
                      <span className="absolute top-3 left-3 bg-rose-600 text-white font-bold text-xs px-2.5 py-1 rounded-lg shadow-sm">
                        {crop.discount_percent}% OFF
                      </span>
                    )}
                  </div>

                  <div className="p-5 space-y-4">
                    <div>
                      <h3 className="font-bold text-slate-900 text-lg mb-1">{crop.crop_name}</h3>
                      <div className="flex items-center gap-1 text-xs text-slate-500">
                        <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span className="truncate">{farmer?.village}, {farmer?.district}, {farmer?.state} - {farmer?.pincode}</span>
                      </div>
                    </div>

                    <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 space-y-1.5 text-xs text-slate-700">
                      <div>Farmer: <strong className="text-slate-900">{farmer?.full_name || 'Local Farmer'}</strong></div>
                      <div className="flex items-center gap-1.5">
                        <Scale className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Available Stock: </span>
                        {isOutOfStock ? (
                          <strong className="text-rose-700 font-bold">Out of Stock (0 kg)</strong>
                        ) : (
                          <strong className="text-slate-900 tabular-nums">{crop.quantity_kg} kg</strong>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <IndianRupee className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Price: </span>
                        {crop.discount_percent > 0 ? (
                          <div className="flex items-center gap-2">
                            <span className="line-through text-slate-400">₹{crop.price_per_kg}/kg</span>
                            <strong className="text-emerald-700 font-bold">₹{discountedPrice}/kg</strong>
                          </div>
                        ) : (
                          <strong className="text-slate-900">₹{crop.price_per_kg}/kg</strong>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="p-5 pt-0 space-y-3">
                  {/* Direct Contact Buttons */}
                  <div className="grid grid-cols-2 gap-2">
                    <a
                      href={`tel:${farmer?.phone}`}
                      className="flex items-center justify-center gap-1.5 py-2 px-3 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-xl transition-colors"
                    >
                      <Phone className="w-3.5 h-3.5 text-emerald-600" />
                      Call Farmer
                    </a>
                    <a
                      href={`https://wa.me/91${farmer?.phone}?text=Hi%20${encodeURIComponent(farmer?.full_name || 'Farmer')},%20I%20saw%20your%20crop%20${encodeURIComponent(crop.crop_name)}%20on%20KrishiMarket.`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-center gap-1.5 py-2 px-3 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-semibold rounded-xl transition-colors"
                    >
                      <MessageSquare className="w-3.5 h-3.5 text-emerald-600" />
                      WhatsApp
                    </a>
                  </div>

                  <button
                    onClick={() => setSelectedCropForOrder(crop)}
                    disabled={isOutOfStock}
                    className={`w-full py-2.5 font-semibold text-xs rounded-xl transition-colors shadow-sm flex items-center justify-center gap-2 ${
                      isOutOfStock
                        ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
                        : 'bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer'
                    }`}
                  >
                    <ShoppingCart className="w-4 h-4" />
                    <span>{isOutOfStock ? 'Out of Stock' : 'Buy / Order Now'}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {selectedCropForOrder && (
        <OrderModal
          crop={selectedCropForOrder}
          buyer={profile}
          onClose={() => setSelectedCropForOrder(null)}
          onStockUpdated={handleStockUpdated}
          onOrderPlaced={() => {
            setSelectedCropForOrder(null);
            onOrderPlaced();
          }}
        />
      )}
    </div>
  );
}
