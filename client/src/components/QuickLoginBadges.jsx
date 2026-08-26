import React, { useEffect, useState } from 'react';
import { Shield, User, Sparkles, UserPlus } from 'lucide-react';
import { authApi } from '../api';

export default function QuickLoginBadges({ onSelectUser }) {
  const [accounts, setAccounts] = useState([]);

  useEffect(() => {
    async function loadAccounts() {
      try {
        const res = await authApi.getDemoUsers();
        setAccounts(res.demoUsers || []);
      } catch (err) {
        // Fallback default admin
        setAccounts([
          { id: 1, full_name: 'Marimuthupandi .M', username: 'admin', role: 'host', relationship: 'Host' }
        ]);
      }
    }
    loadAccounts();
  }, []);

  if (accounts.length === 0) return null;

  return (
    <div className="mt-6 pt-6 border-t border-slate-100">
      <div className="flex items-center justify-between mb-3">
        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
          <Sparkles className="h-3.5 w-3.5 text-amber-500" />
          Quick Demo Accounts
        </span>
        <span className="text-[11px] text-slate-400">Click to autofill</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {accounts.map(acc => {
          const isHost = acc.role === 'host';
          const defaultPass = isHost ? 'admin123' : 'member123';

          return (
            <button
              key={acc.id || acc.username}
              type="button"
              onClick={() => onSelectUser(acc.username, defaultPass)}
              className="flex items-center gap-2.5 p-2.5 rounded-xl border border-slate-200 hover:border-emerald-400 bg-white hover:bg-emerald-50/50 text-left transition-all group shadow-sm hover:shadow"
            >
              <div className={`h-8 w-8 rounded-lg flex items-center justify-center shrink-0 ${
                isHost
                  ? 'bg-amber-100 text-amber-800'
                  : 'bg-emerald-100 text-emerald-800'
              }`}>
                {isHost ? <Shield className="h-4 w-4" /> : <User className="h-4 w-4" />}
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-slate-900 group-hover:text-emerald-700 truncate">
                  {acc.full_name}
                </div>
                <div className="text-[10px] text-slate-500 font-medium truncate">
                  {isHost ? '👑 Host / Admin' : `👤 ${acc.relationship || 'Member'}`} (@{acc.username})
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
