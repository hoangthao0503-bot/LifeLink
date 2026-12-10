import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Activity,
  Building2,
  CalendarHeart,
  Droplets,
  HeartPulse,
  Hospital,
  LayoutDashboard,
  LogOut,
  Menu,
  PackageCheck,
  ShieldCheck,
  Stethoscope,
  Users,
  Warehouse,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ROLE_LABELS, UserRole } from '../types';

interface NavItem {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  roles: UserRole[];
}

const NAV_ITEMS: NavItem[] = [
  {
    to: '/donor',
    label: 'Hồ sơ & Lịch sử hiến máu',
    icon: HeartPulse,
    roles: ['DONOR'],
  },
  {
    to: '/admin',
    label: 'Quản trị & Thống kê',
    icon: LayoutDashboard,
    roles: ['ADMIN'],
  },
  {
    to: '/medical',
    label: 'Khám sàng lọc & Xét nghiệm',
    icon: Stethoscope,
    roles: ['MEDICAL_STAFF', 'ADMIN'],
  },
  {
    to: '/inventory',
    label: 'Kho máu & Cấp phát FEFO',
    icon: PackageCheck,
    roles: ['INVENTORY_STAFF', 'MEDICAL_STAFF', 'ADMIN'],
  },
  {
    to: '/hospital',
    label: 'Yêu cầu cấp phát máu',
    icon: Hospital,
    roles: ['HOSPITAL', 'ADMIN'],
  },
  {
    to: '/donors',
    label: 'Tra cứu Người hiến máu',
    icon: Users,
    roles: ['MEDICAL_STAFF', 'INVENTORY_STAFF', 'ADMIN'],
  },
  {
    to: '/campaigns',
    label: 'Chiến dịch hiến máu',
    icon: CalendarHeart,
    roles: ['DONOR', 'MEDICAL_STAFF', 'INVENTORY_STAFF', 'ADMIN'],
  },
];

interface RoleTheme {
  mode: 'topbar' | 'sidebar';
  portalName: string;
  portalSubtitle: string;
  headerSubtitle: string;
  logoBg: string;
  badgeCls: string;
  sidebarCls: string;
  sidebarBorder: string;
  navActiveCls: string;
  navIdleCls: string;
  avatarCls: string;
  pageBg: string;
  PortalIcon: React.ComponentType<{ className?: string }>;
}

const ROLE_THEMES: Record<UserRole, RoleTheme> = {
  DONOR: {
    mode: 'topbar',
    portalName: 'LifeLink Cộng Đồng',
    portalSubtitle: 'Cổng Người Hiến Máu Tình Nguyện',
    headerSubtitle: 'Mỗi giọt máu cho đi — Một cuộc đời ở lại',
    logoBg: 'bg-rose-600 text-white',
    badgeCls: 'bg-rose-50 text-rose-700 border-rose-200',
    sidebarCls: 'bg-white text-slate-900',
    sidebarBorder: 'border-rose-100',
    navActiveCls: 'bg-rose-600 text-white shadow-xs',
    navIdleCls: 'text-slate-600 hover:bg-rose-50 hover:text-rose-700',
    avatarCls: 'bg-rose-100 text-rose-700',
    pageBg: 'bg-gradient-to-b from-rose-50/50 via-slate-50 to-slate-50',
    PortalIcon: Droplets,
  },
  MEDICAL_STAFF: {
    mode: 'sidebar',
    portalName: 'LifeLink Clinical',
    portalSubtitle: 'Trạm Y Tế & Xét Nghiệm',
    headerSubtitle: 'Phân hệ Lâm sàng — Khám sàng lọc, Thu nhận & Kiểm định túi máu',
    logoBg: 'bg-teal-600 text-white',
    badgeCls: 'bg-teal-50 text-teal-800 border-teal-200',
    sidebarCls: 'bg-white text-slate-900',
    sidebarBorder: 'border-teal-100',
    navActiveCls: 'bg-teal-50 text-teal-800 border border-teal-200 font-semibold',
    navIdleCls: 'text-slate-600 hover:bg-teal-50/50 hover:text-teal-800',
    avatarCls: 'bg-teal-100 text-teal-800',
    pageBg: 'bg-slate-50',
    PortalIcon: Stethoscope,
  },
  INVENTORY_STAFF: {
    mode: 'sidebar',
    portalName: 'LifeLink ColdChain',
    portalSubtitle: 'Trung Tâm Kho Máu FEFO',
    headerSubtitle: 'Phân hệ Logistics — Giám sát Tồn kho Lạnh & Điều phối Xuất kho FEFO',
    logoBg: 'bg-indigo-600 text-white',
    badgeCls: 'bg-indigo-50 text-indigo-800 border-indigo-200',
    sidebarCls: 'bg-indigo-950 text-indigo-100',
    sidebarBorder: 'border-indigo-900',
    navActiveCls: 'bg-indigo-600 text-white shadow-sm',
    navIdleCls: 'text-indigo-200 hover:bg-indigo-900/70 hover:text-white',
    avatarCls: 'bg-indigo-800 text-indigo-100',
    pageBg: 'bg-slate-50',
    PortalIcon: Warehouse,
  },
  HOSPITAL: {
    mode: 'topbar',
    portalName: 'LifeLink Hospital',
    portalSubtitle: 'Cổng Bệnh Viện & Đơn Vị Tiếp Nhận',
    headerSubtitle: 'Liên thông Ngân hàng Máu Trung tâm — Đặt máu Khẩn cấp & Theo dõi Cấp phát',
    logoBg: 'bg-sky-600 text-white',
    badgeCls: 'bg-sky-50 text-sky-800 border-sky-200',
    sidebarCls: 'bg-white text-slate-900',
    sidebarBorder: 'border-sky-100',
    navActiveCls: 'bg-sky-600 text-white shadow-xs',
    navIdleCls: 'text-slate-600 hover:bg-sky-50 hover:text-sky-800',
    avatarCls: 'bg-sky-100 text-sky-800',
    pageBg: 'bg-gradient-to-b from-sky-50/50 via-slate-50 to-slate-50',
    PortalIcon: Building2,
  },
  ADMIN: {
    mode: 'sidebar',
    portalName: 'LifeLink Command',
    portalSubtitle: 'Trung Tâm Quản Trị Hệ Thống',
    headerSubtitle: 'Bảng điều hành Toàn diện — Phân quyền RBAC, Thống kê & Kiểm toán Dữ liệu',
    logoBg: 'bg-amber-500 text-slate-950',
    badgeCls: 'bg-amber-50 text-amber-800 border-amber-200',
    sidebarCls: 'bg-slate-900 text-slate-100',
    sidebarBorder: 'border-slate-800',
    navActiveCls: 'bg-amber-500 text-slate-950 font-semibold shadow-sm',
    navIdleCls: 'text-slate-300 hover:bg-slate-800 hover:text-white',
    avatarCls: 'bg-amber-500/20 text-amber-300',
    pageBg: 'bg-slate-50',
    PortalIcon: ShieldCheck,
  },
};

export function Layout({ children }: { children: React.ReactNode }) {
  const { user, profile, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  if (!user) return <>{children}</>;

  const theme = ROLE_THEMES[user.role];
  const PortalIcon = theme.PortalIcon;
  const visibleNav = NAV_ITEMS.filter((item) => item.roles.includes(user.role));
  const isDarkSidebar = user.role === 'ADMIN' || user.role === 'INVENTORY_STAFF';

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const contextTag =
    user.role === 'HOSPITAL' && profile?.hospital_name
      ? `${profile.hospital_name} (${profile.hospital_code})`
      : user.role === 'DONOR' && profile?.blood_type
        ? `Nhóm máu: ${profile.blood_type === 'UNKNOWN' ? 'Chưa rõ' : profile.blood_type}`
        : profile?.department
          ? `${profile.department}${profile.employee_code ? ` · ${profile.employee_code}` : ''}`
          : ROLE_LABELS[user.role];

  // Topbar layout for Community Donor & Partner Hospital portals
  if (theme.mode === 'topbar') {
    return (
      <div className={`min-h-screen flex flex-col ${theme.pageBg}`}>
        <header className="bg-white/95 backdrop-blur border-b border-slate-200 sticky top-0 z-30">
          <div className="max-w-7xl mx-auto px-4 lg:px-8 h-16 flex items-center justify-between gap-4">
            <Link to="/" className="flex items-center gap-3 hover:opacity-90 transition-opacity">
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center shadow-sm ${theme.logoBg}`}>
                <PortalIcon className="w-5 h-5" />
              </div>
              <div>
                <div className="font-bold text-slate-900 leading-tight">{theme.portalName}</div>
                <div className="text-[11px] text-slate-500 font-medium">{theme.portalSubtitle}</div>
              </div>
            </Link>

            <nav className="hidden md:flex items-center gap-1.5">
              {visibleNav.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={({ isActive }) =>
                      `flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-medium transition-colors ${
                        isActive ? theme.navActiveCls : theme.navIdleCls
                      }`
                    }
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>

            <div className="flex items-center gap-3">
              <div className="hidden sm:flex flex-col items-end">
                <div className="text-sm font-semibold text-slate-900">{user.fullName}</div>
                <div className={`text-[11px] px-2 py-0.5 rounded-full border font-medium ${theme.badgeCls}`}>
                  {contextTag}
                </div>
              </div>
              <button
                onClick={handleLogout}
                title="Đăng xuất / Đổi vai trò"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-700 bg-slate-100 hover:bg-rose-50 hover:text-rose-700 transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Đổi vai trò</span>
              </button>
              <button
                className="md:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
                onClick={() => setMobileOpen(!mobileOpen)}
              >
                {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>

          {mobileOpen && (
            <div className="md:hidden border-t border-slate-100 bg-white px-4 py-3 space-y-1">
              {visibleNav.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium ${
                        isActive ? theme.navActiveCls : theme.navIdleCls
                      }`
                    }
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </div>
          )}
        </header>

        <div className="bg-white/60 border-b border-slate-200/70">
          <div className="max-w-7xl mx-auto px-4 lg:px-8 py-2 flex items-center justify-between text-xs text-slate-600">
            <span className="flex items-center gap-1.5 font-medium">
              <Activity className="w-3.5 h-3.5 text-rose-600" />
              {theme.headerSubtitle}
            </span>
            <span className="font-medium text-slate-500">{ROLE_LABELS[user.role]}</span>
          </div>
        </div>

        <main className="flex-1 p-4 lg:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    );
  }

  // Sidebar Workbench layout for Medical Staff, Inventory Staff, and Admin
  return (
    <div className={`min-h-screen flex ${theme.pageBg}`}>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-950/40 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 w-72 border-r flex flex-col transition-transform lg:static lg:translate-x-0 ${theme.sidebarCls} ${theme.sidebarBorder} ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className={`h-16 px-5 flex items-center justify-between border-b ${theme.sidebarBorder}`}>
          <Link to="/" className="flex items-center gap-2.5 hover:opacity-90 transition-opacity">
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center shadow-sm ${theme.logoBg}`}>
              <PortalIcon className="w-5 h-5" />
            </div>
            <div>
              <div className={`font-bold leading-tight ${isDarkSidebar ? 'text-white' : 'text-slate-900'}`}>
                {theme.portalName}
              </div>
              <div className={`text-[11px] font-medium ${isDarkSidebar ? 'text-slate-400' : 'text-slate-500'}`}>
                {theme.portalSubtitle}
              </div>
            </div>
          </Link>
          <button
            className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:bg-slate-800/30"
            onClick={() => setMobileOpen(false)}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className={`px-4 py-3 border-b ${theme.sidebarBorder}`}>
          <div className={`text-[11px] uppercase tracking-wider font-semibold mb-1 ${isDarkSidebar ? 'text-slate-400' : 'text-slate-400'}`}>
            Đơn vị công tác
          </div>
          <div className={`text-xs font-medium truncate ${isDarkSidebar ? 'text-slate-200' : 'text-slate-700'}`}>
            {contextTag}
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {visibleNav.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                    isActive ? theme.navActiveCls : theme.navIdleCls
                  }`
                }
              >
                <Icon className="w-4.5 h-4.5 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className={`p-4 border-t ${theme.sidebarBorder} ${isDarkSidebar ? 'bg-black/20' : 'bg-slate-50/70'}`}>
          <div className="flex items-center gap-2.5 mb-3">
            <div className={`w-9 h-9 rounded-full flex items-center justify-center font-semibold text-sm ${theme.avatarCls}`}>
              {user.fullName.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <div className={`text-sm font-semibold truncate ${isDarkSidebar ? 'text-white' : 'text-slate-900'}`}>
                {user.fullName}
              </div>
              <div className={`flex items-center gap-1 text-xs truncate ${isDarkSidebar ? 'text-slate-400' : 'text-slate-500'}`}>
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{ROLE_LABELS[user.role]}</span>
              </div>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className={`w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
              isDarkSidebar
                ? 'bg-slate-800/80 border-slate-700 text-slate-200 hover:bg-rose-600 hover:border-rose-600 hover:text-white'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200'
            }`}
          >
            <LogOut className="w-3.5 h-3.5" />
            Đăng xuất / Đổi vai trò
          </button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-slate-200 px-4 lg:px-8 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
              onClick={() => setMobileOpen(true)}
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm text-slate-600">
              <Activity className="w-4 h-4 text-rose-600 shrink-0" />
              <span className="hidden sm:inline font-medium">{theme.headerSubtitle}</span>
            </div>
          </div>
          <div className={`text-xs px-3 py-1 rounded-full font-semibold border ${theme.badgeCls}`}>
            {ROLE_LABELS[user.role]}
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
