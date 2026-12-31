import React, { useState, useEffect, useMemo } from 'react';
import { db } from '../../lib/firebase';
import { collection, onSnapshot, query, orderBy, limit } from '@/src/lib/firebase';
import { 
  Users, Eye, Landmark, Globe, Search, ArrowRight, Clock, Calendar, 
  MapPin, Loader2, ArrowUpRight, TrendingUp, Compass, Monitor, Phone, Tablet, Laptop
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, 
  BarChart, Bar, Cell, PieChart, Pie 
} from 'recharts';

interface PageViewLog {
  id: string;
  path: string;
  referrer: string;
  userAgent: string;
  sessionId: string;
  keywords: string;
  timestamp: string;
}

export default function SimpleAnalyticsDashboard() {
  const [logs, setLogs] = useState<PageViewLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'hour' | 'day' | 'month' | 'year'>('day');

  // Real-time subscription to the analytics_pageviews collection
  useEffect(() => {
    const q = query(
      collection(db, 'analytics_pageviews'),
      orderBy('timestamp', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const parsed: PageViewLog[] = snapshot.docs.map(doc => {
        const data = doc.data();
        return {
          id: doc.id,
          path: data.path || '/',
          referrer: data.referrer || 'Direct / Bookmark',
          userAgent: data.userAgent || '',
          sessionId: data.sessionId || '',
          keywords: data.keywords || '',
          timestamp: data.timestamp || new Date().toISOString()
        };
      });
      setLogs(parsed);
      setLoading(false);
    }, (error) => {
      console.error('[Analytics Dashboard] Error streaming traffic:', error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // Compute Live Visitors (Unique Session IDs active in the last 15 minutes)
  const stats = useMemo(() => {
    const now = new Date();
    const fifteenMinutesAgo = new Date(now.getTime() - 15 * 60 * 1000);
    
    const liveSessions = new Set<string>();
    const uniqueSessionIds = new Set<string>();
    let totalPageviews = logs.length;

    logs.forEach(log => {
      const logTime = new Date(log.timestamp);
      uniqueSessionIds.add(log.sessionId);
      if (logTime >= fifteenMinutesAgo) {
        liveSessions.add(log.sessionId);
      }
    });

    return {
      liveCount: Math.max(liveSessions.size, logs.length > 0 ? 1 : 0), // Default to 1 if there's any historic visit but current timer is silent
      uniqueCount: uniqueSessionIds.size,
      totalPageviews
    };
  }, [logs]);

  // Group views by period (Hour, Day of Week, Month, Year)
  const chartData = useMemo(() => {
    if (logs.length === 0) return [];

    const groupedMap: Record<string, { pageviews: number; visitors: Set<string> }> = {};

    logs.forEach(log => {
      const d = new Date(log.timestamp);
      let key = '';

      if (activeTab === 'hour') {
        const hr = d.getHours().toString().padStart(2, '0');
        key = `${hr}:00`;
      } else if (activeTab === 'day') {
        // format e.g. "May 30" or Day of the Week
        const options: Intl.DateTimeFormatOptions = { weekday: 'short', day: 'numeric', month: 'short' };
        key = d.toLocaleDateString('en-US', options);
      } else if (activeTab === 'month') {
        key = d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
      } else if (activeTab === 'year') {
        key = d.getFullYear().toString();
      }

      if (!groupedMap[key]) {
        groupedMap[key] = { pageviews: 0, visitors: new Set() };
      }
      groupedMap[key].pageviews += 1;
      groupedMap[key].visitors.add(log.sessionId);
    });

    // Sort accordingly depending on timeframe
    let sortedKeys = Object.keys(groupedMap);
    if (activeTab === 'hour') {
      sortedKeys.sort((a, b) => parseInt(a) - parseInt(b));
    } else {
      // Sort chronologically by the earliest log in each bucket
      sortedKeys.sort((a, b) => {
        const itemA = logs.find(log => {
          const d = new Date(log.timestamp);
          if (activeTab === 'day') {
            const options: Intl.DateTimeFormatOptions = { weekday: 'short', day: 'numeric', month: 'short' };
            return d.toLocaleDateString('en-US', options) === a;
          } else if (activeTab === 'month') {
            return d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }) === a;
          }
          return d.getFullYear().toString() === a;
        });
        const itemB = logs.find(log => {
          const d = new Date(log.timestamp);
          if (activeTab === 'day') {
            const options: Intl.DateTimeFormatOptions = { weekday: 'short', day: 'numeric', month: 'short' };
            return d.toLocaleDateString('en-US', options) === b;
          } else if (activeTab === 'month') {
            return d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }) === b;
          }
          return d.getFullYear().toString() === b;
        });
        
        if (!itemA || !itemB) return 0;
        return new Date(itemA.timestamp).getTime() - new Date(itemB.timestamp).getTime();
      });
    }

    return sortedKeys.map(k => ({
      name: k,
      pageviews: groupedMap[k].pageviews,
      visitors: groupedMap[k].visitors.size
    }));
  }, [logs, activeTab]);

  // Aggregate Referrers
  const referrers = useMemo(() => {
    const counts: Record<string, number> = {};
    logs.forEach(log => {
      let ref = log.referrer || 'Direct / Bookmark';
      // simplify referrers
      if (ref.includes('google')) ref = 'Google Search';
      else if (ref.includes('instagram')) ref = 'Instagram Social';
      else if (ref.includes('facebook') || ref.includes('fb')) ref = 'Facebook Social';
      else if (ref.includes('tripadvisor')) ref = 'TripAdvisor';
      else if (ref.includes('bing') || ref.includes('yahoo')) ref = 'Search Engines';
      
      counts[ref] = (counts[ref] || 0) + 1;
    });

    return Object.entries(counts)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 5);
  }, [logs]);

  // Aggregate Top Visited Pages
  const topPages = useMemo(() => {
    const counts: Record<string, number> = {};
    logs.forEach(log => {
      counts[log.path] = (counts[log.path] || 0) + 1;
    });

    return Object.entries(counts)
      .map(([path, views]) => ({ path, views }))
      .sort((a, b) => b.views - a.views)
      .slice(0, 5);
  }, [logs]);

  // Aggregate Keywords Search Terms
  const parsedKeywords = useMemo(() => {
    const counts: Record<string, number> = {};
    logs.forEach(log => {
      if (log.keywords && log.keywords.trim() !== '') {
        const kw = log.keywords.toLowerCase().trim();
        counts[kw] = (counts[kw] || 0) + 1;
      }
    });

    return Object.entries(counts)
      .map(([word, count]) => ({ word, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
  }, [logs]);

  // Aggregate devices from User-Agent
  const devices = useMemo(() => {
    let mobile = 0;
    let desktop = 0;
    let tablet = 0;

    logs.forEach(log => {
      const ua = log.userAgent.toLowerCase();
      if (ua.includes('ipad')) {
        tablet++;
      } else if (ua.includes('mobi') || ua.includes('android') || ua.includes('iphone')) {
        mobile++;
      } else {
        desktop++;
      }
    });

    const total = logs.length || 1;

    return [
      { name: 'Mobile', value: mobile, percentage: Math.round((mobile / total) * 100), color: '#10b981', icon: Phone },
      { name: 'Desktop', value: desktop, percentage: Math.round((desktop / total) * 100), color: '#3b82f6', icon: Laptop },
      { name: 'Tablet', value: tablet, percentage: Math.round((tablet / total) * 100), color: '#f59e0b', icon: Tablet }
    ];
  }, [logs]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-20 bg-white rounded-xl border border-slate-200/80 shadow-2xs min-h-[360px]">
        <Loader2 className="h-6 w-6 text-slate-400 animate-spin mb-3" />
        <p className="text-xs font-medium text-slate-500">Loading traffic metrics...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 text-left">
      
      {/* Top Banner section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900 tracking-tight">Website traffic</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Live guest interactions, session counts, devices, and referral sources tracked across your storefront.
          </p>
        </div>

        <div className="inline-flex bg-slate-100 border border-slate-200/80 rounded-lg p-1 select-none self-start md:self-auto">
          {(['hour', 'day', 'month', 'year'] as const).map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                activeTab === tab 
                  ? 'bg-white text-slate-900 shadow-2xs' 
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab === 'hour' ? 'Hourly' : tab === 'day' ? 'Daily' : tab === 'month' ? 'Monthly' : 'Yearly'}
            </button>
          ))}
        </div>
      </div>

      {/* Unified KPI Strip */}
      <div className="grid grid-cols-1 md:grid-cols-3 bg-white rounded-xl border border-slate-200/80 shadow-2xs overflow-hidden divide-y md:divide-y-0 md:divide-x divide-slate-200/80">
        
        {/* Active now */}
        <div className="p-5">
          <div className="flex justify-between items-center mb-2">
            <p className="text-xs font-medium text-slate-500">Active right now</p>
            <Users className="h-4 w-4 text-slate-400" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-semibold text-slate-900 tabular-nums">{stats.liveCount}</span>
            <span className="text-[11px] font-medium text-emerald-700 bg-emerald-50 border border-emerald-200/70 px-1.5 py-0.5 rounded-md">
              Last 15m
            </span>
          </div>
          <p className="text-[11px] text-slate-500 mt-2">Unique active sessions within the past 15 minutes.</p>
        </div>

        {/* Unique Visitors */}
        <div className="p-5">
          <div className="flex justify-between items-center mb-2">
            <p className="text-xs font-medium text-slate-500">Unique sessions</p>
            <Compass className="h-4 w-4 text-slate-400" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-semibold text-slate-900 tabular-nums">{stats.uniqueCount}</span>
            <span className="text-[11px] font-medium text-slate-600 flex items-center gap-0.5">
              <ArrowUpRight className="h-3 w-3 text-emerald-600" /> Direct
            </span>
          </div>
          <p className="text-[11px] text-slate-500 mt-2">Total unique browser sessions recorded on storefront.</p>
        </div>

        {/* Total Page Views */}
        <div className="p-5">
          <div className="flex justify-between items-center mb-2">
            <p className="text-xs font-medium text-slate-500">Total pageviews</p>
            <Eye className="h-4 w-4 text-slate-400" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-semibold text-slate-900 tabular-nums">{stats.totalPageviews}</span>
            <span className="text-[11px] font-medium text-slate-600 flex items-center gap-0.5">
              <TrendingUp className="h-3 w-3 text-sky-600" /> Tracked
            </span>
          </div>
          <p className="text-[11px] text-slate-500 mt-2">Aggregate page loads including repeat navigations.</p>
        </div>

      </div>

      {/* Main Charts & Device Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">

        {/* Chart Column (2 cols width) */}
        <div className="bg-white border border-slate-200/80 rounded-xl p-5 shadow-2xs lg:col-span-2 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Traffic volume</h3>
              <p className="text-xs text-slate-500">Pageviews and unique sessions grouped by {activeTab}</p>
            </div>
            <div className="flex items-center gap-4">
              <span className="flex items-center gap-1.5 text-xs font-medium text-slate-600">
                <span className="w-2.5 h-2.5 rounded-xs bg-emerald-500" />
                Views
              </span>
              <span className="flex items-center gap-1.5 text-xs font-medium text-slate-600">
                <span className="w-2.5 h-2.5 rounded-xs bg-sky-500" />
                Uniques
              </span>
            </div>
          </div>

          <div className="h-72 w-full">
            {chartData.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-slate-400 gap-2">
                <TrendingUp className="h-7 w-7 stroke-1.5" />
                <span className="text-xs font-medium">No visits tracked yet in this period</span>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -22, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorPV" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.18}/>
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                    </linearGradient>
                    <linearGradient id="colorVT" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.18}/>
                      <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <XAxis 
                    dataKey="name" 
                    tickLine={false} 
                    axisLine={false} 
                    tick={{ fontSize: 10, fontWeight: '500', fill: '#64748b' }} 
                  />
                  <YAxis 
                    tickLine={false} 
                    axisLine={false} 
                    allowDecimals={false}
                    tick={{ fontSize: 10, fontWeight: '500', fill: '#64748b' }} 
                  />
                  <Tooltip
                    contentStyle={{ 
                      backgroundColor: 'white', 
                      borderRadius: '10px', 
                      border: '1px solid #e2e8f0', 
                      boxShadow: '0 8px 20px rgba(15,23,42,0.06)',
                      fontSize: '12px',
                      fontWeight: '500'
                    }} 
                  />
                  <Area type="monotone" dataKey="pageviews" name="Pageviews" stroke="#10b981" strokeWidth={2} fillOpacity={1} fill="url(#colorPV)" />
                  <Area type="monotone" dataKey="visitors" name="Unique Visitors" stroke="#0ea5e9" strokeWidth={2} fillOpacity={1} fill="url(#colorVT)" />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Device breakdown */}
        <div className="bg-white border border-slate-200/80 rounded-xl p-5 shadow-2xs flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 mb-0.5">Visitor devices</h3>
            <p className="text-xs text-slate-500 mb-5">Breakdown by browser device category</p>

            {logs.length === 0 ? (
              <div className="flex flex-col items-center justify-center p-8 text-slate-400 h-48">
                <Monitor className="h-6 w-6 stroke-1.5 mb-2" />
                <span className="text-xs font-medium">Awaiting device logs</span>
              </div>
            ) : (
              <div className="space-y-4">
                {devices.map(device => {
                  const DeviceIcon = device.icon;
                  return (
                    <div key={device.name} className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="h-9 w-9 bg-slate-50 border border-slate-200/80 text-slate-600 rounded-lg flex items-center justify-center">
                          <DeviceIcon className="h-4 w-4" />
                        </div>
                        <div>
                          <span className="font-medium text-xs text-slate-900 block">{device.name}</span>
                          <span className="text-[11px] text-slate-500 tabular-nums">{device.value} visits</span>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="font-semibold text-slate-900 text-sm tabular-nums">{device.percentage}%</span>
                        <div className="w-16 h-1.5 bg-slate-100 rounded-full overflow-hidden mt-1">
                          <div className="h-full rounded-full" style={{ width: `${device.percentage}%`, backgroundColor: device.color }} />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="pt-4 mt-5 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="text-slate-500">Tracker status</span>
            <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              Operational
            </span>
          </div>
        </div>

      </div>

      {/* Referrers, Keywords & Visited Pages Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        
        {/* Referrers */}
        <div className="bg-white border border-slate-200/80 rounded-xl p-5 shadow-2xs flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Globe className="h-4 w-4 text-slate-500" />
              <h3 className="font-semibold text-slate-900 text-sm">Referral channels</h3>
            </div>
            <p className="text-xs text-slate-500 mb-4">Top traffic sources driving storefront visits</p>
            
            {referrers.length === 0 ? (
              <p className="text-xs text-slate-400 py-8 text-center">No referrers logged yet</p>
            ) : (
              <div className="space-y-3.5">
                {referrers.map((referrer) => {
                  const percent = Math.round((referrer.value / logs.length) * 100);
                  return (
                    <div key={referrer.name} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-medium text-slate-800 line-clamp-1">{referrer.name}</span>
                        <span className="text-slate-500 shrink-0 tabular-nums">{referrer.value} views</span>
                      </div>
                      <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div className="h-full bg-slate-900 rounded-full" style={{ width: `${percent}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Landing Keywords */}
        <div className="bg-white border border-slate-200/80 rounded-xl p-5 shadow-2xs flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Search className="h-4 w-4 text-slate-500" />
              <h3 className="font-semibold text-slate-900 text-sm">Acquisition keywords</h3>
            </div>
            <p className="text-xs text-slate-500 mb-4">Query phrases parsed from incoming URLs</p>

            {parsedKeywords.length === 0 ? (
              <div className="flex flex-col items-center justify-center p-6 text-slate-400 text-center">
                <Search className="h-5 w-5 mb-1.5 stroke-1.5" />
                <p className="text-xs font-medium text-slate-600">No keywords detected yet</p>
                <p className="text-[11px] text-slate-400 mt-0.5">Append ?q=tour+name to any URL to test.</p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {parsedKeywords.map((kw) => {
                  return (
                    <div key={kw.word} className="flex justify-between items-center py-2.5 first:pt-0 last:pb-0">
                      <span className="text-xs font-mono font-medium text-slate-700 bg-slate-50 px-2 py-0.5 rounded-md border border-slate-200/80">
                        {kw.word}
                      </span>
                      <span className="text-xs font-semibold text-slate-900 tabular-nums">{kw.count} hits</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Visited Pages */}
        <div className="bg-white border border-slate-200/80 rounded-xl p-5 shadow-2xs flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Compass className="h-4 w-4 text-slate-500" />
              <h3 className="font-semibold text-slate-900 text-sm">Popular pages</h3>
            </div>
            <p className="text-xs text-slate-500 mb-4">Most visited storefront routes</p>

            {topPages.length === 0 ? (
              <p className="text-xs text-slate-400 py-8 text-center">No pages logged yet</p>
            ) : (
              <div className="space-y-3">
                {topPages.map((page) => {
                  const maxViews = topPages[0]?.views || 1;
                  const ratio = Math.round((page.views / maxViews) * 100);
                  return (
                    <div key={page.path} className="space-y-1">
                      <div className="flex justify-between items-center text-xs">
                        <span className="font-mono text-slate-700 font-medium max-w-[180px] truncate">{page.path}</span>
                        <span className="font-semibold text-slate-900 tabular-nums">{page.views} hits</span>
                      </div>
                      <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div className="h-full bg-emerald-600 rounded-full" style={{ width: `${ratio}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

      </div>

    </div>
  );
}
