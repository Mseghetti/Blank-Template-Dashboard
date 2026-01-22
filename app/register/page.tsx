'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { Loader2, Mail, Lock, User, ArrowRight, CheckCircle } from 'lucide-react';
import Link from 'next/link';
import { z } from 'zod';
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

// Validation schema
const registerSchema = z.object({
  fullName: z
    .string()
    .min(2, 'Full name must be at least 2 characters')
    .max(100, 'Full name must be less than 100 characters'),
  email: z.string().email('Please enter a valid email address').toLowerCase(),
  password: z
    .string()
    .min(6, 'Password must be at least 6 characters')
    .max(100, 'Password must be less than 100 characters'),
});

type RegisterFormData = z.infer<typeof registerSchema>;

export default function RegisterPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [mounted, setMounted] = useState(false);
  const [formData, setFormData] = useState<RegisterFormData>({
    email: '',
    password: '',
    fullName: '',
  });

  useEffect(() => {
    setMounted(true);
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
    setFieldErrors({});

    // Client-side validation
    const validationResult = registerSchema.safeParse(formData);
    if (!validationResult.success) {
      const errors: Record<string, string> = {};
      validationResult.error.errors.forEach((err) => {
        if (err.path[0]) {
          errors[err.path[0].toString()] = err.message;
        }
      });
      setFieldErrors(errors);
      setLoading(false);
      return;
    }

    const validatedData = validationResult.data;
    let authUserId: string | null = null;
    let orgId: string | null = null;

    try {
      // Step 1: Create auth user
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: validatedData.email,
        password: validatedData.password,
      });

      if (authError) {
        if (authError.message.includes('already registered') || authError.message.includes('already exists')) {
          setFieldErrors({ email: 'An account with this email already exists' });
          setLoading(false);
          return;
        }
        if (authError.message.includes('password')) {
          setFieldErrors({ password: 'Password does not meet requirements' });
          setLoading(false);
          return;
        }
        throw new Error(authError.message);
      }

      if (!authData.user) {
        throw new Error('Failed to create user account');
      }

      authUserId = authData.user.id;

      let session = authData.session;
      if (!session) {
        await new Promise(resolve => setTimeout(resolve, 500));
        const { data: { session: newSession } } = await supabase.auth.getSession();
        session = newSession;
      }

      if (!session) {
        throw new Error('Account created. Please check your email to confirm, then sign in.');
      }

      // Step 2: Get the existing organization
      const { data: existingOrg, error: orgFetchError } = await supabase
        .from('organizations')
        .select('id')
        .limit(1)
        .single();

      if (orgFetchError || !existingOrg) {
        throw new Error('Organization not found. Please contact an administrator.');
      }

      orgId = existingOrg.id;

      // Step 3: Create user profile (all new users are crew by default)
      const { error: userError } = await supabase
        .from('users')
        .insert({
          id: authUserId,
          email: validatedData.email,
          full_name: validatedData.fullName.trim() || null,
          organization_id: orgId,
          role: 'Truck Crew',
          is_active: true,
        });

      if (userError) {
        // Rollback organization
        if (orgId) {
          await supabase.from('organizations').delete().eq('id', orgId);
        }
        throw new Error(`Failed to create user profile: ${userError.message}`);
      }

      await new Promise(resolve => setTimeout(resolve, 500));
      router.push('/dashboard');
    } catch (err: any) {
      if (authUserId && !orgId) {
        setError(err.message || 'Account created but setup incomplete. Please sign in.');
      } else {
        setError(err.message || 'Failed to create account');
      }
    } finally {
      setLoading(false);
    }
  };

  const features = [
    'Log your daily jobs',
    'Complete training scenarios',
    'Track your performance',
    'View your schedule',
  ];

  return (
    <div className="min-h-screen relative overflow-hidden bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      {/* Animated background blobs */}
      <div className="absolute inset-0 overflow-hidden">
        <AnimatedBlob className="w-96 h-96 bg-emerald-500 -top-48 -right-48 animation-delay-0" />
        <AnimatedBlob className="w-96 h-96 bg-cyan-500 bottom-1/4 -left-48 animation-delay-2000" />
        <AnimatedBlob className="w-96 h-96 bg-teal-500 -bottom-48 right-1/3 animation-delay-4000" />
        <AnimatedBlob className="w-72 h-72 bg-emerald-400 top-1/3 left-1/4 animation-delay-3000" />
      </div>

      {/* Noise texture overlay */}
      <div className="absolute inset-0 opacity-[0.015]" style={{
        backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")`,
      }} />

      {/* Main content */}
      <div className="relative z-10 min-h-screen flex items-center justify-center p-4 py-12">
        <div className="w-full max-w-5xl flex flex-col lg:flex-row gap-8 lg:gap-12 items-center">
          
          {/* Left side - Info */}
          <div 
            className={`flex-1 text-center lg:text-left transform transition-all duration-700 delay-100 ${
              mounted ? 'translate-x-0 opacity-100' : '-translate-x-8 opacity-0'
            }`}
          >
            <div className="inline-flex items-center justify-center lg:justify-start gap-2 px-4 py-2 rounded-full bg-white/[0.08] border border-white/[0.1] backdrop-blur-sm mb-6">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-white/60 text-sm">{CONFIG.company.name}</span>
            </div>
            
            <h1 className="text-4xl lg:text-5xl font-bold text-white mb-4">
              Welcome to the{' '}
              <span className="bg-gradient-to-r from-emerald-400 to-cyan-400 bg-clip-text text-transparent">
                team
              </span>
            </h1>
            
            <p className="text-white/50 text-lg mb-8 max-w-md mx-auto lg:mx-0">
              Access your daily tasks, training materials, and track your performance.
            </p>

            <div className="space-y-3">
              {features.map((feature, i) => (
                <div 
                  key={feature}
                  className={`flex items-center gap-3 justify-center lg:justify-start transform transition-all duration-500`}
                  style={{ transitionDelay: `${300 + i * 100}ms` }}
                >
                  <div className="flex-shrink-0 w-6 h-6 rounded-full bg-emerald-500/20 flex items-center justify-center">
                    <CheckCircle className="w-4 h-4 text-emerald-400" />
                  </div>
                  <span className="text-white/70">{feature}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Right side - Form */}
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
                <div className="relative text-center mb-6">
                  <h2 className="text-2xl font-bold text-white">Join {CONFIG.company.shortName}</h2>
                  <p className="text-white/50 mt-1 text-sm">Create your employee account</p>
                </div>

                {/* Google Sign Up */}
                <button
                  type="button"
                  onClick={handleGoogleSignIn}
                  disabled={googleLoading || loading}
                  className="relative w-full group/btn mb-5"
                >
                  <div className="absolute -inset-0.5 bg-gradient-to-r from-white/20 to-white/10 rounded-xl blur opacity-0 group-hover/btn:opacity-100 transition-opacity" />
                  <div className="relative flex items-center justify-center gap-3 px-6 py-3 bg-white/[0.08] hover:bg-white/[0.12] border border-white/[0.15] rounded-xl transition-all duration-200">
                    {googleLoading ? (
                      <Loader2 className="w-5 h-5 text-white animate-spin" />
                    ) : (
                      <GoogleIcon />
                    )}
                    <span className="text-white font-medium">
                      {googleLoading ? 'Connecting...' : 'Sign up with Google'}
                    </span>
                  </div>
                </button>

                {/* Divider */}
                <div className="relative flex items-center gap-4 mb-5">
                  <div className="flex-1 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent" />
                  <span className="text-white/40 text-xs uppercase tracking-wider font-medium">or</span>
                  <div className="flex-1 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent" />
                </div>

                {/* Error message */}
                {error && (
                  <div className="mb-5 p-3 rounded-xl bg-red-500/10 border border-red-500/20 backdrop-blur-sm">
                    <p className="text-red-400 text-sm text-center">{error}</p>
                  </div>
                )}

                {/* Form */}
                <form onSubmit={handleSubmit} className="space-y-4">
                  {/* Full Name */}
                  <div className="space-y-1.5">
                    <label className="text-white/70 text-sm font-medium pl-1">Full Name</label>
                    <div className="relative group/input">
                      <div className="absolute -inset-0.5 bg-gradient-to-r from-emerald-500/50 to-cyan-500/50 rounded-xl blur opacity-0 group-focus-within/input:opacity-100 transition-opacity" />
                      <div className="relative flex items-center">
                        <User className="absolute left-4 w-5 h-5 text-white/40" />
                        <input
                          type="text"
                          value={formData.fullName}
                          onChange={(e) => {
                            setFormData({ ...formData, fullName: e.target.value });
                            if (fieldErrors.fullName) setFieldErrors({ ...fieldErrors, fullName: '' });
                          }}
                          placeholder="John Doe"
                          required
                          className={`w-full pl-12 pr-4 py-3 bg-white/[0.06] hover:bg-white/[0.08] focus:bg-white/[0.1] border ${fieldErrors.fullName ? 'border-red-500/50' : 'border-white/[0.1] focus:border-emerald-500/50'} rounded-xl text-white placeholder-white/30 outline-none transition-all duration-200`}
                        />
                      </div>
                    </div>
                    {fieldErrors.fullName && (
                      <p className="text-red-400 text-xs pl-1">{fieldErrors.fullName}</p>
                    )}
                  </div>

                  {/* Email */}
                  <div className="space-y-1.5">
                    <label className="text-white/70 text-sm font-medium pl-1">Email</label>
                    <div className="relative group/input">
                      <div className="absolute -inset-0.5 bg-gradient-to-r from-emerald-500/50 to-cyan-500/50 rounded-xl blur opacity-0 group-focus-within/input:opacity-100 transition-opacity" />
                      <div className="relative flex items-center">
                        <Mail className="absolute left-4 w-5 h-5 text-white/40" />
                        <input
                          type="email"
                          value={formData.email}
                          onChange={(e) => {
                            setFormData({ ...formData, email: e.target.value.toLowerCase() });
                            if (fieldErrors.email) setFieldErrors({ ...fieldErrors, email: '' });
                          }}
                          placeholder="you@example.com"
                          required
                          className={`w-full pl-12 pr-4 py-3 bg-white/[0.06] hover:bg-white/[0.08] focus:bg-white/[0.1] border ${fieldErrors.email ? 'border-red-500/50' : 'border-white/[0.1] focus:border-emerald-500/50'} rounded-xl text-white placeholder-white/30 outline-none transition-all duration-200`}
                        />
                      </div>
                    </div>
                    {fieldErrors.email && (
                      <p className="text-red-400 text-xs pl-1">{fieldErrors.email}</p>
                    )}
                  </div>

                  {/* Password */}
                  <div className="space-y-1.5">
                    <label className="text-white/70 text-sm font-medium pl-1">Password</label>
                    <div className="relative group/input">
                      <div className="absolute -inset-0.5 bg-gradient-to-r from-emerald-500/50 to-cyan-500/50 rounded-xl blur opacity-0 group-focus-within/input:opacity-100 transition-opacity" />
                      <div className="relative flex items-center">
                        <Lock className="absolute left-4 w-5 h-5 text-white/40" />
                        <input
                          type="password"
                          value={formData.password}
                          onChange={(e) => {
                            setFormData({ ...formData, password: e.target.value });
                            if (fieldErrors.password) setFieldErrors({ ...fieldErrors, password: '' });
                          }}
                          placeholder="••••••••"
                          required
                          minLength={6}
                          className={`w-full pl-12 pr-4 py-3 bg-white/[0.06] hover:bg-white/[0.08] focus:bg-white/[0.1] border ${fieldErrors.password ? 'border-red-500/50' : 'border-white/[0.1] focus:border-emerald-500/50'} rounded-xl text-white placeholder-white/30 outline-none transition-all duration-200`}
                        />
                      </div>
                    </div>
                    {fieldErrors.password && (
                      <p className="text-red-400 text-xs pl-1">{fieldErrors.password}</p>
                    )}
                    <p className="text-white/30 text-xs pl-1">Minimum 6 characters</p>
                  </div>

                  {/* Submit button */}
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
                          <span>Creating account...</span>
                        </>
                      ) : (
                        <>
                          <span>Create Account</span>
                          <ArrowRight className="w-5 h-5 group-hover/submit:translate-x-1 transition-transform" />
                        </>
                      )}
                    </div>
                  </button>
                </form>

                {/* Footer */}
                <div className="mt-6 text-center">
                  <p className="text-white/40 text-sm">
                    Already have an account?{' '}
                    <Link 
                      href="/login" 
                      className="text-emerald-400 hover:text-emerald-300 font-medium transition-colors"
                    >
                      Sign in
                    </Link>
                  </p>
                </div>
              </div>
            </div>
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
