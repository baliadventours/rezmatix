import { apiRequest, getAccessToken, setAccessToken } from "./client";

export const v1Api = {
  auth: {
    register: async (payload: { email: string; password: string; displayName: string }) => {
      const data = await apiRequest<{ accessToken: string; user: any }>("/api/v1/auth/register", {
        method: "POST",
        body: payload,
        skipAuthRefresh: true,
      });
      setAccessToken(data.accessToken);
      return data;
    },
    login: async (payload: { email: string; password: string }) => {
      const data = await apiRequest<{ accessToken: string; user: any }>("/api/v1/auth/login", {
        method: "POST",
        body: payload,
        skipAuthRefresh: true,
      });
      setAccessToken(data.accessToken);
      return data;
    },
    refresh: async () => {
      const data = await apiRequest<{ accessToken: string }>("/api/v1/auth/refresh", {
        method: "POST",
        skipAuthRefresh: true,
      });
      setAccessToken(data.accessToken);
      return data;
    },
    logout: async () => {
      await apiRequest("/api/v1/auth/logout", { method: "POST", skipAuthRefresh: true });
      setAccessToken(null);
    },
    me: () => apiRequest<{ user: any; tenant: any; impersonatedBy: string | null }>("/api/v1/auth/me"),
    impersonate: async (tenantId: string) => {
      const data = await apiRequest<{ accessToken: string; tenant: any }>("/api/v1/auth/impersonate", {
        method: "POST",
        body: { tenantId },
      });
      setAccessToken(data.accessToken);
      return data;
    },
    verifyEmail: (token: string) =>
      apiRequest<{ verified: boolean; email: string }>("/api/v1/auth/verify-email", {
        method: "POST",
        body: { token },
        skipAuthRefresh: true,
      }),
    resendVerification: () =>
      apiRequest<{ sent: boolean; alreadyVerified?: boolean }>("/api/v1/auth/resend-verification", {
        method: "POST",
      }),
  },

  tenant: {
    resolve: (tenantSlug?: string) =>
      apiRequest<{ isMaster: boolean; tenant: any; siteSettings: any; globalSettings: any }>(
        "/api/v1/tenant/resolve",
        { tenantSlug, skipAuthRefresh: true }
      ),
    listMine: () => apiRequest<any[]>("/api/v1/my-workspaces"),
    provisionWorkspace: (payload: {
      companyName: string;
      slug: string;
      adminEmail: string;
      adminPassword?: string;
      adminName?: string;
      currency?: string;
      timezone?: string;
    }) =>
      apiRequest<{ tenant: any; accessToken: string }>("/api/v1/workspaces/provision", {
        method: "POST",
        body: payload,
      }),
    updateSiteSettings: (payload: Record<string, unknown>) =>
      apiRequest<any>("/api/v1/settings/site", { method: "PUT", body: payload }),
    getPublicPaymentConfig: () => apiRequest<any>("/api/v1/settings/payments/public"),
    updatePaymentSettings: (payload: Record<string, unknown>) =>
      apiRequest<any>("/api/v1/settings/payments", { method: "PUT", body: payload }),
    attachDomain: (domain: string) =>
      apiRequest<{ domain: string; verified: boolean }>("/api/v1/domains", {
        method: "POST",
        body: { domain },
      }),
    verifyDomain: () =>
      apiRequest<{ domain: string; verified: boolean; aRecords: string[]; cnameRecords: string[] }>(
        "/api/v1/domains/verify"
      ),
    removeDomain: () => apiRequest<{ removed: boolean }>("/api/v1/domains", { method: "DELETE" }),
  },

  tours: {
    list: (params?: { status?: string; categoryId?: string }) => {
      const qs = new URLSearchParams();
      if (params?.status) qs.set("status", params.status);
      if (params?.categoryId) qs.set("categoryId", params.categoryId);
      const query = qs.toString();
      return apiRequest<any[]>(`/api/v1/tours${query ? `?${query}` : ""}`);
    },
    getBySlugOrId: (slugOrId: string) =>
      apiRequest<any>(`/api/v1/tours/${encodeURIComponent(slugOrId)}`),
    create: (payload: Record<string, unknown>) =>
      apiRequest<any>("/api/v1/tours", { method: "POST", body: payload }),
    update: (id: string, payload: Record<string, unknown>) =>
      apiRequest<any>(`/api/v1/tours/${encodeURIComponent(id)}`, { method: "PATCH", body: payload }),
    remove: (id: string) =>
      apiRequest<{ deleted: boolean }>(`/api/v1/tours/${encodeURIComponent(id)}`, {
        method: "DELETE",
      }),
    availability: (tourId: string, from: string, to: string) =>
      apiRequest<any[]>(
        `/api/v1/tours/${encodeURIComponent(tourId)}/availability?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`
      ),
    exportJson: () => apiRequest<any[]>("/api/v1/tours/export-json"),
    importJson: (tours: unknown[]) =>
      apiRequest<{ importedCount: number; ids: string[] }>("/api/v1/tours/import-json", {
        method: "POST",
        body: { tours },
      }),
  },

  rentals: {
    listVehicles: () => apiRequest<any[]>("/api/v1/rentals/vehicles"),
    createVehicle: (payload: Record<string, unknown>) =>
      apiRequest<any>("/api/v1/rentals/vehicles", { method: "POST", body: payload }),
    updateVehicle: (id: string, payload: Record<string, unknown>) =>
      apiRequest<any>(`/api/v1/rentals/vehicles/${encodeURIComponent(id)}`, {
        method: "PATCH",
        body: payload,
      }),
    deleteVehicle: (id: string) =>
      apiRequest<{ deleted: boolean }>(`/api/v1/rentals/vehicles/${encodeURIComponent(id)}`, {
        method: "DELETE",
      }),
    quote: (payload: {
      vehicleId: string;
      serviceMode: "self_drive" | "with_driver";
      durationType?: "hourly" | "half_day" | "full_day" | "multi_day";
      durationUnits?: number;
      zoneId?: string;
      addOnIds?: string[];
    }) => apiRequest<any>("/api/v1/rentals/quote", { method: "POST", body: payload }),
  },

  bookings: {
    create: (payload: Record<string, unknown>) =>
      apiRequest<any>("/api/v1/bookings", { method: "POST", body: payload }),
    list: () => apiRequest<any[]>("/api/v1/bookings"),
    track: (bookingReference: string, email: string) =>
      apiRequest<any>("/api/v1/bookings/track", {
        method: "POST",
        body: { bookingReference, email },
      }),
    checkIn: (payload: { bookingReference?: string; rfidTag?: string; status?: "checked_in" | "attended" }) =>
      apiRequest<any>("/api/v1/bookings/checkin", { method: "POST", body: payload }),
    update: (id: string, payload: Record<string, unknown>) =>
      apiRequest<any>(`/api/v1/bookings/${encodeURIComponent(id)}`, {
        method: "PATCH",
        body: payload,
      }),
  },

  payments: {
    createCheckout: (payload: {
      bookingId: string;
      providerId: string;
      returnUrl?: string;
      cancelUrl?: string;
    }) => apiRequest<any>("/api/v1/payments/checkout", { method: "POST", body: payload }),
    testConnection: (providerId: string, config?: Record<string, unknown>) =>
      apiRequest<any>("/api/v1/payments/test-connection", {
        method: "POST",
        body: { providerId, config },
      }),
    refund: (bookingId: string, amount?: number, reason?: string) =>
      apiRequest<any>("/api/v1/payments/refund", {
        method: "POST",
        body: { bookingId, amount, reason },
      }),
  },

  media: {
    list: () => apiRequest<any[]>("/api/v1/media"),
    upload: async (file: File) => {
      const formData = new FormData();
      formData.append("file", file);
      return apiRequest<{
        id: string;
        publicUrl: string;
        storageKey: string;
        mimeType: string;
        sizeBytes: number;
      }>("/api/v1/media/upload", {
        method: "POST",
        body: formData,
      });
    },
    remove: (id: string) =>
      apiRequest<{ deleted: boolean }>(`/api/v1/media/${encodeURIComponent(id)}`, {
        method: "DELETE",
      }),
  },

  waivers: {
    listTemplates: () => apiRequest<any[]>("/api/v1/waivers/templates"),
    createTemplate: (payload: Record<string, unknown>) =>
      apiRequest<any>("/api/v1/waivers/templates", { method: "POST", body: payload }),
    updateTemplate: (id: string, payload: Record<string, unknown>) =>
      apiRequest<any>(`/api/v1/waivers/templates/${encodeURIComponent(id)}`, {
        method: "PATCH",
        body: payload,
      }),
    deleteTemplate: (id: string) =>
      apiRequest<{ deleted: boolean }>(`/api/v1/waivers/templates/${encodeURIComponent(id)}`, {
        method: "DELETE",
      }),
    getPublicForBooking: (bookingId: string) =>
      apiRequest<{ booking: any; template: any }>(
        `/api/v1/waivers/public/${encodeURIComponent(bookingId)}`
      ),
    sign: (payload: Record<string, unknown>) =>
      apiRequest<{ id: string; status: string }>("/api/v1/waivers/sign", {
        method: "POST",
        body: payload,
      }),
    listSigned: () => apiRequest<any[]>("/api/v1/waivers/signed"),
  },

  invoices: {
    list: () => apiRequest<any[]>("/api/v1/invoices"),
    create: (payload: Record<string, unknown>) =>
      apiRequest<any>("/api/v1/invoices", { method: "POST", body: payload }),
    markPaid: (id: string) =>
      apiRequest<any>(`/api/v1/invoices/${encodeURIComponent(id)}/mark-paid`, { method: "POST" }),
  },

  coupons: {
    list: () => apiRequest<any[]>("/api/v1/coupons"),
    create: (payload: Record<string, unknown>) =>
      apiRequest<any>("/api/v1/coupons", { method: "POST", body: payload }),
    remove: (id: string) =>
      apiRequest<{ deleted: boolean }>(`/api/v1/coupons/${encodeURIComponent(id)}`, {
        method: "DELETE",
      }),
    validate: (code: string, subtotal: number) =>
      apiRequest<{
        code: string;
        discountType: string;
        discountValue: number;
        discountAmount: number;
      }>("/api/v1/coupons/validate", { method: "POST", body: { code, subtotal } }),
  },

  payouts: {
    list: () => apiRequest<any[]>("/api/v1/payouts"),
    create: (payload: Record<string, unknown>) =>
      apiRequest<any>("/api/v1/payouts", { method: "POST", body: payload }),
    update: (id: string, payload: Record<string, unknown>) =>
      apiRequest<any>(`/api/v1/payouts/${encodeURIComponent(id)}`, {
        method: "PATCH",
        body: payload,
      }),
  },

  reviews: {
    list: (tourId?: string) =>
      apiRequest<any[]>(`/api/v1/reviews${tourId ? `?tourId=${encodeURIComponent(tourId)}` : ""}`),
    submit: (payload: Record<string, unknown>) =>
      apiRequest<{ id: string; status: string }>("/api/v1/reviews", {
        method: "POST",
        body: payload,
      }),
    moderate: (id: string, payload: { status?: string; isVerified?: boolean }) =>
      apiRequest<{ updated: boolean }>(`/api/v1/reviews/${encodeURIComponent(id)}`, {
        method: "PATCH",
        body: payload,
      }),
    remove: (id: string) =>
      apiRequest<{ deleted: boolean }>(`/api/v1/reviews/${encodeURIComponent(id)}`, {
        method: "DELETE",
      }),
  },

  cms: {
    listPages: () => apiRequest<any[]>("/api/v1/cms/pages"),
    savePage: (slug: string, payload: Record<string, unknown>) =>
      apiRequest<any>(`/api/v1/cms/pages/${encodeURIComponent(slug)}`, {
        method: "PUT",
        body: payload,
      }),
    listBlog: (saas = false) =>
      apiRequest<any[]>(`/api/v1/cms/blog${saas ? "?saas=true" : ""}`),
    createBlogPost: (payload: Record<string, unknown>) =>
      apiRequest<any>("/api/v1/cms/blog", { method: "POST", body: payload }),
    listPopups: () => apiRequest<any[]>("/api/v1/cms/popups"),
    getAiKnowledge: () => apiRequest<{ faqs: any[]; tips: any[] }>("/api/v1/cms/ai-knowledge"),
  },

  crm: {
    submitInquiry: (payload: Record<string, unknown>) =>
      apiRequest<{ id: string }>("/api/v1/inquiries", { method: "POST", body: payload }),
    listInquiries: () => apiRequest<any[]>("/api/v1/inquiries"),
    getProposal: (id: string) =>
      apiRequest<any>(`/api/v1/proposals/${encodeURIComponent(id)}`),
    createProposal: (payload: Record<string, unknown>) =>
      apiRequest<any>("/api/v1/proposals", { method: "POST", body: payload }),
    listTickets: () => apiRequest<any[]>("/api/v1/tickets"),
    createTicket: (payload: { subject: string; category?: string; body: string }) =>
      apiRequest<{ id: string }>("/api/v1/tickets", { method: "POST", body: payload }),
  },

  team: {
    listStaff: () => apiRequest<any[]>("/api/v1/staff"),
    createStaff: (payload: Record<string, unknown>) =>
      apiRequest<any>("/api/v1/staff", { method: "POST", body: payload }),
    listGuides: () => apiRequest<any[]>("/api/v1/guides"),
    createGuide: (payload: Record<string, unknown>) =>
      apiRequest<any>("/api/v1/guides", { method: "POST", body: payload }),
  },

  analytics: {
    trackPageview: (payload: { path: string; referrer?: string; sessionId: string; keywords?: string }) =>
      apiRequest<{ recorded: boolean }>("/api/v1/analytics/pageview", {
        method: "POST",
        body: payload,
        skipAuthRefresh: true,
      }),
    getSummary: () =>
      apiRequest<{
        totalBookings: number;
        confirmedBookings: number;
        grossRevenue: number;
        totalPageviews: number;
      }>("/api/v1/analytics/summary"),
  },

  billingPlans: {
    list: () => apiRequest<any[]>("/api/v1/billing-plans", { skipAuthRefresh: true }),
  },

  publicCollections: {
    list: (col: string) =>
      apiRequest<any[]>(`/api/v1/public/collections/${encodeURIComponent(col)}`, {
        skipAuthRefresh: true,
      }),
    submitDemoLead: (payload: Record<string, unknown>) =>
      apiRequest<any>("/api/v1/public/demo-leads", {
        method: "POST",
        body: payload,
        skipAuthRefresh: true,
      }),
    getBillingGateways: () =>
      apiRequest<{
        creemEnabled: boolean;
        tripayEnabled: boolean;
        manualEnabled: boolean;
        manualBankInstructions: string;
      }>("/api/v1/public/billing-gateways", {
        skipAuthRefresh: true,
      }),
  },

  superadmin: {
    getStats: () => apiRequest<any>("/api/v1/superadmin/stats"),
    listTenants: () => apiRequest<any[]>("/api/v1/superadmin/tenants"),
    updateTenant: (id: string, payload: Record<string, unknown>) =>
      apiRequest<any>(`/api/v1/superadmin/tenants/${encodeURIComponent(id)}`, {
        method: "PATCH",
        body: payload,
      }),
    deleteTenant: (id: string) =>
      apiRequest<{ deleted: boolean }>(`/api/v1/superadmin/tenants/${encodeURIComponent(id)}`, {
        method: "DELETE",
      }),
    listPlans: () => apiRequest<any[]>("/api/v1/superadmin/plans"),
    createPlan: (payload: Record<string, unknown>) =>
      apiRequest<any>("/api/v1/superadmin/billing-plans", {
        method: "POST",
        body: payload,
      }),
    updatePlan: (id: string, payload: Record<string, unknown>) =>
      apiRequest<any>(`/api/v1/superadmin/billing-plans/${encodeURIComponent(id)}`, {
        method: "PATCH",
        body: payload,
      }),
    deletePlan: (id: string) =>
      apiRequest<{ deleted: boolean }>(`/api/v1/superadmin/billing-plans/${encodeURIComponent(id)}`, {
        method: "DELETE",
      }),
    getGlobalSetting: (key: string) =>
      apiRequest<any>(`/api/v1/superadmin/global-settings/${encodeURIComponent(key)}`),
    saveGlobalSetting: (key: string, payload: Record<string, unknown>) =>
      apiRequest<any>(`/api/v1/superadmin/global-settings/${encodeURIComponent(key)}`, {
        method: "PUT",
        body: payload,
      }),
    getEmailConfig: () =>
      apiRequest<{
        emailProvider: string;
        senderEmail: string;
        senderName: string;
        hasApiKey: boolean;
        apiKeyMasked: string;
        hasApiKeyPrivate: boolean;
        envFallbackConfigured: boolean;
      }>("/api/v1/superadmin/email-config"),
    saveEmailConfig: (payload: {
      emailProvider: string;
      senderEmail: string;
      senderName: string;
      apiKeyPublic?: string;
      apiKeyPrivate?: string;
    }) =>
      apiRequest<{
        saved: boolean;
        emailProvider: string;
        senderEmail: string;
        senderName: string;
        hasApiKey: boolean;
        apiKeyMasked: string;
        hasApiKeyPrivate: boolean;
      }>("/api/v1/superadmin/email-config", {
        method: "PUT",
        body: payload,
      }),
    sendTestEmail: (payload: { toEmail: string; template: string }) =>
      apiRequest<{ sent: boolean; skipped?: boolean; reason?: string }>(
        "/api/v1/superadmin/email-test",
        {
          method: "POST",
          body: payload,
        }
      ),
    getBillingConfig: () =>
      apiRequest<{
        creemEnabled: boolean;
        creemMode: "test" | "live";
        hasCreemApiKey: boolean;
        creemApiKeyMasked: string;
        envCreemConfigured: boolean;
        tripayEnabled: boolean;
        tripayMode: "sandbox" | "live";
        tripayMerchantCode: string;
        hasTripayApiKey: boolean;
        tripayApiKeyMasked: string;
        hasTripayPrivateKey: boolean;
        tripayPrivateKeyMasked: string;
        manualEnabled: boolean;
        manualBankInstructions: string;
      }>("/api/v1/superadmin/billing-config"),
    saveBillingConfig: (payload: {
      creemEnabled: boolean;
      creemMode: "test" | "live";
      creemApiKey?: string;
      tripayEnabled: boolean;
      tripayMode: "sandbox" | "live";
      tripayMerchantCode?: string;
      tripayApiKey?: string;
      tripayPrivateKey?: string;
      manualEnabled: boolean;
      manualBankInstructions?: string;
    }) =>
      apiRequest<{
        saved: boolean;
        creemEnabled: boolean;
        creemMode: "test" | "live";
        hasCreemApiKey: boolean;
        creemApiKeyMasked: string;
        tripayEnabled: boolean;
        tripayMode: "sandbox" | "live";
        tripayMerchantCode: string;
        hasTripayApiKey: boolean;
        tripayApiKeyMasked: string;
        hasTripayPrivateKey: boolean;
        tripayPrivateKeyMasked: string;
        manualEnabled: boolean;
        manualBankInstructions: string;
      }>("/api/v1/superadmin/billing-config", {
        method: "PUT",
        body: payload,
      }),
    testCreemConnection: (payload?: { apiKey?: string; mode?: "test" | "live" }) =>
      apiRequest<{
        connected: boolean;
        mode: "test" | "live";
        modeMismatchWarning: string | null;
        products: Array<{
          id: string;
          name: string;
          price: number | null;
          currency: string;
          billingPeriod: string;
          status: string;
        }>;
      }>("/api/v1/superadmin/billing-creem-test", {
        method: "POST",
        body: payload || {},
      }),
    listUsers: () => apiRequest<any[]>("/api/v1/superadmin/users"),
    updateUser: (id: string, payload: Record<string, unknown>) =>
      apiRequest<{ updated: boolean }>(`/api/v1/superadmin/users/${encodeURIComponent(id)}`, {
        method: "PATCH",
        body: payload,
      }),
    deleteUser: (id: string) =>
      apiRequest<{ deleted: boolean }>(`/api/v1/superadmin/users/${encodeURIComponent(id)}`, {
        method: "DELETE",
      }),
    listTickets: () => apiRequest<any[]>("/api/v1/superadmin/tickets"),
    updateTicket: (id: string, payload: Record<string, unknown>) =>
      apiRequest<{ updated: boolean }>(`/api/v1/superadmin/tickets/${encodeURIComponent(id)}`, {
        method: "PATCH",
        body: payload,
      }),
    listCollection: (col: string) =>
      apiRequest<any[]>(`/api/v1/superadmin/collections/${encodeURIComponent(col)}`),
    addCollectionItem: (col: string, payload: Record<string, unknown>) =>
      apiRequest<any>(`/api/v1/superadmin/collections/${encodeURIComponent(col)}`, {
        method: "POST",
        body: payload,
      }),
    upsertCollectionItem: (col: string, id: string, payload: Record<string, unknown>) =>
      apiRequest<any>(
        `/api/v1/superadmin/collections/${encodeURIComponent(col)}/${encodeURIComponent(id)}`,
        {
          method: "PUT",
          body: payload,
        }
      ),
    deleteCollectionItem: (col: string, id: string) =>
      apiRequest<{ deleted: boolean }>(
        `/api/v1/superadmin/collections/${encodeURIComponent(col)}/${encodeURIComponent(id)}`,
        {
          method: "DELETE",
        }
      ),
    listAppSumoCodes: () => apiRequest<any[]>("/api/v1/superadmin/appsumo-codes"),
  },
};

export * from "./client";
export * from "./runtimeMode";
