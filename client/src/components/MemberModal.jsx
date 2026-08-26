import React, { useState, useEffect } from 'react';
import { X, User, Lock, Phone, Target, Heart, CheckCircle2, AlertCircle, Shield } from 'lucide-react';
import { membersApi } from '../api';

export default function MemberModal({ isOpen, onClose, onSuccess, initialData = null }) {
  const [formData, setFormData] = useState({
    full_name: '',
    username: '',
    password: '',
    role: 'member',
    relationship: 'Family Member',
    phone: '',
    monthly_target: 100.0,
    joined_date: new Date().toISOString().split('T')[0]
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (initialData) {
      setFormData({
        full_name: initialData.full_name || '',
        username: initialData.username || '',
        password: '', // Blank unless Host wants to reset
        role: initialData.role || 'member',
        relationship: initialData.relationship || 'Family Member',
        phone: initialData.phone || '',
        monthly_target: initialData.monthly_target || 100.0,
        joined_date: initialData.joined_date || new Date().toISOString().split('T')[0]
      });
    } else {
      setFormData({
        full_name: '',
        username: '',
        password: 'member123',
        role: 'member',
        relationship: 'Family Member',
        phone: '',
        monthly_target: 100.0,
        joined_date: new Date().toISOString().split('T')[0]
      });
    }
    setError('');
  }, [initialData, isOpen]);

  if (!isOpen) return null;

  const isEdit = Boolean(initialData?.id);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!formData.full_name.trim() || !formData.username.trim()) {
      setError('Full Name and Username are required.');
      return;
    }

    if (!isEdit && !formData.password.trim()) {
      setError('Password is required for new members.');
      return;
    }

    try {
      setLoading(true);
      if (isEdit) {
        await membersApi.update(initialData.id, formData);
      } else {
        await membersApi.create(formData);
      }
      onSuccess?.();
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to save family member.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl shadow-2xl max-w-lg w-full overflow-hidden border border-slate-100">
        {/* Header */}
        <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">
              {isEdit ? 'Edit Member Profile' : 'Add New Family Member'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {isEdit ? 'Update member details, relationship or savings goal' : 'Enroll a new relative into the savings group'}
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

          {/* Full Name & Username */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wider">
                Full Name
              </label>
              <div className="relative">
                <User className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="e.g. David Miller"
                  value={formData.full_name}
                  onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wider">
                Username (Login ID)
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-3 text-sm text-slate-400 font-mono">@</span>
                <input
                  type="text"
                  placeholder="e.g. david"
                  value={formData.username}
                  onChange={(e) => setFormData({ ...formData, username: e.target.value.toLowerCase() })}
                  className="w-full pl-9 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all font-mono lowercase"
                  required
                />
              </div>
            </div>
          </div>

          {/* Password (or Reset Password) */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wider">
              {isEdit ? 'Reset Password (leave empty to keep unchanged)' : 'Login Password'}
            </label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                placeholder={isEdit ? 'Enter new password or leave blank' : 'e.g. member123'}
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all font-mono"
                required={!isEdit}
              />
            </div>
          </div>

          {/* Relationship & Role */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wider">
                Relationship / Role Note
              </label>
              <div className="relative">
                <Heart className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  list="relationship-suggestions"
                  placeholder="e.g. Daughter, Son, Aunt"
                  value={formData.relationship}
                  onChange={(e) => setFormData({ ...formData, relationship: e.target.value })}
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all"
                />
                <datalist id="relationship-suggestions">
                  <option value="Host / Patriarch" />
                  <option value="Elder Daughter" />
                  <option value="Son" />
                  <option value="Daughter-in-law" />
                  <option value="Son-in-law" />
                  <option value="Grandson" />
                  <option value="Granddaughter" />
                  <option value="Sister / Aunt" />
                  <option value="Brother / Uncle" />
                  <option value="Cousin" />
                </datalist>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wider">
                Account Access Role
              </label>
              <div className="relative">
                <Shield className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                <select
                  value={formData.role}
                  onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all"
                >
                  <option value="member">Family Member (Read-only)</option>
                  <option value="host">Host (Admin & Data Entry)</option>
                </select>
              </div>
            </div>
          </div>

          {/* Monthly Target & Phone */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wider">
                Monthly Target (₹)
              </label>
              <div className="relative">
                <Target className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                <input
                  type="number"
                  step="5"
                  min="0"
                  placeholder="100.00"
                  value={formData.monthly_target}
                  onChange={(e) => setFormData({ ...formData, monthly_target: e.target.value })}
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wider">
                Phone Number (Optional)
              </label>
              <div className="relative">
                <Phone className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                <input
                  type="tel"
                  placeholder="+1 (555) 000-0000"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all"
                />
              </div>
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
              className={`px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 shadow-md shadow-emerald-500/20 transition-all flex items-center gap-2 ${
                loading ? 'opacity-70 cursor-not-allowed' : ''
              }`}
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>{loading ? 'Saving...' : (isEdit ? 'Update Member' : 'Add Member')}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
