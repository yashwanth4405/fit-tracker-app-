/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { supabase } from "./lib/supabaseClient";
import Auth from "./components/Auth";
import Dashboard from "./components/Dashboard_backup";

import { useEffect, useState } from "react";
import type { ReactNode } from "react";

import Onboarding from "./components/Onboarding";
import Progress from "./components/Progress";
import Settings from "./components/Settings";

import {
  LayoutDashboard,
  Camera,
  Settings as SettingsIcon,
} from "lucide-react";

import { motion, AnimatePresence } from "motion/react";

type View = "dashboard" | "progress" | "settings" | "onboarding";

type ProfileRow = {
  user_id: string;
  name: string | null;
  weight: number | null;
  weight_unit: string | null;
  height: number | null;
  height_unit: string | null;
  goal: string | null;
  photo_path: string | null;
  streak: number | null;
  last_check_in: string | null;
  reminder_time: string | null;
};

function profileRowToLocalProfile(row: ProfileRow, photoUrl: string) {
  return {
    name: row.name ?? "",
    weight: Number(row.weight ?? 0),
    weightUnit: row.weight_unit ?? "kg",
    height: Number(row.height ?? 0),
    heightUnit: row.height_unit ?? "cm",
    goal: row.goal ?? "",
    photoUrl,
    photoPath: row.photo_path,
    streak: row.streak ?? 0,
    lastCheckIn: row.last_check_in,
    reminderTime: row.reminder_time ?? "08:00",
  };
}

export default function App() {
  const [session, setSession] = useState<any>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [userData, setUserData] = useState<any>(null);
  const [currentView, setCurrentView] = useState<View>("dashboard");

  // Load the signed-in user's profile from Supabase.
  // If this account has no cloud profile yet, migrate its existing local profile once.
  const loadProfile = async (userId: string) => {
    const { data: cloudProfile, error: fetchError } = await supabase
      .from("profiles")
      .select("*")
      .eq("user_id", userId)
      .maybeSingle();

    if (fetchError) {
      throw fetchError;
    }

    let profileRow = cloudProfile as ProfileRow | null;

    if (!profileRow) {
      const savedProfileText = localStorage.getItem("HabitPilot AI_user_profile");

      if (!savedProfileText) {
        setUserData(null);
        return;
      }

      const savedProfile = JSON.parse(savedProfileText);

      // Preserve a legacy local profile by copying it to this user's cloud profile.
      let photoPath: string | null = savedProfile.photoPath ?? null;

      if (
        !photoPath &&
        typeof savedProfile.photoUrl === "string" &&
        savedProfile.photoUrl.startsWith("data:image/")
      ) {
        const photoResponse = await fetch(savedProfile.photoUrl);
        const photoBlob = await photoResponse.blob();
        const photoFile = new File(
          [photoBlob],
          `profile-migrated-${Date.now()}.jpg`,
          { type: photoBlob.type || "image/jpeg" }
        );

        photoPath = `${userId}/profile/${photoFile.name}`;

        const { error: uploadError } = await supabase.storage
          .from("HabitPilot AI-photos")
          .upload(photoPath, photoFile, {
            contentType: photoFile.type,
            upsert: true,
          });

        if (uploadError) throw uploadError;
      }

      const profileToSave = {
        user_id: userId,
        name: savedProfile.name ?? "",
        weight: Number(savedProfile.weight),
        weight_unit: savedProfile.weightUnit ?? "kg",
        height: Number(savedProfile.height),
        height_unit: savedProfile.heightUnit ?? "cm",
        goal: savedProfile.goal ?? "",
        photo_path: photoPath,
        streak: Number(savedProfile.streak ?? 0),
        last_check_in: savedProfile.lastCheckIn ?? null,
        reminder_time: savedProfile.reminderTime ?? "08:00",
      };

      const { data: insertedProfile, error: insertError } = await supabase
        .from("profiles")
        .upsert(profileToSave, { onConflict: "user_id" })
        .select("*")
        .single();

      if (insertError) throw insertError;
      profileRow = insertedProfile as ProfileRow;
    }

    let signedPhotoUrl = "";

    if (profileRow.photo_path) {
      const { data: signedPhoto, error: signedUrlError } = await supabase.storage
        .from("HabitPilot AI-photos")
        .createSignedUrl(profileRow.photo_path, 60 * 60);

      if (signedUrlError) {
        console.error("Unable to create profile photo URL:", signedUrlError);
      } else {
        signedPhotoUrl = signedPhoto.signedUrl;
      }
    }

    const normalizedProfile = profileRowToLocalProfile(
      profileRow,
      signedPhotoUrl
    );

    setUserData(normalizedProfile);

    // Cache only for compatibility with existing components during migration.
    localStorage.setItem(
      "HabitPilot AI_user_profile",
      JSON.stringify(normalizedProfile)
    );
  };

  // Watch the Supabase login session and load the matching cloud profile.
  useEffect(() => {
    let active = true;

    const handleSession = async (newSession: any) => {
      if (!active) return;

      setSession(newSession);

      if (!newSession?.user?.id) {
        setUserData(null);
        setCurrentView("dashboard");
        setAuthLoading(false);
        return;
      }

      setAuthLoading(true);

      try {
        await loadProfile(newSession.user.id);

        if (active) {
          const savedView = localStorage.getItem("HabitPilot AI_current_view");
          if (
            savedView === "dashboard" ||
            savedView === "progress" ||
            savedView === "settings"
          ) {
            setCurrentView(savedView);
          }
        }
      } catch (error) {
        console.error("Unable to load profile from Supabase:", error);
        if (active) {
          setUserData(null);
          alert(
            "Unable to load your cloud profile. Please check your internet connection and try again."
          );
        }
      } finally {
        if (active) setAuthLoading(false);
      }
    };

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, newSession) => {
      // Defer Supabase queries until after the auth callback completes.
      setTimeout(() => {
        void handleSession(newSession);
      }, 0);
    });

    supabase.auth.getSession().then(({ data, error }) => {
      if (error) {
        console.error("Unable to check session:", error);
        if (active) setAuthLoading(false);
        return;
      }

      void handleSession(data.session);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  // Save the selected app section for the next visit.
  useEffect(() => {
    if (
      currentView !== "onboarding" &&
      session?.user?.id
    ) {
      localStorage.setItem("HabitPilot AI_current_view", currentView);
    }
  }, [currentView, session]);

  if (authLoading) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center">
        <div className="text-center">
          <div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-zinc-400">Loading HabitPilot AI AI...</p>
        </div>
      </div>
    );
  }

  if (!session) {
    return <Auth />;
  }

  if (!userData || !userData.weight || !userData.height) {
    return (
      <Onboarding
        onComplete={() => {
          void loadProfile(session.user.id)
            .then(() => setCurrentView("dashboard"))
            .catch((error) => {
              console.error("Unable to refresh profile:", error);
              alert("Your profile was saved, but the app could not reload it. Please refresh the page.");
            });
        }}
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
      <aside className="hidden md:flex w-64 shrink-0 h-screen bg-zinc-900/80 border-r border-zinc-800 p-6 flex-col relative z-20">
        <div className="flex items-center gap-3 mb-12">
          <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center">
            <LayoutDashboard className="w-6 h-6 text-white" />
          </div>

          <div>
            <h1 className="text-xl font-bold text-white">HabitPilot AI AI</h1>
            <p className="text-xs text-zinc-500">Personal Habit Coach</p>
          </div>
        </div>

        <p className="text-xs text-zinc-500 uppercase tracking-wider mb-4">
          Menu
        </p>

        <nav className="space-y-2">
          <SidebarButton
            active={currentView === "dashboard"}
            onClick={() => setCurrentView("dashboard")}
            icon={<LayoutDashboard size={20} />}
            label="Dashboard"
          />

          <SidebarButton
            active={currentView === "progress"}
            onClick={() => setCurrentView("progress")}
            icon={<Camera size={20} />}
            label="Progress"
          />

          <SidebarButton
            active={currentView === "settings"}
            onClick={() => setCurrentView("settings")}
            icon={<SettingsIcon size={20} />}
            label="Settings"
          />
        </nav>

        <div className="mt-auto border-t border-zinc-800 pt-5">
          <p className="text-xs text-zinc-500">Powered by Gemini AI</p>
          <p className="text-sm text-zinc-400 mt-1">Build better habits.</p>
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
              {currentView === "dashboard" && (
                <Dashboard
                  userData={userData}
                  setCurrentView={setCurrentView}
                />
              )}

              {currentView === "progress" && <Progress />}

              {currentView === "settings" && (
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
          ? "bg-blue-600 text-white"
          : "text-zinc-400 hover:bg-zinc-800 hover:text-white"
      }`}
    >
      {icon}
      <span className="font-medium text-sm">{label}</span>
    </button>
  );
}
