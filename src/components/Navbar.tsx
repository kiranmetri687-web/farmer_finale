import { Profile } from '../types';
import { isSupabaseConfigured } from '../lib/supabase';
import { Sprout, LogOut, MapPin, User, ShoppingBag, PlusCircle, ListOrdered } from 'lucide-react';

interface NavbarProps {
  profile: Profile;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onLogout: () => void;
}

export function Navbar({ profile, activeTab, setActiveTab, onLogout }: NavbarProps) {
  const isFarmer = profile.role === 'farmer';

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-slate-200 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand wordmark */}
        <div className="flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer" onClick={() => setActiveTab(isFarmer ? 'crops' : 'marketplace')}>
          <div className="w-9 h-9 bg-emerald-600 text-white rounded-xl flex items-center justify-center shadow-sm">
            <Sprout className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-lg font-bold text-slate-900 tracking-tight">KrishiMarket</span>
              <span className="hidden sm:inline-flex items-center gap-1.5 text-[11px] font-medium px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                <span className={`w-2 h-2 rounded-full ${isSupabaseConfigured ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'}`} />
                {isSupabaseConfigured ? 'Connected to Live Supabase' : 'Offline Demo Mode'}
              </span>
            </div>
            <div className="text-[10px] text-slate-500 font-medium capitalize">
              {isFarmer ? 'Farmer Portal' : 'Buyer Portal'}
            </div>
          </div>
        </div>

        {/* Zone 2: Navigation Links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
          {isFarmer ? (
            <>
              <button
                onClick={() => setActiveTab('crops')}
                className={`transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                  activeTab === 'crops' ? 'text-emerald-700 font-semibold' : 'hover:text-slate-900'
                }`}
              >
                <ListOrdered className="w-4 h-4" />
                Manage Crops
              </button>
              <button
                onClick={() => setActiveTab('add')}
                className={`transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                  activeTab === 'add' ? 'text-emerald-700 font-semibold' : 'hover:text-slate-900'
                }`}
              >
                <PlusCircle className="w-4 h-4" />
                Add New Crop
              </button>
              <button
                onClick={() => setActiveTab('orders')}
                className={`transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                  activeTab === 'orders' ? 'text-emerald-700 font-semibold' : 'hover:text-slate-900'
                }`}
              >
                <ShoppingBag className="w-4 h-4" />
                Incoming Orders
              </button>
            </>
          ) : (
            <>
              <button
                onClick={() => setActiveTab('marketplace')}
                className={`transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                  activeTab === 'marketplace' ? 'text-emerald-700 font-semibold' : 'hover:text-slate-900'
                }`}
              >
                <Sprout className="w-4 h-4" />
                Marketplace
              </button>
              <button
                onClick={() => setActiveTab('my-orders')}
                className={`transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                  activeTab === 'my-orders' ? 'text-emerald-700 font-semibold' : 'hover:text-slate-900'
                }`}
              >
                <ShoppingBag className="w-4 h-4" />
                My Orders
              </button>
            </>
          )}
        </nav>

        {/* Zone 3: User Info & Primary Action */}
        <div className="flex items-center gap-3 shrink-0">
          <div className="hidden lg:flex items-center gap-1.5 text-xs text-slate-500 bg-slate-100 px-3 py-1.5 rounded-lg">
            <MapPin className="w-3.5 h-3.5 text-emerald-600" />
            <span className="truncate max-w-[140px]">{profile.village}, {profile.pincode}</span>
          </div>

          <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
            <div className="w-8 h-8 bg-slate-200 text-slate-700 rounded-full flex items-center justify-center font-bold text-xs">
              <User className="w-4 h-4" />
            </div>
            <div className="hidden sm:block text-left">
              <div className="text-xs font-bold text-slate-900 truncate max-w-[100px]">{profile.full_name}</div>
              <div className="text-[10px] text-slate-500 capitalize">{profile.role}</div>
            </div>
          </div>

          <button
            onClick={onLogout}
            title="Sign Out"
            className="p-2 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
}
