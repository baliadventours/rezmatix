import React, { useState, useEffect, useRef } from 'react';
import { Bot, X, MessageCircle, Send } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';
import { useLocation, useNavigate } from 'react-router-dom';
import Markdown from 'react-markdown';

interface Message {
  role: 'user' | 'model';
  parts: string;
}

import { useSettings } from '../lib/SettingsContext';
import { useTenant } from '../lib/TenantContext';
import { handleChatbotRequest } from '../services/chatbotService';
import { getActiveTenantId } from '../lib/firebase';

export default function Chatbot() {
  const { isMaster, tenant } = useTenant();
  const { settings } = useSettings();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const location = useLocation();
  const navigate = useNavigate();

  const brandName = settings?.siteName || tenant?.companyName || 'Tour Assistant';

  const suggestedActions = [
    { label: "Booking status", action: "I want to check my booking status" },
    { label: "Book a tour", action: "I want to book a tour" },
    { label: "Full price list", action: "I want to see the full price list" },
    { label: "Chat with agent", action: "whatsapp" },
    { label: "General questions", action: "I have some general questions" }
  ];

  const handleAction = (action: { label: string, action: string }) => {
    if (action.action === 'whatsapp') {
      const waNumber = (settings?.whatsappNumber || settings?.supportPhone || '+6281234567890').replace(/\D/g, '');
      const waText = encodeURIComponent(`Hi! I have a question about ${brandName}.`);
      window.open(`https://wa.me/${waNumber}?text=${waText}`, '_blank');
      return;
    }
    handleSend(action.action);
  };

  // Chatbot belongs strictly to tenant customer storefronts, never on master SaaS platform or admin portals
  const isHidden = isMaster || 
                   (settings as any)?.enableChatbot === false ||
                   location.pathname.startsWith('/admin') || 
                   location.pathname.startsWith('/supplier') || 
                   location.pathname.startsWith('/agent');

  useEffect(() => {
    if (settings && messages.length === 0) {
      setMessages([
        { 
          role: 'model', 
          parts: `Halo! I'm your virtual assistant. Welcome to ${brandName}!\n\nWhat can we help you today?\n1. **Check booking status**\n2. **Book a tour**\n3. **General Questions**\n4. **Chat with Real Person**`
        }
      ]);
    }
  }, [settings, messages.length, brandName]);

  useEffect(() => {
    const handleToggle = () => setIsOpen(prev => !prev);
    window.addEventListener('chat:toggle', handleToggle);
    return () => window.removeEventListener('chat:toggle', handleToggle);
  }, []);

  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages]);

  const handleSend = async (overrideInput?: any) => {
    const textToSend = typeof overrideInput === 'string' ? overrideInput : input;
    if (!textToSend.trim() || isLoading) return;

    const userMessage: Message = { role: 'user', parts: textToSend };
    setMessages(prev => [...prev, userMessage]);
    if (typeof overrideInput !== 'string') setInput('');
    setIsLoading(true);

    try {
      const origin = window.location.origin;
      const data = await handleChatbotRequest([...messages, userMessage], origin, getActiveTenantId());

      setMessages(prev => [...prev, { role: 'model', parts: data.text }]);
    } catch (error: any) {
      console.error('Chat Error:', error);
      const waNumber = (settings?.whatsappNumber || settings?.supportPhone || '+6281246502939').replace(/\D/g, '');
      const waText = encodeURIComponent(`Hi! I have a question about ${brandName}.`);
      const waLink = `https://wa.me/${waNumber}?text=${waText}`;
      
      setMessages(prev => [...prev, { 
        role: 'model', 
        parts: `Our chatbot currently cannot respond to your questions, please [chat with us on WhatsApp](${waLink}) for assistance!` 
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  if (isHidden) return null;

  return (
    <div className={cn(
      "fixed z-50 flex flex-col items-end transition-all duration-300",
      "bottom-[88px] right-4 md:bottom-6 md:right-6"
    )}>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.97 }}
            className="mb-4 w-[350px] sm:w-[400px] h-[520px] bg-white rounded-2xl shadow-xl border border-slate-200/80 flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="px-5 py-4 bg-slate-950 text-white flex items-center justify-between border-b border-slate-800">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center border border-white/15">
                  <Bot className="w-4 h-4 text-white" />
                </div>
                <div>
                  <h3 className="font-bold text-sm tracking-tight text-white">{settings?.siteName || 'Tripbone'} Concierge</h3>
                  <p className="text-[11px] font-medium text-slate-400">Available for booking support</p>
                </div>
              </div>
              <button 
                onClick={() => setIsOpen(false)}
                aria-label="Close chat window"
                className="p-2 text-slate-400 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-slate-50/70">
              {messages.map((m, i) => (
                <div 
                  key={i} 
                  className={cn(
                    "flex flex-col max-w-[85%]",
                    m.role === 'user' ? "ml-auto" : "mr-auto"
                  )}
                >
                  <div className={cn(
                    "px-4 py-3 rounded-2xl text-[13px] leading-relaxed",
                    m.role === 'user' 
                      ? "bg-primary text-white rounded-br-sm font-medium" 
                      : "bg-white border border-slate-200/80 text-slate-700 rounded-bl-sm shadow-xs"
                  )}>
                    <div className="markdown-content prose prose-sm max-w-none text-inherit">
                      <Markdown
                        components={{
                          a: ({ node, href, children, ...props }) => {
                            let cleanHref = href || '#';
                            // Strip any literal placeholder [slug] artifacts if present
                            cleanHref = cleanHref.replace(/\[slug\]/gi, '').trim();

                            let internalPath = '';
                            if (cleanHref.startsWith('/')) {
                              internalPath = cleanHref;
                            } else {
                              try {
                                const parsed = new URL(cleanHref);
                                if (
                                  parsed.origin === window.location.origin ||
                                  parsed.pathname.startsWith('/tour/') ||
                                  parsed.pathname.startsWith('/tours') ||
                                  parsed.pathname.startsWith('/planner') ||
                                  parsed.pathname.startsWith('/price-list') ||
                                  parsed.pathname.startsWith('/checkout')
                                ) {
                                  internalPath = parsed.pathname + parsed.search;
                                }
                              } catch (e) {
                                if (cleanHref.startsWith('/')) internalPath = cleanHref;
                              }
                            }

                            // Safely preserve tour path parameter so unencoded & or special characters don't get split into query params
                            if (internalPath.startsWith('/tour/') || internalPath.startsWith('/tours/')) {
                              const prefix = internalPath.startsWith('/tours/') ? '/tours/' : '/tour/';
                              const rawTargetSlug = internalPath.slice(prefix.length).split('?')[0];
                              const safeTourSlug = rawTargetSlug.replace(/&/g, '%26');
                              internalPath = `${prefix}${safeTourSlug}`;
                            }

                            const isInternal = Boolean(internalPath);

                            return (
                              <a 
                                {...props} 
                                href={internalPath || cleanHref}
                                target={isInternal ? '_self' : '_blank'} 
                                rel="noreferrer" 
                                className="text-primary font-semibold underline underline-offset-2 hover:opacity-80 transition-opacity cursor-pointer"
                                onClick={(e) => {
                                  if (isInternal) {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    navigate(internalPath);
                                  }
                                }}
                              >
                                {children}
                              </a>
                            );
                          }
                        }}
                      >
                        {m.parts}
                      </Markdown>
                    </div>
                  </div>
                </div>
              ))}
              {isLoading && (
                <div className="flex items-center gap-1.5 px-3 py-2 bg-white border border-slate-200/80 rounded-xl w-fit">
                  <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-pulse" />
                  <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-pulse [animation-delay:0.2s]" />
                  <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-pulse [animation-delay:0.4s]" />
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Suggested Actions */}
            {messages.length === 1 && (
              <div className="px-4 py-2.5 bg-white border-t border-slate-100 flex flex-wrap gap-1.5">
                {suggestedActions.map((action, i) => (
                  <button
                    key={i}
                    onClick={() => handleAction(action)}
                    className="px-2.5 py-1.5 bg-slate-50 text-slate-700 rounded-lg text-[11px] font-semibold border border-slate-200/80 hover:border-slate-300 hover:bg-slate-100 transition-colors"
                  >
                    {action.label}
                  </button>
                ))}
              </div>
            )}

            {/* Input */}
            <div className="p-3.5 bg-white border-t border-slate-200/80 flex gap-2">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                placeholder="Ask a question about tours or bookings..."
                aria-label="Chat message"
                className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/40 placeholder:text-slate-400"
              />
              <button
                onClick={() => handleSend()}
                disabled={!input.trim() || isLoading}
                aria-label="Send message"
                className="p-2.5 bg-primary text-white rounded-xl hover:brightness-95 transition-all disabled:opacity-40"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <button
        onClick={() => setIsOpen(!isOpen)}
        aria-label={isOpen ? "Close chat assistant" : "Open chat assistant"}
        className={cn(
          "w-12 h-12 md:w-14 md:h-14 rounded-2xl shadow-lg items-center justify-center transition-all duration-200 hidden md:flex border",
          isOpen
            ? "bg-white text-slate-900 border-slate-200 flex fixed bottom-[88px] right-4 md:bottom-6 md:right-6 hover:bg-slate-50"
            : "bg-slate-950 text-white border-slate-800 hover:bg-slate-900"
        )}
      >
        {isOpen ? <X className="w-5 h-5" /> : <MessageCircle className="w-5 h-5" />}
      </button>
    </div>
  );
}
