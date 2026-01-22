'use client';

import { Suspense, useEffect, useState, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { Loader2, CheckCircle, XCircle } from 'lucide-react';

function AuthCallbackContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('Completing sign in...');
  const [errorDetails, setErrorDetails] = useState<string | null>(null);
  
  // Prevent double execution from React Strict Mode
  const hasProcessed = useRef(false);

  useEffect(() => {
    // Prevent double execution
    if (hasProcessed.current) {
      return;
    }
    
    const handleCallback = async () => {
      try {
        // Check for error in URL params
        const error = searchParams.get('error');
        const errorDescription = searchParams.get('error_description');
        
        if (error) {
          console.error('OAuth error:', error, errorDescription);
          setStatus('error');
          setMessage(errorDescription || 'Authentication failed');
          setErrorDetails(`Error: ${error}`);
          setTimeout(() => router.push('/login?error=auth_failed'), 3000);
          return;
        }

        // Get the code from URL
        const code = searchParams.get('code');
        
        console.log('Auth callback - code present:', !!code);
        
        if (code) {
          // Mark as processed BEFORE attempting the exchange
          hasProcessed.current = true;
          
          setMessage('Exchanging authorization code...');
          
          // Exchange the code for a session
          const { data, error: sessionError } = await supabase.auth.exchangeCodeForSession(code);
          
          console.log('Exchange result - session:', !!data?.session, 'error:', sessionError?.message);
          
          if (sessionError) {
            console.error('Error exchanging code for session:', sessionError);
            setStatus('error');
            setMessage('Failed to complete sign in.');
            setErrorDetails(`${sessionError.message} (${sessionError.name})`);
            setTimeout(() => router.push('/login?error=auth_failed'), 3000);
            return;
          }

          const session = data?.session;

          if (session?.user) {
            setMessage('Setting up your account...');
            
            // Check if user profile exists
            const { data: existingProfile, error: profileCheckError } = await supabase
              .from('users')
              .select('id')
              .eq('id', session.user.id)
              .single();

            if (profileCheckError && profileCheckError.code !== 'PGRST116') {
              console.error('Error checking profile:', profileCheckError);
            }

            if (!existingProfile) {
              // Create user profile for OAuth users
              let organizationId: string;

              // Check if there's an existing organization to join
              const { data: existingOrg } = await supabase
                .from('organizations')
                .select('id')
                .limit(1)
                .single();

              if (existingOrg) {
                organizationId = existingOrg.id;
              } else {
                // Create a new organization for this user
                const { data: newOrg, error: orgError } = await supabase
                  .from('organizations')
                  .insert({
                    name: `${session.user.user_metadata?.full_name || 'User'}'s Organization`,
                    billing_email: session.user.email,
                  })
                  .select('id')
                  .single();

                if (orgError || !newOrg) {
                  console.error('Error creating organization:', orgError);
                  setStatus('error');
                  setMessage('Failed to create organization.');
                  setErrorDetails(orgError?.message || 'Unknown error');
                  setTimeout(() => router.push('/login?error=profile_creation_failed'), 3000);
                  return;
                }
                organizationId = newOrg.id;
              }

              // Create the user profile
              const { error: profileError } = await supabase
                .from('users')
                .insert({
                  id: session.user.id,
                  organization_id: organizationId,
                  email: session.user.email,
                  full_name: session.user.user_metadata?.full_name || session.user.email?.split('@')[0] || 'User',
                  role: 'admin', // First OAuth user becomes admin
                  phone: session.user.user_metadata?.phone || null,
                  avatar_url: session.user.user_metadata?.avatar_url || null,
                });

              if (profileError) {
                console.error('Error creating user profile:', profileError);
                setStatus('error');
                setMessage('Failed to create profile.');
                setErrorDetails(profileError.message);
                setTimeout(() => router.push('/login?error=profile_creation_failed'), 3000);
                return;
              }
            }

            // Success! Redirect to dashboard
            setStatus('success');
            setMessage('Sign in successful! Redirecting...');
            
            // Small delay to show success state, then redirect
            setTimeout(() => {
              // Use window.location for a full page load to ensure AuthContext picks up the session
              window.location.href = '/dashboard';
            }, 500);
            return;
          } else {
            // Code exchanged but no session/user
            setStatus('error');
            setMessage('Authentication completed but no user session created.');
            setErrorDetails('Session data was empty after code exchange');
            setTimeout(() => router.push('/login?error=no_session'), 3000);
            return;
          }
        }

        // If we get here without a code, check if there's already a session
        const { data: { session: existingSession } } = await supabase.auth.getSession();
        
        if (existingSession) {
          hasProcessed.current = true;
          setStatus('success');
          setMessage('Already signed in! Redirecting...');
          setTimeout(() => {
            window.location.href = '/dashboard';
          }, 500);
          return;
        }

        // No code and no session - something went wrong
        setStatus('error');
        setMessage('No authentication data received.');
        setErrorDetails('No code parameter in URL and no existing session');
        setTimeout(() => router.push('/login'), 3000);
        
      } catch (err: any) {
        console.error('Unexpected error during auth callback:', err);
        setStatus('error');
        setMessage('An unexpected error occurred.');
        setErrorDetails(err?.message || 'Unknown error');
        setTimeout(() => router.push('/login?error=unexpected'), 3000);
      }
    };

    handleCallback();
  }, [router, searchParams]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      <div className="text-center max-w-md px-4">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-emerald-400 to-cyan-500 shadow-lg shadow-emerald-500/25 mb-6">
          {status === 'loading' && (
            <Loader2 className="w-8 h-8 text-white animate-spin" />
          )}
          {status === 'success' && (
            <CheckCircle className="w-8 h-8 text-white" />
          )}
          {status === 'error' && (
            <XCircle className="w-8 h-8 text-white" />
          )}
        </div>
        
        <h1 className="text-2xl font-bold text-white mb-2">
          {status === 'loading' && 'Signing you in...'}
          {status === 'success' && 'Success!'}
          {status === 'error' && 'Sign In Failed'}
        </h1>
        
        <p className="text-white/60">
          {message}
        </p>
        
        {errorDetails && (
          <p className="mt-2 text-red-400/80 text-sm">
            {errorDetails}
          </p>
        )}
        
        {status === 'loading' && (
          <div className="mt-6 flex justify-center">
            <div className="w-48 h-1 bg-white/10 rounded-full overflow-hidden">
              <div className="h-full bg-gradient-to-r from-emerald-400 to-cyan-500 rounded-full animate-pulse" style={{ width: '60%' }} />
            </div>
          </div>
        )}
        
        {status === 'error' && (
          <button
            onClick={() => router.push('/login')}
            className="mt-6 px-6 py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg transition-colors"
          >
            Back to Login
          </button>
        )}
      </div>
    </div>
  );
}

// Loading fallback component
function LoadingFallback() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      <div className="text-center">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-emerald-400 to-cyan-500 shadow-lg shadow-emerald-500/25 mb-6">
          <Loader2 className="w-8 h-8 text-white animate-spin" />
        </div>
        <h1 className="text-2xl font-bold text-white mb-2">Signing you in...</h1>
        <p className="text-white/60">Please wait...</p>
      </div>
    </div>
  );
}

// Main page component with Suspense wrapper
export default function AuthCallbackPage() {
  return (
    <Suspense fallback={<LoadingFallback />}>
      <AuthCallbackContent />
    </Suspense>
  );
}
