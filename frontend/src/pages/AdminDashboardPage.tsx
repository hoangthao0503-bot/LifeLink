import React, { useEffect, useState } from 'react';
import {
  Activity,
  AlertCircle,
  BarChart3,
  Droplets,
  FileSpreadsheet,
  Search,
  ShieldAlert,
  UserPlus,
  Users,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import { StatusBadge } from '../components/StatusBadge';
import { formatDateTime, ROLE_LABELS, UserRole } from '../types';

export function AdminDashboardPage() {
  const [tab, setTab] = useState<'overview' | 'users' | 'logs'>('overview');
  const [overview, setOverview] = useState<any | null>(null);
  const [users, setUsers] = useState<any[]>([]);
  const [logs, setLogs] = useState<any[]>([]);
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('');
  const [userPage, setUserPage] = useState(1);
  const [logFilter, setLogFilter] = useState('');
  const [showAddUser, setShowAddUser] = useState(false);
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [newUser, setNewUser] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    role: 'MEDICAL_STAFF',
    department: 'Khoa Tiếp nhận & Sàng lọc',
  });

  const load = async () => {
    const [ov, us, lg] = await Promise.all([
      apiFetch('/admin/overview'),
      apiFetch('/admin/users'),
      apiFetch('/admin/audit-logs'),
    ]);
    setOverview(ov);
    setUsers(us.users);
    setLogs(lg.logs);
  };

  useEffect(() => {
    load();
  }, []);

  const handleToggleActive = async (u: any) => {
    setMsg(null);
    try {
      await apiFetch(`/admin/users/${u.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: !u.is_active }),
      });
      await load();
    } catch (err: any) {
      setMsg({ type: 'err', text: err.message });
    }
  };

  const handleChangeRole = async (userId: string, role: string) => {
    setMsg(null);
    try {
      await apiFetch(`/admin/users/${userId}`, {
        method: 'PATCH',
        body: JSON.stringify({ role }),
      });
      setMsg({ type: 'ok', text: 'Đã cập nhật vai trò người dùng!' });
      await load();
    } catch (err: any) {
      setMsg({ type: 'err', text: err.message });
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    try {
      await apiFetch('/admin/users', {
        method: 'POST',
        body: JSON.stringify(newUser),
      });
      setMsg({ type: 'ok', text: 'Đã tạo tài khoản nhân sự mới!' });
      setShowAddUser(false);
      setNewUser({
        fullName: '',
        email: '',
        phone: '',
        password: '',
        role: 'MEDICAL_STAFF',
        department: 'Khoa Tiếp nhận & Sàng lọc',
      });
      await load();
    } catch (err: any) {
      setMsg({ type: 'err', text: err.message });
    }
  };

  if (!overview) {
    return <div className="text-sm text-slate-500 py-8">Đang tải dữ liệu quản trị...</div>;
  }

  const { kpis, bloodGroups, monthlyTrend = [], openRequests } = overview;
  const maxTrendVol = Math.max(
    1,
    ...monthlyTrend.map((m: any) => Number(m.volume_ml || 0))
  );

  const filteredUsers = users.filter((u) => {
    if (userRoleFilter && u.role !== userRoleFilter) return false;
    if (userSearch.trim()) {
      const q = userSearch.trim().toLowerCase();
      return (
        u.full_name?.toLowerCase().includes(q) ||
        u.email?.toLowerCase().includes(q) ||
        u.phone?.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const USERS_PER_PAGE = 25;
  const totalUserPages = Math.max(1, Math.ceil(filteredUsers.length / USERS_PER_PAGE));
  const safeUserPage = Math.min(userPage, totalUserPages);
  const pagedUsers = filteredUsers.slice(
    (safeUserPage - 1) * USERS_PER_PAGE,
    safeUserPage * USERS_PER_PAGE
  );

  const filteredLogs = logs.filter((l) => {
    if (!logFilter.trim()) return true;
    const q = logFilter.trim().toLowerCase();
    return (
      l.action?.toLowerCase().includes(q) ||
      l.user_name?.toLowerCase().includes(q) ||
      l.entity_type?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          Bảng điều khiển Quản trị & Phân quyền LifeLink
        </h1>
        <p className="text-sm text-slate-500">
          Giám sát toàn diện tồn kho máu, chiến dịch, phân quyền 5 vai trò và nhật ký hệ thống
        </p>
      </div>

      {msg && (
        <div
          className={`p-3.5 rounded-xl text-sm border ${
            msg.type === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
              : 'bg-rose-50 border-rose-200 text-rose-700'
          }`}
        >
          {msg.text}
        </div>
      )}

      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2">
        <button
          onClick={() => setTab('overview')}
          className={`px-4 py-2 rounded-xl text-sm font-medium flex items-center gap-2 cursor-pointer ${
            tab === 'overview'
              ? 'bg-slate-900 text-white'
              : 'bg-white text-slate-600 border border-slate-200'
          }`}
        >
          <Activity className="w-4 h-4" />
          Tổng quan & Thống kê
        </button>
        <button
          onClick={() => setTab('users')}
          className={`px-4 py-2 rounded-xl text-sm font-medium flex items-center gap-2 cursor-pointer ${
            tab === 'users'
              ? 'bg-slate-900 text-white'
              : 'bg-white text-slate-600 border border-slate-200'
          }`}
        >
          <Users className="w-4 h-4" />
          Quản lý Tài khoản & Vai trò ({users.length})
        </button>
        <button
          onClick={() => setTab('logs')}
          className={`px-4 py-2 rounded-xl text-sm font-medium flex items-center gap-2 cursor-pointer ${
            tab === 'logs'
              ? 'bg-slate-900 text-white'
              : 'bg-white text-slate-600 border border-slate-200'
          }`}
        >
          <FileSpreadsheet className="w-4 h-4" />
          Nhật ký hệ thống ({logs.length})
        </button>
      </div>

      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
              <div className="text-xs text-slate-500 mb-1">Người hiến máu</div>
              <div className="text-2xl font-bold text-slate-900">
                {kpis.total_donors}
              </div>
              <div className="text-xs text-emerald-600 mt-1">
                {kpis.total_donations} lượt hiến thành công
              </div>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
              <div className="text-xs text-slate-500 mb-1">Túi máu sẵn sàng</div>
              <div className="text-2xl font-bold text-rose-600">
                {kpis.available_units} túi
              </div>
              <div className="text-xs text-amber-600 mt-1">
                {kpis.quarantine_units} túi chờ xét nghiệm
              </div>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
              <div className="text-xs text-slate-500 mb-1">Cảnh báo sắp hết hạn (≤7 ngày)</div>
              <div className="text-2xl font-bold text-amber-600">
                {kpis.expiring_soon_units} túi
              </div>
              <div className="text-xs text-slate-500 mt-1">
                Cần ưu tiên xuất theo FEFO
              </div>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
              <div className="text-xs text-slate-500 mb-1">Yêu cầu máu đang mở</div>
              <div className="text-2xl font-bold text-indigo-600">
                {kpis.open_requests}
              </div>
              <div className="text-xs text-slate-500 mt-1">
                {kpis.active_campaigns} chiến dịch đang/sắp chạy
              </div>
            </div>
          </div>

          <div className="grid lg:grid-cols-2 gap-6">
            {/* Blood Group Breakdown */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
              <div className="flex items-center gap-2 mb-4">
                <Droplets className="w-5 h-5 text-rose-600" />
                <h2 className="font-semibold text-slate-900">
                  Phân bố túi máu theo nhóm máu
                </h2>
              </div>
              <div className="space-y-3">
                {bloodGroups.map((g: any) => {
                  const total = g.available_units + g.quarantine_units + g.issued_units;
                  return (
                    <div key={g.blood_type} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-bold text-slate-800">{g.blood_type}</span>
                        <span className="text-slate-600">
                          Sẵn sàng: <strong>{g.available_units}</strong> · Cách ly:{' '}
                          {g.quarantine_units} · Đã cấp: {g.issued_units}
                        </span>
                      </div>
                      <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden flex">
                        <div
                          className="bg-emerald-500 h-full"
                          style={{
                            width: `${Math.min(
                              100,
                              (g.available_units / Math.max(1, total)) * 100
                            )}%`,
                          }}
                        />
                        <div
                          className="bg-amber-400 h-full"
                          style={{
                            width: `${Math.min(
                              100,
                              (g.quarantine_units / Math.max(1, total)) * 100
                            )}%`,
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Open Urgent Requests */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
              <div className="flex items-center gap-2 mb-4">
                <AlertCircle className="w-5 h-5 text-rose-600" />
                <h2 className="font-semibold text-slate-900">
                  Yêu cầu cấp phát cần xử lý
                </h2>
              </div>
              {openRequests.length === 0 ? (
                <div className="text-sm text-slate-500">Không có yêu cầu tồn đọng.</div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {openRequests.map((r: any) => (
                    <div key={r.id} className="py-3 flex items-center justify-between gap-2">
                      <div>
                        <div className="text-sm font-semibold text-slate-900">
                          {r.request_code} — {r.hospital_name}
                        </div>
                        <div className="text-xs text-slate-500">
                          Cần {r.units_requested} túi {r.blood_type} (Đã cấp{' '}
                          {r.units_fulfilled})
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <StatusBadge status={r.urgency} />
                        <StatusBadge status={r.status} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Monthly Trend */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
            <div className="flex items-center gap-2 mb-4">
              <BarChart3 className="w-5 h-5 text-amber-600" />
              <h2 className="font-semibold text-slate-900">
                Xu hướng thu nhận máu theo tháng
              </h2>
            </div>
            {monthlyTrend.length === 0 ? (
              <div className="text-sm text-slate-500">Chưa có dữ liệu thống kê theo tháng.</div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-4 items-end pt-2">
                {monthlyTrend.map((m: any) => {
                  const pct = Math.max(12, Math.round((Number(m.volume_ml) / maxTrendVol) * 100));
                  return (
                    <div key={m.month} className="flex flex-col items-center">
                      <div className="text-[11px] font-semibold text-slate-700 mb-1">
                        {m.donations_count} lượt · {m.volume_ml} ml
                      </div>
                      <div className="w-full h-28 bg-slate-100 rounded-xl flex items-end p-1.5">
                        <div
                          className="w-full bg-gradient-to-t from-slate-800 to-amber-500 rounded-lg transition-all"
                          style={{ height: `${pct}%` }}
                        />
                      </div>
                      <div className="text-xs font-mono text-slate-600 mt-1.5">{m.month}</div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'users' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={userSearch}
                  onChange={(e) => {
                    setUserSearch(e.target.value);
                    setUserPage(1);
                  }}
                  placeholder="Tìm tên, email, SĐT..."
                  className="pl-8 pr-3 py-2 rounded-xl border border-slate-300 bg-white text-xs"
                />
              </div>
              <select
                value={userRoleFilter}
                onChange={(e) => {
                  setUserRoleFilter(e.target.value);
                  setUserPage(1);
                }}
                className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs"
              >
                <option value="">Tất cả 5 vai trò</option>
                {(Object.keys(ROLE_LABELS) as UserRole[]).map((role) => (
                  <option key={role} value={role}>
                    {ROLE_LABELS[role]}
                  </option>
                ))}
              </select>
            </div>

            <button
              onClick={() => setShowAddUser(!showAddUser)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 text-white text-sm font-medium hover:bg-slate-800 cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              Thêm tài khoản nhân sự / bệnh viện
            </button>
          </div>

          {showAddUser && (
            <form
              onSubmit={handleCreateUser}
              className="bg-white p-5 rounded-2xl border border-slate-200 grid sm:grid-cols-3 gap-3"
            >
              <input
                required
                placeholder="Họ và tên"
                value={newUser.fullName}
                onChange={(e) => setNewUser({ ...newUser, fullName: e.target.value })}
                className="px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
              <input
                required
                type="email"
                placeholder="Email"
                value={newUser.email}
                onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
                className="px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
              <input
                required
                placeholder="Số điện thoại"
                value={newUser.phone}
                onChange={(e) => setNewUser({ ...newUser, phone: e.target.value })}
                className="px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
              <input
                required
                type="password"
                minLength={6}
                placeholder="Mật khẩu (≥6 ký tự)"
                value={newUser.password}
                onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                className="px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
              <select
                value={newUser.role}
                onChange={(e) => setNewUser({ ...newUser, role: e.target.value })}
                className="px-3 py-2 rounded-lg border border-slate-300 text-sm"
              >
                <option value="MEDICAL_STAFF">Nhân viên y tế / Bác sĩ</option>
                <option value="INVENTORY_STAFF">Quản lý kho máu</option>
                <option value="HOSPITAL">Bệnh viện nhận máu</option>
                <option value="ADMIN">Quản trị viên (Admin)</option>
              </select>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-medium cursor-pointer"
              >
                Tạo tài khoản
              </button>
            </form>
          )}

          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3">Người dùng</th>
                  <th className="px-5 py-3">Đơn vị / Thông tin</th>
                  <th className="px-5 py-3">Vai trò (RBAC)</th>
                  <th className="px-5 py-3">Trạng thái</th>
                  <th className="px-5 py-3 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pagedUsers.map((u) => (
                  <tr key={u.id}>
                    <td className="px-5 py-3.5">
                      <div className="font-semibold text-slate-900">{u.full_name}</div>
                      <div className="text-xs text-slate-500">
                        {u.email} · {u.phone}
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-600">
                      {u.hospital_name ||
                        u.department ||
                        (u.blood_type ? `Nhóm máu ${u.blood_type}` : '—')}
                    </td>
                    <td className="px-5 py-3.5">
                      <select
                        value={u.role}
                        onChange={(e) => handleChangeRole(u.id, e.target.value)}
                        className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-medium bg-white"
                      >
                        {(Object.keys(ROLE_LABELS) as UserRole[]).map((role) => (
                          <option key={role} value={role}>
                            {ROLE_LABELS[role]}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          u.is_active
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {u.is_active ? 'Đang hoạt động' : 'Đã khóa'}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        onClick={() => handleToggleActive(u)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-slate-700 hover:text-rose-700 cursor-pointer"
                      >
                        <ShieldAlert className="w-3.5 h-3.5" />
                        {u.is_active ? 'Khóa' : 'Mở khóa'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {totalUserPages > 1 && (
              <div className="px-5 py-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                <span>
                  Hiển thị {(safeUserPage - 1) * USERS_PER_PAGE + 1}–
                  {Math.min(filteredUsers.length, safeUserPage * USERS_PER_PAGE)} /{' '}
                  {filteredUsers.length} tài khoản
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={safeUserPage <= 1}
                    onClick={() => setUserPage(safeUserPage - 1)}
                    className="px-3 py-1 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                  >
                    Trước
                  </button>
                  <span className="font-medium text-slate-700">
                    Trang {safeUserPage} / {totalUserPages}
                  </span>
                  <button
                    type="button"
                    disabled={safeUserPage >= totalUserPages}
                    onClick={() => setUserPage(safeUserPage + 1)}
                    className="px-3 py-1 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                  >
                    Sau
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'logs' && (
        <div className="space-y-3">
          <div className="relative max-w-sm">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={logFilter}
              onChange={(e) => setLogFilter(e.target.value)}
              placeholder="Lọc theo hành động, người thực hiện..."
              className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-300 bg-white text-xs"
            />
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3">Thời gian</th>
                  <th className="px-5 py-3">Người thực hiện</th>
                  <th className="px-5 py-3">Hành động</th>
                  <th className="px-5 py-3">Đối tượng</th>
                  <th className="px-5 py-3">Chi tiết</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredLogs.map((l) => (
                  <tr key={l.id}>
                    <td className="px-5 py-3 text-xs text-slate-500">
                      {formatDateTime(l.created_at)}
                    </td>
                    <td className="px-5 py-3 text-xs font-medium text-slate-800">
                      {l.user_name || 'Hệ thống'}
                    </td>
                    <td className="px-5 py-3">
                      <span className="px-2 py-0.5 rounded bg-slate-100 font-mono text-xs">
                        {l.action}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-xs text-slate-600">{l.entity_type}</td>
                    <td className="px-5 py-3 font-mono text-[11px] text-slate-500 max-w-xs truncate">
                      {l.details ? JSON.stringify(l.details) : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
