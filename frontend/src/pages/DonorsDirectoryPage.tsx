import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Droplet,
  MapPin,
  Search,
  ShieldAlert,
  Users,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import { formatDate } from '../types';
import { VIETNAM_PROVINCES, VIETNAM_REGION_LABELS, VietnamRegion } from '../data/vietnamLocations';

const PAGE_SIZE = 25;

export function DonorsDirectoryPage() {
  const [donors, setDonors] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState('');
  const [bloodType, setBloodType] = useState('');
  const [province, setProvince] = useState('');
  const [eligibleOnly, setEligibleOnly] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = async (targetPage = page) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (bloodType) params.set('bloodType', bloodType);
      if (province) params.set('province', province);
      if (eligibleOnly) params.set('eligibleOnly', 'true');
      params.set('page', String(targetPage));
      params.set('limit', String(PAGE_SIZE));
      const res = await apiFetch(`/donors?${params.toString()}`);
      setDonors(res.donors || []);
      setTotal(res.total ?? (res.donors?.length || 0));
      setPage(res.page ?? targetPage);
      setTotalPages(res.totalPages ?? 1);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(1);
  }, [bloodType, province, eligibleOnly]);

  const handleSearchSubmit = () => {
    load(1);
  };

  const handlePageChange = (nextPage: number) => {
    if (nextPage < 1 || nextPage > totalPages) return;
    load(nextPage);
  };

  const startIdx = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const endIdx = Math.min(total, page * PAGE_SIZE);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          Danh bạ & Tra cứu Hồ sơ Người hiến máu Toàn quốc
        </h1>
        <p className="text-sm text-slate-500">
          Tra cứu nhóm máu, CCCD, tỉnh/thành phố, tình trạng đủ điều kiện hiến (84 ngày) và lịch sử tạm hoãn
        </p>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-60">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSearchSubmit()}
            placeholder="Tìm theo họ tên, CCCD, email, SĐT, địa chỉ..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-sm"
          />
        </div>
        <select
          value={province}
          onChange={(e) => setProvince(e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm"
        >
          <option value="">Tất cả tỉnh / thành phố</option>
          {(['NORTH', 'CENTRAL', 'SOUTH'] as VietnamRegion[]).map((reg) => (
            <optgroup key={reg} label={VIETNAM_REGION_LABELS[reg].vi}>
              {VIETNAM_PROVINCES.filter((p) => p.region === reg).map((p) => (
                <option key={p.name} value={p.name}>
                  {p.name}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
        <select
          value={bloodType}
          onChange={(e) => setBloodType(e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm"
        >
          <option value="">Tất cả nhóm máu</option>
          {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'UNKNOWN'].map((g) => (
            <option key={g} value={g}>
              {g === 'UNKNOWN' ? 'Chưa xác định' : g}
            </option>
          ))}
        </select>
        <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            checked={eligibleOnly}
            onChange={(e) => setEligibleOnly(e.target.checked)}
            className="rounded border-slate-300"
          />
          Chỉ hiện người đủ điều kiện
        </label>
        <button
          onClick={handleSearchSubmit}
          className="px-4 py-2 rounded-xl bg-slate-900 text-white text-sm font-medium hover:bg-slate-800 cursor-pointer"
        >
          Tìm kiếm
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-x-auto">
        <div className="px-5 py-3.5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
            <Users className="w-4 h-4 text-teal-600" />
            Tìm thấy {total} hồ sơ
            {total > 0 && (
              <span className="font-normal text-slate-500">
                (Hiển thị {startIdx}–{endIdx})
              </span>
            )}
          </span>
          {totalPages > 1 && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => handlePageChange(page - 1)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                Trước
              </button>
              <span className="font-medium text-slate-700">
                Trang {page} / {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => handlePageChange(page + 1)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
              >
                Sau
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
        {loading ? (
          <div className="p-6 text-sm text-slate-500">Đang tải danh sách...</div>
        ) : donors.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            Không tìm thấy hồ sơ người hiến máu nào phù hợp với bộ lọc.
          </div>
        ) : (
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3">Người hiến máu</th>
                <th className="px-5 py-3">Nhóm máu</th>
                <th className="px-5 py-3">Số lần hiến</th>
                <th className="px-5 py-3">Lần gần nhất</th>
                <th className="px-5 py-3">Điều kiện hiện tại</th>
                <th className="px-5 py-3">Liên hệ khẩn</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {donors.map((d) => (
                <tr key={d.id} className="hover:bg-slate-50/70">
                  <td className="px-5 py-3.5">
                    <div className="font-semibold text-slate-900">{d.full_name}</div>
                    <div className="text-xs text-slate-500">
                      CCCD: {d.national_id} · SĐT: {d.phone}
                    </div>
                    <div className="text-[11px] text-slate-500 inline-flex items-center gap-1 mt-0.5">
                      <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                      {d.address || '—'}
                    </div>
                  </td>
                  <td className="px-5 py-3.5">
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 font-bold text-xs border border-rose-200">
                      <Droplet className="w-3 h-3" />
                      {d.blood_type === 'UNKNOWN' ? 'Chưa rõ' : d.blood_type}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 font-semibold text-slate-900">
                    {d.total_donations} lần
                  </td>
                  <td className="px-5 py-3.5 text-xs text-slate-600">
                    {formatDate(d.last_donation_date)}
                  </td>
                  <td className="px-5 py-3.5 text-xs">
                    {d.is_permanently_deferred ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-50 text-rose-700 border border-rose-200 font-medium">
                        <ShieldAlert className="w-3.5 h-3.5" />
                        Hoãn vĩnh viễn
                      </span>
                    ) : d.is_eligible_now ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-medium">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Đủ điều kiện
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200 font-medium">
                        <Clock className="w-3.5 h-3.5" />
                        Từ {formatDate(d.next_eligible_date)}
                      </span>
                    )}
                  </td>
                  <td className="px-5 py-3.5 text-xs text-slate-600">
                    {d.emergency_contact_name ? (
                      <>
                        <div className="font-medium text-slate-800">
                          {d.emergency_contact_name}
                        </div>
                        <div>{d.emergency_contact_phone}</div>
                      </>
                    ) : (
                      '—'
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {totalPages > 1 && !loading && (
          <div className="px-5 py-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>
              Hiển thị {startIdx}–{endIdx} trên tổng số {total} người hiến máu
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => handlePageChange(page - 1)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                Trang trước
              </button>
              <span className="font-medium text-slate-700">
                {page} / {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => handlePageChange(page + 1)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
              >
                Trang sau
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
