import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { Profile, Crop, Order } from '../types';

const defaultUrl = 'https://yxmlvdsawmrlpbaghsgl.supabase.co';
const defaultKey = 'sb_publishable_ljeVkzqQoQCGe_4YwjNT8g_TWouJFqF';

if (!localStorage.getItem('krishi_supabase_url') && !import.meta.env.VITE_SUPABASE_URL) {
  localStorage.setItem('krishi_supabase_url', defaultUrl);
  localStorage.setItem('krishi_supabase_key', defaultKey);
  localStorage.removeItem('krishi_demo_mode');
}

const envUrl = import.meta.env.VITE_SUPABASE_URL || '';
const envKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';
const savedUrl = localStorage.getItem('krishi_supabase_url') || '';
const savedKey = localStorage.getItem('krishi_supabase_key') || '';

const supabaseUrl = envUrl || savedUrl;
const supabaseAnonKey = envKey || savedKey;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);
export const isDemoMode = localStorage.getItem('krishi_demo_mode') === 'true';

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

// Mock LocalStorage DB for Demo Mode
const MOCK_STORAGE_KEYS = {
  PROFILES: 'krishi_mock_profiles',
  CROPS: 'krishi_mock_crops',
  ORDERS: 'krishi_mock_orders',
};

function seedMockData() {
  if (!localStorage.getItem(MOCK_STORAGE_KEYS.PROFILES)) {
    const farmerId = 'f-101';
    const buyerId = 'b-202';
    
    const profiles: Profile[] = [
      {
        id: farmerId,
        full_name: 'Ramesh Patel (Farmer)',
        role: 'farmer',
        phone: '9876543210',
        village: 'Rampur',
        district: 'Anand',
        state: 'Gujarat',
        pincode: '388001',
      },
      {
        id: buyerId,
        full_name: 'Suresh Kumar (Buyer)',
        role: 'buyer',
        phone: '9123456789',
        village: 'Town Center',
        district: 'Anand',
        state: 'Gujarat',
        pincode: '388001',
      }
    ];

    const crops: Crop[] = [
      {
        id: 'c-1',
        farmer_id: farmerId,
        crop_name: 'Fresh Organic Tomatoes',
        photo_url: 'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?w=600&auto=format&fit=crop&q=60',
        quantity_kg: 250,
        price_per_kg: 30,
        discount_percent: 10,
        created_at: new Date().toISOString(),
      },
      {
        id: 'c-2',
        farmer_id: farmerId,
        crop_name: 'Golden Wheat (Lokwan)',
        photo_url: 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?w=600&auto=format&fit=crop&q=60',
        quantity_kg: 1000,
        price_per_kg: 28,
        discount_percent: 5,
        created_at: new Date().toISOString(),
      }
    ];

    const orders: Order[] = [
      {
        id: 'o-1',
        crop_id: 'c-1',
        buyer_id: buyerId,
        farmer_id: farmerId,
        quantity_kg: 10,
        delivery_type: 'farmer_delivery',
        distance_km: 5,
        delivery_charge: 50,
        total_price: 320,
        status: 'confirmed',
        created_at: new Date().toISOString(),
      }
    ];

    localStorage.setItem(MOCK_STORAGE_KEYS.PROFILES, JSON.stringify(profiles));
    localStorage.setItem(MOCK_STORAGE_KEYS.CROPS, JSON.stringify(crops));
    localStorage.setItem(MOCK_STORAGE_KEYS.ORDERS, JSON.stringify(orders));
  }
}

seedMockData();

export const dbService = {
  async getProfile(userId: string): Promise<Profile | null> {
    if (!isSupabaseConfigured && isDemoMode) {
      const profiles: Profile[] = JSON.parse(localStorage.getItem(MOCK_STORAGE_KEYS.PROFILES) || '[]');
      return profiles.find(p => p.id === userId) || null;
    }
    if (!supabase) throw new Error('Supabase not connected');
    const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).single();
    if (error) return null;
    return data;
  },

  async getCurrentAuthEmail(userId: string): Promise<string> {
    if (!isSupabaseConfigured && isDemoMode) {
      return localStorage.getItem(`krishi_mock_email_${userId}`) || '';
    }
    if (!supabase) return '';
    const { data: { user } } = await supabase.auth.getUser();
    return user?.email || '';
  },

  async updateProfile(
    userId: string,
    updates: Pick<Profile, 'full_name' | 'phone' | 'village' | 'district' | 'state' | 'pincode'>,
    options?: { newEmail?: string; currentEmail?: string }
  ): Promise<{ profile: Profile; emailChangeNotice: string }> {
    const cleanUpdates = {
      full_name: updates.full_name.trim(),
      phone: updates.phone.trim(),
      village: updates.village.trim(),
      district: updates.district.trim(),
      state: updates.state.trim(),
      pincode: updates.pincode.trim(),
    };

    const trimmedNewEmail = options?.newEmail?.trim() || '';
    const trimmedCurrentEmail = options?.currentEmail?.trim() || '';
    const emailChanged = Boolean(trimmedNewEmail && trimmedNewEmail !== trimmedCurrentEmail);

    if (!isSupabaseConfigured && isDemoMode) {
      const profiles: Profile[] = JSON.parse(localStorage.getItem(MOCK_STORAGE_KEYS.PROFILES) || '[]');
      const existing = profiles.find(p => p.id === userId);
      const updatedProfile: Profile = existing
        ? { ...existing, ...cleanUpdates }
        : { id: userId, role: 'buyer', ...cleanUpdates };

      const updatedProfiles = existing
        ? profiles.map(p => (p.id === userId ? updatedProfile : p))
        : [...profiles, updatedProfile];

      localStorage.setItem(MOCK_STORAGE_KEYS.PROFILES, JSON.stringify(updatedProfiles));
      localStorage.setItem('krishi_mock_current_user', JSON.stringify(updatedProfile));
      if (trimmedNewEmail) {
        localStorage.setItem(`krishi_mock_email_${userId}`, trimmedNewEmail);
      }

      return {
        profile: updatedProfile,
        emailChangeNotice: emailChanged ? 'Demo email updated locally.' : '',
      };
    }

    if (!supabase) throw new Error('Supabase not connected');

    const { data: { user } } = await supabase.auth.getUser();
    const targetId = user?.id || userId;

    const { data: updatedProfile, error: profileError } = await supabase
      .from('profiles')
      .update(cleanUpdates)
      .eq('id', targetId)
      .select('*')
      .single();

    if (profileError) throw profileError;

    // Update Supabase Auth metadata
    const { error: metaError } = await supabase.auth.updateUser({
      data: {
        full_name: cleanUpdates.full_name,
        display_name: cleanUpdates.full_name,
        phone: cleanUpdates.phone,
      },
    });
    if (metaError) throw metaError;

    let emailChangeNotice = '';
    if (emailChanged) {
      const { error: emailError } = await supabase.auth.updateUser({
        email: trimmedNewEmail,
      });
      if (emailError) throw emailError;
      emailChangeNotice = `A confirmation email has been sent to ${trimmedNewEmail}. Please check your inbox (and existing email if required) to confirm your new email address.`;
    }

    return {
      profile: updatedProfile as Profile,
      emailChangeNotice,
    };
  },

  async getCrops(): Promise<Crop[]> {
    if (!isSupabaseConfigured && isDemoMode) {
      const crops: Crop[] = JSON.parse(localStorage.getItem(MOCK_STORAGE_KEYS.CROPS) || '[]');
      const profiles: Profile[] = JSON.parse(localStorage.getItem(MOCK_STORAGE_KEYS.PROFILES) || '[]');
      return crops.map(c => ({
        ...c,
        farmer: profiles.find(p => p.id === c.farmer_id)
      }));
    }
    if (!supabase) throw new Error('Supabase not connected');
    const { data: cropsData, error } = await supabase.from('crops').select('*, farmer:profiles(*)');
    if (error) {
      console.error(error);
      return [];
    }
    return cropsData || [];
  },

  async addCrop(crop: Omit<Crop, 'id' | 'created_at'>): Promise<Crop | null> {
    if (!isSupabaseConfigured && isDemoMode) {
      const crops: Crop[] = JSON.parse(localStorage.getItem(MOCK_STORAGE_KEYS.CROPS) || '[]');
      const newCrop: Crop = {
        ...crop,
        id: 'c-' + Math.random().toString(36).substr(2, 9),
        created_at: new Date().toISOString()
      };
      crops.unshift(newCrop);
      localStorage.setItem(MOCK_STORAGE_KEYS.CROPS, JSON.stringify(crops));
      return newCrop;
    }
    if (!supabase) throw new Error('Supabase not connected');
    const { data, error } = await supabase.from('crops').insert([crop]).select('*, farmer:profiles(*)').single();
    if (error) throw error;
    return data;
  },

  async updateCrop(id: string, updates: Partial<Crop>): Promise<void> {
    if (!isSupabaseConfigured && isDemoMode) {
      let crops: Crop[] = JSON.parse(localStorage.getItem(MOCK_STORAGE_KEYS.CROPS) || '[]');
      crops = crops.map(c => c.id === id ? { ...c, ...updates } : c);
      localStorage.setItem(MOCK_STORAGE_KEYS.CROPS, JSON.stringify(crops));
      return;
    }
    if (!supabase) throw new Error('Supabase not connected');
    const { error } = await supabase.from('crops').update(updates).eq('id', id);
    if (error) throw error;
  },

  async deleteCrop(id: string): Promise<void> {
    if (!isSupabaseConfigured && isDemoMode) {
      let crops: Crop[] = JSON.parse(localStorage.getItem(MOCK_STORAGE_KEYS.CROPS) || '[]');
      crops = crops.filter(c => c.id !== id);
      localStorage.setItem(MOCK_STORAGE_KEYS.CROPS, JSON.stringify(crops));
      return;
    }
    if (!supabase) throw new Error('Supabase not connected');
    const { error } = await supabase.from('crops').delete().eq('id', id);
    if (error) throw error;
  },

  async getOrders(userId: string, role: 'farmer' | 'buyer'): Promise<Order[]> {
    if (!isSupabaseConfigured && isDemoMode) {
      const orders: Order[] = JSON.parse(localStorage.getItem(MOCK_STORAGE_KEYS.ORDERS) || '[]');
      const crops: Crop[] = JSON.parse(localStorage.getItem(MOCK_STORAGE_KEYS.CROPS) || '[]');
      const profiles: Profile[] = JSON.parse(localStorage.getItem(MOCK_STORAGE_KEYS.PROFILES) || '[]');
      
      const filtered = orders.filter(o => role === 'farmer' ? o.farmer_id === userId : o.buyer_id === userId);
      return filtered.map(o => ({
        ...o,
        crop: crops.find(c => c.id === o.crop_id),
        buyer: profiles.find(p => p.id === o.buyer_id),
        farmer: profiles.find(p => p.id === o.farmer_id)
      }));
    }
    
    if (!supabase) throw new Error('Supabase not connected');
    const column = role === 'farmer' ? 'farmer_id' : 'buyer_id';
    const { data, error } = await supabase
      .from('orders')
      .select('*, crop:crops(*), buyer:profiles!orders_buyer_id_fkey(*), farmer:profiles!orders_farmer_id_fkey(*)')
      .eq(column, userId)
      .order('created_at', { ascending: false });

    if (error) {
      console.error(error);
      return [];
    }
    return data || [];
  },

  async createOrder(order: Omit<Order, 'id' | 'created_at' | 'status'>): Promise<Order | null> {
    if (!isSupabaseConfigured && isDemoMode) {
      const orders: Order[] = JSON.parse(localStorage.getItem(MOCK_STORAGE_KEYS.ORDERS) || '[]');
      let crops: Crop[] = JSON.parse(localStorage.getItem(MOCK_STORAGE_KEYS.CROPS) || '[]');
      const targetCrop = crops.find(c => c.id === order.crop_id);

      if (!targetCrop || Number(targetCrop.quantity_kg) <= 0) {
        throw new Error('This crop is currently out of stock.');
      }
      if (Number(order.quantity_kg) > Number(targetCrop.quantity_kg)) {
        throw new Error(`Requested quantity (${order.quantity_kg} kg) exceeds available stock (${targetCrop.quantity_kg} kg).`);
      }

      const newOrder: Order = {
        ...order,
        id: 'o-' + Math.random().toString(36).substr(2, 9),
        status: 'pending',
        created_at: new Date().toISOString()
      };
      orders.unshift(newOrder);
      localStorage.setItem(MOCK_STORAGE_KEYS.ORDERS, JSON.stringify(orders));

      // Deduct stock immediately from crop listing
      crops = crops.map(c =>
        c.id === order.crop_id
          ? {
              ...c,
              quantity_kg: Math.max(0, Math.round((Number(c.quantity_kg) - Number(order.quantity_kg)) * 100) / 100),
            }
          : c
      );
      localStorage.setItem(MOCK_STORAGE_KEYS.CROPS, JSON.stringify(crops));

      return newOrder;
    }

    if (!supabase) throw new Error('Supabase not connected');

    // Verify current stock before creating order
    const { data: cropRow, error: cropFetchError } = await supabase
      .from('crops')
      .select('quantity_kg')
      .eq('id', order.crop_id)
      .single();

    if (cropFetchError || !cropRow) {
      throw new Error('Could not verify available crop stock.');
    }

    const currentStock = Number(cropRow.quantity_kg);
    if (currentStock <= 0) {
      throw new Error('This crop is currently out of stock.');
    }
    if (Number(order.quantity_kg) > currentStock) {
      throw new Error(`Requested quantity (${order.quantity_kg} kg) exceeds available stock (${currentStock} kg).`);
    }

    const { data, error } = await supabase
      .from('orders')
      .insert([{ ...order, status: 'pending' }])
      .select('*, crop:crops(*), buyer:profiles!orders_buyer_id_fkey(*), farmer:profiles!orders_farmer_id_fkey(*)')
      .single();

    if (error) throw error;

    // Deduct ordered quantity from crops table immediately
    const updatedStock = Math.max(0, Math.round((currentStock - Number(order.quantity_kg)) * 100) / 100);
    const { error: stockUpdateError } = await supabase
      .from('crops')
      .update({ quantity_kg: updatedStock })
      .eq('id', order.crop_id);

    if (stockUpdateError) throw stockUpdateError;

    return data;
  },

  async updateOrderStatus(orderId: string, status: 'confirmed' | 'cancelled'): Promise<void> {
    if (!isSupabaseConfigured && isDemoMode) {
      let orders: Order[] = JSON.parse(localStorage.getItem(MOCK_STORAGE_KEYS.ORDERS) || '[]');
      const existingOrder = orders.find(o => o.id === orderId);
      if (!existingOrder) return;

      const wasAlreadyCancelled = existingOrder.status === 'cancelled';
      orders = orders.map(o => o.id === orderId ? { ...o, status } : o);
      localStorage.setItem(MOCK_STORAGE_KEYS.ORDERS, JSON.stringify(orders));

      if (status === 'cancelled' && !wasAlreadyCancelled && existingOrder.crop_id) {
        let crops: Crop[] = JSON.parse(localStorage.getItem(MOCK_STORAGE_KEYS.CROPS) || '[]');
        crops = crops.map(c =>
          c.id === existingOrder.crop_id
            ? {
                ...c,
                quantity_kg: Math.round((Number(c.quantity_kg) + Number(existingOrder.quantity_kg)) * 100) / 100,
              }
            : c
        );
        localStorage.setItem(MOCK_STORAGE_KEYS.CROPS, JSON.stringify(crops));
      }
      return;
    }

    if (!supabase) throw new Error('Supabase not connected');

    // Fetch existing order first to avoid duplicate stock restoration and read crop_id + quantity_kg
    const { data: existingOrder, error: fetchOrderError } = await supabase
      .from('orders')
      .select('id, status, crop_id, quantity_kg')
      .eq('id', orderId)
      .single();

    if (fetchOrderError) throw fetchOrderError;

    const wasAlreadyCancelled = existingOrder?.status === 'cancelled';

    const { error } = await supabase.from('orders').update({ status }).eq('id', orderId);
    if (error) throw error;

    // Restore stock when transitioning to cancelled
    if (status === 'cancelled' && !wasAlreadyCancelled && existingOrder?.crop_id) {
      const { data: cropRow, error: cropFetchError } = await supabase
        .from('crops')
        .select('quantity_kg')
        .eq('id', existingOrder.crop_id)
        .single();

      if (!cropFetchError && cropRow) {
        const restoredStock = Math.round((Number(cropRow.quantity_kg) + Number(existingOrder.quantity_kg)) * 100) / 100;
        const { error: restoreError } = await supabase
          .from('crops')
          .update({ quantity_kg: restoredStock })
          .eq('id', existingOrder.crop_id);

        if (restoreError) throw restoreError;
      }
    }
  },

  async uploadCropPhoto(file: File): Promise<string> {
    if (!isSupabaseConfigured && isDemoMode) {
      return new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = (e) => resolve(e.target?.result as string || '');
        reader.readAsDataURL(file);
      });
    }

    if (!supabase) throw new Error('Supabase not connected');
    const fileExt = file.name.split('.').pop();
    const fileName = `${Math.random().toString(36).substring(2)}-${Date.now()}.${fileExt}`;
    const filePath = `${fileName}`;

    const { error: uploadError } = await supabase.storage.from('crop-photos').upload(filePath, file);
    if (uploadError) throw uploadError;

    const { data } = supabase.storage.from('crop-photos').getPublicUrl(filePath);
    return data.publicUrl;
  }
};
