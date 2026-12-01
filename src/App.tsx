/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import Dashboard from './components/Dashboard_backup';
import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';

import { auth, db, handleFirestoreError, OperationType } from './firebase';
import { onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';

import Auth from './components/Auth';
import Onboarding from './components/Onboarding';
import Progress from './components/Progress';
import Settings from './components/Settings';

import {
  Loader2,
  LayoutDashboard,
  Camera,
  Settings as SettingsIcon,
} from 'lucide-react';

import { motion, AnimatePresence } from 'motion/react';

type View = 'dashboard' | 'progress' | 'settings' | 'onboarding';

export default function App() {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [userData, setUserData] = useState<any>(null);
  const [currentView, setCurrentView] = useState<View>('dashboard');

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);

      if (!u) {
        setLoading(false);
        setUserData(null);
      }
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!user) return;

    const path = `users/${user.uid}`;

    const unsubscribe = onSnapshot(
      doc(db, 'users', user.uid),
      (docSnap) => {
        if (docSnap.exists()) {
          const data = docSnap.data();
          setUserData(data);

          if (!data.weight || !data.height) {
            setCurrentView('onboarding');
          }
        } else {
          setUserData(null);
          setCurrentView('onboarding');
        }

        setLoading(false);
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, path);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [user]);

  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
      </div>
    );
  }

  if (!user) {
    return <Auth />;
  }

  if (currentView === 'onboarding' || !userData?.weight) {
    return (
      <Onboarding
        onComplete={() => setCurrentView('dashboard')}
      />
    );
  }

  return (
    <div className="h-screen bg-zinc-950 text-zinc-100 font-sans relative overflow-hidden flex">

      {/* Background Effects */}
      <div className="fixed inset-0 z-0 opacity-30 pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-blue-600/20 rounded-full blur-[120px]" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-purple-600/20 rounded-full blur-[120px]" />
        <div className="absolute top-[20%] right-[10%] w-[30%] h-[30%] bg-blue-400/10 rounded-full blur-[100px]" />
      </div>

      {/* Left Sidebar */}
      <aside className="w-64 shrink-0 h-screen bg-zinc-900/80 border-r border-zinc-800 p-6 flex flex-col relative z-20">

        <div className="flex items-center gap-3 mb-12">
          <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center">
            <LayoutDashboard className="w-6 h-6 text-white" />
          </div>

          <div>
            <h1 className="text-xl font-bold text-white">
              HabitFlow AI
            </h1>
            <p className="text-xs text-zinc-500">
              Personal Habit Coach
            </p>
          </div>
        </div>

        <p className="text-xs text-zinc-500 uppercase tracking-wider mb-4">
          Menu
        </p>

        <nav className="space-y-2">

          <SidebarButton
            active={currentView === 'dashboard'}
            onClick={() => setCurrentView('dashboard')}
            icon={<LayoutDashboard size={20} />}
            label="Dashboard"
          />

          <SidebarButton
            active={currentView === 'progress'}
            onClick={() => setCurrentView('progress')}
            icon={<Camera size={20} />}
            label="Progress"
          />

          <SidebarButton
            active={currentView === 'settings'}
            onClick={() => setCurrentView('settings')}
            icon={<SettingsIcon size={20} />}
            label="Settings"
          />

        </nav>

        <div className="mt-auto border-t border-zinc-800 pt-5">
          <p className="text-xs text-zinc-500">
            Powered by Gemini AI
          </p>
          <p className="text-sm text-zinc-400 mt-1">
            Build better habits.
          </p>
        </div>

      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0 overflow-y-auto relative z-10 scroll-smooth">

        <div className="max-w-7xl mx-auto min-h-full p-6 md:p-10">

          <AnimatePresence mode="wait">

            <motion.div
              key={currentView}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
              className="min-h-full"
            >

              {currentView === 'dashboard' && (
                <Dashboard
                userData={userData}
                setCurrentView={setCurrentView}
              />
              )}

              {currentView === 'progress' && <Progress />}

              {currentView === 'settings' && (
                <Settings userData={userData} />
              )}

            </motion.div>

          </AnimatePresence>

        </div>

      </main>

    </div>
  );
}

function SidebarButton({
  active,
  onClick,
  icon,
  label,
}: {
  active: boolean;
  onClick: () => void;
  icon: ReactNode;
  label: string;
}) {
  return (
    <button
      onClick={onClick}
      className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-colors ${
        active
          ? 'bg-blue-600 text-white'
          : 'text-zinc-400 hover:bg-zinc-800 hover:text-white'
      }`}
    >
      {icon}
      <span className="font-medium text-sm">
        {label}
      </span>
    </button>
  );
}