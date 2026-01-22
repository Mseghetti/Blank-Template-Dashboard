'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { Loader2, Mail, Lock, ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { CONFIG } from '@/lib/config';

// Google Icon Component
const GoogleIcon = () => (
  <svg className="w-5 h-5" viewBox="0 0 24 24">
    <path
      fill="#4285F4"
      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
    />
    <path
      fill="#34A853"
      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
    />
    <path
      fill="#FBBC05"
      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
    />
    <path
      fill="#EA4335"
      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
    />
  </svg>
);

// Animated blob component
const AnimatedBlob = ({ className }: { className: string }) => (
  <div className={`absolute rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-blob ${className}`} />
);

export default function LoginPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState('');
  const [mounted, setMounted] = useState(false);
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [resetEmailSent, setResetEmailSent] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);
  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });

  useEffect(() => {
    setMounted(true);
    
    // Check if localStorage is available (important for cross-platform compatibility)
    if (typeof window !== 'undefined') {
      try {
        const test = '__storage_test__';
        localStorage.setItem(test, test);
        localStorage.removeItem(test);
      } catch (e) {
        console.error('localStorage is not available:', e);
        setError('Your browser\'s storage is disabled. Please enable localStorage to use this application.');
      }
    }
  }, []);

  // Handle Google Sign In
  const handleGoogleSignIn = async () => {
    setGoogleLoading(true);
    setError('');

    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
          queryParams: {
            access_type: 'offline',
            prompt: 'consent',
          },
        },
      });

      if (error) {
        setError(error.message);
        setGoogleLoading(false);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to sign in with Google');
      setGoogleLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const { data, error: authError } = await supabase.auth.signInWithPassword({
        email: formData.email.trim(),
        password: formData.password,
      });

      if (authError) {
        if (authError.message.includes('Invalid login credentials')) {
          setError('Invalid email or password');
        } else if (authError.message.includes('Email not confirmed')) {
          setError('Please confirm your email first');
        } else {
          setError(authError.message || 'Failed to sign in');
        }
        return;
      }

      if (!data.user) {
        setError('Failed to sign in');
        return;
      }

      const { data: profile, error: profileError } = await supabase
        .from('users')
        .select('id, organization_id')
        .eq('id', data.user.id)
        .single();

      if (profileError || !profile) {
        setError('Profile incomplete. Contact support.');
        await supabase.auth.signOut();
        return;
      }

      // Ensure session is saved to storage before redirecting
      // This is especially important for cross-platform compatibility
      const { data: { session: currentSession } } = await supabase.auth.getSession();
      
      if (!currentSession) {
        setError('Session not created. Please try again.');
        return;
      }

      // Small delay to ensure localStorage has time to persist (especially on slower systems)
      await new Promise(resolve => setTimeout(resolve, 100));

      // Verify session is still available before redirecting
      const { data: { session: verifySession } } = await supabase.auth.getSession();
      if (!verifySession) {
        setError('Session verification failed. Please try again.');
        return;
      }

      // Use window.location for full page reload so middleware detects the new cookies
      window.location.href = '/dashboard';
    } catch (err: any) {
      setError(err.message || 'An unexpected error occurred');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.email.trim()) {
      setError('Please enter your email address');
      return;
    }

    setResetLoading(true);
    setError('');

    try {
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(formData.email.trim(), {
        redirectTo: `${window.location.origin}/auth/reset-password`,
      });

      if (resetError) {
        setError(resetError.message || 'Failed to send reset email');
        return;
      }

      setResetEmailSent(true);
    } catch (err: any) {
      setError(err.message || 'An unexpected error occurred');
    } finally {
      setResetLoading(false);
    }
  };

  return (
    <div className="min-h-screen relative overflow-hidden bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      {/* Animated background blobs */}
      <div className="absolute inset-0 overflow-hidden">
        <AnimatedBlob className="w-96 h-96 bg-emerald-500 -top-48 -left-48 animation-delay-0" />
        <AnimatedBlob className="w-96 h-96 bg-cyan-500 top-1/2 -right-48 animation-delay-2000" />
        <AnimatedBlob className="w-96 h-96 bg-teal-500 -bottom-48 left-1/3 animation-delay-4000" />
        <AnimatedBlob className="w-72 h-72 bg-emerald-400 top-1/4 right-1/4 animation-delay-3000" />
      </div>

      {/* Noise texture overlay */}
      <div className="absolute inset-0 opacity-[0.015]" style={{
        backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")`,
      }} />

      {/* Main content */}
      <div className="relative z-10 min-h-screen flex items-center justify-center p-4">
        <div 
          className={`w-full max-w-md transform transition-all duration-700 ${
            mounted ? 'translate-y-0 opacity-100' : 'translate-y-8 opacity-0'
          }`}
        >
          {/* Glass card */}
          <div className="relative group">
            {/* Glow effect behind card */}
            <div className="absolute -inset-1 bg-gradient-to-r from-emerald-500 via-cyan-500 to-teal-500 rounded-3xl blur-lg opacity-25 group-hover:opacity-40 transition-opacity duration-500" />
            
            {/* Main glass card */}
            <div className="relative backdrop-blur-2xl bg-white/[0.08] border border-white/[0.15] rounded-3xl p-8 shadow-2xl">
              {/* Inner glow */}
              <div className="absolute inset-0 rounded-3xl bg-gradient-to-br from-white/[0.12] via-transparent to-transparent pointer-events-none" />
              
              {/* Header */}
              <div className="relative text-center mb-8">
                {/* Logo */}
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-emerald-400 to-cyan-500 shadow-lg shadow-emerald-500/25 mb-4">
                  <svg className="w-8 h-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
                  </svg>
                </div>
                
                <h1 className="text-3xl font-bold bg-gradient-to-r from-white via-white to-white/60 bg-clip-text text-transparent">
                  Welcome back
                </h1>
                <p className="text-white/50 mt-2 text-sm">
                  Sign in to {CONFIG.app.name}
                </p>
              </div>

              {/* Google Sign In */}
              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={googleLoading || loading}
                className="relative w-full group/btn mb-6"
              >
                <div className="absolute -inset-0.5 bg-gradient-to-r from-white/20 to-white/10 rounded-xl blur opacity-0 group-hover/btn:opacity-100 transition-opacity" />
                <div className="relative flex items-center justify-center gap-3 px-6 py-3.5 bg-white/[0.08] hover:bg-white/[0.12] border border-white/[0.15] rounded-xl transition-all duration-200">
                  {googleLoading ? (
                    <Loader2 className="w-5 h-5 text-white animate-spin" />
                  ) : (
                    <GoogleIcon />
                  )}
                  <span className="text-white font-medium">
                    {googleLoading ? 'Connecting...' : 'Continue with Google'}
                  </span>
                </div>
              </button>

              {/* Divider */}
              <div className="relative flex items-center gap-4 mb-6">
                <div className="flex-1 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent" />
                <span className="text-white/40 text-xs uppercase tracking-wider font-medium">or</span>
                <div className="flex-1 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent" />
              </div>

              {/* Error message */}
              {error && (
                <div className="mb-6 p-4 rounded-xl bg-red-500/10 border border-red-500/20 backdrop-blur-sm">
                  <p className="text-red-400 text-sm text-center">{error}</p>
                </div>
              )}

              {/* Form */}
              <form onSubmit={handleSubmit} className="space-y-5">
                {/* Email field */}
                <div className="space-y-2">
                  <label className="text-white/70 text-sm font-medium pl-1">Email</label>
                  <div className="relative group/input">
                    <div className="absolute -inset-0.5 bg-gradient-to-r from-emerald-500/50 to-cyan-500/50 rounded-xl blur opacity-0 group-focus-within/input:opacity-100 transition-opacity" />
                    <div className="relative flex items-center">
                      <Mail className="absolute left-4 w-5 h-5 text-white/40" />
                      <input
                        type="email"
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        placeholder="you@example.com"
                        required
                        className="w-full pl-12 pr-4 py-3.5 bg-white/[0.06] hover:bg-white/[0.08] focus:bg-white/[0.1] border border-white/[0.1] focus:border-emerald-500/50 rounded-xl text-white placeholder-white/30 outline-none transition-all duration-200"
                      />
                    </div>
                  </div>
                </div>

                {/* Password field */}
                {!showForgotPassword && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-white/70 text-sm font-medium pl-1">Password</label>
                      <button
                        type="button"
                        onClick={() => setShowForgotPassword(true)}
                        className="text-emerald-400 hover:text-emerald-300 text-xs font-medium transition-colors"
                      >
                        Forgot password?
                      </button>
                    </div>
                    <div className="relative group/input">
                      <div className="absolute -inset-0.5 bg-gradient-to-r from-emerald-500/50 to-cyan-500/50 rounded-xl blur opacity-0 group-focus-within/input:opacity-100 transition-opacity" />
                      <div className="relative flex items-center">
                        <Lock className="absolute left-4 w-5 h-5 text-white/40" />
                        <input
                          type="password"
                          value={formData.password}
                          onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                          placeholder="••••••••"
                          required
                          className="w-full pl-12 pr-4 py-3.5 bg-white/[0.06] hover:bg-white/[0.08] focus:bg-white/[0.1] border border-white/[0.1] focus:border-emerald-500/50 rounded-xl text-white placeholder-white/30 outline-none transition-all duration-200"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* Forgot Password Success Message */}
                {resetEmailSent && (
                  <div className="mb-6 p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 backdrop-blur-sm">
                    <p className="text-emerald-400 text-sm text-center">
                      Password reset email sent! Check your inbox and follow the instructions to reset your password.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setShowForgotPassword(false);
                        setResetEmailSent(false);
                      }}
                      className="mt-3 text-emerald-400 hover:text-emerald-300 text-xs font-medium transition-colors"
                    >
                      Back to login
                    </button>
                  </div>
                )}

                {/* Submit button */}
                {showForgotPassword ? (
                  <div className="space-y-3">
                    <button
                      type="submit"
                      onClick={handleForgotPassword}
                      disabled={resetLoading || !formData.email.trim()}
                      className="relative w-full group/submit mt-2"
                    >
                      <div className="absolute -inset-0.5 bg-gradient-to-r from-emerald-500 to-cyan-500 rounded-xl blur opacity-75 group-hover/submit:opacity-100 transition-opacity" />
                      <div className="relative flex items-center justify-center gap-2 px-6 py-3.5 bg-gradient-to-r from-emerald-500 to-cyan-500 rounded-xl text-white font-semibold shadow-lg shadow-emerald-500/25 transition-transform duration-200 group-hover/submit:scale-[1.02] group-active/submit:scale-[0.98]">
                        {resetLoading ? (
                          <>
                            <Loader2 className="w-5 h-5 animate-spin" />
                            <span>Sending reset email...</span>
                          </>
                        ) : (
                          <>
                            <Mail className="w-5 h-5" />
                            <span>Send Reset Email</span>
                          </>
                        )}
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowForgotPassword(false);
                        setResetEmailSent(false);
                        setError('');
                      }}
                      className="w-full text-white/60 hover:text-white/80 text-sm font-medium transition-colors"
                    >
                      Back to login
                    </button>
                  </div>
                ) : (
                  <button
                    type="submit"
                    disabled={loading || googleLoading}
                    className="relative w-full group/submit mt-2"
                  >
                    <div className="absolute -inset-0.5 bg-gradient-to-r from-emerald-500 to-cyan-500 rounded-xl blur opacity-75 group-hover/submit:opacity-100 transition-opacity" />
                    <div className="relative flex items-center justify-center gap-2 px-6 py-3.5 bg-gradient-to-r from-emerald-500 to-cyan-500 rounded-xl text-white font-semibold shadow-lg shadow-emerald-500/25 transition-transform duration-200 group-hover/submit:scale-[1.02] group-active/submit:scale-[0.98]">
                      {loading ? (
                        <>
                          <Loader2 className="w-5 h-5 animate-spin" />
                          <span>Signing in...</span>
                        </>
                      ) : (
                        <>
                          <span>Sign In</span>
                          <ArrowRight className="w-5 h-5 group-hover/submit:translate-x-1 transition-transform" />
                        </>
                      )}
                    </div>
                  </button>
                )}
              </form>

              {/* Footer */}
              <div className="mt-8 text-center">
                <p className="text-white/40 text-sm">
                  Don&apos;t have an account?{' '}
                  <Link 
                    href="/register" 
                    className="text-emerald-400 hover:text-emerald-300 font-medium transition-colors"
                  >
                    Create one
                  </Link>
                </p>
              </div>
            </div>
          </div>

          {/* Bottom branding */}
          <div className="mt-8 text-center">
            <p className="text-white/20 text-xs">
              {CONFIG.company.name} • {CONFIG.app.name}
            </p>
          </div>
        </div>
      </div>

      {/* CSS for animations */}
      <style jsx>{`
        @keyframes blob {
          0%, 100% {
            transform: translate(0, 0) scale(1);
          }
          25% {
            transform: translate(20px, -30px) scale(1.1);
          }
          50% {
            transform: translate(-20px, 20px) scale(0.9);
          }
          75% {
            transform: translate(30px, 10px) scale(1.05);
          }
        }
        .animate-blob {
          animation: blob 12s infinite ease-in-out;
        }
        .animation-delay-2000 {
          animation-delay: 2s;
        }
        .animation-delay-3000 {
          animation-delay: 3s;
        }
        .animation-delay-4000 {
          animation-delay: 4s;
        }
      `}</style>
    </div>
  );
}
