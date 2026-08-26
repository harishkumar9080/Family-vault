import React from 'react';
import { useAuth } from '../context/AuthContext';
import { Shield, User, LogOut, Coins, HeartHandshake, Sparkles } from 'lucide-react';

export default function Navbar({ onOpenAddTransaction, onOpenAddMember }) {
  const { user, logout, isHost } = useAuth();

  if (!user) return null;

  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo / Brand */}
          <div className="flex items-center space-x-3">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-500 flex items-center justify-center text-white shadow-md shadow-emerald-500/20">
              <Coins className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="font-bold text-lg text-slate-900 tracking-tight">FamilyVault</span>
                <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                  SHG Savings
                </span>
              </div>
              <p className="text-xs text-slate-500 hidden sm:block">Family Self-Help & Trust Circle</p>
            </div>
          </div>

          {/* User Profile & Actions */}
          <div className="flex items-center space-x-3 sm:space-x-4">
            {isHost && (
              <div className="hidden md:flex items-center space-x-2">
                {onOpenAddTransaction && (
                  <button
                    onClick={onOpenAddTransaction}
                    className="inline-flex items-center space-x-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg transition-colors shadow-sm"
                  >
                    <span>+ Log Transaction</span>
                  </button>
                )}
                {onOpenAddMember && (
                  <button
                    onClick={onOpenAddMember}
                    className="inline-flex items-center space-x-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg transition-colors"
                  >
                    <span>+ Add Member</span>
                  </button>
                )}
              </div>
            )}

            {/* Role & Name Badge */}
            <div className="flex items-center space-x-2.5 bg-slate-50 border border-slate-200 py-1 px-3 rounded-full">
              <div className={`h-7 w-7 rounded-full flex items-center justify-center text-xs font-bold ${
                isHost 
                  ? 'bg-amber-100 text-amber-800 border border-amber-300' 
                  : 'bg-indigo-100 text-indigo-800 border border-indigo-300'
              }`}>
                {isHost ? <Shield className="h-3.5 w-3.5" /> : <User className="h-3.5 w-3.5" />}
              </div>
              <div className="text-left">
                <div className="text-xs font-bold text-slate-900 leading-none">{user.full_name}</div>
                <div className="text-[10px] text-slate-500 font-medium leading-tight">
                  {isHost ? 'Host / Admin' : (user.relationship || 'Member')}
                </div>
              </div>
            </div>

            {/* Logout Button */}
            <button
              onClick={logout}
              title="Sign Out"
              className="p-2 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
