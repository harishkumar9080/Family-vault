import React, { useState, useEffect } from 'react';
import { X, IndianRupee, Calendar, User, Tag, FileText, CheckCircle2, AlertCircle } from 'lucide-react';
import { transactionsApi } from '../api';

export default function TransactionModal({ isOpen, onClose, onSuccess, members = [], initialData = null }) {
  const [formData, setFormData] = useState({
    user_id: '',
    date: new Date().toISOString().split('T')[0],
    amount: '',
    type: 'monthly_savings',
    notes: '',
    category: 'Monthly Pool'
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (initialData) {
      setFormData({
        user_id: initialData.user_id || '',
        date: initialData.date || new Date().toISOString().split('T')[0],
        amount: initialData.amount || '',
        type: initialData.type || 'monthly_savings',
        notes: initialData.notes || '',
        category: initialData.category || 'Monthly Pool'
      });
    } else {
      setFormData({
        user_id: members.length > 0 ? members[0].id : '',
        date: new Date().toISOString().split('T')[0],
        amount: '',
        type: 'monthly_savings',
        notes: '',
        category: 'Monthly Pool'
      });
    }
    setError('');
  }, [initialData, members, isOpen]);

  if (!isOpen) return null;

  const isEdit = Boolean(initialData?.id);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!formData.user_id) {
      setError('Please select a family member.');
      return;
    }

    const numAmount = parseFloat(formData.amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      setError('Please enter a valid positive amount.');
      return;
    }

    try {
      setLoading(true);
      if (isEdit) {
        await transactionsApi.update(initialData.id, {
          ...formData,
          amount: numAmount
        });
      } else {
        await transactionsApi.create({
          ...formData,
          amount: numAmount
        });
      }
      onSuccess?.();
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to save transaction.');
    } finally {
      setLoading(false);
    }
  };

  const handleTypeChange = (newType) => {
    let defaultCat = 'Monthly Pool';
    if (newType === 'withdrawal') defaultCat = 'Emergency Aid';
    if (newType === 'deposit') defaultCat = 'Special Fund';
    setFormData(prev => ({
      ...prev,
      type: newType,
      category: defaultCat
    }));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl shadow-2xl max-w-lg w-full overflow-hidden border border-slate-100">
        {/* Header */}
        <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">
              {isEdit ? 'Edit Transaction Record' : 'Record New Entry'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {isEdit ? 'Update existing savings or withdrawal entry' : 'Log a deposit, monthly savings, or withdrawal for a member'}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-full transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-center gap-2 text-rose-700 text-xs font-semibold">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Transaction Type Segmented Toggle */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wider">
              Transaction Type
            </label>
            <div className="grid grid-cols-3 gap-2 bg-slate-100 p-1.5 rounded-2xl">
              <button
                type="button"
                onClick={() => handleTypeChange('monthly_savings')}
                className={`py-2 px-3 text-xs font-bold rounded-xl transition-all ${
                  formData.type === 'monthly_savings'
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Monthly Savings
              </button>
              <button
                type="button"
                onClick={() => handleTypeChange('deposit')}
                className={`py-2 px-3 text-xs font-bold rounded-xl transition-all ${
                  formData.type === 'deposit'
                    ? 'bg-teal-600 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Extra Deposit
              </button>
              <button
                type="button"
                onClick={() => handleTypeChange('withdrawal')}
                className={`py-2 px-3 text-xs font-bold rounded-xl transition-all ${
                  formData.type === 'withdrawal'
                    ? 'bg-rose-600 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Withdrawal / Aid
              </button>
            </div>
          </div>

          {/* Member Selection */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wider">
              Family Member
            </label>
            <div className="relative">
              <User className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
              <select
                value={formData.user_id}
                onChange={(e) => setFormData({ ...formData, user_id: e.target.value })}
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all"
                required
              >
                <option value="">-- Select Member --</option>
                {members.map(m => (
                  <option key={m.id} value={m.id}>
                    {m.full_name} ({m.relationship || (m.role === 'host' ? 'Host' : 'Member')})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Amount and Date (Two columns) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wider">
                Amount (₹ INR)
              </label>
              <div className="relative">
                <IndianRupee className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  placeholder="0.00"
                  value={formData.amount}
                  onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all font-mono"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wider">
                Date
              </label>
              <div className="relative">
                <Calendar className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                <input
                  type="date"
                  value={formData.date}
                  onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all"
                  required
                />
              </div>
            </div>
          </div>

          {/* Category */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wider">
              Category
            </label>
            <div className="relative">
              <Tag className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                list="category-suggestions"
                placeholder="e.g., Monthly Pool, Emergency Aid, Celebration Fund"
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all"
              />
              <datalist id="category-suggestions">
                <option value="Monthly Pool" />
                <option value="Special Fund" />
                <option value="Emergency Aid" />
                <option value="Education Aid" />
                <option value="Festival Savings" />
                <option value="Family Business" />
              </datalist>
            </div>
          </div>

          {/* Notes / Purpose */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wider">
              Notes / Description (Optional)
            </label>
            <div className="relative">
              <FileText className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
              <textarea
                rows="2"
                placeholder="Add details, reason for withdrawal, payment confirmation note..."
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all resize-none"
              />
            </div>
          </div>

          {/* Submit Actions */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 text-xs font-bold text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className={`px-5 py-2.5 rounded-xl text-xs font-bold text-white shadow-md transition-all flex items-center gap-2 ${
                formData.type === 'withdrawal'
                  ? 'bg-rose-600 hover:bg-rose-700 shadow-rose-500/20'
                  : 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-500/20'
              } ${loading ? 'opacity-70 cursor-not-allowed' : ''}`}
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>{loading ? 'Saving...' : (isEdit ? 'Save Changes' : 'Confirm & Save')}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
