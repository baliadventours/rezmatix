import React, { useState, useEffect, useRef } from 'react';
import { Sparkles, X, MessageSquare, Send, ArrowRight, ExternalLink } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../../lib/utils';
import { useLocation, useNavigate } from 'react-router-dom';
import Markdown from 'react-markdown';
import { handleChatbotRequest } from '../../services/chatbotService';

interface Message {
  role: 'user' | 'model';
  parts: string;
}

export default function SaaSChatbot() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'model',
      parts: `Hi there! 👋 Welcome to **Tripbone SaaS**.\n\nI'm your Tripbone AI Advisor. I can help you explore:\n- **0% Commission Direct Booking Websites**\n- **AI Tour Studio & Itinerary Builder**\n- **BYOPG Payment Gateways** (Stripe, Midtrans, PayPal, etc.)\n- **Pricing Plans & 7-Day Free Trial**\n\nHow can I help you grow your tour business today?`
    }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const location = useLocation();
  const navigate = useNavigate();

  const suggestedActions = [
    { label: "How does it work?", prompt: "How does Tripbone work for tour operators?" },
    { label: "Pricing & Plans", prompt: "What are the pricing plans and features for Tripbone?" },
    { label: "Payment Gateways (BYOPG)", prompt: "How do payment gateways work? Can I use my own Stripe or PayPal?" },
    { label: "AI Tour Creator", prompt: "Tell me about the AI tour generator and importing from Viator." },
    { label: "Talk with Sales", prompt: "whatsapp" }
  ];

  // Hide on superadmin or backend administration areas
  const isHidden = location.pathname.startsWith('/superadmin') || 
                   location.pathname.startsWith('/admin') ||
                   location.pathname.startsWith('/verify-email');

  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isLoading]);

  const handleSend = async (overrideInput?: string) => {
    const textToSend = typeof overrideInput === 'string' ? overrideInput : input;
    if (!textToSend.trim() || isLoading) return;

    if (textToSend === 'whatsapp') {
      const waNumber = '6281246502939';
      const waText = encodeURIComponent("Hi Tripbone Team! I'm interested in Tripbone SaaS for my tour business. Can we talk?");
      window.open(`https://wa.me/${waNumber}?text=${waText}`, '_blank');
      return;
    }

    const userMessage: Message = { role: 'user', parts: textToSend };
    setMessages(prev => [...prev, userMessage]);
    if (typeof overrideInput !== 'string') setInput('');
    setIsLoading(true);

    try {
      const origin = window.location.origin;
      // Pass 'master' so the server routes to Tripbone Platform Advisor persona
      const data = await handleChatbotRequest([...messages, userMessage], origin, 'master');
      setMessages(prev => [...prev, { role: 'model', parts: data.text }]);
    } catch (error: any) {
      console.error('SaaS Chatbot Error:', error);
      const waLink = `https://wa.me/6281246502939?text=${encodeURIComponent("Hi Tripbone! I had a question about the platform.")}`;
      setMessages(prev => [
        ...prev,
        {
          role: 'model',
          parts: `I'm currently unable to retrieve that information. Feel free to [chat directly with our team on WhatsApp](${waLink}) or explore our [Pricing & Features](/pricing)!`
        }
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  if (isHidden) return null;

  return (
    <div className={cn(
      "fixed z-50 flex flex-col items-end transition-all duration-300",
      "bottom-5 right-5 sm:bottom-6 sm:right-6"
    )}>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.96 }}
            transition={{ duration: 0.2 }}
            className="mb-4 w-[350px] sm:w-[410px] h-[540px] max-h-[85vh] bg-white rounded-2xl shadow-[0_24px_60px_rgba(0,0,0,0.14)] border border-black/[0.08] flex flex-col overflow-hidden font-sans"
          >
            {/* Header */}
            <div className="px-5 py-4 bg-[#1D1D1F] text-white flex items-center justify-between border-b border-white/[0.08]">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center text-white">
                  <MessageSquare className="w-4 h-4 text-white" />
                </div>
                <div>
                  <h3 className="font-semibold text-sm tracking-tight text-white">Tripbone Advisor</h3>
                  <p className="text-[11px] text-white/60">Tour Operator Software Guide</p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="p-2 hover:bg-white/10 rounded-full transition text-white/60 hover:text-white cursor-pointer"
                aria-label="Close Chat"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3.5 bg-[#F5F5F7]">
              {messages.map((m, i) => (
                <div
                  key={i}
                  className={cn(
                    "flex flex-col max-w-[88%]",
                    m.role === 'user' ? "ml-auto items-end" : "mr-auto items-start"
                  )}
                >
                  <div className={cn(
                    "px-4 py-2.5 rounded-2xl text-[13px] leading-relaxed",
                    m.role === 'user'
                      ? "bg-[#1D1D1F] text-white rounded-br-sm font-medium"
                      : "bg-white border border-black/[0.06] text-[#1D1D1F] rounded-bl-sm shadow-[0_1px_2px_rgba(0,0,0,0.03)]"
                  )}>
                    <div className="markdown-content prose prose-sm max-w-none text-inherit">
                      <Markdown
                        components={{
                          a: ({ node, href, children, ...props }) => {
                            const linkHref = href || '#';
                            const isInternal = linkHref.startsWith('/') && !linkHref.startsWith('//');
                            return (
                              <a
                                {...props}
                                href={linkHref}
                                target={isInternal ? '_self' : '_blank'}
                                rel="noreferrer"
                                className="font-semibold text-emerald-700 hover:text-emerald-800 underline inline-flex items-center gap-0.5 transition-colors cursor-pointer"
                                onClick={(e) => {
                                  if (isInternal) {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    navigate(linkHref);
                                  }
                                }}
                              >
                                {children}
                                {!isInternal && <ExternalLink className="w-3 h-3 inline-block ml-0.5" />}
                              </a>
                            );
                          },
                          p: ({ children }) => <p className="mb-2 last:mb-0">{children}</p>,
                          ul: ({ children }) => <ul className="list-disc pl-4 my-2 space-y-1">{children}</ul>,
                          ol: ({ children }) => <ol className="list-decimal pl-4 my-2 space-y-1">{children}</ol>,
                          li: ({ children }) => <li className="my-0.5">{children}</li>,
                          strong: ({ children }) => <strong className="font-semibold text-current">{children}</strong>
                        }}
                      >
                        {m.parts}
                      </Markdown>
                    </div>
                  </div>
                </div>
              ))}

              {isLoading && (
                <div className="flex items-center gap-2 bg-white px-4 py-2.5 rounded-2xl rounded-bl-sm border border-black/[0.06] w-fit">
                  <div className="flex gap-1">
                    <span className="w-1.5 h-1.5 bg-[#6E6E73] rounded-full animate-pulse" />
                    <span className="w-1.5 h-1.5 bg-[#6E6E73] rounded-full animate-pulse [animation-delay:0.2s]" />
                    <span className="w-1.5 h-1.5 bg-[#6E6E73] rounded-full animate-pulse [animation-delay:0.4s]" />
                  </div>
                  <span className="text-[11px] text-[#6E6E73] font-medium">Typing...</span>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Quick Actions */}
            {messages.length <= 2 && (
              <div className="px-4 py-2.5 bg-white border-t border-black/[0.06] flex flex-wrap gap-1.5">
                {suggestedActions.map((action, i) => (
                  <button
                    key={i}
                    onClick={() => handleSend(action.prompt)}
                    className="px-3 py-1.5 bg-[#F5F5F7] hover:bg-[#EBEBF0] text-[#1D1D1F] rounded-full text-[11px] font-medium transition-colors cursor-pointer"
                  >
                    {action.label}
                  </button>
                ))}
              </div>
            )}

            {/* Input Bar */}
            <div className="p-3.5 bg-white border-t border-black/[0.06] flex flex-col gap-2">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                  placeholder="Ask anything about Tripbone..."
                  className="flex-1 bg-[#F5F5F7] border border-black/[0.08] rounded-xl px-3.5 py-2 text-[13px] text-[#1D1D1F] focus:outline-none focus:bg-white focus:border-[#1D1D1F] placeholder:text-[#86868B] transition"
                />
                <button
                  onClick={() => handleSend()}
                  disabled={!input.trim() || isLoading}
                  className="px-3.5 py-2 bg-[#1D1D1F] hover:bg-black text-white rounded-xl transition disabled:opacity-40 flex items-center justify-center cursor-pointer"
                  aria-label="Send Message"
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>
              <div className="flex items-center justify-between text-[11px] text-[#86868B] px-1">
                <span>Tripbone Advisor</span>
                <a
                  href="https://tripbone.com/signup"
                  className="font-medium text-[#1D1D1F] hover:text-emerald-700 flex items-center gap-0.5"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate('/signup');
                  }}
                >
                  <span>7-day free trial</span>
                  <ArrowRight className="w-3 h-3" />
                </a>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Toggle Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="h-12 px-4 rounded-full bg-[#1D1D1F] hover:bg-black text-white shadow-[0_12px_32px_rgba(0,0,0,0.18)] border border-white/10 flex items-center gap-2.5 transition-all duration-200 hover:scale-[1.02] cursor-pointer"
        aria-label="Toggle Tripbone Advisor"
      >
        {isOpen ? <X className="w-4 h-4" /> : <MessageSquare className="w-4 h-4" />}
        <span className="text-[13px] font-medium hidden sm:inline">Ask Advisor</span>
      </button>
    </div>
  );
}
