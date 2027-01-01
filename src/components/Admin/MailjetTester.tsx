import React, { useState, useEffect } from 'react';
import { Send, CheckCircle, AlertCircle, Loader2, Mail, Save } from 'lucide-react';
import { cn } from '../../lib/utils';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db } from '../../lib/firebase';

interface MailjetTesterProps {
  isDarkMode?: boolean;
}

export const MailjetTester: React.FC<MailjetTesterProps> = ({ isDarkMode = false }) => {
  const [toEmail, setToEmail] = useState('');
  const [template, setTemplate] = useState('welcome');
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [message, setMessage] = useState('');

  // Config States
  const [configLoading, setConfigLoading] = useState(true);
  const [configSaving, setConfigSaving] = useState(false);
  const [emailProvider, setEmailProvider] = useState('mailjet');
  const [apiKeyPublic, setApiKeyPublic] = useState('');
  const [apiKeyPrivate, setApiKeyPrivate] = useState('');
  const [senderEmail, setSenderEmail] = useState('');
  const [senderName, setSenderName] = useState('');

  useEffect(() => {
    const fetchConfig = async () => {
      try {
        const docRef = doc(db, 'communicationSettings', 'global');
        const snap = await getDoc(docRef);
        if (snap.exists()) {
          const data = snap.data();
          if (data.emailProvider) setEmailProvider(data.emailProvider);
          setSenderEmail(data.senderEmail || '');
          setSenderName(data.senderName || '');
          if (data.emailApiKey) {
            if (data.emailApiKey.includes(':')) {
              const parts = data.emailApiKey.split(':');
              setApiKeyPublic(parts[0]);
              setApiKeyPrivate(parts[1]);
            } else {
              setApiKeyPublic(data.emailApiKey);
              setApiKeyPrivate('');
            }
          }
        }
      } catch (e) {
        console.error("Failed to load global email config", e);
      } finally {
        setConfigLoading(false);
      }
    };
    fetchConfig();
  }, []);

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setConfigSaving(true);
    try {
      const docRef = doc(db, 'communicationSettings', 'global');
      let finalKey = apiKeyPublic.trim();
      if (emailProvider === 'mailjet' && apiKeyPrivate.trim()) {
        finalKey = `${apiKeyPublic.trim()}:${apiKeyPrivate.trim()}`;
      }
      
      await setDoc(docRef, {
        emailProvider: emailProvider,
        emailApiKey: finalKey,
        senderEmail: senderEmail.trim(),
        senderName: senderName.trim(),
      }, { merge: true });
      setStatus('success');
      setMessage('Global Email Configuration Saved Successfully!');
    } catch (e: any) {
      setStatus('error');
      setMessage('Failed to save configuration: ' + e.message);
    } finally {
      setConfigSaving(false);
    }
  };

  const handleTestEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!toEmail) return;

    setStatus('loading');
    setMessage('');

    try {
      let endpoint = '/api/mail/test';
      let payload: any = { toEmail, subject: 'Test Email from SaaS', htmlPart: '<p>This is a test from your Global Settings</p>' };

      if (template === 'welcome') {
        endpoint = '/api/mail/welcome';
        payload = { email: toEmail, name: 'Test User' };
      } else if (template === 'verify') {
        endpoint = '/api/mail/verify';
        payload = { email: toEmail, link: 'https://app.rezmatix.com/verify?token=123' };
      } else if (template === 'invoice') {
        endpoint = '/api/mail/invoice';
        payload = { email: toEmail, plan: 'Professional', amount: '$99.00', invoiceId: 'INV-TEST', type: 'success' };
      } else if (template === 'due') {
        endpoint = '/api/mail/invoice';
        payload = { email: toEmail, plan: 'Professional', amount: '$99.00', dueDate: new Date().toLocaleDateString(), type: 'due' };
      }

      const token = auth.currentUser ? await auth.currentUser.getIdToken() : undefined;
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {})
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to send test email');

      setStatus('success');
      setMessage(data.simulated ? 'Simulated success (API keys missing)' : `Email sent successfully via ${emailProvider}!`);
    } catch (err: any) {
      setStatus('error');
      setMessage(err.message);
    }
  };

  if (configLoading) {
    return (
      <div className={cn("p-10 text-center text-sm font-medium rounded-3xl border", isDarkMode ? "bg-[#161922] border-white/[0.08] text-slate-400" : "bg-white border-black/[0.08] text-[#6E6E73]")}>
        Loading email configuration...
      </div>
    );
  }

  return (
    <div className={cn("border rounded-3xl p-6 md:p-8 shadow-xs", isDarkMode ? "bg-[#161922] border-white/[0.08]" : "bg-white border-black/[0.08]")}>
      <div className="flex items-center space-x-3.5 mb-6">
        <div className={cn("p-2.5 rounded-2xl border", isDarkMode ? "bg-emerald-500/10 border-emerald-500/20" : "bg-emerald-50 border-emerald-500/20")}>
          <Mail className={cn("w-5 h-5", isDarkMode ? "text-emerald-400" : "text-emerald-600")} />
        </div>
        <div>
          <h2 className={cn("text-lg font-bold tracking-[-0.02em]", isDarkMode ? "text-white" : "text-[#1D1D1F]")}>Global Email Settings & Tester</h2>
          <p className={cn("text-xs mt-0.5", isDarkMode ? "text-slate-400" : "text-[#6E6E73]")}>Configure your main SaaS email provider (Mailjet, Resend, etc.) and send a live test.</p>
        </div>
      </div>

      <div className={cn("p-6 rounded-2xl border mb-8", isDarkMode ? "bg-[#0B0D11] border-white/[0.08]" : "bg-[#F5F5F7] border-black/[0.06]")}>
        <h3 className={cn("text-sm font-bold tracking-[-0.01em] mb-4", isDarkMode ? "text-white" : "text-[#1D1D1F]")}>1. Configuration</h3>
        <form onSubmit={handleSaveConfig} className="space-y-4">
          <div className="mb-4">
             <label htmlFor="email-provider-select" className={cn("block text-[11px] font-semibold mb-2 uppercase tracking-wider", isDarkMode ? "text-slate-400" : "text-[#6E6E73]")}>Email Provider</label>
             <select
                id="email-provider-select"
                aria-label="Email Provider"
                value={emailProvider}
                onChange={(e) => setEmailProvider(e.target.value)}
                className={cn("w-full px-4 py-2.5 rounded-xl border text-sm transition-all outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20", isDarkMode ? "bg-[#161922] border-white/[0.08] text-white" : "bg-white border-black/[0.08] text-[#1D1D1F]")}
             >
                <option value="mailjet">Mailjet</option>
                <option value="resend">Resend</option>
                <option value="sendgrid">SendGrid</option>
                <option value="brevo">Brevo (Sendinblue)</option>
                <option value="enginemailer">Enginemailer</option>
             </select>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className={cn("block text-[11px] font-semibold mb-2 uppercase tracking-wider", isDarkMode ? "text-slate-400" : "text-[#6E6E73]")}>{emailProvider === 'mailjet' ? 'Mailjet API Key (Public)' : 'API Key'}</label>
              <input
                type="text"
                required
                value={apiKeyPublic}
                onChange={(e) => setApiKeyPublic(e.target.value)}
                className={cn("w-full px-4 py-2.5 rounded-xl border text-sm transition-all outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20", isDarkMode ? "bg-[#161922] border-white/[0.08] text-white" : "bg-white border-black/[0.08] text-[#1D1D1F]")}
              />
            </div>
            {emailProvider === 'mailjet' && (
              <div>
                <label className={cn("block text-[11px] font-semibold mb-2 uppercase tracking-wider", isDarkMode ? "text-slate-400" : "text-[#6E6E73]")}>Mailjet Secret (Private)</label>
                <input
                  type="password"
                  required
                  value={apiKeyPrivate}
                  onChange={(e) => setApiKeyPrivate(e.target.value)}
                  className={cn("w-full px-4 py-2.5 rounded-xl border text-sm transition-all outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20", isDarkMode ? "bg-[#161922] border-white/[0.08] text-white" : "bg-white border-black/[0.08] text-[#1D1D1F]")}
                />
              </div>
            )}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className={cn("block text-[11px] font-semibold mb-2 uppercase tracking-wider", isDarkMode ? "text-slate-400" : "text-[#6E6E73]")}>Sender Email</label>
              <input
                type="email"
                required
                value={senderEmail}
                onChange={(e) => setSenderEmail(e.target.value)}
                className={cn("w-full px-4 py-2.5 rounded-xl border text-sm transition-all outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20", isDarkMode ? "bg-[#161922] border-white/[0.08] text-white" : "bg-white border-black/[0.08] text-[#1D1D1F]")}
              />
            </div>
            <div>
              <label className={cn("block text-[11px] font-semibold mb-2 uppercase tracking-wider", isDarkMode ? "text-slate-400" : "text-[#6E6E73]")}>Sender Name</label>
              <input
                type="text"
                required
                value={senderName}
                onChange={(e) => setSenderName(e.target.value)}
                className={cn("w-full px-4 py-2.5 rounded-xl border text-sm transition-all outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20", isDarkMode ? "bg-[#161922] border-white/[0.08] text-white" : "bg-white border-black/[0.08] text-[#1D1D1F]")}
              />
            </div>
          </div>
          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={configSaving}
              className={cn(
                "flex items-center px-5 py-2.5 rounded-full text-xs font-semibold transition-all disabled:opacity-50 cursor-pointer",
                isDarkMode ? "bg-white hover:bg-[#F5F5F7] text-[#1D1D1F]" : "bg-[#1D1D1F] hover:bg-black text-white"
              )}
            >
              {configSaving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
              Save Configuration
            </button>
          </div>
        </form>
      </div>

      <h3 className={cn("text-sm font-bold tracking-[-0.01em] mb-4", isDarkMode ? "text-white" : "text-[#1D1D1F]")}>2. Test Integration</h3>
      <form onSubmit={handleTestEmail} className="space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className={cn("block text-[11px] font-semibold mb-2 uppercase tracking-wider", isDarkMode ? "text-slate-400" : "text-[#6E6E73]")}>
              Recipient Email
            </label>
            <input
              type="email"
              required
              value={toEmail}
              onChange={(e) => setToEmail(e.target.value)}
              className={cn(
                "w-full px-4 py-2.5 rounded-xl border text-sm transition-all outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20",
                isDarkMode
                  ? "bg-[#0B0D11] border-white/[0.08] text-white placeholder-slate-500"
                  : "bg-[#F5F5F7] border-black/[0.08] text-[#1D1D1F] placeholder-[#86868B]"
              )}
              placeholder="test@example.com"
            />
          </div>

          <div>
            <label htmlFor="email-template-select" className={cn("block text-[11px] font-semibold mb-2 uppercase tracking-wider", isDarkMode ? "text-slate-400" : "text-[#6E6E73]")}>
              Email Template
            </label>
            <select
              id="email-template-select"
              aria-label="Email Template"
              value={template}
              onChange={(e) => setTemplate(e.target.value)}
              className={cn(
                "w-full px-4 py-2.5 rounded-xl border text-sm transition-all outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20",
                isDarkMode
                  ? "bg-[#0B0D11] border-white/[0.08] text-white"
                  : "bg-[#F5F5F7] border-black/[0.08] text-[#1D1D1F]"
              )}
            >
              <option value="welcome">Welcome to Rezmatix</option>
              <option value="verify">Registration Confirmation</option>
              <option value="invoice">Payment Success (Invoice)</option>
              <option value="due">Payment Due Reminder</option>
            </select>
          </div>
        </div>

        <button
          type="submit"
          disabled={status === 'loading' || !toEmail}
          className={cn(
            "w-full flex items-center justify-center py-3 px-5 rounded-full text-sm font-semibold shadow-xs transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer",
            isDarkMode ? "bg-white hover:bg-[#F5F5F7] text-[#1D1D1F]" : "bg-[#1D1D1F] hover:bg-black text-white"
          )}
        >
          {status === 'loading' ? <Loader2 className="w-5 h-5 animate-spin mr-2" /> : <Send className="w-4 h-4 mr-2" />}
          <span>Send Test Email</span>
        </button>
      </form>

      {status === 'success' && (
        <div className="mt-6 p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl flex items-start space-x-3">
          <CheckCircle className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
          <div className={cn("text-sm font-medium", isDarkMode ? "text-emerald-400" : "text-emerald-700")}>{message}</div>
        </div>
      )}

      {status === 'error' && (
        <div className="mt-6 p-4 bg-rose-500/10 border border-rose-500/20 rounded-2xl flex items-start space-x-3">
          <AlertCircle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
          <div className={cn("text-sm font-medium", isDarkMode ? "text-rose-400" : "text-rose-700")}>{message}</div>
        </div>
      )}
    </div>
  );
};
