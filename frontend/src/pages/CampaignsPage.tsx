import React, { useEffect, useMemo, useState } from 'react';
import { CalendarHeart, MapPin, Plus, Search, Users } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { StatusBadge } from '../components/StatusBadge';
import { formatDate } from '../types';
import {
  detectProvinceFromAddress,
  VIETNAM_REGION_LABELS,
  VietnamRegion,
} from '../data/vietnamLocations';

export function CampaignsPage() {
  const { user } = useAuth();
  const [campaigns, setCampaigns] = useState<any[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [regionFilter, setRegionFilter] = useState<string>('');
  const [provinceFilter, setProvinceFilter] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [bookingCampaign, setBookingCampaign] = useState<any | null>(null);
  const [scheduledDate, setScheduledDate] = useState(
    new Date(Date.now() + 86400000).toISOString().slice(0, 10)
  );
  const [timeSlot, setTimeSlot] = useState('08:00-09:00');
  const [notes, setNotes] = useState('');
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Admin Create Campaign
  const [showCreate, setShowCreate] = useState(false);
  const [newCamp, setNewCamp] = useState({
    title: '',
    description: '',
    locationName: '',
    address: '',
    startDate: new Date().toISOString().slice(0, 10),
    endDate: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
    targetUnits: 150,
    status: 'ACTIVE',
  });

  const load = async () => {
    setLoading(true);
    try {
      const res = await apiFetch('/campaigns');
      setCampaigns(res.campaigns);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookingCampaign) return;
    setMsg(null);
    try {
      await apiFetch('/donors/me/appointments', {
        method: 'POST',
        body: JSON.stringify({
          campaignId: bookingCampaign.id,
          scheduledAt: new Date(`${scheduledDate}T08:00:00`).toISOString(),
          timeSlot,
          notes,
        }),
      });
      setMsg({ type: 'ok', text: 'Đặt lịch hiến máu thành công!' });
      setBookingCampaign(null);
      await load();
    } catch (err: any) {
      setMsg({ type: 'err', text: err.message });
    }
  };

  const handleCreateCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    try {
      await apiFetch('/campaigns', {
        method: 'POST',
        body: JSON.stringify({
          ...newCamp,
          startDate: new Date(`${newCamp.startDate}T07:00:00`).toISOString(),
          endDate: new Date(`${newCamp.endDate}T17:00:00`).toISOString(),
        }),
      });
      setShowCreate(false);
      setMsg({ type: 'ok', text: 'Đã tạo chiến dịch hiến máu mới!' });
      await load();
    } catch (err: any) {
      setMsg({ type: 'err', text: err.message });
    }
  };

  const handleStatusChange = async (campaignId: string, status: string) => {
    setMsg(null);
    try {
      await apiFetch(`/campaigns/${campaignId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      setMsg({ type: 'ok', text: 'Đã cập nhật trạng thái chiến dịch!' });
      await load();
    } catch (err: any) {
      setMsg({ type: 'err', text: err.message });
    }
  };

  const availableProvinces = useMemo(() => {
    const set = new Set<string>();
    campaigns.forEach((c) => {
      const det = detectProvinceFromAddress(`${c.location_name || ''} ${c.address || ''}`);
      if (!regionFilter || det.region === regionFilter) {
        set.add(det.name);
      }
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'vi'));
  }, [campaigns, regionFilter]);

  const filteredCampaigns = useMemo(() => {
    return campaigns.filter((c) => {
      if (statusFilter && c.status !== statusFilter) return false;
      const det = detectProvinceFromAddress(`${c.location_name || ''} ${c.address || ''}`);
      if (regionFilter && det.region !== regionFilter) return false;
      if (provinceFilter && det.name !== provinceFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        return (
          c.title?.toLowerCase().includes(q) ||
          c.location_name?.toLowerCase().includes(q) ||
          c.address?.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [campaigns, statusFilter, regionFilter, provinceFilter, searchQuery]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Chiến dịch Hiến máu</h1>
          <p className="text-sm text-slate-500">
            Danh sách các điểm tiếp nhận và lịch trình hiến máu tình nguyện
          </p>
        </div>
        {user?.role === 'ADMIN' && (
          <button
            onClick={() => setShowCreate(!showCreate)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-medium cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Tạo chiến dịch mới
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

      {showCreate && user?.role === 'ADMIN' && (
        <form
          onSubmit={handleCreateCampaign}
          className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4"
        >
          <h2 className="font-semibold text-slate-900">Tạo chiến dịch mới</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <input
              required
              placeholder="Tên chiến dịch"
              value={newCamp.title}
              onChange={(e) => setNewCamp({ ...newCamp, title: e.target.value })}
              className="px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <input
              required
              placeholder="Tên địa điểm (VD: Nhà văn hóa...)"
              value={newCamp.locationName}
              onChange={(e) => setNewCamp({ ...newCamp, locationName: e.target.value })}
              className="px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <input
              required
              placeholder="Địa chỉ cụ thể (VD: Q. Cầu Giấy, Hà Nội / Q. Hải Châu, Đà Nẵng)"
              value={newCamp.address}
              onChange={(e) => setNewCamp({ ...newCamp, address: e.target.value })}
              className="px-3.5 py-2 rounded-xl border border-slate-300 text-sm sm:col-span-2"
            />
            <div>
              <label className="block text-xs text-slate-500 mb-1">Ngày bắt đầu</label>
              <input
                type="date"
                required
                value={newCamp.startDate}
                onChange={(e) => setNewCamp({ ...newCamp, startDate: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-500 mb-1">Ngày kết thúc</label>
              <input
                type="date"
                required
                value={newCamp.endDate}
                onChange={(e) => setNewCamp({ ...newCamp, endDate: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-500 mb-1">Chỉ tiêu (đơn vị)</label>
              <input
                type="number"
                required
                min={10}
                value={newCamp.targetUnits}
                onChange={(e) =>
                  setNewCamp({ ...newCamp, targetUnits: Number(e.target.value) })
                }
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-500 mb-1">Trạng thái</label>
              <select
                value={newCamp.status}
                onChange={(e) => setNewCamp({ ...newCamp, status: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              >
                <option value="ACTIVE">Đang diễn ra</option>
                <option value="UPCOMING">Sắp diễn ra</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-sm"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-rose-600 text-white text-sm font-medium cursor-pointer"
            >
              Lưu chiến dịch
            </button>
          </div>
        </form>
      )}

      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {[
            ['', 'Tất cả'],
            ['ACTIVE', 'Đang diễn ra'],
            ['UPCOMING', 'Sắp diễn ra'],
            ['COMPLETED', 'Đã hoàn thành'],
          ].map(([val, label]) => (
            <button
              key={val}
              onClick={() => setStatusFilter(val)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-medium cursor-pointer transition-colors ${
                statusFilter === val
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-50 text-slate-600 border border-slate-200 hover:bg-slate-100'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm tên chiến dịch, địa điểm..."
              className="pl-8 pr-3 py-1.5 rounded-xl border border-slate-300 bg-white text-xs w-52"
            />
          </div>
          <select
            value={regionFilter}
            onChange={(e) => {
              setRegionFilter(e.target.value);
              setProvinceFilter('');
            }}
            className="px-3 py-1.5 rounded-xl border border-slate-300 bg-white text-xs"
          >
            <option value="">Toàn quốc (3 miền)</option>
            {(['NORTH', 'CENTRAL', 'SOUTH'] as VietnamRegion[]).map((reg) => (
              <option key={reg} value={reg}>
                {VIETNAM_REGION_LABELS[reg].vi}
              </option>
            ))}
          </select>
          <select
            value={provinceFilter}
            onChange={(e) => setProvinceFilter(e.target.value)}
            className="px-3 py-1.5 rounded-xl border border-slate-300 bg-white text-xs"
          >
            <option value="">Tất cả tỉnh / thành ({availableProvinces.length})</option>
            {availableProvinces.map((prov) => (
              <option key={prov} value={prov}>
                {prov}
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <div className="text-sm text-slate-500">Đang tải danh sách chiến dịch...</div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredCampaigns.map((c) => {
            const pct = Math.min(
              100,
              Math.round((c.total_donations / c.target_units) * 100)
            );
            return (
              <div
                key={c.id}
                className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div className="p-2 rounded-xl bg-rose-50 text-rose-600">
                      <CalendarHeart className="w-5 h-5" />
                    </div>
                    <StatusBadge status={c.status} />
                  </div>
                  <h3 className="font-bold text-slate-900 text-base mb-1.5">
                    {c.title}
                  </h3>
                  <p className="text-xs text-slate-500 line-clamp-2 mb-3">
                    {c.description || 'Chiến dịch hiến máu tình nguyện LifeLink.'}
                  </p>
                  <div className="space-y-1.5 text-xs text-slate-600 mb-4">
                    <div className="flex items-start gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                      <span>
                        <strong>{c.location_name}</strong> — {c.address}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5 text-slate-400" />
                      <span>
                        Thời gian: {formatDate(c.start_date)} → {formatDate(c.end_date)}
                      </span>
                    </div>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-slate-500">
                      Đã tiếp nhận: <strong>{c.total_donations}</strong> /{' '}
                      {c.target_units} đơn vị
                    </span>
                    <span className="font-semibold text-rose-600">{pct}%</span>
                  </div>
                  <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden mb-4">
                    <div
                      className="h-full bg-rose-600 rounded-full"
                      style={{ width: `${pct}%` }}
                    />
                  </div>

                  {user?.role === 'DONOR' &&
                    ['ACTIVE', 'UPCOMING'].includes(c.status) && (
                      <button
                        onClick={() => {
                          setBookingCampaign(c);
                          setMsg(null);
                        }}
                        className="w-full py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition-colors cursor-pointer"
                      >
                        Đăng ký tham gia
                      </button>
                    )}

                  {user?.role === 'ADMIN' && (
                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                      <span className="text-[11px] text-slate-500">
                        Đã đăng ký: <strong>{c.total_registered}</strong>
                      </span>
                      <select
                        value={c.status}
                        onChange={(e) => handleStatusChange(c.id, e.target.value)}
                        className="px-2.5 py-1 rounded-lg border border-slate-300 text-xs bg-white"
                      >
                        <option value="UPCOMING">Sắp diễn ra</option>
                        <option value="ACTIVE">Đang diễn ra</option>
                        <option value="COMPLETED">Hoàn thành</option>
                        <option value="CANCELLED">Đã hủy</option>
                      </select>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Booking Modal */}
      {bookingCampaign && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <form
            onSubmit={handleBook}
            className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl"
          >
            <h3 className="font-bold text-lg text-slate-900">
              Đặt lịch hiến máu
            </h3>
            <p className="text-xs text-slate-500">{bookingCampaign.title}</p>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Ngày dự kiến
              </label>
              <input
                type="date"
                required
                value={scheduledDate}
                onChange={(e) => setScheduledDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Khung giờ
              </label>
              <select
                value={timeSlot}
                onChange={(e) => setTimeSlot(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              >
                <option value="07:30-08:30">07:30 - 08:30</option>
                <option value="08:00-09:00">08:00 - 09:00</option>
                <option value="09:00-10:00">09:00 - 10:00</option>
                <option value="10:00-11:00">10:00 - 11:00</option>
                <option value="14:00-15:00">14:00 - 15:00</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Ghi chú sức khỏe (nếu có)
              </label>
              <input
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="VD: Lần đầu hiến máu..."
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setBookingCampaign(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-sm cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-rose-600 text-white text-sm font-medium cursor-pointer"
              >
                Xác nhận đặt lịch
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
