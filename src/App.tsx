import { useState, useEffect } from 'react';
import { Profile } from './types';
import { isSupabaseConfigured } from './lib/supabase';
import { SetupScreen } from './components/SetupScreen';
import { AuthScreen } from './components/AuthScreen';
import { Navbar } from './components/Navbar';
import { AddCropForm } from './components/farmer/AddCropForm';
import { ManageCrops } from './components/farmer/ManageCrops';
import { FarmerOrders } from './components/farmer/FarmerOrders';
import { BuyerMarketplace } from './components/buyer/BuyerMarketplace';
import { MyOrders } from './components/buyer/MyOrders';

export default function App() {
  const [profile, setProfile] = useState<Profile | null>(() => {
    const saved = localStorage.getItem('krishi_mock_current_user');
    return saved ? JSON.parse(saved) : null;
  });

  const [hasConfigured, setHasConfigured] = useState<boolean>(() => {
    return isSupabaseConfigured || localStorage.getItem('krishi_demo_mode') === 'true';
  });

  const [activeTab, setActiveTab] = useState<string>(() => {
    const savedProfile = localStorage.getItem('krishi_mock_current_user');
    if (savedProfile) {
      const p: Profile = JSON.parse(savedProfile);
      return p.role === 'farmer' ? 'crops' : 'marketplace';
    }
    return 'marketplace';
  });

  const [cropsRefreshKey, setCropsRefreshKey] = useState(0);
  const triggerCropsRefresh = () => setCropsRefreshKey(k => k + 1);

  useEffect(() => {
    if (profile) {
      setActiveTab(profile.role === 'farmer' ? 'crops' : 'marketplace');
    }
  }, [profile?.role]);

  const handleStartDemo = () => {
    localStorage.setItem('krishi_demo_mode', 'true');
    setHasConfigured(true);
  };

  const handleSaveCredentials = (url: string, key: string) => {
    localStorage.setItem('krishi_supabase_url', url);
    localStorage.setItem('krishi_supabase_key', key);
    window.location.reload();
  };

  const handleLogout = () => {
    localStorage.removeItem('krishi_mock_current_user');
    setProfile(null);
  };

  if (!hasConfigured) {
    return (
      <SetupScreen
        onStartDemo={handleStartDemo}
        onSaveCredentials={handleSaveCredentials}
      />
    );
  }

  if (!profile) {
    return (
      <AuthScreen
        onLoginSuccess={(p) => {
          setProfile(p);
          localStorage.setItem('krishi_mock_current_user', JSON.stringify(p));
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans">
      <Navbar
        profile={profile}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onLogout={handleLogout}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-24 md:pb-8">
        {profile.role === 'farmer' ? (
          <>
            {activeTab === 'crops' && <ManageCrops profile={profile} refreshKey={cropsRefreshKey} />}
            {activeTab === 'add' && (
              <AddCropForm
                profile={profile}
                onCropAdded={() => {
                  triggerCropsRefresh();
                  setActiveTab('crops');
                }}
              />
            )}
            {activeTab === 'orders' && (
              <FarmerOrders
                profile={profile}
                onOrderUpdated={triggerCropsRefresh}
              />
            )}
          </>
        ) : (
          <>
            {activeTab === 'marketplace' && (
              <BuyerMarketplace
                profile={profile}
                refreshKey={cropsRefreshKey}
                onOrderPlaced={() => {
                  triggerCropsRefresh();
                  setActiveTab('my-orders');
                }}
              />
            )}
            {activeTab === 'my-orders' && (
              <MyOrders
                profile={profile}
                onOrderCancelled={triggerCropsRefresh}
              />
            )}
          </>
        )}
      </main>

      <footer className="bg-white border-t border-slate-200 py-6 text-center text-xs text-slate-500">
        Local Farmer Market Information System (KrishiMarket) &copy; {new Date().getFullYear()} — Direct Farm-to-Consumer Platform
      </footer>
    </div>
  );
}
