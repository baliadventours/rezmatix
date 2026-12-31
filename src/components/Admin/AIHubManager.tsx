import React, { useState, useEffect } from 'react';
import { 
  db,
  auth,
  handleFirestoreError,
  OperationType 
} from '../../lib/firebase';
import { 
  collection, 
  getDocs, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  doc, 
  query, 
  orderBy, 
  serverTimestamp 
} from '@/src/lib/firebase';
import { 
  Plus, 
  Search, 
  Trash2, 
  Edit, 
  Check, 
  X, 
  HelpCircle, 
  BookOpen, 
  Lightbulb, 
  Eye, 
  ThumbsUp, 
  Loader2, 
  RefreshCcw, 
  Globe 
} from 'lucide-react';

interface FAQ {
  id: string;
  question: string;
  answer: string;
  category: string;
  isPublished: boolean;
  views: number;
  helpfulCount: number;
  createdAt?: any;
}

interface TravelTip {
  id: string;
  title: string;
  content: string;
  category: string;
  isPublished: boolean;
  createdAt?: any;
}

export default function AIHubManager() {
  const [activeTab, setActiveTab] = useState<'faq' | 'tips'>('faq');
  const [faqs, setFaqs] = useState<FAQ[]>([]);
  const [tips, setTips] = useState<TravelTip[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Editing state
  const [editingFaq, setEditingFaq] = useState<Partial<FAQ> | null>(null);
  const [editingTip, setEditingTip] = useState<Partial<TravelTip> | null>(null);

  // AI Generator state
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiCategory, setAiCategory] = useState('Logistics');
  const [generating, setGenerating] = useState(false);
  const [generatedFaqs, setGeneratedFaqs] = useState<{ question: string; answer: string }[]>([]);
  const [generatedTip, setGeneratedTip] = useState<{ title: string; content: string } | null>(null);
  const [showAiModal, setShowAiModal] = useState(false);

  // Search/Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');

  // Fetch Data Function
  const fetchData = async () => {
    setLoading(true);
    setError('');
    try {
      const faqsQuery = query(collection(db, 'aiFaqs'), orderBy('helpfulCount', 'desc'));
      const faqsSnap = await getDocs(faqsQuery);
      const loadedFaqs = faqsSnap.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as FAQ[];

      const tipsQuery = query(collection(db, 'aiTips'), orderBy('category', 'asc'));
      const tipsSnap = await getDocs(tipsQuery);
      const loadedTips = tipsSnap.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as TravelTip[];

      setFaqs(loadedFaqs);
      setTips(loadedTips);
    } catch (err: any) {
      console.error("Error fetching AI Hub Content", err);
      setError("Failed to fetch data from database. Make sure security rules allow access.");
      handleFirestoreError(err, OperationType.LIST, 'aiFaqs/aiTips');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Save/Update FAQ
  const handleSaveFaq = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingFaq?.question || !editingFaq?.answer || !editingFaq?.category) return;

    try {
      if (editingFaq.id) {
        // Update existing
        const docRef = doc(db, 'aiFaqs', editingFaq.id);
        await updateDoc(docRef, {
          question: editingFaq.question,
          answer: editingFaq.answer,
          category: editingFaq.category,
          isPublished: editingFaq.isPublished ?? true
        });
      } else {
        // Add new
        await addDoc(collection(db, 'aiFaqs'), {
          question: editingFaq.question,
          answer: editingFaq.answer,
          category: editingFaq.category,
          isPublished: editingFaq.isPublished ?? true,
          views: 0,
          helpfulCount: 0,
          createdAt: serverTimestamp()
        });
      }
      setEditingFaq(null);
      fetchData();
    } catch (err) {
      console.error(err);
      alert("Failed to save FAQ.");
      handleFirestoreError(err, editingFaq.id ? OperationType.UPDATE : OperationType.CREATE, editingFaq.id ? `aiFaqs/${editingFaq.id}` : 'aiFaqs');
    }
  };

  // Delete FAQ
  const handleDeleteFaq = async (id: string) => {
    if (!confirm("Are you sure you want to delete this FAQ?")) return;
    try {
      await deleteDoc(doc(db, 'aiFaqs', id));
      fetchData();
    } catch (err) {
      console.error(err);
      alert("Failed to delete FAQ.");
      handleFirestoreError(err, OperationType.DELETE, `aiFaqs/${id}`);
    }
  };

  // Save/Update Tip
  const handleSaveTip = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTip?.title || !editingTip?.content || !editingTip?.category) return;

    try {
      if (editingTip.id) {
        const docRef = doc(db, 'aiTips', editingTip.id);
        await updateDoc(docRef, {
          title: editingTip.title,
          content: editingTip.content,
          category: editingTip.category,
          isPublished: editingTip.isPublished ?? true
        });
      } else {
        await addDoc(collection(db, 'aiTips'), {
          title: editingTip.title,
          content: editingTip.content,
          category: editingTip.category,
          isPublished: editingTip.isPublished ?? true,
          createdAt: serverTimestamp()
        });
      }
      setEditingTip(null);
      fetchData();
    } catch (err) {
      console.error(err);
      alert("Failed to save Travel Tip.");
      handleFirestoreError(err, editingTip.id ? OperationType.UPDATE : OperationType.CREATE, editingTip.id ? `aiTips/${editingTip.id}` : 'aiTips');
    }
  };

  // Delete Tip
  const handleDeleteTip = async (id: string) => {
    if (!confirm("Are you sure you want to delete this Travel Tip?")) return;
    try {
      await deleteDoc(doc(db, 'aiTips', id));
      fetchData();
    } catch (err) {
      console.error(err);
      alert("Failed to delete Travel Tip.");
      handleFirestoreError(err, OperationType.DELETE, `aiTips/${id}`);
    }
  };

  // AI Content Generator Endpoint Request
  const handleGenerateAIContent = async () => {
    if (!aiPrompt.trim()) return;
    setGenerating(true);
    setGeneratedFaqs([]);
    setGeneratedTip(null);

    try {
      const idToken = auth.currentUser ? await auth.currentUser.getIdToken() : '';
      const response = await fetch('/api/admin/generate-ai-hub', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${idToken}`
        },
        body: JSON.stringify({
          type: activeTab,
          prompt: aiPrompt,
          category: aiCategory
        })
      });

      const resData = await response.json();
      if (!response.ok) {
        throw new Error(resData.error || "Generation failed");
      }

      if (activeTab === 'faq') {
        setGeneratedFaqs(resData.data || []);
      } else {
        setGeneratedTip(resData.data || null);
      }
    } catch (err: any) {
      console.error(err);
      alert(err.message || "Failed to generate AI contents. Check if GEMINI_API_KEY is configured.");
    } finally {
      setGenerating(false);
    }
  };

  const handleApplyGeneratedFaq = async (item: { question: string; answer: string }) => {
    try {
      await addDoc(collection(db, 'aiFaqs'), {
        question: item.question,
        answer: item.answer,
        category: aiCategory,
        isPublished: true,
        views: 0,
        helpfulCount: 0,
        createdAt: serverTimestamp()
      });
      setGeneratedFaqs(prev => prev.filter(f => f.question !== item.question));
      fetchData();
    } catch (err) {
      console.error(err);
      alert("Failed to add FAQ");
      handleFirestoreError(err, OperationType.CREATE, 'aiFaqs');
    }
  };

  const handleApplyGeneratedTip = async () => {
    if (!generatedTip) return;
    try {
      await addDoc(collection(db, 'aiTips'), {
        title: generatedTip.title,
        content: generatedTip.content,
        category: aiCategory,
        isPublished: true,
        createdAt: serverTimestamp()
      });
      setGeneratedTip(null);
      setShowAiModal(false);
      fetchData();
    } catch (err) {
      console.error(err);
      alert("Failed to add Tip");
      handleFirestoreError(err, OperationType.CREATE, 'aiTips');
    }
  };

  const filteredFaqs = faqs.filter(faq => {
    const matchesSearch = faq.question.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          faq.answer.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = categoryFilter ? faq.category === categoryFilter : true;
    return matchesSearch && matchesCategory;
  });

  const filteredTips = tips.filter(tip => {
    const matchesSearch = tip.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          tip.content.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = categoryFilter ? tip.category === categoryFilter : true;
    return matchesSearch && matchesCategory;
  });

  const categories = activeTab === 'faq' 
    ? ['Logistics', 'Culture', 'Safety', 'Attractions', 'General']
    : ['Adventure', 'Culture', 'Budget', 'Food', 'Logistics', 'Packing'];

  return (
    <div id="ai-hub-manager-root" className="bg-white rounded-xl border border-slate-200/80 shadow-2xs p-6 space-y-5">
      {/* Title Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-100 pb-5">
        <div>
          <h1 className="text-xl font-semibold text-slate-900 tracking-tight">
            Travel Hub Knowledge Base
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Author and organize destination FAQs and structured travel guidance for guests and search engines.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              setAiPrompt('');
              setGeneratedFaqs([]);
              setGeneratedTip(null);
              setAiCategory(categories[0]);
              setShowAiModal(true);
            }}
            className="h-9 flex items-center gap-1.5 px-3.5 bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 transition-colors rounded-lg text-xs font-medium cursor-pointer"
          >
            <BookOpen className="h-3.5 w-3.5 text-slate-500" />
            Draft with AI
          </button>
          <button
            onClick={() => {
              if (activeTab === 'faq') {
                setEditingFaq({ question: '', answer: '', category: 'Logistics', isPublished: true });
              } else {
                setEditingTip({ title: '', content: '', category: 'Logistics', isPublished: true });
              }
            }}
            className="h-9 flex items-center gap-1.5 px-3.5 bg-slate-900 text-white hover:bg-slate-800 transition-colors rounded-lg text-xs font-medium cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            Add entry
          </button>
        </div>
      </div>

      {/* Tabs / Filters Panel */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3">
        {/* Nav tabs */}
        <div className="flex bg-slate-100 p-0.5 rounded-lg border border-slate-200/70">
          <button
            onClick={() => { setActiveTab('faq'); setCategoryFilter(''); }}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors flex items-center gap-1.5 cursor-pointer tabular-nums ${
              activeTab === 'faq' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <HelpCircle className="h-3.5 w-3.5" />
            FAQs ({faqs.length})
          </button>
          <button
            onClick={() => { setActiveTab('tips'); setCategoryFilter(''); }}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors flex items-center gap-1.5 cursor-pointer tabular-nums ${
              activeTab === 'tips' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Lightbulb className="h-3.5 w-3.5" />
            Travel Tips ({tips.length})
          </button>
        </div>

        {/* Inputs */}
        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          {/* Search box */}
          <div className="relative flex-1 md:flex-initial min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search content..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="h-9 pl-8 pr-3 bg-white border border-slate-200 rounded-lg text-xs w-full text-slate-900 focus:border-slate-900 outline-none"
            />
          </div>

          {/* Category filter */}
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="h-9 px-3 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-700 outline-none focus:border-slate-900"
          >
            <option value="">All Categories</option>
            {categories.map(cat => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>

          <button 
            onClick={fetchData}
            className="h-9 w-9 flex items-center justify-center bg-white border border-slate-200 hover:bg-slate-50 rounded-lg text-slate-600 transition-colors cursor-pointer"
            title="Refresh"
            aria-label="Refresh content"
          >
            <RefreshCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-red-50 text-red-600 text-xs font-bold rounded-xl border border-red-100">
          {error}
        </div>
      )}

      {/* Editor Modal Overlay (If Editing) */}
      {(editingFaq !== null || editingTip !== null) && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 lg:p-8 space-y-6 shadow-2xl relative max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => { setEditingFaq(null); setEditingTip(null); }}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-900 transition-all"
            >
              <X className="h-5 w-5" />
            </button>

            {editingFaq !== null && (
              <form onSubmit={handleSaveFaq} className="space-y-4">
                <h3 className="text-lg font-black text-gray-900 mb-4 font-sans flex items-center gap-2">
                  <HelpCircle className="h-5 w-5 text-primary" />
                  {editingFaq.id ? 'Edit Bali AI FAQ' : 'Create New AI FAQ'}
                </h3>

                <div className="space-y-1">
                  <label className="text-xs font-black text-gray-400 uppercase tracking-wider">Question Topic</label>
                  <input
                    type="text"
                    required
                    value={editingFaq.question || ''}
                    onChange={(e) => setEditingFaq(prev => ({ ...prev!, question: e.target.value }))}
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200/80 rounded-xl text-sm font-medium text-gray-800"
                    placeholder="e.g., When is the best time to visit Mount Batur?"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-black text-gray-400 uppercase tracking-wider">SEO Answer Content</label>
                  <textarea
                    required
                    rows={5}
                    value={editingFaq.answer || ''}
                    onChange={(e) => setEditingFaq(prev => ({ ...prev!, answer: e.target.value }))}
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200/80 rounded-xl text-sm font-medium text-gray-800"
                    placeholder="Provide a highly informative, detailed response. Use lists of tips or bullet facts to get higher rankings."
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-black text-gray-400 uppercase tracking-wider">Category</label>
                    <select
                      value={editingFaq.category || 'Logistics'}
                      onChange={(e) => setEditingFaq(prev => ({ ...prev!, category: e.target.value }))}
                      className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200/80 rounded-xl text-sm font-bold text-gray-700"
                    >
                      {['Logistics', 'Culture', 'Safety', 'Attractions', 'General'].map(cat => (
                        <option key={cat} value={cat}>{cat}</option>
                      ))}
                    </select>
                  </div>

                  <div className="flex items-center gap-2 mt-6">
                    <input
                      type="checkbox"
                      id="faq-published"
                      checked={editingFaq.isPublished ?? true}
                      onChange={(e) => setEditingFaq(prev => ({ ...prev!, isPublished: e.target.checked }))}
                      className="w-4 h-4 text-primary bg-gray-100 border-gray-300 rounded focus:ring-primary"
                    />
                    <label htmlFor="faq-published" className="text-xs font-bold text-gray-700">
                      Publish to Active Travel Hub page
                    </label>
                  </div>
                </div>

                <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
                  <button
                    type="button"
                    onClick={() => setEditingFaq(null)}
                    className="px-4 py-2 border border-gray-200 text-gray-600 hover:bg-gray-50 transition-all rounded-xl text-xs font-bold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-black text-white hover:bg-neutral-800 transition-all rounded-xl text-xs font-black"
                  >
                    {editingFaq.id ? 'Update FAQ' : 'Add FAQ to Database'}
                  </button>
                </div>
              </form>
            )}

            {editingTip !== null && (
              <form onSubmit={handleSaveTip} className="space-y-4">
                <h3 className="text-lg font-black text-gray-900 mb-4 font-sans flex items-center gap-2">
                  <Lightbulb className="h-5 w-5 text-primary" />
                  {editingTip.id ? 'Edit Travel smart Tip' : 'Create New Travel smart Tip'}
                </h3>

                <div className="space-y-1">
                  <label className="text-xs font-black text-gray-400 uppercase tracking-wider">Tip Headline / Title</label>
                  <input
                    type="text"
                    required
                    value={editingTip.title || ''}
                    onChange={(e) => setEditingTip(prev => ({ ...prev!, title: e.target.value }))}
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200/80 rounded-xl text-sm font-medium text-gray-800"
                    placeholder="e.g., Respect local norms: Temple dress code guide"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-black text-gray-400 uppercase tracking-wider">Detailed Tip Content</label>
                  <textarea
                    required
                    rows={5}
                    value={editingTip.content || ''}
                    onChange={(e) => setEditingTip(prev => ({ ...prev!, content: e.target.value }))}
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200/80 rounded-xl text-sm font-medium text-gray-800"
                    placeholder="Draft highly practical travel steps. Keep it factual and semantic."
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-black text-gray-400 uppercase tracking-wider">Category Category</label>
                    <select
                      value={editingTip.category || 'Logistics'}
                      onChange={(e) => setEditingTip(prev => ({ ...prev!, category: e.target.value }))}
                      className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200/80 rounded-xl text-sm font-bold text-gray-700"
                    >
                      {['Adventure', 'Culture', 'Budget', 'Food', 'Logistics', 'Packing'].map(cat => (
                        <option key={cat} value={cat}>{cat}</option>
                      ))}
                    </select>
                  </div>

                  <div className="flex items-center gap-2 mt-6">
                    <input
                      type="checkbox"
                      id="tip-published"
                      checked={editingTip.isPublished ?? true}
                      onChange={(e) => setEditingTip(prev => ({ ...prev!, isPublished: e.target.checked }))}
                      className="w-4 h-4 text-primary bg-gray-100 border-gray-300 rounded focus:ring-primary"
                    />
                    <label htmlFor="tip-published" className="text-xs font-bold text-gray-700">
                      Publish to Active Travel Hub page
                    </label>
                  </div>
                </div>

                <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
                  <button
                    type="button"
                    onClick={() => setEditingTip(null)}
                    className="px-4 py-2 border border-gray-200 text-gray-600 hover:bg-gray-50 transition-all rounded-xl text-xs font-bold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-black text-white hover:bg-neutral-800 transition-all rounded-xl text-xs font-black"
                  >
                    {editingTip.id ? 'Update Tip' : 'Add Tip to Database'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* AI GENERATOR MODAL */}
      {showAiModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-3xl w-full p-6 lg:p-8 space-y-5 shadow-2xl relative max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => setShowAiModal(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-900 transition-all"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
              <BookOpen className="h-4 w-4 text-slate-700" />
              <h3 className="text-base font-semibold text-slate-900">
                AI Content Drafting Assistant
              </h3>
            </div>

            <div className="p-3.5 bg-slate-50 text-slate-600 text-xs rounded-lg border border-slate-200/70 leading-relaxed">
              Generate structured, factual answers tailored to your destination and travel categories for review before publishing.
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-slate-700">Destination theme or keyword</label>
                    <input
                      type="text"
                      value={aiPrompt}
                      onChange={(e) => setAiPrompt(e.target.value)}
                      placeholder="e.g., Ubud Temples, Uluwatu cliffs, local transport"
                      className="w-full h-10 px-3 bg-white border border-slate-200 rounded-lg text-xs text-slate-900 focus:border-slate-900 outline-none"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-slate-700">Category</label>
                    <select
                      value={aiCategory}
                      onChange={(e) => setAiCategory(e.target.value)}
                      className="w-full h-10 px-3 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-700 outline-none focus:border-slate-900"
                    >
                      {categories.map(cat => (
                        <option key={cat} value={cat}>{cat}</option>
                      ))}
                    </select>
                  </div>

                  <button
                    type="button"
                    onClick={handleGenerateAIContent}
                    disabled={generating || !aiPrompt.trim()}
                    className="w-full h-10 flex items-center justify-center gap-2 bg-slate-900 text-white hover:bg-slate-800 disabled:bg-slate-200 disabled:text-slate-400 transition-colors rounded-lg text-xs font-medium cursor-pointer"
                  >
                    {generating ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        Generating drafts...
                      </>
                    ) : (
                      <>
                        <BookOpen className="h-3.5 w-3.5" />
                        Generate drafts
                      </>
                    )}
                  </button>
                </div>

                <div className="bg-gray-50 p-4 rounded-xl border border-gray-200/60 max-h-[400px] overflow-y-auto">
                  <span className="text-xs font-black text-gray-400 uppercase tracking-widest block mb-3">
                    GENERATED REAL-TIME DRAFTS
                  </span>

                  {generating && (
                    <div className="py-12 flex flex-col items-center justify-center text-gray-400 text-xs">
                      <Loader2 className="h-8 w-8 animate-spin text-primary mb-2" />
                      Consulting Bali databases...
                    </div>
                  )}

                  {!generating && generatedFaqs.length === 0 && !generatedTip && (
                    <div className="py-12 text-center text-gray-400 text-xs font-bold">
                      Enter a topic on the left and click generate to review draft entries.
                    </div>
                  )}

                  {/* Generated FAQs List */}
                  {generatedFaqs.map((faq, index) => (
                    <div key={index} className="p-3 bg-white rounded-lg border border-gray-100 mb-3 space-y-2 relative">
                      <h4 className="text-xs font-extrabold text-gray-900 leading-snug">Q: {faq.question}</h4>
                      <p className="text-xs font-medium text-gray-600 line-clamp-3">{faq.answer}</p>
                      <div className="flex justify-end pt-1">
                        <button
                          onClick={() => handleApplyGeneratedFaq(faq)}
                          className="flex items-center gap-1.5 px-3 py-1 bg-primary text-white hover:bg-primary-dark transition-all rounded-md text-[10px] font-black shadow-sm"
                        >
                          <Check className="h-3 w-3" /> Approve and Add
                        </button>
                      </div>
                    </div>
                  ))}

                  {/* Generated Tip Output */}
                  {generatedTip && (
                    <div className="p-3 bg-white rounded-lg border border-gray-100 mb-3 space-y-2">
                      <h4 className="text-xs font-extrabold text-primary leading-snug">{generatedTip.title}</h4>
                      <p className="text-xs font-medium text-gray-600">{generatedTip.content}</p>
                      <div className="flex justify-end pt-1">
                        <button
                          onClick={handleApplyGeneratedTip}
                          className="flex items-center gap-1.5 px-3 py-1 bg-primary text-white hover:bg-primary-dark transition-all rounded-md text-[10px] font-black shadow-sm"
                        >
                          <Check className="h-3 w-3" /> Approve and Add
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tables & Datagrid */}
      {loading ? (
        <div className="py-20 flex items-center justify-center text-slate-500 text-xs gap-2">
          <Loader2 className="h-4 w-4 animate-spin text-slate-400" />
          Loading knowledge base...
        </div>
      ) : activeTab === 'faq' ? (
        <div className="overflow-x-auto border border-slate-200/80 rounded-xl">
          {filteredFaqs.length === 0 ? (
            <div className="text-center py-14 text-slate-400 text-xs bg-slate-50/50">
              No matching FAQs found. Add an entry or draft content with AI.
            </div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200/80 text-[11px] font-medium text-slate-500 uppercase tracking-wider bg-slate-50/80">
                  <th className="py-3 px-4 w-1/3">Question</th>
                  <th className="py-3 px-4 w-1/3">Answer</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4 text-center">Engagement</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredFaqs.map(faq => (
                  <tr key={faq.id} className="hover:bg-slate-50/70 transition-colors group">
                    <td className="py-3.5 px-4 font-medium text-xs text-slate-900 leading-snug">
                      {faq.question}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-500 max-w-sm truncate whitespace-nowrap">
                      {faq.answer}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded-md text-[11px] font-medium">
                        {faq.category}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-center tabular-nums">
                      <div className="inline-flex items-center gap-3 text-[11px] text-slate-500">
                        <span className="inline-flex items-center gap-1">
                          <Eye className="h-3 w-3 text-slate-400" />
                          {faq.views || 0}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <ThumbsUp className="h-3 w-3 text-slate-400" />
                          {faq.helpfulCount || 0}
                        </span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <span className={`px-2 py-0.5 rounded-md text-[11px] font-medium border ${
                        faq.isPublished 
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200/80' 
                          : 'bg-amber-50 text-amber-700 border-amber-200/80'
                      }`}>
                        {faq.isPublished ? 'Published' : 'Draft'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex justify-end gap-1">
                        <button
                          onClick={() => setEditingFaq(faq)}
                          className="p-1.5 hover:bg-slate-100 text-slate-500 hover:text-slate-900 rounded-md transition-colors cursor-pointer"
                          title="Edit"
                          aria-label="Edit FAQ"
                        >
                          <Edit className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeleteFaq(faq.id)}
                          className="p-1.5 hover:bg-rose-50 text-slate-400 hover:text-rose-600 rounded-md transition-colors cursor-pointer"
                          title="Delete"
                          aria-label="Delete FAQ"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredTips.length === 0 ? (
            <div className="col-span-full text-center py-14 text-slate-400 text-xs bg-slate-50/50 rounded-xl border border-dashed border-slate-200">
              No travel tips created yet. Add an entry or draft with AI.
            </div>
          ) : (
            filteredTips.map(tip => (
              <div key={tip.id} className="relative bg-white border border-slate-200/80 rounded-xl p-5 hover:border-slate-300 transition-colors group flex flex-col justify-between">
                <div className="space-y-2.5">
                  <div className="flex justify-between items-start gap-3">
                    <span className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded-md text-[11px] font-medium">
                      {tip.category}
                    </span>
                    <span className={`px-2 py-0.5 rounded-md text-[11px] font-medium border ${
                      tip.isPublished 
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200/80' 
                        : 'bg-amber-50 text-amber-700 border-amber-200/80'
                    }`}>
                      {tip.isPublished ? 'Published' : 'Draft'}
                    </span>
                  </div>

                  <h3 className="text-sm font-semibold text-slate-900 leading-snug">
                    {tip.title}
                  </h3>
                  <p className="text-xs text-slate-600 line-clamp-4 leading-relaxed">
                    {tip.content}
                  </p>
                </div>

                <div className="flex justify-end gap-1.5 pt-3.5 mt-4 border-t border-slate-100">
                  <button
                    onClick={() => setEditingTip(tip)}
                    className="p-1.5 bg-white hover:bg-slate-100 text-slate-600 border border-slate-200 rounded-md transition-colors cursor-pointer"
                    title="Edit"
                    aria-label="Edit tip"
                  >
                    <Edit className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => handleDeleteTip(tip.id)}
                    className="p-1.5 bg-white hover:bg-rose-50 hover:text-rose-600 text-slate-500 border border-slate-200 rounded-md transition-colors cursor-pointer"
                    title="Delete"
                    aria-label="Delete tip"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
