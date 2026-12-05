import { useState, useEffect } from 'react';
import { Profile, Crop } from '../../types';
import { dbService } from '../../lib/supabase';
import { Trash2, Edit2, Check, X, Tag, Scale, IndianRupee } from 'lucide-react';

interface ManageCropsProps {
  profile: Profile;
  refreshKey?: number;
}

export function ManageCrops({ profile, refreshKey = 0 }: ManageCropsProps) {
  const [crops, setCrops] = useState<Crop[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDiscount, setEditDiscount] = useState<string>('0');

  const fetchCrops = async () => {
    setLoading(true);
    const allCrops = await dbService.getCrops();
    setCrops(allCrops.filter(c => c.farmer_id === profile.id));
    setLoading(false);
  };

  useEffect(() => {
    fetchCrops();
  }, [profile.id, refreshKey]);

  const handleDelete = async (id: string) => {
    if (confirm('Are you sure you want to delete this crop listing?')) {
      await dbService.deleteCrop(id);
      fetchCrops();
    }
  };

  const handleUpdateDiscount = async (id: string) => {
    try {
      await dbService.updateCrop(id, { discount_percent: parseFloat(editDiscount) });
      setEditingId(null);
      fetchCrops();
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) {
    return <div className="text-center py-12 text-slate-500">Loading your crops...</div>;
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Manage Listed Crops</h2>
          <p className="text-xs text-slate-500">Update discounts or remove crops from the marketplace.</p>
        </div>
        <div className="text-xs font-semibold bg-emerald-100 text-emerald-800 px-3 py-1 rounded-full">
          Total Listings: {crops.length}
        </div>
      </div>

      {crops.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-2xl border border-slate-200 p-8">
          <p className="text-slate-500 text-sm">You haven't listed any crops yet.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {crops.map((crop) => {
            const discountedPrice = Math.round(crop.price_per_kg * (1 - (crop.discount_percent || 0) / 100));
            const isOutOfStock = Number(crop.quantity_kg) <= 0;

            return (
              <div key={crop.id} className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs flex flex-col">
                <div className="relative h-44 bg-slate-100">
                  <img
                    src={crop.photo_url}
                    alt={crop.crop_name}
                    className={`w-full h-full object-cover ${isOutOfStock ? 'grayscale opacity-75' : ''}`}
                    referrerPolicy="no-referrer"
                  />
                  {isOutOfStock && (
                    <span className="absolute bottom-3 left-3 bg-rose-700 text-white font-bold text-xs px-2.5 py-1 rounded-lg shadow-sm">
                      Out of Stock
                    </span>
                  )}
                  {crop.discount_percent > 0 && (
                    <span className="absolute top-3 left-3 bg-rose-600 text-white font-bold text-xs px-2.5 py-1 rounded-lg shadow-sm">
                      {crop.discount_percent}% OFF
                    </span>
                  )}
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="font-bold text-slate-900 text-base mb-2">{crop.crop_name}</h3>
                    
                    <div className="space-y-1.5 text-xs text-slate-600 mb-4">
                      <div className="flex items-center gap-1.5">
                        <Scale className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Available Quantity: </span>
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

                  <div className="border-t border-slate-100 pt-3">
                    {editingId === crop.id ? (
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          value={editDiscount}
                          onChange={(e) => setEditDiscount(e.target.value)}
                          placeholder="Disc %"
                          className="w-20 px-2 py-1 text-xs border rounded-lg focus:outline-none"
                          min="0"
                          max="100"
                        />
                        <button
                          onClick={() => handleUpdateDiscount(crop.id)}
                          className="p-1.5 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setEditingId(null)}
                          className="p-1.5 bg-slate-200 text-slate-700 rounded-lg hover:bg-slate-300"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between">
                        <button
                          onClick={() => {
                            setEditingId(crop.id);
                            setEditDiscount(String(crop.discount_percent || 0));
                          }}
                          className="flex items-center gap-1 text-xs font-medium text-emerald-700 hover:text-emerald-800"
                        >
                          <Tag className="w-3.5 h-3.5" />
                          Update Discount
                        </button>

                        <button
                          onClick={() => handleDelete(crop.id)}
                          className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                          title="Delete Crop"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
