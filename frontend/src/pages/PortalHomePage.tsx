import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Award,
  Building2,
  CalendarCheck,
  CalendarHeart,
  CheckCircle2,
  Clock,
  Droplets,
  FileCheck2,
  Globe,
  Headphones,
  HeartHandshake,
  HeartPulse,
  Hospital,
  Images,
  KeyRound,
  MapPin,
  Menu,
  Newspaper,
  Pause,
  PhoneCall,
  Play,
  QrCode,
  Search,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Stethoscope,
  UserPlus,
  Users,
  Video,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { StatusBadge } from '../components/StatusBadge';
import { getHomeRouteForRole } from './LoginPage';
import { formatDate, ROLE_LABELS } from '../types';
import {
  GUIDE_VIDEO,
  MEDIA_STORIES,
  NewsArticleItem,
  PORTAL_COPY,
  PORTAL_NEWS,
  PortalLang,
  STATIC_DONATION_SITES,
  StoryItem,
} from '../data/portalContent';
import {
  detectProvinceFromAddress,
  VIETNAM_REGION_LABELS,
  VietnamRegion,
} from '../data/vietnamLocations';

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

const ALBUM_PHOTOS = [
  {
    src: '/images/album-xuan-hong.jpg',
    captionVi: 'Lễ hội Xuân Hồng 2026 — Hàng nghìn sinh viên tình nguyện tham gia hiến máu',
    captionEn: 'Xuan Hong Festival 2026 — Thousands of university students volunteering to donate',
  },
  {
    src: '/images/album-screening.jpg',
    captionVi: 'Khu vực khám sàng lọc & tư vấn sức khỏe miễn phí trước khi hiến máu',
    captionEn: 'Free pre-donation clinical screening and consultation station',
  },
  {
    src: '/images/hero-blood-donation.jpg',
    captionVi: 'Không gian tiếp nhận máu ấm áp, vô trùng tại Trung tâm LifeLink',
    captionEn: 'Warm, sterile blood collection center at LifeLink Network',
  },
];

export function PortalHomePage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const scheduleRef = useRef<HTMLElement | null>(null);

  const [lang, setLang] = useState<PortalLang>('vi');
  const copy = PORTAL_COPY[lang];

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);

  // Live API data
  const [stats, setStats] = useState<any>({
    total_donors: 5,
    total_donations: 4,
    total_volume_ml: 1500,
    open_campaigns: 2,
    partner_hospitals: 2,
    available_units: 4,
  });
  const [bloodGroups, setBloodGroups] = useState<any[]>([]);
  const [liveCampaigns, setLiveCampaigns] = useState<any[]>([]);

  // Schedule filters
  const [siteTypeFilter, setSiteTypeFilter] = useState<'ALL' | 'FIXED' | 'MOBILE'>('ALL');
  const [regionFilter, setRegionFilter] = useState<'ALL' | VietnamRegion>('ALL');
  const [provinceFilter, setProvinceFilter] = useState<string>('ALL');
  const [showAllSites, setShowAllSites] = useState(false);

  // Modals & Interactive States
  const [activeNews, setActiveNews] = useState<NewsArticleItem | null>(null);
  const [firstTimeModalOpen, setFirstTimeModalOpen] = useState(false);
  const [volunteerModalOpen, setVolunteerModalOpen] = useState(false);
  const [orgModalOpen, setOrgModalOpen] = useState(false);
  const [videoModalOpen, setVideoModalOpen] = useState(false);
  const [lightboxPhoto, setLightboxPhoto] = useState<(typeof ALBUM_PHOTOS)[0] | null>(null);
  const [legalModal, setLegalModal] = useState<'privacy' | 'terms' | null>(null);

  // 84-day quick checker inside First-Time Donor modal
  const [dob, setDob] = useState('1998-05-15');
  const [weightKg, setWeightKg] = useState(55);
  const [lastDonatedDate, setLastDonatedDate] = useState('');

  // Volunteer & Organization submission confirmations
  const [volunteerSubmitted, setVolunteerSubmitted] = useState(false);
  const [orgSubmitted, setOrgSubmitted] = useState(false);

  // Real HTML5 Audio & Video refs and playback state
  const audioRefs = useRef<Record<string, HTMLAudioElement | null>>({});
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [playingStoryId, setPlayingStoryId] = useState<string | null>(null);
  const [audioMuted, setAudioMuted] = useState(false);
  const [audioTimes, setAudioTimes] = useState<
    Record<string, { current: number; duration: number }>
  >({});

  const formatMediaTime = (secs: number) => {
    if (!Number.isFinite(secs) || secs < 0) return '00:00';
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const pauseAllAudio = () => {
    Object.values(audioRefs.current).forEach((el) => {
      if (el && !el.paused) el.pause();
    });
    setPlayingStoryId(null);
  };

  const toggleStoryAudio = (storyId: string) => {
    const target = audioRefs.current[storyId];
    if (!target) return;

    if (playingStoryId === storyId && !target.paused) {
      target.pause();
      setPlayingStoryId(null);
      return;
    }

    // Pause any other playing audio or video first
    Object.entries(audioRefs.current).forEach(([id, el]) => {
      if (id !== storyId && el && !el.paused) el.pause();
    });
    if (videoRef.current && !videoRef.current.paused) {
      videoRef.current.pause();
    }

    target.muted = audioMuted;
    target
      .play()
      .then(() => setPlayingStoryId(storyId))
      .catch(() => {
        setPlayingStoryId(null);
      });
  };

  const seekStoryAudio = (storyId: string, ratio: number) => {
    const el = audioRefs.current[storyId];
    if (!el || !Number.isFinite(el.duration) || el.duration <= 0) return;
    const nextTime = Math.max(0, Math.min(el.duration, ratio * el.duration));
    el.currentTime = nextTime;
    setAudioTimes((prev) => ({
      ...prev,
      [storyId]: { current: nextTime, duration: el.duration },
    }));
  };

  const toggleAudioMute = () => {
    const next = !audioMuted;
    setAudioMuted(next);
    Object.values(audioRefs.current).forEach((el) => {
      if (el) el.muted = next;
    });
  };

  const openGuideVideo = () => {
    pauseAllAudio();
    setVideoModalOpen(true);
  };

  const jumpVideoTo = (seconds: number) => {
    const v = videoRef.current;
    if (!v) return;
    v.currentTime = seconds;
    v.play().catch(() => {});
  };

  useEffect(() => {
    apiFetch('/public/portal-summary')
      .then((res) => {
        if (res.stats) setStats(res.stats);
        if (res.bloodGroups) setBloodGroups(res.bloodGroups);
        if (res.campaigns) setLiveCampaigns(res.campaigns);
      })
      .catch(() => {
        // Fallback stats stay visible if API is unreachable
      });
  }, []);

  useEffect(() => {
    return () => {
      Object.values(audioRefs.current).forEach((el) => {
        if (el) el.pause();
      });
    };
  }, []);

  // Combine live campaigns and fixed/mobile sites for Schedule column
  const combinedSites = useMemo(() => {
    const campaignSites = liveCampaigns.map((c) => {
      const detected = detectProvinceFromAddress(`${c.location_name || ''} ${c.address || ''}`);
      return {
        id: `camp-${c.id}`,
        name: c.title,
        nameEn: c.title,
        type: 'MOBILE' as const,
        province: detected.name,
        region: detected.region,
        district: detected.name,
        address: `${c.location_name} — ${c.address}`,
        schedule: `${formatDate(c.start_date)} → ${formatDate(c.end_date)}`,
        scheduleEn: `${formatDate(c.start_date)} → ${formatDate(c.end_date)}`,
        slotsAvailable: Math.max(0, Number(c.target_units || 100) - Number(c.total_donations || 0)),
        status: c.status,
        isCampaign: true,
      };
    });

    const fixedAndMobile = STATIC_DONATION_SITES.map((s) => ({
      ...s,
      status: 'ACTIVE',
      isCampaign: false,
    }));

    return [...campaignSites, ...fixedAndMobile];
  }, [liveCampaigns]);

  const availableProvinces = useMemo(() => {
    const set = new Set<string>();
    combinedSites.forEach((s) => {
      if (regionFilter === 'ALL' || s.region === regionFilter) {
        set.add(s.province);
      }
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'vi'));
  }, [combinedSites, regionFilter]);

  const filteredSites = useMemo(() => {
    return combinedSites.filter((s) => {
      if (siteTypeFilter !== 'ALL' && s.type !== siteTypeFilter) return false;
      if (regionFilter !== 'ALL' && s.region !== regionFilter) return false;
      if (provinceFilter !== 'ALL' && s.province !== provinceFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        return (
          s.name.toLowerCase().includes(q) ||
          s.address.toLowerCase().includes(q) ||
          s.province.toLowerCase().includes(q) ||
          s.district.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [combinedSites, siteTypeFilter, regionFilter, provinceFilter, searchQuery]);

  const displayedSites = showAllSites ? filteredSites : filteredSites.slice(0, 6);

  // Global quick search suggestions (Sites + News + Guides)
  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const siteHits = combinedSites
      .filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          s.address.toLowerCase().includes(q) ||
          s.district.toLowerCase().includes(q)
      )
      .slice(0, 3)
      .map((s) => ({
        kind: lang === 'vi' ? 'Điểm hiến máu' : 'Donation Site',
        title: lang === 'vi' ? s.name : s.nameEn,
        sub: s.address,
        action: () => {
          setSearchOpen(false);
          scheduleRef.current?.scrollIntoView({ behavior: 'smooth' });
        },
      }));

    const newsHits = PORTAL_NEWS.filter(
      (n) =>
        n.title.toLowerCase().includes(q) ||
        n.titleEn.toLowerCase().includes(q) ||
        n.summary.toLowerCase().includes(q)
    )
      .slice(0, 2)
      .map((n) => ({
        kind: lang === 'vi' ? 'Tin tức' : 'News',
        title: lang === 'vi' ? n.title : n.titleEn,
        sub: n.date,
        action: () => {
          setSearchOpen(false);
          setActiveNews(n);
        },
      }));

    return [...siteHits, ...newsHits];
  }, [searchQuery, combinedSites, lang]);

  // Low blood groups alert list from DB (national threshold < 40 units)
  const lowBloodTypes = useMemo(() => {
    return BLOOD_GROUPS.filter((g) => {
      const found = bloodGroups.find((b) => b.blood_type === g);
      return !found || Number(found.available_units || 0) < 40;
    });
  }, [bloodGroups]);

  const scrollToSchedule = () => {
    scheduleRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleBookAction = () => {
    if (user?.role === 'DONOR') {
      navigate('/campaigns');
    } else if (user) {
      navigate(getHomeRouteForRole(user.role));
    } else {
      navigate('/login?mode=register&role=DONOR');
    }
  };

  const evaluateEligibility = () => {
    const birth = new Date(dob);
    const today = new Date();
    let age = today.getFullYear() - birth.getFullYear();
    const m = today.getMonth() - birth.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;

    if (Number.isNaN(age) || age < 18 || age > 60) {
      return {
        ok: false,
        msg:
          lang === 'vi'
            ? 'Độ tuổi hiến máu quy định từ 18 đến 60 tuổi.'
            : 'Eligible age range is 18 to 60 years old.',
      };
    }
    if (weightKg < 45) {
      return {
        ok: false,
        msg:
          lang === 'vi'
            ? 'Cân nặng tối thiểu để hiến máu là 45 kg.'
            : 'Minimum weight for blood donation is 45 kg.',
      };
    }
    if (lastDonatedDate) {
      const next = new Date(new Date(lastDonatedDate).getTime() + 84 * 86400000);
      if (next > today) {
        return {
          ok: false,
          msg:
            lang === 'vi'
              ? `Chưa đủ 84 ngày phục hồi. Ngày đủ điều kiện: ${next.toLocaleDateString('vi-VN')}.`
              : `84-day recovery interval active. Next eligible date: ${next.toLocaleDateString('en-US')}.`,
        };
      }
    }
    return {
      ok: true,
      msg:
        lang === 'vi'
          ? 'Bạn đủ điều kiện cơ bản để đăng ký hiến máu ngay hôm nay!'
          : 'You meet the baseline criteria to register for donation today!',
    };
  };

  const eligibility = evaluateEligibility();

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* =====================================================================
          1. THANH ĐIỀU HƯỚNG TRÊN CÙNG (HEADER)
         ===================================================================== */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-rose-100 shadow-2xs">
        <div className="max-w-7xl mx-auto px-4 lg:px-6 h-16 flex items-center justify-between gap-3">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2.5 shrink-0">
            <div className="w-10 h-10 rounded-xl bg-rose-600 text-white flex items-center justify-center shadow-sm">
              <Droplets className="w-5 h-5" />
            </div>
            <div className="hidden sm:block">
              <div className="font-extrabold text-slate-900 leading-tight tracking-tight">
                LifeLink
              </div>
              <div className="text-[11px] text-rose-600 font-semibold">{copy.brandSub}</div>
            </div>
          </Link>

          {/* Quick Search Bar */}
          <div className="relative flex-1 max-w-md hidden md:block">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              value={searchQuery}
              onFocus={() => setSearchOpen(true)}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setSearchOpen(true);
              }}
              placeholder={copy.searchPlaceholder}
              className="w-full pl-10 pr-8 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-400"
            />
            {searchQuery && (
              <button
                onClick={() => {
                  setSearchQuery('');
                  setSearchOpen(false);
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}

            {searchOpen && searchResults.length > 0 && (
              <div className="absolute top-full left-0 right-0 mt-1.5 bg-white rounded-2xl border border-slate-200 shadow-xl overflow-hidden z-50">
                {searchResults.map((item, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={item.action}
                    className="w-full text-left px-4 py-2.5 hover:bg-rose-50/60 border-b last:border-b-0 border-slate-100 cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-900 line-clamp-1">
                        {item.title}
                      </span>
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 shrink-0">
                        {item.kind}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 truncate mt-0.5">{item.sub}</div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right Controls: VI/EN Switch, Auth/Lookup CTA, Hamburger */}
          <div className="flex items-center gap-2">
            {/* Language Switcher */}
            <div className="flex items-center rounded-xl border border-slate-200 bg-slate-50 p-0.5 text-xs font-semibold">
              <Globe className="w-3.5 h-3.5 text-slate-400 ml-1.5 mr-1 hidden sm:block" />
              <button
                type="button"
                onClick={() => setLang('vi')}
                className={`px-2 py-1 rounded-lg cursor-pointer transition-colors ${
                  lang === 'vi' ? 'bg-white text-rose-700 shadow-2xs' : 'text-slate-500'
                }`}
              >
                VI
              </button>
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`px-2 py-1 rounded-lg cursor-pointer transition-colors ${
                  lang === 'en' ? 'bg-white text-rose-700 shadow-2xs' : 'text-slate-500'
                }`}
              >
                EN
              </button>
            </div>

            {user ? (
              <div className="hidden sm:flex items-center gap-2">
                <Link
                  to={getHomeRouteForRole(user.role)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition-colors"
                >
                  <span>{ROLE_LABELS[user.role]}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                <button
                  onClick={logout}
                  className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  {lang === 'vi' ? 'Đăng xuất' : 'Sign Out'}
                </button>
              </div>
            ) : (
              <div className="hidden sm:flex items-center gap-1.5">
                <Link
                  to="/login"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold shadow-xs transition-colors"
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>{copy.loginLookupBtn}</span>
                </Link>
                <Link
                  to="/login?mode=register"
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold transition-colors"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>{copy.registerShort}</span>
                </Link>
              </div>
            )}

            {/* Hamburger Menu Button */}
            <button
              type="button"
              aria-label="Mở menu điều hướng"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Collapsible Drawer Menu (for mobile + clean desktop quick navigation) */}
        {mobileMenuOpen && (
          <div className="border-t border-slate-100 bg-white px-4 lg:px-8 py-4 shadow-lg">
            <div className="max-w-7xl mx-auto space-y-3">
              {/* Mobile Search */}
              <div className="relative md:hidden">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={copy.searchPlaceholder}
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>

              <div className="grid sm:grid-cols-5 gap-2 text-sm font-medium">
                <a
                  href="#steps-section"
                  onClick={() => setMobileMenuOpen(false)}
                  className="px-3 py-2 rounded-xl hover:bg-rose-50 text-slate-700 hover:text-rose-700"
                >
                  {lang === 'vi' ? 'Quy trình 4 bước' : '4-Step Process'}
                </a>
                <a
                  href="#schedule-section"
                  onClick={() => setMobileMenuOpen(false)}
                  className="px-3 py-2 rounded-xl hover:bg-rose-50 text-slate-700 hover:text-rose-700"
                >
                  {lang === 'vi' ? 'Tin tức & Lịch tiếp nhận' : 'News & Schedule'}
                </a>
                <a
                  href="#audience-section"
                  onClick={() => setMobileMenuOpen(false)}
                  className="px-3 py-2 rounded-xl hover:bg-rose-50 text-slate-700 hover:text-rose-700"
                >
                  {lang === 'vi' ? 'Phân luồng đối tượng' : 'Participant Pathways'}
                </a>
                <a
                  href="#media-section"
                  onClick={() => setMobileMenuOpen(false)}
                  className="px-3 py-2 rounded-xl hover:bg-rose-50 text-slate-700 hover:text-rose-700"
                >
                  {lang === 'vi' ? 'Góc truyền thông' : 'Media Hub'}
                </a>
                <a
                  href="#footer-section"
                  onClick={() => setMobileMenuOpen(false)}
                  className="px-3 py-2 rounded-xl hover:bg-rose-50 text-slate-700 hover:text-rose-700"
                >
                  {lang === 'vi' ? 'Điểm cố định & Hotline' : 'Centers & Hotline'}
                </a>
              </div>

              <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100 sm:hidden">
                <Link
                  to="/login"
                  className="flex-1 text-center py-2.5 px-3 rounded-xl bg-rose-600 text-white text-xs font-semibold"
                >
                  {copy.loginLookupBtn}
                </Link>
                <Link
                  to="/login?mode=register"
                  className="py-2.5 px-4 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 text-xs font-semibold"
                >
                  {copy.registerShort}
                </Link>
              </div>
            </div>
          </div>
        )}
      </header>

      {/* =====================================================================
          2. KHỐI MỞ ĐẦU (HERO SECTION)
         ===================================================================== */}
      <section className="relative overflow-hidden bg-gradient-to-br from-rose-50 via-white to-amber-50/40 border-b border-rose-100">
        <div className="max-w-7xl mx-auto px-4 lg:px-6 py-10 lg:py-16 grid lg:grid-cols-12 gap-8 items-center">
          {/* Left Copy & CTAs */}
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-rose-100 text-rose-800 text-xs font-semibold border border-rose-200">
              <Sparkles className="w-3.5 h-3.5" />
              {copy.heroBadge}
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-slate-900 tracking-tight leading-[1.15]">
              {lang === 'vi' ? (
                <>
                  Một giọt máu cho đi —{' '}
                  <span className="text-rose-600">Một cuộc đời ở lại</span>
                </>
              ) : (
                <>
                  A drop of blood given —{' '}
                  <span className="text-rose-600">A life saved</span>
                </>
              )}
            </h1>

            <p className="text-base text-slate-600 leading-relaxed max-w-xl">{copy.heroDesc}</p>

            {/* Primary 2 CTAs */}
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleBookAction}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold shadow-sm cursor-pointer transition-colors"
              >
                <HeartHandshake className="w-4.5 h-4.5" />
                {copy.ctaRegister}
              </button>
              <button
                type="button"
                onClick={scrollToSchedule}
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 text-sm font-semibold cursor-pointer transition-colors"
              >
                <MapPin className="w-4 h-4 text-rose-600" />
                {copy.ctaFindSite}
              </button>
            </div>

            {/* 3 Prominent Live Statistics */}
            <div className="grid grid-cols-3 gap-3 pt-2">
              <div className="bg-white/90 p-3.5 sm:p-4 rounded-2xl border border-rose-100 shadow-xs">
                <div className="text-xl sm:text-2xl font-extrabold text-rose-600">
                  {Number(stats.total_donations || 0).toLocaleString('vi-VN')}+
                </div>
                <div className="text-[11px] sm:text-xs text-slate-600 mt-0.5 font-medium">
                  {copy.statUnits}
                </div>
              </div>
              <div className="bg-white/90 p-3.5 sm:p-4 rounded-2xl border border-rose-100 shadow-xs">
                <div className="text-xl sm:text-2xl font-extrabold text-slate-900">
                  {Number(stats.total_donors || 0).toLocaleString('vi-VN')}+
                </div>
                <div className="text-[11px] sm:text-xs text-slate-600 mt-0.5 font-medium">
                  {copy.statDonors}
                </div>
              </div>
              <div className="bg-white/90 p-3.5 sm:p-4 rounded-2xl border border-rose-100 shadow-xs">
                <div className="text-xl sm:text-2xl font-extrabold text-sky-700">
                  {stats.partner_hospitals}
                </div>
                <div className="text-[11px] sm:text-xs text-slate-600 mt-0.5 font-medium">
                  {copy.statHospitals}
                </div>
              </div>
            </div>
          </div>

          {/* Right Warm Editorial Banner */}
          <div className="lg:col-span-6">
            <div className="relative rounded-3xl overflow-hidden shadow-xl border border-rose-100 bg-white">
              <img
                src="/images/hero-blood-donation.jpg"
                alt="Hiến máu nhân đạo LifeLink"
                className="w-full h-72 sm:h-96 object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-slate-950/15 to-transparent" />
              <div className="absolute bottom-0 inset-x-0 p-5 sm:p-6 text-white flex flex-wrap items-end justify-between gap-3">
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-rose-200">
                    {lang === 'vi' ? 'Kho máu trực tuyến FEFO' : 'Live FEFO Blood Bank'}
                  </div>
                  <div className="text-lg font-bold mt-0.5">
                    {stats.available_units}{' '}
                    {lang === 'vi'
                      ? 'túi máu đạt chuẩn sẵn sàng cấp cứu'
                      : 'verified units ready for emergency dispatch'}
                  </div>
                </div>
                <Link
                  to="/login"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/95 hover:bg-white text-rose-700 text-xs font-bold shadow-sm transition-colors"
                >
                  {lang === 'vi' ? 'Tra cứu hồ sơ cá nhân' : 'Lookup Personal Record'}
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          3. QUY TRÌNH HIẾN MÁU 4 BƯỚC
         ===================================================================== */}
      <section id="steps-section" className="max-w-7xl mx-auto w-full px-4 lg:px-6 py-14">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-rose-600">
            <ShieldCheck className="w-4 h-4" />
            LifeLink Standard Protocol
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
            {copy.stepsHeading}
          </h2>
          <p className="text-sm text-slate-500 mt-1.5">{copy.stepsSub}</p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[
            { Icon: CalendarCheck, color: 'bg-rose-100 text-rose-700', num: '01' },
            { Icon: Stethoscope, color: 'bg-teal-100 text-teal-700', num: '02' },
            { Icon: HeartPulse, color: 'bg-sky-100 text-sky-700', num: '03' },
            { Icon: Award, color: 'bg-amber-100 text-amber-700', num: '04' },
          ].map((meta, idx) => {
            const Icon = meta.Icon;
            const step = copy.steps[idx];
            return (
              <div
                key={meta.num}
                className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs hover:border-rose-200 transition-colors flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <div
                      className={`w-11 h-11 rounded-2xl flex items-center justify-center ${meta.color}`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="text-sm font-mono font-extrabold text-slate-300">
                      {meta.num}
                    </span>
                  </div>
                  <h3 className="font-bold text-slate-900 text-base mb-2">{step.title}</h3>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{step.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* =====================================================================
          4. TIN TỨC & LỊCH TIẾP NHẬN MÁU (2 KHU VỰC RÕ RÀNG)
         ===================================================================== */}
      <section
        id="schedule-section"
        ref={scheduleRef}
        className="bg-white border-y border-slate-200/80 py-14"
      >
        <div className="max-w-7xl mx-auto px-4 lg:px-6 space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-rose-600">
                {lang === 'vi' ? 'Cập nhật liên tục' : 'Live Updates'}
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
                {copy.newsAndScheduleTitle}
              </h2>
            </div>
          </div>

          <div className="grid lg:grid-cols-12 gap-7 items-start">
            {/* LEFT COLUMN: TIN TỨC & CẢNH BÁO KHO MÁU */}
            <div className="lg:col-span-5 space-y-4">
              <div className="flex items-center gap-2">
                <Newspaper className="w-5 h-5 text-rose-600" />
                <h3 className="font-bold text-lg text-slate-900">{copy.newsColumnTitle}</h3>
              </div>

              {/* Live Blood Reserve Alert Banner */}
              <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-bold text-rose-800 uppercase">
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                  {lang === 'vi'
                    ? 'Thông báo tình trạng kho máu hiện tại'
                    : 'Live Blood Inventory Alert'}
                </div>
                <p className="text-xs text-rose-900/90 leading-relaxed">
                  {lang === 'vi'
                    ? 'Các nhóm máu đang ở mức dự trữ thấp và cần bổ sung khẩn cấp:'
                    : 'Blood groups currently running low and needing urgent replenishment:'}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {lowBloodTypes.map((g) => (
                    <span
                      key={g}
                      className="px-2.5 py-1 rounded-lg bg-white border border-rose-300 text-rose-700 font-extrabold text-xs"
                    >
                      {g}
                    </span>
                  ))}
                </div>
              </div>

              {/* News Cards */}
              <div className="space-y-3">
                {PORTAL_NEWS.map((item) => (
                  <article
                    key={item.id}
                    onClick={() => setActiveNews(item)}
                    className="p-4 rounded-2xl border border-slate-200 bg-slate-50/50 hover:bg-white hover:border-rose-200 transition-all cursor-pointer group"
                  >
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span
                        className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                          item.urgent
                            ? 'bg-rose-100 text-rose-700'
                            : 'bg-sky-50 text-sky-700'
                        }`}
                      >
                        {lang === 'vi' ? item.tag : item.tagEn}
                      </span>
                      <span className="text-[11px] text-slate-400">{item.date}</span>
                    </div>
                    <h4 className="font-bold text-sm text-slate-900 group-hover:text-rose-700 transition-colors">
                      {lang === 'vi' ? item.title : item.titleEn}
                    </h4>
                    <p className="text-xs text-slate-600 mt-1 line-clamp-2">
                      {lang === 'vi' ? item.summary : item.summaryEn}
                    </p>
                  </article>
                ))}
              </div>
            </div>

            {/* RIGHT COLUMN: SỰ KIỆN & LỊCH TIẾP NHẬN MÁU */}
            <div className="lg:col-span-7 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <CalendarHeart className="w-5 h-5 text-rose-600" />
                  <h3 className="font-bold text-lg text-slate-900">{copy.scheduleColumnTitle}</h3>
                </div>
              </div>

              {/* Filter Controls */}
              <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200 flex flex-wrap items-center gap-2.5">
                <div className="flex rounded-xl bg-white border border-slate-200 p-0.5 text-xs font-medium">
                  {(
                    [
                      ['ALL', lang === 'vi' ? 'Tất cả' : 'All'],
                      ['FIXED', lang === 'vi' ? 'Điểm cố định' : 'Fixed Sites'],
                      ['MOBILE', lang === 'vi' ? 'Lưu động / Chiến dịch' : 'Mobile Drives'],
                    ] as const
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setSiteTypeFilter(val)}
                      className={`px-3 py-1.5 rounded-lg cursor-pointer transition-colors ${
                        siteTypeFilter === val
                          ? 'bg-rose-600 text-white'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <select
                  value={regionFilter}
                  onChange={(e) => {
                    setRegionFilter(e.target.value as 'ALL' | VietnamRegion);
                    setProvinceFilter('ALL');
                  }}
                  className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium"
                >
                  <option value="ALL">
                    {lang === 'vi' ? 'Toàn quốc (3 miền)' : 'All Vietnam Regions'}
                  </option>
                  {(['NORTH', 'CENTRAL', 'SOUTH'] as VietnamRegion[]).map((reg) => (
                    <option key={reg} value={reg}>
                      {VIETNAM_REGION_LABELS[reg][lang]}
                    </option>
                  ))}
                </select>

                <select
                  value={provinceFilter}
                  onChange={(e) => setProvinceFilter(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium"
                >
                  <option value="ALL">
                    {lang === 'vi' ? 'Tất cả tỉnh / thành phố' : 'All Provinces / Cities'}
                  </option>
                  {availableProvinces.map((prov) => (
                    <option key={prov} value={prov}>
                      {prov}
                    </option>
                  ))}
                </select>
              </div>

              {/* Filtered Schedule List */}
              <div className="space-y-3">
                {filteredSites.length === 0 ? (
                  <div className="p-8 rounded-2xl border border-slate-200 text-center text-sm text-slate-500">
                    {lang === 'vi'
                      ? 'Không tìm thấy điểm tiếp nhận phù hợp bộ lọc hiện tại.'
                      : 'No donation sites match your current filter.'}
                  </div>
                ) : (
                  <>
                    {displayedSites.map((site) => (
                    <div
                      key={site.id}
                      className="p-4 rounded-2xl border border-slate-200 bg-white hover:border-rose-300 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                              site.type === 'FIXED'
                                ? 'bg-sky-50 text-sky-700 border border-sky-200'
                                : 'bg-amber-50 text-amber-800 border border-amber-200'
                            }`}
                          >
                            {site.type === 'FIXED'
                              ? lang === 'vi'
                                ? 'Điểm cố định'
                                : 'Fixed Center'
                              : lang === 'vi'
                                ? 'Lưu động'
                                : 'Mobile Drive'}
                          </span>
                          <span className="text-[11px] font-semibold text-slate-500">
                            {site.province}
                          </span>
                          <StatusBadge status={site.status} />
                        </div>
                        <h4 className="font-bold text-slate-900 text-sm sm:text-base">
                          {lang === 'vi' ? site.name : site.nameEn}
                        </h4>
                        <div className="text-xs text-slate-600 flex items-start gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                          <span>{site.address}</span>
                        </div>
                        <div className="text-xs text-slate-500 flex items-center gap-3">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5 text-slate-400" />
                            {lang === 'vi' ? site.schedule : site.scheduleEn}
                          </span>
                          <span className="text-emerald-700 font-semibold">
                            {lang === 'vi'
                              ? `Còn ${site.slotsAvailable} chỗ`
                              : `${site.slotsAvailable} slots left`}
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={handleBookAction}
                        className="shrink-0 px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer transition-colors"
                      >
                        {lang === 'vi' ? 'Đặt lịch ngay' : 'Book Slot'}
                      </button>
                    </div>
                  ))}
                    {filteredSites.length > 6 && (
                      <div className="pt-1 text-center">
                        <button
                          type="button"
                          onClick={() => setShowAllSites(!showAllSites)}
                          className="px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
                        >
                          {showAllSites
                            ? lang === 'vi'
                              ? 'Thu gọn danh sách'
                              : 'Show fewer sites'
                            : lang === 'vi'
                              ? `Xem thêm ${filteredSites.length - 6} điểm tiếp nhận trên toàn quốc`
                              : `Show ${filteredSites.length - 6} more sites across Vietnam`}
                        </button>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          5. PHÂN LUỒNG ĐỐI TƯỢNG NGƯỜI DÙNG
         ===================================================================== */}
      <section id="audience-section" className="max-w-7xl mx-auto w-full px-4 lg:px-6 py-14">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">
            {copy.audienceTitle}
          </h2>
          <p className="text-sm text-slate-500 mt-1.5">{copy.audienceSub}</p>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {/* Card 1: Người hiến máu lần đầu */}
          <div className="bg-white rounded-3xl border border-rose-200 p-6 shadow-xs flex flex-col justify-between">
            <div>
              <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-700 flex items-center justify-center mb-4">
                <HeartPulse className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">
                {lang === 'vi' ? 'Người hiến máu lần đầu' : 'First-Time Blood Donors'}
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 mt-2 leading-relaxed">
                {lang === 'vi'
                  ? 'Tìm hiểu điều kiện độ tuổi (18–60), cân nặng (≥ 45 kg), giải đáp thắc mắc thường gặp và lưu ý chăm sóc trước – sau khi hiến.'
                  : 'Explore eligibility rules (age 18–60, weight ≥ 45 kg), FAQs, and pre/post-donation health tips.'}
              </p>
              <ul className="mt-4 space-y-2 text-xs text-slate-700">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  {lang === 'vi'
                    ? 'Kiểm tra nhanh điều kiện hiến máu trực tuyến'
                    : 'Instant online eligibility pre-check'}
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  {lang === 'vi'
                    ? 'Khám sàng lọc & xét nghiệm 5 bệnh miễn phí'
                    : 'Free clinical screening & 5-marker lab test'}
                </li>
              </ul>
            </div>

            <div className="mt-6 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setFirstTimeModalOpen(true)}
                className="flex-1 py-2.5 px-3 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold cursor-pointer"
              >
                {lang === 'vi' ? 'Kiểm tra điều kiện & FAQ' : 'Check Eligibility & FAQ'}
              </button>
              <Link
                to="/login?mode=register&role=DONOR"
                className="py-2.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold"
              >
                {lang === 'vi' ? 'Đăng ký' : 'Register'}
              </Link>
            </div>
          </div>

          {/* Card 2: Người hiến máu nhắc lại / Tình nguyện viên */}
          <div className="bg-white rounded-3xl border border-amber-200 p-6 shadow-xs flex flex-col justify-between">
            <div>
              <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center mb-4">
                <Award className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">
                {lang === 'vi'
                  ? 'Người hiến máu nhắc lại & Tình nguyện viên'
                  : 'Returning Donors & Volunteers'}
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 mt-2 leading-relaxed">
                {lang === 'vi'
                  ? 'Tra cứu lịch sử hiến máu, tích lũy cột mốc vinh danh, xem Thẻ hiến máu điện tử hoặc đăng ký làm tình nguyện viên điều phối sự kiện.'
                  : 'View donation history, earn milestone honors, access your Digital Donor Card, or volunteer at events.'}
              </p>
              <ul className="mt-4 space-y-2 text-xs text-slate-700">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-amber-600 shrink-0" />
                  {lang === 'vi'
                    ? 'Nhắc lịch tự động sau chu kỳ 84 ngày'
                    : 'Automated 84-day recovery reminders'}
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-amber-600 shrink-0" />
                  {lang === 'vi'
                    ? 'Tích điểm vinh danh & đăng ký đội ngũ hỗ trợ'
                    : 'Recognition badges & event volunteer registration'}
                </li>
              </ul>
            </div>

            <div className="mt-6 flex flex-wrap gap-2">
              <Link
                to="/login"
                className="flex-1 text-center py-2.5 px-3 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-semibold"
              >
                {lang === 'vi' ? 'Xem lịch sử & Quyền lợi' : 'History & Benefits'}
              </Link>
              <button
                type="button"
                onClick={() => {
                  setVolunteerSubmitted(false);
                  setVolunteerModalOpen(true);
                }}
                className="py-2.5 px-3 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-semibold cursor-pointer"
              >
                {lang === 'vi' ? 'Làm TNV' : 'Volunteer'}
              </button>
            </div>
          </div>

          {/* Card 3: Đơn vị / Doanh nghiệp tổ chức */}
          <div className="bg-white rounded-3xl border border-sky-200 p-6 shadow-xs flex flex-col justify-between">
            <div>
              <div className="w-12 h-12 rounded-2xl bg-sky-100 text-sky-700 flex items-center justify-center mb-4">
                <Building2 className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">
                {lang === 'vi'
                  ? 'Đơn vị / Doanh nghiệp tổ chức'
                  : 'Organizations & Corporate Drives'}
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 mt-2 leading-relaxed">
                {lang === 'vi'
                  ? 'Đăng ký phối hợp tổ chức Ngày hội Hiến máu ngay tại cơ quan, trường học, khu công nghiệp với đội ngũ bác sĩ & xe lưu động chuyên dụng.'
                  : 'Partner with us to host mobile blood drives at your company, university, or community center.'}
              </p>
              <ul className="mt-4 space-y-2 text-xs text-slate-700">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-sky-600 shrink-0" />
                  {lang === 'vi'
                    ? 'Cử ê-kíp bác sĩ & thiết bị vô trùng tận nơi'
                    : 'Full mobile medical crew and equipment provided'}
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-sky-600 shrink-0" />
                  {lang === 'vi'
                    ? 'Hỗ trợ Bệnh viện kết nối kho máu trực tiếp'
                    : 'Direct Blood Bank portal for partner hospitals'}
                </li>
              </ul>
            </div>

            <div className="mt-6 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  setOrgSubmitted(false);
                  setOrgModalOpen(true);
                }}
                className="flex-1 py-2.5 px-3 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold cursor-pointer"
              >
                {lang === 'vi' ? 'Đăng ký tổ chức ngày hội' : 'Host a Blood Drive'}
              </button>
              <Link
                to="/login?mode=register&role=HOSPITAL"
                className="py-2.5 px-3 rounded-xl border border-sky-200 bg-sky-50 hover:bg-sky-100 text-sky-800 text-xs font-semibold"
              >
                {lang === 'vi' ? 'Bệnh viện' : 'Hospital'}
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          6. GÓC TRUYỀN THÔNG & CÂU CHUYỆN TRUYỀN CẢM HỨNG (MEDIA)
         ===================================================================== */}
      <section id="media-section" className="bg-slate-900 text-white py-14">
        <div className="max-w-7xl mx-auto px-4 lg:px-6 space-y-10">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-rose-400">
                LifeLink Media & Community
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold mt-1">{copy.mediaTitle}</h2>
              <p className="text-sm text-slate-400 mt-1">{copy.mediaSub}</p>
            </div>
          </div>

          <div className="grid lg:grid-cols-12 gap-6 items-stretch">
            {/* Album Ảnh Ngày hội Hiến máu */}
            <div className="lg:col-span-7 bg-slate-800/70 border border-slate-700 rounded-3xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-sm font-bold">
                  <Images className="w-4 h-4 text-rose-400" />
                  {lang === 'vi'
                    ? 'Album ảnh Các Ngày hội Hiến máu'
                    : 'Blood Donation Festival Photo Album'}
                </span>
                <span className="text-xs text-slate-400">
                  {lang === 'vi' ? 'Nhấn ảnh để phóng to' : 'Click photo to enlarge'}
                </span>
              </div>

              <div className="grid sm:grid-cols-3 gap-3">
                {ALBUM_PHOTOS.map((photo) => (
                  <button
                    key={photo.src}
                    type="button"
                    onClick={() => setLightboxPhoto(photo)}
                    className="group relative rounded-2xl overflow-hidden border border-slate-700 text-left cursor-pointer"
                  >
                    <img
                      src={photo.src}
                      alt={photo.captionVi}
                      className="w-full h-40 object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-transparent to-transparent" />
                    <div className="absolute bottom-2.5 inset-x-2.5 text-[11px] text-slate-100 line-clamp-2 font-medium">
                      {lang === 'vi' ? photo.captionVi : photo.captionEn}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Video Hướng dẫn Chuẩn bị & Chăm sóc sau hiến */}
            <div className="lg:col-span-5 bg-slate-800/70 border border-slate-700 rounded-3xl p-5 flex flex-col justify-between space-y-4">
              <div className="flex items-center gap-2 text-sm font-bold">
                <Video className="w-4 h-4 text-teal-400" />
                {lang === 'vi'
                  ? 'Video Hướng dẫn Trước & Sau khi hiến máu'
                  : 'Video Guide: Preparation & Aftercare'}
              </div>

              <div
                onClick={openGuideVideo}
                className="relative rounded-2xl overflow-hidden border border-slate-700 cursor-pointer group"
              >
                <img
                  src={GUIDE_VIDEO.poster}
                  alt="Video hướng dẫn chăm sóc sức khỏe sau hiến máu"
                  className="w-full h-44 object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-slate-950/35 flex items-center justify-center">
                  <div className="w-14 h-14 rounded-full bg-rose-600/95 text-white flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                    <Play className="w-6 h-6 ml-0.5" />
                  </div>
                </div>
                <span className="absolute bottom-2.5 right-2.5 text-[11px] font-mono bg-slate-950/80 px-2 py-0.5 rounded-md">
                  {GUIDE_VIDEO.durationLabel}
                </span>
              </div>

              <button
                type="button"
                onClick={openGuideVideo}
                className="w-full py-2.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-semibold cursor-pointer transition-colors"
              >
                {lang === 'vi'
                  ? 'Xem video hướng dẫn có thuyết minh tiếng Việt'
                  : 'Watch Video Guide (with Audio Narration)'}
              </button>
            </div>
          </div>

          {/* Podcast & Real Stories */}
          <div className="grid md:grid-cols-2 gap-5">
            {MEDIA_STORIES.map((story: StoryItem) => {
              const isPlaying = playingStoryId === story.id;
              const timing = audioTimes[story.id];
              const progressPct =
                timing && timing.duration > 0
                  ? Math.min(100, (timing.current / timing.duration) * 100)
                  : 0;
              return (
                <div
                  key={story.id}
                  className="bg-slate-800/70 border border-slate-700 rounded-3xl p-6 flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-rose-500/20 text-rose-300 font-semibold">
                        <Headphones className="w-3.5 h-3.5" />
                        {story.type === 'PODCAST' ? 'LifeLink Podcast' : 'Câu chuyện Sự sống'}
                      </span>
                      <span className="font-mono text-slate-400">
                        {timing?.duration ? formatMediaTime(timing.duration) : story.duration}
                      </span>
                    </div>
                    <h3 className="font-bold text-base text-white">
                      {lang === 'vi' ? story.title : story.titleEn}
                    </h3>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      {lang === 'vi' ? story.excerpt : story.excerptEn}
                    </p>
                    <div className="text-[11px] text-amber-300 font-medium pt-1">
                      {story.author} · {lang === 'vi' ? story.role : story.roleEn}
                    </div>
                  </div>

                  {/* Real HTML5 Interactive Audio Player */}
                  <audio
                    ref={(el) => {
                      audioRefs.current[story.id] = el;
                    }}
                    src={story.audioUrl}
                    preload="metadata"
                    onLoadedMetadata={(e) => {
                      const d = e.currentTarget.duration;
                      setAudioTimes((prev) => ({
                        ...prev,
                        [story.id]: { current: prev[story.id]?.current ?? 0, duration: d },
                      }));
                    }}
                    onTimeUpdate={(e) => {
                      const cur = e.currentTarget.currentTime;
                      const d = e.currentTarget.duration;
                      setAudioTimes((prev) => ({
                        ...prev,
                        [story.id]: { current: cur, duration: d || prev[story.id]?.duration || 0 },
                      }));
                    }}
                    onEnded={() => {
                      setPlayingStoryId((cur) => (cur === story.id ? null : cur));
                    }}
                  />
                  <div className="bg-slate-900/90 border border-slate-700 rounded-2xl p-3 flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => toggleStoryAudio(story.id)}
                      aria-label={isPlaying ? 'Tạm dừng' : 'Phát podcast'}
                      className="w-9 h-9 rounded-full bg-rose-600 hover:bg-rose-500 text-white flex items-center justify-center shrink-0 cursor-pointer"
                    >
                      {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
                    </button>
                    <div className="flex-1 space-y-1.5">
                      <input
                        type="range"
                        min={0}
                        max={1000}
                        value={Math.round(progressPct * 10)}
                        onChange={(e) => seekStoryAudio(story.id, Number(e.target.value) / 1000)}
                        className="w-full h-1.5 accent-rose-500 cursor-pointer"
                      />
                      <div className="flex justify-between text-[10px] text-slate-400 font-mono">
                        <span className="font-sans">
                          {isPlaying
                            ? lang === 'vi'
                              ? 'Đang phát âm thanh...'
                              : 'Playing audio...'
                            : lang === 'vi'
                              ? 'Nhấn để nghe chia sẻ'
                              : 'Click to listen'}
                        </span>
                        <span>
                          {formatMediaTime(timing?.current ?? 0)} /{' '}
                          {timing?.duration ? formatMediaTime(timing.duration) : story.duration}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={toggleAudioMute}
                      aria-label={audioMuted ? 'Bật âm thanh' : 'Tắt tiếng'}
                      className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
                    >
                      {audioMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* =====================================================================
          7. CHÂN TRANG (FOOTER)
         ===================================================================== */}
      <footer id="footer-section" className="mt-auto bg-white border-t border-slate-200">
        <div className="max-w-7xl mx-auto px-4 lg:px-6 py-12 grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {/* Col 1: Hotline */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-rose-600 text-white flex items-center justify-center">
                <Activity className="w-4 h-4" />
              </div>
              <span className="font-bold text-slate-900">LifeLink DBMS</span>
            </div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              {copy.footerHotlineTitle}
            </h4>
            <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-100 space-y-1">
              <div className="flex items-center gap-2 text-lg font-extrabold text-rose-700">
                <PhoneCall className="w-4 h-4" />
                1900 1234
              </div>
              <div className="text-xs text-slate-600">
                Hỗ trợ y tế khẩn: <strong>028 3855 4137</strong> (24/7)
              </div>
              <div className="text-[11px] text-slate-500">Email: hotro@lifelink.vn</div>
            </div>
          </div>

          {/* Col 2: Fixed Centers */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              {copy.footerSitesTitle}
            </h4>
            <ul className="space-y-2.5 text-xs text-slate-600">
              {STATIC_DONATION_SITES.filter((s) =>
                ['site-hn-1', 'site-dn-1', 'site-hcm-1', 'site-ct-1'].includes(s.id)
              ).map((s) => (
                <li key={s.id} className="space-y-0.5">
                  <div className="font-semibold text-slate-900">
                    {lang === 'vi' ? s.name : s.nameEn}
                  </div>
                  <div>{s.address}</div>
                  <div className="text-[11px] text-rose-600 font-medium">
                    {lang === 'vi' ? s.schedule : s.scheduleEn}
                  </div>
                </li>
              ))}
            </ul>
          </div>

          {/* Col 3: Mobile App & QR Code */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              {copy.footerAppTitle}
            </h4>
            <div className="flex items-center gap-3 p-3.5 rounded-2xl border border-slate-200 bg-slate-50">
              <div className="w-16 h-16 rounded-xl bg-white border border-slate-200 flex items-center justify-center shrink-0">
                <QrCode className="w-12 h-12 text-slate-800" />
              </div>
              <div className="space-y-1.5 text-xs">
                <div className="font-bold text-slate-900 flex items-center gap-1">
                  <Smartphone className="w-3.5 h-3.5 text-rose-600" />
                  App Hiến máu LifeLink
                </div>
                <p className="text-[11px] text-slate-500">
                  Quét QR để đặt lịch, mang Thẻ hiến máu điện tử & nhận nhắc 84 ngày.
                </p>
                <div className="flex gap-1.5">
                  <span className="px-2 py-0.5 rounded bg-slate-900 text-white text-[10px] font-semibold">
                    App Store
                  </span>
                  <span className="px-2 py-0.5 rounded bg-emerald-700 text-white text-[10px] font-semibold">
                    Google Play
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Col 4: Quick Links & Policies */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              {copy.footerLinksTitle}
            </h4>
            <ul className="space-y-2 text-xs text-slate-600">
              <li>
                <Link to="/login" className="hover:text-rose-600 font-medium">
                  → {copy.loginLookupBtn}
                </Link>
              </li>
              <li>
                <Link to="/login?mode=register" className="hover:text-rose-600 font-medium">
                  → {lang === 'vi' ? 'Đăng ký tài khoản hiến máu' : 'Register Donor Account'}
                </Link>
              </li>
              <li>
                <Link
                  to="/login?mode=register&role=HOSPITAL"
                  className="hover:text-rose-600 font-medium"
                >
                  → {lang === 'vi' ? 'Cổng Bệnh viện liên kết' : 'Partner Hospital Portal'}
                </Link>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setLegalModal('privacy')}
                  className="hover:text-rose-600 font-medium cursor-pointer"
                >
                  →{' '}
                  {lang === 'vi'
                    ? 'Chính sách bảo mật thông tin người hiến'
                    : 'Donor Privacy Policy'}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setLegalModal('terms')}
                  className="hover:text-rose-600 font-medium cursor-pointer"
                >
                  → {lang === 'vi' ? 'Điều khoản sử dụng hệ thống' : 'Terms of Use'}
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-slate-100 py-4 px-4 lg:px-6 text-center text-xs text-slate-400">
          © 2026 LifeLink Blood Donor Management System · Thiết kế cho Mạng lưới Hiến máu Nhân đạo
        </div>
      </footer>

      {/* =====================================================================
          INTERACTIVE MODALS (News, First-time, Volunteer, Org, Video, Photo, Legal)
         ===================================================================== */}

      {/* News Detail Modal */}
      {activeNews && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700">
                {lang === 'vi' ? activeNews.tag : activeNews.tagEn}
              </span>
              <button
                onClick={() => setActiveNews(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <h3 className="text-lg font-bold text-slate-900">
              {lang === 'vi' ? activeNews.title : activeNews.titleEn}
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              {lang === 'vi' ? activeNews.content : activeNews.contentEn}
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setActiveNews(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold cursor-pointer"
              >
                {lang === 'vi' ? 'Đóng' : 'Close'}
              </button>
              <button
                onClick={() => {
                  setActiveNews(null);
                  handleBookAction();
                }}
                className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold cursor-pointer"
              >
                {lang === 'vi' ? 'Đặt lịch hiến máu' : 'Book Donation'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* First-Time Donor Eligibility & FAQ Modal */}
      {firstTimeModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">
                {lang === 'vi'
                  ? 'Kiểm tra Điều kiện & Lưu ý Lần đầu Hiến máu'
                  : 'First-Time Donor Eligibility & Checklist'}
              </h3>
              <button
                onClick={() => setFirstTimeModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block text-slate-600 mb-1">Ngày sinh</label>
                <input
                  type="date"
                  value={dob}
                  onChange={(e) => setDob(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-slate-600 mb-1">Cân nặng (kg)</label>
                <input
                  type="number"
                  value={weightKg}
                  onChange={(e) => setWeightKg(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            </div>
            <div className="text-xs">
              <label className="block text-slate-600 mb-1">
                Ngày hiến gần nhất (để trống nếu chưa từng hiến)
              </label>
              <input
                type="date"
                value={lastDonatedDate}
                onChange={(e) => setLastDonatedDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div
              className={`p-3.5 rounded-2xl border text-xs font-medium ${
                eligibility.ok
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-amber-50 border-amber-200 text-amber-800'
              }`}
            >
              {eligibility.msg}
            </div>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setFirstTimeModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold cursor-pointer"
              >
                Đóng
              </button>
              <Link
                to="/login?mode=register&role=DONOR"
                className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold"
              >
                Đăng ký tài khoản ngay
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Volunteer Registration Modal */}
      {volunteerModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">
                Đăng ký Tình nguyện viên Hỗ trợ Sự kiện
              </h3>
              <button
                onClick={() => setVolunteerModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {volunteerSubmitted ? (
              <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-800">
                Cảm ơn bạn! Ban điều phối Tình nguyện viên LifeLink đã tiếp nhận đăng ký và sẽ
                liên hệ trước ngày hội tiếp theo.
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setVolunteerSubmitted(true);
                }}
                className="space-y-3"
              >
                <input
                  required
                  placeholder="Họ và tên"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                />
                <input
                  required
                  placeholder="Số điện thoại"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                />
                <select className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm">
                  <option>Đón tiếp & Hướng dẫn khai báo</option>
                  <option>Chăm sóc sau hiến máu</option>
                  <option>Truyền thông & Vận động hiến máu</option>
                </select>
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-sm font-semibold cursor-pointer"
                >
                  Gửi đăng ký Tình nguyện viên
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Organization / Enterprise Blood Drive Modal */}
      {orgModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">
                Đăng ký Phối hợp Tổ chức Ngày hội Hiến máu
              </h3>
              <button
                onClick={() => setOrgModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {orgSubmitted ? (
              <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-800">
                Đã ghi nhận yêu cầu phối hợp! Đội ngũ điều phối chiến dịch LifeLink sẽ liên hệ khảo
                sát địa điểm trong vòng 24 giờ.
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setOrgSubmitted(true);
                }}
                className="space-y-3"
              >
                <input
                  required
                  placeholder="Tên cơ quan / Trường học / Doanh nghiệp"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                />
                <input
                  required
                  placeholder="Người đại diện & Số điện thoại"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    min={30}
                    defaultValue={100}
                    placeholder="Số người dự kiến"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                  <input
                    type="date"
                    required
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold cursor-pointer"
                >
                  Gửi đề xuất phối hợp
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Video Health Guide Modal */}
      {videoModalOpen && (
        <div
          onClick={() => setVideoModalOpen(false)}
          className="fixed inset-0 z-50 bg-slate-950/75 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-2xl w-full overflow-hidden shadow-2xl"
          >
            <div className="relative bg-black">
              <video
                ref={videoRef}
                src={GUIDE_VIDEO.src}
                poster={GUIDE_VIDEO.poster}
                controls
                autoPlay
                playsInline
                className="w-full aspect-video bg-black"
              />
              <button
                type="button"
                onClick={() => setVideoModalOpen(false)}
                aria-label="Đóng video"
                className="absolute top-3 right-3 p-2 rounded-full bg-slate-950/75 hover:bg-slate-900 text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-bold text-lg text-slate-900">
                  {lang === 'vi'
                    ? 'Hướng dẫn Chuẩn bị & Chăm sóc Sức khỏe Sau Hiến máu'
                    : 'Pre-Donation Preparation & 24h Post-Donation Care Guide'}
                </h3>
                <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                  {GUIDE_VIDEO.durationLabel}
                </span>
              </div>
              <p className="text-[11px] text-slate-500">
                {lang === 'vi'
                  ? 'Nhấn vào từng mốc thời gian bên dưới để chuyển nhanh đoạn video:'
                  : 'Click a chapter timestamp below to jump directly in the video:'}
              </p>
              <div className="space-y-2 text-xs text-slate-600 leading-relaxed">
                {GUIDE_VIDEO.chapters.map((ch) => (
                  <button
                    key={ch.timeLabel}
                    type="button"
                    onClick={() => jumpVideoTo(ch.time)}
                    className="w-full text-left p-2.5 rounded-xl border border-slate-200 hover:border-teal-400 hover:bg-teal-50/50 transition-colors cursor-pointer flex items-start gap-2.5"
                  >
                    <span className="font-mono font-bold text-teal-700 bg-teal-50 border border-teal-200 px-2 py-0.5 rounded-md shrink-0">
                      {ch.timeLabel}
                    </span>
                    <span>
                      <strong className="text-slate-900">
                        {lang === 'vi' ? ch.titleVi : ch.titleEn}:
                      </strong>{' '}
                      {lang === 'vi' ? ch.descVi : ch.descEn}
                    </span>
                  </button>
                ))}
              </div>
              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setVideoModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
                >
                  {lang === 'vi' ? 'Đóng' : 'Close'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Photo Lightbox Modal */}
      {lightboxPhoto && (
        <div
          onClick={() => setLightboxPhoto(null)}
          className="fixed inset-0 z-50 bg-slate-950/85 flex items-center justify-center p-4 cursor-pointer"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-3xl w-full bg-slate-900 rounded-3xl overflow-hidden border border-slate-700 cursor-default"
          >
            <img
              src={lightboxPhoto.src}
              alt={lightboxPhoto.captionVi}
              className="w-full max-h-[75vh] object-contain bg-black"
            />
            <div className="p-4 flex items-center justify-between gap-4 text-xs text-slate-200">
              <span>{lang === 'vi' ? lightboxPhoto.captionVi : lightboxPhoto.captionEn}</span>
              <button
                onClick={() => setLightboxPhoto(null)}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Legal Policy Modal */}
      {legalModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-lg text-slate-900 flex items-center gap-2">
                <FileCheck2 className="w-5 h-5 text-rose-600" />
                {legalModal === 'privacy'
                  ? 'Chính sách Bảo mật Thông tin Người hiến máu'
                  : 'Điều khoản Sử dụng Hệ thống LifeLink'}
              </h3>
              <button
                onClick={() => setLegalModal(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              {legalModal === 'privacy'
                ? 'Mọi dữ liệu CCCD, hồ sơ sức khỏe sàng lọc và kết quả xét nghiệm (HIV, HBV, HCV, Giang mai, Sốt rét) được mã hóa, phân quyền truy cập nghiêm ngặt (RBAC) và chỉ phục vụ mục đích y tế nhân đạo theo quy định pháp luật.'
                : 'Người dùng cam kết khai báo trung thực tiền sử sức khỏe khi đặt lịch hiến máu. Mọi thao tác chuyên môn và điều phối kho máu FEFO đều được ghi nhận trong Nhật ký hệ thống (Audit Logs).'}
            </p>
            <div className="flex justify-end">
              <button
                onClick={() => setLegalModal(null)}
                className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold cursor-pointer"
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
