import React, { useEffect, useState } from 'react';
import { FlaskConical, HeartPulse, Search, Stethoscope, UserCheck } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { StatusBadge } from '../components/StatusBadge';
import { COMPONENT_LABELS, formatDateTime } from '../types';

export function MedicalWorkbenchPage() {
  const [tab, setTab] = useState<'queue' | 'lab'>('queue');
  const [appointments, setAppointments] = useState<any[]>([]);
  const [labItems, setLabItems] = useState<any[]>([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [queuePage, setQueuePage] = useState(1);
  const [labPage, setLabPage] = useState(1);
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Modals
  const [screeningAppt, setScreeningAppt] = useState<any | null>(null);
  const [scrForm, setScrForm] = useState({
    weightKg: 58,
    heightCm: 168,
    temperatureC: 36.6,
    systolicBp: 120,
    diastolicBp: 80,
    heartRate: 74,
    hemoglobinGDl: 13.8,
    result: 'PASSED',
    deferralDays: 0,
    notes: '',
  });

  const [donationAppt, setDonationAppt] = useState<any | null>(null);
  const [donForm, setDonForm] = useState({
    volumeMl: 350,
    bagBarcode: `LL-${Date.now().toString().slice(-6)}`,
    componentType: 'RED_BLOOD_CELLS',
    storageLocation: 'Tủ lạnh 4°C (A1)',
    reactionNotes: '',
  });

  const [labItem, setLabItem] = useState<any | null>(null);
  const [labForm, setLabForm] = useState({
    confirmedBloodType: 'O+',
    hivStatus: 'NEGATIVE',
    hbvStatus: 'NEGATIVE',
    hcvStatus: 'NEGATIVE',
    syphilisStatus: 'NEGATIVE',
    malariaStatus: 'NEGATIVE',
    notes: '',
  });

  const load = async () => {
    const [aRes, lRes] = await Promise.all([
      apiFetch('/medical/appointments'),
      apiFetch('/medical/lab-queue'),
    ]);
    setAppointments(aRes.appointments);
    setLabItems(lRes.items);
  };

  useEffect(() => {
    load();
  }, []);

  const handleCheckIn = async (id: string) => {
    setMsg(null);
    try {
      await apiFetch(`/medical/appointments/${id}/checkin`, { method: 'PATCH' });
      setMsg({ type: 'ok', text: 'Đã xác nhận check-in người hiến máu!' });
      await load();
    } catch (err: any) {
      setMsg({ type: 'err', text: err.message });
    }
  };

  const handleSubmitScreening = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!screeningAppt) return;
    setMsg(null);
    try {
      await apiFetch('/medical/screenings', {
        method: 'POST',
        body: JSON.stringify({
          appointmentId: screeningAppt.id,
          ...scrForm,
          questionnaireOk: true,
        }),
      });
      setMsg({ type: 'ok', text: 'Đã lưu kết quả khám sàng lọc!' });
      setScreeningAppt(null);
      await load();
    } catch (err: any) {
      setMsg({ type: 'err', text: err.message });
    }
  };

  const handleSubmitDonation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!donationAppt) return;
    setMsg(null);
    try {
      await apiFetch('/medical/donations', {
        method: 'POST',
        body: JSON.stringify({
          appointmentId: donationAppt.id,
          ...donForm,
        }),
      });
      setMsg({
        type: 'ok',
        text: 'Đã ghi nhận thu nhận máu & đưa túi máu vào khu cách ly chờ xét nghiệm!',
      });
      setDonationAppt(null);
      await load();
    } catch (err: any) {
      setMsg({ type: 'err', text: err.message });
    }
  };

  const handleSubmitLabTest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!labItem) return;
    setMsg(null);
    try {
      const res = await apiFetch('/medical/lab-tests', {
        method: 'POST',
        body: JSON.stringify({
          donationId: labItem.donation_id,
          ...labForm,
        }),
      });
      setMsg({
        type: 'ok',
        text: res.labTest.is_safe_for_use
          ? 'Xét nghiệm âm tính! Hệ thống đã tự động mở khóa túi máu vào kho sẵn sàng.'
          : 'Phát hiện mẫu không đạt! Túi máu đã được tự động chuyển sang trạng thái hủy bỏ.',
      });
      setLabItem(null);
      await load();
    } catch (err: any) {
      setMsg({ type: 'err', text: err.message });
    }
  };

  const waitingCheckIn = appointments.filter((a) => a.status === 'SCHEDULED').length;
  const waitingScreening = appointments.filter((a) => a.status === 'CHECKED_IN').length;
  const readyToCollect = appointments.filter((a) => a.status === 'SCREENING_PASSED').length;
  const pendingLab = labItems.filter((i) => !i.lab_test_id).length;

  const filteredAppointments = appointments.filter((a) => {
    if (statusFilter && a.status !== statusFilter) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      return (
        a.donor_name?.toLowerCase().includes(q) ||
        a.national_id?.toLowerCase().includes(q) ||
        a.campaign_title?.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const PAGE_SIZE = 25;
  const totalQueuePages = Math.max(1, Math.ceil(filteredAppointments.length / PAGE_SIZE));
  const safeQueuePage = Math.min(queuePage, totalQueuePages);
  const pagedAppointments = filteredAppointments.slice(
    (safeQueuePage - 1) * PAGE_SIZE,
    safeQueuePage * PAGE_SIZE
  );

  const totalLabPages = Math.max(1, Math.ceil(labItems.length / PAGE_SIZE));
  const safeLabPage = Math.min(labPage, totalLabPages);
  const pagedLabItems = labItems.slice(
    (safeLabPage - 1) * PAGE_SIZE,
    safeLabPage * PAGE_SIZE
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          Trạm Y tế — Sàng lọc, Thu nhận & Xét nghiệm
        </h1>
        <p className="text-sm text-slate-500">
          Quy trình chuyên môn từ tiếp nhận lịch hẹn đến kiểm định an toàn túi máu
        </p>
      </div>

      {/* Clinical Queue KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white p-4 rounded-2xl border border-teal-100 shadow-xs">
          <div className="text-xs text-slate-500">Chờ check-in</div>
          <div className="text-2xl font-bold text-sky-700 mt-1">{waitingCheckIn}</div>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-teal-100 shadow-xs">
          <div className="text-xs text-slate-500">Chờ khám sàng lọc</div>
          <div className="text-2xl font-bold text-amber-600 mt-1">{waitingScreening}</div>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-teal-100 shadow-xs">
          <div className="text-xs text-slate-500">Đạt sàng lọc · Chờ lấy máu</div>
          <div className="text-2xl font-bold text-teal-700 mt-1">{readyToCollect}</div>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-teal-100 shadow-xs">
          <div className="text-xs text-slate-500">Túi máu chờ KQ xét nghiệm</div>
          <div className="text-2xl font-bold text-rose-600 mt-1">{pendingLab}</div>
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

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-2">
        <div className="flex gap-2">
          <button
            onClick={() => setTab('queue')}
            className={`px-4 py-2 rounded-xl text-sm font-medium flex items-center gap-2 cursor-pointer ${
              tab === 'queue'
                ? 'bg-teal-600 text-white'
                : 'bg-white text-slate-600 border border-slate-200'
            }`}
          >
            <Stethoscope className="w-4 h-4" />
            Tiếp nhận & Khám sàng lọc ({appointments.length})
          </button>
          <button
            onClick={() => setTab('lab')}
            className={`px-4 py-2 rounded-xl text-sm font-medium flex items-center gap-2 cursor-pointer ${
              tab === 'lab'
                ? 'bg-teal-600 text-white'
                : 'bg-white text-slate-600 border border-slate-200'
            }`}
          >
            <FlaskConical className="w-4 h-4" />
            Xét nghiệm túi máu ({pendingLab} chờ KQ)
          </button>
        </div>

        {tab === 'queue' && (
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setQueuePage(1);
                }}
                placeholder="Tìm tên / CCCD..."
                className="pl-8 pr-3 py-1.5 rounded-xl border border-slate-300 bg-white text-xs"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setQueuePage(1);
              }}
              className="px-3 py-1.5 rounded-xl border border-slate-300 bg-white text-xs"
            >
              <option value="">Tất cả trạng thái</option>
              <option value="SCHEDULED">Đã đặt lịch</option>
              <option value="CHECKED_IN">Đã check-in</option>
              <option value="SCREENING_PASSED">Đạt sàng lọc</option>
              <option value="SCREENING_DEFERRED">Tạm hoãn</option>
              <option value="COMPLETED">Hoàn thành</option>
            </select>
          </div>
        )}
      </div>

      {tab === 'queue' ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3">Người hiến</th>
                <th className="px-5 py-3">Nhóm máu</th>
                <th className="px-5 py-3">Chiến dịch / Thời gian</th>
                <th className="px-5 py-3">Trạng thái</th>
                <th className="px-5 py-3 text-right">Thao tác chuyên môn</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pagedAppointments.map((a) => (
                <tr key={a.id} className="hover:bg-slate-50/60">
                  <td className="px-5 py-3.5">
                    <div className="font-semibold text-slate-900">{a.donor_name}</div>
                    <div className="text-xs text-slate-500">
                      CCCD: {a.national_id} · SĐT: {a.donor_phone}
                    </div>
                  </td>
                  <td className="px-5 py-3.5 font-semibold text-rose-600">
                    {a.blood_type === 'UNKNOWN' ? 'Chưa rõ' : a.blood_type}
                  </td>
                  <td className="px-5 py-3.5 text-xs text-slate-600">
                    <div className="font-medium text-slate-800">{a.campaign_title}</div>
                    <div>
                      {formatDateTime(a.scheduled_at)} ({a.time_slot})
                    </div>
                  </td>
                  <td className="px-5 py-3.5">
                    <StatusBadge status={a.status} />
                  </td>
                  <td className="px-5 py-3.5 text-right space-x-2">
                    {a.status === 'SCHEDULED' && (
                      <button
                        onClick={() => handleCheckIn(a.id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-medium hover:bg-blue-700 cursor-pointer"
                      >
                        <UserCheck className="w-3.5 h-3.5" />
                        Check-in
                      </button>
                    )}
                    {['SCHEDULED', 'CHECKED_IN'].includes(a.status) && (
                      <button
                        onClick={() => setScreeningAppt(a)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-500 text-white text-xs font-medium hover:bg-amber-600 cursor-pointer"
                      >
                        <Stethoscope className="w-3.5 h-3.5" />
                        Khám sàng lọc
                      </button>
                    )}
                    {a.status === 'SCREENING_PASSED' && (
                      <button
                        onClick={() => {
                          setDonForm({
                            ...donForm,
                            bagBarcode: `LL-${Date.now().toString().slice(-6)}`,
                          });
                          setDonationAppt(a);
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-medium hover:bg-rose-700 cursor-pointer"
                      >
                        <HeartPulse className="w-3.5 h-3.5" />
                        Thu nhận máu
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {totalQueuePages > 1 && (
            <div className="px-5 py-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
              <span>
                Hiển thị {(safeQueuePage - 1) * PAGE_SIZE + 1}–
                {Math.min(filteredAppointments.length, safeQueuePage * PAGE_SIZE)} /{' '}
                {filteredAppointments.length} lịch hẹn
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={safeQueuePage <= 1}
                  onClick={() => setQueuePage(safeQueuePage - 1)}
                  className="px-3 py-1 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                >
                  Trước
                </button>
                <span className="font-medium text-slate-700">
                  Trang {safeQueuePage} / {totalQueuePages}
                </span>
                <button
                  type="button"
                  disabled={safeQueuePage >= totalQueuePages}
                  onClick={() => setQueuePage(safeQueuePage + 1)}
                  className="px-3 py-1 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                >
                  Sau
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3">Mã túi máu</th>
                <th className="px-5 py-3">Người hiến</th>
                <th className="px-5 py-3">Chế phẩm</th>
                <th className="px-5 py-3">Trạng thái túi</th>
                <th className="px-5 py-3">Kết quả XN</th>
                <th className="px-5 py-3 text-right">Xét nghiệm</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pagedLabItems.map((item) => (
                <tr key={item.unit_id || item.donation_id} className="hover:bg-slate-50/60">
                  <td className="px-5 py-3.5">
                    <div className="font-mono font-semibold text-slate-900">
                      {item.unit_code || item.bag_barcode}
                    </div>
                    <div className="text-xs text-slate-500">{item.volume_ml} ml</div>
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="font-medium text-slate-900">{item.donor_name}</div>
                    <div className="text-xs text-slate-500">
                      Khai báo: {item.declared_blood_type}
                    </div>
                  </td>
                  <td className="px-5 py-3.5 text-xs text-slate-700">
                    {COMPONENT_LABELS[item.component_type] || item.component_type}
                  </td>
                  <td className="px-5 py-3.5">
                    {item.unit_status ? <StatusBadge status={item.unit_status} /> : '—'}
                  </td>
                  <td className="px-5 py-3.5 text-xs">
                    {item.lab_test_id ? (
                      <div>
                        <span className="font-semibold text-rose-700">
                          {item.confirmed_blood_type}
                        </span>{' '}
                        ·{' '}
                        <span
                          className={
                            item.is_safe_for_use
                              ? 'text-emerald-700 font-semibold'
                              : 'text-rose-700 font-semibold'
                          }
                        >
                          {item.is_safe_for_use ? 'An toàn (Âm tính)' : 'Có phản ứng'}
                        </span>
                      </div>
                    ) : (
                      <span className="text-amber-700 font-medium">Chờ nhập kết quả</span>
                    )}
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <button
                      onClick={() => {
                        setLabForm({
                          confirmedBloodType:
                            item.declared_blood_type !== 'UNKNOWN'
                              ? item.declared_blood_type
                              : 'O+',
                          hivStatus: item.hiv_status || 'NEGATIVE',
                          hbvStatus: item.hbv_status || 'NEGATIVE',
                          hcvStatus: item.hcv_status || 'NEGATIVE',
                          syphilisStatus: item.syphilis_status || 'NEGATIVE',
                          malariaStatus: item.malaria_status || 'NEGATIVE',
                          notes: '',
                        });
                        setLabItem(item);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-medium hover:bg-slate-800 cursor-pointer"
                    >
                      {item.lab_test_id ? 'Cập nhật XN' : 'Nhập KQ xét nghiệm'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {totalLabPages > 1 && (
            <div className="px-5 py-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
              <span>
                Hiển thị {(safeLabPage - 1) * PAGE_SIZE + 1}–
                {Math.min(labItems.length, safeLabPage * PAGE_SIZE)} / {labItems.length} mẫu xét
                nghiệm
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={safeLabPage <= 1}
                  onClick={() => setLabPage(safeLabPage - 1)}
                  className="px-3 py-1 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                >
                  Trước
                </button>
                <span className="font-medium text-slate-700">
                  Trang {safeLabPage} / {totalLabPages}
                </span>
                <button
                  type="button"
                  disabled={safeLabPage >= totalLabPages}
                  onClick={() => setLabPage(safeLabPage + 1)}
                  className="px-3 py-1 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                >
                  Sau
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Screening Modal */}
      {screeningAppt && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmitScreening}
            className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-xl"
          >
            <h3 className="font-bold text-lg text-slate-900">
              Phiếu khám sàng lọc — {screeningAppt.donor_name}
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
              <div>
                <label className="block text-slate-600 mb-1">Cân nặng (kg)</label>
                <input
                  type="number"
                  step="0.1"
                  required
                  value={scrForm.weightKg}
                  onChange={(e) =>
                    setScrForm({ ...scrForm, weightKg: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-slate-600 mb-1">Chiều cao (cm)</label>
                <input
                  type="number"
                  step="1"
                  value={scrForm.heightCm}
                  onChange={(e) =>
                    setScrForm({ ...scrForm, heightCm: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-slate-600 mb-1">Nhiệt độ (°C)</label>
                <input
                  type="number"
                  step="0.1"
                  required
                  value={scrForm.temperatureC}
                  onChange={(e) =>
                    setScrForm({ ...scrForm, temperatureC: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-slate-600 mb-1">Hemoglobin (g/dL)</label>
                <input
                  type="number"
                  step="0.1"
                  required
                  value={scrForm.hemoglobinGDl}
                  onChange={(e) =>
                    setScrForm({ ...scrForm, hemoglobinGDl: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-slate-600 mb-1">HA Tâm thu</label>
                <input
                  type="number"
                  required
                  value={scrForm.systolicBp}
                  onChange={(e) =>
                    setScrForm({ ...scrForm, systolicBp: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-slate-600 mb-1">HA Tâm trương</label>
                <input
                  type="number"
                  required
                  value={scrForm.diastolicBp}
                  onChange={(e) =>
                    setScrForm({ ...scrForm, diastolicBp: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-slate-600 mb-1">Nhịp tim (l/p)</label>
                <input
                  type="number"
                  required
                  value={scrForm.heartRate}
                  onChange={(e) =>
                    setScrForm({ ...scrForm, heartRate: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-600 mb-1">Kết luận</label>
                <select
                  value={scrForm.result}
                  onChange={(e) => setScrForm({ ...scrForm, result: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                >
                  <option value="PASSED">Đạt điều kiện hiến máu</option>
                  <option value="TEMPORARY_DEFER">Tạm hoãn có thời hạn</option>
                  <option value="PERMANENT_DEFER">Tạm hoãn vĩnh viễn</option>
                </select>
              </div>
              {scrForm.result === 'TEMPORARY_DEFER' && (
                <div>
                  <label className="block text-xs text-slate-600 mb-1">
                    Số ngày tạm hoãn
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={scrForm.deferralDays}
                    onChange={(e) =>
                      setScrForm({ ...scrForm, deferralDays: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
              )}
            </div>

            <input
              placeholder="Ghi chú bác sĩ..."
              value={scrForm.notes}
              onChange={(e) => setScrForm({ ...scrForm, notes: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setScreeningAppt(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-sm cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-rose-600 text-white text-sm font-medium cursor-pointer"
              >
                Lưu kết quả sàng lọc
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Donation Collection Modal */}
      {donationAppt && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmitDonation}
            className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl"
          >
            <h3 className="font-bold text-lg text-slate-900">
              Ghi nhận thu nhận máu — {donationAppt.donor_name}
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-600 mb-1">Thể tích (ml)</label>
                <select
                  value={donForm.volumeMl}
                  onChange={(e) =>
                    setDonForm({ ...donForm, volumeMl: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                >
                  <option value={250}>250 ml</option>
                  <option value={350}>350 ml</option>
                  <option value={450}>450 ml</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-600 mb-1">Chế phẩm lưu kho</label>
                <select
                  value={donForm.componentType}
                  onChange={(e) =>
                    setDonForm({ ...donForm, componentType: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                >
                  <option value="RED_BLOOD_CELLS">Khối hồng cầu</option>
                  <option value="WHOLE_BLOOD">Máu toàn phần</option>
                  <option value="PLASMA">Huyết tương</option>
                  <option value="PLATELETS">Tiểu cầu</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs text-slate-600 mb-1">Mã vạch túi máu</label>
              <input
                required
                value={donForm.bagBarcode}
                onChange={(e) => setDonForm({ ...donForm, bagBarcode: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-600 mb-1">Vị trí lưu trữ</label>
              <input
                required
                value={donForm.storageLocation}
                onChange={(e) =>
                  setDonForm({ ...donForm, storageLocation: e.target.value })
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDonationAppt(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-sm cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-rose-600 text-white text-sm font-medium cursor-pointer"
              >
                Xác nhận thu nhận
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Lab Test Modal */}
      {labItem && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmitLabTest}
            className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl"
          >
            <h3 className="font-bold text-lg text-slate-900">
              Kết quả Xét nghiệm — {labItem.unit_code || labItem.bag_barcode}
            </h3>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Xác nhận nhóm máu (ABO/Rh)
              </label>
              <select
                value={labForm.confirmedBloodType}
                onChange={(e) =>
                  setLabForm({ ...labForm, confirmedBloodType: e.target.value })
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-semibold"
              >
                {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              {[
                ['hivStatus', 'HIV'],
                ['hbvStatus', 'Viêm gan B (HBV)'],
                ['hcvStatus', 'Viêm gan C (HCV)'],
                ['syphilisStatus', 'Giang mai'],
                ['malariaStatus', 'Sốt rét'],
              ].map(([key, label]) => (
                <div key={key}>
                  <label className="block text-slate-600 mb-1">{label}</label>
                  <select
                    value={(labForm as any)[key]}
                    onChange={(e) =>
                      setLabForm({ ...labForm, [key]: e.target.value })
                    }
                    className="w-full px-2.5 py-2 rounded-lg border border-slate-300 text-sm"
                  >
                    <option value="NEGATIVE">Âm tính</option>
                    <option value="POSITIVE">Dương tính</option>
                    <option value="INCONCLUSIVE">Chưa kết luận</option>
                  </select>
                </div>
              ))}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setLabItem(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-sm cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-slate-900 text-white text-sm font-medium cursor-pointer"
              >
                Lưu & Duyệt kết quả
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
