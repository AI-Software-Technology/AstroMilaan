import React from 'react';
import { 
  LayoutDashboard, 
  Users, 
  Heart, 
  Sparkles, 
  GraduationCap, 
  Gift, 
  Gem, 
  ScrollText, 
  LogOut, 
  ShieldCheck, 
  ExternalLink,
  Menu,
  X
} from 'lucide-react';
import { apiService } from '../../services/apiService';

export type AdminRoute = 
  | '/admin'
  | '/admin/dashboard'
  | '/admin/customers'
  | '/admin/users'
  | '/admin/matrimonial'
  | '/admin/astrology'
  | '/admin/astrology-customers'
  | '/admin/astrologer-portal'
  | '/admin/gifts-store'
  | '/admin/astrology-store'
  | '/admin/audit-logs';

interface AdminLayoutProps {
  currentRoute: AdminRoute;
  navigate: (route: AdminRoute) => void;
  admin: { id: string; email: string; name: string; role: string } | null;
  onLogout: () => void;
  children: React.ReactNode;
}

export const AdminLayout: React.FC<AdminLayoutProps> = ({
  currentRoute,
  navigate,
  admin,
  onLogout,
  children
}) => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = React.useState(false);

  const navItems = [
    {
      route: '/admin/dashboard' as AdminRoute,
      label: 'Dashboard Overview',
      icon: LayoutDashboard,
      section: 'main'
    },
    {
      route: '/admin/customers' as AdminRoute,
      label: 'Customer Management',
      icon: Users,
      section: 'main'
    },
    {
      route: '/admin/users' as AdminRoute,
      label: 'User & Profile Directory',
      icon: Users,
      section: 'main'
    },
    {
      route: '/admin/matrimonial' as AdminRoute,
      label: 'Matrimonial Management',
      icon: Heart,
      section: 'experiences'
    },
    {
      route: '/admin/astrology' as AdminRoute,
      label: 'Astrology Operations',
      icon: Sparkles,
      section: 'experiences'
    },
    {
      route: '/admin/astrology-customers' as AdminRoute,
      label: 'Astrology Management',
      icon: Users,
      section: 'experiences'
    },
    {
      route: '/admin/astrologer-portal' as AdminRoute,
      label: 'Astrologer Applications',
      icon: GraduationCap,
      section: 'experiences'
    },
    {
      route: '/admin/gifts-store' as AdminRoute,
      label: 'Gifts Store E-Commerce',
      icon: Gift,
      section: 'stores'
    },
    {
      route: '/admin/astrology-store' as AdminRoute,
      label: 'Astrology Store Mgmt',
      icon: Gem,
      section: 'stores'
    },
    {
      route: '/admin/audit-logs' as AdminRoute,
      label: 'Security & Audit Trail',
      icon: ScrollText,
      section: 'system'
    }
  ];

  const handleNavClick = (route: AdminRoute) => {
    navigate(route);
    setIsMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-neutral-900 text-neutral-100 flex flex-col md:flex-row antialiased">
      {/* Mobile Top Header */}
      <div className="md:hidden flex items-center justify-between p-4 bg-neutral-950 border-b border-neutral-800">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-rose-600 to-amber-500 flex items-center justify-center font-bold text-white text-sm shadow-md">
            AP
          </div>
          <span className="font-serif font-bold text-lg tracking-wide text-white">Central Admin</span>
        </div>
        <button
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          className="p-2 text-neutral-400 hover:text-white rounded-lg bg-neutral-900 border border-neutral-800"
          aria-label="Toggle Navigation"
        >
          {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Sidebar Navigation */}
      <aside className={`
        fixed inset-y-0 left-0 z-40 w-64 bg-neutral-950 border-r border-neutral-800/80 p-5 flex flex-col justify-between
        transform transition-transform duration-200 ease-in-out md:translate-x-0 md:static
        ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        <div className="space-y-6">
          {/* Brand & Portal Label */}
          <div className="flex items-center gap-3 px-2 py-1">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-rose-600 via-pink-600 to-amber-500 flex items-center justify-center font-bold text-white shadow-md shadow-rose-900/30">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="font-serif text-lg font-bold text-white tracking-tight leading-tight">Admin Console</div>
              <div className="text-[11px] font-medium text-neutral-400 uppercase tracking-wider">Unified Platform</div>
            </div>
          </div>

          {/* Admin User Profile Card */}
          {admin && (
            <div className="p-3 rounded-xl bg-neutral-900/90 border border-neutral-800 flex items-center justify-between">
              <div className="truncate">
                <div className="text-xs font-semibold text-white truncate">{admin.name}</div>
                <div className="text-[11px] text-neutral-400 truncate">{admin.email}</div>
              </div>
              <span className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded-full tracking-wide shrink-0 ${
                admin.role === 'super_admin' 
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' 
                  : 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
              }`}>
                {admin.role === 'super_admin' ? 'Super Admin' : 'Admin'}
              </span>
            </div>
          )}

          {/* Nav Links */}
          <nav className="space-y-1.5 pt-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = currentRoute === item.route || (item.route === '/admin/dashboard' && currentRoute === '/admin');

              return (
                <button
                  key={item.route}
                  onClick={() => handleNavClick(item.route)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium tracking-wide transition-all duration-150 cursor-pointer text-left ${
                    isActive
                      ? 'bg-gradient-to-r from-rose-600/20 to-amber-600/10 text-white font-semibold border border-rose-500/30 shadow-xs'
                      : 'text-neutral-400 hover:text-neutral-200 hover:bg-neutral-900 border border-transparent'
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-rose-400' : 'text-neutral-500'}`} />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Actions */}
        <div className="pt-6 border-t border-neutral-800/80 space-y-2">
          <a
            href="/"
            className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs text-neutral-400 hover:text-white hover:bg-neutral-900 transition-colors"
          >
            <span>Open Public Platform</span>
            <ExternalLink className="w-3.5 h-3.5 text-neutral-500" />
          </a>

          <button
            onClick={onLogout}
            className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs font-medium text-rose-400 hover:text-rose-300 hover:bg-rose-950/40 border border-rose-900/30 transition-all cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out Admin</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 overflow-y-auto bg-neutral-900 p-4 sm:p-6 lg:p-8">
        <div className="max-w-7xl mx-auto">
          {children}
        </div>
      </main>
    </div>
  );
};
