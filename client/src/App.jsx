import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import LoginPage from './pages/LoginPage';
import HostDashboard from './pages/HostDashboard';
import MemberDashboard from './pages/MemberDashboard';
import TransactionModal from './components/TransactionModal';
import MemberModal from './components/MemberModal';
import { membersApi } from './api';

function AppContent() {
  const { user, loading, isHost } = useAuth();
  const [globalTxModalOpen, setGlobalTxModalOpen] = useState(false);
  const [globalMemberModalOpen, setGlobalMemberModalOpen] = useState(false);
  const [membersList, setMembersList] = useState([]);

  const openAddTransaction = async () => {
    try {
      const res = await membersApi.getAll();
      setMembersList(res.members || []);
    } catch {
      // Fallback
    }
    setGlobalTxModalOpen(true);
  };

  const openAddMember = () => {
    setGlobalMemberModalOpen(true);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-emerald-500 border-t-transparent mb-4"></div>
          <p className="text-white text-sm font-semibold tracking-wide">Securing Family Savings Portal...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <LoginPage />;
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <Navbar 
        onOpenAddTransaction={isHost ? openAddTransaction : null} 
        onOpenAddMember={isHost ? openAddMember : null} 
      />

      <main className="flex-1">
        {isHost ? (
          <HostDashboard 
            onOpenAddTransaction={openAddTransaction} 
            onOpenAddMember={openAddMember} 
          />
        ) : (
          <MemberDashboard />
        )}
      </main>

      {/* Global Quick Action Modals */}
      {isHost && (
        <>
          <TransactionModal
            isOpen={globalTxModalOpen}
            onClose={() => setGlobalTxModalOpen(false)}
            onSuccess={() => {
              window.location.reload();
            }}
            members={membersList}
          />
          <MemberModal
            isOpen={globalMemberModalOpen}
            onClose={() => setGlobalMemberModalOpen(false)}
            onSuccess={() => {
              window.location.reload();
            }}
          />
        </>
      )}

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white py-6 mt-12 text-center text-xs text-slate-400">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>FamilyVault — Self-Help & Trust Savings Circle</span>
          <span>Role: <strong className="text-slate-700 font-semibold uppercase">{user.role}</strong> ({user.full_name})</span>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
