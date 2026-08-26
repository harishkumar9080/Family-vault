import React, { useState, useEffect } from 'react';
import { 
  Vault, 
  TrendingUp, 
  ArrowDownRight, 
  ArrowUpRight, 
  Users, 
  PlusCircle, 
  UserPlus, 
  Search, 
  Filter, 
  Download, 
  Edit, 
  Trash2, 
  CheckCircle2, 
  AlertCircle,
  RefreshCw,
  Eye,
  Calendar,
  IndianRupee,
  NotebookPen
} from 'lucide-react';
import StatCard from '../components/StatCard';
import SavingsChart from '../components/SavingsChart';
import TransactionModal from '../components/TransactionModal';
import MemberModal from '../components/MemberModal';
import DeleteConfirmModal from '../components/DeleteConfirmModal';
import MonthlyNoteModal from '../components/MonthlyNoteModal';
import { membersApi, transactionsApi, statsApi } from '../api';

export default function HostDashboard({ onOpenAddTransaction, onOpenAddMember }) {
  const [summary, setSummary] = useState(null);
  const [trends, setTrends] = useState([]);
  const [members, setMembers] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [notification, setNotification] = useState(null);

  // Filter & Search states
  const [selectedType, setSelectedType] = useState('all');
  const [selectedMember, setSelectedMember] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');

  // Modals state
  const [txModalOpen, setTxModalOpen] = useState(false);
  const [txModalData, setTxModalData] = useState(null);
  const [memberModalOpen, setMemberModalOpen] = useState(false);
  const [memberModalData, setMemberModalData] = useState(null);

  // Delete modal state
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteItem, setDeleteItem] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Monthly notes modal state
  const [noteModalOpen, setNoteModalOpen] = useState(false);

  const showNotification = (message, type = 'success') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 4000);
  };

  const loadDashboardData = async () => {
    try {
      setRefreshing(true);
      const [sumRes, trendsRes, memRes, txRes] = await Promise.all([
        statsApi.getGroupSummary(),
        statsApi.getMonthlyTrends(),
        membersApi.getAll(),
        transactionsApi.getAll({ limit: 200 })
      ]);

      setSummary(sumRes.summary);
      setTrends(trendsRes.trends);
      setMembers(memRes.members);
      setTransactions(txRes.transactions);
    } catch (err) {
      showNotification(err.message || 'Failed to load dashboard data', 'error');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadDashboardData();
  }, []);

  // Filtered transactions
  const filteredTransactions = transactions.filter(t => {
    const matchesType = selectedType === 'all' || t.type === selectedType;
    const matchesMember = selectedMember === 'all' || String(t.user_id) === String(selectedMember);
    const matchesSearch = !searchTerm || 
      t.member_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (t.notes && t.notes.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (t.category && t.category.toLowerCase().includes(searchTerm.toLowerCase()));
    
    return matchesType && matchesMember && matchesSearch;
  });

  // Handlers for Add/Edit/Delete
  const handleOpenAddTx = (presetUserId = null, presetType = 'monthly_savings') => {
    setTxModalData(presetUserId ? { user_id: presetUserId, type: presetType } : null);
    setTxModalOpen(true);
  };

  const handleEditTx = (tx) => {
    setTxModalData(tx);
    setTxModalOpen(true);
  };

  const handleDeleteTxClick = (tx) => {
    setDeleteItem({
      type: 'transaction',
      id: tx.id,
      title: 'Delete Transaction Record',
      message: `Are you sure you want to permanently delete the ${tx.type.replace('_', ' ')} of ₹${tx.amount.toFixed(2)} for ${tx.member_name}?`
    });
    setDeleteModalOpen(true);
  };

  const handleOpenAddMember = () => {
    setMemberModalData(null);
    setMemberModalOpen(true);
  };

  const handleEditMember = (member) => {
    setMemberModalData(member);
    setMemberModalOpen(true);
  };

  const handleDeleteMemberClick = (member) => {
    setDeleteItem({
      type: 'member',
      id: member.id,
      title: `Delete Family Member "${member.full_name}"`,
      message: `Warning: Deleting ${member.full_name} will also permanently erase all their associated savings and withdrawal records. Continue?`
    });
    setDeleteModalOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!deleteItem) return;
    try {
      setDeleting(true);
      if (deleteItem.type === 'transaction') {
        const res = await transactionsApi.delete(deleteItem.id);
        showNotification(res.message || 'Transaction removed.');
      } else if (deleteItem.type === 'member') {
        const res = await membersApi.delete(deleteItem.id);
        showNotification(res.message || 'Member removed.');
      }
      setDeleteModalOpen(false);
      setDeleteItem(null);
      await loadDashboardData();
    } catch (err) {
      showNotification(err.message || 'Deletion failed.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  // CSV export function
  const handleExportCSV = () => {
    if (transactions.length === 0) return;
    const headers = ['Transaction ID', 'Date', 'Family Member', 'Username', 'Type', 'Amount (₹)', 'Category', 'Notes'];
    const rows = transactions.map(t => [
      t.id,
      t.date,
      `"${t.member_name.replace(/"/g, '""')}"`,
      t.member_username,
      t.type,
      t.amount.toFixed(2),
      `"${(t.category || '').replace(/"/g, '""')}"`,
      `"${(t.notes || '').replace(/"/g, '""')}"`
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Family_Savings_Ledger_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center">
        <div className="inline-block animate-spin rounded-full h-10 w-10 border-4 border-emerald-600 border-t-transparent mb-4"></div>
        <p className="text-sm font-semibold text-slate-500">Loading Family Vault Treasury...</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-in fade-in duration-300">
      {/* Toast Notification */}
      {notification && (
        <div className={`fixed top-20 right-6 z-50 p-4 rounded-2xl shadow-xl border flex items-center gap-3 animate-in slide-in-from-top-5 duration-200 ${
          notification.type === 'error'
            ? 'bg-rose-50 border-rose-200 text-rose-800'
            : 'bg-emerald-50 border-emerald-200 text-emerald-800'
        }`}>
          {notification.type === 'error' ? (
            <AlertCircle className="h-5 w-5 text-rose-600 shrink-0" />
          ) : (
            <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
          )}
          <span className="text-xs font-bold">{notification.message}</span>
        </div>
      )}

      {/* Hero Welcome Header & Action Buttons */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gradient-to-r from-emerald-900 via-slate-900 to-teal-950 p-6 sm:p-8 rounded-3xl text-white shadow-xl relative overflow-hidden">
        <div className="relative z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-emerald-300 text-xs font-bold uppercase tracking-wider mb-2 border border-white/10">
            <span>👑 Host / Administrator Panel</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Family Treasury & Savings Overview
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-2xl font-medium">
            Manage family contributions, record deposits & emergency withdrawals, and oversee individual savings goals.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-3 relative z-10">
          <button
            onClick={() => handleOpenAddTx(null, 'monthly_savings')}
            className="px-4 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs rounded-xl shadow-lg shadow-emerald-500/20 transition-all flex items-center gap-2 hover:scale-[1.02]"
          >
            <PlusCircle className="h-4 w-4" />
            <span>+ Log Savings / Deposit</span>
          </button>

          <button
            onClick={() => handleOpenAddTx(null, 'withdrawal')}
            className="px-4 py-2.5 bg-rose-500 hover:bg-rose-400 text-white font-bold text-xs rounded-xl shadow-lg shadow-rose-500/20 transition-all flex items-center gap-2 hover:scale-[1.02]"
          >
            <ArrowDownRight className="h-4 w-4" />
            <span>+ Record Withdrawal</span>
          </button>

          <button
            onClick={handleOpenAddMember}
            className="px-4 py-2.5 bg-white/10 hover:bg-white/20 border border-white/20 text-white font-bold text-xs rounded-xl transition-all flex items-center gap-2"
          >
            <UserPlus className="h-4 w-4" />
            <span>+ Add Member</span>
          </button>

          {/* Monthly Notes Button */}
          <button
            onClick={() => setNoteModalOpen(true)}
            className="px-4 py-2.5 bg-amber-500 hover:bg-amber-400 text-white font-bold text-xs rounded-xl shadow-lg shadow-amber-500/20 transition-all flex items-center gap-2 hover:scale-[1.02]"
            title="Write monthly group notes & meeting minutes"
          >
            <NotebookPen className="h-4 w-4" />
            <span>📝 Monthly Notes</span>
          </button>
        </div>
      </div>

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <StatCard
          title="Net Group Treasury"
          value={`₹${summary?.net_treasury?.toLocaleString('en-IN', { minimumFractionDigits: 2 }) || '0.00'}`}
          subtitle="Total available group funds"
          icon={Vault}
          color="emerald"
        />
        <StatCard
          title="Total Savings Deposited"
          value={`₹${summary?.total_savings?.toLocaleString('en-IN', { minimumFractionDigits: 2 }) || '0.00'}`}
          subtitle={`${summary?.total_transactions || 0} lifetime transactions logged`}
          icon={TrendingUp}
          color="indigo"
        />
        <StatCard
          title="Emergency Aid & Withdrawals"
          value={`₹${summary?.total_withdrawals?.toLocaleString('en-IN', { minimumFractionDigits: 2 }) || '0.00'}`}
          subtitle="Distributed for family emergency aid"
          icon={ArrowDownRight}
          color="rose"
        />
        <StatCard
          title="Active Family Members"
          value={`${summary?.active_members_count || 0}`}
          subtitle={`Monthly target: ₹${summary?.monthly_group_target?.toLocaleString('en-IN') || 0}/mo`}
          icon={Users}
          color="amber"
        />
      </div>

      {/* Monthly Trends Chart */}
      <SavingsChart trends={trends} />

      {/* Members & Individual Balances Section */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
              <Users className="h-5 w-5 text-emerald-600" />
              Family Members & Balance Breakdown
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Individual balances, target progress, and quick member management actions
            </p>
          </div>
          <button
            onClick={handleOpenAddMember}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-3.5 py-2 rounded-xl transition-colors self-start sm:self-auto"
          >
            <UserPlus className="h-3.5 w-3.5" />
            <span>Add Family Member</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/80 text-slate-500 font-bold uppercase tracking-wider border-b border-slate-100">
              <tr>
                <th className="py-3.5 px-6">Member</th>
                <th className="py-3.5 px-4">Role / Relation</th>
                <th className="py-3.5 px-4">Total Deposited</th>
                <th className="py-3.5 px-4">Total Withdrawn</th>
                <th className="py-3.5 px-4">Net Balance</th>
                <th className="py-3.5 px-4">Target Progress</th>
                <th className="py-3.5 px-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {members.map(m => (
                <tr key={m.id} className="hover:bg-slate-50/60 transition-colors">
                  <td className="py-4 px-6">
                    <div className="font-bold text-slate-900 text-sm">{m.full_name}</div>
                    <div className="text-[11px] text-slate-400 font-mono">@{m.username}</div>
                  </td>
                  <td className="py-4 px-4">
                    <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold ${
                      m.role === 'host'
                        ? 'bg-amber-100 text-amber-800 border border-amber-200'
                        : 'bg-slate-100 text-slate-700'
                    }`}>
                      {m.role === 'host' ? '👑 Host' : m.relationship || 'Member'}
                    </span>
                  </td>
                  <td className="py-4 px-4 text-emerald-700 font-bold font-mono">
                    +₹{m.total_deposited.toFixed(2)}
                  </td>
                  <td className="py-4 px-4 text-rose-600 font-bold font-mono">
                    {m.total_withdrawn > 0 ? `-₹${m.total_withdrawn.toFixed(2)}` : '₹0.00'}
                  </td>
                  <td className="py-4 px-4">
                    <span className="font-extrabold text-slate-900 text-sm font-mono">
                      ₹{m.net_balance.toFixed(2)}
                    </span>
                  </td>
                  <td className="py-4 px-4 min-w-[140px]">
                    <div className="flex items-center justify-between text-[11px] mb-1">
                      <span className="text-slate-500 font-semibold">{m.target_progress_pct}%</span>
                      <span className="text-slate-400 font-mono">₹{m.monthly_target}/mo</span>
                    </div>
                    <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                      <div
                        style={{ width: `${Math.min(100, m.target_progress_pct)}%` }}
                        className="bg-emerald-500 h-full rounded-full transition-all duration-500"
                      />
                    </div>
                  </td>
                  <td className="py-4 px-6 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        onClick={() => handleOpenAddTx(m.id, 'monthly_savings')}
                        title="Log savings for this member"
                        className="p-1.5 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 rounded-lg transition-colors text-xs font-bold flex items-center gap-1"
                      >
                        <PlusCircle className="h-3.5 w-3.5" />
                        <span className="hidden md:inline">Log</span>
                      </button>
                      <button
                        onClick={() => handleEditMember(m)}
                        title="Edit profile & settings"
                        className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                      >
                        <Edit className="h-4 w-4" />
                      </button>
                      {m.role !== 'host' && (
                        <button
                          onClick={() => handleDeleteMemberClick(m)}
                          title="Delete member"
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Master Transaction Ledger Section */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        {/* Header & Controls */}
        <div className="p-6 border-b border-slate-100 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
                <Vault className="h-5 w-5 text-emerald-600" />
                Master Group Transaction Ledger
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Complete record of all member deposits, monthly savings, and withdrawals
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={handleExportCSV}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700 transition-colors"
              >
                <Download className="h-3.5 w-3.5 text-slate-500" />
                <span>Export CSV</span>
              </button>
              <button
                onClick={loadDashboardData}
                disabled={refreshing}
                title="Refresh ledger"
                className="p-2 border border-slate-200 hover:bg-slate-50 rounded-xl text-slate-600 transition-colors"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>

          {/* Filters Bar */}
          <div className="grid grid-cols-1 sm:grid-cols-3 md:grid-cols-4 gap-3 pt-2">
            {/* Search Box */}
            <div className="relative sm:col-span-2 md:col-span-2">
              <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search notes, categories, or members..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all"
              />
            </div>

            {/* Filter by Member */}
            <div>
              <select
                value={selectedMember}
                onChange={(e) => setSelectedMember(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all"
              >
                <option value="all">All Family Members</option>
                {members.map(m => (
                  <option key={m.id} value={m.id}>{m.full_name}</option>
                ))}
              </select>
            </div>

            {/* Filter by Type */}
            <div>
              <select
                value={selectedType}
                onChange={(e) => setSelectedType(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all"
              >
                <option value="all">All Types</option>
                <option value="monthly_savings">Monthly Savings</option>
                <option value="deposit">Extra Deposits</option>
                <option value="withdrawal">Withdrawals / Aid</option>
              </select>
            </div>
          </div>
        </div>

        {/* Transactions Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/80 text-slate-500 font-bold uppercase tracking-wider border-b border-slate-100">
              <tr>
                <th className="py-3.5 px-6">Date</th>
                <th className="py-3.5 px-4">Member</th>
                <th className="py-3.5 px-4">Type</th>
                <th className="py-3.5 px-4">Category</th>
                <th className="py-3.5 px-4">Notes</th>
                <th className="py-3.5 px-4 text-right">Amount</th>
                <th className="py-3.5 px-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {filteredTransactions.length === 0 ? (
                <tr>
                  <td colSpan="7" className="py-10 text-center text-slate-400 font-medium">
                    No transactions match the selected criteria.
                  </td>
                </tr>
              ) : (
                filteredTransactions.map(tx => (
                  <tr key={tx.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3.5 px-6 text-slate-700 font-mono">
                      {tx.date}
                    </td>
                    <td className="py-3.5 px-4 font-bold text-slate-900">
                      {tx.member_name}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                        tx.type === 'monthly_savings'
                          ? 'bg-emerald-100 text-emerald-800'
                          : tx.type === 'deposit'
                          ? 'bg-teal-100 text-teal-800'
                          : 'bg-rose-100 text-rose-800'
                      }`}>
                        {tx.type === 'monthly_savings' ? 'Monthly Savings' : tx.type === 'deposit' ? 'Extra Deposit' : 'Withdrawal'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">
                      {tx.category || 'General'}
                    </td>
                    <td className="py-3.5 px-4 text-slate-500 max-w-xs truncate">
                      {tx.notes || '—'}
                    </td>
                    <td className={`py-3.5 px-4 text-right font-mono font-bold text-sm ${
                      tx.type === 'withdrawal' ? 'text-rose-600' : 'text-emerald-700'
                    }`}>
                      {tx.type === 'withdrawal' ? '-' : '+'}₹{tx.amount.toFixed(2)}
                    </td>
                    <td className="py-3.5 px-6 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => handleEditTx(tx)}
                          title="Edit transaction"
                          className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                        >
                          <Edit className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeleteTxClick(tx)}
                          title="Delete transaction"
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Transaction Modal */}
      <TransactionModal
        isOpen={txModalOpen}
        onClose={() => setTxModalOpen(false)}
        onSuccess={() => {
          showNotification(txModalData?.id ? 'Transaction updated.' : 'Transaction recorded successfully!');
          loadDashboardData();
        }}
        members={members}
        initialData={txModalData}
      />

      {/* Member Modal */}
      <MemberModal
        isOpen={memberModalOpen}
        onClose={() => setMemberModalOpen(false)}
        onSuccess={() => {
          showNotification(memberModalData?.id ? 'Member updated.' : 'New member added to family circle!');
          loadDashboardData();
        }}
        initialData={memberModalData}
      />

      {/* Delete Confirmation Modal */}
      <DeleteConfirmModal
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        onConfirm={handleConfirmDelete}
        title={deleteItem?.title}
        message={deleteItem?.message}
        loading={deleting}
      />

      {/* Monthly Notes Modal */}
      <MonthlyNoteModal
        isOpen={noteModalOpen}
        onClose={() => setNoteModalOpen(false)}
      />
    </div>
  );
}
