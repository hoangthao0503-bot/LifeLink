import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Building2,
  Droplets,
  HeartPulse,
  KeyRound,
  Shield,
  ShieldCheck,
  Stethoscope,
  UserPlus,
  Warehouse,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { UserRole } from '../types';

const DEMO_ACCOUNTS: {
  email: string;
  role: UserRole;
  title: string;
  desc: string;
  uiBadge: string;
  accentCls: string;
  iconBg: string;
  Icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    email: 'donor1@lifelink.vn',
    role: 'DONOR',
    title: 'Người hiến máu (Donor)',
    desc: 'Phạm Anh Tuấn · O+ · Đủ điều kiện hiến',
    uiBadge: 'Giao diện Cổng Cộng đồng (Rose) · Thẻ hiến máu & Đặt lịch',
    accentCls: 'hover:border-rose-300 hover:bg-rose-50/50',
    iconBg: 'bg-rose-100 text-rose-700',
    Icon: HeartPulse,
  },
  {
    email: 'doctor@lifelink.vn',
    role: 'MEDICAL_STAFF',
    title: 'Nhân viên y tế / Bác sĩ',
    desc: 'BS. Trần Minh Khoa · Sàng lọc & Xét nghiệm',
    uiBadge: 'Giao diện Trạm Y tế (Teal) · Khám sàng lọc & Kiểm định',
    accentCls: 'hover:border-teal-300 hover:bg-teal-50/50',
    iconBg: 'bg-teal-100 text-teal-700',
    Icon: Stethoscope,
  },
  {
    email: 'inventory@lifelink.vn',
    role: 'INVENTORY_STAFF',
    title: 'Quản lý kho máu',
    desc: 'Lê Thu Hà · Tồn kho & Cấp phát FEFO',
    uiBadge: 'Giao diện Kho lạnh (Indigo) · Điều phối túi máu FEFO',
    accentCls: 'hover:border-indigo-300 hover:bg-indigo-50/50',
    iconBg: 'bg-indigo-100 text-indigo-700',
    Icon: Warehouse,
  },
  {
    email: 'hospital@lifelink.vn',
    role: 'HOSPITAL',
    title: 'Bệnh viện nhận máu',
    desc: 'Bệnh viện Chợ Rẫy · Gửi yêu cầu máu',
    uiBadge: 'Giao diện Đối tác Bệnh viện (Sky) · Đặt máu Khẩn cấp',
    accentCls: 'hover:border-sky-300 hover:bg-sky-50/50',
    iconBg: 'bg-sky-100 text-sky-700',
    Icon: Building2,
  },
  {
    email: 'admin@lifelink.vn',
    role: 'ADMIN',
    title: 'Quản lý / Admin',
    desc: 'Nguyễn Quản Trị · Toàn quyền hệ thống',
    uiBadge: 'Giao diện Điều hành (Dark Slate) · Thống kê & Phân quyền',
    accentCls: 'hover:border-amber-400 hover:bg-amber-50/40',
    iconBg: 'bg-slate-900 text-amber-400',
    Icon: ShieldCheck,
  },
];

export function getHomeRouteForRole(role: UserRole): string {
  switch (role) {
    case 'DONOR':
      return '/donor';
    case 'MEDICAL_STAFF':
      return '/medical';
    case 'INVENTORY_STAFF':
      return '/inventory';
    case 'HOSPITAL':
      return '/hospital';
    case 'ADMIN':
      return '/admin';
  }
}

export function LoginPage() {
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const initialMode = searchParams.get('mode') === 'register' ? 'register' : 'login';
  const initialRole = searchParams.get('role') === 'HOSPITAL' ? 'HOSPITAL' : 'DONOR';
  const initialEmail = searchParams.get('email') || (initialMode === 'register' ? '' : 'donor1@lifelink.vn');

  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState(initialMode === 'register' ? '' : '123456');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Registration state
  const [regRole, setRegRole] = useState<'DONOR' | 'HOSPITAL'>(initialRole);

  useEffect(() => {
    const qMode = searchParams.get('mode');
    const qRole = searchParams.get('role');
    const qEmail = searchParams.get('email');
    if (qMode === 'register') {
      setMode('register');
      if (qRole === 'HOSPITAL' || qRole === 'DONOR') setRegRole(qRole);
      if (!qEmail) {
        setEmail('');
        setPassword('');
      }
    } else if (qMode === 'login') {
      setMode('login');
    }
    if (qEmail) {
      setEmail(qEmail);
      setPassword('');
    }
  }, [searchParams]);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [nationalId, setNationalId] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('1999-01-15');
  const [gender, setGender] = useState<'MALE' | 'FEMALE' | 'OTHER'>('MALE');
  const [bloodType, setBloodType] = useState('UNKNOWN');
  const [hospitalCode, setHospitalCode] = useState('');
  const [hospitalName, setHospitalName] = useState('');
  const [address, setAddress] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = await login(email, password);
      navigate(getHomeRouteForRole(user.role));
    } catch (err: any) {
      setError(err.message || 'Đăng nhập thất bại');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoLogin = async (demoEmail: string) => {
    setError('');
    setSubmitting(true);
    try {
      const user = await login(demoEmail, '123456');
      navigate(getHomeRouteForRole(user.role));
    } catch (err: any) {
      setError(err.message || 'Đăng nhập demo thất bại');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const payload =
        regRole === 'DONOR'
          ? {
              role: 'DONOR',
              email,
              password,
              fullName,
              phone,
              nationalId,
              dateOfBirth,
              gender,
              bloodType,
              address,
            }
          : {
              role: 'HOSPITAL',
              email,
              password,
              fullName,
              phone,
              hospitalCode,
              hospitalName,
              address,
            };
      const user = await register(payload);
      navigate(getHomeRouteForRole(user.role));
    } catch (err: any) {
      setError(err.message || 'Đăng ký thất bại');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-rose-50 via-white to-slate-100 flex flex-col items-center justify-center p-4 lg:p-8">
      <div className="max-w-5xl w-full mb-4 flex items-center justify-between">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-rose-700 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Về Cổng thông tin Hiến máu nhân đạo
        </Link>
      </div>
      <div className="max-w-5xl w-full grid lg:grid-cols-12 gap-6 items-start">
        {/* Left column: Auth card */}
        <div className="lg:col-span-7 bg-white rounded-2xl shadow-sm border border-slate-200 p-6 lg:p-8">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-11 h-11 rounded-2xl bg-rose-600 text-white flex items-center justify-center shadow-sm">
              <Droplets className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900">LifeLink DBMS</h1>
              <p className="text-sm text-slate-500">
                Hệ thống Quản lý Người Hiến máu & Điều phối Kho máu
              </p>
            </div>
          </div>

          <div className="flex gap-2 p-1 bg-slate-100 rounded-xl mb-6">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`flex-1 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer flex items-center justify-center gap-2 ${
                mode === 'login'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <KeyRound className="w-4 h-4" />
              Đăng nhập
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setEmail('');
                setPassword('');
                setError('');
              }}
              className={`flex-1 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer flex items-center justify-center gap-2 ${
                mode === 'register'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <UserPlus className="w-4 h-4" />
              Đăng ký tài khoản
            </button>
          </div>

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
              {error}
            </div>
          )}

          {mode === 'login' ? (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Email
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500"
                  placeholder="name@lifelink.vn"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Mật khẩu
                </label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500"
                  placeholder="••••••"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-medium text-sm transition-colors disabled:opacity-60 cursor-pointer"
              >
                {submitting ? 'Đang xử lý...' : 'Đăng nhập hệ thống'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleRegister} className="space-y-3.5">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setRegRole('DONOR')}
                  className={`py-2 px-3 rounded-xl border text-xs font-medium cursor-pointer ${
                    regRole === 'DONOR'
                      ? 'bg-rose-50 border-rose-300 text-rose-700'
                      : 'border-slate-200 text-slate-600'
                  }`}
                >
                  Người hiến máu
                </button>
                <button
                  type="button"
                  onClick={() => setRegRole('HOSPITAL')}
                  className={`py-2 px-3 rounded-xl border text-xs font-medium cursor-pointer ${
                    regRole === 'HOSPITAL'
                      ? 'bg-rose-50 border-rose-300 text-rose-700'
                      : 'border-slate-200 text-slate-600'
                  }`}
                >
                  Bệnh viện / Đơn vị nhận
                </button>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {regRole === 'DONOR' ? 'Họ và tên *' : 'Người phụ trách *'}
                  </label>
                  <input
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Số điện thoại *
                  </label>
                  <input
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Email *
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Mật khẩu (tối thiểu 6 ký tự) *
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
              </div>

              {regRole === 'DONOR' ? (
                <div className="grid sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Số CCCD *
                    </label>
                    <input
                      required
                      value={nationalId}
                      onChange={(e) => setNationalId(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Ngày sinh *
                    </label>
                    <input
                      type="date"
                      required
                      value={dateOfBirth}
                      onChange={(e) => setDateOfBirth(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Giới tính / Nhóm máu
                    </label>
                    <div className="flex gap-1.5">
                      <select
                        value={gender}
                        onChange={(e) => setGender(e.target.value as any)}
                        className="w-1/2 px-2 py-2 rounded-lg border border-slate-300 text-xs"
                      >
                        <option value="MALE">Nam</option>
                        <option value="FEMALE">Nữ</option>
                        <option value="OTHER">Khác</option>
                      </select>
                      <select
                        value={bloodType}
                        onChange={(e) => setBloodType(e.target.value)}
                        className="w-1/2 px-2 py-2 rounded-lg border border-slate-300 text-xs"
                      >
                        <option value="UNKNOWN">Chưa rõ</option>
                        {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((g) => (
                          <option key={g} value={g}>
                            {g}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Mã bệnh viện *
                    </label>
                    <input
                      required
                      value={hospitalCode}
                      onChange={(e) => setHospitalCode(e.target.value)}
                      placeholder="VD: BV-115"
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Tên bệnh viện *
                    </label>
                    <input
                      required
                      value={hospitalName}
                      onChange={(e) => setHospitalName(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Địa chỉ
                </label>
                <input
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="VD: Q. Cầu Giấy, Hà Nội / Q. Hải Châu, Đà Nẵng / Q. Ninh Kiều, Cần Thơ"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-medium text-sm transition-colors cursor-pointer"
              >
                {submitting ? 'Đang tạo tài khoản...' : 'Hoàn tất đăng ký'}
              </button>
            </form>
          )}
        </div>

        {/* Right column: 5-Role Quick Demo Login */}
        <div className="lg:col-span-5 bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
          <div className="flex items-center gap-2 mb-2">
            <Shield className="w-5 h-5 text-rose-600" />
            <h2 className="font-semibold text-slate-900">
              Truy cập nhanh 5 vai trò (Demo)
            </h2>
          </div>
          <p className="text-xs text-slate-500 mb-4">
            Nhấn vào một vai trò bên dưới để đăng nhập ngay (mật khẩu mặc định:{' '}
            <code className="bg-slate-100 px-1.5 py-0.5 rounded font-semibold">
              123456
            </code>
            ).
          </p>

          <div className="space-y-2.5">
            {DEMO_ACCOUNTS.map((acc) => {
              const Icon = acc.Icon;
              return (
                <button
                  key={acc.email}
                  type="button"
                  disabled={submitting}
                  onClick={() => handleDemoLogin(acc.email)}
                  className={`w-full text-left p-3.5 rounded-xl border border-slate-200 transition-all cursor-pointer group ${acc.accentCls}`}
                >
                  <div className="flex items-start gap-3">
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${acc.iconBg}`}>
                      <Icon className="w-4.5 h-4.5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-slate-900">
                          {acc.title}
                        </span>
                        <span className="text-[11px] font-mono text-slate-500">
                          {acc.email}
                        </span>
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5">{acc.desc}</div>
                      <div className="text-[11px] font-medium text-slate-700 mt-1.5 bg-slate-100/80 inline-block px-2 py-0.5 rounded-md">
                        {acc.uiBadge}
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
