import React, { useState } from 'react';
import { TrendingUp, ArrowDownRight, ArrowUpRight } from 'lucide-react';

export default function SavingsChart({ trends = [] }) {
  const [hoveredIndex, setHoveredIndex] = useState(null);

  if (!trends || trends.length === 0) {
    return (
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm text-center text-slate-400 py-12">
        <TrendingUp className="h-8 w-8 mx-auto mb-2 opacity-40" />
        <p className="text-sm font-medium">No savings history recorded yet</p>
      </div>
    );
  }

  // Calculate max value for scaling
  const maxVal = Math.max(
    ...trends.map(t => Math.max(t.savings, t.withdrawals, 100)),
    500
  );

  const formatMonth = (str) => {
    try {
      const [year, month] = str.split('-');
      const date = new Date(year, parseInt(month) - 1, 1);
      return date.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
    } catch {
      return str;
    }
  };

  return (
    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-6 border-b border-slate-100 gap-2">
        <div>
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-emerald-600" />
            Group Monthly Savings & Withdrawals Flow
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">Historical breakdown of monthly collections vs member emergency withdrawals</p>
        </div>
        <div className="flex items-center gap-4 text-xs font-semibold">
          <span className="flex items-center gap-1.5 text-slate-700">
            <span className="h-3 w-3 rounded-md bg-emerald-500"></span>
            Savings & Deposits
          </span>
          <span className="flex items-center gap-1.5 text-slate-700">
            <span className="h-3 w-3 rounded-md bg-rose-400"></span>
            Withdrawals / Aid
          </span>
        </div>
      </div>

      {/* Chart visualization */}
      <div className="pt-6">
        <div className="h-60 flex items-end justify-between gap-2 sm:gap-4 px-2">
          {trends.map((item, idx) => {
            const savingsHeight = Math.max(8, (item.savings / maxVal) * 100);
            const withdrawalsHeight = Math.max(4, (item.withdrawals / maxVal) * 100);
            const isHovered = hoveredIndex === idx;

            return (
              <div
                key={item.month || idx}
                className="flex-1 flex flex-col items-center h-full justify-end relative group cursor-pointer"
                onMouseEnter={() => setHoveredIndex(idx)}
                onMouseLeave={() => setHoveredIndex(null)}
              >
                {/* Tooltip */}
                {isHovered && (
                  <div className="absolute -top-16 z-20 bg-slate-900 text-white text-xs rounded-lg py-1.5 px-3 shadow-xl whitespace-nowrap pointer-events-none transform -translate-x-1/2 left-1/2">
                    <div className="font-bold text-center border-b border-slate-700 pb-1 mb-1">
                      {formatMonth(item.month)}
                    </div>
                    <div className="text-emerald-300 flex items-center justify-between gap-3">
                      <span>Saved:</span> <span className="font-mono font-bold">₹{item.savings.toFixed(2)}</span>
                    </div>
                    <div className="text-rose-300 flex items-center justify-between gap-3">
                      <span>Withdrawn:</span> <span className="font-mono font-bold">₹{item.withdrawals.toFixed(2)}</span>
                    </div>
                    <div className="text-slate-300 flex items-center justify-between gap-3 pt-0.5 border-t border-slate-800 text-[10px]">
                      <span>Net:</span> <span className="font-mono">₹{item.net.toFixed(2)}</span>
                    </div>
                  </div>
                )}

                {/* Bars Container */}
                <div className="w-full flex justify-center items-end gap-1 sm:gap-2 h-full pb-1">
                  {/* Savings Bar */}
                  <div
                    style={{ height: `${savingsHeight}%` }}
                    className={`w-1/2 max-w-[28px] bg-gradient-to-t from-emerald-600 to-emerald-400 rounded-t-md transition-all duration-300 ${
                      isHovered ? 'brightness-110 ring-2 ring-emerald-300' : 'opacity-90'
                    }`}
                  />
                  {/* Withdrawals Bar */}
                  <div
                    style={{ height: item.withdrawals > 0 ? `${withdrawalsHeight}%` : '2px' }}
                    className={`w-1/2 max-w-[28px] rounded-t-md transition-all duration-300 ${
                      item.withdrawals > 0 
                        ? 'bg-gradient-to-t from-rose-500 to-rose-400 opacity-90' 
                        : 'bg-slate-100'
                    } ${isHovered && item.withdrawals > 0 ? 'brightness-110 ring-2 ring-rose-300' : ''}`}
                  />
                </div>

                {/* X Axis Label */}
                <div className="text-[11px] font-semibold text-slate-500 pt-2 border-t border-slate-200 w-full text-center truncate">
                  {formatMonth(item.month)}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
