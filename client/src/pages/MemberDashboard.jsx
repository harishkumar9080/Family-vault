import React, { useState, useEffect } from 'react';
import { 
  PiggyBank, 
  TrendingUp, 
  ArrowDownRight, 
  ArrowUpRight, 
  Target, 
  Users, 
  Calendar, 
  Search, 
  Download, 
  ShieldCheck,
  HeartHandshake,
  CheckCircle2,
  AlertCircle,
  FileText,
  Clock,
  IndianRupee
} from 'lucide-react';
import StatCard from '../components/StatCard';
import { statsApi, transactionsApi } from '../api';
import { useAuth } from '../context/AuthContext';

export default function MemberDashboard() {
  const { user } = useAuth();
  const [personalStats, setPersonalStats] = useState(null);
  const [groupSummary, setGroupSummary] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Filters
  const [selectedType, setSelectedType] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');

  const loadMemberData = async () => {
    try {
      setLoading(true);
      const [myRes, groupRes, txRes] = await Promise.all([
        statsApi.getMySummary(),
        statsApi.getGroupSummary(),
        transactionsApi.getAll({ limit: 100 })
      ]);

      setPersonalStats(myRes.personal);
      setGroupSummary(groupRes.summary);
      setTransactions(txRes.transactions);
    } catch (err) {
      setError(err.message || 'Failed to load your savings record.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMemberData();
  }, []);

  const filteredTransactions = transactions.filter(t => {
    const matchesType = selectedType === 'all' || t.type === selectedType;
    const matchesSearch = !searchTerm || 
      (t.notes && t.notes.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (t.category && t.category.toLowerCase().includes(searchTerm.toLowerCase()));
    return matchesType && matchesSearch;
  });

  const handleExportStatement = () => {
    if (transactions.length === 0) return;
    const headers = ['Date', 'Type', 'Amount (₹)', 'Category', 'Notes'];
    const rows = transactions.map(t => [
      t.date,
      t.type,
      t.amount.toFixed(2),
      `"${(t.category || '').replace(/"/g, '""')}"`,
      `"${(t.notes || '').replace(/"/g, '""')}"`
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `${user.username}_Savings_Statement_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center">
        <div className="inline-block animate-spin rounded-full h-10 w-10 border-4 border-emerald-600 border-t-transparent mb-4"></div>
        <p className="text-sm font-semibold text-slate-500">Loading your personal savings record...</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-in fade-in duration-300">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-emerald-800 via-teal-900 to-slate-900 p-6 sm:p-8 rounded-3xl text-white shadow-xl relative overflow-hidden">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-bold uppercase tracking-wider mb-2 border border-emerald-400/20">
              <span>👤 Family Member Portal</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Welcome back, {user?.full_name}!
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-xl font-medium">
              You are an active participant in our family self-help savings circle. Here is your personalized contribution history and family fund summary.
            </p>
          </div>

          {/* Quick Member Milestone Box */}
          <div className="bg-white/10 backdrop-blur-md p-4 sm:p-5 rounded-2xl border border-white/15 min-w-[240px]">
            <div className="flex items-center justify-between text-xs text-slate-300 mb-1">
              <span className="font-semibold">6-Month Milestone</span>
              <span className="font-bold text-emerald-300">{personalStats?.progress_pct}%</span>
            </div>
            <div className="w-full bg-black/20 h-2.5 rounded-full overflow-hidden mb-2">
              <div
                style={{ width: `${Math.min(100, personalStats?.progress_pct || 0)}%` }}
                className="bg-gradient-to-r from-emerald-400 to-teal-300 h-full rounded-full transition-all duration-500"
              />
            </div>
            <div className="flex items-center justify-between text-[11px] text-slate-300 font-medium">
              <span>Target: ₹{personalStats?.half_year_target || 6000}</span>
              <span>Saved: ₹{personalStats?.net_balance?.toFixed(2) || '0.00'}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Personal KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <StatCard
          title="My Total Savings"
          value={`₹${personalStats?.net_balance?.toLocaleString('en-IN', { minimumFractionDigits: 2 }) || '0.00'}`}
          subtitle={`Deposited ₹${personalStats?.total_saved?.toFixed(2) || '0.00'} in total`}
          icon={PiggyBank}
          color="emerald"
        />
        <StatCard
          title="Monthly Target"
          value={`₹${personalStats?.monthly_target || 1000}`}
          subtitle="Your monthly pledged savings"
          icon={Target}
          color="indigo"
        />
        <StatCard
          title="Emergency Aid Received"
          value={`₹${personalStats?.total_withdrawn?.toLocaleString('en-IN', { minimumFractionDigits: 2 }) || '0.00'}`}
          subtitle={personalStats?.total_withdrawn > 0 ? 'Assistance utilized' : 'No emergency aid taken'}
          icon={ArrowDownRight}
          color={personalStats?.total_withdrawn > 0 ? 'rose' : 'blue'}
        />
        <StatCard
          title="Family Treasury Pool"
          value={`₹${groupSummary?.net_treasury?.toLocaleString('en-IN', { minimumFractionDigits: 2 }) || '0.00'}`}
          subtitle={`${groupSummary?.active_members_count || 0} family members participating`}
          icon={Users}
          color="amber"
        />
      </div>

      {/* Group Transparency Snapshot Card */}
      <div className="bg-gradient-to-r from-slate-900 to-slate-800 p-6 rounded-3xl text-white shadow-md border border-slate-700">
        <div className="flex items-center gap-3 mb-4">
          <div className="h-10 w-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
            <HeartHandshake className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-base font-bold">Family Self-Help Group Performance</h3>
            <p className="text-xs text-slate-400">Total transparency and trust across our entire family circle</p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-2 border-t border-slate-700/60">
          <div>
            <span className="text-[11px] text-slate-400 block font-medium">Total Group Pool</span>
            <span className="text-lg font-bold text-emerald-400 font-mono">
              ₹{groupSummary?.net_treasury?.toLocaleString('en-IN', { minimumFractionDigits: 2 }) || '0.00'}
            </span>
          </div>
          <div>
            <span className="text-[11px] text-slate-400 block font-medium">Total Family Savings</span>
            <span className="text-lg font-bold text-white font-mono">
              ₹{groupSummary?.total_savings?.toLocaleString('en-IN', { minimumFractionDigits: 2 }) || '0.00'}
            </span>
          </div>
          <div>
            <span className="text-[11px] text-slate-400 block font-medium">Emergency Aid Distributed</span>
            <span className="text-lg font-bold text-rose-400 font-mono">
              ₹{groupSummary?.total_withdrawals?.toLocaleString('en-IN', { minimumFractionDigits: 2 }) || '0.00'}
            </span>
          </div>
          <div>
            <span className="text-[11px] text-slate-400 block font-medium">Monthly Target Goal</span>
            <span className="text-lg font-bold text-amber-400 font-mono">
              ₹{groupSummary?.monthly_group_target?.toLocaleString('en-IN') || 0}/mo
            </span>
          </div>
        </div>
      </div>

      {/* Personal Transaction History Ledger (Read-Only) */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        {/* Header & Controls */}
        <div className="p-6 border-b border-slate-100 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
                <FileText className="h-5 w-5 text-emerald-600" />
                My Savings & Transaction History
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Official chronological log of all your contributions and emergency assistance
              </p>
            </div>
            <button
              onClick={handleExportStatement}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700 transition-colors self-start sm:self-auto"
            >
              <Download className="h-3.5 w-3.5 text-slate-500" />
              <span>Download Statement</span>
            </button>
          </div>

          {/* Filter and Search */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            <div className="relative">
              <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search notes or category..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all"
              />
            </div>

            <div>
              <select
                value={selectedType}
                onChange={(e) => setSelectedType(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all"
              >
                <option value="all">All My Transactions</option>
                <option value="monthly_savings">Monthly Regular Savings</option>
                <option value="deposit">Extra Deposits</option>
                <option value="withdrawal">Emergency Withdrawals / Aid</option>
              </select>
            </div>
          </div>
        </div>

        {/* Transactions Table (Read-Only) */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/80 text-slate-500 font-bold uppercase tracking-wider border-b border-slate-100">
              <tr>
                <th className="py-3.5 px-6">Date</th>
                <th className="py-3.5 px-4">Transaction Type</th>
                <th className="py-3.5 px-4">Category</th>
                <th className="py-3.5 px-4">Description / Notes</th>
                <th className="py-3.5 px-6 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {filteredTransactions.length === 0 ? (
                <tr>
                  <td colSpan="5" className="py-12 text-center text-slate-400 font-medium">
                    No transactions found matching your criteria.
                  </td>
                </tr>
              ) : (
                filteredTransactions.map(tx => (
                  <tr key={tx.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3.5 px-6 text-slate-700 font-mono flex items-center gap-2">
                      <Calendar className="h-3.5 w-3.5 text-slate-400" />
                      {tx.date}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                        tx.type === 'monthly_savings'
                          ? 'bg-emerald-100 text-emerald-800'
                          : tx.type === 'deposit'
                          ? 'bg-teal-100 text-teal-800'
                          : 'bg-rose-100 text-rose-800'
                      }`}>
                        {tx.type === 'monthly_savings' ? 'Monthly Savings' : tx.type === 'deposit' ? 'Extra Deposit' : 'Emergency Withdrawal'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 font-semibold">
                      {tx.category || 'General Savings'}
                    </td>
                    <td className="py-3.5 px-4 text-slate-500 max-w-sm">
                      {tx.notes || '—'}
                    </td>
                    <td className={`py-3.5 px-6 text-right font-mono font-bold text-sm ${
                      tx.type === 'withdrawal' ? 'text-rose-600' : 'text-emerald-700'
                    }`}>
                      {tx.type === 'withdrawal' ? '-' : '+'}₹{tx.amount.toFixed(2)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
