import axios from 'axios';

const CREEM_LIVE_URL = 'https://api.creem.io/v1/checkouts';
const CREEM_TEST_URL = 'https://test-api.creem.io/v1/checkouts';

export function normalizeCreemProductId(input?: string): string {
  const raw = String(input || '').trim();
  if (!raw) return '';
  const match = raw.match(/prod_[A-Za-z0-9_-]+/);
  return match ? match[0] : raw;
}

export function isPlaceholderCreemProductId(productId?: string): boolean {
  const id = normalizeCreemProductId(productId).toLowerCase();
  if (!id) return true;
  return (
    id === 'default_product' ||
    id === 'prod_starter_123' ||
    id === 'prod_professional_123' ||
    id === 'prod_business_123' ||
    id === 'prod_enterprise_123' ||
    id.includes('placeholder') ||
    id.includes('your_')
  );
}

export async function createCreemCheckoutSession(params: {
  productId: string;
  successUrl: string;
  email: string;
  tenantId: string;
  billingInterval?: string;
  planSlug?: string;
  apiKey?: string;
  mode?: string;
}) {
  const intervalVal = params.billingInterval || 'monthly';
  const normalizedInputProductId = normalizeCreemProductId(params.productId);
  // If running in browser, call the server API to avoid CORS
  if (typeof window !== 'undefined') {
    try {
      const res = await fetch('/api/billing/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...params, productId: normalizedInputProductId || params.productId })
      });
      const data = await res.json();
      if (res.ok && (data.url || data.checkout_url)) {
        return data;
      }
      if (res.status === 403) {
        throw new Error(data?.error || 'Credit card payments are currently disabled.');
      }
      // If server returned an error object or non-200, fallback gracefully to mock checkout with exact error
      console.warn('[Creem Service] Server proxy returned non-OK response:', data);
      const errMsg = data?.error || `Checkout proxy returned HTTP ${res.status}`;
      const mockUrl = `/api/billing/mock-checkout?productId=${encodeURIComponent(normalizedInputProductId || params.productId || 'starter')}&tenantId=${encodeURIComponent(params.tenantId || 'tenant')}&email=${encodeURIComponent(params.email || '')}&successUrl=${encodeURIComponent(params.successUrl || '/')}&billingInterval=${encodeURIComponent(intervalVal)}&reason=api_error&error=${encodeURIComponent(errMsg)}`;
      return { url: mockUrl, checkout_url: mockUrl };
    } catch (e: any) {
      if (String(e?.message || '').toLowerCase().includes('disabled')) {
        throw e;
      }
      console.warn('[Creem Service] Network or fetch error in browser proxy:', e);
      const mockUrl = `/api/billing/mock-checkout?productId=${encodeURIComponent(normalizedInputProductId || params.productId || 'starter')}&tenantId=${encodeURIComponent(params.tenantId || 'tenant')}&email=${encodeURIComponent(params.email || '')}&successUrl=${encodeURIComponent(params.successUrl || '/')}&billingInterval=${encodeURIComponent(intervalVal)}&reason=api_error&error=${encodeURIComponent(e?.message || 'Network error')}`;
      return { url: mockUrl, checkout_url: mockUrl };
    }
  }

  // Server-side logic
  const rawApiKey = params.apiKey || (typeof process !== 'undefined' ? (process as any).env?.CREEM_API_KEY || (process as any).env?.VITE_CREEM_API_KEY : '');
  const apiKey = typeof rawApiKey === 'string' ? rawApiKey.trim() : '';

  // Sanitize successUrl to ensure it is a valid URL
  let cleanSuccessUrl = params.successUrl || '';
  try {
    cleanSuccessUrl = new URL(params.successUrl).toString();
  } catch {
    cleanSuccessUrl = encodeURI(params.successUrl);
  }

  const isFallback = !apiKey || 
    apiKey.toLowerCase().includes('placeholder') || 
    apiKey.toLowerCase().includes('your_') ||
    apiKey === '';

  if (isFallback) {
    console.log(`[Creem Service] No valid CREEM_API_KEY configured. Falling back to Sandbox Mock Checkout.`);
    const mockUrl = `/api/billing/mock-checkout?productId=${encodeURIComponent(normalizedInputProductId || params.productId)}&tenantId=${encodeURIComponent(params.tenantId)}&email=${encodeURIComponent(params.email)}&successUrl=${encodeURIComponent(cleanSuccessUrl)}&billingInterval=${encodeURIComponent(intervalVal)}&reason=missing_api_key`;
    return {
      checkout_url: mockUrl,
      url: mockUrl
    };
  }

  if (isPlaceholderCreemProductId(normalizedInputProductId) || !normalizedInputProductId.startsWith('prod_')) {
    const errMsg = `Plan "${params.planSlug || params.productId}" is using an unconfigured or placeholder Creem Product ID ("${params.productId}"). Update it with a real prod_... ID in Super Admin → Subscriptions & Plans.`;
    console.warn(`[Creem Service] ${errMsg}`);
    const mockUrl = `/api/billing/mock-checkout?productId=${encodeURIComponent(normalizedInputProductId || params.productId)}&tenantId=${encodeURIComponent(params.tenantId)}&email=${encodeURIComponent(params.email)}&successUrl=${encodeURIComponent(cleanSuccessUrl)}&billingInterval=${encodeURIComponent(intervalVal)}&reason=placeholder_product_id&error=${encodeURIComponent(errMsg)}`;
    return {
      checkout_url: mockUrl,
      url: mockUrl
    };
  }

  const rawMode = params.mode || (typeof process !== 'undefined' ? (process as any).env?.CREEM_MODE || (process as any).env?.VITE_CREEM_MODE : 'test');
  const isTestKeyPrefix = apiKey.startsWith('creem_test_');
  const isLive = rawMode === 'live' && !isTestKeyPrefix;
  if (rawMode === 'live' && isTestKeyPrefix) {
    console.warn('[Creem Service] Mode was set to "live" but API key starts with "creem_test_". Routing to test-api.creem.io.');
  }
  const url = isLive ? CREEM_LIVE_URL : CREEM_TEST_URL;

  const payload = {
    product_id: normalizedInputProductId,
    success_url: cleanSuccessUrl,
    metadata: {
      tenantId: params.tenantId,
      email: params.email
    }
  };

  try {
    const response = await axios.post(url, payload, {
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey
      },
      timeout: 15000
    });
    const sessionData = response.data || {};
    const finalUrl = sessionData.checkout_url || sessionData.checkoutUrl || sessionData.url || sessionData.checkout_session_url || sessionData.pay_url;
    return {
      ...sessionData,
      url: finalUrl,
      checkout_url: finalUrl
    };
  } catch (error: any) {
    const status = error.response?.status;
    const responseBody = error.response?.data;
    const rawDetail =
      typeof responseBody === 'object' && responseBody !== null
        ? (responseBody.message || responseBody.error || JSON.stringify(responseBody))
        : (typeof responseBody === 'string' ? responseBody : error.message);
    const errorDetails = String(rawDetail || error.message || 'Unknown Creem API error').slice(0, 300);
    console.warn(`[Creem API Error] URL=${url} status=${status || 'N/A'} product=${params.productId}: ${errorDetails}`);
    
    const isClientReject =
      errorDetails.toLowerCase().includes('product not found') ||
      status === 404 ||
      status === 400 ||
      status === 401 ||
      status === 403;
    if (isClientReject) {
      const displayErr = `Creem (${isLive ? 'live' : 'test'}) returned HTTP ${status || 'ERR'}: ${errorDetails}`;
      const mockUrl = `/api/billing/mock-checkout?productId=${encodeURIComponent(params.productId)}&tenantId=${encodeURIComponent(params.tenantId)}&email=${encodeURIComponent(params.email)}&successUrl=${encodeURIComponent(cleanSuccessUrl)}&billingInterval=${encodeURIComponent(intervalVal)}&reason=api_error&error=${encodeURIComponent(displayErr)}`;
      return {
        checkout_url: mockUrl,
        url: mockUrl
      };
    }

    throw new Error(`Creem.io Checkout Error: ${errorDetails}`);
  }
}

export async function moderateCreemContent(text: string) {
  // If running in browser, proxy through the backend
  if (typeof window !== 'undefined') {
    const res = await fetch('/api/billing/moderate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to moderate content');
    return data;
  }

  const rawApiKey = typeof process !== 'undefined' ? (process as any).env?.CREEM_API_KEY || (process as any).env?.VITE_CREEM_API_KEY : '';
  const apiKey = typeof rawApiKey === 'string' ? rawApiKey.trim() : '';

  const rawMode = typeof process !== 'undefined' ? (process as any).env?.CREEM_MODE || (process as any).env?.VITE_CREEM_MODE : '';
  const isLive = rawMode === 'live';
  const url = isLive ? 'https://api.creem.io/v1/moderations' : 'https://test-api.creem.io/v1/moderations';

  if (!apiKey || apiKey.toLowerCase().includes('placeholder') || apiKey === '') {
    // Basic compliance check fallback if CREEM_API_KEY is not configured
    const lower = text.toLowerCase();
    const prohibitedKeywords = ['hate', 'violence', 'illegal', 'harmful', 'nsfw', 'abuse', 'exploit', 'malware', 'weapon'];
    if (prohibitedKeywords.some(word => lower.includes(word))) {
      throw new Error('Content violates safety guidelines and moderation policy.');
    }
    return { status: 'approved', flagged: false };
  }

  try {
    const response = await axios.post(url, { text }, {
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey
      },
      timeout: 3000
    });
    // Check if the content is flagged
    if (response.data && (response.data.status === 'rejected' || response.data.flagged === true)) {
      throw new Error('Content violates safety guidelines and moderation policy.');
    }
    return response.data;
  } catch (error: any) {
    if (error.message?.includes('violates') || error.message?.includes('safety guidelines')) {
      throw error;
    }
    // If Creem API fails or endpoint is unavailable, fallback to local keyword check
    console.warn(`[Creem Moderation API Warning]: ${error.message}. Performing local safety check.`);
    const lower = text.toLowerCase();
    const prohibitedKeywords = ['hate', 'violence', 'illegal', 'harmful', 'nsfw', 'abuse', 'exploit', 'malware', 'weapon'];
    if (prohibitedKeywords.some(word => lower.includes(word))) {
      throw new Error('Content violates safety guidelines and moderation policy.');
    }
    return { status: 'approved', flagged: false };
  }
}

