/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useState } from 'react';
import type { LucideIcon } from 'lucide-react';
import {
  AlertTriangle,
  ArrowRight,
  Brain,
  Calendar,
  Check,
  CheckCircle2,
  Dumbbell,
  Flame,
  LayoutDashboard,
  LogOut,
  Plus,
  Search,
  Sparkles,
  Target,
  TrendingUp,
  Trophy,
  UserCircle2,
  UserPlus,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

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
  habit_name?: string;
  category?: string;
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

interface SocialDayStatus {
  date: string;
  total_people: number;
  completed_people: number;
  missed_people: number;
  completed_users: Array<{ id: number; name: string }>;
  missed_users: Array<{ id: number; name: string }>;
  everyone_completed: boolean;
  anyone_missed: boolean;
}

type ViewKey = 'today' | 'portfolio' | 'competition' | 'social' | 'calendar';

const CATEGORIES = ['Physical', 'Mental', 'Personality'];

const NAV_SECTIONS: Array<{ label: string; items: Array<{ key: ViewKey; label: string; icon: LucideIcon }> }> = [
  {
    label: 'Daily',
    items: [
      { key: 'today', label: "Today's Habits", icon: CheckCircle2 },
      { key: 'calendar', label: 'Arena Calendar', icon: Calendar },
    ],
  },
  {
    label: 'Performance',
    items: [{ key: 'portfolio', label: 'My Portfolio', icon: LayoutDashboard }],
  },
  {
    label: 'Social',
    items: [
      { key: 'social', label: 'Find Friends', icon: UserPlus },
      { key: 'competition', label: 'Leaderboard', icon: Users },
    ],
  },
];

const MOBILE_NAV: Array<{ key: ViewKey; label: string; icon: LucideIcon }> = [
  { key: 'today', label: 'Today', icon: CheckCircle2 },
  { key: 'calendar', label: 'Calendar', icon: Calendar },
  { key: 'portfolio', label: 'Stats', icon: LayoutDashboard },
  { key: 'social', label: 'Friends', icon: UserPlus },
  { key: 'competition', label: 'Arena', icon: Users },
];

const getInitial = (name: string) => name.trim().charAt(0).toUpperCase();

const toISODate = (date: Date) => date.toISOString().split('T')[0];

const HabitIcon = ({ category }: { category: string }) => {
  if (category === 'Physical') return <Dumbbell className="h-4 w-4" />;
  if (category === 'Mental') return <Brain className="h-4 w-4" />;
  if (category === 'Personality') return <UserCircle2 className="h-4 w-4" />;
  return <Target className="h-4 w-4" />;
};

const getHeatLevel = (totalCompletions: number) => {
  if (totalCompletions === 0) return 0;
  if (totalCompletions < 5) return 1;
  if (totalCompletions < 10) return 2;
  if (totalCompletions < 20) return 3;
  return 4;
};

const SocialCalendar = ({
  activity,
  friends,
  currentUser,
  habits,
  selectedDate,
  onSelectedDateChange,
  dayStatuses,
}: {
  activity: SocialActivity[];
  friends: User[];
  currentUser: User;
  habits: Habit[];
  selectedDate: string;
  onSelectedDateChange: (date: string) => void;
  dayStatuses: Record<string, SocialDayStatus>;
}) => {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  const [selectedUserLogs, setSelectedUserLogs] = useState<Log[]>([]);
  const [recordsLoading, setRecordsLoading] = useState(false);
  const [activeHabitAction, setActiveHabitAction] = useState<number | null>(null);
  const [isEditingRecord, setIsEditingRecord] = useState(false);

  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();
  const monthName = currentMonth.toLocaleString('default', { month: 'long' });
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDay = new Date(year, month, 1).getDay();

  const days = Array.from({ length: daysInMonth }, (_, index) => index + 1);
  const blanks = Array.from({ length: firstDay }, (_, index) => index);

  const getActivityForDay = (day: number) => {
    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    return activity.filter((entry) => entry.date === dateStr);
  };

  const selectedDateKey = selectedDay
    ? `${year}-${String(month + 1).padStart(2, '0')}-${String(selectedDay).padStart(2, '0')}`
    : null;

  const fetchSelectedUserLogs = async (date: string) => {
    setRecordsLoading(true);
    try {
      const response = await fetch(`/api/logs/${date}`);
      const data = (await response.json()) as Log[];
      setSelectedUserLogs(data.filter((entry) => entry.user_id === currentUser.id));
    } catch (error) {
      console.error('Error fetching logs for calendar day:', error);
      setSelectedUserLogs([]);
    } finally {
      setRecordsLoading(false);
    }
  };

  useEffect(() => {
    if (!selectedDateKey) {
      setSelectedUserLogs([]);
      setIsEditingRecord(false);
      return;
    }
    fetchSelectedUserLogs(selectedDateKey);
    setIsEditingRecord(false);
  }, [selectedDateKey, currentUser.id]);

  const handleEditHabitToggle = async (habitId: number) => {
    if (!selectedDateKey) return;
    const existing = selectedUserLogs.find((entry) => entry.habit_id === habitId);
    const nextCompleted = existing ? !Boolean(existing.completed) : true;

    setActiveHabitAction(habitId);
    try {
      await fetch('/api/logs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: currentUser.id,
          habit_id: habitId,
          date: selectedDateKey,
          completed: nextCompleted,
        }),
      });
      await fetchSelectedUserLogs(selectedDateKey);
    } catch (error) {
      console.error('Error updating log from calendar:', error);
    } finally {
      setActiveHabitAction(null);
    }
  };

  const isHabitCompletedForDate = (habitId: number) =>
    selectedUserLogs.find((entry) => entry.habit_id === habitId)?.completed === 1;

  const selectedDayActivity = selectedDay ? getActivityForDay(selectedDay) : [];
  const selectedDayStatus = selectedDateKey ? dayStatuses[selectedDateKey] : undefined;

  useEffect(() => {
    if (!selectedDate) return;
    const [yearPart, monthPart, dayPart] = selectedDate.split('-').map(Number);
    if (yearPart === year && monthPart === month + 1) {
      setSelectedDay(dayPart);
    }
  }, [selectedDate, year, month]);

  return (
    <section className="space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="section-kicker">Social Arena</p>
          <h2 className="section-title">Arena Calendar</h2>
        </div>
        <div className="surface-soft flex items-center gap-2 p-1.5">
          <button
            onClick={() => {
              const nextMonth = new Date(currentMonth);
              nextMonth.setMonth(nextMonth.getMonth() - 1);
              setCurrentMonth(nextMonth);
              setSelectedDay(null);
            }}
            className="icon-btn h-9 w-9"
            aria-label="Previous month"
          >
            <ArrowRight className="h-4 w-4 rotate-180" />
          </button>
          <p className="px-3 text-sm font-semibold">{monthName} {year}</p>
          <button
            onClick={() => {
              const nextMonth = new Date(currentMonth);
              nextMonth.setMonth(nextMonth.getMonth() + 1);
              setCurrentMonth(nextMonth);
              setSelectedDay(null);
            }}
            className="icon-btn h-9 w-9"
            aria-label="Next month"
          >
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </header>

      <div className="grid gap-5 lg:grid-cols-[1.75fr_1fr]">
        <div className="surface-card p-4 sm:p-5">
          <div className="mb-3 grid grid-cols-7 gap-2">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
              <p key={day} className="text-center text-[0.62rem] font-bold uppercase tracking-[0.17em] text-[var(--muted)]">
                {day}
              </p>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-2">
            {blanks.map((blank) => (
              <div key={`blank-${blank}`} className="calendar-tile calendar-heat-0 opacity-40" />
            ))}
            {days.map((day) => {
              const dateKey = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
              const dayActivity = getActivityForDay(day);
              const dayStatus = dayStatuses[dateKey];
              const completedUsers = dayStatus?.completed_users ?? [];
              const missedUsers = dayStatus?.missed_users ?? [];
              const progressUsersRaw = [
                ...completedUsers.map((entry) => ({ ...entry, status: 'completed' as const })),
                ...missedUsers.map((entry) => ({ ...entry, status: 'pending' as const })),
              ];
              const progressUsers = [
                ...progressUsersRaw.filter((entry) => entry.id === currentUser.id),
                ...progressUsersRaw.filter((entry) => entry.id !== currentUser.id),
              ];
              const activityTotal = dayActivity.reduce((sum, entry) => sum + entry.completed_count, 0);
              const heatLevel = getHeatLevel(activityTotal);
              const isSelected = day === selectedDay;
              const isToday =
                day === new Date().getDate() &&
                month === new Date().getMonth() &&
                year === new Date().getFullYear();

              return (
                <button
                  key={day}
                  onClick={() => {
                    setSelectedDay(day);
                    onSelectedDateChange(dateKey);
                  }}
                  className={`calendar-tile calendar-heat-${heatLevel} ${isSelected ? 'is-selected' : ''} ${
                    dayStatus?.everyone_completed ? 'ring-1 ring-emerald-500/35' : ''
                  } ${dayStatus?.anyone_missed ? 'ring-1 ring-orange-500/35' : ''}`}
                >
                  <div className="mb-2 flex items-center justify-between">
                    <span className={`text-xs font-bold ${isToday ? 'text-[var(--accent-strong)]' : 'text-[var(--muted)]'}`}>{day}</span>
                    {dayStatus?.everyone_completed ? (
                      <Sparkles className="h-3.5 w-3.5 text-emerald-600" />
                    ) : dayStatus?.anyone_missed ? (
                      <AlertTriangle className="h-3.5 w-3.5 text-orange-500" />
                    ) : dayActivity.length > 1 ? (
                      <Zap className="h-3.5 w-3.5 text-[var(--accent)]" />
                    ) : null}
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {progressUsers.slice(0, 4).map((entry) => (
                      <span
                        key={entry.id}
                        className={`inline-flex h-5 w-5 items-center justify-center rounded-full text-[9px] font-semibold text-white ${
                          entry.status === 'completed' ? 'bg-emerald-500' : 'bg-red-500'
                        }`}
                      >
                        {getInitial(entry.name)}
                      </span>
                    ))}
                    {progressUsers.length > 4 && (
                      <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-black/10 text-[9px] font-bold text-[var(--ink)]">
                        +{progressUsers.length - 4}
                      </span>
                    )}
                  </div>
                  {dayStatus && (
                    <p className="mt-1 text-[0.58rem] font-semibold uppercase tracking-[0.1em] text-[var(--muted)]">
                      {dayStatus.completed_people}/{dayStatus.total_people}
                    </p>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-4">
          <div className="surface-card min-h-[365px] p-5">
            {selectedDay ? (
              <div className="space-y-4">
                <div>
                  <p className="section-kicker">Day Intel</p>
                  <h3 className="text-2xl font-bold tracking-tight">{monthName} {selectedDay}</h3>
                </div>

                {selectedDayActivity.length === 0 && (
                  <div className="surface-soft flex min-h-[210px] flex-col items-center justify-center gap-3 p-6 text-center">
                    <Target className="h-6 w-6 text-[var(--muted)]" />
                    <p className="text-sm text-[var(--muted)]">No activity recorded for this day.</p>
                  </div>
                )}

                {selectedDayActivity.length > 0 && (
                  <div className="space-y-2">
                    {selectedDayActivity.map((entry) => (
                      <div key={entry.user_id} className="surface-soft flex items-center gap-3 p-3">
                        <div className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[var(--ink)] text-sm font-semibold text-white">
                          {getInitial(entry.name)}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold">{entry.name}</p>
                          <p className="text-[0.68rem] uppercase tracking-[0.13em] text-[var(--muted)]">
                            {entry.completed_count} habits done
                          </p>
                        </div>
                        {entry.completed_count >= 5 ? (
                          <Trophy className="h-4 w-4 text-[var(--warning)]" />
                        ) : (
                          <Flame className="h-4 w-4 text-[var(--warning)]" />
                        )}
                      </div>
                    ))}
                  </div>
                )}

                <div className="border-t border-[var(--line)] pt-3">
                  <p className="section-kicker">My Records</p>

                  {selectedDayStatus && (
                    <div className="mt-3">
                      {selectedDayStatus.everyone_completed ? (
                        <div className="surface-soft flex items-center gap-2 border border-emerald-500/20 bg-emerald-50/60 p-2.5">
                          <Sparkles className="h-4 w-4 text-emerald-600" />
                          <p className="text-xs font-semibold text-emerald-800">
                            Full sweep: everyone in your list completed progress.
                          </p>
                        </div>
                      ) : selectedDayStatus.anyone_missed ? (
                        <div className="surface-soft flex items-center gap-2 border border-orange-500/20 bg-orange-50/70 p-2.5">
                          <AlertTriangle className="h-4 w-4 text-orange-600" />
                          <p className="text-xs font-semibold text-orange-800">
                            {selectedDayStatus.missed_people} of {selectedDayStatus.total_people} missed progress.
                          </p>
                        </div>
                      ) : null}
                    </div>
                  )}

                  {recordsLoading && (
                    <p className="mt-2 text-sm text-[var(--muted)]">Loading records...</p>
                  )}

                  {!recordsLoading && selectedDateKey && (
                    <div className="mt-3 space-y-3">
                      <div className="surface-soft flex items-center gap-3 p-3">
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold">{selectedDateKey}</p>
                          <p className="text-[0.66rem] uppercase tracking-[0.12em] text-[var(--muted)]">
                            {selectedUserLogs.filter((entry) => entry.completed).length}/{habits.length} completed
                          </p>
                        </div>
                        <button
                          onClick={() => setIsEditingRecord((previous) => !previous)}
                          className="action-secondary h-8 px-3 text-[0.7rem]"
                        >
                          {isEditingRecord ? 'Close' : 'Edit'}
                        </button>
                      </div>

                      {isEditingRecord && (
                        <div className="space-y-3">
                          {CATEGORIES.map((category) => (
                            <div key={category} className="space-y-2">
                              <p className="text-[0.64rem] font-bold uppercase tracking-[0.15em] text-[var(--muted)]">
                                {category}
                              </p>
                              <div className="space-y-2">
                                {habits
                                  .filter((habit) => habit.category === category)
                                  .map((habit) => {
                                    const isCompleted = isHabitCompletedForDate(habit.id);
                                    return (
                                      <button
                                        key={habit.id}
                                        onClick={() => handleEditHabitToggle(habit.id)}
                                        disabled={activeHabitAction === habit.id}
                                        className={`habit-row ${isCompleted ? 'is-done' : ''}`}
                                      >
                                        <span className="habit-check">
                                          <CheckCircle2 className="h-3.5 w-3.5" />
                                        </span>
                                        <span className="flex-1 text-sm font-semibold">{habit.name}</span>
                                      </button>
                                    );
                                  })}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="flex min-h-[290px] flex-col items-center justify-center gap-3 text-center text-[var(--muted)]">
                <Calendar className="h-10 w-10" />
                <p className="text-sm font-medium">Select a day to inspect arena activity</p>
              </div>
            )}
          </div>

          <div className="surface-card p-5">
            <p className="section-kicker">Arena Pulse</p>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <div className="surface-soft p-3">
                <p className="text-[0.66rem] uppercase tracking-[0.15em] text-[var(--muted)]">Duelists</p>
                <p className="metric-value mt-1 text-lg">{friends.length + 1}</p>
              </div>
              <div className="surface-soft p-3">
                <p className="text-[0.66rem] uppercase tracking-[0.15em] text-[var(--muted)]">Your Alias</p>
                <p className="mt-1 truncate text-sm font-semibold">{currentUser.name}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [friends, setFriends] = useState<User[]>([]);
  const [habits, setHabits] = useState<Habit[]>([]);
  const [logs, setLogs] = useState<Log[]>([]);
  const [stats, setStats] = useState<Record<number, DayStat[]>>({});
  const [view, setView] = useState<ViewKey>('today');
  const [loading, setLoading] = useState(true);
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [authError, setAuthError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [socialActivity, setSocialActivity] = useState<SocialActivity[]>([]);
  const [socialDayStatuses, setSocialDayStatuses] = useState<Record<string, SocialDayStatus>>({});
  const [selectedDate, setSelectedDate] = useState(toISODate(new Date()));
  const [mobileCategory, setMobileCategory] = useState<string>(CATEGORIES[0]);

  const fetchSocialDayStatuses = async (userId: number) => {
    try {
      const response = await fetch(`/api/social/day-status/${userId}`);
      const data = (await response.json()) as SocialDayStatus[];
      const asMap = data.reduce<Record<string, SocialDayStatus>>((accumulator, item) => {
        accumulator[item.date] = item;
        return accumulator;
      }, {});
      setSocialDayStatuses(asMap);
    } catch (error) {
      console.error('Error fetching social day statuses:', error);
      setSocialDayStatuses({});
    }
  };

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [usersRes, habitsRes] = await Promise.all([fetch('/api/users'), fetch('/api/habits')]);
        const usersData = await usersRes.json();
        const habitsData = await habitsRes.json();

        setUsers(usersData);
        setHabits(habitsData);

        const statsPromises = usersData.map((user: User) => fetch(`/api/stats/${user.id}`).then((res) => res.json()));
        const statsData = await Promise.all(statsPromises);
        const statsMap: Record<number, DayStat[]> = {};
        usersData.forEach((user: User, index: number) => {
          statsMap[user.id] = statsData[index];
        });
        setStats(statsMap);

        const storedUser = localStorage.getItem('habit_duel_user');
        if (storedUser) {
          const parsed = JSON.parse(storedUser);
          const found = usersData.find((user: User) => user.id === parsed.id);
          if (found) {
            setCurrentUser(found);

            const [friendsRes, activityRes] = await Promise.all([
              fetch(`/api/friends/${found.id}`),
              fetch(`/api/social/activity/${found.id}`),
            ]);

            const [friendsData, activityData] = await Promise.all([friendsRes.json(), activityRes.json()]);
            setFriends(friendsData);
            setSocialActivity(activityData);
            fetchSocialDayStatuses(found.id);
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

  useEffect(() => {
    const fetchLogs = async () => {
      const response = await fetch(`/api/logs/${selectedDate}`);
      const data = await response.json();
      setLogs(data);
    };

    fetchLogs();
  }, [selectedDate]);

  useEffect(() => {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = new WebSocket(`${protocol}//${window.location.host}`);

    const updateSocialActivityCount = (userId: number, date: string, delta: number) => {
      if (!delta) return;

      setSocialActivity((previous) => {
        const user = users.find((entry) => entry.id === userId);
        if (!user) return previous;

        const index = previous.findIndex((entry) => entry.date === date && entry.user_id === userId);
        if (index === -1) {
          if (delta < 1) return previous;
          return [{ date, name: user.name, user_id: user.id, completed_count: delta }, ...previous];
        }

        const next = [...previous];
        const updatedCount = next[index].completed_count + delta;

        if (updatedCount <= 0) {
          next.splice(index, 1);
          return next;
        }

        next[index] = { ...next[index], completed_count: updatedCount };
        return next;
      });
    };

    const refreshUserStats = (userId: number) => {
      fetch(`/api/stats/${userId}`)
        .then((res) => res.json())
        .then((userStats) => {
          setStats((previous) => ({ ...previous, [userId]: userStats }));
        });
    };

    ws.onmessage = (event) => {
      const { type, payload } = JSON.parse(event.data);
      if (type === 'LOG_UPDATE') {
        const previousCompleted = payload.previous_completed ? 1 : 0;
        const nextCompleted = payload.completed ? 1 : 0;
        const delta = nextCompleted - previousCompleted;
        updateSocialActivityCount(payload.user_id, payload.date, delta);

        if (payload.date === selectedDate) {
          setLogs((previous) => {
            const existingIndex = previous.findIndex(
              (entry) => entry.user_id === payload.user_id && entry.habit_id === payload.habit_id,
            );

            if (existingIndex === -1) {
              if (nextCompleted === 0) return previous;
              return [...previous, { ...payload, completed: nextCompleted }];
            }

            const next = [...previous];
            next[existingIndex] = { ...next[existingIndex], completed: nextCompleted };
            return next;
          });
        }

        refreshUserStats(payload.user_id);
        if (currentUser) fetchSocialDayStatuses(currentUser.id);
        return;
      }

      if (type === 'LOG_DELETE') {
        const wasCompleted = payload.was_completed ? 1 : 0;
        updateSocialActivityCount(payload.user_id, payload.date, -wasCompleted);

        if (payload.date === selectedDate) {
          setLogs((previous) =>
            previous.filter(
              (entry) => !(entry.user_id === payload.user_id && entry.habit_id === payload.habit_id),
            ),
          );
        }

        refreshUserStats(payload.user_id);
        if (currentUser) fetchSocialDayStatuses(currentUser.id);
      }
    };

    return () => ws.close();
  }, [selectedDate, users, currentUser]);

  const handleLogout = () => {
    setCurrentUser(null);
    setFriends([]);
    setSocialDayStatuses({});
    localStorage.removeItem('habit_duel_user');
  };

  const handleToggleHabit = async (habitId: number) => {
    if (!currentUser) return;

    const currentLog = logs.find((entry) => entry.user_id === currentUser.id && entry.habit_id === habitId);
    const completed = currentLog ? !currentLog.completed : true;

    try {
      await fetch('/api/logs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: currentUser.id,
          habit_id: habitId,
          date: selectedDate,
          completed,
        }),
      });
    } catch (error) {
      console.error('Error toggling habit:', error);
    }
  };

  const handleAuth = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setAuthError('');

    const formData = new FormData(event.currentTarget);
    const email = formData.get('email') as string;
    const password = formData.get('password') as string;
    const name = formData.get('name') as string;

    try {
      const endpoint = authMode === 'login' ? '/api/login' : '/api/signup';
      const body = authMode === 'login' ? { email, password } : { name, email, password };

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      const data = await response.json();
      if (!response.ok) {
        setAuthError(data.error || 'Authentication failed');
        return;
      }

      setCurrentUser(data);
      localStorage.setItem('habit_duel_user', JSON.stringify(data));

      const [friendsRes, statsRes, activityRes] = await Promise.all([
        fetch(`/api/friends/${data.id}`),
        fetch(`/api/stats/${data.id}`),
        fetch(`/api/social/activity/${data.id}`),
      ]);

      const [friendsData, statsData, activityData] = await Promise.all([
        friendsRes.json(),
        statsRes.json(),
        activityRes.json(),
      ]);

      setFriends(friendsData);
      setStats((previous) => ({ ...previous, [data.id]: statsData }));
      setSocialActivity(activityData);
      fetchSocialDayStatuses(data.id);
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
        body: JSON.stringify({ user_id: currentUser.id, friend_id: friendId }),
      });

      const response = await fetch(`/api/friends/${currentUser.id}`);
      const data = await response.json();
      setFriends(data);
      fetchSocialDayStatuses(currentUser.id);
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
        body: JSON.stringify({ user_id: currentUser.id, friend_id: friendId }),
      });

      const response = await fetch(`/api/friends/${currentUser.id}`);
      const data = await response.json();
      setFriends(data);
      fetchSocialDayStatuses(currentUser.id);
    } catch (error) {
      console.error('Error removing friend:', error);
    }
  };

  const calculateGlobalStreak = (userStats: DayStat[]) => {
    const grouped: Record<string, { total: number; completed: number }> = {};

    userStats.forEach((day) => {
      if (!grouped[day.date]) grouped[day.date] = { total: 0, completed: 0 };
      grouped[day.date].total += day.total;
      grouped[day.date].completed += day.completed;
    });

    const sortedDates = Object.entries(grouped).sort((a, b) => b[0].localeCompare(a[0]));
    let streak = 0;

    for (const [, day] of sortedDates) {
      if (day.total === 0) break;
      const score = (day.completed / day.total) * 100;
      if (score >= 70) streak += 1;
      else break;
    }

    return streak;
  };

  const calculateGlobalWeeklyAvg = (userStats: DayStat[]) => {
    const grouped: Record<string, { total: number; completed: number }> = {};

    userStats.forEach((day) => {
      if (!grouped[day.date]) grouped[day.date] = { total: 0, completed: 0 };
      grouped[day.date].total += day.total;
      grouped[day.date].completed += day.completed;
    });

    const recent = Object.entries(grouped).sort((a, b) => b[0].localeCompare(a[0])).slice(0, 7);
    if (recent.length === 0) return 0;

    const totalScore = recent.reduce((sum, [, day]) => {
      if (day.total === 0) return sum;
      return sum + (day.completed / day.total) * 100;
    }, 0);

    return Math.round(totalScore / recent.length);
  };

  const currentUserId = currentUser?.id ?? 0;
  const completedToday = useMemo(() => logs.filter((entry) => entry.user_id === currentUserId && entry.completed).length, [logs, currentUserId]);

  const userProgress = useMemo(() => {
    if (!habits.length) return 0;
    return Math.round((completedToday / habits.length) * 100);
  }, [completedToday, habits.length]);

  const leaderboard = useMemo(() => {
    return users
      .map((user) => {
        const todayCompleted = logs.filter((entry) => entry.user_id === user.id && entry.completed).length;
        return {
          ...user,
          streak: calculateGlobalStreak(stats[user.id] || []),
          weeklyAvg: calculateGlobalWeeklyAvg(stats[user.id] || []),
          todayScore: habits.length ? Math.round((todayCompleted / habits.length) * 100) : 0,
        };
      })
      .sort((a, b) => b.weeklyAvg - a.weeklyAvg || b.streak - a.streak);
  }, [users, logs, stats, habits.length]);

  const filteredUsers = users.filter(
    (user) =>
      user.id !== currentUserId && user.name.toLowerCase().includes(searchQuery.trim().toLowerCase()),
  );

  const renderHabitCategoryCard = (category: string) => {
    const categoryHabits = habits.filter((habit) => habit.category === category);

    return (
      <div key={category} className="surface-card p-4 sm:p-5">
        <div className="mb-4 flex items-center justify-between">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/70 px-3 py-1 text-sm font-semibold">
            <HabitIcon category={category} />
            {category}
          </div>
          <span className="text-xs font-semibold text-[var(--muted)]">{categoryHabits.length} habits</span>
        </div>

        <div className="space-y-2.5">
          {categoryHabits.map((habit) => {
            const isCompleted =
              logs.find((entry) => entry.user_id === currentUserId && entry.habit_id === habit.id)?.completed === 1;

            return (
              <button
                key={habit.id}
                onClick={() => handleToggleHabit(habit.id)}
                className={`habit-row ${isCompleted ? 'is-done' : ''}`}
              >
                <span className="habit-check">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                </span>
                <span className="flex-1 text-sm font-semibold">{habit.name}</span>
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="app-shell flex min-h-screen items-center justify-center px-6">
        <div className="surface-card card-animate flex flex-col items-center gap-4 px-8 py-10">
          <div className="h-12 w-12 animate-spin rounded-full border-4 border-[var(--line)] border-t-[var(--accent)]" />
          <p className="section-kicker">Loading Duel</p>
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <div className="app-shell grid min-h-screen px-4 py-8 sm:px-6 lg:grid-cols-[1.2fr_1fr] lg:items-center lg:px-12">
        <section className="hidden lg:block lg:pr-8">
          <div className="max-w-xl space-y-8">
            <div>
              <p className="section-kicker">Habit Duel</p>
              <h1 className="section-title text-[3.4rem]">Turn habits into a daily high-stakes game.</h1>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              <div className="surface-card p-4">
                <p className="section-kicker">Track</p>
                <p className="mt-2 text-sm text-[var(--muted)]">Log every habit by category with a clean scorecard.</p>
              </div>
              <div className="surface-card p-4">
                <p className="section-kicker">Compete</p>
                <p className="mt-2 text-sm text-[var(--muted)]">Challenge friends and keep streak pressure high.</p>
              </div>
              <div className="surface-card p-4">
                <p className="section-kicker">Grow</p>
                <p className="mt-2 text-sm text-[var(--muted)]">Measure momentum with weekly and category trends.</p>
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto w-full max-w-md">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            className="surface-card card-animate p-6 sm:p-8"
          >
            <div className="mb-6 flex items-center gap-3">
              <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--ink)] text-white">
                <Trophy className="h-6 w-6" />
              </div>
              <div>
                <p className="section-kicker">Welcome</p>
                <h2 className="text-2xl font-bold tracking-tight">{authMode === 'login' ? 'Sign in' : 'Create account'}</h2>
              </div>
            </div>

            <form onSubmit={handleAuth} className="space-y-3">
              {authMode === 'signup' && <input name="name" placeholder="Full Name" className="field-input" required />}
              <input name="email" type="email" placeholder="Email Address" className="field-input" required />
              <input name="password" type="password" placeholder="Password" className="field-input" required />

              {authError && <p className="text-sm font-medium text-[var(--danger)]">{authError}</p>}

              <button type="submit" className="action-primary mt-2 w-full py-3">
                {authMode === 'login' ? 'Enter Arena' : 'Create Duelist'}
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            <div className="mt-6 border-t border-[var(--line)] pt-5 text-sm text-[var(--muted)]">
              {authMode === 'login' ? "Don't have an account?" : 'Already have an account?'}
              <button
                className="ml-2 font-semibold text-[var(--ink)] hover:underline"
                onClick={() => {
                  setAuthMode(authMode === 'login' ? 'signup' : 'login');
                  setAuthError('');
                }}
              >
                {authMode === 'login' ? 'Sign up' : 'Log in'}
              </button>
            </div>
          </motion.div>
        </section>
      </div>
    );
  }

  return (
    <div className="app-shell app-shell-mobile-pad lg:pb-10 lg:pl-[18.75rem]">
      <aside className="surface-card fixed bottom-5 left-5 top-5 hidden w-[17.2rem] flex-col overflow-y-auto p-4 lg:flex">
        <div className="surface-soft mb-5 flex items-center gap-3 p-3">
          <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--ink)] text-white">
            <Trophy className="h-5 w-5" />
          </div>
          <div>
            <p className="section-kicker">Habit Duel</p>
            <p className="text-sm font-semibold">Competitive Tracker</p>
          </div>
        </div>

        <nav className="flex-1">
          {NAV_SECTIONS.map((section) => (
            <div key={section.label}>
              <p className="nav-caption">{section.label}</p>
              <div className="space-y-1">
                {section.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.key}
                      onClick={() => setView(item.key)}
                      className={`nav-link ${view === item.key ? 'is-active' : ''}`}
                    >
                      <Icon className="h-4 w-4" />
                      <span className="text-sm">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="surface-soft mt-4 p-3">
          <div className="mb-3 flex items-center gap-3">
            <div className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[var(--ink)] text-sm font-semibold text-white">
              {getInitial(currentUser.name)}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{currentUser.name}</p>
              <p className="text-[0.68rem] uppercase tracking-[0.12em] text-[var(--muted)]">Active Duelist</p>
            </div>
          </div>
          <button onClick={handleLogout} className="action-secondary w-full justify-center text-[var(--danger)]">
            <LogOut className="h-4 w-4" />
            Logout
          </button>
        </div>
      </aside>

      <nav className="surface-card mobile-bottom-nav fixed bottom-3 left-3 right-3 z-50 p-2 lg:hidden">
        <div className="flex items-center justify-between gap-1 overflow-x-auto">
          {MOBILE_NAV.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.key}
                onClick={() => setView(item.key)}
                className={`mobile-tab ${view === item.key ? 'is-active' : ''}`}
              >
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      <main className="mobile-content-shell mx-auto max-w-6xl px-4 pt-4 sm:px-6 sm:pt-6 lg:px-10 lg:pt-8">
        <div className="surface-card sticky top-3 z-30 mb-6 p-4 sm:p-5 lg:static">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="section-kicker">Duel Status</p>
              <h1 className="text-xl font-bold tracking-tight sm:text-3xl">{currentUser.name}'s Command Center</h1>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:flex sm:items-center">
              <div className="surface-soft p-3 sm:min-w-[132px]">
                <p className="text-[0.64rem] uppercase tracking-[0.14em] text-[var(--muted)]">Today Score</p>
                <p className="metric-value mt-1 text-xl">{completedToday}/{habits.length || 0}</p>
              </div>
              <div className="surface-soft p-3 sm:min-w-[132px]">
                <p className="text-[0.64rem] uppercase tracking-[0.14em] text-[var(--muted)]">Progress</p>
                <p className="metric-value mt-1 text-xl">{userProgress}%</p>
              </div>
            </div>
          </div>
        </div>

        <AnimatePresence mode="wait">
          {view === 'today' && (
            <motion.section
              key="today"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-6"
            >
              <header className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <p className="section-kicker">Daily Grind</p>
                  <h2 className="section-title">
                    {selectedDate === toISODate(new Date()) ? "Today's Habits" : 'Past Habits'}
                  </h2>
                </div>

                <div className="surface-soft flex items-center justify-between gap-2 p-1.5 sm:justify-start">
                  <button
                    onClick={() => {
                      const date = new Date(selectedDate);
                      date.setDate(date.getDate() - 1);
                      setSelectedDate(toISODate(date));
                    }}
                    className="icon-btn h-10 w-10 shrink-0"
                    aria-label="Previous day"
                  >
                    <ArrowRight className="h-4 w-4 rotate-180" />
                  </button>

                  <input
                    type="date"
                    value={selectedDate}
                    onChange={(event) => setSelectedDate(event.target.value)}
                    onClick={(event) => {
                      try {
                        event.currentTarget.showPicker();
                      } catch (error) {
                        console.error('showPicker not supported', error);
                      }
                    }}
                    onKeyDown={(event) => event.preventDefault()}
                    className="field-input w-full min-w-0 border-0 bg-transparent p-2.5 text-center font-mono text-sm font-bold sm:w-[10.5rem]"
                  />

                  <button
                    onClick={() => {
                      const date = new Date(selectedDate);
                      date.setDate(date.getDate() + 1);
                      setSelectedDate(toISODate(date));
                    }}
                    className="icon-btn h-10 w-10 shrink-0"
                    aria-label="Next day"
                  >
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </header>

              <div className="mobile-category-scroll md:hidden">
                {CATEGORIES.map((category) => (
                  <button
                    key={category}
                    onClick={() => setMobileCategory(category)}
                    className={`mobile-category-chip ${mobileCategory === category ? 'is-active' : ''}`}
                  >
                    <HabitIcon category={category} />
                    <span>{category}</span>
                  </button>
                ))}
              </div>

              <div className="md:hidden">
                {renderHabitCategoryCard(mobileCategory)}
              </div>

              <div className="hidden gap-4 md:grid md:grid-cols-2 xl:grid-cols-3">
                {CATEGORIES.map((category) => renderHabitCategoryCard(category))}
              </div>

              <div className="flex justify-center pt-2">
                <button onClick={() => setView('portfolio')} className="action-primary w-full px-8 py-3 text-base sm:w-auto">
                  Submit Daily Progress
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </motion.section>
          )}

          {view === 'calendar' && (
            <motion.section
              key="calendar"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
            >
              <SocialCalendar
                activity={socialActivity}
                friends={friends}
                currentUser={currentUser}
                habits={habits}
                selectedDate={selectedDate}
                onSelectedDateChange={setSelectedDate}
                dayStatuses={socialDayStatuses}
              />
            </motion.section>
          )}

          {view === 'portfolio' && (
            <motion.section
              key="portfolio"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-6"
            >
              <header className="space-y-2">
                <p className="section-kicker">Personal Growth</p>
                <h2 className="section-title">My Portfolio</h2>
              </header>

              <div className="grid gap-4 md:grid-cols-3">
                <div className="surface-card p-5 text-center">
                  <Flame className="mx-auto h-7 w-7 text-[var(--warning)]" />
                  <p className="section-kicker mt-3">Current Streak</p>
                  <p className="metric-value mt-2 text-4xl">{calculateGlobalStreak(stats[currentUserId] || [])}</p>
                  <p className="text-xs text-[var(--muted)]">days in a row</p>
                </div>
                <div className="surface-card p-5 text-center">
                  <TrendingUp className="mx-auto h-7 w-7 text-[var(--accent)]" />
                  <p className="section-kicker mt-3">Weekly Average</p>
                  <p className="metric-value mt-2 text-4xl">{calculateGlobalWeeklyAvg(stats[currentUserId] || [])}%</p>
                  <p className="text-xs text-[var(--muted)]">last 7 sessions</p>
                </div>
                <div className="surface-card p-5 text-center">
                  <Target className="mx-auto h-7 w-7 text-[var(--ink)]" />
                  <p className="section-kicker mt-3">Today Score</p>
                  <p className="metric-value mt-2 text-4xl">{userProgress}%</p>
                  <p className="text-xs text-[var(--muted)]">of habits completed</p>
                </div>
              </div>

              <div className="surface-card p-5 sm:p-6">
                <div className="mb-4 flex items-center justify-between">
                  <h3 className="text-xl font-bold tracking-tight">Category Breakdown</h3>
                  <span className="text-xs text-[var(--muted)]">Last 7 days</span>
                </div>

                <div className="grid gap-4 md:grid-cols-3">
                  {CATEGORIES.map((category) => {
                    const categoryStats = (stats[currentUserId] || []).filter((entry) => entry.category === category);
                    const groupedByDay: Record<string, { total: number; completed: number }> = {};

                    categoryStats.forEach((entry) => {
                      if (!groupedByDay[entry.date]) groupedByDay[entry.date] = { total: 0, completed: 0 };
                      groupedByDay[entry.date].total += entry.total;
                      groupedByDay[entry.date].completed += entry.completed;
                    });

                    const recent = Object.entries(groupedByDay)
                      .sort((a, b) => b[0].localeCompare(a[0]))
                      .slice(0, 7);

                    const average =
                      recent.length === 0
                        ? 0
                        : Math.round(
                            recent.reduce((sum, [, day]) => {
                              if (day.total === 0) return sum;
                              return sum + (day.completed / day.total) * 100;
                            }, 0) / recent.length,
                          );

                    return (
                      <div key={category} className="surface-soft p-4">
                        <div className="mb-3 flex items-center gap-2">
                          <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-white/75">
                            <HabitIcon category={category} />
                          </span>
                          <div>
                            <p className="text-sm font-semibold">{category}</p>
                            <p className="text-xs text-[var(--muted)]">7-day average</p>
                          </div>
                        </div>

                        <div className="mb-2 h-2 overflow-hidden rounded-full bg-black/10">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${average}%` }}
                            className="h-full rounded-full bg-[var(--accent)]"
                          />
                        </div>

                        <p className="metric-value text-lg">{average}%</p>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="surface-card p-5 sm:p-6">
                <div className="mb-4 flex items-center justify-between">
                  <h3 className="text-xl font-bold tracking-tight">Friends' Status</h3>
                  <button onClick={() => setView('social')} className="action-secondary text-xs">
                    Add Friends
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="grid gap-3 md:grid-cols-2">
                  {friends.slice(0, 4).map((friend) => {
                    const streak = calculateGlobalStreak(stats[friend.id] || []);
                    const weeklyAverage = calculateGlobalWeeklyAvg(stats[friend.id] || []);
                    const todayCompleted = logs.filter((entry) => entry.user_id === friend.id && entry.completed).length;
                    const todayScore = habits.length ? Math.round((todayCompleted / habits.length) * 100) : 0;

                    return (
                      <div key={friend.id} className="surface-soft flex items-center gap-3 p-3">
                        <div className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-[var(--ink)] text-sm font-semibold text-white">
                          {getInitial(friend.name)}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold">{friend.name}</p>
                          <div className="mt-1 flex flex-wrap gap-3 text-[0.68rem] uppercase tracking-[0.12em] text-[var(--muted)]">
                            <span className="inline-flex items-center gap-1">
                              <Flame className="h-3 w-3 text-[var(--warning)]" />
                              {streak}d
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <TrendingUp className="h-3 w-3 text-[var(--accent)]" />
                              {weeklyAverage}%
                            </span>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-[0.66rem] uppercase tracking-[0.13em] text-[var(--muted)]">Today</p>
                          <p className="metric-value text-xl">{todayScore}%</p>
                        </div>
                      </div>
                    );
                  })}

                  {friends.length === 0 && (
                    <div className="surface-soft col-span-full p-6 text-center text-sm text-[var(--muted)]">
                      No friends added yet. Open "Find Friends" to build your crew.
                    </div>
                  )}
                </div>
              </div>
            </motion.section>
          )}

          {view === 'social' && (
            <motion.section
              key="social"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-6"
            >
              <header>
                <p className="section-kicker">Community</p>
                <h2 className="section-title">Find Friends</h2>
              </header>

              <div className="surface-card p-4">
                <label className="relative block">
                  <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-[var(--muted)]">
                    <Search className="h-4 w-4" />
                  </span>
                  <input
                    type="text"
                    value={searchQuery}
                    placeholder="Search duelists..."
                    onChange={(event) => setSearchQuery(event.target.value)}
                    className="field-input pl-10"
                  />
                </label>
              </div>

              <div className="grid gap-3 md:grid-cols-2">
                {filteredUsers.map((user) => {
                  const isFriend = friends.some((friend) => friend.id === user.id);
                  const streak = calculateGlobalStreak(stats[user.id] || []);

                  return (
                    <div key={user.id} className="surface-card flex items-center gap-3 p-4">
                      <div className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-[var(--ink)] text-sm font-semibold text-white">
                        {getInitial(user.name)}
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold">{user.name}</p>
                        <p className="text-xs text-[var(--muted)]">{streak} day streak</p>
                      </div>

                      <button
                        onClick={() => (isFriend ? handleRemoveFriend(user.id) : handleAddFriend(user.id))}
                        className={
                          isFriend
                            ? 'action-secondary h-10 w-10 text-[var(--danger)]'
                            : 'action-secondary h-10 w-10 text-emerald-600'
                        }
                        aria-label={isFriend ? `Remove ${user.name}` : `Add ${user.name}`}
                      >
                        {isFriend ? <X className="h-4 w-4" /> : <Check className="h-4 w-4" />}
                      </button>
                    </div>
                  );
                })}

                {filteredUsers.length === 0 && (
                  <div className="surface-soft col-span-full p-6 text-center text-sm text-[var(--muted)]">
                    No duelists match your search.
                  </div>
                )}
              </div>
            </motion.section>
          )}

          {view === 'competition' && (
            <motion.section
              key="competition"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-6"
            >
              <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="section-kicker">The Arena</p>
                  <h2 className="section-title">Leaderboard</h2>
                </div>

                <button onClick={handleLogout} className="action-secondary self-start text-[var(--danger)] sm:self-auto">
                  <LogOut className="h-4 w-4" />
                  Logout
                </button>
              </header>

              <div className="space-y-3">
                {leaderboard.map((user, index) => (
                  <div
                    key={user.id}
                    className={`surface-card flex flex-wrap items-center gap-3 p-4 sm:gap-6 sm:p-5 ${
                      user.id === currentUserId ? 'ring-2 ring-black/10' : ''
                    }`}
                  >
                    <span className="rank-chip text-2xl">#{index + 1}</span>

                    <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-[var(--ink)] text-base font-semibold text-white">
                      {getInitial(user.name)}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <h3 className="truncate text-base font-bold">{user.name}</h3>
                        {index === 0 && <Trophy className="h-4 w-4 text-[var(--warning)]" />}
                        {user.id === currentUserId && (
                          <span className="rounded bg-[var(--ink)] px-1.5 py-0.5 text-[0.63rem] font-semibold uppercase tracking-[0.12em] text-white">
                            You
                          </span>
                        )}
                      </div>

                      <div className="mt-1 flex flex-wrap gap-3 text-xs text-[var(--muted)]">
                        <span className="inline-flex items-center gap-1">
                          <Flame className="h-3 w-3 text-[var(--warning)]" />
                          {user.streak} day streak
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <TrendingUp className="h-3 w-3 text-[var(--accent)]" />
                          {user.weeklyAvg}% avg
                        </span>
                      </div>
                    </div>

                    <div className="ml-auto w-full text-right sm:ml-0 sm:w-auto">
                      <p className="text-[0.64rem] uppercase tracking-[0.13em] text-[var(--muted)]">Today</p>
                      <p className="metric-value text-2xl">{user.todayScore}%</p>
                    </div>
                  </div>
                ))}
              </div>
            </motion.section>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
