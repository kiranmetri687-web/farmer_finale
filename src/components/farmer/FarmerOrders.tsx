import { useState, useEffect } from 'react';
import { Profile, Order } from '../../types';
import { dbService } from '../../lib/supabase';
import { Phone, MapPin, CheckCircle, XCircle, Clock, Truck, ShoppingBag, IndianRupee } from 'lucide-react';

interface FarmerOrdersProps {
  profile: Profile;
  onOrderUpdated?: () => void;
}

export function FarmerOrders({ profile, onOrderUpdated }: FarmerOrdersProps) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [error, setError] = useState('');

  const fetchOrders = async () => {
    setLoading(true);
    const fetched = await dbService.getOrders(profile.id, 'farmer');
    setOrders(fetched);
    setLoading(false);
  };

  useEffect(() => {
    fetchOrders();
  }, [profile.id]);

  const handleUpdateStatus = async (orderId: string, status: 'confirmed' | 'cancelled') => {
    setUpdatingId(orderId);
    setError('');
    try {
      await dbService.updateOrderStatus(orderId, status);
      setOrders(prev => prev.map(o => o.id === orderId ? { ...o, status } : o));
      await fetchOrders();
      onOrderUpdated?.();
    } catch (err: any) {
      setError(err.message || 'Failed to update order status');
    } finally {
      setUpdatingId(null);
    }
  };

  if (loading) {
    return <div className="text-center py-12 text-slate-500">Loading incoming orders...</div>;
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Incoming Buyer Orders</h2>
        <p className="text-xs text-slate-500">Manage order requests placed by local buyers.</p>
      </div>

      {error && (
        <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl">
          {error}
        </div>
      )}

      {orders.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-2xl border border-slate-200 p-8">
          <ShoppingBag className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <p className="text-slate-500 text-sm">No incoming orders yet.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const buyer = order.buyer;
            const crop = order.crop;

            return (
              <div key={order.id} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="space-y-3 flex-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg">
                      Order #{order.id.slice(0, 8)}
                    </span>
                    <span className={`text-xs font-semibold px-3 py-1 rounded-full flex items-center gap-1 ${
                      order.status === 'confirmed' ? 'bg-emerald-100 text-emerald-800' :
                      order.status === 'cancelled' ? 'bg-rose-100 text-rose-800' :
                      'bg-amber-100 text-amber-800'
                    }`}>
                      {order.status === 'confirmed' && <CheckCircle className="w-3.5 h-3.5" />}
                      {order.status === 'cancelled' && <XCircle className="w-3.5 h-3.5" />}
                      {order.status === 'pending' && <Clock className="w-3.5 h-3.5" />}
                      <span className="capitalize">{order.status}</span>
                    </span>
                  </div>

                  <div className="flex items-start gap-4">
                    {crop?.photo_url && (
                      <img src={crop.photo_url} alt={crop.crop_name} className="w-16 h-16 rounded-xl object-cover border shrink-0" />
                    )}
                    <div>
                      <h3 className="font-bold text-slate-900 text-base">{crop?.crop_name || 'Crop Item'}</h3>
                      <div className="text-xs text-slate-600 mt-0.5">
                        Quantity Ordered: <strong className="text-slate-900">{order.quantity_kg} kg</strong>
                      </div>
                      <div className="text-xs text-slate-600">
                        Delivery Type: <span className="font-medium">{order.delivery_type === 'pickup' ? 'Self Pickup by Buyer' : `Farmer Delivery (${order.distance_km} km)`}</span>
                      </div>
                    </div>
                  </div>

                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-700">
                    <div>
                      <strong>Buyer:</strong> {buyer?.full_name || 'Buyer'}
                    </div>
                    <div className="flex items-center gap-1">
                      <Phone className="w-3 h-3 text-emerald-600" />
                      <a href={`tel:${buyer?.phone}`} className="text-emerald-700 font-semibold hover:underline">
                        {buyer?.phone || 'N/A'}
                      </a>
                    </div>
                    <div className="flex items-center gap-1 sm:col-span-2">
                      <MapPin className="w-3 h-3 text-emerald-600" />
                      <span>{buyer?.village}, {buyer?.district} - {buyer?.pincode}</span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col items-end justify-between border-t md:border-t-0 md:border-l border-slate-200 pt-4 md:pt-0 md:pl-6 shrink-0 gap-4">
                  <div className="text-right">
                    <div className="text-xs text-slate-500">Total Amount</div>
                    <div className="text-xl font-bold text-slate-900 flex items-center justify-end">
                      <IndianRupee className="w-5 h-5 text-emerald-600" />
                      {order.total_price}
                    </div>
                    {order.delivery_charge > 0 && (
                      <div className="text-[11px] text-slate-400">Includes ₹{order.delivery_charge} delivery fee</div>
                    )}
                  </div>

                  {order.status === 'pending' && (
                    <div className="flex gap-2 w-full md:w-auto">
                      <button
                        onClick={() => handleUpdateStatus(order.id, 'confirmed')}
                        disabled={updatingId === order.id}
                        className="flex-1 md:flex-none px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-xs rounded-xl transition-colors shadow-sm disabled:opacity-50 cursor-pointer"
                      >
                        {updatingId === order.id ? 'Updating...' : 'Confirm Order'}
                      </button>
                      <button
                        onClick={() => handleUpdateStatus(order.id, 'cancelled')}
                        disabled={updatingId === order.id}
                        className="flex-1 md:flex-none px-4 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 font-medium text-xs rounded-xl transition-colors disabled:opacity-50 cursor-pointer"
                      >
                        {updatingId === order.id ? 'Updating...' : 'Cancel'}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
