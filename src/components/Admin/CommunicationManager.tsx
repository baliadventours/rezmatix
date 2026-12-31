import React, { useState, useEffect, FormEvent } from "react";
import { 
  db, auth, getActiveTenantId, doc, getDoc, setDoc 
} from "../../lib/firebase";
import { 
  CommunicationSettings, EmailTemplate, WhatsAppTemplate 
} from "../../types";
import { 
  Mail, Phone, Send, Loader2, CheckCircle2, AlertCircle, 
  ExternalLink, Eye, EyeOff, Save, Check, RefreshCw, Activity, 
  Settings, Play, Terminal, Info, Globe, Image as ImageIcon,
  MessageSquare, FileText, ChevronRight, Copy, CheckCheck, Lightbulb,
  ShieldCheck, Smartphone, Cpu, ShieldAlert, Sliders, ToggleLeft, ToggleRight
} from "lucide-react";
import { cn } from "../../lib/utils";

interface CommunicationManagerProps {
  initialTab?: 'email' | 'whatsapp' | 'gemini';
}

const MERGE_TAGS = [
  { tag: '{{customerName}}', description: 'Full name of customer' },
  { tag: '{{tourTitle}}', description: 'Name of the tour booked' },
  { tag: '{{bookingId}}', description: 'Unique booking reference ID' },
  { tag: '{{date}}', description: 'Tour date' },
  { tag: '{{time}}', description: 'Tour time / slot' },
  { tag: '{{guests}}', description: 'Total number of guests' },
  { tag: '{{totalAmount}}', description: 'Total price of booking' },
  { tag: '{{paymentMethod}}', description: 'Payment gateway or bank used' },
  { tag: '{{pickupAddress}}', description: 'Pickup location address' },
  { tag: '{{paymentInstructions}}', description: 'Bank transfer instructions' },
  { tag: '{{supportPhone}}', description: 'Support contact phone' },
  { tag: '{{whatsappLink}}', description: 'Direct WhatsApp link' },
  { tag: '{{guideName}}', description: 'Assigned guide name' },
  { tag: '{{guideWhatsapp}}', description: 'Assigned guide phone' },
];

type EmailTemplateKey = 
  | 'booking_confirmed' 
  | 'booking_pending' 
  | 'payment_received' 
  | 'guide_assigned' 
  | 'admin_new_booking' 
  | 'review_request' 
  | 'booking_cancelled';

const EMAIL_TEMPLATE_DEFS: { key: EmailTemplateKey; label: string; defaultSubject: string; defaultBody: string }[] = [
  {
    key: 'booking_confirmed',
    label: 'Booking Confirmed',
    defaultSubject: 'Booking Confirmed: {{tourTitle}} (Ref: #{{bookingId}})',
    defaultBody: `Dear {{customerName}},

We are thrilled to confirm your booking for {{tourTitle}}!

Booking Reference: #{{bookingId}}
Date: {{date}} at {{time}}
Guests: {{guests}}
Total Amount: {{totalAmount}}
Pickup Location: {{pickupAddress}}

Your tour is confirmed and our team is preparing for your extraordinary experience. If you need any assistance, reach us at {{supportPhone}} or chat via WhatsApp: {{whatsappLink}}.

Warm regards,
Customer Experience Team`
  },
  {
    key: 'booking_pending',
    label: 'Booking Pending (Bank Transfer)',
    defaultSubject: 'Booking Pending Payment: {{tourTitle}} (Ref: #{{bookingId}})',
    defaultBody: `Dear {{customerName}},

Thank you for your reservation for {{tourTitle}}. Your booking is pending payment.

Booking Reference: #{{bookingId}}
Total Due: {{totalAmount}}

Payment Instructions:
{{paymentInstructions}}

Please transfer the amount and send confirmation to complete your booking.

Best regards,
Reservations Team`
  },
  {
    key: 'payment_received',
    label: 'Payment Receipt',
    defaultSubject: 'Payment Received: Receipt for Booking #{{bookingId}}',
    defaultBody: `Dear {{customerName}},

We have successfully received your payment of {{totalAmount}} via {{paymentMethod}} for {{tourTitle}}.

Booking Reference: #{{bookingId}}
Tour Date: {{date}}
Status: PAID IN FULL

We look forward to hosting you! Download your receipt or voucher anytime from your customer portal.

Warm regards,
Finance & Operations`
  },
  {
    key: 'guide_assigned',
    label: 'Guide / Driver Assigned',
    defaultSubject: 'Guide Assigned for Your Tour: {{tourTitle}} on {{date}}',
    defaultBody: `Hello {{customerName}},

Your dedicated guide and driver have been assigned for {{tourTitle}} on {{date}}.

Guide Name: {{guideName}}
Guide WhatsApp: {{guideWhatsapp}}

Your guide will contact you prior to pickup. Please ensure your WhatsApp is active. Have an unforgettable adventure!

Best regards,
Tour Operations Team`
  },
  {
    key: 'admin_new_booking',
    label: 'Admin Alert: New Booking',
    defaultSubject: 'New Booking Alert: #{{bookingId}} - {{customerName}}',
    defaultBody: `Admin Alert: A new booking has been placed on your website!

Booking Reference: #{{bookingId}}
Guest: {{customerName}}
Tour: {{tourTitle}}
Date: {{date}} at {{time}}
Guests: {{guests}}
Total: {{totalAmount}} ({{paymentMethod}})
Pickup: {{pickupAddress}}

Check your admin dashboard to review and manage this booking.`
  },
  {
    key: 'review_request',
    label: 'Review Request',
    defaultSubject: 'How was your adventure? Review {{tourTitle}}',
    defaultBody: `Hi {{customerName}},

We hope you had a wonderful adventure on {{tourTitle}}!

Your feedback helps us continuously deliver exceptional journeys. Please take 60 seconds to share your experience with fellow travelers.

Thank you for exploring with us!
Warm regards,
Customer Success Team`
  },
  {
    key: 'booking_cancelled',
    label: 'Booking Cancelled',
    defaultSubject: 'Booking Cancellation: #{{bookingId}} - {{tourTitle}}',
    defaultBody: `Dear {{customerName}},

This confirms that booking #{{bookingId}} for {{tourTitle}} on {{date}} has been cancelled.

If a refund is applicable based on the cancellation policy, it will be processed to your original payment method. For questions, contact {{supportPhone}}.

Warm regards,
Reservations Support`
  }
];

export const CommunicationManager: React.FC<CommunicationManagerProps> = ({ initialTab = 'email' }) => {
  const resolveInitialTab = (tab?: string): 'email' | 'whatsapp' | 'gemini' => {
    if (tab === 'ai' || tab === 'gemini') return 'gemini';
    if (tab === 'whatsapp') return 'whatsapp';
    return 'email';
  };
  const [activeTab, setActiveTab] = useState<'email' | 'whatsapp' | 'gemini'>(() => resolveInitialTab(initialTab));

  useEffect(() => {
    if (initialTab) {
      setActiveTab(resolveInitialTab(initialTab));
    }
  }, [initialTab]);
  const [settings, setSettings] = useState<CommunicationSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<{ success: boolean; message: string } | null>(null);

  // Email Tester State
  const [testEmailLoading, setTestEmailLoading] = useState(false);
  const [testEmailStatus, setTestEmailStatus] = useState<{ success: boolean; message: string } | null>(null);
  const [testEmailCustomTo, setTestEmailCustomTo] = useState('');

  // Email Template Editor State
  const [selectedEmailTpl, setSelectedEmailTpl] = useState<EmailTemplateKey>('booking_confirmed');
  const [previewWithData, setPreviewWithData] = useState(true);

  // WhatsApp Testing State
  const [testWhatsAppLoading, setTestWhatsAppLoading] = useState(false);
  const [testWhatsAppStatus, setTestWhatsAppStatus] = useState<{ success: boolean; message: string } | null>(null);

  // Whapi Tester State
  const [showWhapiToken, setShowWhapiToken] = useState(false);
  const [showWautomationKey, setShowWautomationKey] = useState(false);
  const [whapiTestPhone, setWhapiTestPhone] = useState('');
  const [whapiTestMessage, setWhapiTestMessage] = useState('This is a diagnostic test message dispatched via WhatsApp automation.');
  const [whapiHealthStatus, setWhapiHealthStatus] = useState<any>(null);
  const [whapiHealthLoading, setWhapiHealthLoading] = useState(false);

  // WABA Tester State
  const [wabaTestPhone, setWabaTestPhone] = useState('');
  const [wabaTestMode, setWabaTestMode] = useState<'template' | 'text'>('template');
  const [wabaTestTemplateName, setWabaTestTemplateName] = useState('');
  const [wabaTestLanguage, setWabaTestLanguage] = useState('id');
  const [wabaTestBody, setWabaTestBody] = useState('This is a test notification sent from your admin panel.');

  // OpenWA Session State
  const [waSessionStatus, setWaSessionStatus] = useState<any>(null);
  const [waSessionLoading, setWaSessionLoading] = useState(false);
  const [waQrCode, setWaQrCode] = useState<string | null>(null);
  const [waActionMessage, setWaActionMessage] = useState<string | null>(null);

  // Gemini API & Connection Checker State
  const [showGeminiKey, setShowGeminiKey] = useState(false);
  const [testGeminiLoading, setTestGeminiLoading] = useState(false);
  const [testGeminiResult, setTestGeminiResult] = useState<{
    success: boolean;
    message?: string;
    error?: string;
    model?: string;
    keyMode?: string;
    latencyMs?: number;
    sampleResponse?: string;
    platformFallbackActive?: boolean;
    notice?: string;
  } | null>(null);

  // Load Settings from Firestore
  useEffect(() => {
    const fetchSettings = async () => {
      const defaults: CommunicationSettings = {
        id: 'settings',
        emailProvider: 'resend',
        senderEmail: 'booking@tripbone.com',
        senderName: 'Tripbone Bookings',
        adminNotificationEmail: import.meta.env.VITE_ADMIN_EMAIL || 'baliadventours@gmail.com',
        adminNotificationPhone: '+628123456789',
        whatsappEnabled: false,
        whatsappProvider: 'whapi',
        wautomationApiKey: '',
        wautomationBaseUrl: 'https://wautomation.ai.studio',
        wautomationInstanceId: '',
        wautomationWebhookSecret: '',
        wabaAccessToken: '',
        wabaPhoneNumberId: '',
        wabaTemplateName: 'booking_confirmation',
        wabaLanguageCode: 'id',
        wabaVerifyToken: 'tripbone_verify',
        whapiToken: '',
        whapiApiUrl: 'https://gate.whapi.cloud',
        whapiChannelId: '',
        whapiWebhookUrl: '',
        whapiProxyUrl: '',
        whapiAutoDownload: {
          image: true,
          audio: true,
          voice: true,
          video: true,
          document: true,
          sticker: true
        },
        geminiApiKey: '',
        imgbbApiKey: '',
        whatsappTemplates: {
          booking_confirmation: {
            message: "Halo {{customerName}}, booking anda untuk {{tourTitle}} pada tanggal {{date}} telah dikonfirmasi. Booking ID: {{bookingId}}",
            enabled: true
          },
          booking_status_updated: {
            message: "Halo {{customerName}}, status booking anda {{bookingId}} telah diperbarui menjadi: {{status}}",
            enabled: true
          },
          admin_notification: {
            message: "New Booking Alert! {{customerName}} booked {{tourTitle}} for {{date}}. Total: {{totalAmount}}",
            enabled: true
          },
          guide_assigned: {
            message: "*Guide Assigned*\n\nHello {{customerName}}, we have assigned a guide for {{tourTitle}} on {{date}}.\n\n*Guide:* {{guideName}}\n*WhatsApp:* {{guideWhatsapp}}\n\nHave a great trip!",
            enabled: true
          }
        },
        templates: {} as any
      };

      // Populate default email templates
      const defaultTemplates: any = {};
      EMAIL_TEMPLATE_DEFS.forEach(def => {
        defaultTemplates[def.key] = {
          subject: def.defaultSubject,
          body: def.defaultBody,
          enabled: true
        };
      });
      defaults.templates = defaultTemplates;

      try {
        const tenantId = getActiveTenantId() || 'global';
        const docRef = doc(db, 'communicationSettings', tenantId);
        const snap = await getDoc(docRef);

        if (snap.exists()) {
          const data = snap.data() as any;
          setSettings({
            ...defaults,
            ...data,
            whatsappTemplates: {
              ...defaults.whatsappTemplates,
              ...(data.whatsappTemplates || {})
            },
            templates: {
              ...defaults.templates,
              ...(data.templates || {})
            }
          });
        } else {
          setSettings(defaults);
        }
      } catch (err: any) {
        console.error('Error fetching communication settings:', err);
        setSettings(defaults);
      } finally {
        setLoading(false);
      }
    };
    fetchSettings();
  }, []);

  const handleSave = async (e?: FormEvent) => {
    if (e) e.preventDefault();
    if (!settings) return;
    setIsSaving(true);
    setSaveStatus(null);
    try {
      const cleanSettings = JSON.parse(JSON.stringify(settings));
      const tenantId = getActiveTenantId() || 'global';
      await setDoc(doc(db, 'communicationSettings', tenantId), cleanSettings, { merge: true });
      setSaveStatus({ success: true, message: "Communication settings saved successfully!" });
      setTimeout(() => setSaveStatus(null), 5000);
    } catch (err: any) {
      console.error(err);
      setSaveStatus({ success: false, message: `Error saving settings: ${err.message || err}` });
    } finally {
      setIsSaving(false);
    }
  };

  // 1. Send Test Email
  const handleSendTestEmail = async () => {
    if (!settings) return;
    setTestEmailLoading(true);
    setTestEmailStatus(null);
    const targetEmail = testEmailCustomTo.trim() || settings.adminNotificationEmail;
    try {
      const idToken = auth.currentUser ? await auth.currentUser.getIdToken() : null;
      const response = await fetch('/api/send-email', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          ...(idToken ? { 'Authorization': `Bearer ${idToken}` } : {})
        },
        body: JSON.stringify({
          to: targetEmail,
          subject: `Connection Test (${settings.emailProvider.toUpperCase()}) - ${settings.senderName || 'Storefront'}`,
          tenantId: getActiveTenantId() || 'global',
          html: `<div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; padding: 24px; border: 2px solid #ea580c; border-radius: 12px; max-width: 540px; margin: 0 auto; color: #1e293b;">
            <h2 style="color: #ea580c; margin-top: 0;">Email Connection Test: SUCCESS</h2>
            <p>Your transactional email engine is functioning perfectly!</p>
            <p><strong>Configured Provider:</strong> ${settings.emailProvider.toUpperCase()}</p>
            <p><strong>Sender Email:</strong> ${settings.senderEmail}</p>
            <p><strong>Recipient:</strong> ${targetEmail}</p>
            <p style="color: #64748b; font-size: 13px;">Sent from your Tripbone Admin Panel at ${new Date().toLocaleString()}</p>
          </div>`,
          type: 'test'
        })
      });

      let data;
      const contentType = response.headers.get("content-type");
      if (contentType && contentType.includes("application/json")) {
        data = await response.json();
      } else {
        const text = await response.text();
        data = { success: false, error: text || 'Server returned non-JSON response.' };
      }

      if (response.ok && data.success) {
        if (data.skipped) {
          setTestEmailStatus({ 
            success: false, 
            message: `Email was skipped because provider is 'none'. Select a provider (e.g. Resend, Gmail SMTP, Mailjet), save settings, then test again.`
          });
        } else {
          setTestEmailStatus({ 
            success: true, 
            message: `Test email successfully dispatched to ${targetEmail}! Please check your inbox and spam folder.` 
          });
        }
      } else {
        setTestEmailStatus({ 
          success: false, 
          message: data.error || 'Failed to dispatch test email. Please check your credentials.' 
        });
      }
    } catch (error: any) {
      setTestEmailStatus({ success: false, message: error.message || 'An unexpected network error occurred.' });
    } finally {
      setTestEmailLoading(false);
    }
  };

  // 2. WhatsApp Handlers
  const handleCheckWhapiHealth = async () => {
    if (!settings?.whapiToken) {
      setTestWhatsAppStatus({ success: false, message: 'Please provide a Whapi API Token first in WhatsApp Settings.' });
      return;
    }
    setWhapiHealthLoading(true);
    try {
      const idToken = auth.currentUser ? await auth.currentUser.getIdToken() : null;
      const res = await fetch('/api/whatsapp/whapi-health', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(idToken ? { 'Authorization': `Bearer ${idToken}` } : {})
        },
        body: JSON.stringify({
          token: settings.whapiToken,
          apiUrl: settings.whapiApiUrl || 'https://gate.whapi.cloud',
          tenantId: getActiveTenantId()
        })
      });
      const data = await res.json();
      setWhapiHealthStatus(data);
      if (res.ok && data.success) {
        setTestWhatsAppStatus({
          success: true,
          message: `Whapi Channel status: ${String(data.status).toUpperCase()}! Gateway verified successfully.`
        });
      } else {
        setTestWhatsAppStatus({
          success: false,
          message: data.error || 'Failed to verify Whapi channel status.'
        });
      }
    } catch (err: any) {
      setTestWhatsAppStatus({ success: false, message: err.message || 'Error checking Whapi health.' });
    } finally {
      setWhapiHealthLoading(false);
    }
  };

  const handleSendWhapiPlayground = async () => {
    if (!settings) return;
    const phoneToUse = whapiTestPhone.trim() || settings.adminNotificationPhone;
    if (!phoneToUse) {
      setTestWhatsAppStatus({ success: false, message: 'Please specify a recipient phone number first.' });
      return;
    }
    if (!settings.whapiToken) {
      setTestWhatsAppStatus({ success: false, message: 'Please configure your Whapi API Token first.' });
      return;
    }
    setTestWhatsAppLoading(true);
    setTestWhatsAppStatus(null);
    try {
      const idToken = auth.currentUser ? await auth.currentUser.getIdToken() : null;
      const response = await fetch('/api/send-whatsapp', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(idToken ? { 'Authorization': `Bearer ${idToken}` } : {})
        },
        body: JSON.stringify({
          receiver: phoneToUse,
          customMessage: whapiTestMessage.trim(),
          provider: 'whapi',
          whapiToken: settings.whapiToken,
          whapiApiUrl: settings.whapiApiUrl || 'https://gate.whapi.cloud',
          whapiChannelId: settings.whapiChannelId,
          whapiProxyUrl: settings.whapiProxyUrl,
          tenantId: getActiveTenantId()
        })
      });
      const data = await response.json();
      if (response.ok && data.success) {
        setTestWhatsAppStatus({
          success: true,
          message: `Message dispatched via Whapi.cloud to ${phoneToUse}! Check WhatsApp on recipient device.`
        });
      } else {
        setTestWhatsAppStatus({
          success: false,
          message: data.error || 'Whapi message dispatch failed.'
        });
      }
    } catch (err: any) {
      setTestWhatsAppStatus({ success: false, message: err.message || 'An unexpected error occurred.' });
    } finally {
      setTestWhatsAppLoading(false);
    }
  };

  const handleSendWabaPlayground = async () => {
    if (!settings) return;
    const phoneToUse = wabaTestPhone.trim() || settings.adminNotificationPhone;
    if (!phoneToUse) {
      setTestWhatsAppStatus({ success: false, message: 'Please specify a recipient phone number first.' });
      return;
    }
    setTestWhatsAppLoading(true);
    setTestWhatsAppStatus(null);
    try {
      const idToken = auth.currentUser ? await auth.currentUser.getIdToken() : null;
      const bodyData: any = {
        receiver: phoneToUse,
        type: 'custom_waba_test',
        provider: 'waba',
        wabaAccessToken: settings.wabaAccessToken,
        wabaPhoneNumberId: settings.wabaPhoneNumberId,
        customMessage: wabaTestBody.trim(),
        tenantId: getActiveTenantId()
      };
      if (wabaTestMode === 'template') {
        bodyData.wabaTemplateName = wabaTestTemplateName.trim() || settings.wabaTemplateName || 'booking_confirmation';
        bodyData.wabaLanguageCode = wabaTestLanguage.trim() || settings.wabaLanguageCode || 'id';
      }
      const response = await fetch('/api/send-whatsapp', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          ...(idToken ? { 'Authorization': `Bearer ${idToken}` } : {})
        },
        body: JSON.stringify(bodyData)
      });
      const data = await response.json();
      if (response.ok && data.success) {
        setTestWhatsAppStatus({ 
          success: true, 
          message: `WABA test message successfully sent to ${phoneToUse}! Mode: ${wabaTestMode.toUpperCase()}.` 
        });
      } else {
        setTestWhatsAppStatus({ success: false, message: data.error || 'WABA message dispatch failed.' });
      }
    } catch (error: any) {
      setTestWhatsAppStatus({ success: false, message: error.message || 'An unexpected error occurred.' });
    } finally {
      setTestWhatsAppLoading(false);
    }
  };

  const handleSendWautomationPlayground = async () => {
    if (!settings) return;
    const phoneToUse = whapiTestPhone.trim() || settings.adminNotificationPhone;
    if (!phoneToUse) {
      setTestWhatsAppStatus({ success: false, message: 'Please specify a recipient phone number first.' });
      return;
    }
    if (!settings.wautomationApiKey) {
      setTestWhatsAppStatus({ success: false, message: 'Please configure your WAutomation API Key first.' });
      return;
    }
    setTestWhatsAppLoading(true);
    setTestWhatsAppStatus(null);
    try {
      const idToken = auth.currentUser ? await auth.currentUser.getIdToken() : null;
      const response = await fetch('/api/send-whatsapp', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(idToken ? { 'Authorization': `Bearer ${idToken}` } : {})
        },
        body: JSON.stringify({
          receiver: phoneToUse,
          customMessage: whapiTestMessage.trim() || 'Hello! Automated test message from Tripbone.',
          provider: 'wautomation',
          wautomationApiKey: settings.wautomationApiKey,
          wautomationBaseUrl: settings.wautomationBaseUrl || 'https://wautomation.ai.studio',
          wautomationInstanceId: settings.wautomationInstanceId,
          tenantId: getActiveTenantId()
        })
      });
      const data = await response.json();
      if (response.ok && data.success) {
        setTestWhatsAppStatus({
          success: true,
          message: `Message dispatched via WAutomation to ${phoneToUse}! Check recipient WhatsApp.`
        });
      } else {
        setTestWhatsAppStatus({
          success: false,
          message: data.error || 'WAutomation message dispatch failed.'
        });
      }
    } catch (err: any) {
      setTestWhatsAppStatus({ success: false, message: err.message || 'An unexpected error occurred.' });
    } finally {
      setTestWhatsAppLoading(false);
    }
  };

  const handleCheckWhatsAppStatus = async () => {
    setWaSessionLoading(true);
    setWaActionMessage(null);
    try {
      const user = auth.currentUser;
      const idToken = user ? await user.getIdToken() : '';
      const res = await fetch('/api/whatsapp-status', {
        headers: { 'Authorization': `Bearer ${idToken}` }
      });
      const data = await res.json();
      if (data.success) {
        setWaSessionStatus(data.data);
        if (data.data?.status === 'qr_ready') {
          const qrRes = await fetch('/api/whatsapp-qr', {
            headers: { 'Authorization': `Bearer ${idToken}` }
          });
          const qrData = await qrRes.json();
          if (qrData.success && qrData.data?.qrCode) {
            setWaQrCode(qrData.data.qrCode);
          }
        } else {
          setWaQrCode(null);
        }
      } else {
        setWaActionMessage(`Error: ${data.error}`);
        setWaSessionStatus({ status: 'failed', error: data.error });
      }
    } catch (err: any) {
      setWaActionMessage(`Error: ${err.message}`);
    } finally {
      setWaSessionLoading(false);
    }
  };

  const handleStartWhatsAppSession = async () => {
    setWaSessionLoading(true);
    setWaActionMessage("Starting session, please wait...");
    setWaQrCode(null);
    try {
      const user = auth.currentUser;
      const idToken = user ? await user.getIdToken() : '';
      const res = await fetch('/api/whatsapp-start', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${idToken}` }
      });
      const data = await res.json();
      if (data.success) {
        setWaActionMessage("Session requested. Refreshing status...");
        setTimeout(() => handleCheckWhatsAppStatus(), 1500);
      } else {
        setWaActionMessage(`Failed to start: ${data.error}`);
      }
    } catch (err: any) {
      setWaActionMessage(`Error: ${err.message}`);
    } finally {
      setWaSessionLoading(false);
    }
  };

  // 3. Gemini Connection Checker
  const handleCheckGeminiConnection = async () => {
    const keyToTest = settings?.geminiApiKey?.trim() || '';
    setTestGeminiLoading(true);
    setTestGeminiResult(null);
    try {
      const res = await fetch('/api/gemini/test-connection', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          apiKey: keyToTest,
          tenantId: getActiveTenantId() || undefined
        })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setTestGeminiResult({
          success: true,
          message: data.message || "Successfully connected to Google Gemini API!",
          model: data.model || "gemini-3.8-flash",
          keyMode: data.keyMode,
          latencyMs: data.latencyMs,
          sampleResponse: data.sampleResponse || "CONNECTED"
        });
      } else {
        setTestGeminiResult({
          success: false,
          error: data.error || "Connection failed. Please verify that your Gemini API key is valid.",
          keyMode: data.keyMode,
          platformFallbackActive: data.platformFallbackActive,
          notice: data.notice
        });
      }
    } catch (err: any) {
      setTestGeminiResult({
        success: false,
        error: err.message || "Network error while connecting to Gemini test endpoint."
      });
    } finally {
      setTestGeminiLoading(false);
    }
  };

  // Template change helpers
  const handleEmailTemplateChange = (key: EmailTemplateKey, field: 'subject' | 'body' | 'enabled', val: any) => {
    if (!settings) return;
    const current = settings.templates?.[key] || {
      subject: EMAIL_TEMPLATE_DEFS.find(d => d.key === key)?.defaultSubject || '',
      body: EMAIL_TEMPLATE_DEFS.find(d => d.key === key)?.defaultBody || '',
      enabled: true
    };
    setSettings({
      ...settings,
      templates: {
        ...settings.templates,
        [key]: {
          ...current,
          [field]: val
        }
      }
    });
  };

  const insertMergeTagIntoBody = (tag: string) => {
    if (!settings) return;
    const current = settings.templates?.[selectedEmailTpl] || {
      subject: EMAIL_TEMPLATE_DEFS.find(d => d.key === selectedEmailTpl)?.defaultSubject || '',
      body: EMAIL_TEMPLATE_DEFS.find(d => d.key === selectedEmailTpl)?.defaultBody || '',
      enabled: true
    };
    handleEmailTemplateChange(selectedEmailTpl, 'body', current.body + ` ${tag} `);
  };

  const insertMergeTagIntoSubject = (tag: string) => {
    if (!settings) return;
    const current = settings.templates?.[selectedEmailTpl] || {
      subject: EMAIL_TEMPLATE_DEFS.find(d => d.key === selectedEmailTpl)?.defaultSubject || '',
      body: EMAIL_TEMPLATE_DEFS.find(d => d.key === selectedEmailTpl)?.defaultBody || '',
      enabled: true
    };
    handleEmailTemplateChange(selectedEmailTpl, 'subject', current.subject + ` ${tag}`);
  };

  const handleWhatsAppTemplateChange = (type: keyof CommunicationSettings['whatsappTemplates'], field: 'message' | 'enabled', value: any) => {
    if (!settings) return;
    const currentTemplates = settings.whatsappTemplates || {} as any;
    const currentType = (currentTemplates as any)[type] || { message: '', enabled: true };
    setSettings({
      ...settings,
      whatsappTemplates: {
        ...currentTemplates,
        [type]: {
          ...currentType,
          [field]: value
        }
      }
    });
  };

  // Preview renderer with mock data
  const renderMockEmail = (text?: string) => {
    if (!text || typeof text !== 'string') return '';
    if (!previewWithData) return text;
    return text
      .replace(/{{customerName}}/g, 'Sarah Jenkins')
      .replace(/{{tourTitle}}/g, 'Mount Batur Sunrise Trek & Hot Springs')
      .replace(/{{bookingId}}/g, 'TRIP-882194')
      .replace(/{{date}}/g, 'Tomorrow, 04:30 AM')
      .replace(/{{time}}/g, '04:30 AM')
      .replace(/{{guests}}/g, '2 Adults')
      .replace(/{{totalAmount}}/g, '$130.00 USD')
      .replace(/{{paymentMethod}}/g, 'Stripe Card (Visa •••• 4242)')
      .replace(/{{pickupAddress}}/g, 'The Kayon Jungle Resort, Ubud (Room 204)')
      .replace(/{{paymentInstructions}}/g, 'Bank Mandiri Acc: 145-00-192837-1 (A/N Bali Adventours)')
      .replace(/{{supportPhone}}/g, '+62 812-3456-7890')
      .replace(/{{whatsappLink}}/g, 'https://wa.me/6281234567890')
      .replace(/{{guideName}}/g, 'Wayan Suparta')
      .replace(/{{guideWhatsapp}}/g, '+62 813-9876-5432');
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-20 text-slate-500 gap-3">
        <Loader2 className="w-6 h-6 animate-spin text-slate-600" />
        <span className="text-xs font-medium text-slate-500">Loading communication settings...</span>
      </div>
    );
  }

  if (!settings) return null;

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-16">
      {/* Top Header & Save Action */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900 tracking-tight">
            Communication Settings
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Manage transactional email delivery, WhatsApp automations, and AI integration credentials.
          </p>
        </div>

        <button
          type="button"
          onClick={() => handleSave()}
          disabled={isSaving}
          className="h-9 px-4 bg-slate-900 hover:bg-slate-800 text-white font-medium text-xs rounded-lg transition-colors flex items-center gap-2 shrink-0 cursor-pointer disabled:opacity-50 whitespace-nowrap"
        >
          {isSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
          <span>{isSaving ? "Saving..." : "Save Settings"}</span>
        </button>
      </div>

      {saveStatus && (
        <div className={cn(
          "px-4 py-3 rounded-xl border flex items-center gap-2.5 text-xs font-medium animate-in fade-in duration-200",
          saveStatus.success ? "bg-emerald-50 border-emerald-200 text-emerald-800" : "bg-rose-50 border-rose-200 text-rose-800"
        )}>
          {saveStatus.success ? <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" /> : <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />}
          <span>{saveStatus.message}</span>
        </div>
      )}

      {/* 3 Independent Tabs Navigation Bar */}
      <div className="bg-slate-100 p-1 rounded-xl border border-slate-200/80">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-1">
          {/* Tab 1: Email Setting */}
          <button
            type="button"
            onClick={() => setActiveTab('email')}
            className={cn(
              "flex items-center justify-center sm:justify-start gap-3 px-3.5 py-2.5 rounded-lg transition-colors text-xs cursor-pointer",
              activeTab === 'email'
                ? "bg-white text-slate-900 shadow-2xs font-semibold"
                : "text-slate-600 hover:text-slate-900 hover:bg-white/60 font-medium"
            )}
          >
            <div className={cn(
              "p-1.5 rounded-md shrink-0",
              activeTab === 'email' ? "bg-slate-900 text-white" : "bg-slate-200/80 text-slate-600"
            )}>
              <Mail className="w-3.5 h-3.5" />
            </div>
            <div className="text-left">
              <span className="block leading-tight">Email & Templates</span>
              <span className="text-[11px] text-slate-500 font-normal block">Providers, testing & editor</span>
            </div>
          </button>

          {/* Tab 2: WhatsApp Automation */}
          <button
            type="button"
            onClick={() => setActiveTab('whatsapp')}
            className={cn(
              "flex items-center justify-center sm:justify-start gap-3 px-3.5 py-2.5 rounded-lg transition-colors text-xs cursor-pointer",
              activeTab === 'whatsapp'
                ? "bg-white text-slate-900 shadow-2xs font-semibold"
                : "text-slate-600 hover:text-slate-900 hover:bg-white/60 font-medium"
            )}
          >
            <div className={cn(
              "p-1.5 rounded-md shrink-0",
              activeTab === 'whatsapp' ? "bg-slate-900 text-white" : "bg-slate-200/80 text-slate-600"
            )}>
              <Phone className="w-3.5 h-3.5" />
            </div>
            <div className="text-left">
              <span className="block leading-tight">WhatsApp Automation</span>
              <span className="text-[11px] text-slate-500 font-normal block">Whapi, WABA & OpenWA</span>
            </div>
          </button>

          {/* Tab 3: Gemini API Key + Connection Checker */}
          <button
            type="button"
            onClick={() => setActiveTab('gemini')}
            className={cn(
              "flex items-center justify-center sm:justify-start gap-3 px-3.5 py-2.5 rounded-lg transition-colors text-xs cursor-pointer",
              activeTab === 'gemini'
                ? "bg-white text-slate-900 shadow-2xs font-semibold"
                : "text-slate-600 hover:text-slate-900 hover:bg-white/60 font-medium"
            )}
          >
            <div className={cn(
              "p-1.5 rounded-md shrink-0",
              activeTab === 'gemini' ? "bg-slate-900 text-white" : "bg-slate-200/80 text-slate-600"
            )}>
              <Cpu className="w-3.5 h-3.5" />
            </div>
            <div className="text-left">
              <span className="block leading-tight">Gemini AI & Media</span>
              <span className="text-[11px] text-slate-500 font-normal block">API keys & diagnostics</span>
            </div>
          </button>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* TAB 1: EMAIL SETTING, PROVIDER, TESTING & TEMPLATE EDITOR */}
      {/* ========================================================================= */}
      {activeTab === 'email' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          {/* 1.1 Email Connection Tester Card */}
          <div className="bg-white border border-slate-200/80 rounded-xl p-6 shadow-2xs space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-100">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <span>Live Diagnostic</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono text-slate-700 uppercase">{settings.emailProvider || 'resend'}</span>
                </div>
                <h3 className="text-sm font-semibold text-slate-900">Email Connection Tester</h3>
                <p className="text-xs text-slate-500 max-w-xl">
                  Dispatch a test email through your active provider without creating dummy bookings.
                </p>
              </div>

              <button
                type="button"
                onClick={handleSendTestEmail}
                disabled={testEmailLoading || settings.emailProvider === 'none'}
                className="h-9 px-4 bg-slate-900 hover:bg-slate-800 text-white rounded-lg font-medium text-xs transition-colors flex items-center gap-2 shrink-0 cursor-pointer disabled:opacity-50 whitespace-nowrap"
              >
                {testEmailLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                <span>{testEmailLoading ? "Sending..." : "Send Test Email"}</span>
              </button>
            </div>

            <div className="max-w-md space-y-1.5">
              <label className="text-xs font-medium text-slate-700 block">
                Send Test To (Email Address)
              </label>
              <input
                type="email"
                value={testEmailCustomTo}
                onChange={e => setTestEmailCustomTo(e.target.value)}
                placeholder={settings.adminNotificationEmail || 'baliadventours@gmail.com'}
                className="w-full h-9 bg-white border border-slate-200 rounded-lg px-3 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-400"
              />
              <p className="text-[11px] text-slate-500">Leave blank to dispatch directly to your Admin Notification Email.</p>
            </div>

            {testEmailStatus && (
              <div className={cn(
                "p-3.5 rounded-lg border text-xs flex items-start gap-2.5",
                testEmailStatus.success ? "bg-emerald-50 border-emerald-200 text-emerald-900" : "bg-rose-50 border-rose-200 text-rose-900"
              )}>
                {testEmailStatus.success ? <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" /> : <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />}
                <div className="space-y-0.5">
                  <p className="font-semibold">{testEmailStatus.success ? "Test dispatched successfully" : "Connection or dispatch error"}</p>
                  <p className="leading-relaxed opacity-90">{testEmailStatus.message}</p>
                </div>
              </div>
            )}
          </div>

          {/* 1.2 Provider Configuration Card */}
          <div className="bg-white border border-slate-200/80 rounded-xl p-6 shadow-2xs space-y-5">
            <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
              <div className="h-9 w-9 bg-slate-100 rounded-lg flex items-center justify-center text-slate-700 shrink-0">
                <Mail className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-slate-900">Email Provider & Sender Identity</h3>
                <p className="text-xs text-slate-500">Select which SMTP or transactional API provider delivers guest confirmations and vouchers.</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {/* Provider Selection */}
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-700">Email Gateway Provider</label>
                <select
                  value={settings.emailProvider}
                  onChange={e => setSettings({ ...settings, emailProvider: e.target.value as any })}
                  className="w-full h-9 px-3 bg-white border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-none focus:border-slate-400 cursor-pointer"
                >
                  <option value="none">Disabled (No Emails Sent)</option>
                  <option value="resend">Resend (Recommended — 3,000 Free/Mo)</option>
                  <option value="sendgrid">SendGrid</option>
                  <option value="brevo">Brevo (Sendinblue)</option>
                  <option value="gmail">Gmail SMTP (Direct App Password)</option>
                  <option value="mailjet">Mailjet</option>
                  <option value="enginemailer">Enginemailer</option>
                </select>
              </div>

              {/* Sender Name */}
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-700">Sender Display Name</label>
                <input
                  type="text"
                  value={settings.senderName}
                  onChange={e => setSettings({ ...settings, senderName: e.target.value })}
                  placeholder="e.g. Bali Adventours"
                  className="w-full h-9 px-3 bg-white border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-none focus:border-slate-400"
                />
              </div>

              {/* Sender Email */}
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-700">Sender Email Address</label>
                <input
                  type="email"
                  value={settings.senderEmail}
                  onChange={e => setSettings({ ...settings, senderEmail: e.target.value })}
                  placeholder="e.g. booking@yourdomain.com"
                  className="w-full h-9 px-3 bg-white border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-none focus:border-slate-400"
                />
              </div>

              {/* Admin Notification Email */}
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-700">Admin Notification Email</label>
                <input
                  type="email"
                  value={settings.adminNotificationEmail}
                  onChange={e => setSettings({ ...settings, adminNotificationEmail: e.target.value })}
                  placeholder="e.g. admin@yourdomain.com"
                  className="w-full h-9 px-3 bg-white border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-none focus:border-slate-400"
                />
                <p className="text-[11px] text-slate-500">New bookings, inquiry alerts, and waiver forms notify this address.</p>
              </div>

              {/* Provider-Specific Keys */}
              {settings.emailProvider === 'gmail' && (
                <>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-slate-700">Gmail User Address</label>
                    <input
                      type="email"
                      value={settings.gmailUser || ''}
                      onChange={e => setSettings({ ...settings, gmailUser: e.target.value })}
                      placeholder="baliadventours@gmail.com"
                      className="w-full h-9 px-3 bg-white border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-none focus:border-slate-400"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-slate-700">Gmail 16-Char App Password</label>
                    <input
                      type="password"
                      value={settings.gmailAppPassword || ''}
                      onChange={e => setSettings({ ...settings, gmailAppPassword: e.target.value })}
                      placeholder="abcd efgh ijkl mnop"
                      className="w-full h-9 px-3 bg-white border border-slate-200 rounded-lg text-xs font-mono text-slate-900 focus:outline-none focus:border-slate-400"
                    />
                  </div>
                </>
              )}

              {['resend', 'sendgrid', 'brevo', 'mailjet', 'enginemailer'].includes(settings.emailProvider || '') && (
                <div className="space-y-1.5 col-span-1 md:col-span-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-medium text-slate-700">{(settings.emailProvider || 'API').toUpperCase()} API Key</label>
                    <span className="text-[11px] text-emerald-700 font-medium">Encrypted at rest</span>
                  </div>
                  <input
                    type="password"
                    value={settings.emailApiKey || ''}
                    onChange={e => setSettings({ ...settings, emailApiKey: e.target.value })}
                    placeholder={`Enter your ${(settings.emailProvider || 'provider').toUpperCase()} API Key`}
                    className="w-full h-9 px-3 bg-white border border-slate-200 rounded-lg text-xs font-mono text-slate-900 focus:outline-none focus:border-slate-400"
                  />
                </div>
              )}
            </div>
          </div>

          {/* 1.3 Email Template Editor */}
          <div className="bg-white border border-slate-200/80 rounded-xl p-6 shadow-2xs space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="h-9 w-9 bg-slate-100 rounded-lg flex items-center justify-center text-slate-700 shrink-0">
                  <FileText className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">Email Template Editor</h3>
                  <p className="text-xs text-slate-500">Customize subject lines and message copy dispatched for each customer milestone.</p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPreviewWithData(!previewWithData)}
                  className="h-8 px-3 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Eye className="w-3.5 h-3.5 text-slate-600" />
                  <span>{previewWithData ? "Showing Sample Data" : "Showing Raw Tags"}</span>
                </button>
              </div>
            </div>

            {/* Template Selector Controls */}
            <div className="flex flex-wrap gap-1.5">
              {EMAIL_TEMPLATE_DEFS.map(def => {
                const isSelected = selectedEmailTpl === def.key;
                const isTplEnabled = settings.templates?.[def.key]?.enabled !== false;
                return (
                  <button
                    key={def.key}
                    type="button"
                    onClick={() => setSelectedEmailTpl(def.key)}
                    className={cn(
                      "px-3 py-1.5 rounded-lg text-xs font-medium transition-colors flex items-center gap-2 cursor-pointer border whitespace-nowrap",
                      isSelected
                        ? "bg-slate-900 text-white border-slate-900"
                        : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                    )}
                  >
                    <span className={cn("h-1.5 w-1.5 rounded-full", isTplEnabled ? "bg-emerald-500" : "bg-slate-300")} />
                    <span>{def.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Merge Tag Buttons */}
            <div className="p-3.5 bg-slate-50/70 border border-slate-200/80 rounded-lg space-y-2">
              <span className="text-xs font-medium text-slate-700 flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-slate-500" />
                Insert dynamic merge tags:
              </span>
              <div className="flex flex-wrap gap-1.5">
                {MERGE_TAGS.map(item => (
                  <button
                    key={item.tag}
                    type="button"
                    onClick={() => insertMergeTagIntoBody(item.tag)}
                    title={item.description}
                    className="px-2 py-1 bg-white hover:bg-slate-100 text-slate-700 hover:text-slate-900 rounded-md text-[11px] font-mono border border-slate-200 transition-colors cursor-pointer"
                  >
                    {item.tag}
                  </button>
                ))}
              </div>
            </div>

            {/* Editor Workspace */}
            {(() => {
              const currentTpl = settings.templates?.[selectedEmailTpl] || {
                subject: EMAIL_TEMPLATE_DEFS.find(d => d.key === selectedEmailTpl)?.defaultSubject || '',
                body: EMAIL_TEMPLATE_DEFS.find(d => d.key === selectedEmailTpl)?.defaultBody || '',
                enabled: true
              };

              return (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-1">
                  {/* Left: Inputs */}
                  <div className="space-y-4">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-medium text-slate-700">Subject Line</label>
                        <button
                          type="button"
                          onClick={() => insertMergeTagIntoSubject('{{bookingId}}')}
                          className="text-xs text-slate-600 hover:text-slate-900 font-medium underline underline-offset-2 cursor-pointer"
                        >
                          + Add #&#123;&#123;bookingId&#125;&#125;
                        </button>
                      </div>
                      <input
                        type="text"
                        value={currentTpl.subject}
                        onChange={e => handleEmailTemplateChange(selectedEmailTpl, 'subject', e.target.value)}
                        placeholder="Email Subject Line"
                        className="w-full h-9 px-3 bg-white border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-none focus:border-slate-400"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-medium text-slate-700">Email Message Body</label>
                        <label className="flex items-center gap-2 cursor-pointer text-xs font-medium text-slate-600">
                          <input
                            type="checkbox"
                            checked={currentTpl.enabled}
                            onChange={e => handleEmailTemplateChange(selectedEmailTpl, 'enabled', e.target.checked)}
                            className="rounded accent-slate-900 h-4 w-4 cursor-pointer"
                          />
                          <span>Send this notification</span>
                        </label>
                      </div>
                      <textarea
                        rows={12}
                        value={currentTpl.body}
                        onChange={e => handleEmailTemplateChange(selectedEmailTpl, 'body', e.target.value)}
                        placeholder="Write your email body here..."
                        className="w-full p-3.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-none focus:border-slate-400 leading-relaxed resize-y"
                      />
                    </div>
                  </div>

                  {/* Right: Real-time Live Preview */}
                  <div className="space-y-1.5 flex flex-col">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-medium text-slate-700">Live Customer Preview</label>
                      <span className="text-[11px] text-slate-500">As seen in email clients</span>
                    </div>

                    <div className="flex-1 bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
                      {/* Email Client Header */}
                      <div className="bg-slate-50 px-4 py-3 border-b border-slate-200 space-y-1">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-medium text-slate-700">From: {settings.senderName} &lt;{settings.senderEmail}&gt;</span>
                          <span className="text-slate-400 tabular-nums">Today, {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                        </div>
                        <div className="text-xs font-semibold text-slate-900">
                          Subject: {renderMockEmail(currentTpl.subject)}
                        </div>
                      </div>

                      {/* Email Body */}
                      <div className="p-5 flex-1 bg-white text-xs text-slate-800 leading-relaxed font-sans whitespace-pre-wrap">
                        {renderMockEmail(currentTpl.body)}
                      </div>

                      <div className="bg-slate-50 px-4 py-2 border-t border-slate-100 text-[11px] text-slate-500 flex items-center justify-between">
                        <span>{settings.senderName} transactional notification</span>
                        <span className="text-slate-600 font-medium">Mobile responsive</span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 2: WHATSAPP AUTOMATION */}
      {/* ========================================================================= */}
      {activeTab === 'whatsapp' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          {/* Master Switch & Provider Card */}
          <div className="bg-white border border-slate-200/80 rounded-xl p-6 shadow-2xs space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="h-9 w-9 bg-slate-100 rounded-lg flex items-center justify-center text-slate-700 shrink-0">
                  <Phone className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">WhatsApp Automation Gateway</h3>
                  <p className="text-xs text-slate-500">Send booking confirmations, vouchers, and driver dispatches over WhatsApp.</p>
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input 
                    type="checkbox" 
                    checked={settings.whatsappEnabled} 
                    onChange={e => setSettings({ ...settings, whatsappEnabled: e.target.checked })}
                    className="sr-only peer"
                  />
                  <div className="w-10 h-5 bg-slate-200 peer-checked:bg-slate-900 rounded-full relative transition-colors after:content-[''] after:absolute after:h-4 after:w-4 after:bg-white after:rounded-full after:top-0.5 after:left-0.5 peer-checked:after:translate-x-5 after:transition-transform" />
                  <span className="text-xs font-medium text-slate-700">
                    {settings.whatsappEnabled ? "Active" : "Disabled"}
                  </span>
                </label>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {/* WhatsApp Provider */}
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-700">WhatsApp Gateway Provider</label>
                <select
                  value={settings.whatsappProvider || 'whapi'}
                  onChange={e => setSettings({ ...settings, whatsappProvider: e.target.value as any })}
                  className="w-full h-9 px-3 bg-white border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-none focus:border-slate-400 cursor-pointer"
                >
                  <option value="wautomation">WAutomation (Private Server — wautomation.ai.studio)</option>
                  <option value="whapi">Whapi.cloud (Cloud API Gateway — Quick QR/Token)</option>
                  <option value="waba">Meta WABA (Official WhatsApp Business Platform)</option>
                  <option value="openwa">OpenWA (Self-hosted REST Gateway / Docker)</option>
                </select>
              </div>

              {/* Admin Notification Phone */}
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-700">Admin Notification Phone</label>
                <input
                  type="text"
                  value={settings.adminNotificationPhone || ''}
                  onChange={e => setSettings({ ...settings, adminNotificationPhone: e.target.value })}
                  placeholder="e.g. +628123456789"
                  className="w-full h-9 px-3 bg-white border border-slate-200 rounded-lg text-xs tabular-nums text-slate-900 focus:outline-none focus:border-slate-400"
                />
                <p className="text-[11px] text-slate-500">Receive WhatsApp alerts when customers place bookings.</p>
              </div>

              {/* WAutomation (Private Server) Settings */}
              {settings.whatsappProvider === 'wautomation' && (
                <>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-slate-700">WAutomation Server URL</label>
                    <input
                      type="text"
                      value={settings.wautomationBaseUrl || 'https://wautomation.ai.studio'}
                      onChange={e => setSettings({ ...settings, wautomationBaseUrl: e.target.value })}
                      placeholder="https://wautomation.ai.studio"
                      className="w-full h-9 px-3 bg-white border border-slate-200 rounded-lg text-xs font-mono text-slate-900 focus:outline-none focus:border-slate-400"
                    />
                    <p className="text-[11px] text-slate-500">Default: https://wautomation.ai.studio</p>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-medium text-slate-700">WAutomation API Key (Bearer)</label>
                      <button
                        type="button"
                        onClick={() => setShowWautomationKey(!showWautomationKey)}
                        className="text-xs text-slate-600 hover:text-slate-900 font-medium flex items-center gap-1 cursor-pointer"
                      >
                        {showWautomationKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        {showWautomationKey ? "Hide" : "Show"}
                      </button>
                    </div>
                    <input
                      type={showWautomationKey ? "text" : "password"}
                      value={settings.wautomationApiKey || ''}
                      onChange={e => setSettings({ ...settings, wautomationApiKey: e.target.value })}
                      placeholder="wauto_live_..."
                      className="w-full h-9 px-3 bg-white border border-slate-200 rounded-lg text-xs font-mono text-slate-900 focus:outline-none focus:border-slate-400"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-slate-700">Instance ID (Optional)</label>
                    <input
                      type="text"
                      value={settings.wautomationInstanceId || ''}
                      onChange={e => setSettings({ ...settings, wautomationInstanceId: e.target.value })}
                      placeholder="e.g. t_30641ee5_supportlin_6383"
                      className="w-full h-9 px-3 bg-white border border-slate-200 rounded-lg text-xs font-mono text-slate-900 focus:outline-none focus:border-slate-400"
                    />
                    <p className="text-[11px] text-slate-500">Optional if only one connected WhatsApp line is active.</p>
                  </div>

                  <div className="space-y-1.5 md:col-span-2 lg:col-span-3">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-medium text-slate-700">Webhook Secret (HMAC-SHA256)</label>
                      <span className="text-[11px] text-slate-500 font-mono">Header: x-wautomation-signature</span>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <input
                        type="text"
                        value={settings.wautomationWebhookSecret || ''}
                        onChange={e => setSettings({ ...settings, wautomationWebhookSecret: e.target.value })}
                        placeholder="whsec_..."
                        className="w-full h-9 px-3 bg-white border border-slate-200 rounded-lg text-xs font-mono text-slate-900 focus:outline-none focus:border-slate-400"
                      />
                      <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5">
                        <div className="flex-1 min-w-0">
                          <span className="text-[11px] font-medium text-slate-500 block">Webhook URL</span>
                          <span className="text-xs font-mono text-slate-700 truncate block">
                            {typeof window !== 'undefined' ? `${window.location.origin}/webhooks/whatsapp` : '/webhooks/whatsapp'}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard.writeText(`${window.location.origin}/webhooks/whatsapp`);
                            alert("Webhook URL copied to clipboard!");
                          }}
                          className="h-7 px-2.5 bg-white border border-slate-200 text-slate-700 rounded-md text-xs font-medium hover:bg-slate-100 cursor-pointer shrink-0"
                        >
                          Copy
                        </button>
                      </div>
                    </div>
                  </div>
                </>
              )}

              {/* Whapi Settings */}
              {settings.whatsappProvider === 'whapi' && (
                <>
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-medium text-slate-700">Whapi API Token</label>
                      <button
                        type="button"
                        onClick={() => setShowWhapiToken(!showWhapiToken)}
                        className="text-xs text-slate-600 hover:text-slate-900 font-medium flex items-center gap-1 cursor-pointer"
                      >
                        {showWhapiToken ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        {showWhapiToken ? "Hide" : "Show"}
                      </button>
                    </div>
                    <input
                      type={showWhapiToken ? "text" : "password"}
                      value={settings.whapiToken || ''}
                      onChange={e => setSettings({ ...settings, whapiToken: e.target.value })}
                      placeholder="Permanent Whapi Bearer Token"
                      className="w-full h-9 px-3 bg-white border border-slate-200 rounded-lg text-xs font-mono text-slate-900 focus:outline-none focus:border-slate-400"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-slate-700">Whapi Gateway URL</label>
                    <input
                      type="text"
                      value={settings.whapiApiUrl || 'https://gate.whapi.cloud'}
                      onChange={e => setSettings({ ...settings, whapiApiUrl: e.target.value })}
                      placeholder="https://gate.whapi.cloud"
                      className="w-full h-9 px-3 bg-white border border-slate-200 rounded-lg text-xs font-mono text-slate-900 focus:outline-none focus:border-slate-400"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-slate-700">Whapi Channel ID (Optional)</label>
                    <input
                      type="text"
                      value={settings.whapiChannelId || ''}
                      onChange={e => setSettings({ ...settings, whapiChannelId: e.target.value })}
                      placeholder="e.g. THOROD-C4US9"
                      className="w-full h-9 px-3 bg-white border border-slate-200 rounded-lg text-xs font-mono text-slate-900 focus:outline-none focus:border-slate-400"
                    />
                  </div>
                </>
              )}

              {/* Meta WABA Settings */}
              {settings.whatsappProvider === 'waba' && (
                <>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-slate-700">WABA Access Token</label>
                    <input
                      type="password"
                      value={settings.wabaAccessToken || ''}
                      onChange={e => setSettings({ ...settings, wabaAccessToken: e.target.value })}
                      placeholder="EAAG..."
                      className="w-full h-9 px-3 bg-white border border-slate-200 rounded-lg text-xs font-mono text-slate-900 focus:outline-none focus:border-slate-400"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-slate-700">WABA Phone Number ID</label>
                    <input
                      type="text"
                      value={settings.wabaPhoneNumberId || ''}
                      onChange={e => setSettings({ ...settings, wabaPhoneNumberId: e.target.value })}
                      placeholder="e.g. 109283746501928"
                      className="w-full h-9 px-3 bg-white border border-slate-200 rounded-lg text-xs font-mono text-slate-900 focus:outline-none focus:border-slate-400"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-slate-700">Approved Template Name</label>
                    <input
                      type="text"
                      value={settings.wabaTemplateName || ''}
                      onChange={e => setSettings({ ...settings, wabaTemplateName: e.target.value })}
                      placeholder="booking_confirmation"
                      className="w-full h-9 px-3 bg-white border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-none focus:border-slate-400"
                    />
                  </div>
                </>
              )}

              {/* OpenWA Settings */}
              {settings.whatsappProvider === 'openwa' && (
                <>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-slate-700">OpenWA Dashboard Base URL</label>
                    <input
                      type="text"
                      value={settings.openwaBaseUrl || ''}
                      onChange={e => setSettings({ ...settings, openwaBaseUrl: e.target.value })}
                      placeholder="https://openwa-dashboard.up.railway.app"
                      className="w-full h-9 px-3 bg-white border border-slate-200 rounded-lg text-xs font-mono text-slate-900 focus:outline-none focus:border-slate-400"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-slate-700">Session Name</label>
                    <input
                      type="text"
                      value={settings.openwaSessionId || 'baliadventours'}
                      onChange={e => setSettings({ ...settings, openwaSessionId: e.target.value })}
                      placeholder="baliadventours"
                      className="w-full h-9 px-3 bg-white border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-none focus:border-slate-400"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-slate-700">OpenWA API Key</label>
                    <input
                      type="password"
                      value={settings.openwaApiKey || ''}
                      onChange={e => setSettings({ ...settings, openwaApiKey: e.target.value })}
                      placeholder="Secret API Key"
                      className="w-full h-9 px-3 bg-white border border-slate-200 rounded-lg text-xs font-mono text-slate-900 focus:outline-none focus:border-slate-400"
                    />
                  </div>
                </>
              )}
            </div>
          </div>

          {/* WhatsApp Direct Dispatch & Connection Tester */}
          <div className="bg-white border border-slate-200/80 rounded-xl p-6 shadow-2xs space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <span>WhatsApp Gateway Diagnostic</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono text-slate-700 uppercase">{settings.whatsappProvider || 'whapi'}</span>
                </div>
                <h3 className="text-sm font-semibold text-slate-900">WhatsApp Connection Tester</h3>
                <p className="text-xs text-slate-500 max-w-xl">
                  Verify API handshake and dispatch a live test notification to your target WhatsApp number.
                </p>
              </div>

              {settings.whatsappProvider === 'wautomation' && (
                <button
                  type="button"
                  onClick={handleSendWautomationPlayground}
                  disabled={testWhatsAppLoading || !settings.wautomationApiKey}
                  className="h-9 px-4 bg-slate-900 hover:bg-slate-800 text-white rounded-lg font-medium text-xs transition-colors flex items-center gap-2 cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
                >
                  {testWhatsAppLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                  <span>Dispatch WAutomation Test</span>
                </button>
              )}

              {settings.whatsappProvider === 'whapi' && (
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleCheckWhapiHealth}
                    disabled={whapiHealthLoading || !settings.whapiToken}
                    className="h-9 px-3.5 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 rounded-lg font-medium text-xs transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50 whitespace-nowrap"
                  >
                    {whapiHealthLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Activity className="w-3.5 h-3.5" />}
                    <span>Channel Health</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleSendWhapiPlayground}
                    disabled={testWhatsAppLoading || !settings.whapiToken}
                    className="h-9 px-4 bg-slate-900 hover:bg-slate-800 text-white rounded-lg font-medium text-xs transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50 whitespace-nowrap"
                  >
                    {testWhatsAppLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                    <span>Dispatch Whapi Test</span>
                  </button>
                </div>
              )}

              {settings.whatsappProvider === 'waba' && (
                <button
                  type="button"
                  onClick={handleSendWabaPlayground}
                  disabled={testWhatsAppLoading || !settings.wabaAccessToken}
                  className="h-9 px-4 bg-slate-900 hover:bg-slate-800 text-white rounded-lg font-medium text-xs transition-colors flex items-center gap-2 cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
                >
                  {testWhatsAppLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                  <span>Dispatch WABA Test</span>
                </button>
              )}

              {settings.whatsappProvider === 'openwa' && (
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleCheckWhatsAppStatus}
                    disabled={waSessionLoading}
                    className="h-9 px-3.5 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 rounded-lg font-medium text-xs transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    {waSessionLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
                    <span>Check Status</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleStartWhatsAppSession}
                    disabled={waSessionLoading}
                    className="h-9 px-4 bg-slate-900 hover:bg-slate-800 text-white rounded-lg font-medium text-xs transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>Start Session</span>
                  </button>
                </div>
              )}
            </div>

            {/* Test Inputs */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-700 block">
                  Recipient WhatsApp Number
                </label>
                <input
                  type="text"
                  value={whapiTestPhone}
                  onChange={e => {
                    setWhapiTestPhone(e.target.value);
                    setWabaTestPhone(e.target.value);
                  }}
                  placeholder={settings.adminNotificationPhone || '+628123456789'}
                  className="w-full h-9 bg-white border border-slate-200 rounded-lg px-3 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-400 font-mono tabular-nums"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-700 block">
                  Test Message Payload
                </label>
                <input
                  type="text"
                  value={whapiTestMessage}
                  onChange={e => {
                    setWhapiTestMessage(e.target.value);
                    setWabaTestBody(e.target.value);
                  }}
                  className="w-full h-9 bg-white border border-slate-200 rounded-lg px-3 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-400"
                />
              </div>
            </div>

            {/* Result Banner */}
            {testWhatsAppStatus && (
              <div className={cn(
                "p-3.5 rounded-lg border text-xs flex items-start gap-2.5",
                testWhatsAppStatus.success ? "bg-emerald-50 border-emerald-200 text-emerald-900" : "bg-rose-50 border-rose-200 text-rose-900"
              )}>
                {testWhatsAppStatus.success ? <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" /> : <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />}
                <div className="space-y-0.5">
                  <p className="font-semibold">{testWhatsAppStatus.success ? "WhatsApp gateway online" : "Delivery error"}</p>
                  <p className="opacity-90 leading-relaxed">{testWhatsAppStatus.message}</p>
                </div>
              </div>
            )}

            {/* OpenWA QR Code if available */}
            {waQrCode && (
              <div className="bg-slate-50 border border-slate-200 text-slate-900 p-6 rounded-xl max-w-sm mx-auto text-center space-y-3">
                <span className="text-xs font-semibold text-slate-900 block">Scan with WhatsApp to Pair</span>
                <img src={waQrCode} alt="WhatsApp QR Code" className="w-48 h-48 mx-auto rounded-lg border border-slate-200 bg-white" />
                <p className="text-xs text-slate-500">Open WhatsApp on your phone &gt; Linked Devices &gt; Scan Code.</p>
                <button
                  type="button"
                  onClick={handleCheckWhatsAppStatus}
                  className="w-full h-9 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-medium cursor-pointer"
                >
                  Verify Paired Status
                </button>
              </div>
            )}
          </div>

          {/* WhatsApp Automation Templates */}
          <div className="bg-white border border-slate-200/80 rounded-xl p-6 shadow-2xs space-y-5">
            <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
              <div className="h-9 w-9 bg-slate-100 rounded-lg flex items-center justify-center text-slate-700 shrink-0">
                <MessageSquare className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-slate-900">WhatsApp Automation Templates</h3>
                <p className="text-xs text-slate-500">Configure automated text messages triggered when bookings are placed, updated, or dispatched.</p>
              </div>
            </div>

            <div className="space-y-4">
              {/* Template 1: Booking Confirmation */}
              <div className="p-4 bg-slate-50/70 border border-slate-200/80 rounded-xl space-y-2.5">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-semibold text-slate-900">Booking Confirmation (To Guest)</h4>
                  <label className="flex items-center gap-2 cursor-pointer text-xs font-medium text-slate-600">
                    <input
                      type="checkbox"
                      checked={settings.whatsappTemplates?.booking_confirmation?.enabled ?? true}
                      onChange={e => handleWhatsAppTemplateChange('booking_confirmation', 'enabled', e.target.checked)}
                      className="rounded accent-slate-900 h-4 w-4 cursor-pointer"
                    />
                    <span>Active</span>
                  </label>
                </div>
                <textarea
                  rows={3}
                  value={settings.whatsappTemplates?.booking_confirmation?.message || ''}
                  onChange={e => handleWhatsAppTemplateChange('booking_confirmation', 'message', e.target.value)}
                  className="w-full p-3 bg-white border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-none focus:border-slate-400"
                />
              </div>

              {/* Template 2: Driver Assigned */}
              <div className="p-4 bg-slate-50/70 border border-slate-200/80 rounded-xl space-y-2.5">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-semibold text-slate-900">Driver / Guide Assigned (To Guest)</h4>
                  <label className="flex items-center gap-2 cursor-pointer text-xs font-medium text-slate-600">
                    <input
                      type="checkbox"
                      checked={settings.whatsappTemplates?.guide_assigned?.enabled ?? true}
                      onChange={e => handleWhatsAppTemplateChange('guide_assigned', 'enabled', e.target.checked)}
                      className="rounded accent-slate-900 h-4 w-4 cursor-pointer"
                    />
                    <span>Active</span>
                  </label>
                </div>
                <textarea
                  rows={3}
                  value={settings.whatsappTemplates?.guide_assigned?.message || ''}
                  onChange={e => handleWhatsAppTemplateChange('guide_assigned', 'message', e.target.value)}
                  className="w-full p-3 bg-white border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-none focus:border-slate-400"
                />
              </div>

              {/* Template 3: Admin Alert */}
              <div className="p-4 bg-slate-50/70 border border-slate-200/80 rounded-xl space-y-2.5">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-semibold text-slate-900">Admin New Booking Alert (To Admin Phone)</h4>
                  <label className="flex items-center gap-2 cursor-pointer text-xs font-medium text-slate-600">
                    <input
                      type="checkbox"
                      checked={settings.whatsappTemplates?.admin_notification?.enabled ?? true}
                      onChange={e => handleWhatsAppTemplateChange('admin_notification', 'enabled', e.target.checked)}
                      className="rounded accent-slate-900 h-4 w-4 cursor-pointer"
                    />
                    <span>Active</span>
                  </label>
                </div>
                <textarea
                  rows={2}
                  value={settings.whatsappTemplates?.admin_notification?.message || ''}
                  onChange={e => handleWhatsAppTemplateChange('admin_notification', 'message', e.target.value)}
                  className="w-full p-3 bg-white border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-none focus:border-slate-400"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 3: GEMINI API KEY + CONNECTION CHECKER */}
      {/* ========================================================================= */}
      {activeTab === 'gemini' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          {/* Gemini API Key Configuration Card */}
          <div className="bg-white border border-slate-200/80 rounded-xl p-5 md:p-6 shadow-2xs space-y-5">
            <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
              <div className="h-9 w-9 bg-slate-100 rounded-lg flex items-center justify-center text-slate-700 shrink-0">
                <Cpu className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-slate-900">Google Gemini AI Configuration</h3>
                <p className="text-xs text-slate-500">Configure your official Gemini API key from Google AI Studio for AI drafting and concierge tools.</p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Left Column: API Key Input & Controls */}
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-medium text-slate-700">Gemini API Key</label>
                    <div className="flex items-center gap-3">
                      <span className="text-[11px] text-slate-500 font-medium">Google GenAI SDK</span>
                      <button
                        type="button"
                        onClick={() => setShowGeminiKey(!showGeminiKey)}
                        className="text-xs text-slate-600 hover:text-slate-900 font-medium flex items-center gap-1 cursor-pointer"
                      >
                        {showGeminiKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        {showGeminiKey ? "Hide" : "Show"}
                      </button>
                    </div>
                  </div>

                  <input
                    type={showGeminiKey ? "text" : "password"}
                    value={settings.geminiApiKey || ''}
                    onChange={e => setSettings({ ...settings, geminiApiKey: e.target.value })}
                    placeholder="AIzaSy... (leave blank to use Tripbone Platform Engine)"
                    className="w-full h-9 px-3 bg-white border border-slate-200 rounded-lg text-xs font-mono text-slate-900 focus:outline-none focus:border-slate-400"
                  />
                  {!settings.geminiApiKey?.trim() && (
                    <div className="flex items-start gap-2.5 p-3.5 bg-emerald-50/70 border border-emerald-200/80 rounded-lg text-emerald-900 text-xs">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <div className="space-y-0.5">
                        <p className="font-semibold text-emerald-900 text-xs">Platform Managed Gemini Engine: Active &amp; Ready</p>
                        <p className="text-[11px] text-emerald-700 leading-relaxed font-normal">
                          All AI tools (1-Click Tour Builder, AI Itinerary Planner, Grounded Concierge, AI Proposal Builder, and Email Extractor) run using Tripbone&apos;s built-in Google Gemini engine. Enter a custom key only if you wish to use your own Google Cloud quotas.
                        </p>
                      </div>
                    </div>
                  )}
                  {settings.geminiApiKey?.trim() && (
                    <p className="text-[11px] text-slate-600 leading-relaxed">
                      Custom Tenant Gemini Key configured. System will use your Google AI Studio quota, with automated platform fallback for zero downtime.
                    </p>
                  )}
                </div>

                {/* Live Connection Checker Button */}
                <div className="pt-1 flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleCheckGeminiConnection}
                    disabled={testGeminiLoading}
                    className="h-9 px-4 bg-slate-900 hover:bg-slate-800 text-white font-medium text-xs rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 whitespace-nowrap"
                  >
                    {testGeminiLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Activity className="w-3.5 h-3.5" />}
                    <span>
                      {testGeminiLoading 
                        ? "Testing Connection..." 
                        : settings.geminiApiKey?.trim() 
                          ? "Test Custom Gemini Key" 
                          : "Test Platform Gemini Engine"}
                    </span>
                  </button>
                  {settings.geminiApiKey?.trim() && (
                    <button
                      type="button"
                      onClick={() => setSettings({ ...settings, geminiApiKey: '' })}
                      className="h-9 px-3.5 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Clear &amp; Use Platform Engine
                    </button>
                  )}
                </div>

                {/* Connection Checker Result Display */}
                {testGeminiResult && (
                  <div className={cn(
                    "p-4 rounded-lg border text-xs space-y-2 animate-in fade-in duration-200",
                    testGeminiResult.success ? "bg-emerald-50/70 border-emerald-200 text-emerald-900" : "bg-red-50/70 border-red-200 text-red-900"
                  )}>
                    <div className="flex items-center gap-2">
                      {testGeminiResult.success ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      ) : (
                        <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                      )}
                      <span className="font-semibold text-xs">
                        {testGeminiResult.success ? "Gemini Connection Verified" : "Connection Failed"}
                      </span>
                    </div>

                    {testGeminiResult.success ? (
                      <div className="space-y-1.5 text-emerald-800 text-xs leading-relaxed pl-6">
                        <p>{testGeminiResult.message}</p>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-0.5 text-[11px] font-mono text-emerald-800 tabular-nums">
                          <span>Model: {testGeminiResult.model}</span>
                          {testGeminiResult.latencyMs && (
                            <>
                              <span className="text-emerald-400">&middot;</span>
                              <span>Latency: {testGeminiResult.latencyMs}ms</span>
                            </>
                          )}
                          <span className="text-emerald-400">&middot;</span>
                          <span>Reply: &quot;{testGeminiResult.sampleResponse}&quot;</span>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-2 pl-6">
                        <p className="text-red-700 text-xs leading-relaxed">
                          {testGeminiResult.error}
                        </p>
                        {testGeminiResult.notice && (
                          <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-amber-900 text-[11px] leading-relaxed">
                            <span className="font-semibold block mb-0.5 text-amber-950">Safety Fallback Active</span>
                            {testGeminiResult.notice}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Right Column: How to get Free Key Info Card */}
              <div className="bg-slate-50/70 border border-slate-200/80 rounded-xl p-5 space-y-3.5">
                <div className="flex items-center gap-2 text-slate-900 font-semibold text-xs">
                  <Lightbulb className="w-4 h-4 text-slate-500" />
                  <span>How to Get a Free Gemini API Key</span>
                </div>

                <ol className="text-xs text-slate-600 space-y-2 list-decimal list-inside leading-relaxed">
                  <li>Visit <strong className="text-slate-900 font-medium">Google AI Studio</strong> using your Google account.</li>
                  <li>Click <strong className="text-slate-900 font-medium">&quot;Get API key&quot;</strong> in the navigation header.</li>
                  <li>Create a new API key in an existing or new Google Cloud project.</li>
                  <li>Copy and paste the key here, then click <strong className="text-slate-900 font-medium">&quot;Test Custom Gemini Key&quot;</strong>.</li>
                </ol>

                <div className="pt-1">
                  <a
                    href="https://aistudio.google.com/app/apikey"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 h-8 px-3.5 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 rounded-lg text-xs font-medium transition-colors"
                  >
                    <span>Open Google AI Studio</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>

                <div className="pt-3 border-t border-slate-200/80 text-[11px] text-slate-500 leading-relaxed">
                  <p><strong className="text-slate-700 font-medium">Note:</strong> Google AI Studio provides a free tier with rate limits suitable for storefront operations and daily tour drafting.</p>
                </div>
              </div>
            </div>
          </div>

          {/* Auxiliary Media: ImgBB Image Hosting Card */}
          <div className="bg-white border border-slate-200/80 rounded-xl p-5 md:p-6 shadow-2xs space-y-5">
            <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
              <div className="h-9 w-9 bg-slate-100 rounded-lg flex items-center justify-center text-slate-700 shrink-0">
                <ImageIcon className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-slate-900">Image Hosting (ImgBB Multi-Tenant CDN)</h3>
                <p className="text-xs text-slate-500">Image CDN for automatic in-browser WebP compression and tour cover hosting.</p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-medium text-slate-700">ImgBB API Key</label>
                  <a
                    href="https://api.imgbb.com/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-slate-600 hover:text-slate-900 font-medium hover:underline flex items-center gap-1"
                  >
                    <span>Get Free Key</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
                <input
                  type="password"
                  value={settings.imgbbApiKey || ''}
                  onChange={e => setSettings({ ...settings, imgbbApiKey: e.target.value })}
                  placeholder="Enter your ImgBB API Key"
                  className="w-full h-9 px-3 bg-white border border-slate-200 rounded-lg text-xs font-mono text-slate-900 focus:outline-none focus:border-slate-400"
                />
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  Images uploaded for tours, blog articles, and storefront badges are converted to WebP in your browser and saved to your tenant ImgBB storage.
                </p>
              </div>

              <div className="bg-slate-50/70 border border-slate-200/80 rounded-xl p-4 text-xs text-slate-700 space-y-1.5">
                <p className="font-semibold text-slate-900 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-slate-500" />
                  Automatic CDN &amp; WebP Compression
                </p>
                <p className="text-slate-600 leading-relaxed">
                  You can register a free account at <code className="font-mono text-[11px] bg-slate-100 px-1 py-0.5 rounded">api.imgbb.com</code> to obtain your private key. When empty, standard fallback uploads will be utilized.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CommunicationManager;
