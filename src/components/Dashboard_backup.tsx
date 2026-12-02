import { useEffect, useMemo, useState } from 'react';
import { format, startOfWeek, addDays, subDays } from 'date-fns';
import {
  Activity,
  Check,
  CheckCircle2,
  Circle,
  Flame,
  Target,
  TrendingUp,
  Trophy,
  CalendarDays,
  Clock,
  Droplets,
  Dumbbell,
  Plus,
  Trash2,
  Sparkles,
  ArrowUpRight,
  X,
  Zap,
  Edit2,
  User
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import AICoach from './AICoach';
import { supabase } from '../lib/supabaseClient';

interface Habit {
  id: string;
  name: string;
  completedDates: string[];
  streak: number;
  reminderTime?: string;
  frequency?: 'daily' | 'alternative';
}

const calculateStreak = (completedDates: string[]) => {
  if (!completedDates.length) return 0;

  const dateSet = new Set(completedDates);
  const today = format(new Date(), 'yyyy-MM-dd');
  const yesterday = format(subDays(new Date(), 1), 'yyyy-MM-dd');

  let checkDate = today;

  if (!dateSet.has(today)) {
    if (!dateSet.has(yesterday)) return 0;
    checkDate = yesterday;
  }

  let streak = 0;
  let date = new Date(`${checkDate}T00:00:00`);

  while (dateSet.has(format(date, 'yyyy-MM-dd'))) {
    streak++;
    date = subDays(date, 1);
  }

  return streak;
};

const motivations = [
  'Small steps every day lead to big changes.', 'HabitPilot AI',
  'Consistency is more important than perfection.',
  'Your future self will thank you for starting today.',
  'Build habits. Build discipline. Build your future.',
  'Progress is progress, no matter how small.'
];

export default function Dashboard({
  userData = {},
  setCurrentView
}: {
  userData: any;
  setCurrentView: (view: any) => void;
}) {
  const HABITS_STORAGE_KEY = 'HabitPilot AI_habits';
  const REMINDERS_STORAGE_KEY = 'HabitPilot AI_reminders';

  const [habits, setHabits] = useState<Habit[]>([]);
  const [loading, setLoading] = useState(true);

  const [selectedDate, setSelectedDate] = useState(new Date());

  const [isAddingHabit, setIsAddingHabit] = useState(false);
  const [newHabitName, setNewHabitName] = useState('');
  const [newHabitTime, setNewHabitTime] = useState('08:00');
  const [newHabitFreq, setNewHabitFreq] =
    useState<'daily' | 'alternative'>('daily');

  const [isEditingReminders, setIsEditingReminders] = useState(false);

  const [notificationPermission, setNotificationPermission] = useState<
    NotificationPermission | 'unsupported'
  >(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      return 'unsupported';
    }
    return Notification.permission;
  });

  const requestNotificationPermission = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setNotificationPermission('unsupported');
      alert('This browser does not support notifications.');
      return;
    }

    try {
      const permission = await Notification.requestPermission();
      setNotificationPermission(permission);

      if (permission === 'granted') {
        new Notification(' AI', {
          body: 'Notifications are enabled successfully!',
          tag: 'HabitPilot AI-permission-test'
        });
      }
    } catch (error) {
      console.error('Unable to request notification permission:', error);
    }
  };

  const [reminders, setReminders] = useState({
    water: userData.waterReminder || 'Drink 2L',
    waterTime: userData.waterTime || '10:00',
    gym: userData.gymReminder || '18:00'
  });

  // Browser notifications run while this app tab is open.
  // Each reminder is sent at most once per user, per reminder, per day.
  useEffect(() => {
    if (notificationPermission !== 'granted') return;
    if (typeof window === 'undefined' || !('Notification' in window)) return;

    const checkReminders = () => {
      const now = new Date();
      const currentTime = format(now, 'HH:mm');
      const dateKey = format(now, 'yyyy-MM-dd');

      const sendOnceToday = (reminderId: string, title: string, body: string) => {
        const storageKey = `HabitPilot AI_notification_local_${dateKey}_${reminderId}`;

        if (localStorage.getItem(storageKey)) return;

        try {
          new Notification(title, {
            body,
            tag: `${reminderId}-${dateKey}`
          });
          localStorage.setItem(storageKey, 'sent');
        } catch (error) {
          console.error('Unable to show notification:', error);
        }
      };

      if (reminders.waterTime === currentTime) {
        sendOnceToday('water', 'Water Reminder', reminders.water || 'Time to drink water.');
      }

      if (reminders.gym === currentTime) {
        sendOnceToday('gym', 'Gym Reminder', 'It is time for your workout session.');
      }

      habits.forEach((habit) => {
        if (
          habit.reminderTime === currentTime &&
          !habit.completedDates.includes(dateKey)
        ) {
          sendOnceToday(
            `habit-${habit.id}`,
            `Habit Reminder: ${habit.name}`,
            `It is time to complete your habit: ${habit.name}.`
          );
        }
      });
    };

    checkReminders();
    const intervalId = window.setInterval(checkReminders, 15000);

    return () => window.clearInterval(intervalId);
  }, [notificationPermission, reminders.water, reminders.waterTime, reminders.gym, habits]);

  const [motivation] = useState(
    () => motivations[Math.floor(Math.random() * motivations.length)]
  );

  const today = format(new Date(), 'yyyy-MM-dd');

  const selectedDateStr = format(selectedDate, 'yyyy-MM-dd');

  const weekStart = startOfWeek(selectedDate, {
    weekStartsOn: 1
  });

  // Load this account's habits and reminders from Supabase.
  // Existing LocalStorage data is copied to the cloud only when the cloud table is empty.
  useEffect(() => {
    let cancelled = false;

    const loadCloudData = async () => {
      setLoading(true);

      try {
        const {
          data: { user },
          error: userError
        } = await supabase.auth.getUser();

        if (userError || !user) {
          throw userError || new Error('You must be logged in.');
        }

        const { data: cloudHabits, error: habitsError } = await supabase
          .from('habits')
          .select('*')
          .eq('user_id', user.id);

        if (habitsError) throw habitsError;

        let loadedHabits: Habit[] = [];

        if (cloudHabits && cloudHabits.length > 0) {
          loadedHabits = cloudHabits.map((row: any) => ({
            id: row.id,
            name: row.name,
            completedDates: Array.isArray(row.completed_dates) ? row.completed_dates : [],
            streak: Number(row.streak || 0),
            reminderTime: row.reminder_time || undefined,
            frequency: row.frequency === 'alternative' ? 'alternative' : 'daily'
          }));
        } else {
          let savedHabitsText = localStorage.getItem(HABITS_STORAGE_KEY);

          if (!savedHabitsText) {
            const legacyKey = Object.keys(localStorage).find((key) =>
              key.startsWith('habits_v2_')
            );
            if (legacyKey) savedHabitsText = localStorage.getItem(legacyKey);
          }

          if (savedHabitsText) {
            const localHabits = JSON.parse(savedHabitsText);
            if (Array.isArray(localHabits)) {
              loadedHabits = localHabits.map((habit: any) => ({
                id: /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(habit.id)
                  ? habit.id
                  : crypto.randomUUID(),
                name: String(habit.name || 'Untitled Habit'),
                completedDates: Array.isArray(habit.completedDates) ? habit.completedDates : [],
                streak: Number(habit.streak || 0),
                reminderTime: habit.reminderTime || null,
                frequency: habit.frequency === 'alternative' ? 'alternative' : 'daily'
              }));
            }
          }

          if (loadedHabits.length === 0) {
            loadedHabits = [{
              id: crypto.randomUUID(),
              name: 'Daily Workout',
              completedDates: [],
              streak: 0,
              reminderTime: '08:00',
              frequency: 'daily'
            }];
          }

          const rowsToInsert = loadedHabits.map((habit) => ({
            id: habit.id,
            user_id: user.id,
            name: habit.name,
            completed_dates: habit.completedDates,
            streak: habit.streak,
            reminder_time: habit.reminderTime || null,
            frequency: habit.frequency || 'daily'
          }));

          const { error: migrationError } = await supabase
            .from('habits')
            .insert(rowsToInsert);

          if (migrationError) throw migrationError;
        }

        const { data: cloudReminders, error: remindersError } = await supabase
          .from('reminders')
          .select('*')
          .eq('user_id', user.id)
          .maybeSingle();

        if (remindersError) throw remindersError;

        let loadedReminders = {
          water: 'Drink 2L',
          waterTime: '10:00',
          gym: '18:00'
        };

        if (cloudReminders) {
          loadedReminders = {
            water: cloudReminders.water || 'Drink 2L',
            waterTime: cloudReminders.water_time || '10:00',
            gym: cloudReminders.gym || '18:00'
          };
        } else {
          const savedRemindersText = localStorage.getItem(REMINDERS_STORAGE_KEY);
          if (savedRemindersText) {
            try {
              const oldReminders = JSON.parse(savedRemindersText);
              loadedReminders = {
                water: oldReminders.water || loadedReminders.water,
                waterTime: oldReminders.waterTime || loadedReminders.waterTime,
                gym: oldReminders.gym || loadedReminders.gym
              };
            } catch {
              // Keep the default reminder values.
            }
          }

          const { error: reminderInsertError } = await supabase
            .from('reminders')
            .upsert({
              user_id: user.id,
              water: loadedReminders.water,
              water_time: loadedReminders.waterTime,
              gym: loadedReminders.gym
            }, { onConflict: 'user_id' });

          if (reminderInsertError) throw reminderInsertError;
        }

        if (!cancelled) {
          setHabits(loadedHabits);
          setReminders(loadedReminders);
          localStorage.setItem(HABITS_STORAGE_KEY, JSON.stringify(loadedHabits));
          localStorage.setItem(REMINDERS_STORAGE_KEY, JSON.stringify(loadedReminders));
        }
      } catch (error) {
        console.error('Unable to load habits and reminders from Supabase:', error);
        if (!cancelled) {
          alert('Unable to load your habits from the cloud. Please check your connection and refresh.');
          setHabits([]);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void loadCloudData();

    return () => {
      cancelled = true;
    };
  }, []);

  const saveHabits = async (updatedHabits: Habit[]) => {
    setHabits(updatedHabits);
    localStorage.setItem(HABITS_STORAGE_KEY, JSON.stringify(updatedHabits));

    try {
      const {
        data: { user },
        error: userError
      } = await supabase.auth.getUser();

      if (userError || !user) throw userError || new Error('You must be logged in.');

      if (updatedHabits.length === 0) return;

      const rows = updatedHabits.map((habit) => ({
        id: habit.id,
        user_id: user.id,
        name: habit.name,
        completed_dates: habit.completedDates,
        streak: habit.streak,
        reminder_time: habit.reminderTime || null,
        frequency: habit.frequency || 'daily'
      }));

      const { error } = await supabase
        .from('habits')
        .upsert(rows, { onConflict: 'id' });

      if (error) throw error;
    } catch (error) {
      console.error('Unable to save habits to Supabase:', error);
      alert('Your habit could not be saved to the cloud. Please try again.');
    }
  };

  const handleToggleHabit = async (habitId: string) => {
    const updatedHabits = habits.map((habit) => {
      if (habit.id !== habitId) return habit;

      const isCompleted = habit.completedDates.includes(selectedDateStr);

      const completedDates = isCompleted
        ? habit.completedDates.filter((date) => date !== selectedDateStr)
        : [...habit.completedDates, selectedDateStr];

      return {
        ...habit,
        completedDates,
        streak: calculateStreak(completedDates)
      };
    });

    await saveHabits(updatedHabits);
  };

  const handleAddHabit = async () => {
    if (!newHabitName.trim()) return;

    const newHabit: Habit = {
      id: crypto.randomUUID(),
      name: newHabitName.trim(),
      completedDates: [],
      streak: 0,
      reminderTime: newHabitTime,
      frequency: newHabitFreq
    };

    await saveHabits([...habits, newHabit]);

    setNewHabitName('');
    setNewHabitTime('08:00');
    setIsAddingHabit(false);
  };

  const handleDeleteHabit = async (habitId: string) => {
    const updatedHabits = habits.filter((habit) => habit.id !== habitId);
    setHabits(updatedHabits);
    localStorage.setItem(HABITS_STORAGE_KEY, JSON.stringify(updatedHabits));

    try {
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError || !user) throw userError || new Error('You must be logged in.');

      const { error } = await supabase
        .from('habits')
        .delete()
        .eq('id', habitId)
        .eq('user_id', user.id);

      if (error) throw error;
    } catch (error) {
      console.error('Unable to delete habit from Supabase:', error);
      alert('Unable to delete this habit from the cloud. Please refresh and try again.');
    }
  };

  const handleUpdateReminders = async () => {
    try {
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError || !user) throw userError || new Error('You must be logged in.');

      const { error } = await supabase
        .from('reminders')
        .upsert({
          user_id: user.id,
          water: reminders.water,
          water_time: reminders.waterTime,
          gym: reminders.gym
        }, { onConflict: 'user_id' });

      if (error) throw error;

      localStorage.setItem(REMINDERS_STORAGE_KEY, JSON.stringify(reminders));
      setIsEditingReminders(false);
    } catch (error) {
      console.error('Unable to save reminders:', error);
      alert('Unable to save reminders to the cloud. Please try again.');
    }
  };

  const completedToday = habits.filter((habit) =>
    habit.completedDates.includes(today)
  ).length;

  const totalHabits = habits.length;

  const completionRate =
    totalHabits === 0
      ? 0
      : Math.round((completedToday / totalHabits) * 100);

  const totalStreak = habits.reduce(
    (max, habit) => Math.max(max, habit.streak),
    0
  );

  const weeklyActivity = useMemo(() => {
    return Array.from({ length: 7 }, (_, index) => {
      const date = format(addDays(weekStart, index), 'yyyy-MM-dd');

      const completed = habits.filter((habit) =>
        habit.completedDates.includes(date)
      ).length;

      return {
        day: format(addDays(weekStart, index), 'EEE'),
        date,
        completed,
        total: totalHabits
      };
    });
  }, [habits, weekStart, totalHabits]);

  const weeklyCompleted = weeklyActivity.reduce(
    (sum, day) => sum + day.completed,
    0
  );

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-blue-500 border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-[1400px] space-y-8">

      {/* HEADER */}

      <header className="flex flex-col justify-between gap-5 md:flex-row md:items-center">

        <div>
          <p className="mb-2 text-sm font-medium text-blue-400">
            YOUR PERSONAL HABIT SPACE
          </p>

          <h1 className="text-3xl font-bold tracking-tight text-white md:text-4xl">
            Good day, {userData.name?.split(' ')[0] || 'there'}!
          </h1>

          <p className="mt-2 text-sm text-zinc-400">
            Let's make today count. One habit at a time.
          </p>
        </div>

        <div className="flex items-center gap-3">

          <div className="rounded-2xl border border-zinc-800 bg-zinc-900 px-4 py-3">
            <div className="flex items-center gap-2 text-sm text-zinc-400">
              <CalendarDays size={16} />
              {format(new Date(), 'EEEE, MMM dd')}
            </div>
          </div>

          <button
            onClick={() => setCurrentView('settings')}
            className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-2xl border border-zinc-700 bg-zinc-800 text-white transition hover:border-blue-500"
          >
            {userData.photoUrl ? (
              <img
                src={userData.photoUrl}
                alt="Profile"
                className="h-full w-full object-cover"
              />
            ) : (
              <span className="text-lg font-bold">
                {userData.name?.[0]?.toUpperCase() || <User size={20} />}
              </span>
            )}
          </button>

        </div>
      </header>

      {/* MOTIVATION BANNER */}

      <section className="relative overflow-hidden rounded-3xl border border-blue-500/20 bg-gradient-to-r from-blue-950 via-zinc-900 to-purple-950 p-6 md:p-8">

        <Sparkles className="absolute right-8 top-8 h-20 w-20 text-blue-400/10" />

        <div className="relative z-10 max-w-2xl">

          <div className="mb-3 flex items-center gap-2 text-blue-400">
            <Zap size={17} />
            <span className="text-xs font-bold uppercase tracking-widest">
              Daily Motivation
            </span>
          </div>

          <h2 className="text-xl font-semibold leading-relaxed text-white md:text-2xl">
            "{motivation}"
          </h2>

          <p className="mt-3 text-sm text-zinc-400">
            Every small action creates a better tomorrow.
          </p>

        </div>
      </section>

      {/* STATISTICS */}

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

        <StatCard
          title="Total Habits"
          value={totalHabits}
          description="Your active habits"
          icon={<Target size={22} />}
          color="blue"
        />

        <StatCard
          title="Completed Today"
          value={`${completedToday}/${totalHabits}`}
          description="Habits completed"
          icon={<CheckCircle2 size={22} />}
          color="green"
        />

        <StatCard
          title="Completion Rate"
          value={`${completionRate}%`}
          description="Today's performance"
          icon={<TrendingUp size={22} />}
          color="purple"
        />

        <StatCard
          title="Best Current Streak"
          value={`${totalStreak} Days`}
          description="Keep your momentum"
          icon={<Flame size={22} />}
          color="orange"
        />

      </section>

      {/* MAIN CONTENT */}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">

        {/* HABITS */}

        <section className="space-y-5 xl:col-span-2">

          <div className="flex flex-wrap items-center justify-between gap-4">

            <div>
              <h2 className="text-xl font-bold text-white">
                My Habits
              </h2>

              <p className="mt-1 text-sm text-zinc-500">
                Track your daily progress.
              </p>
            </div>

            <button
              onClick={() => setIsAddingHabit(true)}
              className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-500"
            >
              <Plus size={18} />
              Add Habit
            </button>

          </div>

          {/* ADD HABIT FORM */}

          <AnimatePresence>
            {isAddingHabit && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="rounded-2xl border border-blue-500/20 bg-zinc-900 p-5"
              >

                <div className="mb-4 flex items-center justify-between">

                  <h3 className="font-semibold text-white">
                    Create a New Habit
                  </h3>

                  <button
                    onClick={() => setIsAddingHabit(false)}
                    className="text-zinc-500 hover:text-white"
                  >
                    <X size={20} />
                  </button>

                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">

                  <input
                    type="text"
                    placeholder="Enter habit name"
                    value={newHabitName}
                    onChange={(e) => setNewHabitName(e.target.value)}
                    className="rounded-xl border border-zinc-700 bg-zinc-950 px-4 py-3 text-sm text-white outline-none focus:border-blue-500"
                  />

                  <input
                    type="time"
                    value={newHabitTime}
                    onChange={(e) => setNewHabitTime(e.target.value)}
                    className="rounded-xl border border-zinc-700 bg-zinc-950 px-4 py-3 text-sm text-white outline-none focus:border-blue-500"
                  />

                </div>

                <div className="mt-4 flex flex-wrap items-center gap-3">

                  <select
                    value={newHabitFreq}
                    onChange={(e) =>
                      setNewHabitFreq(
                        e.target.value as 'daily' | 'alternative'
                      )
                    }
                    className="rounded-xl border border-zinc-700 bg-zinc-950 px-4 py-3 text-sm text-white outline-none"
                  >
                    <option value="daily">Daily</option>
                    <option value="alternative">Alternative Days</option>
                  </select>

                  <button
                    onClick={handleAddHabit}
                    disabled={!newHabitName.trim()}
                    className="rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Save Habit
                  </button>

                </div>

              </motion.div>
            )}
          </AnimatePresence>

          {/* HABIT LIST */}

          {habits.length === 0 ? (

            <div className="rounded-3xl border border-dashed border-zinc-700 bg-zinc-900/50 p-12 text-center">

              <Target className="mx-auto mb-4 text-zinc-600" size={40} />

              <h3 className="font-semibold text-white">
                No habits added yet
              </h3>

              <p className="mt-2 text-sm text-zinc-500">
                Add your first habit to begin tracking.
              </p>

            </div>

          ) : (

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">

              {habits.map((habit) => {

                const isDone = habit.completedDates.includes(selectedDateStr);

                const weeklyCount = weeklyActivity.filter((day) =>
                  habit.completedDates.includes(day.date)
                ).length;

                return (

                  <motion.div
                    layout
                    key={habit.id}
                    className={`group rounded-2xl border p-5 transition-all ${
                      isDone
                        ? 'border-green-500/30 bg-green-500/5'
                        : 'border-zinc-800 bg-zinc-900 hover:border-blue-500/40'
                    }`}
                  >

                    <div className="flex items-start justify-between">

                      <div className="flex items-center gap-3">

                        <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${
                          isDone
                            ? 'bg-green-500/15 text-green-400'
                            : 'bg-blue-500/10 text-blue-400'
                        }`}>
                          <Activity size={22} />
                        </div>

                        <div>

                          <h3 className="font-semibold text-white">
                            {habit.name}
                          </h3>

                          <p className="mt-1 text-xs text-zinc-500">
                            {habit.frequency === 'alternative'
                              ? 'Alternative Days'
                              : 'Daily Habit'}
                          </p>

                        </div>

                      </div>

                      <button
                        onClick={() => handleDeleteHabit(habit.id)}
                        className="rounded-lg p-2 text-zinc-600 opacity-100 transition hover:bg-red-500/10 hover:text-red-400 md:opacity-0 md:group-hover:opacity-100"
                        title="Delete habit"
                      >
                        <Trash2 size={17} />
                      </button>

                    </div>

                    <div className="my-5 flex items-center justify-between">

                      <div className="flex items-center gap-2 text-sm text-orange-400">
                        <Flame size={17} />
                        <span className="font-semibold">
                          {habit.streak} day streak
                        </span>
                      </div>

                      {habit.reminderTime && (
                        <div className="flex items-center gap-2 text-xs text-zinc-500">
                          <Clock size={14} />
                          {habit.reminderTime}
                        </div>
                      )}

                    </div>

                    <div className="mb-4 flex items-center justify-between">

                      <span className="text-xs text-zinc-500">
                        Weekly consistency
                      </span>

                      <span className="text-xs font-semibold text-zinc-300">
                        {weeklyCount}/7 days
                      </span>

                    </div>

                    <div className="mb-5 flex gap-1.5">

                      {weeklyActivity.map((day) => {

                        const completed = habit.completedDates.includes(day.date);

                        return (
                          <div
                            key={day.date}
                            title={`${day.day}: ${completed ? 'Completed' : 'Not completed'}`}
                            className={`h-2 flex-1 rounded-full ${
                              completed ? 'bg-green-500' : 'bg-zinc-800'
                            }`}
                          />
                        );
                      })}

                    </div>

                    <button
                      onClick={() => handleToggleHabit(habit.id)}
                      className={`flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-semibold transition ${
                        isDone
                          ? 'border border-green-500/30 bg-green-500/10 text-green-400 hover:bg-green-500/20'
                          : 'bg-blue-600 text-white hover:bg-blue-500'
                      }`}
                    >

                      {isDone ? (
                        <>
                          <CheckCircle2 size={18} />
                          Completed
                        </>
                      ) : (
                        <>
                          <Circle size={18} />
                          Mark as Complete
                        </>
                      )}

                    </button>

                  </motion.div>
                );
              })}

            </div>
          )}

        </section>

        {/* RIGHT PANEL */}

        <aside className="space-y-6">

          {/* DAILY PROGRESS */}

          <section className="rounded-3xl border border-zinc-800 bg-zinc-900 p-6">

            <div className="mb-5 flex items-center justify-between">

              <h2 className="font-bold text-white">
                Daily Progress
              </h2>

              <TrendingUp className="text-blue-400" size={20} />

            </div>

            <div className="relative mx-auto flex h-40 w-40 items-center justify-center">

              <svg className="h-full w-full -rotate-90" viewBox="0 0 120 120">

                <circle
                  cx="60"
                  cy="60"
                  r="48"
                  stroke="currentColor"
                  strokeWidth="10"
                  fill="none"
                  className="text-zinc-800"
                />

                <circle
                  cx="60"
                  cy="60"
                  r="48"
                  stroke="currentColor"
                  strokeWidth="10"
                  fill="none"
                  strokeLinecap="round"
                  strokeDasharray={301.6}
                  strokeDashoffset={
                    301.6 - (301.6 * completionRate) / 100
                  }
                  className="text-blue-500 transition-all duration-700"
                />

              </svg>

              <div className="absolute text-center">

                <p className="text-3xl font-bold text-white">
                  {completionRate}%
                </p>

                <p className="text-xs text-zinc-500">
                  Completed
                </p>

              </div>

            </div>

            <div className="mt-5 flex justify-between border-t border-zinc-800 pt-5 text-sm">

              <span className="text-zinc-500">
                Completed
              </span>

              <span className="font-semibold text-green-400">
                {completedToday} habits
              </span>

            </div>

            <div className="mt-3 flex justify-between text-sm">

              <span className="text-zinc-500">
                Remaining
              </span>

              <span className="font-semibold text-white">
                {Math.max(totalHabits - completedToday, 0)} habits
              </span>

            </div>

          </section>

          {/* REMINDERS */}

          <section className="rounded-3xl border border-zinc-800 bg-zinc-900 p-6">

            <div className="mb-5 flex items-center justify-between">

              <h2 className="font-bold text-white">
                Reminders
              </h2>

              <button
                type="button"
                onClick={requestNotificationPermission}
                disabled={notificationPermission === 'granted'}
                className="mt-3 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:cursor-default disabled:bg-green-700"
              >
                {notificationPermission === 'granted'
                  ? 'Notifications Enabled'
                  : notificationPermission === 'denied'
                    ? 'Notifications Blocked'
                    : notificationPermission === 'unsupported'
                      ? 'Notifications Unsupported'
                      : 'Enable Notifications'}
              </button>

              <button
                onClick={() => setIsEditingReminders(!isEditingReminders)}
                className="text-blue-400 transition hover:text-blue-300"
              >
                <Edit2 size={17} />
              </button>

            </div>

            {isEditingReminders ? (

              <div className="space-y-4">

                <div>
                  <label className="mb-2 block text-xs text-zinc-500">
                    Water Goal
                  </label>

                  <input
                    value={reminders.water}
                    onChange={(e) =>
                      setReminders({ ...reminders, water: e.target.value })
                    }
                    className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-3 text-sm text-white outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-xs text-zinc-500">
                    Water Time
                  </label>

                  <input
                    type="time"
                    value={reminders.waterTime}
                    onChange={(e) =>
                      setReminders({ ...reminders, waterTime: e.target.value })
                    }
                    className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-3 text-sm text-white outline-none"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-xs text-zinc-500">
                    Gym Time
                  </label>

                  <input
                    type="time"
                    value={reminders.gym}
                    onChange={(e) =>
                      setReminders({ ...reminders, gym: e.target.value })
                    }
                    className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-3 text-sm text-white outline-none"
                  />
                </div>

                <button
                  onClick={handleUpdateReminders}
                  className="w-full rounded-xl bg-blue-600 py-3 text-sm font-semibold text-white hover:bg-blue-500"
                >
                  Save Reminders
                </button>

              </div>

            ) : (

              <div className="space-y-3">

                <ReminderCard
                  icon={<Droplets size={20} />}
                  title="Water"
                  value={reminders.water}
                  time={reminders.waterTime}
                  color="blue"
                />

                <ReminderCard
                  icon={<Dumbbell size={20} />}
                  title="Gym"
                  value="Workout Session"
                  time={reminders.gym}
                  color="purple"
                />

              </div>

            )}

          </section>


        </aside>

      </div>

      {/* WEEKLY OVERVIEW */}

      <section className="rounded-3xl border border-zinc-800 bg-zinc-900 p-6 md:p-8">

        <div className="mb-7 flex flex-wrap items-center justify-between gap-4">

          <div>
            <h2 className="text-xl font-bold text-white">
              Weekly Overview
            </h2>

            <p className="mt-1 text-sm text-zinc-500">
              Your habit activity this week.
            </p>
          </div>

          <div className="flex items-center gap-2 rounded-xl bg-blue-500/10 px-4 py-2 text-sm font-semibold text-blue-400">
            <Trophy size={17} />
            {weeklyCompleted} completions
          </div>

        </div>

        <div className="grid grid-cols-7 gap-2 md:gap-5">

          {weeklyActivity.map((day) => {

            const isToday = day.date === today;

            const isSelected = day.date === selectedDateStr;

            const percentage = day.total
              ? (day.completed / day.total) * 100
              : 0;

            return (

              <button
                key={day.date}
                onClick={() => setSelectedDate(new Date(`${day.date}T00:00:00`))}
                className={`rounded-2xl border p-2 text-center transition md:p-4 ${
                  isSelected
                    ? 'border-blue-500 bg-blue-500/10'
                    : 'border-zinc-800 bg-zinc-950/50 hover:border-zinc-600'
                }`}
              >

                <p className={`text-xs font-semibold ${
                  isToday ? 'text-blue-400' : 'text-zinc-500'
                }`}>
                  {day.day}
                </p>

                <div className="mx-auto my-3 flex h-9 w-9 items-center justify-center rounded-full bg-zinc-800 md:h-12 md:w-12">

                  {percentage === 100 && day.total > 0 ? (
                    <Check size={20} className="text-green-400" />
                  ) : (
                    <span className="text-xs font-bold text-white">
                      {day.completed}
                    </span>
                  )}

                </div>

                <p className="text-[10px] text-zinc-500">
                  {day.completed}/{day.total}
                </p>

              </button>
            );
          })}

        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-zinc-800 pt-5">

          <div className="flex items-center gap-2 text-xs text-zinc-500">
            <span className="h-2 w-2 rounded-full bg-green-500" />
            Completed
          </div>

          <button
            onClick={() => setSelectedDate(new Date())}
            className="text-xs font-semibold text-blue-400 hover:text-blue-300"
          >
            Return to Today
          </button>

        </div>

      </section>

      {/* PERSONAL FITNESS DETAILS */}

      <section className="grid grid-cols-1 gap-4 md:grid-cols-2">

        <div className="flex items-center gap-4 rounded-2xl border border-zinc-800 bg-zinc-900 p-5">

          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-500/10 text-blue-400">
            <Activity size={23} />
          </div>

          <div>
            <p className="text-xs text-zinc-500">
              Current Weight
            </p>

            <p className="mt-1 text-xl font-bold text-white">
              {userData.weight || '--'} {userData.weightUnit || 'kg'}
            </p>
          </div>

        </div>

        <div className="flex items-center gap-4 rounded-2xl border border-zinc-800 bg-zinc-900 p-5">

          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-yellow-500/10 text-yellow-400">
            <Trophy size={23} />
          </div>

          <div>
            <p className="text-xs text-zinc-500">
              Fitness Goal
            </p>

            <p className="mt-1 text-xl font-bold text-white">
              {userData.goal || 'Not Set'}
            </p>
          </div>

        </div>

      </section>

      {/* FOOTER */}

      <footer className="border-t border-zinc-800 py-6 text-center">

        <p className="text-xs text-zinc-600">
          HabitPilot AI AI · Build better habits, one day at a time.
        </p>

      </footer>

    </div>
  );
}

function StatCard({
  title,
  value,
  description,
  icon,
  color
}: {
  title: string;
  value: string | number;
  description: string;
  icon: React.ReactNode;
  color: string;
}) {
  const colorClasses: Record<string, string> = {
    blue: 'bg-blue-500/10 text-blue-400',
    green: 'bg-green-500/10 text-green-400',
    purple: 'bg-purple-500/10 text-purple-400',
    orange: 'bg-orange-500/10 text-orange-400'
  };

  return (

    <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5 transition hover:-translate-y-1 hover:border-zinc-700">

      <div className="mb-5 flex items-center justify-between">

        <p className="text-sm font-medium text-zinc-400">
          {title}
        </p>

        <div className={`rounded-xl p-3 ${colorClasses[color] || colorClasses.blue}`}>
          {icon}
        </div>

      </div>

      <h3 className="text-2xl font-bold text-white">
        {value}
      </h3>

      <p className="mt-2 text-xs text-zinc-500">
        {description}
      </p>

    </div>
  );
}

function ReminderCard({
  icon,
  title,
  value,
  time,
  color
}: {
  icon: React.ReactNode;
  title: string;
  value: string;
  time: string;
  color: string;
}) {
  const colors: Record<string, string> = {
    blue: 'bg-blue-500/10 text-blue-400',
    purple: 'bg-purple-500/10 text-purple-400'
  };

  return (

    <div className="flex items-center gap-3 rounded-2xl border border-zinc-800 bg-zinc-950/70 p-4">

      <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${colors[color] || colors.blue}`}>
        {icon}
      </div>

      <div className="min-w-0 flex-1">

        <p className="text-xs text-zinc-500">
          {title}
        </p>

        <p className="truncate text-sm font-semibold text-white">
          {value}
        </p>

      </div>

      <div className="text-xs text-zinc-500">
        {time}
      </div>

    </div>
  );
}