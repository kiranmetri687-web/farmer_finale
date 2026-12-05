import { useState } from 'react';
import { Crop, Profile, DeliveryType } from '../../types';
import { dbService } from '../../lib/supabase';
import { X, Scale, Truck, MapPin, CheckCircle, IndianRupee, Store, AlertCircle } from 'lucide-react';

interface OrderModalProps {
  crop: Crop;
  buyer: Profile;
  onClose: () => void;
  onOrderPlaced: () => void;
  onStockUpdated?: (cropId: string, orderedQuantityKg: number) => void;
}

export function OrderModal({ crop, buyer, onClose, onOrderPlaced, onStockUpdated }: OrderModalProps) {
  const [quantityKg, setQuantityKg] = useState<string>(() =>
    crop.quantity_kg > 0 ? String(Math.min(10, crop.quantity_kg)) : '0'
  );
  const [deliveryType, setDeliveryType] = useState<DeliveryType>('pickup');
  const [distanceKm, setDistanceKm] = useState<string>('5');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  const discountedPricePerKg = Math.round(crop.price_per_kg * (1 - (crop.discount_percent || 0) / 100));
  const qty = parseFloat(quantityKg || '0');
  const isOutOfStock = crop.quantity_kg <= 0;
  const isQtyInvalid = isNaN(qty) || qty <= 0;
  const isExceedingStock = !isNaN(qty) && qty > crop.quantity_kg;

  const liveValidationMessage = isOutOfStock
    ? 'This crop is currently out of stock.'
    : isExceedingStock
      ? `Cannot order ${qty} kg — only ${crop.quantity_kg} kg available in stock.`
      : quantityKg !== '' && isQtyInvalid
        ? 'Please enter a valid quantity greater than 0 kg.'
        : '';

  const safeQty = isNaN(qty) || qty < 0 ? 0 : qty;
  const subtotal = Math.round(safeQty * discountedPricePerKg * 100) / 100;
  const dist = deliveryType === 'farmer_delivery' ? Math.max(0, parseFloat(distanceKm || '0') || 0) : 0;
  const deliveryCharge = deliveryType === 'farmer_delivery' ? Math.round(dist * 10 * 100) / 100 : 0;
  const grandTotal = Math.round((subtotal + deliveryCharge) * 100) / 100;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isOutOfStock) {
      setError('This crop is currently out of stock.');
      return;
    }
    if (isQtyInvalid) {
      setError('Please enter a valid quantity greater than 0 kg.');
      return;
    }
    if (isExceedingStock) {
      setError(`Requested quantity (${qty} kg) exceeds available stock (${crop.quantity_kg} kg).`);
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

      onStockUpdated?.(crop.id, qty);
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
      <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto border border-slate-200 animate-fadeIn">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50 sticky top-0 z-10">
          <h3 className="font-bold text-slate-900 text-base">Place Order for {crop.crop_name}</h3>
          <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200 transition-colors cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        {success ? (
          <div className="p-8 text-center space-y-3">
            <CheckCircle className="w-16 h-16 text-emerald-600 mx-auto" />
            <h4 className="text-xl font-bold text-slate-900">Order Placed Successfully!</h4>
            <p className="text-sm text-slate-600">
              {qty} kg ordered and stock updated. The farmer has been notified.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-5">
            {(error || liveValidationMessage) && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span>{error || liveValidationMessage}</span>
              </div>
            )}

            {/* Crop summary */}
            <div className="flex items-center gap-4 bg-emerald-50/60 p-3.5 rounded-xl border border-emerald-100">
              <img src={crop.photo_url} alt={crop.crop_name} className="w-16 h-16 rounded-lg object-cover border shrink-0" referrerPolicy="no-referrer" />
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h4 className="font-bold text-slate-900 text-sm">{crop.crop_name}</h4>
                  {isOutOfStock && (
                    <span className="bg-rose-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-md">
                      Out of Stock
                    </span>
                  )}
                </div>
                <div className="text-xs text-slate-600">Farmer: <span className="font-medium text-slate-900">{crop.farmer?.full_name || 'Local Farmer'}</span></div>
                <div className="text-xs text-emerald-800 font-semibold mt-0.5">
                  ₹{discountedPricePerKg} per kg {crop.discount_percent > 0 && <span className="text-[10px] line-through text-slate-400">₹{crop.price_per_kg}</span>}
                </div>
              </div>
            </div>

            {/* Quantity */}
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Required Quantity (Available: {crop.quantity_kg} kg) *
              </label>
              <div className="relative">
                <Scale className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
                <input
                  type="number"
                  step="0.5"
                  min={isOutOfStock ? '0' : '0.5'}
                  max={crop.quantity_kg}
                  disabled={isOutOfStock}
                  value={quantityKg}
                  onChange={(e) => {
                    setQuantityKg(e.target.value);
                    if (error) setError('');
                  }}
                  className={`w-full pl-9 pr-3 py-2 text-sm border rounded-xl focus:ring-2 focus:outline-none disabled:bg-slate-100 disabled:text-slate-400 ${
                    isExceedingStock || isOutOfStock
                      ? 'border-rose-300 focus:ring-rose-500'
                      : 'border-slate-300 focus:ring-emerald-500'
                  }`}
                  required
                />
              </div>
            </div>

            {/* Delivery Option */}
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-2">Choose Delivery Type *</label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={isOutOfStock}
                  onClick={() => setDeliveryType('pickup')}
                  className={`p-3 rounded-xl border text-left transition-all cursor-pointer disabled:opacity-50 ${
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
                  disabled={isOutOfStock}
                  onClick={() => setDeliveryType('farmer_delivery')}
                  className={`p-3 rounded-xl border text-left transition-all cursor-pointer disabled:opacity-50 ${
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
                    disabled={isOutOfStock}
                    value={distanceKm}
                    onChange={(e) => setDistanceKm(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-none disabled:bg-slate-100"
                    required
                  />
                </div>
              </div>
            )}

            {/* Itemized breakdown */}
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Crop Subtotal ({safeQty} kg × ₹{discountedPricePerKg})</span>
                <span className="tabular-nums">₹{subtotal}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Delivery Charge ({deliveryType === 'farmer_delivery' ? `${dist} km × ₹10` : 'Self Pickup'})</span>
                <span className="tabular-nums">₹{deliveryCharge}</span>
              </div>
              <div className="border-t border-slate-200 pt-2 flex justify-between font-bold text-slate-900 text-sm">
                <span>Grand Total</span>
                <span className="text-emerald-700 flex items-center tabular-nums">
                  <IndianRupee className="w-4 h-4" />
                  {grandTotal}
                </span>
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs rounded-xl transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading || isOutOfStock || isQtyInvalid || isExceedingStock}
                className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs rounded-xl transition-colors shadow-md shadow-emerald-600/20 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                {isOutOfStock ? 'Out of Stock' : loading ? 'Placing Order...' : 'Confirm & Place Order'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
