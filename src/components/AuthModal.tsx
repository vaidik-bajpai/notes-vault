"use client";

import React, { useState } from "react";
import { UserRole } from "@/types/database";
import { supabase } from "@/lib/supabase/client";
import { ShieldCheck, User, X, LogIn, UserPlus, KeyRound } from "lucide-react";

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentRole: UserRole;
  currentEmail: string;
  onRoleChange: (role: UserRole, email: string) => void;
}

export function AuthModal({
  isOpen,
  onClose,
  currentRole,
  currentEmail,
  onRoleChange,
}: AuthModalProps) {
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setLoading(true);

    try {
      if (isSignUp) {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
        });
        if (error) throw error;
        // Check profile
        if (data.user) {
          const { data: profile } = await supabase
            .from("profiles")
            .select("role")
            .eq("id", data.user.id)
            .single();

          onRoleChange((profile?.role as UserRole) || "admin", data.user.email || email);
          onClose();
        }
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (error) throw error;
        if (data.user) {
          const { data: profile } = await supabase
            .from("profiles")
            .select("role")
            .eq("id", data.user.id)
            .single();

          onRoleChange((profile?.role as UserRole) || "admin", data.user.email || email);
          onClose();
        }
      }
    } catch (err: any) {
      console.warn("Supabase auth notice:", err);
      setErrorMsg(
        err.message ||
          "Could not authenticate with Supabase. You can also use the Instant Role Switcher below for local testing."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border border-slate-200">
        {/* Modal Header */}
        <div className="p-6 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {isSignUp ? "Create ExamVault Account" : "Sign In to ExamVault"}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Admin account (edit & upload) or Read-Only account (study & download)
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <div className="p-6 space-y-5">
          {errorMsg && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-700">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleAuth} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg shadow-sm transition disabled:opacity-50 flex items-center justify-center space-x-1.5"
            >
              {isSignUp ? <UserPlus className="w-4 h-4" /> : <LogIn className="w-4 h-4" />}
              <span>{isSignUp ? "Sign Up" : "Sign In"}</span>
            </button>
          </form>

          <div className="text-center">
            <button
              type="button"
              onClick={() => setIsSignUp(!isSignUp)}
              className="text-xs text-blue-600 hover:underline"
            >
              {isSignUp ? "Already have an account? Sign In" : "Need an account? Sign Up"}
            </button>
          </div>

          {/* Quick Role Switcher for Pair Study / Local Dev Testing */}
          <div className="pt-4 border-t border-slate-100">
            <div className="flex items-center space-x-1 text-xs font-semibold text-slate-600 mb-2">
              <KeyRound className="w-3.5 h-3.5 text-blue-600" />
              <span>Quick Account & Role Switcher</span>
            </div>
            <p className="text-[11px] text-slate-400 mb-3">
              Switch between your Admin profile and your buddy's Read-Only profile with 1 click:
            </p>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  onRoleChange("admin", "admin@examvault.study");
                  onClose();
                }}
                className={`p-2.5 rounded-xl border text-left transition flex flex-col items-start ${
                  currentRole === "admin"
                    ? "border-blue-500 bg-blue-50/50"
                    : "border-slate-200 hover:bg-slate-50"
                }`}
              >
                <div className="flex items-center space-x-1 text-blue-600 font-bold text-xs mb-0.5">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Admin</span>
                </div>
                <span className="text-[10px] text-slate-500">
                  Full CRUD + Upload slides + AI extraction + In-place editor
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onRoleChange("viewer", "buddy@examvault.study");
                  onClose();
                }}
                className={`p-2.5 rounded-xl border text-left transition flex flex-col items-start ${
                  currentRole === "viewer"
                    ? "border-emerald-500 bg-emerald-50/50"
                    : "border-slate-200 hover:bg-slate-50"
                }`}
              >
                <div className="flex items-center space-x-1 text-emerald-600 font-bold text-xs mb-0.5">
                  <User className="w-3.5 h-3.5" />
                  <span>Read-Only</span>
                </div>
                <span className="text-[10px] text-slate-500">
                  Browse folders + Read notes + Download slides/notes
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
