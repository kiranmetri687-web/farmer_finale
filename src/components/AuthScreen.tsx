import { useState } from 'react';
import { UserRole, Profile } from '../types';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { Sprout, Lock, Mail, User, Phone, MapPin, Building, Globe, Hash } from 'lucide-react';

interface AuthScreenProps {
  onLoginSuccess: (profile: Profile) => void;
}

export function AuthScreen({ onLoginSuccess }: AuthScreenProps) {
  const [isRegister, setIsRegister] = useState(false);
  const [role, setRole] = useState<UserRole>('buyer');
  
  // Form fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [village, setVillage] = useState('');
  const [district, setDistrict] = useState('');
  const [state, setState] = useState('');
  const [pincode, setPincode] = useState('');
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Quick demo selectors
  const handleQuickDemoLogin = (demoRole: UserRole) => {
    const mockProfiles: Profile[] = JSON.parse(localStorage.getItem('krishi_mock_profiles') || '[]');
    let profile = mockProfiles.find(p => p.role === demoRole);
    if (!profile) {
      profile = {
        id: 'demo-' + demoRole + '-' + Date.now(),
        full_name: demoRole === 'farmer' ? 'Kisan Bhai (Farmer)' : 'Nagrik Consumer (Buyer)',
        role: demoRole,
        phone: '9898989898',
        village: 'Kisanpur',
        district: 'Anand',
        state: 'Gujarat',
        pincode: '388001'
      };
      mockProfiles.push(profile);
      localStorage.setItem('krishi_mock_profiles', JSON.stringify(mockProfiles));
    }
    localStorage.setItem('krishi_mock_current_user', JSON.stringify(profile));
    onLoginSuccess(profile);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (!isSupabaseConfigured || !supabase) {
        // Mock Mode Auth
        const profiles: Profile[] = JSON.parse(localStorage.getItem('krishi_mock_profiles') || '[]');
        if (isRegister) {
          const newProfile: Profile = {
            id: 'u-' + Math.random().toString(36).substr(2, 9),
            full_name: fullName,
            role,
            phone,
            village,
            district,
            state,
            pincode
          };
          profiles.push(newProfile);
          localStorage.setItem('krishi_mock_profiles', JSON.stringify(profiles));
          localStorage.setItem('krishi_mock_current_user', JSON.stringify(newProfile));
          onLoginSuccess(newProfile);
        } else {
          // Login mock: match by email prefix or pick first of role
          let profile = profiles.find(p => p.full_name.toLowerCase().includes(email.toLowerCase()) || p.role === role);
          if (!profile) {
            profile = profiles[0];
          }
          if (profile) {
            localStorage.setItem('krishi_mock_current_user', JSON.stringify(profile));
            onLoginSuccess(profile);
          } else {
            throw new Error('User not found in demo storage. Please register.');
          }
        }
      } else {
        // Real Supabase Auth
        if (isRegister) {
          const { data: authData, error: authError } = await supabase.auth.signUp({
            email,
            password,
          });
          if (authError) throw authError;
          if (!authData.user) throw new Error('Registration failed');

          const profileData: Profile = {
            id: authData.user.id,
            full_name: fullName,
            role,
            phone,
            village,
            district,
            state,
            pincode
          };

          const { error: profileError } = await supabase.from('profiles').insert([profileData]);
          if (profileError) throw profileError;

          onLoginSuccess(profileData);
        } else {
          const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
            email,
            password
          });
          if (authError) throw authError;
          if (!authData.user) throw new Error('Login failed');

          const { data: profileData, error: profileError } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', authData.user.id)
            .single();

          if (profileError || !profileData) throw new Error('Profile not found for user');

          onLoginSuccess(profileData);
        }
      }
    } catch (err: any) {
      setError(err.message || 'Authentication error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 py-12">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-xl border border-slate-200 p-8">
        <div className="text-center mb-6">
          <div className="w-14 h-14 bg-emerald-600 text-white rounded-2xl mx-auto flex items-center justify-center shadow-md mb-3">
            <Sprout className="w-7 h-7" />
          </div>
          <h2 className="text-xl font-bold text-slate-900">
            {isRegister ? 'Create Account' : 'Welcome Back'}
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Local Farmer Market Information System
          </p>
        </div>

        {/* Quick Demo Switcher */}
        <div className="mb-6 p-3 bg-emerald-50/80 rounded-xl border border-emerald-200 text-center">
          <div className="text-xs font-semibold text-emerald-900 mb-2">Instant Demo Login:</div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => handleQuickDemoLogin('farmer')}
              className="flex-1 py-1.5 px-3 bg-white hover:bg-emerald-100 text-emerald-800 text-xs font-medium rounded-lg border border-emerald-300 transition-colors shadow-sm cursor-pointer"
            >
              👨‍🌾 Quick Farmer
            </button>
            <button
              type="button"
              onClick={() => handleQuickDemoLogin('buyer')}
              className="flex-1 py-1.5 px-3 bg-white hover:bg-emerald-100 text-emerald-800 text-xs font-medium rounded-lg border border-emerald-300 transition-colors shadow-sm cursor-pointer"
            >
              🛒 Quick Buyer
            </button>
          </div>
        </div>

        <div className="relative flex py-2 items-center mb-4">
          <div className="flex-grow border-t border-slate-200"></div>
          <span className="flex-shrink mx-4 text-xs text-slate-400 uppercase font-medium">Or enter credentials</span>
          <div className="flex-grow border-t border-slate-200"></div>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-lg">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Role selector */}
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">Select Your Role</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setRole('buyer')}
                className={`py-2.5 px-3 rounded-xl text-xs font-semibold border transition-all flex items-center justify-center gap-2 cursor-pointer ${
                  role === 'buyer'
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                }`}
              >
                🛒 Buyer (User)
              </button>
              <button
                type="button"
                onClick={() => setRole('farmer')}
                className={`py-2.5 px-3 rounded-xl text-xs font-semibold border transition-all flex items-center justify-center gap-2 cursor-pointer ${
                  role === 'farmer'
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                }`}
              >
                🌾 Farmer
              </button>
            </div>
          </div>

          {isRegister && (
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Full Name</label>
              <div className="relative">
                <User className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Ramesh Patel"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  required
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Email Address</label>
            <div className="relative">
              <Mail className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
              <input
                type="email"
                placeholder="name@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Password</label>
            <div className="relative">
              <Lock className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
              <input
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                required
              />
            </div>
          </div>

          {isRegister && (
            <>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Phone Number</label>
                <div className="relative">
                  <Phone className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                  <input
                    type="tel"
                    placeholder="9876543210"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Village Name</label>
                  <div className="relative">
                    <MapPin className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Rampur"
                      value={village}
                      onChange={(e) => setVillage(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                      required
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">District</label>
                  <div className="relative">
                    <Building className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Anand"
                      value={district}
                      onChange={(e) => setDistrict(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                      required
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">State</label>
                  <div className="relative">
                    <Globe className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Gujarat"
                      value={state}
                      onChange={(e) => setState(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                      required
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">PIN Code</label>
                  <div className="relative">
                    <Hash className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                    <input
                      type="text"
                      placeholder="388001"
                      value={pincode}
                      onChange={(e) => setPincode(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                      required
                    />
                  </div>
                </div>
              </div>
            </>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm rounded-xl transition-colors shadow-md shadow-emerald-600/20 disabled:opacity-50"
          >
            {loading ? 'Please wait...' : isRegister ? 'Register & Continue' : 'Sign In'}
          </button>
        </form>

        <div className="text-center mt-6">
          <button
            type="button"
            onClick={() => setIsRegister(!isRegister)}
            className="text-xs text-emerald-700 hover:underline font-medium"
          >
            {isRegister ? 'Already have an account? Sign in' : "Don't have an account? Register"}
          </button>
        </div>
      </div>
    </div>
  );
}
