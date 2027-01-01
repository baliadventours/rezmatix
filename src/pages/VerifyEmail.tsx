import React, { useEffect, useState } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { applyActionCode } from 'firebase/auth';
import { doc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db } from '../lib/firebase';
import { Helmet } from 'react-helmet-async';
import { ShieldCheck, CheckCircle2, AlertCircle, ArrowRight, Mail, Compass, RefreshCw } from 'lucide-react';
import { useSettings } from '../lib/SettingsContext';

export default function VerifyEmail() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { settings } = useSettings();

  const oobCode = searchParams.get('oobCode');
  const mode = searchParams.get('mode');
  const emailParam = searchParams.get('email');

  const [verifying, setVerifying] = useState(true);
  const [success, setSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [resending, setResending] = useState(false);
  const [resendStatus, setResendStatus] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    async function handleVerification() {
      // If code is provided in query params
      if (oobCode) {
        try {
          await applyActionCode(auth, oobCode);
          if (auth.currentUser) {
            await auth.currentUser.reload();
            try {
              await updateDoc(doc(db, 'users', auth.currentUser.uid), {
                emailVerified: true,
                updatedAt: serverTimestamp()
              });
            } catch (uErr) {
              console.warn('[VerifyEmail] Could not update user document:', uErr);
            }
          }
          if (isMounted) {
            setSuccess(true);
            setVerifying(false);
          }
        } catch (err: any) {
          console.error('[VerifyEmail] Error applying action code:', err);
          if (isMounted) {
            // Check if user is already verified
            if (auth.currentUser?.emailVerified) {
              setSuccess(true);
              setVerifying(false);
            } else {
              setErrorMessage(
                err.code === 'auth/invalid-action-code'
                  ? 'This verification link is invalid or has already been used. If your account is not verified, please request a new link below.'
                  : err.code === 'auth/expired-action-code'
                  ? 'This verification link has expired. Please request a new verification email below.'
                  : err.message || 'Failed to verify email address.'
              );
              setVerifying(false);
            }
          }
        }
      } else {
        // No code provided, check current auth state
        if (auth.currentUser?.emailVerified) {
          if (isMounted) {
            setSuccess(true);
            setVerifying(false);
          }
        } else {
          if (isMounted) {
            setErrorMessage('No verification code was found in this link. Please check your email or request a new link below.');
            setVerifying(false);
          }
        }
      }
    }

    handleVerification();

    return () => {
      isMounted = false;
    };
  }, [oobCode]);

  const handleResend = async () => {
    const targetEmail = emailParam || auth.currentUser?.email;
    if (!targetEmail) {
      setResendStatus('Please sign in or provide your email address to resend.');
      return;
    }

    setResending(true);
    setResendStatus(null);
    try {
      const baseHost = window.location.origin;
      const res = await fetch(`${baseHost}/api/mail/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: targetEmail })
      });
      const data = await res.json();
      if (res.ok) {
        setResendStatus('📧 A fresh confirmation email has been dispatched from Rezmatix! Please check your inbox.');
      } else {
        setResendStatus(`Failed to send: ${data.error || 'Unknown error'}`);
      }
    } catch (e: any) {
      setResendStatus(`Network error: ${e.message}`);
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F5F7] text-[#1D1D1F] flex flex-col justify-center items-center p-6 relative font-sans">
      <Helmet>
        <title>Confirm Your Email | Rezmatix</title>
      </Helmet>

      {/* Main Card */}
      <div className="w-full max-w-[460px] bg-white rounded-3xl p-8 sm:p-10 shadow-sm flex flex-col items-stretch text-[#1D1D1F] border border-black/[0.08] relative z-10">
        
        {/* Rezmatix Wordmark */}
        <div className="flex items-center space-x-2.5 mb-8 justify-center">
          <div className="w-8 h-8 bg-[#1D1D1F] rounded-xl text-white flex items-center justify-center">
            <Compass className="h-4.5 w-4.5" />
          </div>
          <span className="text-xl font-bold tracking-tight text-[#1D1D1F]">
            Trip<span className="text-emerald-600">bone</span>
          </span>
        </div>

        {verifying ? (
          <div className="text-center py-8 space-y-4">
            <div className="w-10 h-10 border-3 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto" />
            <h2 className="text-lg font-bold text-[#1D1D1F]">Verifying your email...</h2>
            <p className="text-xs text-[#6E6E73]">Securing your workspace credentials.</p>
          </div>
        ) : success ? (
          <div className="text-center space-y-6">
            <div className="w-14 h-14 bg-[#F5F5F7] border border-black/[0.08] text-emerald-600 rounded-2xl flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-7 h-7" />
            </div>

            <div className="space-y-2">
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>Account Verified</span>
              </p>
              <h2 className="text-2xl font-bold text-[#1D1D1F] tracking-tight">Email Address Confirmed</h2>
              <p className="text-sm text-[#6E6E73] max-w-sm mx-auto leading-relaxed">
                Your operator account is confirmed. Your <strong className="text-[#1D1D1F]">7-Day Free Trial</strong> is active with full Starter capabilities and zero commissions.
              </p>
            </div>

            <div className="bg-[#F5F5F7] border border-black/[0.06] rounded-2xl p-4 text-left space-y-1.5">
              <div className="text-xs font-semibold text-[#1D1D1F]">
                Next Step: Setup Your Tour Website
              </div>
              <p className="text-xs text-[#6E6E73] leading-relaxed">
                Configure your tour company name and subdomain. Your booking engine is ready in under 2 minutes.
              </p>
            </div>

            <button
              onClick={() => {
                sessionStorage.setItem('otp_verified', 'true');
                navigate('/');
              }}
              className="w-full py-3.5 bg-[#1D1D1F] hover:bg-black text-white font-semibold text-xs rounded-full transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Continue to Workspace Setup</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div className="text-center space-y-6">
            <div className="w-14 h-14 bg-red-50 border border-red-200 text-red-600 rounded-2xl flex items-center justify-center mx-auto">
              <AlertCircle className="w-7 h-7" />
            </div>

            <div className="space-y-2">
              <h2 className="text-xl font-bold text-[#1D1D1F]">Verification Link Issue</h2>
              <p className="text-xs text-red-700 leading-relaxed bg-red-50 border border-red-200 p-3 rounded-2xl">
                {errorMessage}
              </p>
            </div>

            {resendStatus && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-2xl text-xs text-emerald-800 text-left">
                {resendStatus}
              </div>
            )}

            <div className="space-y-3 pt-2">
              <button
                onClick={handleResend}
                disabled={resending}
                className="w-full py-3.5 bg-[#1D1D1F] hover:bg-black disabled:opacity-50 text-white font-semibold text-xs rounded-full transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                {resending ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : (
                  <Mail className="w-4 h-4" />
                )}
                <span>{resending ? 'Sending...' : 'Resend Confirmation Email'}</span>
              </button>

              <Link
                to="/"
                className="block text-xs font-medium text-[#6E6E73] hover:text-[#1D1D1F] transition-colors pt-2"
              >
                Back to Login
              </Link>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
