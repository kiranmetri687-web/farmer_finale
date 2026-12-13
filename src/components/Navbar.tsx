import { Profile } from '../types';
import { isSupabaseConfigured } from '../lib/supabase';
import { Sprout, LogOut, MapPin, User, ShoppingBag, PlusCircle, ListOrdered } from 'lucide-react';

interface NavbarProps {
  profile: Profile;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onLogout: () => void;
  onOpenProfile: () => void;
}

export function Navbar({ profile, activeTab, setActiveTab, onLogout, onOpenProfile }: NavbarProps) {
  const isFarmer = profile.role === 'farmer';

  return (
    <>
      <header className="sticky top-0 z-40 bg-white border-b border-slate-200 shadow-xs">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2 sm:gap-8">
          {/* Zone 1: Brand wordmark & compact status */}
          <div className="flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer" onClick={() => setActiveTab(isFarmer ? 'crops' : 'marketplace')}>
            <div className="w-9 h-9 bg-emerald-600 text-white rounded-xl flex items-center justify-center shadow-sm shrink-0">
              <Sprout className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-base sm:text-lg font-bold text-slate-900 tracking-tight">KrishiMarket</span>
                <span className="inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                  <span className={`w-2 h-2 rounded-full shrink-0 ${isSupabaseConfigured ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'}`} />
                  <span className="hidden xs:inline">{isSupabaseConfigured ? 'Live Supabase' : 'Offline'}</span>
                </span>
              </div>
              <div className="text-[10px] text-slate-500 font-medium capitalize">
                {isFarmer ? 'Farmer Portal' : 'Buyer Portal'}
              </div>
            </div>
          </div>

          {/* Zone 2: Desktop Navigation Links */}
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
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <div className="hidden lg:flex items-center gap-1.5 text-xs text-slate-500 bg-slate-100 px-3 py-1.5 rounded-lg">
              <MapPin className="w-3.5 h-3.5 text-emerald-600" />
              <span className="truncate max-w-[120px]">{profile.village}, {profile.pincode}</span>
            </div>

            <div className="pl-1 sm:pl-2 border-l border-slate-200">
              <button
                type="button"
                onClick={onOpenProfile}
                title="My Profile / Edit Details"
                aria-label="My Profile / Edit Details"
                className="flex items-center gap-1.5 px-1.5 py-1 rounded-xl hover:bg-emerald-50 transition-colors cursor-pointer"
              >
                <div className="w-7 h-7 sm:w-8 sm:h-8 bg-emerald-100 text-emerald-800 rounded-full flex items-center justify-center font-bold text-xs shrink-0">
                  <User className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                </div>
                <div className="hidden sm:block text-left">
                  <div className="text-xs font-bold text-slate-900 truncate max-w-[90px]">{profile.full_name}</div>
                  <div className="text-[10px] text-slate-500 capitalize">{profile.role}</div>
                </div>
              </button>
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

      {/* Mobile Fixed Bottom Navigation Bar (< 768px) */}
      <nav aria-label="Mobile Navigation" className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-white border-t border-slate-200 shadow-xl px-2 py-2 flex justify-around items-center">
        {isFarmer ? (
          <>
            <button
              onClick={() => setActiveTab('crops')}
              className={`flex flex-col items-center gap-1 py-1 px-3 rounded-xl transition-colors ${
                activeTab === 'crops' ? 'text-emerald-700 font-bold bg-emerald-50' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ListOrdered className="w-5 h-5" />
              <span className="text-[10px]">Crops</span>
            </button>
            <button
              onClick={() => setActiveTab('add')}
              className={`flex flex-col items-center gap-1 py-1 px-3 rounded-xl transition-colors ${
                activeTab === 'add' ? 'text-emerald-700 font-bold bg-emerald-50' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <PlusCircle className="w-5 h-5" />
              <span className="text-[10px]">Add Crop</span>
            </button>
            <button
              onClick={() => setActiveTab('orders')}
              className={`flex flex-col items-center gap-1 py-1 px-3 rounded-xl transition-colors ${
                activeTab === 'orders' ? 'text-emerald-700 font-bold bg-emerald-50' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ShoppingBag className="w-5 h-5" />
              <span className="text-[10px]">Orders</span>
            </button>
          </>
        ) : (
          <>
            <button
              onClick={() => setActiveTab('marketplace')}
              className={`flex flex-col items-center gap-1 py-1 px-6 rounded-xl transition-colors ${
                activeTab === 'marketplace' ? 'text-emerald-700 font-bold bg-emerald-50' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Sprout className="w-5 h-5" />
              <span className="text-[10px]">Marketplace</span>
            </button>
            <button
              onClick={() => setActiveTab('my-orders')}
              className={`flex flex-col items-center gap-1 py-1 px-6 rounded-xl transition-colors ${
                activeTab === 'my-orders' ? 'text-emerald-700 font-bold bg-emerald-50' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ShoppingBag className="w-5 h-5" />
              <span className="text-[10px]">My Orders</span>
            </button>
          </>
        )}
      </nav>
    </>
  );
}
