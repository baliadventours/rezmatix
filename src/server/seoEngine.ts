import path from "path";
import fs from "fs";
import { getAdminDb, getDocViaRest } from "../services/firebaseAdmin.js";
import { parseRestDocument, fetchFromREST } from "../services/apiHelpers.js";

  // --- ROBUST SEO ENGINE (PERMISSION-PROOF) ---
export const getSEOContent = async (req: any, type?: 'tour' | 'blog') => {
    const db = getAdminDb();
    const reqPath = req.path;

    // 1. Core Defaults (The "Zero-Failure" Layer)
    // Default to Master SaaS marketing details
    let siteName = 'Rezmatix';
    let siteDescription = 'Rezmatix is an enterprise multi-tenant SaaS platform for tour operators and agencies. Built with AI-powered trip planning, secure billing, and modern booking workflows.';
    let defaultTitle = 'Rezmatix - All-in-One AI Tour Operator Software & Website Builder';
    
    try {
      const metaPath = path.join(process.cwd(), 'metadata.json');
      if (fs.existsSync(metaPath)) {
        const meta = JSON.parse(fs.readFileSync(metaPath, 'utf-8'));
        siteName = meta.name || siteName;
        siteDescription = meta.description || siteDescription;
      }
    } catch (e) {}

    // Helper to derive a clean brand name from a custom domain string
    const deriveBrandFromDomain = (domainStr: string) => {
      if (!domainStr) return 'Rezmatix';
      const clean = domainStr.replace(/^https?:\/\//i, '').replace(/^www\./i, '').split(':')[0].trim().toLowerCase();
      const namePart = clean.split('.')[0];
      if (!namePart || namePart === 'localhost' || namePart === 'rezmatix' || namePart === 'tripbone' || namePart === '127' || namePart === 'app') {
        return 'Rezmatix';
      }

      const knownBrands: Record<string, string> = {
        'smartbalitours': 'Smart Bali Tours',
        'baliparadisetour': 'Bali Paradise Tour',
        'baliblissfultours': 'Bali Blissful Tours',
        'baliwanderlust': 'Bali Wanderlust',
      };
      if (knownBrands[namePart]) {
        return knownBrands[namePart];
      }

      let formatted = namePart
        .replace(/[-_]/g, ' ')
        .replace(/([a-z])([A-Z])/g, '$1 $2')
        .replace(/(bali|tour|tours|paradise|blissful|wanderlust|adventure|adventures|travel|trip|trips)/gi, ' $1 ')
        .replace(/\s+/g, ' ')
        .trim();

      return formatted.replace(/\b\w/g, c => c.toUpperCase());
    };

    // Resolve tenant based on request domain or query param (identical to Client-Side TenantContext)
    let tenantDoc: any = null;
    let resolvedSlug: string | null = null;
    let resolvedCustomDomain: string | null = null;
    let resolvedHostname = 'www.rezmatix.com';
    try {
      let hostname = '';
      const forwardedHost = req.headers['x-forwarded-host'] || req.get?.('x-forwarded-host');
      const hostHeader = req.get?.('host') || '';
      if (forwardedHost) {
        hostname = (Array.isArray(forwardedHost) ? forwardedHost[0] : forwardedHost).split(',')[0].trim().split(':')[0].toLowerCase();
      } else if (hostHeader) {
        hostname = hostHeader.split(':')[0].trim().toLowerCase(); // remove port
      } else {
        hostname = (req.hostname || '').toLowerCase();
      }
      if (hostname && hostname !== 'localhost' && hostname !== '127.0.0.1' && !hostname.includes('run.app')) {
        resolvedHostname = hostname;
      }

      const queryTenant = req.query.tenant;
      const mainDomains = ['rezmatix.com', 'tripbone.com', 'localhost', '127.0.0.1'];
      const isMainDomain = mainDomains.some(domain => hostname === domain || hostname.endsWith('.' + domain));
      const isAppSubdomain = hostname.startsWith('app.') || hostname.startsWith('app-');
      const isAiStudio = hostname.includes('run.app') && !forwardedHost;

      if (queryTenant && !isAppSubdomain) {
        resolvedSlug = (queryTenant as string).toLowerCase();
      } else if (!isAppSubdomain) {
        if (!isAiStudio) {
          if (isMainDomain) {
            const parts = hostname.split('.');
            if (parts.length > 1 && parts[parts.length - 1] === 'localhost') {
              if (parts[0] !== 'www' && parts[0] !== 'localhost' && parts[0] !== 'app') {
                resolvedSlug = parts[0].toLowerCase();
              }
            } else if (parts.length > 2) {
              const subdomain = parts[0];
              if (subdomain !== 'www' && subdomain !== 'app') {
                resolvedSlug = subdomain.toLowerCase();
              }
            }
          } else {
            resolvedCustomDomain = hostname.toLowerCase();
          }
        }
      }

      if (resolvedSlug) {
        try {
          const tenantsSnap = await db.collection('tenants').where('slug', '==', resolvedSlug).limit(1).get();
          if (!tenantsSnap.empty) {
            tenantDoc = { id: tenantsSnap.docs[0].id, ...tenantsSnap.docs[0].data() };
            console.log(`[SEO Server] Resolved tenant ${resolvedSlug} (ID: ${tenantDoc.id}) via Admin SDK`);
          }
        } catch (e) {
          try {
            const docs = await fetchFromREST('tenants', undefined, {
              whereFilters: [{ field: 'slug', op: 'EQUAL', value: resolvedSlug }],
              limit: 1
            });
            if (docs && docs.length > 0) {
              tenantDoc = docs[0];
              console.log(`[SEO Server] Resolved tenant ${resolvedSlug} (ID: ${tenantDoc.id}) via REST API`);
            }
          } catch (restE) {}
        }
      } else if (resolvedCustomDomain) {
        const cleanDomain = resolvedCustomDomain.replace(/^https?:\/\//i, '').replace(/^www\./i, '').replace(/\/$/, '').trim().toLowerCase();
        const domainWithoutExt = cleanDomain.split('.')[0];
        const domainsToSearch = [
          cleanDomain,
          'www.' + cleanDomain,
          'https://' + cleanDomain,
          'https://www.' + cleanDomain,
          'http://' + cleanDomain,
          'http://www.' + cleanDomain,
          cleanDomain + '/',
          'www.' + cleanDomain + '/'
        ];

        // 1. Search tenants by customDomain
        try {
          const tenantsSnap = await db.collection('tenants').where('customDomain', 'in', domainsToSearch.slice(0, 10)).limit(1).get();
          if (!tenantsSnap.empty) {
            tenantDoc = { id: tenantsSnap.docs[0].id, ...tenantsSnap.docs[0].data() };
            console.log(`[SEO Server] Resolved tenant from custom domain ${resolvedCustomDomain} (ID: ${tenantDoc.id}) via Admin SDK`);
          }
        } catch (e) {
          try {
            const docs = await fetchFromREST('tenants', undefined, {
              whereFilters: [{ field: 'customDomain', op: 'IN', value: domainsToSearch.slice(0, 10) }],
              limit: 1
            });
            if (docs && docs.length > 0) {
              tenantDoc = docs[0];
              console.log(`[SEO Server] Resolved tenant from custom domain ${resolvedCustomDomain} (ID: ${tenantDoc.id}) via REST API`);
            }
          } catch (restE) {}
        }

        // 2. Search tenants by slug matching domain prefix
        if (!tenantDoc && domainWithoutExt) {
          try {
            const slugSnap = await db.collection('tenants').where('slug', '==', domainWithoutExt).limit(1).get();
            if (!slugSnap.empty) {
              tenantDoc = { id: slugSnap.docs[0].id, ...slugSnap.docs[0].data() };
              console.log(`[SEO Server] Resolved tenant from domain slug match ${domainWithoutExt} (ID: ${tenantDoc.id}) via Admin SDK`);
            }
          } catch (e) {
            try {
              const docs = await fetchFromREST('tenants', undefined, {
                whereFilters: [{ field: 'slug', op: 'EQUAL', value: domainWithoutExt }],
                limit: 1
              });
              if (docs && docs.length > 0) {
                tenantDoc = docs[0];
                console.log(`[SEO Server] Resolved tenant from domain slug match ${domainWithoutExt} (ID: ${tenantDoc.id}) via REST API`);
              }
            } catch (restE) {}
          }
        }

        // 3. Search settings collection for customDomain match
        if (!tenantDoc) {
          try {
            const settingsSnap = await db.collection('settings').where('customDomain', 'in', domainsToSearch.slice(0, 10)).limit(1).get();
            if (!settingsSnap.empty) {
              const matchedSettingsDoc = settingsSnap.docs[0];
              const tId = matchedSettingsDoc.id;
              const tSnap = await db.collection('tenants').doc(tId).get();
              if (tSnap.exists) {
                tenantDoc = { id: tSnap.id, ...tSnap.data() };
              } else {
                tenantDoc = { id: tId, companyName: matchedSettingsDoc.data().siteName || deriveBrandFromDomain(resolvedCustomDomain) };
              }
              console.log(`[SEO Server] Resolved tenant via settings collection customDomain match (ID: ${tenantDoc.id})`);
            }
          } catch (settingsErr) {}
        }

        // 4. Fallback in-memory scan
        if (!tenantDoc) {
          try {
            const domainCompact = (domainWithoutExt || '').replace(/[^a-z0-9]/g, '');
            const allTenantsSnap = await db.collection('tenants').get();
            let fuzzyTenantDoc: any = null;
            allTenantsSnap.docs.forEach(docSnap => {
              if (tenantDoc) return;
              const data = docSnap.data();
              if (data.customDomain) {
                const storedClean = data.customDomain.replace(/^https?:\/\//i, '').replace(/^www\./i, '').replace(/\/.*$/, '').trim().toLowerCase();
                if (storedClean === cleanDomain) {
                  tenantDoc = { id: docSnap.id, ...data };
                  console.log(`[SEO Server] Resolved tenant from custom domain ${resolvedCustomDomain} (ID: ${tenantDoc.id}) via in-memory scan`);
                  return;
                }
              }
              const slugCompact = String(data.slug || '').toLowerCase().replace(/[^a-z0-9]/g, '');
              const nameCompact = String(data.companyName || '').toLowerCase().replace(/[^a-z0-9]/g, '');
              if (data.slug && data.slug.toLowerCase() === domainWithoutExt) {
                tenantDoc = { id: docSnap.id, ...data };
                console.log(`[SEO Server] Resolved tenant from slug ${domainWithoutExt} via in-memory scan`);
              } else if (!fuzzyTenantDoc && domainCompact.length >= 4 && (slugCompact === domainCompact || nameCompact === domainCompact)) {
                fuzzyTenantDoc = { id: docSnap.id, ...data };
              }
            });
            if (!tenantDoc && fuzzyTenantDoc) {
              tenantDoc = fuzzyTenantDoc;
              console.log(`[SEO Server] Resolved tenant from compact domain match ${domainWithoutExt} (ID: ${tenantDoc.id}) via in-memory scan`);
            }
          } catch (scanErr) {}
        }
      }
    } catch (err: any) {
      console.error("[SEO Server Tenant Resolve Error]:", err.message || err);
    }

    if (tenantDoc) {
      siteName = tenantDoc.companyName || deriveBrandFromDomain(resolvedCustomDomain || '');
      siteDescription = tenantDoc.description || `Explore amazing tours and travel packages curated by ${siteName}. Book directly online with instant confirmation.`;
      defaultTitle = `${siteName} - Book Tours and Activities in Bali`;
    } else if (resolvedCustomDomain) {
      siteName = deriveBrandFromDomain(resolvedCustomDomain);
      siteDescription = `Explore amazing tours and travel packages curated by ${siteName}. Book directly online with instant confirmation.`;
      defaultTitle = `${siteName} - Book Tours and Activities in Bali`;
    }

    const cleanPath = (reqPath === '/index.html' || reqPath === '/app.html') ? '/' : (reqPath || '/');
    const canonicalUrl = `https://${resolvedHostname}${cleanPath}`;
    const defaultFavicon = '/api/uploads/q08dkhNCIxtWc4kuqnrv';
    const seo = {
      title: defaultTitle,
      description: siteDescription,
      image: tenantDoc?.logo || 'https://i.ibb.co.com/pvLCVYkM/ALAS-HARUM8-optimized.webp',
      favicon: tenantDoc?.favicon || tenantDoc?.logo || defaultFavicon,
      siteName: siteName,
      canonicalUrl,
      isTenant: Boolean(tenantDoc || resolvedCustomDomain),
      tenantId: tenantDoc?.id || null,
      isProduct: false,
      isArticle: false,
      status: tenantDoc ? `tenant-${tenantDoc.slug}` : (resolvedCustomDomain ? `custom-domain-${resolvedCustomDomain}` : 'master-default'),
      preloadedData: null as any,
      keywords: '',
      tracking: null as any
    };

    // 2. Specialized Logic (The "Known Pages" Layer)
    const segments = reqPath.split('/').filter(Boolean);
    const slug = segments.length > 0 ? segments[segments.length - 1] : '';
    
    // Explicit mappings for main dynamic-static pages
    const pageMappings: Record<string, { title: string; desc: string }> = {
      'tours': { 
        title: `Experience Tours with ${siteName}`, 
        desc: `Discover Bali's most extraordinary expeditions. Explore our curated collection of premium tours from majestic peaks to coastal sanctuaries.`
      },
      'blog': { 
        title: `Adventure Stories & Travel Guides | ${siteName}`, 
        desc: `Read our latest travel guides, tips and stories about exploring the beautiful island of Bali.`
      },
      'about': { 
        title: `About us | ${siteName}`, 
        desc: `Learn about our mission to provide the most authentic and premium experiences in Bali.`
      },
      'contact': { 
        title: `Contact Us | ${siteName}`, 
        desc: `Have questions? We're here to help you plan your perfect Bali adventure.`
      },
      'destinations': { 
        title: `Explore Bali Destinations | ${siteName}`, 
        desc: `Discover the best places to visit in Bali, from Ubud to Canggu and beyond.`
      },
      'planner': { 
        title: `AI-Powered Bali Trip Planner | ${siteName}`, 
        desc: `Create your personalized Bali itinerary in seconds with our advanced AI travel planner.`
      },
      'ai-hub': { 
        title: `AI Bali Travel Hub & Search-Grounded FAQs | ${siteName}`, 
        desc: `Consult our grounded AI Bali Concierge, browse semantic FAQs and smart packing/culture traveler tips compiled by local travel experts.`
      }
    };

    if (pageMappings[slug]) {
        seo.title = pageMappings[slug].title;
        seo.description = pageMappings[slug].desc;
        seo.status = 'static-page-mapped';
    } else if (slug && (type || segments.length > 0)) {
       const pretty = slug.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
       seo.title = `${pretty} | ${siteName}`;
       seo.description = `Experience ${pretty} with ${siteName}. Special offers and easy booking available.`;
       seo.status = 'slug-parsed';
    }

    if (reqPath === '/' || reqPath === '/index.html' || reqPath === '/app.html') {
       if (tenantDoc || resolvedCustomDomain) {
         seo.title = `${siteName} - Book Tours and Activities in Bali`;
         seo.description = siteDescription;
         seo.status = tenantDoc ? 'tenant-home-default' : 'custom-domain-home-default';
       } else {
         seo.title = defaultTitle;
         seo.description = siteDescription;
         seo.status = 'master-home-default';
       }
    }

    // 3. Database Fetch (The "Gold Standard" Layer - with resilient permission-proof REST fallback)
    // Avoid loading 'general' master settings for custom domains if tenant document is not found
    const settingsDocId = tenantDoc ? tenantDoc.id : (resolvedCustomDomain ? null : 'general');
    let settings: any = null;
    if (settingsDocId) {
      try {
        const settingsSnap = await db.collection('settings').doc(settingsDocId).get();
        if (settingsSnap.exists) {
          settings = settingsSnap.data() || {};
          console.log(`[SEO Admin] Successfully fetched ${settingsDocId} settings via Admin SDK`);
        }
      } catch (e: any) {
        try {
          settings = await fetchFromREST('settings', settingsDocId);
          if (settings) {
            console.log(`[SEO Channel] Successfully matched ${settingsDocId} settings`);
          }
        } catch (restErr: any) {}
      }
    }

    // Also fetch globalBrand and globalSEO for central SaaS branding & favicon support
    let globalBrandData: any = null;
    let globalSEOData: any = null;
    try {
      const gbSnap = await db.collection('settings').doc('globalBrand').get();
      if (gbSnap.exists) globalBrandData = gbSnap.data();
    } catch (e) {
      try {
        globalBrandData = await fetchFromREST('settings', 'globalBrand');
      } catch (err) {}
    }

    try {
      const gsSnap = await db.collection('settings').doc('globalSEO').get();
      if (gsSnap.exists) globalSEOData = gsSnap.data();
    } catch (e) {
      try {
        globalSEOData = await fetchFromREST('settings', 'globalSEO');
      } catch (err) {}
    }

    if (globalBrandData) {
      if (globalBrandData.faviconUrl && (!tenantDoc || !settings?.faviconURL)) {
        seo.favicon = globalBrandData.faviconUrl;
      }
      if (globalBrandData.logoUrl && !tenantDoc) {
        seo.image = globalBrandData.logoUrl;
      }
      if (globalBrandData.platformName && (!tenantDoc && !resolvedCustomDomain)) {
        seo.siteName = globalBrandData.platformName;
      }
    }

    if (globalSEOData) {
      if (globalSEOData.favicon && (!tenantDoc || !settings?.faviconURL) && !globalBrandData?.faviconUrl) {
        seo.favicon = globalSEOData.favicon;
      }
      if (globalSEOData.title && (!tenantDoc && !resolvedCustomDomain)) {
        seo.title = globalSEOData.title;
      }
      if (globalSEOData.description && (!tenantDoc && !resolvedCustomDomain)) {
        seo.description = globalSEOData.description;
      }
      if (globalSEOData.image && !globalBrandData?.logoUrl && !tenantDoc) {
        seo.image = globalSEOData.image;
      }
    }

    if (settings && (tenantDoc || (!resolvedCustomDomain && !resolvedSlug))) {
      seo.siteName = settings.siteName || tenantDoc?.companyName || seo.siteName;
      seo.image = settings.ogImage || settings.heroImage || settings.logoURL || tenantDoc?.logo || seo.image;
      seo.favicon = settings.faviconURL || tenantDoc?.favicon || tenantDoc?.logo || globalBrandData?.faviconUrl || globalSEOData?.favicon || seo.favicon;
      if (settings.siteKeywords) {
        seo.keywords = settings.siteKeywords;
      }
      // Extract tenant analytics & tag manager settings for SSR injection
      seo.tracking = {
        gtmId: (settings.gtmId || '').trim(),
        googleAdsId: (settings.googleAdsId || '').trim(),
        googleAdsConversionLabel: (settings.googleAdsConversionLabel || '').trim(),
        gaMeasurementId: (settings.gaMeasurementId || settings.googleAnalyticsId || settings.measurementId || '').trim(),
        gaCustomScript: (settings.gaCustomScript || settings.customScript || '').trim(),
        gtmBodyScript: (settings.gtmBodyScript || '').trim()
      };
      if (reqPath === '/' || reqPath === '/index.html' || reqPath === '/app.html') {
        let derivedTitle = settings.metaTitle;
        if (!derivedTitle && settings.homeTitleFormat) {
          derivedTitle = settings.homeTitleFormat.replace(/\{\{siteName\}\}/gi, seo.siteName);
        }
        seo.title = derivedTitle || (tenantDoc || resolvedCustomDomain ? `${seo.siteName} - Book Tours and Activities in Bali` : defaultTitle);
        seo.description = settings.siteDescription || settings.metaDescription || seo.description;
      }
    }

    try {
      // Determine content type and collection
      let collection = '';
      let isSingleDoc = false;

      if (reqPath.startsWith('/tour/')) {
        collection = 'tours';
        isSingleDoc = true;
      } else if (reqPath.startsWith('/blog/')) {
        collection = 'posts';
        isSingleDoc = true;
      } else if (reqPath === '/' || reqPath === '/index.html' || reqPath === '/app.html') {
        // PRELOAD HOME CONTENT: Fetch featured tours and categories for the home page
        let featured: any[] = [];
        let categories: any[] = [];
        
        const pruneTour = (t: any) => {
          if (!t) return null;
          return {
            id: t.id,
            slug: t.slug || "",
            title: t.title || "",
            duration: t.duration || "",
            regularPrice: t.regularPrice || 0,
            discountPrice: t.discountPrice || null,
            featuredImage: t.featuredImage || "",
            gallery: Array.isArray(t.gallery) && t.gallery.length > 0 ? [t.gallery[0]] : [],
            imageLabelId: t.imageLabelId || null,
            belowTitleLabelId: t.belowTitleLabelId || null,
            priceLabelId: t.priceLabelId || null,
            location: t.location || "",
            rating: t.rating ?? null,
            reviewsCount: t.reviewsCount ?? null,
            status: t.status || null,
            createdAt: t.createdAt || null
          };
        };

        try {
          let toursQuery = db.collection('tours').where('status', 'in', ['published', 'active']);
          if (tenantDoc) {
            toursQuery = toursQuery.where('tenantId', '==', tenantDoc.id);
          }
          const [featuredToursSnap, categoriesSnap] = await Promise.all([
            toursQuery.orderBy('createdAt', 'desc').limit(12).get(),
            db.collection('categories').orderBy('name', 'asc').get()
          ]);
          
          featured = featuredToursSnap.docs.map(doc => pruneTour({ id: doc.id, ...doc.data() })).filter(Boolean);
          categories = categoriesSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
          console.log("[SEO Admin] Successfully preloaded and pruned home content via Admin SDK");
        } catch (adminHomeErr: any) {
          try {
            const whereFilters: any[] = [{ field: 'status', op: 'IN', value: ['published', 'active'] }];
            if (tenantDoc) {
              whereFilters.push({ field: 'tenantId', op: 'EQUAL', value: tenantDoc.id });
            }
            const [featuredRest, categoriesRest] = await Promise.all([
              fetchFromREST('tours', undefined, {
                whereFilters,
                orderByField: 'createdAt',
                direction: 'DESCENDING',
                limit: 12
              }),
              fetchFromREST('categories', undefined, {
                orderByField: 'name',
                direction: 'ASCENDING'
              })
            ]);
            featured = (featuredRest || []).map(pruneTour).filter(Boolean);
            categories = categoriesRest || [];
            console.log("[SEO Channel] Successfully preloaded and pruned dynamic home content list");
          } catch (restHomeErr: any) {
            // Silently fallback to standard empty arrays
          }
        }
        
        seo.preloadedData = { 
          featuredTours: featured,
          categories: categories,
          settings: settings || null
        };
        seo.status = tenantDoc ? `tenant-${tenantDoc.slug}-hydrated` : 'db-home-hydrated';
      }

      if (isSingleDoc && slug) {
        let docData: any = null;
        try {
          const querySnap = await db.collection(collection).where('slug', '==', slug).limit(1).get();
          if (!querySnap.empty) {
            docData = { id: querySnap.docs[0].id, ...querySnap.docs[0].data() };
            console.log(`[SEO Admin] Successfully fetched single doc (${collection}/${slug}) via Admin SDK`);
          }
        } catch (adminDocErr: any) {
          try {
            // Retrieve the resource strictly by slug, matching the equivalent Admin SDK query.
            // This prevents mismatching statuses where tours use 'active' and posts use 'published'.
            const docsList = await fetchFromREST(collection, undefined, {
              whereFilters: [
                { field: 'slug', op: 'EQUAL', value: slug }
              ],
              limit: 1
            });
            if (docsList && docsList.length > 0) {
              docData = docsList[0];
              console.log(`[SEO Channel] Successfully matched single resource: ${collection}/${slug}`);
            }
          } catch (restDocErr: any) {
            // Silently fallback
          }
        }

        if (docData) {
          seo.preloadedData = docData;

          // 3a. Use Explicit SEO fields if they exist
          if (docData.seo) {
            seo.title = docData.seo.title || (docData.title + ' | ' + seo.siteName);
            seo.description = docData.seo.description || docData.excerpt || docData.description || seo.description;
            seo.image = docData.seo.ogImage || docData.featuredImage || (docData.gallery && docData.gallery[0]) || seo.image;
          } else {
            // Fallback to basic fields
            seo.title = docData.title + ' | ' + seo.siteName;
            seo.description = docData.excerpt || docData.description || seo.description;
            seo.image = docData.featuredImage || (docData.gallery && docData.gallery[0]) || seo.image;
          }

          seo.isProduct = collection === 'tours';
          seo.isArticle = collection === 'posts';
          seo.status = 'db-verified-hydrated';
        }
      }
    } catch (dbErr: any) {
      // Quiet fallback
    }

    return seo;
  };

  export const applySEO = (html: string, seo: any) => {
    const safeTitle = (seo.title || seo.siteName || 'Tripbone').replace(/"/g, '&quot;');
    const safeDesc = (seo.description || '').replace(/"/g, '&quot;');
    const safeKeywords = (seo.keywords || '').replace(/"/g, '&quot;');
    const safeImage = seo.image || 'https://i.ibb.co.com/pvLCVYkM/ALAS-HARUM8-optimized.webp';
    const safeFavicon = seo.favicon || '/api/uploads/q08dkhNCIxtWc4kuqnrv';
    const safeType = seo.isProduct ? 'product' : (seo.isArticle ? 'article' : 'website');
    const safeSiteName = (seo.siteName || 'Rezmatix').replace(/"/g, '&quot;');
    const safeCanonical = (seo.canonicalUrl || 'https://www.rezmatix.com/').replace(/"/g, '&quot;');

    const debugTag = `\n    <!-- SEO INJECTED BY SERVER (${seo.status}) - ${new Date().toISOString()} -->\n    <meta name="seo-engine" content="express-ssr-v4" />\n    <meta name="seo-status" content="${seo.status}" />`;

    // Data injection for hydration (escape < as \u003c to prevent premature HTML script tag closing)
    const jsonString = JSON.stringify(seo.preloadedData).replace(/</g, '\\u003c');
    const dataScript = seo.preloadedData ? `\n    <script id="preloaded-data" type="application/json">${jsonString}</script>\n    <script>window.__PRELOADED_DATA__ = JSON.parse(document.getElementById('preloaded-data').innerHTML);</script>` : '';

    // Build Schema.org JSON-LD Structured Data per page/tenant type
    let jsonLdObj: any = null;
    if (seo.isProduct && seo.preloadedData) {
      const priceVal = seo.preloadedData.discountPrice || seo.preloadedData.regularPrice || 0;
      jsonLdObj = {
        '@context': 'https://schema.org',
        '@type': 'Product',
        name: seo.preloadedData.title || seo.title,
        description: seo.description,
        image: safeImage,
        brand: {
          '@type': 'Brand',
          name: seo.siteName || 'Rezmatix'
        },
        offers: {
          '@type': 'Offer',
          url: seo.canonicalUrl || 'https://www.rezmatix.com/',
          priceCurrency: 'USD',
          price: String(priceVal),
          availability: 'https://schema.org/InStock'
        }
      };
    } else if (seo.isArticle && seo.preloadedData) {
      jsonLdObj = {
        '@context': 'https://schema.org',
        '@type': 'BlogPosting',
        headline: seo.preloadedData.title || seo.title,
        description: seo.description,
        image: safeImage,
        publisher: {
          '@type': 'Organization',
          name: seo.siteName || 'Rezmatix'
        }
      };
    } else if (seo.isTenant) {
      jsonLdObj = {
        '@context': 'https://schema.org',
        '@type': 'TravelAgency',
        name: seo.siteName || 'Rezmatix Partner',
        description: seo.description,
        url: seo.canonicalUrl || 'https://www.rezmatix.com/',
        image: safeImage
      };
    } else {
      jsonLdObj = {
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        name: seo.siteName || 'Rezmatix',
        applicationCategory: 'BusinessApplication',
        operatingSystem: 'Web',
        description: seo.description,
        url: seo.canonicalUrl || 'https://www.rezmatix.com/'
      };
    }
    const jsonLdScript = jsonLdObj
      ? `\n    <script type="application/ld+json">${JSON.stringify(jsonLdObj).replace(/</g, '\\u003c')}</script>`
      : '';

    let modified = html;

    // 1. Direct placeholder replacements
    modified = modified.replace(/__SEO_TITLE__/g, safeTitle);
    modified = modified.replace(/__SEO_DESCRIPTION__/g, safeDesc);
    modified = modified.replace(/__SEO_KEYWORDS__/g, safeKeywords);
    modified = modified.replace(/__SEO_IMAGE__/g, safeImage);
    modified = modified.replace(/__SEO_FAVICON__/g, safeFavicon);
    modified = modified.replace(/__SEO_TYPE__/g, safeType);
    modified = modified.replace(/__SEO_SITE_NAME__/g, safeSiteName);

    // 2. Clear out any legacy/hardcoded elements just in case the template hasn't been updated
    // Strip existing title
    modified = modified.replace(/<title>.*?<\/title>/gi, '');
    // Strip existing meta descriptions
    modified = modified.replace(/<meta\s+[^>]*name=["']description["'][^>]*\/?>/gi, '');
    // Strip existing keywords
    modified = modified.replace(/<meta\s+[^>]*name=["']keywords["'][^>]*\/?>/gi, '');
    // Strip existing og:* tags
    modified = modified.replace(/<meta\s+[^>]*property=["']og:[^"']*["'][^>]*\/?>/gi, '');
    // Strip existing twitter:* tags
    modified = modified.replace(/<meta\s+[^>]*name=["']twitter:[^"']*["'][^>]*\/?>/gi, '');
    // Strip apple-mobile-web-app-title
    modified = modified.replace(/<meta\s+[^>]*name=["']apple-mobile-web-app-title["'][^>]*\/?>/gi, '');
    // Strip favicon & canonical links
    modified = modified.replace(/<link\s+[^>]*rel=["'](icon|shortcut icon|apple-touch-icon|canonical)["'][^>]*\/?>/gi, '');

    // 3. Assemble Tracking & Tag Manager Scripts (GTM, Google Ads, GA4, Custom Scripts)
    let trackingHeadTags = '';
    let trackingBodyTags = '';

    const tracking = seo.tracking || {};
    const gtmId = (tracking.gtmId || '').trim();
    const gaId = (tracking.gaMeasurementId || '').trim();
    const adsId = (tracking.googleAdsId || '').trim();
    const headScript = (tracking.gaCustomScript || '').trim();
    const bodyScript = (tracking.gtmBodyScript || '').trim();

    // 3a. Official Google Tag Manager container injection
    if (gtmId && gtmId.startsWith('GTM-')) {
      trackingHeadTags += `\n    <!-- Google Tag Manager -->
    <script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
    new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
    j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
    'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
    })(window,document,'script','dataLayer','${gtmId}');</script>
    <!-- End Google Tag Manager -->`;

      trackingBodyTags += `\n    <!-- Google Tag Manager (noscript) -->
    <noscript><iframe src="https://www.googletagmanager.com/ns.html?id=${gtmId}"
    height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>
    <!-- End Google Tag Manager (noscript) -->`;
    }

    // 3b. Official Google Tag (gtag.js) for GA4 and Google Ads
    const primaryGtagId = gaId || adsId;
    if (primaryGtagId) {
      trackingHeadTags += `\n    <!-- Google tag (gtag.js) -->
    <script async src="https://www.googletagmanager.com/gtag/js?id=${primaryGtagId}"></script>
    <script>
      window.dataLayer = window.dataLayer || [];
      function gtag(){dataLayer.push(arguments);}
      gtag('js', new Date());
      ${gaId ? `gtag('config', '${gaId}', { cookie_domain: 'auto', cookie_flags: 'SameSite=None;Secure' });` : ''}
      ${adsId ? `gtag('config', '${adsId}', { cookie_domain: 'auto', cookie_flags: 'SameSite=None;Secure' });` : ''}
    </script>`;
    }

    // 3c. Custom script injections
    if (headScript) {
      trackingHeadTags += `\n    <!-- Custom Head Script -->\n    ${headScript}`;
    }
    if (bodyScript) {
      trackingBodyTags += `\n    <!-- Custom Body Script -->\n    ${bodyScript}`;
    }

    // 4. Inject fully compiled fresh tags right before </head>
    const ogTags = `
    <title>${safeTitle}</title>
    <meta name="description" content="${safeDesc}" />
    <meta name="keywords" content="${safeKeywords}" />
    <link rel="canonical" href="${safeCanonical}" />
    <meta name="apple-mobile-web-app-title" content="${safeSiteName}" />
    <meta name="apple-mobile-web-app-capable" content="yes" />
    <meta name="mobile-web-app-capable" content="yes" />
    <link rel="icon" href="${safeFavicon}" />
    <link rel="shortcut icon" href="${safeFavicon}" />
    <link rel="apple-touch-icon" href="${safeFavicon}" />
    <meta property="og:title" content="${safeTitle}" />
    <meta property="og:description" content="${safeDesc}" />
    <meta property="og:url" content="${safeCanonical}" />
    <meta property="og:image" content="${safeImage}" />
    <meta property="og:type" content="${safeType}" />
    <meta property="og:site_name" content="${safeSiteName}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${safeTitle}" />
    <meta name="twitter:description" content="${safeDesc}" />
    <meta name="twitter:image" content="${safeImage}" />${jsonLdScript}${dataScript}${debugTag}${trackingHeadTags}`;

    modified = modified.replace('</head>', `${ogTags}</head>`);

    // 5. Inject body tags right after <body>
    if (trackingBodyTags) {
      modified = modified.replace(/<body[^>]*>/i, (match) => `${match}${trackingBodyTags}`);
    }

    return modified;
  };
