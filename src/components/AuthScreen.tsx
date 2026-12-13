import { useState, useEffect } from 'react';
import { UserRole, Profile } from '../types';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { Sprout, Lock, Mail, User, Phone, MapPin, Building, Globe, Hash, ArrowLeft, CheckCircle, AlertCircle } from 'lucide-react';

interface AuthScreenProps {
  onLoginSuccess: (profile: Profile) => void;
}

type AuthMode = 'login' | 'register' | 'forgot' | 'update_password';

export function AuthScreen({ onLoginSuccess }: AuthScreenProps) {
  const [mode, setMode] = useState<AuthMode>('login');
  const [role, setRole] = useState<UserRole>('buyer');
  
  // Form fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [village, setVillage] = useState('');
  const [district, setDistrict] = useState('');
  const [state, setState] = useState('');
  const [pincode, setPincode] = useState('');
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Detect Supabase recovery token in URL hash (#access_token=...&type=recovery) or query (?code=...) or auth event
  useEffect(() => {
    const checkRecoveryState = () => {
      const hash = window.location.hash;
      const search = window.location.search;
      if (
        hash.includes('type=recovery') ||
        hash.includes('access_token') ||
        search.includes('code=') ||
        search.includes('type=recovery')
      ) {
        setMode('update_password');
      }
    };

    checkRecoveryState();

    if (supabase) {
      const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
        if (event === 'PASSWORD_RECOVERY') {
          setMode('update_password');
        }
      });

      return () => {
        subscription.unsubscribe();
      };
    }
  }, []);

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

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setLoading(true);

    try {
      if (!isSupabaseConfigured || !supabase) {
        throw new Error('Password reset requires live Supabase connection.');
      }

      const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: window.location.origin,
      });

      if (resetError) throw resetError;
      setSuccessMsg('Password reset link sent! Please check your email inbox.');
    } catch (err: any) {
      setError(err.message || 'Failed to send password reset email.');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (newPassword.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('New passwords do not match.');
      return;
    }

    setLoading(true);

    try {
      if (!isSupabaseConfigured || !supabase) {
        throw new Error('Password update requires live Supabase connection.');
      }

      const { error: updateError } = await supabase.auth.updateUser({
        password: newPassword
      });

      if (updateError) throw updateError;
      
      setSuccessMsg('Password updated successfully! Redirecting to Sign In...');
      setTimeout(() => {
        // Clean URL hash/params
        window.history.replaceState({}, document.title, window.location.pathname);
        setMode('login');
        setNewPassword('');
        setConfirmPassword('');
        setSuccessMsg('');
      }, 2500);
    } catch (err: any) {
      setError(err.message || 'Failed to update password.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setLoading(true);

    try {
      if (!isSupabaseConfigured || !supabase) {
        // Mock Mode Auth
        const profiles: Profile[] = JSON.parse(localStorage.getItem('krishi_mock_profiles') || '[]');
        if (mode === 'register') {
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
          if (email.trim()) {
            localStorage.setItem(`krishi_mock_email_${newProfile.id}`, email.trim());
          }
          onLoginSuccess(newProfile);
        } else {
          let profile = profiles.find(p => p.full_name.toLowerCase().includes(email.toLowerCase()) || p.role === role);
          if (!profile) {
            profile = profiles[0];
          }
          if (profile) {
            localStorage.setItem('krishi_mock_current_user', JSON.stringify(profile));
            if (email.trim() && !localStorage.getItem(`krishi_mock_email_${profile.id}`)) {
              localStorage.setItem(`krishi_mock_email_${profile.id}`, email.trim());
            }
            onLoginSuccess(profile);
          } else {
            throw new Error('User not found in demo storage. Please register.');
          }
        }
      } else {
        // Real Supabase Auth
        if (mode === 'register') {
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
            {mode === 'register' ? 'Create Account' : mode === 'forgot' ? 'Reset Password' : mode === 'update_password' ? 'Set New Password' : 'Welcome Back'}
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Local Farmer Market Information System
          </p>
        </div>

        {/* Quick Demo Switcher (only on login/register) */}
        {(mode === 'login' || mode === 'register') && (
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
        )}

        {(mode === 'login' || mode === 'register') && (
          <div className="relative flex py-2 items-center mb-4">
            <div className="flex-grow border-t border-slate-200"></div>
            <span className="flex-shrink mx-4 text-xs text-slate-400 uppercase font-medium">Or enter credentials</span>
            <div className="flex-grow border-t border-slate-200"></div>
          </div>
        )}

        {error && (
          <div className="mb-4 p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-lg flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {successMsg && (
          <div className="mb-4 p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-lg flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Forgot Password View */}
        {mode === 'forgot' && (
          <form onSubmit={handleForgotPassword} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Enter your account email</label>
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

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm rounded-xl transition-colors shadow-md shadow-emerald-600/20 disabled:opacity-50"
            >
              {loading ? 'Sending Link...' : 'Send Password Reset Link'}
            </button>

            <button
              type="button"
              onClick={() => { setMode('login'); setError(''); setSuccessMsg(''); }}
              className="w-full text-xs text-slate-600 hover:text-emerald-700 font-medium flex items-center justify-center gap-1 mt-3"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Sign In
            </button>
          </form>
        )}

        {/* Set New Password View (Recovery Link Handled) */}
        {mode === 'update_password' && (
          <form onSubmit={handleUpdatePassword} className="space-y-4">
            <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 text-emerald-900 text-xs mb-3">
              Please enter your new secure password below.
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">New Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                <input
                  type="password"
                  placeholder="At least 6 characters"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Confirm New Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                <input
                  type="password"
                  placeholder="Confirm new password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm rounded-xl transition-colors shadow-md shadow-emerald-600/20 disabled:opacity-50"
            >
              {loading ? 'Saving Password...' : 'Save New Password'}
            </button>

            <button
              type="button"
              onClick={() => { setMode('login'); setError(''); setSuccessMsg(''); }}
              className="w-full text-xs text-slate-600 hover:text-emerald-700 font-medium flex items-center justify-center gap-1 mt-3"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Sign In
            </button>
          </form>
        )}

        {/* Login & Register View */}
        {(mode === 'login' || mode === 'register') && (
          <form onSubmit={handleSubmit} className="space-y-4">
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

            {mode === 'register' && (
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
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-medium text-slate-700">Password</label>
                {mode === 'login' && (
                  <button
                    type="button"
                    onClick={() => { setMode('forgot'); setError(''); setSuccessMsg(''); }}
                    className="text-xs text-emerald-700 hover:underline font-medium"
                  >
                    Forgot Password?
                  </button>
                )}
              </div>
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

            {mode === 'register' && (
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
              {loading ? 'Please wait...' : mode === 'register' ? 'Register & Continue' : 'Sign In'}
            </button>
          </form>
        )}

        {(mode === 'login' || mode === 'register') && (
          <div className="text-center mt-6">
            <button
              type="button"
              onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); setSuccessMsg(''); }}
              className="text-xs text-emerald-700 hover:underline font-medium"
            >
              {mode === 'login' ? "Don't have an account? Register" : 'Already have an account? Sign in'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
