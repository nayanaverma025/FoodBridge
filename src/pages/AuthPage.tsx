import React, { useState } from 'react';
import { ArrowLeft, Chrome, Mail, ShieldCheck, Users } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';

import type { UserRole } from '../types';

interface AuthPageProps {
  onBackToLanding: () => void;
  onAuthenticated: (roleOverride?: UserRole) => void;
}

export const AuthPage: React.FC<AuthPageProps> = ({ onBackToLanding, onAuthenticated }) => {
  const { signInWithGoogle, loginWithEmail, registerWithEmail, enterDemoMode } = useAuth();
  const { showToast } = useToast();

  const [tab, setTab] = useState<'login' | 'register'>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleGoogle = async () => {
    setErrorMsg('');
    setSubmitting(true);
    try {
      await signInWithGoogle();
      showToast('Signed in with Google.', 'success');
      onAuthenticated();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google Sign-In failed.';
      setErrorMsg(msg);
      showToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!email.trim() || !password) {
      setErrorMsg('Please enter your email and password.');
      return;
    }
    if (tab === 'register' && !fullName.trim()) {
      setErrorMsg('Please enter your full name.');
      return;
    }
    setSubmitting(true);
    try {
      if (tab === 'login') {
        await loginWithEmail(email, password);
        showToast('Signed in successfully.', 'success');
      } else {
        await registerWithEmail(email, password, fullName);
        showToast('Account created! Complete role selection next.', 'success');
      }
      onAuthenticated();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Authentication failed.';
      setErrorMsg(
        msg.includes('operation-not-allowed')
          ? 'Email/Password sign-in is not enabled in Firebase Console. Use Google Sign-In or Interactive Demo Mode below.'
          : msg
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAF8] text-[#1F2937] flex flex-col justify-center py-10 px-4">
      <div className="max-w-4xl w-full mx-auto">
        <button
          onClick={onBackToLanding}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#166534] mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to FoodBridge Home</span>
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Firebase Auth Card */}
          <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm">
            <div className="mb-6">
              <div className="font-display text-xl font-bold text-[#166534]">FoodBridge</div>
              <h1 className="font-display text-2xl font-bold text-[#1F2937] mt-1">
                {tab === 'login' ? 'Sign in to your account' : 'Create your FoodBridge account'}
              </h1>
              <p className="text-sm text-slate-600 mt-1">
                Connect with verified Firebase Authentication or explore Interactive Demo Mode.
              </p>
            </div>

            <button
              onClick={handleGoogle}
              disabled={submitting}
              className="w-full flex items-center justify-center gap-2.5 px-4 py-2.5 rounded-lg bg-[#166534] hover:bg-[#14532d] text-white text-sm font-semibold transition-colors disabled:opacity-50"
            >
              <Chrome className="w-4 h-4 text-[#FACC15]" />
              <span>Continue with Google (Recommended)</span>
            </button>

            <div className="my-5 flex items-center gap-3 text-xs text-slate-400">
              <div className="flex-1 h-px bg-slate-200" />
              <span>or use email</span>
              <div className="flex-1 h-px bg-slate-200" />
            </div>

            <div className="flex items-center gap-1 p-1 bg-[#F8FAF8] rounded-lg border border-slate-200 mb-5">
              <button
                type="button"
                onClick={() => {
                  setTab('login');
                  setErrorMsg('');
                }}
                className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                  tab === 'login' ? 'bg-white text-[#166534] shadow-sm' : 'text-slate-600'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setTab('register');
                  setErrorMsg('');
                }}
                className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                  tab === 'register' ? 'bg-white text-[#166534] shadow-sm' : 'text-slate-600'
                }`}
              >
                Register
              </button>
            </div>

            {errorMsg && (
              <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleEmailSubmit} className="space-y-4">
              {tab === 'register' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Alex Rivera"
                    className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#10B981]"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="partner@organisation.org"
                  className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#10B981]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Password</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#10B981]"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 hover:border-[#166534] bg-white text-[#1F2937] text-sm font-semibold transition-colors disabled:opacity-50"
              >
                <Mail className="w-4 h-4 text-[#166534]" />
                <span>{tab === 'login' ? 'Sign In with Email' : 'Create Account'}</span>
              </button>
            </form>
          </div>

          {/* Interactive Demo Sandbox Launcher */}
          <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#166534] mb-2">
                <Users className="w-4 h-4" />
                <span>Hackathon Live Walkthrough</span>
              </div>
              <h2 className="font-display text-xl font-bold text-[#1F2937]">
                Interactive Demo Mode (Sample Accounts)
              </h2>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                Test the full 12-step Donor → Smart Matching → NGO Request → Volunteer Delivery →
                Impact Analytics workflow immediately with pre-configured sample personas.
              </p>

              <div className="mt-5 space-y-2.5">
                <button
                  onClick={() => {
                    enterDemoMode('donor');
                    onAuthenticated('donor');
                  }}
                  className="w-full text-left p-3.5 rounded-xl border border-slate-200 hover:border-[#166534] hover:bg-[#F8FAF8] transition-colors"
                >
                  <div className="text-sm font-bold text-[#1F2937]">
                    Food Donor — Harbor Grand Hotel
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    Upload food photos, run Gemini AI recognition, accept NGO requests
                  </div>
                </button>

                <button
                  onClick={() => {
                    enterDemoMode('ngo');
                    onAuthenticated('ngo');
                  }}
                  className="w-full text-left p-3.5 rounded-xl border border-slate-200 hover:border-[#10B981] hover:bg-[#F8FAF8] transition-colors"
                >
                  <div className="text-sm font-bold text-[#1F2937]">
                    NGO Charity — Mission Community Table
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    Browse surplus feed, run Smart Matching, submit pickup requests
                  </div>
                </button>

                <button
                  onClick={() => {
                    enterDemoMode('volunteer');
                    onAuthenticated('volunteer');
                  }}
                  className="w-full text-left p-3.5 rounded-xl border border-slate-200 hover:border-[#FACC15] hover:bg-[#F8FAF8] transition-colors"
                >
                  <div className="text-sm font-bold text-[#1F2937]">
                    Volunteer Courier — Priya Nair
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    Claim pickup tasks, navigate Leaflet routes, confirm delivery
                  </div>
                </button>

                <button
                  onClick={() => {
                    enterDemoMode('admin');
                    onAuthenticated('admin');
                  }}
                  className="w-full text-left p-3.5 rounded-xl border border-slate-200 hover:border-slate-400 hover:bg-[#F8FAF8] transition-colors"
                >
                  <div className="text-sm font-bold text-[#1F2937] flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-[#166534]" />
                    <span>Platform Coordinator (Demo Admin)</span>
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    Audit all donations, organisations, and impact analytics
                  </div>
                </button>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-100 text-xs text-slate-500">
              Sample mode interactions are clearly tagged as Sample Data and do not impersonate live
              verified organisations.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
