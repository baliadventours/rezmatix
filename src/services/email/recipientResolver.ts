import { eq } from "drizzle-orm";
import { getAdminDb, getDocViaRest } from "../firebaseAdmin.js";
import { getMysqlDb, isMysqlConfigured } from "../../server/config/db.js";
import {
  communicationSettings as communicationSettingsTable,
  globalSettings as globalSettingsTable,
  siteSettings as siteSettingsTable,
  tenants as tenantsTable,
} from "../../server/db/schema/index.js";
import { decryptSecretJson } from "../../server/services/crypto.js";
import { EmailConfig } from "./types.js";

/**
 * Loads Email Configuration from MySQL (when configured) or Firestore Settings document,
 * and parses standard environment variable fallbacks.
 */
export async function resolveEmailConfig(tenantId?: string | null): Promise<EmailConfig> {
  let globalSettings: any = null;
  const isGlobalScope = !tenantId || tenantId === 'global';

  if (isMysqlConfigured()) {
    try {
      const mysqlDb = getMysqlDb();
      let tenantUrl = process.env.APP_URL || process.env.VITE_APP_URL || "https://rezmatix.com";
      if (!tenantUrl.startsWith("http")) tenantUrl = "https://" + tenantUrl;
      tenantUrl = tenantUrl.replace(/\/$/, "");
      let tenantSlug = "";

      if (isGlobalScope) {
        const rows = await mysqlDb
          .select()
          .from(globalSettingsTable)
          .where(eq(globalSettingsTable.key, "communication_global"))
          .limit(1);

        const stored = (rows[0]?.valueJson || null) as Record<string, unknown> | null;
        if (stored) {
          let decryptedApiKey = "";
          let decryptedGmailPassword = "";
          if (typeof stored.secretsEncrypted === "string" && stored.secretsEncrypted) {
            try {
              const secrets = decryptSecretJson<{ emailApiKey?: string; gmailAppPassword?: string }>(
                stored.secretsEncrypted
              );
              decryptedApiKey = typeof secrets?.emailApiKey === "string" ? secrets.emailApiKey.trim() : "";
              decryptedGmailPassword =
                typeof secrets?.gmailAppPassword === "string" ? secrets.gmailAppPassword.trim() : "";
            } catch (decErr: any) {
              console.warn("[Email Resolver] Failed to decrypt global email secrets:", decErr?.message || decErr);
            }
          }

          globalSettings = {
            emailProvider: typeof stored.emailProvider === "string" ? stored.emailProvider : undefined,
            senderEmail: typeof stored.senderEmail === "string" ? stored.senderEmail : undefined,
            senderName: typeof stored.senderName === "string" ? stored.senderName : undefined,
            adminNotificationEmail:
              typeof stored.adminNotificationEmail === "string" ? stored.adminNotificationEmail : undefined,
            emailApiKey: decryptedApiKey || undefined,
            gmailAppPassword: decryptedGmailPassword || undefined,
            tenantUrl,
            tenantSlug,
          };
        } else {
          globalSettings = { tenantUrl, tenantSlug };
        }
      } else {
        const [commRows, siteRows, tenantRows] = await Promise.all([
          mysqlDb
            .select()
            .from(communicationSettingsTable)
            .where(eq(communicationSettingsTable.tenantId, tenantId))
            .limit(1),
          mysqlDb
            .select()
            .from(siteSettingsTable)
            .where(eq(siteSettingsTable.tenantId, tenantId))
            .limit(1),
          mysqlDb
            .select()
            .from(tenantsTable)
            .where(eq(tenantsTable.id, tenantId))
            .limit(1),
        ]);

        const comm = commRows[0];
        const site = siteRows[0];
        const tenant = tenantRows[0];

        let decryptedSecrets: Record<string, unknown> = {};
        if (comm?.secretsEncrypted) {
          try {
            decryptedSecrets = decryptSecretJson<Record<string, unknown>>(comm.secretsEncrypted) || {};
          } catch (decErr: any) {
            console.warn(`[Email Resolver] Failed to decrypt tenant ${tenantId} email secrets:`, decErr?.message || decErr);
          }
        }

        if (tenant) {
          tenantSlug = tenant.slug || "";
          if (tenant.customDomain) {
            let domain = tenant.customDomain;
            if (!domain.startsWith("http")) domain = "https://" + domain;
            tenantUrl = domain.replace(/\/$/, "");
          } else if (tenant.slug) {
            const primaryDomain = (process.env.PRIMARY_DOMAIN || "rezmatix.com").replace(/^https?:\/\//, "").replace(/\/$/, "");
            tenantUrl = `https://${tenant.slug}.${primaryDomain}`;
          }
        }

        const manualPay = (tenant?.manualPaymentJson || {}) as Record<string, unknown>;
        const contact = (tenant?.contactJson || {}) as { email?: string; phone?: string; address?: string };

        globalSettings = {
          emailProvider: comm?.emailProvider && comm.emailProvider !== "none" ? comm.emailProvider : undefined,
          emailApiKey:
            typeof decryptedSecrets.emailApiKey === "string" ? decryptedSecrets.emailApiKey.trim() : undefined,
          gmailUser:
            typeof decryptedSecrets.gmailUser === "string" ? decryptedSecrets.gmailUser.trim() : undefined,
          gmailAppPassword:
            typeof decryptedSecrets.gmailAppPassword === "string"
              ? decryptedSecrets.gmailAppPassword.trim()
              : undefined,
          senderEmail: comm?.senderEmail || undefined,
          senderName: comm?.senderName || undefined,
          adminNotificationEmail: comm?.adminNotificationEmail || tenant?.adminEmail || undefined,
          siteName: site?.siteName || tenant?.companyName || undefined,
          companyName: tenant?.companyName || undefined,
          logo: tenant?.logoUrl || undefined,
          officeAddress: contact.address || undefined,
          supportEmail: site?.supportEmail || contact.email || tenant?.adminEmail || undefined,
          supportPhone: site?.supportPhone || contact.phone || undefined,
          primaryColor: tenant?.primaryColor || undefined,
          secondaryColor: tenant?.secondaryColor || undefined,
          bankName: typeof manualPay.bankName === "string" ? manualPay.bankName : undefined,
          accountNumber: typeof manualPay.accountNumber === "string" ? manualPay.accountNumber : undefined,
          accountHolder: typeof manualPay.accountHolder === "string" ? manualPay.accountHolder : undefined,
          swiftCode: typeof manualPay.swiftCode === "string" ? manualPay.swiftCode : undefined,
          bankInstructions: typeof manualPay.bankInstructions === "string" ? manualPay.bankInstructions : undefined,
          tenantUrl,
          tenantSlug,
        };
      }
    } catch (mysqlErr: any) {
      console.error("[Email Resolver] MySQL fetch FAILED:", mysqlErr?.message || mysqlErr);
    }
  } else {
    const db = getAdminDb();
    try {
      try {
        const settingsDoc = await db.collection('communicationSettings').doc(tenantId || 'global').get();
        if (settingsDoc.exists) {
          globalSettings = settingsDoc.data();
        }
      } catch (e: any) {
        console.warn(`[Email Resolver] Fetching communicationSettings/${tenantId || 'global'} via Admin SDK failed, falling back to REST:`, e.message || e);
        globalSettings = await getDocViaRest('communicationSettings', tenantId || 'global');
      }

      let siteData: any = null;
      try {
        const siteSettingsDoc = await db.collection('settings').doc(tenantId || 'general').get();
        if (siteSettingsDoc.exists) {
          siteData = siteSettingsDoc.data();
        }
      } catch (e: any) {
        console.warn(`[Email Resolver] Fetching settings/${tenantId || 'general'} via Admin SDK failed, falling back to REST:`, e.message || e);
        siteData = await getDocViaRest('settings', tenantId || 'general');
      }

      if (siteData) {
        globalSettings = {
          ...globalSettings,
          siteName: siteData.siteName,
          logo: siteData.logoURL || siteData.logoUrl || siteData.logo,
          officeAddress: siteData.officeAddress,
          supportEmail: siteData.supportEmail,
          supportPhone: siteData.supportPhone,
          primaryColor: siteData.primaryColor,
          secondaryColor: siteData.secondaryColor
        };
      }

      let paymentData: any = null;
      try {
        const paymentSettingsDoc = await db.collection('settings').doc('payment_' + (tenantId || 'global')).get();
        if (paymentSettingsDoc.exists) {
          paymentData = paymentSettingsDoc.data();
        }
      } catch (e: any) {
        console.warn(`[Email Resolver] Fetching settings/payment_${tenantId || 'global'} via Admin SDK failed, falling back to REST:`, e.message || e);
        paymentData = await getDocViaRest('settings', 'payment_' + (tenantId || 'global'));
      }

      if (paymentData) {
        globalSettings = {
          ...globalSettings,
          bankName: paymentData?.bankName,
          accountNumber: paymentData?.accountNumber,
          accountHolder: paymentData?.accountHolder,
          swiftCode: paymentData?.swiftCode,
          bankInstructions: paymentData?.bankInstructions
        };
      }

      let tenantDoc: any = null;
      if (tenantId && tenantId !== 'global') {
        try {
          const docSnap = await db.collection('tenants').doc(tenantId).get();
          if (docSnap.exists) {
            tenantDoc = docSnap.data();
          }
        } catch (e: any) {
          console.warn(`[Email Resolver] Fetching tenants/${tenantId} failed, falling back to REST:`, e.message || e);
          try {
            tenantDoc = await getDocViaRest('tenants', tenantId);
          } catch (restErr) {
            console.warn(`[Email Resolver] REST fetch for tenants/${tenantId} also failed.`);
          }
        }
      }

      let tenantUrl = process.env.APP_URL || process.env.VITE_APP_URL || "https://rezmatix.com";
      if (!tenantUrl.startsWith("http")) tenantUrl = "https://" + tenantUrl;
      tenantUrl = tenantUrl.replace(/\/$/, "");

      let tenantSlug = "";
      if (tenantDoc) {
        tenantSlug = tenantDoc.slug || "";
        if (tenantDoc.customDomain) {
          let domain = tenantDoc.customDomain;
          if (!domain.startsWith("http")) {
            domain = "https://" + domain;
          }
          tenantUrl = domain.replace(/\/$/, "");
        }
      }

      globalSettings = {
        ...globalSettings,
        tenantUrl,
        tenantSlug
      };
    } catch (dbError: any) {
      console.error("[Email Resolver] Firestore fetch FAILED:", dbError.message);
    }
  }

  // Resolve active provider
  let resolvedProvider = (globalSettings?.emailProvider || process.env.DEFAULT_EMAIL_PROVIDER || '').trim();
  if (!resolvedProvider || resolvedProvider === 'none') {
    if (process.env.RESEND_API_KEY) {
      resolvedProvider = 'resend';
    } else if (process.env.MJ_APIKEY_PUBLIC || process.env.MAILJET_API_KEY) {
      resolvedProvider = 'mailjet';
    } else if (process.env.SENDGRID_API_KEY) {
      resolvedProvider = 'sendgrid';
    } else {
      resolvedProvider = 'resend'; // Default to Resend
    }
  }

  let resolvedApiKey = (globalSettings?.emailApiKey || '').trim();
  if (!resolvedApiKey) {
    if (resolvedProvider === 'resend') {
      resolvedApiKey = (process.env.RESEND_API_KEY || '').trim();
    } else if (resolvedProvider === 'mailjet') {
      const mPublic = process.env.MJ_APIKEY_PUBLIC || process.env.MAILJET_API_KEY;
      const mPrivate = process.env.MJ_APIKEY_PRIVATE || process.env.MAILJET_API_SECRET;
      if (mPublic && mPrivate) {
        resolvedApiKey = `${mPublic.trim()}:${mPrivate.trim()}`;
      }
    } else {
      resolvedApiKey = (process.env.RESEND_API_KEY || process.env.ENGINEMAILER_API_KEY || process.env.BREVO_API_KEY || process.env.SENDGRID_API_KEY || '').trim();
    }
  }

  let resolvedSenderEmail = '';
  let resolvedSenderName = '';

  // If this is a tenant-specific environment (not global/saas system), prioritize the tenant's own settings and dashboard contact info
  if (tenantId && tenantId !== 'global') {
    resolvedSenderEmail = (globalSettings?.senderEmail || globalSettings?.supportEmail || globalSettings?.email || '').trim();
    resolvedSenderName = (globalSettings?.senderName || globalSettings?.siteName || globalSettings?.companyName || '').trim();
  }

  // If still unresolved, or if we are resolving for 'global', use the standard fallbacks (which includes SENDER_EMAIL environment variable)
  if (!resolvedSenderEmail) {
    resolvedSenderEmail = (globalSettings?.senderEmail || process.env.SENDER_EMAIL || globalSettings?.supportEmail || 'onboarding@resend.dev').trim();
  }
  if (!resolvedSenderName) {
    resolvedSenderName = (globalSettings?.senderName || process.env.SENDER_NAME || globalSettings?.siteName || 'Rezmatix').trim();
  }

  // For Resend: if sender is generic gmail or unverified, fallback to SENDER_EMAIL or onboarding@resend.dev so delivery succeeds
  if (resolvedProvider === 'resend') {
    if (!resolvedSenderEmail || resolvedSenderEmail.includes('@gmail.com') || resolvedSenderEmail.includes('@yahoo.com') || resolvedSenderEmail.includes('@hotmail.com')) {
      resolvedSenderEmail = process.env.SENDER_EMAIL || 'onboarding@resend.dev';
    }
    if (!resolvedSenderName) {
      resolvedSenderName = 'Rezmatix';
    }
  }

  const envValues = {
    emailProvider: resolvedProvider,
    emailApiKey: resolvedApiKey,
    senderEmail: resolvedSenderEmail,
    senderName: resolvedSenderName,
    adminNotificationEmail: (globalSettings?.adminNotificationEmail?.trim() || process.env.ADMIN_EMAIL?.trim() || 'baliadventours@gmail.com').trim(),
    gmailUser: (globalSettings?.gmailUser || process.env.GMAIL_USER || '').trim(),
    gmailAppPassword: (globalSettings?.gmailAppPassword || process.env.GMAIL_APP_PASSWORD || '').trim().replace(/\s+/g, '')
  };

  // The provider is strictly what the tenant chose, or what DEFAULT_EMAIL_PROVIDER dictates.
  // We no longer forcefully auto-upgrade the provider based on environment variables,
  // to ensure Rezmatix SaaS can use Mailjet while tenants use something else.

  return {
    ...globalSettings,
    ...envValues
  };
}

/**
 * Normalizes inputs into numbers
 */
export function parseCurrency(val: any): number {
  if (typeof val === 'number') return val;
  if (!val) return 0;
  return Number(val.toString().replace(/[^0-9.-]+/g, "")) || 0;
}

/**
 * Formats values into a neat USD currency string
 */
export function formatCurrency(amount: any): string {
  const num = parseCurrency(amount);
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(num);
}

/**
 * Extracts and compiles complete supplier details for a booking
 */
export async function resolveSupplierForBooking(booking: any, config: EmailConfig) {
  const db = getAdminDb();
  let supplierName = booking?.supplierName || ""; 
  let supplierPhone = "N/A";
  let supplierEmail = booking?.supplierEmail || "N/A";
  let commissionRate = Number(booking?.commissionRate) || 10;
  
  if (booking && ((booking.supplierId && booking.supplierId !== 'admin') || booking.supplierEmail || booking.tourId)) {
    try {
      let supplierData: any = null;
      
      // Lookup by ID
      if (booking.supplierId && booking.supplierId !== 'admin') {
        const supplierDoc = await db.collection('users').doc(booking.supplierId).get();
        if (supplierDoc.exists) {
          supplierData = supplierDoc.data();
        }
      }
      
      // Lookup by email if ID skipped/failed
      if (!supplierData && booking.supplierEmail && booking.supplierEmail !== 'N/A') {
        const supplierQuery = await db.collection('users').where('email', '==', booking.supplierEmail).get();
        if (!supplierQuery.empty) {
          supplierData = supplierQuery.docs[0].data();
        }
      }

      // Clean placeholder names
      const siteName = config.siteName || "Bali Adventours";
      if (supplierName && (
          supplierName.toLowerCase() === 'supplier' || 
          supplierName.toLowerCase() === 'admin' || 
          supplierName === siteName ||
          supplierName === "Bali Adventours (Platform)" ||
          supplierName === "Bali Adventours"
      )) {
        supplierName = "";
      }

      // Fallback: check Tour document fields
      if ((!supplierName || supplierName === "" || !supplierEmail || supplierEmail === "N/A") && booking.tourId) {
        const tourDoc = await db.collection('tours').doc(booking.tourId).get();
        if (tourDoc.exists) {
          const tourData = tourDoc.data();
          if (!supplierName || supplierName === "") {
            const tourVendor = tourData?.supplierName || tourData?.vendor || tourData?.businessName || tourData?.vendorName;
            if (tourVendor && tourVendor !== siteName && tourVendor !== "Bali Adventours (Platform)") {
              supplierName = tourVendor;
            }
          }
          if (!supplierEmail || supplierEmail === "N/A") {
             const tourSupplierEmail = tourData?.supplierEmail || tourData?.vendorEmail;
             if (tourSupplierEmail) {
                supplierEmail = tourSupplierEmail;
             }
          }
        }
      }

      if (supplierData) {
        const foundName = supplierData.companyName || supplierData.businessName || supplierData.displayName || (supplierData.firstName ? `${supplierData.firstName} ${supplierData.lastName || ''}`.trim() : null);
        if (foundName && foundName !== siteName && foundName !== "Bali Adventours (Platform)") {
          supplierName = foundName;
        }
        
        supplierPhone = supplierData.phoneNumber || 'N/A';
        
        if (supplierData.commissionRate !== undefined) {
          commissionRate = Number(supplierData.commissionRate);
        }
        
        if (supplierData.publicEmail) {
          supplierEmail = supplierData.publicEmail;
        } else if (supplierData.email) {
          supplierEmail = supplierData.email;
        }
      }
    } catch (err) {
      console.error("[Email Resolver] Error resolving supplier details:", err);
    }
  }

  // Safety fallback
  if (!supplierName || 
      supplierName.toLowerCase() === 'supplier' || 
      supplierName.toLowerCase() === 'admin' ||
      supplierName === "Bali Adventours (Platform)" ||
      ((!supplierName || supplierName.trim() === "") && (!booking.supplierId || booking.supplierId === 'admin'))) {
     supplierName = config.siteName || "Bali Adventours";
  }

  return {
    supplierName,
    supplierPhone,
    supplierEmail,
    commissionRate
  };
}
