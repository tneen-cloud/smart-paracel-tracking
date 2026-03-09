'use client';

import React, { useState, useRef, useEffect } from 'react';
import Image from 'next/image';
import { Upload, Package, Truck, Ship, Info, MessageSquare, Globe, AlertCircle, CheckCircle2, Loader2, Send, Menu, X, ChevronRight } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { TRANSLATIONS } from '@/lib/constants';
import { analyzeScreenshot, chatWithGemini } from '@/lib/gemini';
import ReactMarkdown from 'react-markdown';

export default function Tracker() {
  const [lang, setLang] = useState<'en' | 'so'>('en');
  const [image, setImage] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isTracking, setIsTracking] = useState(false);
  const [analysis, setAnalysis] = useState<any>(null);
  const [trackingData, setTrackingData] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [chatMessages, setChatMessages] = useState<{ role: 'user' | 'ai', text: string }[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [isChatLoading, setIsChatLoading] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  
  const t = TRANSLATIONS[lang];
  const fileInputRef = useRef<HTMLInputElement>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImage(reader.result as string);
        processImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const processImage = async (base64: string) => {
    setIsAnalyzing(true);
    setError(null);
    setAnalysis(null);
    setTrackingData(null);
    
    try {
      const result = await analyzeScreenshot(base64);
      setAnalysis(result);
      
      if (!result.isDeliveredToWarehouse) {
        setError(t.notDelivered);
        setIsAnalyzing(false);
        return;
      }

      if (result.trackingNumber) {
        trackParcel(result.trackingNumber);
      } else {
        setError(t.noData);
      }
    } catch (err) {
      console.error(err);
      setError(t.error);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const trackParcel = async (tracking: string) => {
    setIsTracking(true);
    try {
      let response = await fetch('/api/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tracking, type: 'air' }),
      });
      let data = await response.json();

      if (data.status === 'success' && data.count > 0) {
        setTrackingData(data.data);
      } else {
        response = await fetch('/api/track', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ tracking, type: 'sea' }),
        });
        data = await response.json();
        if (data.status === 'success' && data.count > 0) {
          setTrackingData(data.data);
        } else {
          setError(t.notFound);
        }
      }
    } catch (err) {
      console.error(err);
      setError(t.error);
    } finally {
      setIsTracking(false);
    }
  };

  const handleChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || isChatLoading) return;

    const userMsg = chatInput;
    setChatInput('');
    setChatMessages(prev => [...prev, { role: 'user', text: userMsg }]);
    setIsChatLoading(true);

    try {
      const context = { analysis, trackingData };
      const aiResponse = await chatWithGemini(userMsg, context, lang);
      setChatMessages(prev => [...prev, { role: 'ai', text: aiResponse || '' }]);
    } catch (err) {
      console.error(err);
    } finally {
      setIsChatLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-white text-slate-900 font-sans selection:bg-yellow-200">
      {/* Header */}
      <header className="bg-white border-b border-slate-100 sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 h-20 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setIsMenuOpen(true)}
              className="p-2 hover:bg-slate-50 rounded-xl transition-colors lg:hidden"
            >
              <Menu size={24} className="text-blue-700" />
            </button>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-blue-700 rounded-xl flex items-center justify-center text-white shadow-lg shadow-blue-200">
                <Package size={24} />
              </div>
              <div>
                <h1 className="font-black text-xl tracking-tight text-blue-900 leading-none">TAABO</h1>
                <p className="text-[10px] font-bold text-yellow-500 tracking-[0.2em] uppercase">Cargo Tracker</p>
              </div>
            </div>
          </div>

          <nav className="hidden lg:flex items-center gap-8">
            <button className="text-sm font-semibold text-slate-600 hover:text-blue-700 transition-colors">Tracking</button>
            <button className="text-sm font-semibold text-slate-600 hover:text-blue-700 transition-colors">Rates</button>
            <button 
              onClick={() => setIsChatOpen(true)}
              className="flex items-center gap-2 px-4 py-2 bg-blue-50 text-blue-700 rounded-xl text-sm font-bold hover:bg-blue-100 transition-colors"
            >
              <MessageSquare size={18} />
              AI Assistant
            </button>
          </nav>

          <div className="flex items-center gap-3">
            <button 
              onClick={() => setLang(lang === 'en' ? 'so' : 'en')}
              className="flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 hover:border-blue-200 hover:bg-blue-50 transition-all text-sm font-bold text-slate-700"
            >
              <Globe size={18} className="text-blue-600" />
              <span className="hidden sm:inline">{t.switchLang}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Menu Drawer */}
      <AnimatePresence>
        {isMenuOpen && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsMenuOpen(false)}
              className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-[60]"
            />
            <motion.div 
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed top-0 left-0 bottom-0 w-[280px] bg-white z-[70] shadow-2xl p-6 flex flex-col"
            >
              <div className="flex items-center justify-between mb-10">
                <div className="flex items-center gap-2">
                  <Package className="text-blue-700" size={24} />
                  <span className="font-black text-xl text-blue-900">TAABO</span>
                </div>
                <button onClick={() => setIsMenuOpen(false)} className="p-2 hover:bg-slate-100 rounded-lg">
                  <X size={20} />
                </button>
              </div>

              <div className="space-y-2 flex-1">
                <button className="w-full flex items-center justify-between p-4 rounded-xl bg-blue-50 text-blue-700 font-bold">
                  Tracking <ChevronRight size={18} />
                </button>
                <button className="w-full flex items-center justify-between p-4 rounded-xl hover:bg-slate-50 text-slate-700 font-bold transition-colors">
                  Rates <ChevronRight size={18} />
                </button>
                <button 
                  onClick={() => {
                    setIsMenuOpen(false);
                    setIsChatOpen(true);
                  }}
                  className="w-full flex items-center justify-between p-4 rounded-xl hover:bg-slate-50 text-slate-700 font-bold transition-colors"
                >
                  AI Assistant <ChevronRight size={18} />
                </button>
              </div>

              <div className="pt-6 border-t border-slate-100">
                <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">Support</p>
                <div className="p-4 bg-yellow-50 rounded-2xl border border-yellow-100">
                  <p className="text-xs font-bold text-yellow-700 mb-1">Need Help?</p>
                  <p className="text-[10px] text-yellow-600">Contact our 24/7 support line for urgent queries.</p>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* AI Chat Drawer */}
      <AnimatePresence>
        {isChatOpen && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsChatOpen(false)}
              className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-[60]"
            />
            <motion.div 
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed top-0 right-0 bottom-0 w-full sm:w-[400px] bg-white z-[70] shadow-2xl flex flex-col"
            >
              <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-blue-700 text-white">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-white/20 rounded-lg flex items-center justify-center">
                    <MessageSquare size={18} />
                  </div>
                  <h2 className="font-bold">Taabo AI Assistant</h2>
                </div>
                <button onClick={() => setIsChatOpen(false)} className="p-2 hover:bg-white/10 rounded-lg transition-colors">
                  <X size={20} />
                </button>
              </div>
              
              <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-slate-50/50">
                {chatMessages.length === 0 && (
                  <div className="text-center py-20">
                    <div className="w-16 h-16 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mx-auto mb-6">
                      <MessageSquare size={32} />
                    </div>
                    <h3 className="font-bold text-slate-900 mb-2">How can I help you?</h3>
                    <p className="text-sm text-slate-500 px-10">Ask about shipping rates, delivery times, or your specific parcel status.</p>
                  </div>
                )}
                {chatMessages.map((msg, idx) => (
                  <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[90%] p-4 rounded-2xl text-sm shadow-sm ${
                      msg.role === 'user' 
                        ? 'bg-blue-700 text-white rounded-tr-none' 
                        : 'bg-white border border-slate-100 text-slate-800 rounded-tl-none'
                    }`}>
                      <div className="prose prose-sm max-w-none prose-headings:text-inherit prose-p:text-inherit prose-strong:text-inherit">
                        <ReactMarkdown>{msg.text}</ReactMarkdown>
                      </div>
                    </div>
                  </div>
                ))}
                {isChatLoading && (
                  <div className="flex justify-start">
                    <div className="bg-white border border-slate-100 p-4 rounded-2xl rounded-tl-none shadow-sm">
                      <Loader2 size={18} className="animate-spin text-blue-600" />
                    </div>
                  </div>
                )}
                <div ref={chatEndRef} />
              </div>

              <form onSubmit={handleChat} className="p-6 bg-white border-t border-slate-100">
                <div className="flex gap-2 p-2 bg-slate-100 rounded-2xl focus-within:ring-2 focus-within:ring-blue-500 transition-all">
                  <input 
                    type="text" 
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder={t.chatPlaceholder}
                    className="flex-1 bg-transparent border-none px-3 py-2 text-sm outline-none"
                  />
                  <button 
                    type="submit"
                    disabled={isChatLoading}
                    className="w-10 h-10 bg-blue-700 text-white rounded-xl flex items-center justify-center hover:bg-blue-800 transition-colors disabled:opacity-50 shadow-lg shadow-blue-200"
                  >
                    <Send size={18} />
                  </button>
                </div>
              </form>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <main className="max-w-6xl mx-auto px-4 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          {/* Main Content */}
          <div className="lg:col-span-8 space-y-10">
            {/* Hero Section */}
            <section>
              <h2 className="text-4xl font-black text-blue-900 mb-4 tracking-tight leading-tight">
                Smart Parcel <span className="text-yellow-500">Tracking</span>
              </h2>
              <p className="text-lg text-slate-500 max-w-2xl">{t.subtitle}</p>
            </section>

            {/* Upload Area */}
            <section className="bg-slate-50 rounded-[32px] p-8 border border-slate-100">
              <div 
                onClick={() => fileInputRef.current?.click()}
                className="bg-white border-2 border-dashed border-slate-200 rounded-2xl p-12 flex flex-col items-center justify-center gap-6 cursor-pointer hover:border-blue-500 hover:shadow-xl hover:shadow-blue-500/5 transition-all group relative overflow-hidden"
              >
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  onChange={handleImageUpload} 
                  className="hidden" 
                  accept="image/*"
                />
                <div className="w-20 h-20 rounded-3xl bg-blue-50 flex items-center justify-center group-hover:scale-110 transition-transform duration-500">
                  <Upload className="text-blue-600" size={32} />
                </div>
                <div className="text-center">
                  <p className="text-lg font-bold text-slate-900 mb-1">{t.uploadLabel}</p>
                  <p className="text-sm text-slate-400">Supports Shein, J&T, and more</p>
                </div>

                {image && (
                  <div className="absolute inset-0 z-10 bg-white">
                    <Image 
                      src={image} 
                      alt="Uploaded" 
                      width={800} 
                      height={600} 
                      className="w-full h-full object-contain" 
                      unoptimized
                      referrerPolicy="no-referrer"
                    />
                    {(isAnalyzing || isTracking) && (
                      <div className="absolute inset-0 bg-blue-900/10 backdrop-blur-md flex flex-col items-center justify-center gap-4">
                        <div className="w-16 h-16 border-4 border-white border-t-blue-600 rounded-full animate-spin" />
                        <p className="text-sm font-black text-blue-900 uppercase tracking-widest bg-white px-4 py-2 rounded-full shadow-xl">
                          {isAnalyzing ? t.analyzing : t.tracking}
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </section>

            {/* Results Section */}
            <AnimatePresence>
              {(error || trackingData) && (
                <motion.section 
                  initial={{ opacity: 0, y: 40 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 40 }}
                  className="space-y-6"
                >
                  {error ? (
                    <div className="flex gap-4 text-red-700 bg-red-50 p-6 rounded-3xl border border-red-100 items-start">
                      <div className="w-10 h-10 bg-red-100 rounded-xl flex items-center justify-center shrink-0">
                        <AlertCircle size={24} />
                      </div>
                      <div>
                        <p className="font-bold text-lg mb-1">Tracking Error</p>
                        <p className="text-sm opacity-80">{error}</p>
                      </div>
                    </div>
                  ) : trackingData && (
                    <div className="bg-white rounded-[40px] shadow-2xl shadow-blue-900/5 border border-slate-100 overflow-hidden">
                      <div className="p-8 bg-blue-700 text-white flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center">
                            <CheckCircle2 size={28} />
                          </div>
                          <div>
                            <h3 className="text-xl font-black">{t.results}</h3>
                            <p className="text-xs font-bold text-white/60 uppercase tracking-widest">Parcel Found</p>
                          </div>
                        </div>
                        <div className="px-4 py-2 bg-yellow-400 text-blue-900 rounded-xl text-xs font-black uppercase tracking-widest">
                          {trackingData.type}
                        </div>
                      </div>

                      <div className="p-8">
                        {trackingData.details.map((item: any, idx: number) => (
                          <div key={idx} className="space-y-8">
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                              <div className="p-6 bg-slate-50 rounded-3xl border border-slate-100">
                                <p className="text-[10px] uppercase tracking-widest text-slate-400 font-black mb-2">{t.status}</p>
                                <p className="text-xl font-black text-blue-700">{item.Status}</p>
                              </div>
                              <div className="p-6 bg-slate-50 rounded-3xl border border-slate-100">
                                <p className="text-[10px] uppercase tracking-widest text-slate-400 font-black mb-2">{t.weight}</p>
                                <p className="text-xl font-black text-slate-900">{item.weight} <span className="text-sm font-bold text-slate-400">kg</span></p>
                              </div>
                              <div className="p-6 bg-slate-50 rounded-3xl border border-slate-100">
                                <p className="text-[10px] uppercase tracking-widest text-slate-400 font-black mb-2">{t.sentFrom}</p>
                                <p className="text-xl font-black text-slate-900">{item.SentFrom}</p>
                              </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                              <div className="flex items-center gap-4 p-6 border border-slate-100 rounded-3xl">
                                <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center">
                                  <Globe size={24} />
                                </div>
                                <div>
                                  <p className="text-[10px] uppercase tracking-widest text-slate-400 font-black">{t.receivedDate}</p>
                                  <p className="font-bold">{new Date(item.ReceivedDate).toLocaleDateString()}</p>
                                </div>
                              </div>
                              <div className="flex items-center gap-4 p-6 border border-slate-100 rounded-3xl">
                                <div className="w-12 h-12 bg-yellow-50 text-yellow-600 rounded-2xl flex items-center justify-center">
                                  <Truck size={24} />
                                </div>
                                <div>
                                  <p className="text-[10px] uppercase tracking-widest text-slate-400 font-black">{t.eat}</p>
                                  <p className="font-bold">{new Date(item.EAT).toLocaleDateString()}</p>
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </motion.section>
              )}
            </AnimatePresence>
          </div>

          {/* Sidebar */}
          <div className="lg:col-span-4 space-y-6">
            <div className="bg-blue-900 rounded-[32px] p-8 text-white shadow-xl shadow-blue-900/20 relative overflow-hidden group">
              <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full -mr-16 -mt-16 group-hover:scale-150 transition-transform duration-700" />
              <div className="relative z-10">
                <div className="w-12 h-12 bg-white/10 rounded-2xl flex items-center justify-center mb-6">
                  <Info className="text-yellow-400" size={24} />
                </div>
                <h3 className="text-2xl font-black mb-6">{t.pricingTitle}</h3>
                <ul className="space-y-4">
                  <li className="flex flex-col">
                    <span className="text-xs font-bold text-white/50 uppercase tracking-widest mb-1">China Air</span>
                    <span className="text-lg font-bold">$11.5 <span className="text-xs opacity-50">/ kg</span></span>
                  </li>
                  <li className="flex flex-col">
                    <span className="text-xs font-bold text-white/50 uppercase tracking-widest mb-1">UAE Air</span>
                    <span className="text-lg font-bold">$8.0 <span className="text-xs opacity-50">/ kg</span></span>
                  </li>
                </ul>
                <div className="mt-8 pt-6 border-t border-white/10">
                  <p className="text-[10px] font-bold text-white/40 italic uppercase tracking-widest">Prices exclude tax & duties</p>
                </div>
              </div>
            </div>

            <div className="bg-slate-50 rounded-[32px] p-8 border border-slate-100">
              <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center mb-6 shadow-sm">
                <Truck className="text-blue-600" size={24} />
              </div>
              <h3 className="text-xl font-black text-blue-900 mb-6">{t.deliveryTimes}</h3>
              <div className="space-y-6">
                <div className="flex gap-4">
                  <div className="w-1 h-12 bg-yellow-400 rounded-full shrink-0" />
                  <div>
                    <p className="text-xs font-black text-slate-400 uppercase tracking-widest mb-1">Dubai Air</p>
                    <p className="font-bold text-slate-700">2 - 7 Days</p>
                  </div>
                </div>
                <div className="flex gap-4">
                  <div className="w-1 h-12 bg-blue-600 rounded-full shrink-0" />
                  <div>
                    <p className="text-xs font-black text-slate-400 uppercase tracking-widest mb-1">China Air</p>
                    <p className="font-bold text-slate-700">10 - 15 Days</p>
                  </div>
                </div>
                <div className="flex gap-4">
                  <div className="w-1 h-12 bg-slate-300 rounded-full shrink-0" />
                  <div>
                    <p className="text-xs font-black text-slate-400 uppercase tracking-widest mb-1">China Sea</p>
                    <p className="font-bold text-slate-700">20 - 45 Days</p>
                  </div>
                </div>
              </div>
            </div>

            <button 
              onClick={() => setIsChatOpen(true)}
              className="w-full bg-yellow-400 hover:bg-yellow-500 text-blue-900 p-6 rounded-[32px] font-black text-lg flex items-center justify-between transition-all group shadow-xl shadow-yellow-400/10"
            >
              <span>Ask AI Assistant</span>
              <div className="w-10 h-10 bg-blue-900 text-white rounded-2xl flex items-center justify-center group-hover:translate-x-2 transition-transform">
                <ChevronRight size={20} />
              </div>
            </button>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-slate-50 border-t border-slate-100 py-12 mt-20">
        <div className="max-w-6xl mx-auto px-4 flex flex-col md:flex-row justify-between items-center gap-8">
          <div className="flex items-center gap-3">
            <Package className="text-blue-700" size={24} />
            <span className="font-black text-xl text-blue-900">TAABO</span>
          </div>
          <p className="text-sm text-slate-400 font-medium">© 2026 Taabo Cargo. All rights reserved.</p>
          <div className="flex gap-6">
            <button className="text-sm font-bold text-slate-400 hover:text-blue-700 transition-colors">Privacy</button>
            <button className="text-sm font-bold text-slate-400 hover:text-blue-700 transition-colors">Terms</button>
            <button className="text-sm font-bold text-slate-400 hover:text-blue-700 transition-colors">Contact</button>
          </div>
        </div>
      </footer>
    </div>
  );
}
