import React, { useEffect, useState } from 'react';
import { BadgeCheck, Building2, Hospital, Package, Plus, XCircle } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { StatusBadge } from '../components/StatusBadge';
import { COMPONENT_LABELS, formatDate, formatDateTime } from '../types';

const COMPATIBILITY_MAP: Record<string, string> = {
  'AB+': 'Nhận được tất cả: O-, O+, A-, A+, B-, B+, AB-, AB+',
  'AB-': 'Nhận được: O-, A-, B-, AB-',
  'A+': 'Nhận được: O-, O+, A-, A+',
  'A-': 'Nhận được: O-, A-',
  'B+': 'Nhận được: O-, O+, B-, B+',
  'B-': 'Nhận được: O-, B-',
  'O+': 'Nhận được: O-, O+',
  'O-': 'Chỉ nhận được: O-',
};

export function HospitalPortalPage() {
  const { user, profile } = useAuth();
  const isAdmin = user?.role === 'ADMIN';

  const [requests, setRequests] = useState<any[]>([]);
  const [byBloodGroup, setByBloodGroup] = useState<any[]>([]);
  const [hospitals, setHospitals] = useState<any[]>([]);
  const [showCreate, setShowCreate] = useState(false);
  const [issuedUnitsModal, setIssuedUnitsModal] = useState<{
    code: string;
    units: any[];
  } | null>(null);
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [form, setForm] = useState({
    hospitalId: '',
    bloodType: 'O+',
    componentType: 'RED_BLOOD_CELLS',
    unitsRequested: 2,
    urgency: 'URGENT',
    patientName: '',
    patientDiagnosis: '',
    neededBy: new Date(Date.now() + 6 * 3600000).toISOString().slice(0, 16),
  });

  const load = async () => {
    const calls: Promise<any>[] = [
      apiFetch('/requests'),
      apiFetch('/inventory/summary'),
    ];
    if (isAdmin) {
      calls.push(apiFetch('/requests/hospitals'));
    }
    const [reqRes, sumRes, hospRes] = await Promise.all(calls);
    setRequests(reqRes.requests);
    setByBloodGroup(sumRes.byBloodGroup);
    if (hospRes?.hospitals) {
      setHospitals(hospRes.hospitals);
      if (!form.hospitalId && hospRes.hospitals[0]) {
        setForm((prev) => ({ ...prev, hospitalId: hospRes.hospitals[0].id }));
      }
    }
  };

  useEffect(() => {
    load();
  }, [isAdmin]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    try {
      await apiFetch('/requests', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          hospitalId: isAdmin ? form.hospitalId : undefined,
          neededBy: new Date(form.neededBy).toISOString(),
        }),
      });
      setMsg({ type: 'ok', text: 'Đã gửi yêu cầu cấp phát máu đến kho trung tâm!' });
      setShowCreate(false);
      await load();
    } catch (err: any) {
      setMsg({ type: 'err', text: err.message });
    }
  };

  const handleCancel = async (id: string) => {
    try {
      await apiFetch(`/requests/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'CANCELLED' }),
      });
      await load();
    } catch (err: any) {
      setMsg({ type: 'err', text: err.message });
    }
  };

  const handleViewUnits = async (reqRow: any) => {
    const res = await apiFetch(`/requests/${reqRow.id}/units`);
    setIssuedUnitsModal({ code: reqRow.request_code, units: res.units });
  };

  return (
    <div className="space-y-6">
      {/* Hospital Header & Identity Card */}
      <div className="bg-gradient-to-r from-sky-700 to-sky-600 rounded-2xl p-6 text-white shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
            <Building2 className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-bold">
                {profile?.hospital_name || 'Cổng Bệnh viện — Yêu cầu Cấp phát Máu'}
              </h1>
              {profile?.is_verified && (
                <span className="inline-flex items-center gap-1 text-[11px] bg-white/20 px-2.5 py-0.5 rounded-full font-medium">
                  <BadgeCheck className="w-3.5 h-3.5" />
                  Đã xác thực
                </span>
              )}
            </div>
            <p className="text-xs sm:text-sm text-sky-100 mt-1">
              {profile?.hospital_code
                ? `Mã đơn vị: ${profile.hospital_code} · Giấy phép: ${profile.license_code || 'BYT'} · ${profile.address}`
                : 'Tra cứu tồn kho khả dụng và điều phối yêu cầu cấp phát máu cho các bệnh viện'}
            </p>
          </div>
        </div>
        <button
          onClick={() => setShowCreate(!showCreate)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-sky-800 hover:bg-sky-50 text-sm font-semibold cursor-pointer shadow-xs"
        >
          <Plus className="w-4 h-4" />
          Gửi yêu cầu máu mới
        </button>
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

      {/* Available stock overview */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
        <div className="flex items-center justify-between mb-3">
          <div className="text-xs font-semibold uppercase text-slate-500">
            Tồn kho máu khả dụng tại Ngân hàng Máu Trung tâm
          </div>
          <span className="text-xs text-sky-700 font-medium">
            {COMPATIBILITY_MAP[form.bloodType]}
          </span>
        </div>
        <div className="grid grid-cols-4 sm:grid-cols-8 gap-2.5">
          {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((g) => {
            const row = byBloodGroup.find((x) => x.blood_type === g);
            const count = row?.available_units ?? 0;
            return (
              <div
                key={g}
                className={`p-3 rounded-xl border text-center ${
                  count === 0
                    ? 'bg-rose-50/50 border-rose-200'
                    : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div className="font-bold text-rose-600">{g}</div>
                <div className="text-base font-bold text-slate-900">{count} túi</div>
              </div>
            );
          })}
        </div>
      </div>

      {showCreate && (
        <form
          onSubmit={handleCreate}
          className="bg-white p-6 rounded-2xl border border-sky-200 shadow-xs space-y-4"
        >
          <h2 className="font-semibold text-slate-900">Tạo phiếu yêu cầu máu</h2>

          {isAdmin && (
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Bệnh viện nhận máu *
              </label>
              <select
                required
                value={form.hospitalId}
                onChange={(e) => setForm({ ...form, hospitalId: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              >
                {hospitals.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.hospital_name} ({h.hospital_code})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs text-slate-600 mb-1">Nhóm máu cần</label>
              <select
                value={form.bloodType}
                onChange={(e) => setForm({ ...form, bloodType: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-semibold"
              >
                {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-slate-600 mb-1">Chế phẩm</label>
              <select
                value={form.componentType}
                onChange={(e) => setForm({ ...form, componentType: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              >
                <option value="RED_BLOOD_CELLS">Khối hồng cầu</option>
                <option value="WHOLE_BLOOD">Máu toàn phần</option>
                <option value="PLASMA">Huyết tương</option>
                <option value="PLATELETS">Tiểu cầu</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-slate-600 mb-1">Số lượng (túi)</label>
              <input
                type="number"
                min={1}
                max={100}
                required
                value={form.unitsRequested}
                onChange={(e) =>
                  setForm({ ...form, unitsRequested: Number(e.target.value) })
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-600 mb-1">Mức độ khẩn</label>
              <select
                value={form.urgency}
                onChange={(e) => setForm({ ...form, urgency: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              >
                <option value="EMERGENCY">Khẩn cấp (EMERGENCY)</option>
                <option value="URGENT">Ưu tiên (URGENT)</option>
                <option value="ROUTINE">Định kỳ (ROUTINE)</option>
              </select>
            </div>
          </div>
          <div className="grid sm:grid-cols-3 gap-3">
            <input
              placeholder="Tên bệnh nhân (nếu có)"
              value={form.patientName}
              onChange={(e) => setForm({ ...form, patientName: e.target.value })}
              className="px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
            <input
              placeholder="Chẩn đoán lâm sàng"
              value={form.patientDiagnosis}
              onChange={(e) => setForm({ ...form, patientDiagnosis: e.target.value })}
              className="px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
            <input
              type="datetime-local"
              required
              value={form.neededBy}
              onChange={(e) => setForm({ ...form, neededBy: e.target.value })}
              className="px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-sm cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-sky-600 text-white text-sm font-medium cursor-pointer"
            >
              Gửi yêu cầu
            </button>
          </div>
        </form>
      )}

      {/* Requests table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-x-auto">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center gap-2">
          <Hospital className="w-5 h-5 text-sky-600" />
          <h2 className="font-semibold text-slate-900">Danh sách yêu cầu đã gửi</h2>
        </div>
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-5 py-3">Mã yêu cầu</th>
              {isAdmin && <th className="px-5 py-3">Bệnh viện</th>}
              <th className="px-5 py-3">Nhóm / Chế phẩm</th>
              <th className="px-5 py-3">Bệnh nhân / Thời hạn</th>
              <th className="px-5 py-3">Tiến độ cấp</th>
              <th className="px-5 py-3">Mức độ</th>
              <th className="px-5 py-3">Trạng thái</th>
              <th className="px-5 py-3 text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {requests.map((r) => {
              const pct = Math.min(
                100,
                Math.round((r.units_fulfilled / Math.max(1, r.units_requested)) * 100)
              );
              return (
                <tr key={r.id} className="hover:bg-slate-50/70">
                  <td className="px-5 py-3.5 font-mono font-semibold text-slate-900">
                    {r.request_code}
                  </td>
                  {isAdmin && (
                    <td className="px-5 py-3.5 text-xs text-slate-700 font-medium">
                      {r.hospital_name}
                    </td>
                  )}
                  <td className="px-5 py-3.5">
                    <span className="font-bold text-rose-600 mr-2">{r.blood_type}</span>
                    <span className="text-xs text-slate-600">
                      {COMPONENT_LABELS[r.component_type]}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-xs text-slate-600">
                    <div className="font-medium text-slate-800">
                      {r.patient_name || 'Dự trữ khoa'}
                    </div>
                    <div>Cần trước: {formatDateTime(r.needed_by)}</div>
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="text-xs font-semibold text-slate-800 mb-1">
                      {r.units_fulfilled} / {r.units_requested} túi ({pct}%)
                    </div>
                    <div className="w-24 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-sky-600 rounded-full"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </td>
                  <td className="px-5 py-3.5">
                    <StatusBadge status={r.urgency} />
                  </td>
                  <td className="px-5 py-3.5">
                    <StatusBadge status={r.status} />
                  </td>
                  <td className="px-5 py-3.5 text-right space-x-2">
                    {r.units_fulfilled > 0 && (
                      <button
                        onClick={() => handleViewUnits(r)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-sky-700 hover:text-sky-900 cursor-pointer"
                      >
                        <Package className="w-3.5 h-3.5" />
                        Túi đã cấp
                      </button>
                    )}
                    {r.status === 'PENDING' && (
                      <button
                        onClick={() => handleCancel(r.id)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-rose-600 hover:text-rose-800 cursor-pointer"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        Hủy
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {issuedUnitsModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-xl">
            <h3 className="font-bold text-lg text-slate-900">
              Chi tiết túi máu đã cấp — {issuedUnitsModal.code}
            </h3>
            <div className="divide-y divide-slate-100">
              {issuedUnitsModal.units.map((u) => (
                <div key={u.id} className="py-2.5 flex justify-between text-sm">
                  <div>
                    <div className="font-mono font-semibold">{u.unit_code}</div>
                    <div className="text-xs text-slate-500">
                      {u.blood_type} · {COMPONENT_LABELS[u.component_type]} ·{' '}
                      {u.volume_ml} ml
                    </div>
                  </div>
                  <div className="text-xs text-slate-600">
                    HSD: {formatDate(u.expiry_date)}
                  </div>
                </div>
              ))}
            </div>
            <div className="flex justify-end">
              <button
                onClick={() => setIssuedUnitsModal(null)}
                className="px-4 py-2 rounded-xl bg-slate-900 text-white text-sm cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
