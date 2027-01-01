import React, { useEffect, useState } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { applyActionCode } from 'firebase/auth';
import { doc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db } from '../lib/firebase';
import { Helmet } from 'react-helmet-async';
import { ShieldCheck, CheckCircle2, AlertCircle, ArrowRight, Mail, Compass, RefreshCw } from 'lucide-react';
import { useSettings } from '../lib/SettingsContext';
import { useAuth } from '../lib/AuthContext';
import { v1Api } from '../api';
import { RezmatixLogo } from '../components/SaaS/RezmatixLogo';

export default function VerifyEmail() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { settings, globalBrand } = useSettings();
  const { authMode, user: authUser, refreshSession } = useAuth();

  const tokenParam = searchParams.get('token');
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
      // MySQL token verification flow
      if (tokenParam) {
        try {
          await v1Api.auth.verifyEmail(tokenParam);
          await refreshSession().catch(() => {});
          if (isMounted) {
            setSuccess(true);
            setVerifying(false);
          }
        } catch (err: any) {
          console.error('[VerifyEmail] MySQL token verification failed:', err);
          if (isMounted) {
            setErrorMessage(err?.message || 'This verification link is invalid or has expired. Please request a new link below.');
            setVerifying(false);
          }
        }
        return;
      }

      // Firebase oobCode verification flow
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
        if (auth.currentUser?.emailVerified || authUser?.emailVerified) {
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
  }, [oobCode, tokenParam, refreshSession]);

  const handleResend = async () => {
    const targetEmail = emailParam || authUser?.email || auth.currentUser?.email;
    if (!targetEmail) {
      setResendStatus('Please sign in or provide your email address to resend.');
      return;
    }

    setResending(true);
    setResendStatus(null);
    try {
      if (authMode === 'mysql' && authUser) {
        const outcome = await v1Api.auth.resendVerification();
        setResendStatus(
          outcome.alreadyVerified
            ? 'Your email address is already verified. You can proceed to your workspace.'
            : 'A fresh confirmation email has been dispatched from Rezmatix. Please check your inbox and spam folder.'
        );
        return;
      }

      const baseHost = window.location.origin;
      const res = await fetch(`${baseHost}/api/mail/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: targetEmail })
      });
      const data = await res.json();
      if (res.ok) {
        setResendStatus('A fresh confirmation email has been dispatched from Rezmatix. Please check your inbox and spam folder.');
      } else {
        setResendStatus(`Failed to send: ${data.error || 'Unknown error'}`);
      }
    } catch (e: any) {
      setResendStatus(`Error: ${e?.message || 'Unable to resend confirmation email.'}`);
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="min-h-screen rz-hero-dark text-white flex flex-col justify-center items-center p-6 relative font-sans">
      <Helmet>
        <title>Confirm Your Email | {globalBrand?.platformName || 'Rezmatix'}</title>
      </Helmet>

      {/* Main Card */}
      <div className="w-full max-w-[460px] bg-white rounded-3xl p-8 sm:p-10 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.65)] flex flex-col items-stretch text-[#06231D] border border-white/15 relative z-10">
        {/* Rezmatix Wordmark */}
        <div className="flex items-center mb-8 justify-center">
          <RezmatixLogo
            logoUrl={globalBrand?.logoUrl || settings?.logoURL}
            brandName={globalBrand?.platformName || settings?.siteName || 'Rezmatix'}
            variant="light"
            size="md"
          />
        </div>

        {verifying ? (
          <div className="text-center py-8 space-y-4">
            <div className="w-10 h-10 border-3 border-[#126149] border-t-transparent rounded-full animate-spin mx-auto" />
            <h2 className="text-lg font-bold text-[#05231D]">Verifying your email...</h2>
            <p className="text-xs text-[#50655F]">Securing your workspace credentials.</p>
          </div>
        ) : success ? (
          <div className="text-center space-y-6">
            <div className="w-14 h-14 bg-[#EEF9D6] border border-[#9AE600] text-[#05231D] rounded-2xl flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-7 h-7" />
            </div>

            <div className="space-y-2">
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#126149]">
                <ShieldCheck className="w-4 h-4 text-[#126149]" />
                <span>Account Verified</span>
              </p>
              <h2 className="soc-display text-2xl font-bold text-[#05231D] tracking-tight">Email Address Confirmed</h2>
              <p className="text-sm text-[#50655F] max-w-sm mx-auto leading-relaxed">
                Your operator account is confirmed. Your <strong className="text-[#05231D]">7-Day Free Trial</strong> is active with full Starter capabilities and zero commissions.
              </p>
            </div>

            <div className="bg-[#F4F8F6] border border-[#E2ECE8] rounded-2xl p-4 text-left space-y-1.5">
              <div className="text-xs font-semibold text-[#05231D]">
                Next Step: Setup Your Tour Website
              </div>
              <p className="text-xs text-[#50655F] leading-relaxed">
                Configure your tour company name and subdomain. Your booking engine is ready in under 2 minutes.
              </p>
            </div>

            <button
              onClick={() => {
                sessionStorage.setItem('otp_verified', 'true');
                navigate('/');
              }}
              className="rz-btn-lime w-full py-3.5 text-xs cursor-pointer"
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
