/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { 
  Trophy, 
  Flame, 
  CheckCircle2, 
  Circle, 
  Users, 
  LayoutDashboard, 
  Calendar, 
  TrendingUp, 
  Plus,
  ArrowRight,
  Target,
  Dumbbell,
  Brain,
  UserCircle2,
  Settings,
  LogOut,
  UserPlus,
  UserMinus,
  Search,
  Zap
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// --- Types ---
interface User {
  id: number;
  name: string;
  email: string;
  avatar?: string;
}

interface Habit {
  id: number;
  category: string;
  name: string;
}

interface Log {
  user_id: number;
  habit_id: number;
  date: string;
  completed: number;
}

interface DayStat {
  date: string;
  category: string;
  total: number;
  completed: number;
}

interface SocialActivity {
  date: string;
  name: string;
  user_id: number;
  completed_count: number;
}

// --- Components ---

const HabitIcon = ({ category }: { category: string }) => {
  switch (category) {
    case 'Physical': return <Dumbbell className="w-4 h-4" />;
    case 'Mental': return <Brain className="w-4 h-4" />;
    case 'Personality': return <UserCircle2 className="w-4 h-4" />;
    default: return <Target className="w-4 h-4" />;
  }
};

const SocialCalendar = ({ activity, friends, currentUser }: { activity: SocialActivity[], friends: User[], currentUser: User }) => {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  
  const daysInMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0).getDate();
  const firstDayOfMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1).getDay();
  
  const monthName = currentMonth.toLocaleString('default', { month: 'long' });
  const year = currentMonth.getFullYear();

  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);
  const blanks = Array.from({ length: firstDayOfMonth }, (_, i) => i);

  const getActivityForDay = (day: number) => {
    const dateStr = `${year}-${String(currentMonth.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    return activity.filter(a => a.date === dateStr);
  };

  const getHeatmapClass = (dayActivity: SocialActivity[]) => {
    const totalCompletions = dayActivity.reduce((acc, a) => acc + a.completed_count, 0);
    if (totalCompletions === 0) return 'bg-white';
    if (totalCompletions < 5) return 'bg-emerald-50';
    if (totalCompletions < 10) return 'bg-emerald-100';
    if (totalCompletions < 20) return 'bg-emerald-200';
    return 'bg-emerald-300';
  };

  const selectedDayActivity = selectedDay ? getActivityForDay(selectedDay) : [];

  return (
    <div className="space-y-8">
      <header className="flex items-center justify-between">
        <div>
          <p className="text-xs font-bold text-black/30 uppercase tracking-widest mb-1">Social Arena</p>
          <h2 className="text-4xl font-bold tracking-tight">Arena Calendar</h2>
        </div>
        <div className="flex items-center gap-2 bg-white p-1 rounded-xl border border-black/5">
          <button 
            onClick={() => {
              const next = new Date(currentMonth);
              next.setMonth(next.getMonth() - 1);
              setCurrentMonth(next);
              setSelectedDay(null);
            }}
            className="p-2 hover:bg-black/5 rounded-lg transition-colors"
          >
            <ArrowRight className="w-4 h-4 rotate-180" />
          </button>
          <span className="font-bold px-4 text-sm min-w-[120px] text-center">{monthName} {year}</span>
          <button 
            onClick={() => {
              const next = new Date(currentMonth);
              next.setMonth(next.getMonth() + 1);
              setCurrentMonth(next);
              setSelectedDay(null);
            }}
            className="p-2 hover:bg-black/5 rounded-lg transition-colors"
          >
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        <div className="lg:col-span-3">
          <div className="grid grid-cols-7 gap-px bg-black/5 rounded-3xl overflow-hidden border border-black/5 shadow-sm">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => (
              <div key={d} className="bg-white p-4 text-center text-[10px] font-bold text-black/30 uppercase tracking-widest">
                {d}
              </div>
            ))}
            {blanks.map(b => <div key={`blank-${b}`} className="bg-white/50 min-h-[100px]" />)}
            {days.map(day => {
              const dayActivity = getActivityForDay(day);
              const isToday = new Date().getDate() === day && new Date().getMonth() === currentMonth.getMonth() && new Date().getFullYear() === currentMonth.getFullYear();
              const isSelected = selectedDay === day;
              const hasSynergy = dayActivity.length > 1;
              
              return (
                <div 
                  key={day} 
                  onClick={() => setSelectedDay(day)}
                  className={`p-3 min-h-[100px] flex flex-col gap-2 transition-all cursor-pointer relative group ${getHeatmapClass(dayActivity)} ${isToday ? 'ring-2 ring-inset ring-black z-10' : ''} ${isSelected ? 'ring-2 ring-inset ring-emerald-500 z-10' : ''}`}
                >
                  <div className="flex items-center justify-between">
                    <span className={`text-xs font-bold ${isToday ? 'text-black' : 'text-black/20'}`}>{day}</span>
                    {hasSynergy && (
                      <Zap className="w-3 h-3 text-emerald-600 animate-pulse" />
                    )}
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {dayActivity.slice(0, 4).map(a => (
                      <div 
                        key={a.user_id} 
                        className="w-5 h-5 rounded-full bg-black text-white text-[7px] flex items-center justify-center font-bold border border-white shadow-sm"
                      >
                        {a.name[0]}
                      </div>
                    ))}
                    {dayActivity.length > 4 && (
                      <div className="w-5 h-5 rounded-full bg-black/10 text-black text-[7px] flex items-center justify-center font-bold border border-white">
                        +{dayActivity.length - 4}
                      </div>
                    )}
                  </div>
                  {dayActivity.length > 0 && (
                    <div className="mt-auto opacity-0 group-hover:opacity-100 transition-opacity">
                      <p className="text-[8px] font-bold text-black/40 uppercase tracking-tighter">
                        {dayActivity.length} Active
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="space-y-6">
          <div className="card p-6 bg-white border border-black/5 min-h-[400px]">
            {selectedDay ? (
              <div className="space-y-6">
                <header>
                  <p className="text-[10px] font-bold text-black/30 uppercase tracking-widest mb-1">Day Intel</p>
                  <div className="flex items-center justify-between">
                    <h3 className="text-2xl font-bold tracking-tight">{monthName} {selectedDay}</h3>
                    {selectedDayActivity.length > 1 && (
                      <div className="flex items-center gap-1 bg-emerald-500 text-white px-2 py-1 rounded-lg text-[10px] font-bold uppercase tracking-widest animate-bounce">
                        <Zap className="w-3 h-3" />
                        Synergy
                      </div>
                    )}
                  </div>
                </header>
                
                <div className="space-y-4">
                  {selectedDayActivity.length > 0 ? (
                    selectedDayActivity.map(a => (
                      <div key={a.user_id} className="flex items-center gap-3 p-3 rounded-xl bg-black/5">
                        <div className="w-10 h-10 bg-black text-white rounded-lg flex items-center justify-center font-bold">
                          {a.name[0]}
                        </div>
                        <div>
                          <p className="font-bold text-sm">{a.name}</p>
                          <p className="text-[10px] text-black/40 uppercase font-bold tracking-widest">
                            {a.completed_count} Habits Done
                          </p>
                        </div>
                        <div className="ml-auto">
                          {a.completed_count >= 5 ? (
                            <Trophy className="w-4 h-4 text-yellow-500" />
                          ) : (
                            <Flame className="w-4 h-4 text-orange-500" />
                          )}
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-12">
                      <div className="w-12 h-12 bg-black/5 rounded-full flex items-center justify-center mx-auto mb-4">
                        <Target className="w-6 h-6 text-black/20" />
                      </div>
                      <p className="text-sm text-black/40 font-medium italic">No activity recorded for this day.</p>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-center space-y-4 opacity-40">
                <Calendar className="w-12 h-12" />
                <p className="text-sm font-medium">Select a day to view <br/>Arena activity</p>
              </div>
            )}
          </div>

          <div className="card p-6 bg-black text-white">
            <h4 className="font-bold text-sm mb-4 uppercase tracking-widest opacity-60">Arena Legend</h4>
            <div className="space-y-3">
              <div className="flex items-center gap-3 text-xs">
                <div className="w-3 h-3 rounded-sm bg-emerald-300" />
                <span>Elite (20+ Habits)</span>
              </div>
              <div className="flex items-center gap-3 text-xs">
                <div className="w-3 h-3 rounded-sm bg-emerald-100" />
                <span>Active (5-10 Habits)</span>
              </div>
              <div className="flex items-center gap-3 text-xs">
                <div className="w-3 h-3 rounded-sm bg-white border border-white/20" />
                <span>Quiet (0 Habits)</span>
              </div>
              <div className="pt-3 border-t border-white/10 flex items-center gap-3 text-xs text-emerald-400">
                <Zap className="w-3 h-3" />
                <span className="font-bold">Synergy Active (2+ Duelists)</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [friends, setFriends] = useState<User[]>([]);
  const [habits, setHabits] = useState<Habit[]>([]);
  const [logs, setLogs] = useState<Log[]>([]);
  const [stats, setStats] = useState<Record<number, DayStat[]>>({});
  const [view, setView] = useState<'today' | 'portfolio' | 'competition' | 'social' | 'calendar'>('today');
  const [loading, setLoading] = useState(true);
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [authError, setAuthError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [socialActivity, setSocialActivity] = useState<SocialActivity[]>([]);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);

  // Fetch initial data
  useEffect(() => {
    const fetchData = async () => {
      try {
        const [usersRes, habitsRes] = await Promise.all([
          fetch('/api/users'),
          fetch('/api/habits')
        ]);
        
        const usersData = await usersRes.json();
        const habitsData = await habitsRes.json();

        setUsers(usersData);
        setHabits(habitsData);

        // Fetch stats for all users
        const statsPromises = usersData.map((u: User) => fetch(`/api/stats/${u.id}`).then(r => r.json()));
        const statsData = await Promise.all(statsPromises);
        const statsMap: Record<number, DayStat[]> = {};
        usersData.forEach((u: User, i: number) => {
          statsMap[u.id] = statsData[i];
        });
        setStats(statsMap);

        // Try to auto-login if there's a stored user
        const storedUser = localStorage.getItem('habit_duel_user');
        if (storedUser) {
          const parsed = JSON.parse(storedUser);
          const found = usersData.find((u: User) => u.id === parsed.id);
          if (found) {
            setCurrentUser(found);
            // Fetch friends for current user
            const friendsRes = await fetch(`/api/friends/${found.id}`);
            const friendsData = await friendsRes.json();
            setFriends(friendsData);

            const activityRes = await fetch(`/api/social/activity/${found.id}`);
            const activityData = await activityRes.json();
            setSocialActivity(activityData);
          }
        }
      } catch (error) {
        console.error('Error fetching data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  // Fetch logs when selectedDate changes
  useEffect(() => {
    const fetchLogs = async () => {
      const res = await fetch(`/api/logs/${selectedDate}`);
      const data = await res.json();
      setLogs(data);
    };
    fetchLogs();
  }, [selectedDate]);

  // WebSocket for real-time updates
  useEffect(() => {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = new WebSocket(`${protocol}//${window.location.host}`);

    ws.onmessage = (event) => {
      const { type, payload } = JSON.parse(event.data);
      if (type === 'LOG_UPDATE') {
        // Update social activity if it's a friend
        if (payload.completed) {
          setSocialActivity(prev => {
            const user = users.find(u => u.id === payload.user_id);
            if (!user) return prev;
            
            const existing = prev.find(a => a.date === payload.date && a.user_id === payload.user_id);
            if (existing) {
              return prev.map(a => a === existing ? { ...a, completed_count: a.completed_count + 1 } : a);
            } else {
              return [{ date: payload.date, name: user.name, user_id: user.id, completed_count: 1 }, ...prev];
            }
          });
        }

        if (payload.date === selectedDate) {
          setLogs(prev => {
            const existing = prev.findIndex(l => l.user_id === payload.user_id && l.habit_id === payload.habit_id);
            if (existing > -1) {
              const next = [...prev];
              next[existing] = { ...next[existing], completed: payload.completed ? 1 : 0 };
              return next;
            }
            return [...prev, { ...payload, completed: payload.completed ? 1 : 0 }];
          });
        }
        
        // Refresh stats for that user
        fetch(`/api/stats/${payload.user_id}`)
          .then(r => r.json())
          .then(userStats => {
            setStats(prev => ({ ...prev, [payload.user_id]: userStats }));
          });
      }
    };

    return () => ws.close();
  }, [selectedDate, users]);

  const handleToggleHabit = async (habitId: number) => {
    if (!currentUser) return;

    const currentLog = logs.find(l => l.user_id === currentUser.id && l.habit_id === habitId);
    const completed = currentLog ? !currentLog.completed : true;

    try {
      await fetch('/api/logs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: currentUser.id,
          habit_id: habitId,
          date: selectedDate,
          completed
        })
      });
      // State will be updated via WebSocket
    } catch (error) {
      console.error('Error toggling habit:', error);
    }
  };

  const handleAuth = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setAuthError('');
    const formData = new FormData(e.currentTarget);
    const email = formData.get('email') as string;
    const password = formData.get('password') as string;
    const name = formData.get('name') as string;

    try {
      const endpoint = authMode === 'login' ? '/api/login' : '/api/signup';
      const body = authMode === 'login' ? { email, password } : { name, email, password };
      
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });

      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'Authentication failed');
        return;
      }

      setCurrentUser(data);
      localStorage.setItem('habit_duel_user', JSON.stringify(data));
      
      // Fetch friends, stats, and social activity for the logged-in user
      const [friendsRes, statsRes, activityRes] = await Promise.all([
        fetch(`/api/friends/${data.id}`),
        fetch(`/api/stats/${data.id}`),
        fetch(`/api/social/activity/${data.id}`)
      ]);
      
      const friendsData = await friendsRes.json();
      const statsData = await statsRes.json();
      const activityData = await activityRes.json();
      
      setFriends(friendsData);
      setStats(prev => ({ ...prev, [data.id]: statsData }));
      setSocialActivity(activityData);
    } catch (error) {
      setAuthError('An error occurred. Please try again.');
    }
  };

  const handleAddFriend = async (friendId: number) => {
    if (!currentUser) return;
    try {
      await fetch('/api/friends', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: currentUser.id, friend_id: friendId })
      });
      const res = await fetch(`/api/friends/${currentUser.id}`);
      const data = await res.json();
      setFriends(data);
    } catch (error) {
      console.error('Error adding friend:', error);
    }
  };

  const handleRemoveFriend = async (friendId: number) => {
    if (!currentUser) return;
    try {
      await fetch('/api/friends', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: currentUser.id, friend_id: friendId })
      });
      const res = await fetch(`/api/friends/${currentUser.id}`);
      const data = await res.json();
      setFriends(data);
    } catch (error) {
      console.error('Error removing friend:', error);
    }
  };

  const calculateGlobalStreak = (userStats: DayStat[]) => {
    // Group by date
    const grouped: Record<string, { total: number, completed: number }> = {};
    userStats.forEach(s => {
      if (!grouped[s.date]) grouped[s.date] = { total: 0, completed: 0 };
      grouped[s.date].total += s.total;
      grouped[s.date].completed += s.completed;
    });
    
    const sortedDates = Object.entries(grouped).sort((a, b) => b[0].localeCompare(a[0]));
    let streak = 0;
    for (const [_, data] of sortedDates) {
      const score = (data.completed / data.total) * 100;
      if (score >= 70) streak++;
      else break;
    }
    return streak;
  };

  const calculateGlobalWeeklyAvg = (userStats: DayStat[]) => {
    const grouped: Record<string, { total: number, completed: number }> = {};
    userStats.forEach(s => {
      if (!grouped[s.date]) grouped[s.date] = { total: 0, completed: 0 };
      grouped[s.date].total += s.total;
      grouped[s.date].completed += s.completed;
    });
    
    const sortedDates = Object.entries(grouped).sort((a, b) => b[0].localeCompare(a[0])).slice(0, 7);
    if (sortedDates.length === 0) return 0;
    const totalScore = sortedDates.reduce((acc, [_, data]) => acc + (data.completed / data.total) * 100, 0);
    return Math.round(totalScore / sortedDates.length);
  };

  const userProgress = useMemo(() => {
    if (!currentUser) return 0;
    const userLogs = logs.filter(l => l.user_id === currentUser.id && l.completed);
    return Math.round((userLogs.length / habits.length) * 100);
  }, [currentUser, logs, habits]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f5f5f5]">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-black/10 border-t-black rounded-full animate-spin" />
          <p className="text-sm font-medium text-black/40 uppercase tracking-widest">Loading Duel</p>
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-[#f5f5f5]">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="card max-w-md w-full p-8 text-center"
        >
          <div className="w-16 h-16 bg-black text-white rounded-2xl flex items-center justify-center mx-auto mb-6">
            <Trophy className="w-8 h-8" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight mb-2">Habit Duel</h1>
          <p className="text-black/50 mb-8">
            {authMode === 'login' ? 'Welcome back, duelist.' : 'Join the arena and start competing.'}
          </p>
          
          <form onSubmit={handleAuth} className="space-y-4">
            {authMode === 'signup' && (
              <input 
                name="name"
                placeholder="Full Name"
                className="w-full px-4 py-3 rounded-xl border border-black/10 focus:outline-none focus:ring-2 focus:ring-black/5 transition-all"
                required
              />
            )}
            <input 
              name="email"
              type="email"
              placeholder="Email Address"
              className="w-full px-4 py-3 rounded-xl border border-black/10 focus:outline-none focus:ring-2 focus:ring-black/5 transition-all"
              required
            />
            <input 
              name="password"
              type="password"
              placeholder="Password"
              className="w-full px-4 py-3 rounded-xl border border-black/10 focus:outline-none focus:ring-2 focus:ring-black/5 transition-all"
              required
            />
            
            {authError && (
              <p className="text-sm text-red-500 font-medium">{authError}</p>
            )}

            <button type="submit" className="btn-primary w-full py-3 flex items-center justify-center gap-2">
              {authMode === 'login' ? 'Login' : 'Create Account'} <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="mt-6 pt-6 border-t border-black/5">
            <p className="text-sm text-black/40">
              {authMode === 'login' ? "Don't have an account?" : "Already have an account?"}
              <button 
                onClick={() => {
                  setAuthMode(authMode === 'login' ? 'signup' : 'login');
                  setAuthError('');
                }}
                className="ml-2 font-bold text-black hover:underline"
              >
                {authMode === 'login' ? 'Sign Up' : 'Login'}
              </button>
            </p>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f5f5f5] pb-24 lg:pb-0 lg:pl-64">
      {/* Sidebar - Desktop */}
      <aside className="hidden lg:flex fixed left-0 top-0 bottom-0 w-64 bg-white border-r border-black/5 flex-col p-6 overflow-y-auto">
        <div className="flex items-center gap-3 mb-12">
          <div className="w-10 h-10 bg-black text-white rounded-xl flex items-center justify-center">
            <Trophy className="w-5 h-5" />
          </div>
          <span className="font-bold text-xl tracking-tight">Habit Duel</span>
        </div>

        <nav className="space-y-1 flex-1">
          <p className="text-[10px] font-bold text-black/30 uppercase tracking-widest px-4 mb-2">Daily</p>
          <button 
            onClick={() => setView('today')}
            className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl transition-all ${view === 'today' ? 'bg-black text-white' : 'hover:bg-black/5 text-black/60'}`}
          >
            <CheckCircle2 className="w-4 h-4" />
            <span className="font-medium text-sm">Today's Habits</span>
          </button>
          <button 
            onClick={() => setView('calendar')}
            className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl transition-all ${view === 'calendar' ? 'bg-black text-white' : 'hover:bg-black/5 text-black/60'}`}
          >
            <Calendar className="w-4 h-4" />
            <span className="font-medium text-sm">Arena Calendar</span>
          </button>
          
          <p className="text-[10px] font-bold text-black/30 uppercase tracking-widest px-4 mt-6 mb-2">Performance</p>
          <button 
            onClick={() => setView('portfolio')}
            className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl transition-all ${view === 'portfolio' ? 'bg-black text-white' : 'hover:bg-black/5 text-black/60'}`}
          >
            <LayoutDashboard className="w-4 h-4" />
            <span className="font-medium text-sm">My Portfolio</span>
          </button>

          <p className="text-[10px] font-bold text-black/30 uppercase tracking-widest px-4 mt-6 mb-2">Social</p>
          <button 
            onClick={() => setView('social')}
            className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl transition-all ${view === 'social' ? 'bg-black text-white' : 'hover:bg-black/5 text-black/60'}`}
          >
            <UserPlus className="w-4 h-4" />
            <span className="font-medium text-sm">Find Friends</span>
          </button>
          <button 
            onClick={() => setView('competition')}
            className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl transition-all ${view === 'competition' ? 'bg-black text-white' : 'hover:bg-black/5 text-black/60'}`}
          >
            <Users className="w-4 h-4" />
            <span className="font-medium text-sm">Leaderboard</span>
          </button>
        </nav>

        <div className="mt-auto pt-6 border-t border-black/5">
          <div className="flex items-center gap-3 p-2">
            <div className="w-10 h-10 bg-black/5 rounded-full flex items-center justify-center font-bold">
              {currentUser.name[0]}
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-semibold truncate text-sm">{currentUser.name}</p>
              <p className="text-[10px] text-black/40">Active Duelist</p>
            </div>
            <button 
              onClick={() => {
                setCurrentUser(null);
                setFriends([]);
                localStorage.removeItem('habit_duel_user');
              }}
              className="p-2 hover:bg-red-50 text-red-500 rounded-lg transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Nav */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-black/5 px-4 py-3 flex justify-around items-center z-50 overflow-x-auto">
        <button onClick={() => setView('today')} className={`p-2 rounded-xl ${view === 'today' ? 'bg-black text-white' : 'text-black/40'}`}>
          <CheckCircle2 className="w-5 h-5" />
        </button>
        <button onClick={() => setView('calendar')} className={`p-2 rounded-xl ${view === 'calendar' ? 'bg-black text-white' : 'text-black/40'}`}>
          <Calendar className="w-5 h-5" />
        </button>
        <button onClick={() => setView('portfolio')} className={`p-2 rounded-xl ${view === 'portfolio' ? 'bg-black text-white' : 'text-black/40'}`}>
          <LayoutDashboard className="w-5 h-5" />
        </button>
        <button onClick={() => setView('social')} className={`p-2 rounded-xl ${view === 'social' ? 'bg-black text-white' : 'text-black/40'}`}>
          <UserPlus className="w-5 h-5" />
        </button>
        <button onClick={() => setView('competition')} className={`p-2 rounded-xl ${view === 'competition' ? 'bg-black text-white' : 'text-black/40'}`}>
          <Users className="w-5 h-5" />
        </button>
      </nav>

      {/* Main Content */}
      <main className="p-6 lg:p-12 max-w-5xl mx-auto">
        <AnimatePresence mode="wait">
          {view === 'today' && (
            <motion.div 
              key="today"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-8"
            >
              <header className="flex flex-col lg:flex-row lg:items-center justify-between gap-8">
                <div className="flex-1">
                  <p className="text-xs font-bold text-black/30 uppercase tracking-widest mb-1">Daily Grind</p>
                  <h2 className="text-4xl font-bold tracking-tight">
                    {selectedDate === new Date().toISOString().split('T')[0] ? "Today's Habits" : "Past Habits"}
                  </h2>
                </div>

                <div className="flex items-center justify-center">
                  <div className="flex items-center gap-3 bg-white p-1.5 rounded-xl border border-black/5 shadow-sm">
                    <button 
                      onClick={() => {
                        const d = new Date(selectedDate);
                        d.setDate(d.getDate() - 1);
                        setSelectedDate(d.toISOString().split('T')[0]);
                      }}
                      className="p-2.5 hover:bg-black/5 rounded-lg transition-colors"
                    >
                      <ArrowRight className="w-4 h-4 rotate-180" />
                    </button>
                    
                    <div className="px-4">
                      <input 
                        type="date" 
                        value={selectedDate}
                        onChange={(e) => setSelectedDate(e.target.value)}
                        onClick={(e) => {
                          try {
                            e.currentTarget.showPicker();
                          } catch (err) {
                            console.error("showPicker not supported", err);
                          }
                        }}
                        onKeyDown={(e) => e.preventDefault()}
                        className="text-sm font-mono font-bold bg-transparent border-none focus:ring-0 cursor-pointer text-center w-32 p-0"
                      />
                    </div>

                    <button 
                      onClick={() => {
                        const d = new Date(selectedDate);
                        d.setDate(d.getDate() + 1);
                        setSelectedDate(d.toISOString().split('T')[0]);
                      }}
                      className="p-2.5 hover:bg-black/5 rounded-lg transition-colors"
                    >
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="flex-1 flex justify-end items-center gap-12">
                  <div className="text-left">
                    <p className="text-[10px] font-bold text-black/30 uppercase tracking-widest mb-1">Progress</p>
                    <p className="text-2xl font-mono font-bold">{userProgress}%</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] font-bold text-black/30 uppercase tracking-widest mb-1">Score</p>
                    <p className="text-2xl font-mono font-bold">
                      {logs.filter(l => l.user_id === currentUser.id && l.completed).length}/{habits.length}
                    </p>
                  </div>
                </div>
              </header>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {['Physical', 'Mental', 'Personality'].map(category => (
                  <div key={category} className="space-y-4">
                    <h3 className="font-bold text-black/30 uppercase tracking-widest text-[10px] px-2">{category}</h3>
                    <div className="space-y-2">
                      {habits.filter(h => h.category === category).map(habit => {
                        const isCompleted = logs.find(l => l.user_id === currentUser.id && l.habit_id === habit.id)?.completed === 1;
                        return (
                          <button 
                            key={habit.id}
                            onClick={() => handleToggleHabit(habit.id)}
                            className={`w-full flex items-center gap-4 p-4 rounded-2xl border transition-all text-left ${
                              isCompleted 
                                ? 'bg-black border-black text-white shadow-lg shadow-black/10' 
                                : 'bg-white border-black/5 hover:border-black/20'
                            }`}
                          >
                            <div className={`habit-checkbox ${isCompleted ? 'checked' : ''}`}>
                              {isCompleted && <CheckCircle2 className="w-4 h-4 text-white" />}
                            </div>
                            <span className="font-medium flex-1">{habit.name}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
              <div className="pt-8 flex justify-center">
                <button 
                  onClick={() => setView('portfolio')}
                  className="btn-primary px-12 py-4 text-lg flex items-center gap-3 shadow-xl shadow-black/20"
                >
                  Submit Daily Progress <ArrowRight className="w-5 h-5" />
                </button>
              </div>
            </motion.div>
          )}

          {view === 'calendar' && (
            <motion.div 
              key="calendar"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
            >
              <SocialCalendar activity={socialActivity} friends={friends} currentUser={currentUser} />
            </motion.div>
          )}

          {view === 'portfolio' && (
            <motion.div 
              key="portfolio"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-12"
            >
              <header>
                <p className="text-xs font-bold text-black/30 uppercase tracking-widest mb-1">Personal Growth</p>
                <h2 className="text-4xl font-bold tracking-tight">My Portfolio</h2>
              </header>

              {/* My Stats Summary */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="card p-6 flex flex-col items-center text-center gap-2">
                  <Flame className="w-8 h-8 text-orange-500 mb-2" />
                  <p className="text-xs font-bold text-black/30 uppercase tracking-widest">Current Streak</p>
                  <p className="text-4xl font-bold">{calculateGlobalStreak(stats[currentUser.id] || [])} Days</p>
                </div>
                <div className="card p-6 flex flex-col items-center text-center gap-2">
                  <TrendingUp className="w-8 h-8 text-blue-500 mb-2" />
                  <p className="text-xs font-bold text-black/30 uppercase tracking-widest">Weekly Average</p>
                  <p className="text-4xl font-bold">{calculateGlobalWeeklyAvg(stats[currentUser.id] || [])}%</p>
                </div>
                <div className="card p-6 flex flex-col items-center text-center gap-2">
                  <Target className="w-8 h-8 text-emerald-500 mb-2" />
                  <p className="text-xs font-bold text-black/30 uppercase tracking-widest">Today's Score</p>
                  <p className="text-4xl font-bold">{userProgress}%</p>
                </div>
              </div>

              {/* Category Breakdown */}
              <div className="space-y-6">
                <h3 className="text-xl font-bold px-2">Category Breakdown</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {['Physical', 'Mental', 'Personality'].map(cat => {
                    const catStats = (stats[currentUser.id] || []).filter(s => s.category === cat);
                    const last7 = catStats.slice(0, 7);
                    const avg = last7.length > 0 
                      ? Math.round(last7.reduce((acc, curr) => acc + (curr.completed / curr.total) * 100, 0) / last7.length)
                      : 0;
                    
                    return (
                      <div key={cat} className="card p-6">
                        <div className="flex items-center gap-3 mb-4">
                          <div className="w-10 h-10 bg-black/5 rounded-xl flex items-center justify-center">
                            <HabitIcon category={cat} />
                          </div>
                          <div>
                            <p className="font-bold">{cat}</p>
                            <p className="text-xs text-black/40">7-Day Avg: {avg}%</p>
                          </div>
                        </div>
                        <div className="h-2 bg-black/5 rounded-full overflow-hidden">
                          <motion.div 
                            initial={{ width: 0 }}
                            animate={{ width: `${avg}%` }}
                            className="h-full bg-black"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Friends Comparison */}
              <div className="space-y-6">
                <div className="flex items-center justify-between px-2">
                  <h3 className="text-xl font-bold">Friends' Status</h3>
                  <button onClick={() => setView('social')} className="text-xs font-bold text-black/40 hover:text-black uppercase tracking-widest flex items-center gap-1">
                    Add Friends <Plus className="w-3 h-3" />
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {friends.slice(0, 4).map(u => {
                    const uStreak = calculateGlobalStreak(stats[u.id] || []);
                    const uAvg = calculateGlobalWeeklyAvg(stats[u.id] || []);
                    const uTodayScore = Math.round(((logs.filter(l => l.user_id === u.id && l.completed).length) / habits.length) * 100);
                    
                    return (
                      <div key={u.id} className="card p-5 flex items-center gap-4">
                        <div className="w-12 h-12 bg-black/5 rounded-full flex items-center justify-center font-bold text-xl">
                          {u.name[0]}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-bold truncate">{u.name}</p>
                          <div className="flex gap-3 mt-1">
                            <span className="text-[10px] font-bold text-black/30 uppercase tracking-tighter flex items-center gap-0.5">
                              <Flame className="w-2.5 h-2.5 text-orange-500" /> {uStreak}d
                            </span>
                            <span className="text-[10px] font-bold text-black/30 uppercase tracking-tighter flex items-center gap-0.5">
                              <TrendingUp className="w-2.5 h-2.5 text-blue-500" /> {uAvg}%
                            </span>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-[10px] font-bold text-black/30 uppercase tracking-widest">Today</p>
                          <p className="text-xl font-mono font-bold">{uTodayScore}%</p>
                        </div>
                      </div>
                    );
                  })}
                  {friends.length === 0 && (
                    <div className="col-span-full card p-8 text-center text-black/30">
                      No friends added yet. Go to "Find Friends" to add your crew!
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          )}

          {view === 'social' && (
            <motion.div 
              key="social"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-8"
            >
              <header>
                <p className="text-xs font-bold text-black/30 uppercase tracking-widest mb-1">Community</p>
                <h2 className="text-4xl font-bold tracking-tight">Find Friends</h2>
              </header>

              <div className="relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-black/20" />
                <input 
                  type="text"
                  placeholder="Search duelists..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-12 pr-4 py-4 rounded-2xl border border-black/5 focus:outline-none focus:ring-2 focus:ring-black/5 transition-all bg-white"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {users
                  .filter(u => u.id !== currentUser.id && u.name.toLowerCase().includes(searchQuery.toLowerCase()))
                  .map(u => {
                    const isFriend = friends.some(f => f.id === u.id);
                    const uStreak = calculateGlobalStreak(stats[u.id] || []);
                    return (
                      <div key={u.id} className="card p-6 flex items-center gap-4">
                        <div className="w-12 h-12 bg-black/5 rounded-full flex items-center justify-center font-bold text-xl">
                          {u.name[0]}
                        </div>
                        <div className="flex-1">
                          <p className="font-bold">{u.name}</p>
                          <p className="text-xs text-black/40">{uStreak} day streak</p>
                        </div>
                        <button 
                          onClick={() => isFriend ? handleRemoveFriend(u.id) : handleAddFriend(u.id)}
                          className={`p-3 rounded-xl transition-all ${isFriend ? 'bg-red-50 text-red-500 hover:bg-red-100' : 'bg-black text-white hover:bg-black/80'}`}
                        >
                          {isFriend ? <UserMinus className="w-5 h-5" /> : <UserPlus className="w-5 h-5" />}
                        </button>
                      </div>
                    );
                  })}
              </div>
            </motion.div>
          )}

          {view === 'competition' && (
            <motion.div 
              key="competition"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-8"
            >
              <header className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold text-black/30 uppercase tracking-widest mb-1">The Arena</p>
                  <h2 className="text-4xl font-bold tracking-tight">Leaderboard</h2>
                </div>
                <button 
                  onClick={() => {
                    setCurrentUser(null);
                    setFriends([]);
                    localStorage.removeItem('habit_duel_user');
                  }}
                  className="p-3 bg-red-50 text-red-500 rounded-xl hover:bg-red-100 transition-colors flex items-center gap-2 font-bold text-sm"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Logout</span>
                </button>
              </header>

              <div className="grid grid-cols-1 gap-4">
                {users
                  .map(u => ({
                    ...u,
                    streak: calculateGlobalStreak(stats[u.id] || []),
                    weeklyAvg: calculateGlobalWeeklyAvg(stats[u.id] || []),
                    todayScore: Math.round(((logs.filter(l => l.user_id === u.id && l.completed).length) / habits.length) * 100)
                  }))
                  .sort((a, b) => b.weeklyAvg - a.weeklyAvg || b.streak - a.streak)
                  .map((u, idx) => (
                    <div key={u.id} className={`card p-6 flex items-center gap-6 ${u.id === currentUser.id ? 'border-black ring-2 ring-black/5' : ''}`}>
                      <div className="w-10 h-10 flex items-center justify-center font-mono text-2xl font-bold text-black/20">
                        {idx + 1}
                      </div>
                      <div className="w-12 h-12 bg-black/5 rounded-full flex items-center justify-center font-bold text-xl">
                        {u.name[0]}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <h3 className="font-bold text-lg">{u.name}</h3>
                          {idx === 0 && <Trophy className="w-4 h-4 text-yellow-500" />}
                          {u.id === currentUser.id && <span className="text-[10px] bg-black text-white px-1.5 py-0.5 rounded uppercase font-bold tracking-tighter">You</span>}
                        </div>
                        <div className="flex gap-4 mt-1">
                          <div className="flex items-center gap-1 text-xs text-black/40">
                            <Flame className="w-3 h-3 text-orange-500" />
                            <span>{u.streak} day streak</span>
                          </div>
                          <div className="flex items-center gap-1 text-xs text-black/40">
                            <TrendingUp className="w-3 h-3 text-blue-500" />
                            <span>{u.weeklyAvg}% avg</span>
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-xs font-bold text-black/30 uppercase tracking-widest">Today</p>
                        <p className={`text-2xl font-mono font-bold ${u.todayScore >= 70 ? 'text-black' : 'text-black/40'}`}>{u.todayScore}%</p>
                      </div>
                    </div>
                  ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}

