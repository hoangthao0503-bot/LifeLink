import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  CalendarCheck,
  CalendarPlus,
  CheckCircle2,
  Clock,
  Droplet,
  Edit3,
  FileHeart,
  Phone,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { StatusBadge } from '../components/StatusBadge';
import { formatDate, formatDateTime } from '../types';

function getMilestone(total: number) {
  if (total >= 10) return { label: 'Đại sứ Giọt hồng Vàng', cls: 'bg-amber-100 text-amber-800 border-amber-300' };
  if (total >= 5) return { label: 'Chiến sĩ Giọt hồng Bạc', cls: 'bg-slate-100 text-slate-800 border-slate-300' };
  if (total >= 1) return { label: 'Người hiến máu Nhân ái', cls: 'bg-rose-100 text-rose-800 border-rose-200' };
  return { label: 'Thành viên mới', cls: 'bg-sky-50 text-sky-700 border-sky-200' };
}

export function DonorDashboardPage() {
  const { refreshMe } = useAuth();
  const [data, setData] = useState<{
    profile: any;
    appointments: any[];
    donations: any[];
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [profileForm, setProfileForm] = useState({
    fullName: '',
    phone: '',
    weightKg: 60,
    address: '',
    emergencyContactName: '',
    emergencyContactPhone: '',
    medicalHistoryNotes: '',
  });

  const load = async () => {
    try {
      setLoading(true);
      const res = await apiFetch('/donors/me/dashboard');
      setData(res);
      setProfileForm({
        fullName: res.profile.full_name || '',
        phone: res.profile.phone || '',
        weightKg: Number(res.profile.weight_kg || 55),
        address: res.profile.address || '',
        emergencyContactName: res.profile.emergency_contact_name || '',
        emergencyContactPhone: res.profile.emergency_contact_phone || '',
        medicalHistoryNotes: res.profile.medical_history_notes || '',
      });
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleCancel = async (id: string) => {
    setMsg(null);
    try {
      await apiFetch(`/donors/me/appointments/${id}`, { method: 'DELETE' });
      setMsg({ type: 'ok', text: 'Đã hủy lịch hẹn hiến máu.' });
      await load();
    } catch (err: any) {
      setMsg({ type: 'err', text: err.message });
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    try {
      await apiFetch('/auth/profile', {
        method: 'PUT',
        body: JSON.stringify(profileForm),
      });
      setEditOpen(false);
      setMsg({ type: 'ok', text: 'Đã cập nhật hồ sơ cá nhân & thông tin liên hệ khẩn cấp!' });
      await Promise.all([load(), refreshMe()]);
    } catch (err: any) {
      setMsg({ type: 'err', text: err.message });
    }
  };

  if (loading) {
    return <div className="text-sm text-slate-500 py-8">Đang tải hồ sơ hiến máu...</div>;
  }
  if (error || !data) {
    return <div className="p-4 bg-rose-50 text-rose-700 rounded-xl">{error}</div>;
  }

  const { profile, appointments, donations } = data;
  const milestone = getMilestone(Number(profile.total_donations || 0));
  const totalVolumeMl = donations.reduce((sum, d) => sum + Number(d.volume_ml || 0), 0);

  return (
    <div className="space-y-6">
      {/* Hero & Digital Donor Card */}
      <div className="grid lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-7 bg-gradient-to-br from-rose-600 via-rose-600 to-rose-700 rounded-2xl p-6 text-white shadow-sm flex flex-col justify-between">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="text-xs uppercase tracking-wider text-rose-100 font-semibold">
                Thẻ Hiến Máu Điện Tử · LifeLink
              </div>
              <h1 className="text-2xl font-bold mt-1">{profile.full_name}</h1>
              <p className="text-xs text-rose-100 mt-1">
                CCCD: <span className="font-mono">{profile.national_id}</span> · SĐT: {profile.phone}
              </p>
            </div>
            <div className="bg-white/15 backdrop-blur px-4 py-2.5 rounded-2xl text-center border border-white/20">
              <div className="text-[11px] text-rose-100">Nhóm máu</div>
              <div className="text-2xl font-extrabold">
                {profile.blood_type === 'UNKNOWN' ? '?' : profile.blood_type}
              </div>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-white/20 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full bg-white text-rose-700">
                <Award className="w-3.5 h-3.5" />
                {milestone.label}
              </span>
              <span className="text-xs text-rose-100">
                Tổng lượng máu đã hiến: <strong>{totalVolumeMl} ml</strong>
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setEditOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-medium transition-colors cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" />
                Cập nhật hồ sơ
              </button>
              <Link
                to="/campaigns"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white text-rose-700 hover:bg-rose-50 text-xs font-semibold transition-colors"
              >
                <CalendarPlus className="w-3.5 h-3.5" />
                Đặt lịch hiến máu
              </Link>
            </div>
          </div>
        </div>

        {/* Eligibility & Quick Health Card */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-xs font-medium text-slate-500 mb-2">
              <span>Điều kiện hiến máu (Quy tắc 84 ngày)</span>
              {profile.is_eligible_now ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              ) : (
                <Clock className="w-5 h-5 text-amber-600" />
              )}
            </div>
            {profile.is_permanently_deferred ? (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-sm font-semibold text-rose-700">
                Tạm hoãn vĩnh viễn: {profile.deferral_reason || 'Theo chỉ định bác sĩ'}
              </div>
            ) : profile.is_eligible_now ? (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200">
                <div className="text-base font-bold text-emerald-800">
                  Đủ điều kiện hiến máu ngay hôm nay
                </div>
                <p className="text-xs text-emerald-700 mt-0.5">
                  Cơ thể bạn đã phục hồi đủ thời gian giữa các lần hiến.
                </p>
              </div>
            ) : (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200">
                <div className="text-base font-bold text-amber-800">
                  Đang trong thời gian phục hồi
                </div>
                <p className="text-xs text-amber-700 mt-0.5">
                  Ngày đủ điều kiện tiếp theo:{' '}
                  <strong>{formatDate(profile.next_eligible_date)}</strong>
                </p>
              </div>
            )}
          </div>

          <div className="grid grid-cols-3 gap-2.5 mt-4 pt-4 border-t border-slate-100 text-xs">
            <div>
              <div className="text-slate-400">Số lần hiến</div>
              <div className="font-bold text-slate-900 text-base flex items-center gap-1">
                <FileHeart className="w-3.5 h-3.5 text-rose-600" />
                {profile.total_donations}
              </div>
            </div>
            <div>
              <div className="text-slate-400">Cân nặng</div>
              <div className="font-bold text-slate-900 text-base">
                {profile.weight_kg ? `${profile.weight_kg} kg` : '—'}
              </div>
            </div>
            <div>
              <div className="text-slate-400">Lần gần nhất</div>
              <div className="font-semibold text-slate-900">
                {formatDate(profile.last_donation_date)}
              </div>
            </div>
          </div>

          <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
            <span className="flex items-center gap-1.5 truncate">
              <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              Liên hệ khẩn: <strong>{profile.emergency_contact_name || 'Chưa có'}</strong>
              {profile.emergency_contact_phone ? ` (${profile.emergency_contact_phone})` : ''}
            </span>
          </div>
        </div>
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

      {/* Appointments */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CalendarCheck className="w-5 h-5 text-rose-600" />
            <h2 className="font-semibold text-slate-900">Lịch hẹn hiến máu của bạn</h2>
          </div>
          <span className="text-xs text-slate-500">{appointments.length} lịch hẹn</span>
        </div>
        {appointments.length === 0 ? (
          <div className="p-6 text-sm text-slate-500">
            Bạn chưa có lịch hẹn nào. Hãy chọn chiến dịch phù hợp để đăng ký!
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-6 py-3">Chiến dịch</th>
                  <th className="px-6 py-3">Địa điểm</th>
                  <th className="px-6 py-3">Thời gian</th>
                  <th className="px-6 py-3">Trạng thái</th>
                  <th className="px-6 py-3 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {appointments.map((a) => (
                  <tr key={a.id} className="hover:bg-slate-50/70">
                    <td className="px-6 py-3.5 font-medium text-slate-900">
                      {a.campaign_title}
                    </td>
                    <td className="px-6 py-3.5 text-slate-600">{a.location_name}</td>
                    <td className="px-6 py-3.5 text-slate-600">
                      {formatDate(a.scheduled_at)} ({a.time_slot})
                    </td>
                    <td className="px-6 py-3.5">
                      <StatusBadge status={a.status} />
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      {a.status === 'SCHEDULED' && (
                        <button
                          onClick={() => handleCancel(a.id)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-rose-600 hover:text-rose-800 cursor-pointer"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          Hủy lịch
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Donation History & Lab Results */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center gap-2">
          <Droplet className="w-5 h-5 text-rose-600" />
          <h2 className="font-semibold text-slate-900">
            Lịch sử hiến máu & Kết quả xét nghiệm chi tiết
          </h2>
        </div>
        {donations.length === 0 ? (
          <div className="p-6 text-sm text-slate-500">Chưa có dữ liệu hiến máu.</div>
        ) : (
          <div className="divide-y divide-slate-100">
            {donations.map((d) => (
              <div key={d.id} className="p-6 space-y-3">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <span className="font-semibold text-slate-900">
                        {d.campaign_title}
                      </span>
                      <span className="text-xs px-2 py-0.5 rounded bg-slate-100 font-mono text-slate-700">
                        {d.bag_barcode}
                      </span>
                    </div>
                    <div className="text-xs text-slate-500 mt-1">
                      Ngày hiến: {formatDateTime(d.donated_at)} · Thể tích:{' '}
                      <strong>{d.volume_ml} ml</strong> · Hb:{' '}
                      {d.hemoglobin_g_dl ?? '—'} g/dL · Huyết áp: {d.systolic_bp}/{d.diastolic_bp} mmHg
                    </div>
                  </div>

                  {d.tested_at ? (
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 border border-rose-200">
                        Nhóm máu XN: {d.confirmed_blood_type}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-lg border ${
                          d.is_safe_for_use
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-rose-50 text-rose-700 border-rose-200'
                        }`}
                      >
                        <ShieldCheck className="w-3.5 h-3.5" />
                        {d.is_safe_for_use ? 'Đạt chuẩn an toàn' : 'Cần tư vấn y tế'}
                      </span>
                    </div>
                  ) : (
                    <StatusBadge status="QUARANTINE" />
                  )}
                </div>

                {d.tested_at && (
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-2">
                    {[
                      ['HIV', d.hiv_status],
                      ['Viêm gan B', d.hbv_status],
                      ['Viêm gan C', d.hcv_status],
                      ['Giang mai', d.syphilis_status],
                      ['Sốt rét', d.malaria_status],
                    ].map(([label, st]) => (
                      <div
                        key={label}
                        className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between text-xs"
                      >
                        <span className="text-slate-600">{label}</span>
                        <StatusBadge status={st} />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Edit Profile Modal */}
      {editOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveProfile}
            className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-xl"
          >
            <h3 className="font-bold text-lg text-slate-900">
              Cập nhật Hồ sơ Người hiến máu
            </h3>
            <div className="grid sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block text-slate-600 mb-1">Họ và tên</label>
                <input
                  required
                  value={profileForm.fullName}
                  onChange={(e) => setProfileForm({ ...profileForm, fullName: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-slate-600 mb-1">Số điện thoại</label>
                <input
                  required
                  value={profileForm.phone}
                  onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-slate-600 mb-1">Cân nặng (kg)</label>
                <input
                  type="number"
                  step="0.5"
                  min={30}
                  max={250}
                  value={profileForm.weightKg}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, weightKg: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-slate-600 mb-1">Địa chỉ liên hệ</label>
                <input
                  value={profileForm.address}
                  onChange={(e) => setProfileForm({ ...profileForm, address: e.target.value })}
                  placeholder="VD: Q. Cầu Giấy, Hà Nội / Q. Hải Châu, Đà Nẵng..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-slate-600 mb-1">Người liên hệ khẩn cấp</label>
                <input
                  value={profileForm.emergencyContactName}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, emergencyContactName: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-slate-600 mb-1">SĐT liên hệ khẩn cấp</label>
                <input
                  value={profileForm.emergencyContactPhone}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, emergencyContactPhone: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
            </div>
            <div className="text-xs">
              <label className="block text-slate-600 mb-1">Ghi chú tiền sử sức khỏe</label>
              <textarea
                rows={2}
                value={profileForm.medicalHistoryNotes}
                onChange={(e) =>
                  setProfileForm({ ...profileForm, medicalHistoryNotes: e.target.value })
                }
                placeholder="Dị ứng, bệnh nền hoặc ghi chú lưu ý..."
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-sm cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-rose-600 text-white text-sm font-medium cursor-pointer"
              >
                Lưu thay đổi
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
