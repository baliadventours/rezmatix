import axios from "axios";
import crypto from "crypto";
import admin from "firebase-admin";
import { getAdminDb, verifyAdmin, getDocViaRest, writeDocViaRest, createDocViaRest } from "../../services/firebaseAdmin.js";
import { parseRestDocument, fetchFromREST } from "../../services/apiHelpers.js";

export function registerWhatsAppRoutes(app: any, db: any) {
  // Helper to log all incoming and outgoing WhatsApp messages recursively into Firestore for robust CRM syncing
  const logMessageToFirestore = async (msg: {
    id: string;
    chatId: string;
    from: string;
    to: string;
    body: string;
    direction: 'incoming' | 'outgoing';
    timestamp: any;
    fromMe?: boolean;
    senderName?: string;
    session?: string;
  }) => {
    try {
      const chatId = msg.chatId;
      if (!chatId) return;

      const msgDocId = msg.id || `msg-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
      const messageRef = db.collection('whatsapp_messages').doc(msgDocId);

      // Declare epoch seconds timestamp standard
      let ts = typeof msg.timestamp === 'number' ? msg.timestamp : Math.floor(Date.now() / 1000);
      if (ts > 9999999999) { // convert millisecond epoch to second epoch
        ts = Math.floor(ts / 1000);
      }

      const payload = {
        id: msgDocId,
        chatId: chatId,
        from: msg.from,
        to: msg.to,
        body: msg.body || '',
        direction: msg.direction,
        fromMe: msg.fromMe ?? (msg.direction === 'outgoing'),
        timestamp: ts,
        createdAt: new Date().toISOString(),
        session: msg.session || 'baliadventours'
      };

      await messageRef.set(payload, { merge: true });

      // Update or Create the Chat/Contact record in Firestore so the chat list shows it
      const chatRef = db.collection('whatsapp_chats').doc(chatId);
      const chatSnap = await chatRef.get();
      
      const chatName = msg.senderName || chatId.split('@')[0];

      const chatPayload = {
        chatId: chatId,
        name: chatName,
        updatedAt: new Date().toISOString(),
        session: msg.session || 'baliadventours',
        lastMessage: {
          id: payload.id,
          body: payload.body,
          fromMe: payload.fromMe,
          timestamp: payload.timestamp,
          direction: payload.direction,
          createdAt: payload.createdAt
        }
      };

      if (!chatSnap.exists) {
        await chatRef.set(chatPayload);
      } else {
        const currentData = chatSnap.data();
        const currentTS = currentData?.lastMessage?.timestamp || 0;
        if (payload.timestamp >= currentTS) {
          await chatRef.update({
            updatedAt: chatPayload.updatedAt,
            lastMessage: chatPayload.lastMessage,
            session: msg.session || 'baliadventours'
          });
        }
      }
    } catch (err) {
      console.error("[logMessageToFirestore Error]:", err);
    }
  };

  // Helper to find session key case-insensitively in any JSON object hierarchy
  const findSessionIdCaseInsensitive = (obj: any): string | undefined => {
    if (!obj || typeof obj !== 'object') return undefined;
    
    // Check keys of the current object level
    const keys = Object.keys(obj);
    for (const key of keys) {
      const lowerKey = key.toLowerCase();
      if (lowerKey === 'session' || 
          lowerKey === 'sessionid' || 
          lowerKey === 'sessionname' || 
          lowerKey === 'session_id') {
        const val = obj[key];
        if (val && typeof val === 'string') return val.trim();
        if (val && typeof val === 'number') return String(val).trim();
      }
    }

    // Recursively check common sub-structures (avoid infinite loops by choosing specific keys)
    const candidates = ['data', 'payload', 'message', 'object'];
    for (const cand of candidates) {
      if (obj[cand]) {
        const result = findSessionIdCaseInsensitive(obj[cand]);
        if (result) return result;
      }
    }

    return undefined;
  };

  // API Route: Webhook verification handshake for Meta WABA (WhatsApp Cloud API)
  app.get("/api/whatsapp/webhook", async (req, res) => {
    try {
      const mode = req.query['hub.mode'];
      const token = req.query['hub.verify_token'];
      const challenge = req.query['hub.challenge'];

      console.log(`[WhatsApp Webhook GET] Verification handshake requested. Mode: ${mode}, Token: ${token}`);

      if (mode && token) {
        if (mode === 'subscribe') {
          let settings: any = {};
          try {
            const settingsDoc = await db.collection('communicationSettings').doc('global').get();
            if (settingsDoc.exists) {
              settings = settingsDoc.data();
            }
          } catch (dbErr) {
            console.error("[WhatsApp Webhook GET] Settings DB Fetch failed:", dbErr);
          }

          const expectedVerifyToken = settings.wabaVerifyToken || 'baliadventours';

          if (token === expectedVerifyToken) {
            console.log("[WhatsApp Webhook GET] Handshake SUCCESSFUL! Echoing challenge back.");
            return res.status(200).send(challenge);
          } else {
            console.warn(`[WhatsApp Webhook GET] Handshake FAILED: Verify token mismatch. Expected: ${expectedVerifyToken}, Received: ${token}`);
            return res.status(403).send("Forbidden: Verification token mismatch");
          }
        }
      }
      return res.status(400).send("Bad Request: Missing hub.mode or hub.verify_token");
    } catch (error: any) {
      console.error("[WhatsApp Webhook GET Error]:", error);
      return res.status(500).send("Internal Server Error");
    }
  });

  // API Route: Webhook receiver for OpenWA gateway events (capture any inbound and outbound messages live)
  app.post("/api/whatsapp/webhook", async (req, res) => {
    try {
      if (req.body?.object === "whatsapp_business_account" && req.body?.entry) {
        console.log("[WhatsApp Webhook] WABA Cloud API Event triggered:", JSON.stringify(req.body).substring(0, 600));
        const entries = req.body.entry;
        for (const entry of entries) {
          const changes = entry.changes;
          if (!changes) continue;
          for (const change of changes) {
            if (change.field === "messages") {
              const value = change.value;
              if (value && value.messages && value.messages.length > 0) {
                const message = value.messages[0];
                const fromPhone = message.from;
                const msgId = message.id;
                const contact = value.contacts?.[0];
                const senderName = contact?.profile?.name || "Customer";
                let textBody = "";

                if (message.type === "text" && message.text) {
                  textBody = message.text.body;
                } else if (message.type === "interactive") {
                  const interactive = message.interactive;
                  if (interactive.type === "button_reply") {
                    textBody = interactive.button_reply?.title || "";
                  } else if (interactive.type === "list_reply") {
                    textBody = interactive.list_reply?.title || "";
                  }
                } else {
                  textBody = `[Received ${message.type} message]`;
                }

                console.log(`[WhatsApp WABA Webhook] Message from +${fromPhone} (${senderName}): ${textBody}`);
                
                try {
                  await db.collection('email_logs').add({
                    type: 'WABA Message Received',
                    to: `+${fromPhone} (${senderName})`,
                    provider: 'waba',
                    status: 'success',
                    createdAt: new Date(),
                    errorMessage: `Incoming WhatsApp: "${textBody}" (Message ID: ${msgId})`
                  });
                } catch (logErr: any) {
                  console.error("[WhatsApp Webhook] Logging received message to firestore failed:", logErr.message);
                }
              } else if (value && value.statuses && value.statuses.length > 0) {
                const status = value.statuses[0];
                console.log(`[WhatsApp WABA Webhook] Message status update. Recipient: ${status.recipient_id}, Status: ${status.status}, ID: ${status.id}`);
                
                try {
                  await db.collection('email_logs').add({
                    type: `WABA Delivery Status: ${status.status.toUpperCase()}`,
                    to: `+${status.recipient_id}`,
                    provider: 'waba',
                    status: status.status === 'failed' ? 'skipped' : 'success',
                    createdAt: new Date(),
                    errorMessage: `Status ID: ${status.id}`
                  });
                } catch (logErr: any) {
                  console.error("[WhatsApp Webhook] Logging status update to firestore failed:", logErr.message);
                }
              }
            }
          }
        }
        return res.status(200).json({ success: true, message: "WABA webhook processed successfully" });
      }

      console.log("[WhatsApp Webhook] Event triggered:", req.body?.event, JSON.stringify(req.body).substring(0, 400));
      
      // Look up our active setup session
      let settings: any = {};
      try {
        const settingsDoc = await db.collection('communicationSettings').doc('global').get();
        if (settingsDoc.exists) {
          settings = settingsDoc.data();
        }
      } catch (dbErr) {
        console.error("[WhatsApp Webhook] Settings DB Fetch failed:", dbErr);
      }
      const activeSession = settings.openwaSessionId || 'baliadventours';

      // Load active session metadata to get its UUID on the gateway for webhook validation
      let activeSessionId = settings.resolvedSessionId || '';
      const baseUrl = settings.openwaBaseUrl || 'https://openwa-dashboard-production-b24e.up.railway.app';
      const token = settings.openwaApiKey;
      if (!activeSessionId && token) {
        try {
          const resolved = await resolveOpenWaSession(baseUrl, token, activeSession);
          if (resolved && resolved.id) {
            activeSessionId = String(resolved.id).trim();
          }
        } catch (resolveErr: any) {
          console.log(`[WhatsApp Webhook] Active session UUID resolve failed: ${resolveErr.message}`);
        }
      }

      // Extract incoming session ID case-insensitively and defensively
      let incomingSession = findSessionIdCaseInsensitive(req.body) || '';
      
      // Fallback searches in query or headers
      if (!incomingSession) {
        incomingSession = String(
          req.query?.session || 
          req.query?.sessionId || 
          req.headers?.['x-session-id'] || 
          req.headers?.['session'] || 
          ''
        ).trim();
      }

      const cleanIncoming = incomingSession.trim().toLowerCase();
      const cleanActiveName = activeSession.trim().toLowerCase();
      const cleanActiveId = activeSessionId.trim().toLowerCase();

      // Verify the incoming session to filter out noise from other instances on the shared gateway url
      if (cleanIncoming && cleanActiveName) {
        const matchesName = cleanIncoming === cleanActiveName;
        const matchesId = cleanActiveId ? (cleanIncoming === cleanActiveId) : false;
        
        if (!matchesName && !matchesId) {
          console.log(`[WhatsApp Webhook] Ignored event for session "${incomingSession}". Configured: name="${activeSession}", id="${activeSessionId}".`);
          return res.status(200).json({ success: true, message: `Ignored message from foreign session: ${incomingSession}` });
        }
      }

      let msgData = req.body;
      if (req.body?.data) {
        msgData = req.body.data;
      } else if (req.body?.payload) {
        msgData = req.body.payload;
      } else if (req.body?.message) {
        msgData = req.body.message;
      }

      const from = msgData.from || msgData.senderId || msgData.chatId || msgData.from_jid || 'unknown';
      const to = msgData.to || msgData.receiverId || msgData.to_jid || 'unknown';
      const body = msgData.body || msgData.text || msgData.message || msgData.payload || '';
      const id = msgData.id || msgData.messageId || msgData.msg_id || `msg-${Date.now()}`;
      const fromMe = msgData.fromMe ?? msgData.from_me ?? (msgData.direction === 'outgoing') ?? false;
      const senderName = msgData.sender?.name || msgData.sender?.formattedName || msgData.sender?.pushname || msgData.contact?.name || msgData.pushname;

      let chatId = msgData.chatId || msgData.chat?.id || (fromMe ? to : from);
      if (chatId) {
        chatId = String(chatId);
        if (!chatId.includes('@') && /^\d+$/.test(chatId)) {
          chatId = `${chatId}@c.us`;
        }
      }

      if (chatId && chatId !== 'unknown' && body) {
        // WhatsApp CRM is disabled at user's request. Bypass storing to Firestore entirely to conserve quota.
        console.log(`[WhatsApp Webhook] CRM is disabled. Bypassing Firestore writes for JID: ${chatId}`);
        return res.status(200).json({ success: true, message: "CRM is disabled, database write bypassed." });
      }

      res.status(200).json({ success: true, message: "Webhook payload processed securely" });
    } catch (err: any) {
      console.error("[WhatsApp Webhook Router Error]:", err.message);
      res.status(200).json({ success: false, error: err.message });
    }
  });

  // API Route: WAutomation Webhook Receiver (https://wautomation.ai.studio)
  app.post(["/webhooks/whatsapp", "/api/webhooks/wautomation", "/api/whatsapp/wautomation"], async (req, res) => {
    try {
      const signature = req.headers['x-wautomation-signature'];
      
      // Fetch communication settings to get configured webhook secret
      let settings: any = {};
      try {
        const settingsDoc = await db.collection('communicationSettings').doc('global').get();
        if (settingsDoc.exists) {
          settings = settingsDoc.data();
        }
      } catch (dbErr) {
        console.error("[WAutomation Webhook DB Fetch Error]:", dbErr);
      }

      const webhookSecret = settings.wautomationWebhookSecret || process.env.WAUTOMATION_WEBHOOK_SECRET;

      // Verify HMAC SHA-256 signature if secret is configured
      if (webhookSecret) {
        const rawBody = typeof req.body === 'string' ? req.body : JSON.stringify(req.body);
        const expected = 'sha256=' + crypto.createHmac('sha256', webhookSecret).update(rawBody).digest('hex');

        if (signature !== expected) {
          console.warn(`[WAutomation Webhook] Invalid signature. Received: ${signature}, Expected: ${expected}`);
          return res.status(401).json({ error: 'Invalid webhook signature' });
        }
      }

      const { event, data } = req.body || {};
      console.log(`[WAutomation Webhook] Event: ${event}`, data ? JSON.stringify(data).substring(0, 300) : '');

      if (event === 'message.received' && data) {
        const fromNumber = data.from_number || data.from || 'unknown';
        const text = data.text || data.message || '';
        console.log('Incoming WhatsApp from:', fromNumber, 'Text:', text);
        
        try {
          await db.collection('email_logs').add({
            type: 'WAutomation Message Received',
            to: `+${fromNumber}`,
            provider: 'wautomation',
            status: 'success',
            createdAt: new Date(),
            errorMessage: `Incoming WhatsApp: "${text}"`
          });
        } catch (logErr: any) {
          console.error("[WAutomation Webhook Log Error]:", logErr.message);
        }
      }

      return res.json({ received: true });
    } catch (err: any) {
      console.error("[WAutomation Webhook Handler Error]:", err.message);
      return res.status(500).json({ error: err.message || 'Internal server error' });
    }
  });

  // Helper for resolving friendly session names to UUIDs on OpenWA
  const resolveOpenWaSession = async (baseUrl: string, token: string, sessionNameOrId: string) => {
    const cleanToken = token.replace('Bearer ', '').trim();
    const headers = {
      'Authorization': `Bearer ${cleanToken}`,
      'X-API-Key': cleanToken,
      'X-Api-Key': cleanToken,
      'api-key': cleanToken,
      'Content-Type': 'application/json'
    };

    // 1. Get List of all active sessions
    const response = await axios.get(`${baseUrl.replace(/\/$/, '')}/api/sessions`, {
      headers,
      timeout: 5000
    });

    if (Array.isArray(response.data)) {
      // 2. Locate by name or database UUID id case-insensitively
      const match = response.data.find((s: any) => {
        const sName = String(s.name || '').trim().toLowerCase();
        const sId = String(s.id || '').trim().toLowerCase();
        const searchVal = String(sessionNameOrId || '').trim().toLowerCase();
        return sName === searchVal || sId === searchVal;
      });
      if (match) {
        console.log(`[WhatsApp Server Resolve] Resolved "${sessionNameOrId}" to UUID "${match.id}" with status "${match.status}"`);
        // Silently persist the resolved UUID for hot-path webhook checks
        db.collection('communicationSettings').doc('global').get().then(doc => {
          if (doc.exists) {
            const data = doc.data();
            if (data && data.openwaSessionId === sessionNameOrId && data.resolvedSessionId !== match.id) {
              db.collection('communicationSettings').doc('global').update({
                resolvedSessionId: match.id,
                resolvedSessionStatus: match.status || 'unknown'
              }).catch(dbErr => console.error("[resolveOpenWaSession Cache Save Error]:", dbErr));
            }
          }
        }).catch(() => {});
        return match;
      }
    }
    
    // Fallback to direct GET call if not found in list
    const fallbackRes = await axios.get(`${baseUrl.replace(/\/$/, '')}/api/sessions/${sessionNameOrId}`, {
      headers,
      timeout: 5000
    });
    const fallbackData = fallbackRes.data;
    if (fallbackData && fallbackData.id) {
      // Silently persist session in fallback case too
      db.collection('communicationSettings').doc('global').get().then(doc => {
        if (doc.exists) {
          const data = doc.data();
          if (data && data.openwaSessionId === sessionNameOrId && data.resolvedSessionId !== fallbackData.id) {
            db.collection('communicationSettings').doc('global').update({
              resolvedSessionId: fallbackData.id,
              resolvedSessionStatus: fallbackData.status || 'unknown'
            }).catch(dbErr => console.error("[resolveOpenWaSession Fallback Cache Save Error]:", dbErr));
          }
        }
      }).catch(() => {});
    }
    return fallbackData;
  };

  // Helper to dynamically align OpenWA Webhook to our running backend instance
  const registerWebhookOnGateway = async (baseUrl: string, token: string, sessionNameOrId: string, reqHost: string) => {
    try {
      const cleanToken = token.replace('Bearer ', '').trim();
      const headers = {
        'Authorization': `Bearer ${cleanToken}`,
        'X-API-Key': cleanToken,
        'X-Api-Key': cleanToken,
        'api-key': cleanToken,
        'Content-Type': 'application/json'
      };

      let uuid = sessionNameOrId;
      try {
        const resolved = await resolveOpenWaSession(baseUrl, token, sessionNameOrId);
        uuid = resolved.id || sessionNameOrId;
      } catch (err: any) {
        console.log(`[WhatsApp Webhook Register] Session resolve warning during registration: ${err.message}`);
      }

      const protocol = reqHost.includes('localhost') || reqHost.includes('127.0.0.1') ? 'http' : 'https';
      const currentWebhookUrl = `${protocol}://${reqHost}/api/whatsapp/webhook`;
      console.log(`[WhatsApp Webhook Register] Harmonizing gateway to push events to: "${currentWebhookUrl}" on session: "${uuid}"`);

      const methodPath = `${baseUrl.replace(/\/$/, '')}/api/sessions/${uuid}`;
      let setSuccess = false;

      // Pathway 1: setWebhook RPC invocation
      try {
        const resRPC = await axios.post(methodPath, {
          method: "setWebhook",
          args: [currentWebhookUrl]
        }, { headers, timeout: 5000 });
        console.log(`[WhatsApp Webhook Register] Pathway 1 (setWebhook RPC) response status: ${resRPC.status}`);
        setSuccess = true;
      } catch (err1: any) {
        console.log(`[WhatsApp Webhook Register] Pathway 1 failed: ${err1.message}`);
      }

      // Pathway 2: Configure route
      if (!setSuccess) {
        try {
          const resConfig = await axios.post(`${baseUrl.replace(/\/$/, '')}/api/sessions/${uuid}/configure`, {
            webhookUrl: currentWebhookUrl
          }, { headers, timeout: 5000 });
          console.log(`[WhatsApp Webhook Register] Pathway 2 (/configure) response status: ${resConfig.status}`);
          setSuccess = true;
        } catch (err2: any) {
          console.log(`[WhatsApp Webhook Register] Pathway 2 failed: ${err2.message}`);
        }
      }

      // Pathway 3: Webhooks list
      if (!setSuccess) {
        try {
          const resWebhooks = await axios.post(`${baseUrl.replace(/\/$/, '')}/api/sessions/${uuid}/webhooks`, {
            url: currentWebhookUrl
          }, { headers, timeout: 5000 });
          console.log(`[WhatsApp Webhook Register] Pathway 3 (/webhooks) response status: ${resWebhooks.status}`);
          setSuccess = true;
        } catch (err3: any) {
          console.log(`[WhatsApp Webhook Register] Pathway 3 failed: ${err3.message}`);
        }
      }

      if (setSuccess) {
        console.log(`[WhatsApp Webhook Register] Successfully synchronized webhook alignment on Gateway to point to: "${currentWebhookUrl}"`);
      } else {
        console.warn(`[WhatsApp Webhook Register] Alignment warning: Webhook registration could not be fully reconciled.`);
      }
    } catch (gErr: any) {
      console.error("[WhatsApp Webhook Register Global Error]:", gErr.message);
    }
  };

  // API Route: Get WhatsApp Session Status
  app.get("/api/whatsapp-status", async (req, res) => {
    try {
      const authHeader = req.headers.authorization;
      const idToken = authHeader?.startsWith('Bearer ') ? authHeader.split('Bearer ')[1] : undefined;
      const authResult = await verifyAdmin(idToken);
      if (!authResult.isAdmin) {
        return res.status(403).json({ error: "Forbidden: Admin access required." });
      }

      // Fetch settings
      let settings: any = {};
      try {
        const settingsDoc = await db.collection('communicationSettings').doc('global').get();
        if (settingsDoc.exists) {
          settings = settingsDoc.data();
        }
      } catch (dbErr) {
        console.error("[WhatsApp Status Error] DB Fetch failed:", dbErr);
      }

      const baseUrl = settings.openwaBaseUrl || 'https://openwa-dashboard-production-b24e.up.railway.app';
      const session = settings.openwaSessionId || 'baliadventours';
      const token = settings.openwaApiKey;

      if (!token) {
        return res.json({ success: false, error: "OpenWA API Token is not configured in settings." });
      }

      const resolved = await resolveOpenWaSession(baseUrl, token, session);

      // Register / Align webhook dynamically under high reliability
      const reqHost = req.get('host');
      if (reqHost) {
        registerWebhookOnGateway(baseUrl, token, session, reqHost).catch(autoErr => {
          console.error("[WhatsApp Status] Auto register webhook error:", autoErr.message);
        });
      }

      res.json({ success: true, data: resolved });
    } catch (error: any) {
      console.error("[WhatsApp Status Proxy Error]:", error.response?.data || error.message);
      res.json({ 
        success: false, 
        error: error.response?.data?.message || error.message || "Failed to fetch status" 
      });
    }
  });

  // API Route: Get WhatsApp Messages
  app.get("/api/whatsapp-messages", async (req, res) => {
    try {
      const authHeader = req.headers.authorization;
      const idToken = authHeader?.startsWith('Bearer ') ? authHeader.split('Bearer ')[1] : undefined;
      const authResult = await verifyAdmin(idToken);
      if (!authResult.isAdmin) {
        return res.status(403).json({ error: "Forbidden: Admin access required." });
      }

      // Fetch settings
      let settings: any = {};
      try {
        const settingsDoc = await db.collection('communicationSettings').doc('global').get();
        if (settingsDoc.exists) {
          settings = settingsDoc.data();
        }
      } catch (dbErr) {
        console.error("[WhatsApp Messages Proxy Error] DB Fetch failed:", dbErr);
      }

      const baseUrl = settings.openwaBaseUrl || 'https://openwa-dashboard-production-b24e.up.railway.app';
      const session = settings.openwaSessionId || 'baliadventours';
      const token = settings.openwaApiKey;

      if (!token) {
        return res.json({ success: false, error: "OpenWA API Token is not configured in settings." });
      }

      const cleanToken = token.replace('Bearer ', '').trim();
      const headers = {
        'Authorization': `Bearer ${cleanToken}`,
        'X-API-Key': cleanToken,
        'X-Api-Key': cleanToken,
        'api-key': cleanToken,
        'Content-Type': 'application/json'
      };

      let uuid = session;
      try {
        const resolved = await resolveOpenWaSession(baseUrl, token, session);
        uuid = resolved.id || session;
      } catch (err: any) {
        console.log(`[WhatsApp Messages] Session resolve failed for "${session}": ${err.message}`);
      }

      const { chatId, limit, offset } = req.query;
      const queryLimit = limit ? Number(limit) : 100;
      let liveMessages: any[] = [];

      if (chatId) {
        console.log(`[WhatsApp Messages] Specific chat messages requested for JID: ${chatId}`);
        let formattedChatId = String(chatId);
        if (!formattedChatId.includes('@') && /^\d+$/.test(formattedChatId)) {
          formattedChatId = `${formattedChatId}@c.us`;
        }

        const methodPath = `${baseUrl.replace(/\/$/, '')}/api/sessions/${uuid}`;
        
        let response;
        try {
          console.log(`[WhatsApp Messages] Strategy 1: getMessages for JID on ${methodPath}`);
          response = await axios.post(methodPath, {
            method: "getMessages",
            args: [formattedChatId, { limit: queryLimit }]
          }, { headers, timeout: 6000 });
        } catch (err1: any) {
          console.log(`[WhatsApp Messages] Strategy 1 failed: ${err1.message}. Trying Strategy 2: getAllMessagesInChat...`);
          try {
            response = await axios.post(methodPath, {
              method: "getAllMessagesInChat",
              args: [formattedChatId, true, true]
            }, { headers, timeout: 6000 });
          } catch (err2: any) {
            console.log(`[WhatsApp Messages] Strategy 2 failed: ${err2.message}. Trying Strategy 3: chats/messages path...`);
            try {
              const pathFallback1 = `${baseUrl.replace(/\/$/, '')}/api/sessions/${uuid}/chats/${formattedChatId}/messages`;
              response = await axios.get(pathFallback1, { headers, timeout: 6000 });
            } catch (err3: any) {
              console.log(`[WhatsApp Messages] Strategy 3 failed: ${err3.message}. Trying Strategy 4: /messages ...`);
              try {
                const pathGlobal = `${baseUrl.replace(/\/$/, '')}/api/sessions/${uuid}/messages`;
                response = await axios.get(pathGlobal, {
                  headers,
                  params: { chatId: formattedChatId, limit: queryLimit },
                  timeout: 6000
                });
              } catch (err4: any) {
                console.log(`[WhatsApp Messages] Live gateway fetch warning: ${err4.message}`);
              }
            }
          }
        }

        if (response && response.data) {
          const dataNode = response.data;
          let messagesArray = Array.isArray(dataNode) ? dataNode : (dataNode?.response || dataNode?.data || dataNode?.messages || dataNode?.result);
          if (!messagesArray && dataNode && typeof dataNode === 'object') {
            const arrayProp = Object.values(dataNode).find(Array.isArray);
            if (arrayProp) {
              messagesArray = arrayProp;
            }
          }
          if (messagesArray && Array.isArray(messagesArray)) {
            liveMessages = messagesArray;
            // Persist newly retrieved live messages to Firestore cache
            for (const m of liveMessages) {
              const msgId = m.id || m.messageId || `sync-msg-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
              const fromStr = getJidString(m.from);
              const toStr = getJidString(m.to);
              
              const isSelf = m.fromMe === true || 
                             String(m.fromMe) === 'true' || 
                             m.from_me === true || 
                             String(m.from_me) === 'true' || 
                             m.direction === 'outgoing' ||
                             m.isSelf === true ||
                             String(m.isSelf) === 'true' ||
                             m.sender?.isMe === true ||
                             String(m.sender?.isMe) === 'true';

              const direction = isSelf ? 'outgoing' : 'incoming';
              const bodyText = m.body || m.text || m.message || '';

              if (bodyText) {
                await logMessageToFirestore({
                  id: String(msgId),
                  chatId: formattedChatId,
                  from: fromStr || (isSelf ? 'user' : formattedChatId),
                  to: toStr || (isSelf ? formattedChatId : 'user'),
                  body: bodyText,
                  direction,
                  timestamp: m.timestamp || m.time || Math.floor(Date.now() / 1000),
                  fromMe: isSelf,
                  senderName: m.sender?.name || m.contact?.name || formattedChatId.split('@')[0],
                  session: session
                }).catch(err => console.error("[WhatsApp Messages] Firestore cache log failed:", err));
              }
            }
          }
        }

        // Fetch local archived messages from Firestore
        let localMessages: any[] = [];
        try {
          const snap = await db.collection('whatsapp_messages')
            .where('chatId', '==', formattedChatId)
            .limit(queryLimit)
            .get();
          snap.forEach(docSnap => {
            localMessages.push(docSnap.data());
          });
          // Filter local messages in memory per session and exclude the foreign spam number
          localMessages = localMessages.filter((msg: any) => {
            const mSess = String(msg.session || '').trim().toLowerCase();
            const configSess = String(session || '').trim().toLowerCase();
            const resolvedSess = String(uuid || '').trim().toLowerCase();
            const matchesSession = !msg.session || mSess === configSess || mSess === resolvedSess;
            return matchesSession && 
              msg.chatId !== "32246832590961@c.us" && 
              msg.from !== "32246832590961@c.us";
          });
          console.log(`[WhatsApp Messages] Retrieved ${localMessages.length} archived messages from Firestore for session "${session}".`);
        } catch (dbErr) {
          console.error(`[WhatsApp Messages] Firestore query failed:`, dbErr);
        }

        // Merge messages smoothly by unique ID
        const mergedMap = new Map<string, any>();

        // 1. Put Firestore messages
        localMessages.forEach((msg) => {
          const msgId = msg.id || msg.messageId;
          if (msgId) {
            mergedMap.set(String(msgId), msg);
          }
        });

        // 2. Put Gateway messages
        liveMessages.forEach((msg) => {
          const msgId = msg.id || msg.messageId;
          if (msgId) {
            const currentObj = mergedMap.get(String(msgId)) || {};
            mergedMap.set(String(msgId), {
              ...currentObj,
              ...msg,
              id: msgId,
              chatId: formattedChatId
            });
          }
        });

        const mergedList = Array.from(mergedMap.values())
          .filter((msg: any) => {
            const jid = String(msg.chatId || msg.from || '').toLowerCase();
            const isGroup = jid.endsWith('@g.us') || jid.endsWith('@g.id') || jid.endsWith('@temp');
            const isBroadcast = jid.includes('broadcast') || jid.includes('status');
            const isBelgiumSpam = jid.includes('32246832590961');
            return !isGroup && !isBroadcast && !isBelgiumSpam;
          })
          .sort((a, b) => {
            const timeA = new Date(a.createdAt || (a.timestamp ? a.timestamp * 1000 : 0)).getTime();
            const timeB = new Date(b.createdAt || (b.timestamp ? b.timestamp * 1000 : 0)).getTime();
            return timeA - timeB; // ascending chronological order
          });

        return res.json({ success: true, data: mergedList });
      } else {
        // Global timeline sequence requested
        let limitNum = limit ? Number(limit) : 100;
        let response;
        try {
          let path = `${baseUrl.replace(/\/$/, '')}/api/sessions/${uuid}/messages`;
          response = await axios.get(path, {
            headers,
            params: { limit: limitNum, offset: offset ? Number(offset) : 0 },
            timeout: 6000
          });
        } catch (err: any) {
          console.log(`[WhatsApp Messages] Global fetch failed: ${err.message}. Trying get-all-messages...`);
          try {
            const pathFallbackAll = `${baseUrl.replace(/\/$/, '')}/api/sessions/${uuid}/get-all-messages`;
            response = await axios.get(pathFallbackAll, { headers, timeout: 6000 });
          } catch (errAll: any) {
            console.log(`[WhatsApp Messages] Live global timeline failed: ${errAll.message}`);
          }
        }

        if (response && response.data) {
          const dataNode = response.data;
          let messagesArray = Array.isArray(dataNode) ? dataNode : (dataNode?.response || dataNode?.data || dataNode?.messages || dataNode?.result);
          if (!messagesArray && dataNode && typeof dataNode === 'object') {
            const arrayProp = Object.values(dataNode).find(Array.isArray);
            if (arrayProp) {
              messagesArray = arrayProp;
            }
          }
          if (messagesArray && Array.isArray(messagesArray)) {
            liveMessages = messagesArray;
            // Persist global timeline messages to Firestore cache
            for (const m of liveMessages) {
              const msgId = m.id || m.messageId || `sync-msg-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
              const fromStr = getJidString(m.from);
              const toStr = getJidString(m.to);
              const msgChatId = getJidString(m.chatId || m.chat?.id || fromStr);
              if (!msgChatId) continue;

              const isSelf = m.fromMe === true || 
                             String(m.fromMe) === 'true' || 
                             m.from_me === true || 
                             String(m.from_me) === 'true' || 
                             m.direction === 'outgoing' ||
                             m.isSelf === true ||
                             String(m.isSelf) === 'true' ||
                             m.sender?.isMe === true ||
                             String(m.sender?.isMe) === 'true';

              const direction = isSelf ? 'outgoing' : 'incoming';
              const bodyText = m.body || m.text || m.message || '';

              if (bodyText) {
                await logMessageToFirestore({
                  id: String(msgId),
                  chatId: msgChatId,
                  from: fromStr || (isSelf ? 'user' : msgChatId),
                  to: toStr || (isSelf ? msgChatId : 'user'),
                  body: bodyText,
                  direction,
                  timestamp: m.timestamp || m.time || Math.floor(Date.now() / 1000),
                  fromMe: isSelf,
                  senderName: m.sender?.name || m.contact?.name || msgChatId.split('@')[0],
                  session: session
                }).catch(err => console.error("[WhatsApp Global] Firestore cache log failed:", err));
              }
            }
          }
        }

        // Fetch latest messages from Firestore
        let localMessages: any[] = [];
        try {
          const dbSnap = await db.collection('whatsapp_messages')
            .orderBy('createdAt', 'desc')
            .limit(limitNum)
            .get();
          dbSnap.forEach(docSnap => {
            localMessages.push(docSnap.data());
          });
          // Filter local messages in memory per session and exclude the foreign spam number
          localMessages = localMessages.filter((msg: any) => {
            const mSess = String(msg.session || '').trim().toLowerCase();
            const configSess = String(session || '').trim().toLowerCase();
            const resolvedSess = String(uuid || '').trim().toLowerCase();
            const matchesSession = !msg.session || mSess === configSess || mSess === resolvedSess;
            return matchesSession && 
              msg.chatId !== "32246832590961@c.us" && 
              msg.from !== "32246832590961@c.us";
          });
        } catch (dbErr) {
          console.error(`[WhatsApp Global Messages] Firestore fetch failed:`, dbErr);
        }

        // Merge global history
        const mergedMap = new Map<string, any>();
        localMessages.forEach((msg) => {
          const msgId = msg.id || msg.messageId;
          if (msgId) {
            mergedMap.set(String(msgId), msg);
          }
        });
        liveMessages.forEach((msg) => {
          const msgId = msg.id || msg.messageId;
          if (msgId) {
            const currentObj = mergedMap.get(String(msgId)) || {};
            mergedMap.set(String(msgId), {
              ...currentObj,
              ...msg,
              id: msgId
            });
          }
        });

        const mergedList = Array.from(mergedMap.values())
          .filter((msg: any) => {
            const jid = String(msg.chatId || msg.from || '').toLowerCase();
            const isGroup = jid.endsWith('@g.us') || jid.endsWith('@g.id') || jid.endsWith('@temp');
            const isBroadcast = jid.includes('broadcast') || jid.includes('status');
            const isBelgiumSpam = jid.includes('32246832590961');
            return !isGroup && !isBroadcast && !isBelgiumSpam;
          })
          .sort((a, b) => {
            const timeA = new Date(a.createdAt || (a.timestamp ? a.timestamp * 1000 : 0)).getTime();
            const timeB = new Date(b.createdAt || (b.timestamp ? b.timestamp * 1000 : 0)).getTime();
            return timeB - timeA; // descending chronological order for timeline feeds
          });

        return res.json({ success: true, data: mergedList });
      }
    } catch (error: any) {
      console.error("[WhatsApp Messages Proxy Error]:", error.response?.data || error.message);
      res.json({ 
        success: false, 
        error: error.response?.data?.message || error.message || "Failed to fetch messages" 
      });
    }
  });

  // API Route: Get WhatsApp Chats (Live from gateway merged with Firestore archives)
  app.get("/api/whatsapp-chats", async (req, res) => {
    try {
      const authHeader = req.headers.authorization;
      const idToken = authHeader?.startsWith('Bearer ') ? authHeader.split('Bearer ')[1] : undefined;
      const authResult = await verifyAdmin(idToken);
      if (!authResult.isAdmin) {
        return res.status(403).json({ error: "Forbidden: Admin access required." });
      }

      // WhatsApp CRM is disabled at user's request to prioritize Firestore quota
      return res.json({ success: true, data: [] });
      let settings: any = {};
      try {
        const settingsDoc = await db.collection('communicationSettings').doc('global').get();
        if (settingsDoc.exists) {
          settings = settingsDoc.data();
        }
      } catch (dbErr) {
        console.error("[WhatsApp Chats Proxy Error] DB Fetch failed:", dbErr);
      }

      const baseUrl = settings.openwaBaseUrl || 'https://openwa-dashboard-production-b24e.up.railway.app';
      const session = settings.openwaSessionId || 'baliadventours';
      const token = settings.openwaApiKey;

      if (!token) {
        return res.json({ success: false, error: "OpenWA API Token is not configured in settings." });
      }

      const cleanToken = token.replace('Bearer ', '').trim();
      const headers = {
        'Authorization': `Bearer ${cleanToken}`,
        'X-API-Key': cleanToken,
        'X-Api-Key': cleanToken,
        'api-key': cleanToken,
        'Content-Type': 'application/json'
      };

      let uuid = session;
      try {
        const resolved = await resolveOpenWaSession(baseUrl, token, session);
        uuid = resolved.id || session;
      } catch (err: any) {
        console.log(`[WhatsApp Chats] Session resolve failed for "${session}": ${err.message}`);
      }

      const path1 = `${baseUrl.replace(/\/$/, '')}/api/sessions/${uuid}/chats`;
      const path2 = `${baseUrl.replace(/\/$/, '')}/api/sessions/${uuid}/get-chats`;

      let response;
      let liveChats: any[] = [];
      try {
        response = await axios.get(path1, { headers, timeout: 6000 });
      } catch (err: any) {
        console.log(`[WhatsApp Chats] Path ${path1} failed: ${err.message}. Trying Strategy 2...`);
        try {
          response = await axios.get(path2, { headers, timeout: 6000 });
        } catch (fallbackErr: any) {
          console.log(`[WhatsApp Chats] Strategy 2 failed: ${fallbackErr.message}. Trying Strategy 3...`);
          try {
            const fallbackPath = `${baseUrl.replace(/\/$/, '')}/api/sessions/${uuid}`;
            response = await axios.post(fallbackPath, { method: "getChats" }, { headers, timeout: 6000 });
          } catch (errAll) {
            console.log(`[WhatsApp Chats] Live fetch from gateway warning:`, errAll);
          }
        }
      }

      if (response && response.data) {
        const dataNode = response.data;
        let arr = Array.isArray(dataNode) ? dataNode : (dataNode?.response || dataNode?.data || dataNode?.chats || dataNode?.result);
        if (!arr && dataNode && typeof dataNode === 'object') {
          const arrayProp = Object.values(dataNode).find(Array.isArray);
          if (arrayProp) arr = arrayProp;
        }
        if (arr && Array.isArray(arr)) {
          liveChats = arr;
        }
      }

      // Safe cleanup of any leftover strange Belgium numbers in Firestore cache
      try {
        const queryChatId = "32246832590961@c.us";
        const cleanChatsSnap = await db.collection('whatsapp_chats').where('chatId', '==', queryChatId).get();
        for (const docSnap of cleanChatsSnap.docs) {
          await docSnap.ref.delete();
          console.log(`[WhatsApp Backend Cleanup] Deleted cached foreign chat document ${docSnap.id}`);
        }

        const cleanMessagesSnap = await db.collection('whatsapp_messages').where('chatId', '==', queryChatId).get();
        for (const docSnap of cleanMessagesSnap.docs) {
          await docSnap.ref.delete();
          console.log(`[WhatsApp Backend Cleanup] Deleted cached foreign message document ${docSnap.id}`);
        }
      } catch (cleanErr: any) {
        console.error(`[WhatsApp Backend Cleanup Error]:`, cleanErr.message);
      }

      // Fetch Firestore cached chats
      let localChats: any[] = [];
      try {
        const dbSnap = await db.collection('whatsapp_chats').get();
        dbSnap.forEach(docSnap => {
          localChats.push(docSnap.data());
        });
        // Filter local chats in memory per session and exclude the foreign spam number
        localChats = localChats.filter((chat: any) => {
          const cSess = String(chat.session || '').trim().toLowerCase();
          const configSess = String(session || '').trim().toLowerCase();
          const resolvedSess = String(uuid || '').trim().toLowerCase();
          const matchesSession = !chat.session || cSess === configSess || cSess === resolvedSess;
          return matchesSession && 
            chat.chatId !== "32246832590961@c.us" && 
            chat.id !== "32246832590961@c.us";
        });
        console.log(`[WhatsApp Chats] Loaded ${localChats.length} cached chats from Firestore for session "${session}".`);
      } catch (dbErr) {
        console.error(`[WhatsApp Chats] Firestore fetch failed:`, dbErr);
      }

      // Merge chats cleanly by JID (chatId)
      const chatsMap = new Map<string, any>();

      // 1. Add Firestore cached chats
      localChats.forEach((chat) => {
        const jid = chat.chatId || chat.id;
        if (jid) {
          chatsMap.set(String(jid), {
            id: jid,
            chatId: jid,
            name: chat.name,
            lastMessage: chat.lastMessage,
            updatedAt: chat.updatedAt
          });
        }
      });

      // 2. Add Live Gateway chats
      liveChats.forEach((chat) => {
        const jid = chat.id || chat.chatId || chat.jid;
        if (jid) {
          const jidStr = String(jid);
          const currentRecord = chatsMap.get(jidStr) || {};
          
          let lastMsg = chat.lastMessage || chat.last_message;
          if (!lastMsg && chat.messages && chat.messages.length > 0) {
            lastMsg = chat.messages[chat.messages.length - 1];
          }

          const chatName = chat.name || chat.formattedTitle || chat.contact?.name || currentRecord.name || jidStr.split('@')[0];

          chatsMap.set(jidStr, {
            ...currentRecord,
            ...chat,
            id: jidStr,
            chatId: jidStr,
            name: chatName,
            lastMessage: lastMsg || currentRecord.lastMessage
          });

          // Background persist to Firestore cache to ensure real-time CRM updates
          if (lastMsg) {
            const bodyText = lastMsg.body || lastMsg.text || 'Media / Info message';
            const isSelf = lastMsg.fromMe === true || 
                           String(lastMsg.fromMe) === 'true' || 
                           lastMsg.from_me === true || 
                           String(lastMsg.from_me) === 'true' || 
                           lastMsg.direction === 'outgoing' ||
                           lastMsg.isSelf === true ||
                           String(lastMsg.isSelf) === 'true' ||
                           lastMsg.sender?.isMe === true ||
                           String(lastMsg.sender?.isMe) === 'true';

            const direction = isSelf ? 'outgoing' : 'incoming';
            const msgId = lastMsg.id || lastMsg.messageId || `sync-msg-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;

            logMessageToFirestore({
              id: String(msgId),
              chatId: jidStr,
              from: getJidString(lastMsg.from) || (isSelf ? 'user' : jidStr),
              to: getJidString(lastMsg.to) || (isSelf ? jidStr : 'user'),
              body: bodyText,
              direction,
              timestamp: lastMsg.timestamp || lastMsg.time || Math.floor(Date.now() / 1000),
              fromMe: isSelf,
              senderName: chatName,
              session: session
            }).catch(extErr => console.error("[whatsapp-chats-bg] Sync warning:", extErr.message));
          }
        }
      });

      const mergedChats = Array.from(chatsMap.values())
        .filter((chat: any) => {
          const jid = String(chat.chatId || chat.id || '').toLowerCase();
          const isGroup = jid.endsWith('@g.us') || jid.endsWith('@g.id') || jid.endsWith('@temp');
          const isBroadcast = jid.includes('broadcast') || jid.includes('status');
          const isBelgiumSpam = jid.includes('32246832590961');
          return !isGroup && !isBroadcast && !isBelgiumSpam;
        })
        .sort((a, b) => {
          const timeA = new Date(a.updatedAt || (a.lastMessage?.createdAt) || (a.lastMessage?.timestamp ? a.lastMessage.timestamp * 1000 : 0)).getTime();
          const timeB = new Date(b.updatedAt || (b.lastMessage?.createdAt) || (b.lastMessage?.timestamp ? b.lastMessage.timestamp * 1000 : 0)).getTime();
          return timeB - timeA; // Descending order (newest chat activity at top)
        });

      res.json({ success: true, data: mergedChats });
    } catch (error: any) {
      console.error("[WhatsApp Chats Proxy Error]:", error.response?.data || error.message);
      res.json({ 
        success: false, 
        error: error.response?.data?.message || error.message || "Failed to fetch chats" 
      });
    }
  });

  const getJidString = (val: any): string => {
    if (!val) return '';
    if (typeof val === 'string') return val;
    if (typeof val === 'object') {
      return val._serialized || val.id || val.jid || val.user || '';
    }
    return String(val);
  };

  // API Route: Deep sync WhatsApp Inbox (pull chats and recent messages from gateway into Firestore)
  app.post("/api/whatsapp-sync", async (req, res) => {
    try {
      const authHeader = req.headers.authorization;
      const idToken = authHeader?.startsWith('Bearer ') ? authHeader.split('Bearer ')[1] : undefined;
      const authResult = await verifyAdmin(idToken);
      if (!authResult.isAdmin) {
        return res.status(403).json({ error: "Forbidden: Admin access required." });
      }

      // WhatsApp CRM is disabled at user's request to prioritize Firestore quota
      return res.json({ success: true, chatsSynced: 0, messagesSynced: 0, message: "WhatsApp CRM is disabled" });
      // Fetch communication settings
      let settings: any = {};
      try {
        const settingsDoc = await db.collection('communicationSettings').doc('global').get();
        if (settingsDoc.exists) {
          settings = settingsDoc.data();
        }
      } catch (dbErr) {
        console.error("[WhatsApp Sync Error] DB Fetch failed:", dbErr);
      }

      const baseUrl = settings.openwaBaseUrl || 'https://openwa-dashboard-production-b24e.up.railway.app';
      const session = settings.openwaSessionId || 'baliadventours';
      const token = settings.openwaApiKey;

      if (!token) {
        return res.json({ success: false, error: "OpenWA API Token is not configured in settings." });
      }

      const cleanToken = token.replace('Bearer ', '').trim();
      const headers = {
        'Authorization': `Bearer ${cleanToken}`,
        'X-API-Key': cleanToken,
        'X-Api-Key': cleanToken,
        'api-key': cleanToken,
        'Content-Type': 'application/json'
      };

      let uuid = session;
      try {
        const resolved = await resolveOpenWaSession(baseUrl, token, session);
        uuid = resolved.id || session;
      } catch (err: any) {
        console.log(`[WhatsApp Sync] Session resolve failed for "${session}": ${err.message}`);
      }

      console.log(`[WhatsApp Sync] Starting Deep Inbox Sync on session: ${uuid}`);

      // Automatically register/align the webhook when syncing to ensure real-time messages are delivered
      const reqHost = req.get('host');
      if (reqHost) {
        await registerWebhookOnGateway(baseUrl, token, session, reqHost);
      }

      // 1. Fetch live chats from physical device
      const path1 = `${baseUrl.replace(/\/$/, '')}/api/sessions/${uuid}/chats`;
      const path2 = `${baseUrl.replace(/\/$/, '')}/api/sessions/${uuid}/get-chats`;

      let response;
      let liveChats: any[] = [];
      try {
        response = await axios.get(path1, { headers, timeout: 8000 });
      } catch (err: any) {
        console.log(`[WhatsApp Sync] Path ${path1} failed: ${err.message}. Trying Strategy 2...`);
        try {
          response = await axios.get(path2, { headers, timeout: 8000 });
        } catch (fallbackErr: any) {
          console.log(`[WhatsApp Sync] Strategy 2 failed: ${fallbackErr.message}. Trying Strategy 3...`);
          try {
            const fallbackPath = `${baseUrl.replace(/\/$/, '')}/api/sessions/${uuid}`;
            response = await axios.post(fallbackPath, { method: "getChats" }, { headers, timeout: 8000 });
          } catch (errAll) {
            console.log(`[WhatsApp Sync] Live chats query failed:`, errAll);
          }
        }
      }

      if (response && response.data) {
        const dataNode = response.data;
        let arr = Array.isArray(dataNode) ? dataNode : (dataNode?.response || dataNode?.data || dataNode?.chats || dataNode?.result);
        if (!arr && dataNode && typeof dataNode === 'object') {
          const arrayProp = Object.values(dataNode).find(Array.isArray);
          if (arrayProp) arr = arrayProp;
        }
        if (arr && Array.isArray(arr)) {
          liveChats = arr;
        }
      }

      // Filter and pick the top active chats
      const filteredChats = liveChats.filter((chat: any) => {
        const jid = String(chat.id || chat.chatId || chat.jid || '').toLowerCase();
        const isGroup = jid.endsWith('@g.us') || jid.endsWith('@g.id') || jid.endsWith('@temp');
        const isBroadcast = jid.includes('broadcast') || jid.includes('status');
        const isBelgiumSpam = jid.includes('32246832590961');
        return !isGroup && !isBroadcast && !isBelgiumSpam;
      });

      console.log(`[WhatsApp Sync] Found ${filteredChats.length} active chats to sync. Syncing recent messages for top 12 active ones...`);

      // Sync top 12 active chats (with limited concurrency to prevent rate limit blocks)
      const topChats = filteredChats.slice(0, 12);
      let totalChatsSynced = 0;
      let totalMessagesSynced = 0;

      for (const chat of topChats) {
        const chatId = chat.id || chat.chatId || chat.jid;
        if (!chatId) continue;

        const formattedChatId = String(chatId);
        let lastMsg = chat.lastMessage || chat.last_message;
        if (!lastMsg && chat.messages && chat.messages.length > 0) {
          lastMsg = chat.messages[chat.messages.length - 1];
        }

        const chatName = chat.name || chat.formattedTitle || chat.contact?.name || chat.contact?.formattedName || formattedChatId.split('@')[0];

        // Ensure chat metadata itself is saved to Firestore
        try {
          const chatRef = db.collection('whatsapp_chats').doc(formattedChatId);
          await chatRef.set({
            chatId: formattedChatId,
            name: chatName,
            updatedAt: new Date().toISOString(),
            session: session,
            lastMessage: lastMsg ? {
              id: lastMsg.id || `msg-${Date.now()}`,
              body: lastMsg.body || lastMsg.text || 'Media / Info message',
              fromMe: lastMsg.fromMe ?? (lastMsg.direction === 'outgoing'),
              timestamp: lastMsg.timestamp || Math.floor(Date.now() / 1000),
              direction: lastMsg.direction || (lastMsg.fromMe ? 'outgoing' : 'incoming'),
              createdAt: new Date().toISOString()
            } : null
          }, { merge: true });
          totalChatsSynced++;
        } catch (chatSaveErr) {
          console.warn(`[WhatsApp Sync] Failed to save chat entry for ${formattedChatId}:`, chatSaveErr);
        }

        // Now, fetch last 20 messages for this contact from physical phone
        const methodPath = `${baseUrl.replace(/\/$/, '')}/api/sessions/${uuid}`;
        let msgResponse;
        try {
          msgResponse = await axios.post(methodPath, {
            method: "getMessages",
            args: [formattedChatId, { limit: 20 }]
          }, { headers, timeout: 6000 });
        } catch (errFetchMsg) {
          console.log(`[WhatsApp Sync] getMessages for ${formattedChatId} failed, trying getAllMessagesInChat...`);
          try {
            msgResponse = await axios.post(methodPath, {
              method: "getAllMessagesInChat",
              args: [formattedChatId, true, true]
            }, { headers, timeout: 6000 });
          } catch (errFallbackMsg) {
            console.log(`[WhatsApp Sync] Message fetching failed for chat ${formattedChatId}:`, errFallbackMsg.message);
          }
        }

        if (msgResponse && msgResponse.data) {
          const mNode = msgResponse.data;
          let msgsArr = Array.isArray(mNode) ? mNode : (mNode?.response || mNode?.data || mNode?.messages || mNode?.result);
          if (!msgsArr && mNode && typeof mNode === 'object') {
            const arrayProp = Object.values(mNode).find(Array.isArray);
            if (arrayProp) msgsArr = arrayProp;
          }

          if (msgsArr && Array.isArray(msgsArr)) {
            // Log each retrieved message to Firestore cache
            for (const m of msgsArr) {
              const msgId = m.id || m.messageId || `sync-msg-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
              const fromStr = getJidString(m.from);
              const toStr = getJidString(m.to);
              const isSelf = m.fromMe === true || 
                             String(m.fromMe) === 'true' || 
                             m.from_me === true || 
                             String(m.from_me) === 'true' || 
                             m.direction === 'outgoing' ||
                             m.isSelf === true ||
                             String(m.isSelf) === 'true' ||
                             m.sender?.isMe === true ||
                             String(m.sender?.isMe) === 'true';

              const direction = isSelf ? 'outgoing' : 'incoming';
              const bodyText = m.body || m.text || m.message || '';

              if (bodyText) {
                await logMessageToFirestore({
                  id: String(msgId),
                  chatId: formattedChatId,
                  from: fromStr || (isSelf ? 'me' : formattedChatId),
                  to: toStr || (isSelf ? formattedChatId : 'me'),
                  body: bodyText,
                  direction,
                  timestamp: m.timestamp || m.time || Math.floor(Date.now() / 1000),
                  fromMe: isSelf,
                  senderName: m.sender?.name || m.contact?.name || chatName,
                  session: session
                });
                totalMessagesSynced++;
              }
            }
          }
        }
      }

      console.log(`[WhatsApp Sync] Successfully completed inbox sync! Saved ${totalChatsSynced} conversations & ${totalMessagesSynced} messages.`);
      res.json({
        success: true,
        message: "Successfully synchronized live inbox with local CRM.",
        chatsSynced: totalChatsSynced,
        messagesSynced: totalMessagesSynced
      });
    } catch (error: any) {
      console.error("[WhatsApp CRM Sync Error]:", error.response?.data || error.message);
      res.json({ 
        success: false, 
        error: error.response?.data?.message || error.message || "Failed to fully synchronize WhatsApp Inbox." 
      });
    }
  });

  // API Route: Send Direct WhatsApp Message
  app.post("/api/whatsapp-send", async (req, res) => {
    try {
      const authHeader = req.headers.authorization;
      const idToken = authHeader?.startsWith('Bearer ') ? authHeader.split('Bearer ')[1] : undefined;
      const authResult = await verifyAdmin(idToken);
      if (!authResult.isAdmin) {
        return res.status(403).json({ error: "Forbidden: Admin access required." });
      }

      // Fetch settings
      let settings: any = {};
      try {
        const settingsDoc = await db.collection('communicationSettings').doc('global').get();
        if (settingsDoc.exists) {
          settings = settingsDoc.data();
        }
      } catch (dbErr) {
        console.error("[WhatsApp Send Proxy Error] DB Fetch failed:", dbErr);
      }

      const baseUrl = settings.openwaBaseUrl || 'https://openwa-dashboard-production-b24e.up.railway.app';
      const session = settings.openwaSessionId || 'baliadventours';
      const token = settings.openwaApiKey;

      if (!token) {
        return res.json({ success: false, error: "OpenWA API Token is not configured in settings." });
      }

      const cleanToken = token.replace('Bearer ', '').trim();
      const headers = {
        'Authorization': `Bearer ${cleanToken}`,
        'X-API-Key': cleanToken,
        'X-Api-Key': cleanToken,
        'api-key': cleanToken,
        'Content-Type': 'application/json'
      };

      let uuid = session;
      try {
        const resolved = await resolveOpenWaSession(baseUrl, token, session);
        uuid = resolved.id || session;
      } catch (err: any) {
        console.log(`[WhatsApp Send] Session resolve failed for "${session}": ${err.message}`);
      }

      const { chatId, text } = req.body;
      if (!chatId || !text) {
        return res.status(400).json({ error: "chatId and text are required fields." });
      }

      let path = `${baseUrl.replace(/\/$/, '')}/api/sessions/${uuid}/messages/send-text`;

      const response = await axios.post(path, { chatId, text }, {
        headers,
        timeout: 10000
      });

      // Log sent message to Firestore to guarantee immediate display on CRM reload/sync
      try {
        let sentId = response?.data?.id || response?.data?.response?.id || response?.data?.result?.id || `msg-${Date.now()}`;
        if (typeof sentId === 'object') {
          sentId = sentId._serialized || sentId.id || `msg-${Date.now()}`;
        }
        await logMessageToFirestore({
          id: String(sentId),
          chatId: chatId,
          from: 'me',
          to: chatId,
          body: text,
          direction: 'outgoing',
          timestamp: Math.floor(Date.now() / 1000),
          fromMe: true,
          session: session
        });
      } catch (logErr: any) {
        console.error("[WhatsApp Send] Firestore logging warning:", logErr.message);
      }

      res.json({ success: true, data: response.data });
    } catch (error: any) {
      console.error("[WhatsApp Send Proxy Error]:", error.response?.data || error.message);
      res.json({ 
        success: false, 
        error: error.response?.data?.message || error.message || "Failed to send message" 
      });
    }
  });

  // API Route: Start WhatsApp Session
  app.post("/api/whatsapp-start", async (req, res) => {
    try {
      const authHeader = req.headers.authorization;
      const idToken = authHeader?.startsWith('Bearer ') ? authHeader.split('Bearer ')[1] : undefined;
      const authResult = await verifyAdmin(idToken);
      if (!authResult.isAdmin) {
        return res.status(403).json({ error: "Forbidden: Admin access required." });
      }

      // Fetch settings
      let settings: any = {};
      try {
        const settingsDoc = await db.collection('communicationSettings').doc('global').get();
        if (settingsDoc.exists) {
          settings = settingsDoc.data();
        }
      } catch (dbErr) {
        console.error("[WhatsApp Start Error] DB Fetch failed:", dbErr);
      }

      const baseUrl = settings.openwaBaseUrl || 'https://openwa-dashboard-production-b24e.up.railway.app';
      const session = settings.openwaSessionId || 'baliadventours';
      const token = settings.openwaApiKey;

      if (!token) {
        return res.json({ success: false, error: "OpenWA API Token is not configured in settings." });
      }

      const cleanToken = token.replace('Bearer ', '').trim();
      const headers = {
        'Authorization': `Bearer ${cleanToken}`,
        'X-API-Key': cleanToken,
        'X-Api-Key': cleanToken,
        'api-key': cleanToken,
        'Content-Type': 'application/json'
      };

      let uuid = session;
      try {
        const resolved = await resolveOpenWaSession(baseUrl, token, session);
        uuid = resolved.id || session;
      } catch (err: any) {
        console.log(`[WhatsApp Start] Direct metadata lookup failed for "${session}". Will try inline start/create.`);
      }
      
      try {
        console.log(`[WhatsApp Start] Attempting start using UUID: "${uuid}"...`);
        const response = await axios.post(`${baseUrl.replace(/\/$/, '')}/api/sessions/${uuid}/start`, {}, {
          headers: headers,
          timeout: 10000
        });

        const reqHost = req.get('host');
        if (reqHost) {
          registerWebhookOnGateway(baseUrl, token, session, reqHost).catch(() => {});
        }

        return res.json({ success: true, data: response.data });
      } catch (startErr: any) {
        const status = startErr.response?.status;
        const msg = startErr.response?.data?.message || startErr.message || "";
        console.log(`[WhatsApp Start] Direct start failed for UUID "${uuid}". Status: ${status}, Msg: ${msg}`);

        // If not found, attempt to create it
        if (status === 404 || msg.toLowerCase().includes("not found")) {
          console.log(`[WhatsApp Start] Session "${session}" not found. Attempting auto-creation...`);
          try {
            const createRes = await axios.post(`${baseUrl.replace(/\/$/, '')}/api/sessions`, { name: session }, {
              headers: headers,
              timeout: 10000
            });
            uuid = createRes.data?.id || uuid;
            console.log(`[WhatsApp Start] Session created. New UUID: "${uuid}". Booting...`);
          } catch (createErr: any) {
            const createStatus = createErr.response?.status;
            // 409 Conflict means the session/name already exists, which is safe to proceed
            if (createStatus !== 409) {
              throw createErr;
            }
          }

          // Try starting again
          const response = await axios.post(`${baseUrl.replace(/\/$/, '')}/api/sessions/${uuid}/start`, {}, {
            headers: headers,
            timeout: 10000
          });

          const reqHost = req.get('host');
          if (reqHost) {
            registerWebhookOnGateway(baseUrl, token, session, reqHost).catch(() => {});
          }

          return res.json({ success: true, data: response.data });
        } else {
          // If already started, it might return 400 "session already started"
          if (status === 400 && msg.toLowerCase().includes("already")) {
            const reqHost = req.get('host');
            if (reqHost) {
              registerWebhookOnGateway(baseUrl, token, session, reqHost).catch(() => {});
            }
            return res.json({ success: true, message: "Session already active/started", status: "ready" });
          }
          throw startErr;
        }
      }
    } catch (error: any) {
      console.error("[WhatsApp Start Proxy Error]:", error.response?.data || error.message);
      res.json({ 
        success: false, 
        error: error.response?.data?.message || error.message || "Failed to start session" 
      });
    }
  });

  // API Route: Get WhatsApp Session QR Code
  app.get("/api/whatsapp-qr", async (req, res) => {
    try {
      const authHeader = req.headers.authorization;
      const idToken = authHeader?.startsWith('Bearer ') ? authHeader.split('Bearer ')[1] : undefined;
      const authResult = await verifyAdmin(idToken);
      if (!authResult.isAdmin) {
        return res.status(403).json({ error: "Forbidden: Admin access required." });
      }

      // Fetch settings
      let settings: any = {};
      try {
        const settingsDoc = await db.collection('communicationSettings').doc('global').get();
        if (settingsDoc.exists) {
          settings = settingsDoc.data();
        }
      } catch (dbErr) {
        console.error("[WhatsApp QR Error] DB Fetch failed:", dbErr);
      }

      const baseUrl = settings.openwaBaseUrl || 'https://openwa-dashboard-production-b24e.up.railway.app';
      const session = settings.openwaSessionId || 'baliadventours';
      const token = settings.openwaApiKey;

      if (!token) {
        return res.json({ success: false, error: "OpenWA API Token is not configured in settings." });
      }

      const cleanToken = token.replace('Bearer ', '').trim();
      let uuid = session;
      try {
        const resolved = await resolveOpenWaSession(baseUrl, token, session);
        uuid = resolved.id || session;
      } catch (err: any) {
        console.log(`[WhatsApp QR] Direct metadata lookup failed for "${session}". Trying fallback QR fetch.`);
      }
      
      const response = await axios.get(`${baseUrl.replace(/\/$/, '')}/api/sessions/${uuid}/qr`, {
        headers: {
          'Authorization': `Bearer ${cleanToken}`,
          'X-API-Key': cleanToken,
          'X-Api-Key': cleanToken,
          'api-key': cleanToken
        },
        timeout: 5000
      });

      res.json({ success: true, data: response.data });
    } catch (error: any) {
      console.error("[WhatsApp QR Proxy Error]:", error.response?.data || error.message);
      res.json({ 
        success: false, 
        error: error.response?.data?.message || error.message || "Failed to fetch QR code" 
      });
    }
  });
}
