import React from 'react';

export default function StatCard({ title, value, subtitle, icon: Icon, color = 'emerald', trend }) {
  const colorSchemes = {
    emerald: {
      bg: 'bg-white',
      border: 'border-slate-200 hover:border-emerald-300',
      iconBg: 'bg-emerald-50 text-emerald-600',
      valueColor: 'text-emerald-700'
    },
    blue: {
      bg: 'bg-white',
      border: 'border-slate-200 hover:border-blue-300',
      iconBg: 'bg-blue-50 text-blue-600',
      valueColor: 'text-blue-700'
    },
    amber: {
      bg: 'bg-white',
      border: 'border-slate-200 hover:border-amber-300',
      iconBg: 'bg-amber-50 text-amber-600',
      valueColor: 'text-amber-700'
    },
    rose: {
      bg: 'bg-white',
      border: 'border-slate-200 hover:border-rose-300',
      iconBg: 'bg-rose-50 text-rose-600',
      valueColor: 'text-rose-700'
    },
    indigo: {
      bg: 'bg-white',
      border: 'border-slate-200 hover:border-indigo-300',
      iconBg: 'bg-indigo-50 text-indigo-600',
      valueColor: 'text-indigo-700'
    }
  };

  const scheme = colorSchemes[color] || colorSchemes.emerald;

  return (
    <div className={`${scheme.bg} p-5 rounded-2xl border ${scheme.border} shadow-sm transition-all duration-200 hover:shadow-md relative overflow-hidden group`}>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{title}</p>
          <h3 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1 tracking-tight">
            {value}
          </h3>
          {subtitle && (
            <p className="text-xs text-slate-500 mt-1 flex items-center font-medium">
              {subtitle}
            </p>
          )}
        </div>
        {Icon && (
          <div className={`p-3.5 rounded-2xl ${scheme.iconBg} transition-transform duration-200 group-hover:scale-110 shadow-inner`}>
            <Icon className="h-6 w-6" />
          </div>
        )}
      </div>
    </div>
  );
}
