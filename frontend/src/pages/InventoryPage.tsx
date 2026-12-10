import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRightLeft,
  Check,
  Droplets,
  PackageCheck,
  Search,
  ThermometerSnowflake,
  Trash2,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { StatusBadge } from '../components/StatusBadge';
import { COMPONENT_LABELS, formatDate, formatDateTime } from '../types';

export function InventoryPage() {
  const { user } = useAuth();
  const canManage = ['INVENTORY_STAFF', 'ADMIN'].includes(user?.role || '');

  const [tab, setTab] = useState<'units' | 'requests' | 'transactions'>('units');
  const [byBloodGroup, setByBloodGroup] = useState<any[]>([]);
  const [componentSummary, setComponentSummary] = useState<any[]>([]);
  const [units, setUnits] = useState<any[]>([]);
  const [requests, setRequests] = useState<any[]>([]);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [filterBlood, setFilterBlood] = useState('');
  const [filterComponent, setFilterComponent] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [search, setSearch] = useState('');
  const [expiringOnly, setExpiringOnly] = useState(false);
  const [unitPage, setUnitPage] = useState(1);
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const load = async () => {
    const params = new URLSearchParams();
    if (filterBlood) params.set('bloodType', filterBlood);
    if (filterComponent) params.set('componentType', filterComponent);
    if (filterStatus) params.set('status', filterStatus);
    if (expiringOnly) params.set('expiringSoon', 'true');
    if (search.trim()) params.set('search', search.trim());

    const [sumRes, unitsRes] = await Promise.all([
      apiFetch('/inventory/summary'),
      apiFetch(`/inventory/units?${params.toString()}`),
    ]);
    setByBloodGroup(sumRes.byBloodGroup);
    setComponentSummary(sumRes.summary || []);
    setUnits(unitsRes.units);

    if (canManage) {
      const [reqRes, txRes] = await Promise.all([
        apiFetch('/requests'),
        apiFetch('/inventory/transactions'),
      ]);
      setRequests(reqRes.requests);
      setTransactions(txRes.transactions);
    }
  };

  useEffect(() => {
    setUnitPage(1);
    load();
  }, [filterBlood, filterComponent, filterStatus, expiringOnly]);

  const handleIssueFefo = async (requestId: string) => {
    setMsg(null);
    try {
      const res = await apiFetch(`/inventory/requests/${requestId}/issue-fefo`, {
        method: 'POST',
        body: JSON.stringify({}),
      });
      setMsg({
        type: 'ok',
        text: `Đã xuất kho thành công ${res.allocated} đơn vị máu theo chuẩn FEFO!`,
      });
      await load();
    } catch (err: any) {
      setMsg({ type: 'err', text: err.message });
    }
  };

  const handleApproveRequest = async (requestId: string) => {
    setMsg(null);
    try {
      await apiFetch(`/requests/${requestId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'APPROVED' }),
      });
      setMsg({ type: 'ok', text: 'Đã phê duyệt yêu cầu cấp phát máu.' });
      await load();
    } catch (err: any) {
      setMsg({ type: 'err', text: err.message });
    }
  };

  const handleRejectRequest = async (requestId: string) => {
    const reason = prompt('Nhập lý do từ chối yêu cầu:');
    if (!reason) return;
    try {
      await apiFetch(`/requests/${requestId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'REJECTED', rejectionReason: reason }),
      });
      await load();
    } catch (err: any) {
      setMsg({ type: 'err', text: err.message });
    }
  };

  const handleDiscard = async (unitId: string) => {
    const reason = prompt('Nhập lý do hủy túi máu:');
    if (!reason) return;
    try {
      await apiFetch(`/inventory/units/${unitId}/discard`, {
        method: 'POST',
        body: JSON.stringify({ reason }),
      });
      await load();
    } catch (err: any) {
      setMsg({ type: 'err', text: err.message });
    }
  };

  const handleExpireOverdue = async () => {
    try {
      const res = await apiFetch('/inventory/expire-overdue', { method: 'POST' });
      setMsg({
        type: 'ok',
        text: `Đã quét và đánh dấu ${res.expiredCount} túi máu quá hạn.`,
      });
      await load();
    } catch (err: any) {
      setMsg({ type: 'err', text: err.message });
    }
  };

  // Aggregate by component_type
  const componentTotals = ['RED_BLOOD_CELLS', 'WHOLE_BLOOD', 'PLASMA', 'PLATELETS'].map((comp) => {
    const rows = componentSummary.filter((s) => s.component_type === comp);
    return {
      comp,
      available: rows.reduce((a, b) => a + Number(b.available_units || 0), 0),
      volumeMl: rows.reduce((a, b) => a + Number(b.available_volume_ml || 0), 0),
    };
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Quản lý Kho Máu & Cấp phát FEFO
          </h1>
          <p className="text-sm text-slate-500">
            Giám sát tồn kho lạnh theo 8 nhóm máu, 4 chế phẩm và xuất kho ưu tiên hết hạn trước
          </p>
        </div>
        {canManage && (
          <button
            onClick={handleExpireOverdue}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold hover:bg-amber-100 cursor-pointer"
          >
            <AlertTriangle className="w-4 h-4" />
            Kiểm tra túi quá hạn
          </button>
        )}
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

      {/* Cold-chain component strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {componentTotals.map((c) => (
          <button
            key={c.comp}
            onClick={() => setFilterComponent(filterComponent === c.comp ? '' : c.comp)}
            className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
              filterComponent === c.comp
                ? 'bg-indigo-50 border-indigo-400 ring-2 ring-indigo-500/20'
                : 'bg-white border-slate-200 hover:border-indigo-200'
            }`}
          >
            <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
              <span>{COMPONENT_LABELS[c.comp]}</span>
              <ThermometerSnowflake className="w-4 h-4 text-indigo-500" />
            </div>
            <div className="text-xl font-bold text-slate-900">{c.available} túi sẵn sàng</div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              Tổng thể tích: {c.volumeMl.toLocaleString('vi-VN')} ml
            </div>
          </button>
        ))}
      </div>

      {/* Blood Group Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
        {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((group) => {
          const item = byBloodGroup.find((g) => g.blood_type === group);
          const avail = item?.available_units ?? 0;
          const quar = item?.quarantine_units ?? 0;
          const expSoon = item?.expiring_soon_units ?? 0;
          return (
            <button
              key={group}
              onClick={() => setFilterBlood(filterBlood === group ? '' : group)}
              className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                filterBlood === group
                  ? 'bg-indigo-50 border-indigo-400 ring-2 ring-indigo-500/20'
                  : 'bg-white border-slate-200 hover:border-indigo-200'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-lg font-extrabold text-rose-600">{group}</span>
                <Droplets className="w-4 h-4 text-rose-400" />
              </div>
              <div className="text-xl font-bold text-slate-900">{avail} túi</div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                Cách ly: {quar} {expSoon > 0 ? `· Sắp hết hạn: ${expSoon}` : ''}
              </div>
            </button>
          );
        })}
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2">
        <button
          onClick={() => setTab('units')}
          className={`px-4 py-2 rounded-xl text-sm font-medium flex items-center gap-2 cursor-pointer ${
            tab === 'units'
              ? 'bg-indigo-600 text-white'
              : 'bg-white text-slate-600 border border-slate-200'
          }`}
        >
          <PackageCheck className="w-4 h-4" />
          Danh sách túi máu ({units.length})
        </button>
        {canManage && (
          <>
            <button
              onClick={() => setTab('requests')}
              className={`px-4 py-2 rounded-xl text-sm font-medium flex items-center gap-2 cursor-pointer ${
                tab === 'requests'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-white text-slate-600 border border-slate-200'
              }`}
            >
              <ArrowRightLeft className="w-4 h-4" />
              Yêu cầu cấp phát ({requests.filter((r) => ['PENDING', 'APPROVED', 'PARTIALLY_FULFILLED'].includes(r.status)).length})
            </button>
            <button
              onClick={() => setTab('transactions')}
              className={`px-4 py-2 rounded-xl text-sm font-medium cursor-pointer ${
                tab === 'transactions'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-white text-slate-600 border border-slate-200'
              }`}
            >
              Nhật ký xuất / nhập kho
            </button>
          </>
        )}
      </div>

      {tab === 'units' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-52">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && load()}
                placeholder="Tìm mã túi (BAG-...), mã vạch, tên người hiến..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 bg-white text-sm"
              />
            </div>
            <select
              value={filterComponent}
              onChange={(e) => setFilterComponent(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm"
            >
              <option value="">Tất cả chế phẩm</option>
              <option value="RED_BLOOD_CELLS">Khối hồng cầu</option>
              <option value="WHOLE_BLOOD">Máu toàn phần</option>
              <option value="PLASMA">Huyết tương</option>
              <option value="PLATELETS">Tiểu cầu</option>
            </select>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm"
            >
              <option value="">Tất cả trạng thái</option>
              <option value="AVAILABLE">Sẵn sàng (AVAILABLE)</option>
              <option value="QUARANTINE">Chờ xét nghiệm (QUARANTINE)</option>
              <option value="ISSUED">Đã cấp phát (ISSUED)</option>
              <option value="DISCARDED">Đã hủy (DISCARDED)</option>
              <option value="EXPIRED">Hết hạn (EXPIRED)</option>
            </select>
            <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={expiringOnly}
                onChange={(e) => setExpiringOnly(e.target.checked)}
                className="rounded border-slate-300"
              />
              Sắp hết hạn (≤ 7 ngày)
            </label>
            <button
              onClick={load}
              className="px-3.5 py-2 rounded-xl bg-indigo-600 text-white text-sm font-medium cursor-pointer"
            >
              Lọc
            </button>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3">Mã túi / Người hiến</th>
                  <th className="px-5 py-3">Nhóm / Chế phẩm</th>
                  <th className="px-5 py-3">Thể tích</th>
                  <th className="px-5 py-3">Hạn sử dụng</th>
                  <th className="px-5 py-3">Vị trí lưu</th>
                  <th className="px-5 py-3">Trạng thái</th>
                  {canManage && <th className="px-5 py-3 text-right">Thao tác</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {units
                  .slice((Math.min(unitPage, Math.max(1, Math.ceil(units.length / 25))) - 1) * 25, Math.min(unitPage, Math.max(1, Math.ceil(units.length / 25))) * 25)
                  .map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5">
                      <div className="font-mono font-semibold text-slate-900">
                        {u.unit_code}
                      </div>
                      <div className="text-xs text-slate-500">{u.donor_name}</div>
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="font-bold text-rose-600 mr-2">
                        {u.blood_type}
                      </span>
                      <span className="text-xs text-slate-600">
                        {COMPONENT_LABELS[u.component_type] || u.component_type}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-slate-700">{u.volume_ml} ml</td>
                    <td className="px-5 py-3.5 text-slate-700">
                      {formatDate(u.expiry_date)}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-600">
                      {u.storage_location}
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={u.status} />
                    </td>
                    {canManage && (
                      <td className="px-5 py-3.5 text-right">
                        {['AVAILABLE', 'QUARANTINE', 'EXPIRED'].includes(u.status) && (
                          <button
                            onClick={() => handleDiscard(u.id)}
                            className="inline-flex items-center gap-1 text-xs text-rose-600 hover:text-rose-800 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Hủy túi
                          </button>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
            {units.length > 25 && (
              <div className="px-5 py-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                <span>
                  Hiển thị {(Math.min(unitPage, Math.ceil(units.length / 25)) - 1) * 25 + 1}–
                  {Math.min(units.length, Math.min(unitPage, Math.ceil(units.length / 25)) * 25)} /{' '}
                  {units.length} túi máu
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={unitPage <= 1}
                    onClick={() => setUnitPage((p) => Math.max(1, p - 1))}
                    className="px-3 py-1 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                  >
                    Trước
                  </button>
                  <span className="font-medium text-slate-700">
                    Trang {Math.min(unitPage, Math.ceil(units.length / 25))} /{' '}
                    {Math.ceil(units.length / 25)}
                  </span>
                  <button
                    type="button"
                    disabled={unitPage >= Math.ceil(units.length / 25)}
                    onClick={() =>
                      setUnitPage((p) => Math.min(Math.ceil(units.length / 25), p + 1))
                    }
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

      {tab === 'requests' && canManage && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3">Mã YC / Bệnh viện</th>
                <th className="px-5 py-3">Nhóm & Chế phẩm</th>
                <th className="px-5 py-3">Tiến độ</th>
                <th className="px-5 py-3">Mức độ</th>
                <th className="px-5 py-3">Trạng thái</th>
                <th className="px-5 py-3 text-right">Điều phối FEFO</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {requests.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50/70">
                  <td className="px-5 py-3.5">
                    <div className="font-mono font-semibold text-slate-900">
                      {r.request_code}
                    </div>
                    <div className="text-xs text-slate-600">{r.hospital_name}</div>
                  </td>
                  <td className="px-5 py-3.5">
                    <span className="font-bold text-rose-600 mr-2">{r.blood_type}</span>
                    <span className="text-xs text-slate-600">
                      {COMPONENT_LABELS[r.component_type]}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 font-semibold">
                    {r.units_fulfilled} / {r.units_requested} túi
                  </td>
                  <td className="px-5 py-3.5">
                    <StatusBadge status={r.urgency} />
                  </td>
                  <td className="px-5 py-3.5">
                    <StatusBadge status={r.status} />
                  </td>
                  <td className="px-5 py-3.5 text-right space-x-2">
                    {r.status === 'PENDING' && (
                      <button
                        onClick={() => handleApproveRequest(r.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-sky-600 text-white text-xs font-medium hover:bg-sky-700 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        Duyệt
                      </button>
                    )}
                    {['PENDING', 'APPROVED', 'PARTIALLY_FULFILLED'].includes(r.status) && (
                      <>
                        <button
                          onClick={() => handleIssueFefo(r.id)}
                          className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-medium hover:bg-emerald-700 cursor-pointer"
                        >
                          Xuất kho FEFO
                        </button>
                        {r.status === 'PENDING' && (
                          <button
                            onClick={() => handleRejectRequest(r.id)}
                            className="px-3 py-1.5 rounded-lg border border-rose-200 text-rose-600 text-xs font-medium hover:bg-rose-50 cursor-pointer"
                          >
                            Từ chối
                          </button>
                        )}
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'transactions' && canManage && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3">Thời gian</th>
                <th className="px-5 py-3">Loại giao dịch</th>
                <th className="px-5 py-3">Mã túi máu</th>
                <th className="px-5 py-3">Người thực hiện</th>
                <th className="px-5 py-3">Ghi chú</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {transactions.map((t) => (
                <tr key={t.id}>
                  <td className="px-5 py-3 text-xs text-slate-600">
                    {formatDateTime(t.created_at)}
                  </td>
                  <td className="px-5 py-3">
                    <span className="px-2 py-0.5 rounded bg-slate-100 font-mono text-xs font-semibold">
                      {t.transaction_type}
                    </span>
                  </td>
                  <td className="px-5 py-3 font-mono text-xs">
                    {t.unit_code} ({t.blood_type})
                  </td>
                  <td className="px-5 py-3 text-xs text-slate-700">
                    {t.performed_by_name || 'Hệ thống'}
                  </td>
                  <td className="px-5 py-3 text-xs text-slate-500">{t.notes}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
