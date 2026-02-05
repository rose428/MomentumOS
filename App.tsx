import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { 
  BarChart, 
  Bar, 
  LineChart,
  Line,
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  Cell,
  Legend
} from 'recharts';
import { WeekEntry, ProjectStatus, ProjectStats } from './types';
import { TOTAL_WEEKS, Icons } from './constants';
import { getProjectCoaching } from './services/geminiService';

const STORAGE_KEY = 'yacobucci_planner_data';

const App: React.FC = () => {
  const [weeks, setWeeks] = useState<WeekEntry[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) return JSON.parse(saved);
    return Array.from({ length: TOTAL_WEEKS }, (_, i) => ({
      weekNumber: i + 1,
      projectName: '',
      status: ProjectStatus.NEW,
      notes: '',
      timeSpent: 0,
      outcomeQuality: 0,
      timeSaved: 0,
      repeatability: '',
      useAgain: null
    }));
  });

  const [activeWeek, setActiveWeek] = useState(1);
  const [coachingMessage, setCoachingMessage] = useState<string>('');
  const [isCoachingLoading, setIsCoachingLoading] = useState(false);
  const [notification, setNotification] = useState<string | null>(null);
  const [isEditingNotes, setIsEditingNotes] = useState(false);
  const notesRef = useRef<HTMLTextAreaElement>(null);

  // Persistence
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(weeks));
  }, [weeks]);

  // Notifications
  useEffect(() => {
    if (notification) {
      const timer = setTimeout(() => setNotification(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [notification]);

  // Focus textarea when entering edit mode
  useEffect(() => {
    if (isEditingNotes && notesRef.current) {
      notesRef.current.focus();
    }
  }, [isEditingNotes]);

  const stats: ProjectStats = useMemo(() => {
    const totalHours = weeks.reduce((sum, w) => sum + (w.timeSpent || 0), 0);
    const completedWeeks = weeks.filter(w => w.status === ProjectStatus.COMPLETE).length;
    
    // Find the furthest week that has any activity recorded
    const activeEntries = weeks.filter(w => 
      w.projectName.trim() !== '' || 
      w.timeSpent > 0 || 
      w.status !== ProjectStatus.NEW || 
      w.notes.trim() !== '' ||
      w.outcomeQuality > 0
    );
    const lastActiveWeekNum = [...weeks].reverse().find(w => 
      w.projectName.trim() !== '' || 
      w.timeSpent > 0 || 
      w.status !== ProjectStatus.NEW || 
      w.notes.trim() !== '' ||
      w.outcomeQuality > 0
    )?.weekNumber || 1;

    const totalQuality = activeEntries.reduce((sum, w) => sum + (w.outcomeQuality || 0), 0);
    const totalEfficiency = activeEntries.reduce((sum, w) => sum + (w.timeSaved || 0), 0);
    const validQualityCount = activeEntries.filter(w => w.outcomeQuality > 0).length;
    const validEfficiencyCount = activeEntries.filter(w => w.timeSaved > 0).length;

    return {
      totalHours,
      completedWeeks,
      averageHoursPerWeek: totalHours / lastActiveWeekNum,
      progressPercentage: (completedWeeks / TOTAL_WEEKS) * 100,
      avgOutcomeQuality: validQualityCount > 0 ? totalQuality / validQualityCount : 0,
      avgEfficiencyBoost: validEfficiencyCount > 0 ? totalEfficiency / validEfficiencyCount : 0
    };
  }, [weeks]);

  const handleUpdateWeek = (weekNumber: number, field: keyof WeekEntry, value: any) => {
    setWeeks(prev => prev.map(w => 
      w.weekNumber === weekNumber ? { ...w, [field]: value } : w
    ));
  };

  const handleGetCoaching = async () => {
    setIsCoachingLoading(true);
    try {
      const msg = await getProjectCoaching(weeks);
      setCoachingMessage(msg || '');
    } finally {
      setIsCoachingLoading(false);
    }
  };

  const currentWeekData = weeks.find(w => w.weekNumber === activeWeek)!;

  const chartData = weeks.map(w => ({
    name: `W${w.weekNumber}`,
    hours: w.timeSpent || 0,
    status: w.status,
    quality: w.outcomeQuality || 0,
    efficiency: w.timeSaved || 0
  }));

  const getStatusColor = (status: ProjectStatus) => {
    switch (status) {
      case ProjectStatus.COMPLETE: return 'bg-emerald-500';
      case ProjectStatus.IN_PROGRESS: return 'bg-sky-500';
      default: return 'bg-teal-100';
    }
  };

  const getStatusTextColor = (status: ProjectStatus) => {
    switch (status) {
      case ProjectStatus.COMPLETE: return 'text-emerald-600';
      case ProjectStatus.IN_PROGRESS: return 'text-sky-600';
      default: return 'text-teal-400';
    }
  };

  // Helper to render text with clickable links
  const renderTextWithLinks = (text: string) => {
    if (!text) return '<span class="text-emerald-300 italic">Best prompt, approach, setbacks, and creative sparks...</span>';
    
    const urlRegex = /(https?:\/\/[^\s]+)/g;
    return text
      .replace(/[<>]/g, '') // Basic sanitization
      .replace(urlRegex, (url) => {
        return `<a href="${url}" target="_blank" rel="noopener noreferrer" class="text-emerald-600 font-bold underline hover:text-emerald-800 break-all transition-colors">${url}</a>`;
      })
      .replace(/\n/g, '<br/>');
  };

  return (
    <div className="min-h-screen pb-20 lg:pb-0">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-md border-b border-sky-100 sticky top-0 z-30 px-4 py-4 md:px-8">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-3">
            <div className="bg-emerald-600 p-2 rounded-xl text-white shadow-lg shadow-emerald-100">
              <Icons.Trophy className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900 tracking-tight">MomentumOS</h1>
              <p className="text-xs text-sky-600 uppercase font-bold tracking-widest">Progress Engine</p>
            </div>
          </div>
          
          <div className="flex items-center gap-6">
            <div className="flex flex-col items-end">
              <span className="text-sm font-bold text-slate-800">{stats.completedWeeks}/{TOTAL_WEEKS} Completed</span>
              <div className="w-32 md:w-48 h-2.5 bg-sky-100 rounded-full mt-1 overflow-hidden">
                <div 
                  className="h-full bg-gradient-to-r from-sky-400 to-emerald-500 transition-all duration-1000 ease-out" 
                  style={{ width: `${stats.progressPercentage}%` }}
                />
              </div>
            </div>
            <button 
              onClick={() => {
                setNotification('Planner synced successfully! ✨');
              }}
              className="hidden md:flex items-center gap-2 px-5 py-2.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-full border border-emerald-200 transition-all text-sm font-bold shadow-sm"
            >
              <Icons.Save className="w-4 h-4" />
              Save Progress
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 md:px-8 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Stats & Insights */}
        <aside className="lg:col-span-4 space-y-6">
          {/* Stats Cards Grid */}
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-white p-5 rounded-3xl border border-sky-200 shadow-sm transition-all hover:shadow-md">
              <Icons.Clock className="w-5 h-5 text-sky-600 mb-1" />
              <div className="text-2xl font-black text-slate-900">{stats.totalHours.toFixed(1)}</div>
              <div className="text-[10px] text-slate-500 font-bold uppercase tracking-tight">Total Hours</div>
            </div>
            <div className="bg-white p-5 rounded-3xl border border-sky-200 shadow-sm transition-all hover:shadow-md">
              <Icons.ChartBar className="w-5 h-5 text-emerald-600 mb-1" />
              <div className="text-2xl font-black text-slate-900">{stats.averageHoursPerWeek.toFixed(1)}</div>
              <div className="text-[10px] text-slate-500 font-bold uppercase tracking-tight">Avg Hrs/Wk</div>
            </div>
            <div className="bg-white p-5 rounded-3xl border border-sky-200 shadow-sm transition-all hover:shadow-md">
              <Icons.Trophy className="w-5 h-5 text-amber-500 mb-1" />
              <div className="text-2xl font-black text-slate-900">{stats.avgOutcomeQuality.toFixed(1)}<span className="text-sm font-medium text-slate-400">/5</span></div>
              <div className="text-[10px] text-slate-500 font-bold uppercase tracking-tight">Avg Quality</div>
            </div>
            <div className="bg-white p-5 rounded-3xl border border-sky-200 shadow-sm transition-all hover:shadow-md">
              <Icons.Sparkles className="w-5 h-5 text-cyan-500 mb-1" />
              <div className="text-2xl font-black text-slate-900">{stats.avgEfficiencyBoost.toFixed(0)}<span className="text-sm font-medium text-slate-400">%</span></div>
              <div className="text-[10px] text-slate-500 font-bold uppercase tracking-tight">Avg Efficiency</div>
            </div>
          </div>

          {/* Progress Visualizer - Hours */}
          <div className="bg-white p-6 rounded-3xl border border-sky-200 shadow-sm">
            <h3 className="text-xs font-black text-sky-700 mb-6 flex items-center gap-2 tracking-widest uppercase">
              <Icons.ChartBar className="w-4 h-4" />
              Hour Allocation
            </h3>
            <div className="h-40 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e0f2fe" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#0369a1', fontWeight: 'bold' }} />
                  <Tooltip 
                    cursor={{ fill: '#f0f9ff' }}
                    contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 25px -5px rgba(14, 165, 233, 0.1)', padding: '12px' }}
                  />
                  <Bar dataKey="hours" radius={[6, 6, 0, 0]}>
                    {chartData.map((entry, index) => {
                        let fill = '#ccfbf1'; // default teal-100 for NEW
                        if (entry.status === ProjectStatus.COMPLETE) fill = '#10b981';
                        if (entry.status === ProjectStatus.IN_PROGRESS) fill = '#0ea5e9';
                        return <Cell key={`cell-${index}`} fill={fill} />;
                    })}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Performance Trends Chart */}
          <div className="bg-white p-6 rounded-3xl border border-sky-200 shadow-sm">
            <h3 className="text-xs font-black text-amber-700 mb-6 flex items-center gap-2 tracking-widest uppercase">
              <Icons.Trophy className="w-4 h-4" />
              Performance Trends
            </h3>
            <div className="h-40 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#fef3c7" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#b45309', fontWeight: 'bold' }} />
                  <YAxis hide domain={[0, 100]} />
                  <Tooltip 
                    contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 25px -5px rgba(245, 158, 11, 0.1)', padding: '12px' }}
                  />
                  <Legend iconType="circle" wrapperStyle={{ fontSize: '10px', fontWeight: 'bold', paddingTop: '10px' }} />
                  <Line 
                    name="Quality (x20)" 
                    type="monotone" 
                    dataKey={(v) => v.quality * 20} 
                    stroke="#f59e0b" 
                    strokeWidth={3} 
                    dot={{ r: 4, fill: '#f59e0b' }} 
                  />
                  <Line 
                    name="Efficiency %" 
                    type="monotone" 
                    dataKey="efficiency" 
                    stroke="#06b6d4" 
                    strokeWidth={3} 
                    dot={{ r: 4, fill: '#06b6d4' }} 
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* AI Coaching Card */}
          <div className="bg-gradient-to-br from-cyan-600 to-emerald-600 text-white p-6 rounded-3xl shadow-xl shadow-cyan-100 overflow-hidden relative group">
            <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:scale-110 transition-transform duration-500">
              <Icons.Sparkles className="w-24 h-24 rotate-12" />
            </div>
            <h3 className="text-lg font-black mb-3 flex items-center gap-2">
              <Icons.Sparkles className="w-5 h-5 text-cyan-200" />
              Momentum Insight
            </h3>
            <div className="text-cyan-50 text-sm leading-relaxed mb-6 min-h-[100px] bg-white/10 backdrop-blur-sm p-4 rounded-2xl border border-white/10">
              {isCoachingLoading ? (
                <div className="flex items-center gap-2 text-cyan-100 animate-pulse py-4">
                  <div className="w-2 h-2 bg-cyan-200 rounded-full animate-bounce"></div>
                  <div className="w-2 h-2 bg-cyan-200 rounded-full animate-bounce [animation-delay:-0.15s]"></div>
                  <div className="w-2 h-2 bg-cyan-200 rounded-full animate-bounce [animation-delay:-0.3s]"></div>
                  <span className="font-medium">Curating advice...</span>
                </div>
              ) : coachingMessage ? (
                <div className="prose prose-sm prose-invert" dangerouslySetInnerHTML={{ __html: coachingMessage.replace(/\n/g, '<br/>') }} />
              ) : (
                "MomentumOS AI Assistant is ready to analyze your milestones and keep you on track."
              )}
            </div>
            <button 
              onClick={handleGetCoaching}
              disabled={isCoachingLoading}
              className="w-full py-4 bg-white text-cyan-700 rounded-2xl font-black text-sm hover:shadow-lg transition-all active:scale-95 disabled:opacity-50"
            >
              Analyze Goals
            </button>
          </div>
        </aside>

        {/* Right Column: Main Tracker */}
        <div className="lg:col-span-8 flex flex-col gap-6">
          {/* Week Selector Tab Bar */}
          <div className="flex overflow-x-auto pb-4 custom-scrollbar gap-3 px-1">
            {weeks.map(w => (
              <button
                key={w.weekNumber}
                onClick={() => {
                  setActiveWeek(w.weekNumber);
                  setIsEditingNotes(false);
                }}
                className={`
                  flex-shrink-0 w-16 h-16 rounded-3xl border-2 flex flex-col items-center justify-center transition-all
                  ${activeWeek === w.weekNumber 
                    ? 'border-emerald-500 bg-emerald-100 text-emerald-800 shadow-lg shadow-emerald-100 scale-105' 
                    : 'border-sky-100 bg-white text-slate-400 hover:border-sky-200 shadow-sm'}
                `}
              >
                <span className="text-[10px] font-black uppercase tracking-tighter">Wk</span>
                <span className="text-xl font-black">{w.weekNumber}</span>
                <div className={`w-2 h-2 rounded-full mt-1 ${getStatusColor(w.status)}`}></div>
              </button>
            ))}
          </div>

          {/* Current Week Detail Form */}
          <div className="bg-white rounded-[40px] border border-sky-200 shadow-2xl shadow-sky-200/40 p-6 md:p-12">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-8 mb-12">
              <div>
                <h2 className="text-4xl font-black text-slate-900 tracking-tight">Week {activeWeek}</h2>
              </div>
              <div className="flex bg-sky-100/50 p-1.5 rounded-2xl border border-sky-200">
                {Object.values(ProjectStatus).map(s => (
                  <button
                    key={s}
                    onClick={() => handleUpdateWeek(activeWeek, 'status', s)}
                    className={`
                      px-5 py-2.5 rounded-xl text-xs font-black transition-all
                      ${currentWeekData.status === s 
                        ? `bg-white shadow-md shadow-sky-300/30 ${getStatusTextColor(s)}` 
                        : 'text-slate-500 hover:text-slate-700'}
                    `}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-10">
              {/* Project Name */}
              <div className="space-y-3">
                <label className="text-xs font-black text-emerald-800 uppercase tracking-widest px-1">Project Identifier</label>
                <input 
                  type="text"
                  placeholder="Define your specific objective for the week..."
                  value={currentWeekData.projectName}
                  onChange={(e) => handleUpdateWeek(activeWeek, 'projectName', e.target.value)}
                  className="w-full bg-emerald-50 border-2 border-emerald-200 rounded-3xl px-8 py-5 text-slate-900 font-bold placeholder:text-emerald-300 focus:border-emerald-500 focus:bg-white transition-all outline-none text-lg shadow-sm"
                />
              </div>

              {/* Grid for Hours */}
              <div className="space-y-3">
                <label className="text-xs font-black text-sky-800 uppercase tracking-widest px-1">Time Investment</label>
                <div className="relative group">
                  <input 
                    type="number"
                    step="0.5"
                    min="0"
                    value={currentWeekData.timeSpent || ''}
                    onChange={(e) => handleUpdateWeek(activeWeek, 'timeSpent', parseFloat(e.target.value) || 0)}
                    className="w-full bg-sky-50 border-2 border-sky-200 rounded-3xl pl-8 pr-16 py-5 text-slate-900 font-black text-3xl placeholder:text-sky-300 focus:border-sky-500 focus:bg-white transition-all outline-none appearance-none shadow-sm"
                  />
                  <div className="absolute right-6 top-1/2 -translate-y-1/2 text-sky-600 font-black text-sm tracking-widest pointer-events-none group-focus-within:text-sky-800">
                    HOURS
                  </div>
                </div>
              </div>

              {/* Weekly Scorecard Section */}
              <div className="bg-slate-50 border-2 border-slate-100 rounded-[32px] p-8 space-y-8">
                <div className="flex items-center gap-2">
                  <div className="w-1.5 h-6 bg-emerald-500 rounded-full"></div>
                  <h3 className="text-sm font-black text-slate-800 uppercase tracking-widest">Weekly Scorecard</h3>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                  {/* Outcome Quality */}
                  <div className="space-y-4">
                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Outcome Quality</label>
                    <div className="flex gap-2">
                      {[1, 2, 3, 4, 5].map((val) => (
                        <button
                          key={val}
                          onClick={() => handleUpdateWeek(activeWeek, 'outcomeQuality', val)}
                          className={`
                            w-12 h-12 rounded-2xl font-black text-lg transition-all
                            ${currentWeekData.outcomeQuality === val 
                              ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-200 scale-110' 
                              : 'bg-white text-slate-400 border border-slate-200 hover:border-emerald-300'}
                          `}
                        >
                          {val}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Time Saved */}
                  <div className="space-y-4">
                    <div className="flex justify-between items-center">
                      <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Efficiency Boost (Time Saved)</label>
                      <span className="text-sm font-black text-emerald-600">{currentWeekData.timeSaved}%</span>
                    </div>
                    <input 
                      type="range"
                      min="0"
                      max="100"
                      step="5"
                      value={currentWeekData.timeSaved}
                      onChange={(e) => handleUpdateWeek(activeWeek, 'timeSaved', parseInt(e.target.value))}
                      className="w-full h-2 bg-emerald-100 rounded-lg appearance-none cursor-pointer accent-emerald-500"
                    />
                  </div>

                  {/* Repeatability */}
                  <div className="space-y-4">
                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Repeatability Score</label>
                    <input 
                      type="text"
                      placeholder="e.g. Systematized / High effort"
                      value={currentWeekData.repeatability}
                      onChange={(e) => handleUpdateWeek(activeWeek, 'repeatability', e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-2xl px-5 py-3 text-slate-700 font-bold placeholder:text-slate-300 focus:border-emerald-400 outline-none transition-all shadow-sm"
                    />
                  </div>

                  {/* Use Again */}
                  <div className="space-y-4">
                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Incorporate Again?</label>
                    <div className="flex gap-3">
                      <button
                        onClick={() => handleUpdateWeek(activeWeek, 'useAgain', true)}
                        className={`
                          flex-1 py-3 rounded-2xl text-xs font-black transition-all
                          ${currentWeekData.useAgain === true 
                            ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-100' 
                            : 'bg-white text-slate-500 border border-slate-200 hover:bg-emerald-50'}
                        `}
                      >
                        YES
                      </button>
                      <button
                        onClick={() => handleUpdateWeek(activeWeek, 'useAgain', false)}
                        className={`
                          flex-1 py-3 rounded-2xl text-xs font-black transition-all
                          ${currentWeekData.useAgain === false 
                            ? 'bg-rose-500 text-white shadow-lg shadow-rose-100' 
                            : 'bg-white text-slate-500 border border-slate-200 hover:bg-rose-50'}
                        `}
                      >
                        NO
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Notes with Clickable Links */}
              <div className="space-y-3">
                <div className="flex justify-between items-center px-1">
                  <label className="text-xs font-black text-emerald-800 uppercase tracking-widest">Planner Log & Reflections</label>
                  {!isEditingNotes && (
                    <button 
                      onClick={() => setIsEditingNotes(true)}
                      className="text-[10px] font-black text-emerald-600 uppercase tracking-widest hover:text-emerald-800 underline decoration-2 underline-offset-4"
                    >
                      Click area to edit
                    </button>
                  )}
                </div>

                {isEditingNotes ? (
                  <textarea 
                    ref={notesRef}
                    rows={6}
                    placeholder="Best prompt, approach, setbacks, and creative sparks..."
                    value={currentWeekData.notes}
                    onBlur={() => setIsEditingNotes(false)}
                    onChange={(e) => handleUpdateWeek(activeWeek, 'notes', e.target.value)}
                    className="w-full bg-emerald-50 border-2 border-emerald-200 rounded-[32px] px-8 py-7 text-slate-700 font-medium leading-relaxed placeholder:text-emerald-300 focus:border-emerald-500 focus:bg-white transition-all outline-none resize-none shadow-sm"
                  />
                ) : (
                  <div 
                    onClick={() => setIsEditingNotes(true)}
                    className="w-full bg-emerald-50 border-2 border-emerald-200 rounded-[32px] px-8 py-7 text-slate-700 font-medium leading-relaxed min-h-[180px] shadow-sm cursor-text hover:bg-emerald-100 transition-colors"
                    dangerouslySetInnerHTML={{ __html: renderTextWithLinks(currentWeekData.notes) }}
                  />
                )}
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Mobile Navigation */}
      <div className="fixed bottom-8 left-1/2 -translate-x-1/2 flex items-center gap-4 px-8 py-5 bg-white rounded-full shadow-2xl border border-sky-200 md:hidden z-50">
        <button 
           onClick={() => {
             setActiveWeek(prev => Math.max(1, prev - 1));
             setIsEditingNotes(false);
           }}
           className="p-2 text-sky-600 active:scale-125 transition-transform"
        >
          <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M15 19l-7-7 7-7" /></svg>
        </button>
        <div className="text-sm font-black text-slate-900 px-6 border-x border-sky-100 uppercase tracking-tighter">
          Week {activeWeek}
        </div>
        <button 
           onClick={() => {
             setActiveWeek(prev => Math.min(TOTAL_WEEKS, prev + 1));
             setIsEditingNotes(false);
           }}
           className="p-2 text-sky-600 active:scale-125 transition-transform"
        >
          <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M9 5l7 7-7 7" /></svg>
        </button>
      </div>

      {/* Notifications */}
      {notification && (
        <div className="fixed bottom-10 right-1/2 translate-x-1/2 md:right-10 md:translate-x-0 bg-slate-900 text-white px-8 py-4 rounded-2xl shadow-2xl z-50 animate-in fade-in zoom-in slide-in-from-bottom-10 font-bold text-sm">
          {notification}
        </div>
      )}
    </div>
  );
};

export default App;