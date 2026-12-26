import React, { useState, useEffect } from 'react';
import { AdminLayout, AdminRoute } from './AdminLayout';
import { AdminLoginView } from './AdminLoginView';
import { AdminDashboardView } from './AdminDashboardView';
import { AdminCustomersView } from './AdminCustomersView';
import { AdminUsersView } from './AdminUsersView';
import { AdminMatrimonialView } from './AdminMatrimonialView';
import { AdminAstrologyView } from './AdminAstrologyView';
import { AdminAstrologyCustomersView } from './AdminAstrologyCustomersView';
import { AdminAstrologerPortalView } from './AdminAstrologerPortalView';
import { AdminGiftsStoreView } from './AdminGiftsStoreView';
import { AdminAstrologyStoreView } from './AdminAstrologyStoreView';
import { AdminAuditLogView } from './AdminAuditLogView';
import { apiService } from '../../services/apiService';
import { RefreshCw } from 'lucide-react';

export const AdminApp: React.FC = () => {
  const [currentRoute, setCurrentRoute] = useState<AdminRoute>(() => {
    if (typeof window !== 'undefined' && window.location.pathname.startsWith('/admin')) {
      const p = window.location.pathname as AdminRoute;
      return p === '/admin' ? '/admin/dashboard' : p;
    }
    return '/admin/dashboard';
  });

  const [admin, setAdmin] = useState<any | null>(null);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);

  // Sync route on popstate (browser back/forward)
  useEffect(() => {
    const handlePopState = () => {
      if (window.location.pathname.startsWith('/admin')) {
        const p = window.location.pathname as AdminRoute;
        setCurrentRoute(p === '/admin' ? '/admin/dashboard' : p);
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Check existing session on load (works via HttpOnly admin_session cookie or stored token)
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const data = await apiService.adminGetMe();
        setAdmin(data.admin);
      } catch {
        setAdmin(null);
      } finally {
        setIsCheckingAuth(false);
      }
    };

    void checkAuth();
  }, []);

  const navigate = (route: AdminRoute) => {
    setCurrentRoute(route);
    if (typeof window !== 'undefined') {
      window.history.pushState({}, '', route);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleLoginSuccess = (adminUser: any) => {
    setAdmin(adminUser);
    navigate('/admin/customers');
  };

  const handleLogout = async () => {
    await apiService.adminLogout();
    setAdmin(null);
    if (typeof window !== 'undefined') {
      window.history.pushState({}, '', '/admin/login');
    }
  };

  if (isCheckingAuth) {
    return (
      <div className="min-h-screen bg-neutral-950 flex flex-col items-center justify-center text-neutral-400 space-y-3">
        <RefreshCw className="w-8 h-8 animate-spin text-rose-500" />
        <p className="text-xs">Verifying administrator credentials...</p>
      </div>
    );
  }

  // Not authenticated or on /admin/login: Render AdminLoginView and redirect browser url to /admin/login
  if (!admin || (typeof window !== 'undefined' && window.location.pathname === '/admin/login')) {
    if (typeof window !== 'undefined' && !admin && window.location.pathname !== '/admin/login') {
      window.history.replaceState({}, '', '/admin/login');
    }
    return <AdminLoginView onLoginSuccess={handleLoginSuccess} />;
  }

  return (
    <AdminLayout
      currentRoute={currentRoute}
      navigate={navigate}
      admin={admin}
      onLogout={handleLogout}
    >
      {(currentRoute === '/admin' || currentRoute === '/admin/dashboard') && (
        <AdminDashboardView navigate={navigate} />
      )}
      {currentRoute === '/admin/customers' && <AdminCustomersView />}
      {currentRoute === '/admin/users' && <AdminUsersView />}
      {currentRoute === '/admin/matrimonial' && <AdminMatrimonialView />}
      {currentRoute === '/admin/astrology' && <AdminAstrologyView />}
      {currentRoute === '/admin/astrology-customers' && <AdminAstrologyCustomersView />}
      {currentRoute === '/admin/astrologer-portal' && <AdminAstrologerPortalView />}
      {currentRoute === '/admin/gifts-store' && <AdminGiftsStoreView />}
      {currentRoute === '/admin/astrology-store' && <AdminAstrologyStoreView />}
      {currentRoute === '/admin/audit-logs' && <AdminAuditLogView />}
    </AdminLayout>
  );
};
