export type UserRole = 'farmer' | 'buyer';

export interface Profile {
  id: string;
  full_name: string;
  role: UserRole;
  phone: string;
  village: string;
  district: string;
  state: string;
  pincode: string;
  created_at?: string;
}

export interface Crop {
  id: string;
  farmer_id: string;
  crop_name: string;
  photo_url: string;
  quantity_kg: number;
  price_per_kg: number;
  discount_percent: number;
  created_at?: string;
  farmer?: Profile;
}

export type DeliveryType = 'pickup' | 'farmer_delivery';
export type OrderStatus = 'pending' | 'confirmed' | 'cancelled';

export interface Order {
  id: string;
  crop_id: string;
  buyer_id: string;
  farmer_id: string;
  quantity_kg: number;
  delivery_type: DeliveryType;
  distance_km: number;
  delivery_charge: number;
  total_price: number;
  status: OrderStatus;
  created_at?: string;
  crop?: Crop;
  buyer?: Profile;
  farmer?: Profile;
}
