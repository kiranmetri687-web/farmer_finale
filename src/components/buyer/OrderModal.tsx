import { useState } from 'react';
import { Crop, Profile, DeliveryType } from '../../types';
import { dbService } from '../../lib/supabase';
import { X, Scale, Truck, MapPin, CheckCircle, IndianRupee, Store } from 'lucide-react';

interface OrderModalProps {
  crop: Crop;
  buyer: Profile;
  onClose: () => void;
  onOrderPlaced: () => void;
}

export function OrderModal({ crop, buyer, onClose, onOrderPlaced }: OrderModalProps) {
  const [quantityKg, setQuantityKg] = useState<string>('10');
  const [deliveryType, setDeliveryType] = useState<DeliveryType>('pickup');
  const [distanceKm, setDistanceKm] = useState<string>('5');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  const discountedPricePerKg = Math.round(crop.price_per_kg * (1 - (crop.discount_percent || 0) / 100));
  const qty = parseFloat(quantityKg || '0');
  const subtotal = qty * discountedPricePerKg;
  const dist = deliveryType === 'farmer_delivery' ? parseFloat(distanceKm || '0') : 0;
  const deliveryCharge = deliveryType === 'farmer_delivery' ? dist * 10 : 0;
  const grandTotal = subtotal + deliveryCharge;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (qty <= 0) {
      setError('Please enter a valid quantity.');
      return;
    }
    if (qty > crop.quantity_kg) {
      setError(`Requested quantity exceeds available stock (${crop.quantity_kg} kg).`);
      return;
    }

    setLoading(true);
    setError('');

    try {
      await dbService.createOrder({
        crop_id: crop.id,
        buyer_id: buyer.id,
        farmer_id: crop.farmer_id,
        quantity_kg: qty,
        delivery_type: deliveryType,
        distance_km: dist,
        delivery_charge: deliveryCharge,
        total_price: grandTotal,
      });

      setSuccess(true);
      setTimeout(() => {
        onOrderPlaced();
      }, 1500);
    } catch (err: any) {
      setError(err.message || 'Failed to place order');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden border border-slate-200 animate-fadeIn">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
          <h3 className="font-bold text-slate-900 text-base">Place Order for {crop.crop_name}</h3>
          <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {success ? (
          <div className="p-8 text-center space-y-3">
            <CheckCircle className="w-16 h-16 text-emerald-600 mx-auto" />
            <h4 className="text-xl font-bold text-slate-900">Order Placed Successfully!</h4>
            <p className="text-sm text-slate-600">The farmer has been notified of your order.</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-5">
            {error && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl">
                {error}
              </div>
            )}

            {/* Crop summary */}
            <div className="flex items-center gap-4 bg-emerald-50/60 p-3.5 rounded-xl border border-emerald-100">
              <img src={crop.photo_url} alt={crop.crop_name} className="w-16 h-16 rounded-lg object-cover border" />
              <div>
                <h4 className="font-bold text-slate-900 text-sm">{crop.crop_name}</h4>
                <div className="text-xs text-slate-600">Farmer: <span className="font-medium text-slate-900">{crop.farmer?.full_name || 'Local Farmer'}</span></div>
                <div className="text-xs text-emerald-800 font-semibold mt-0.5">
                  ₹{discountedPricePerKg} per kg {crop.discount_percent > 0 && <span className="text-[10px] line-through text-slate-400">₹{crop.price_per_kg}</span>}
                </div>
              </div>
            </div>

            {/* Quantity */}
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Required Quantity (Max available: {crop.quantity_kg} kg) *
              </label>
              <div className="relative">
                <Scale className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
                <input
                  type="number"
                  step="0.5"
                  min="0.5"
                  max={crop.quantity_kg}
                  value={quantityKg}
                  onChange={(e) => setQuantityKg(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  required
                />
              </div>
            </div>

            {/* Delivery Option */}
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-2">Choose Delivery Type *</label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setDeliveryType('pickup')}
                  className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                    deliveryType === 'pickup'
                      ? 'border-emerald-600 bg-emerald-50/80 text-emerald-950 font-semibold shadow-xs'
                      : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-xs mb-1">
                    <Store className="w-4 h-4 text-emerald-600" />
                    <span>Self Pickup</span>
                  </div>
                  <div className="text-[11px] text-slate-500 font-normal">Delivery Fee = ₹0</div>
                </button>

                <button
                  type="button"
                  onClick={() => setDeliveryType('farmer_delivery')}
                  className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                    deliveryType === 'farmer_delivery'
                      ? 'border-emerald-600 bg-emerald-50/80 text-emerald-950 font-semibold shadow-xs'
                      : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-xs mb-1">
                    <Truck className="w-4 h-4 text-emerald-600" />
                    <span>Farmer Delivery</span>
                  </div>
                  <div className="text-[11px] text-slate-500 font-normal">₹10 per km charge</div>
                </button>
              </div>
            </div>

            {deliveryType === 'farmer_delivery' && (
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Estimated Distance from Farmer (km) *</label>
                <div className="relative">
                  <MapPin className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
                  <input
                    type="number"
                    min="1"
                    step="0.5"
                    value={distanceKm}
                    onChange={(e) => setDistanceKm(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                    required
                  />
                </div>
              </div>
            )}

            {/* Itemized breakdown */}
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Crop Subtotal ({qty} kg × ₹{discountedPricePerKg})</span>
                <span>₹{subtotal}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Delivery Charge ({deliveryType === 'farmer_delivery' ? `${dist} km × ₹10` : 'Self Pickup'})</span>
                <span>₹{deliveryCharge}</span>
              </div>
              <div className="border-t border-slate-200 pt-2 flex justify-between font-bold text-slate-900 text-sm">
                <span>Grand Total</span>
                <span className="text-emerald-700 flex items-center">
                  <IndianRupee className="w-4 h-4" />
                  {grandTotal}
                </span>
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs rounded-xl transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs rounded-xl transition-colors shadow-md shadow-emerald-600/20 disabled:opacity-50"
              >
                {loading ? 'Placing Order...' : 'Confirm & Place Order'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
