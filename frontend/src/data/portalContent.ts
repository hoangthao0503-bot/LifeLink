import { VietnamRegion } from './vietnamLocations';

export type PortalLang = 'vi' | 'en';

export interface DonationSiteItem {
  id: string;
  name: string;
  nameEn: string;
  type: 'FIXED' | 'MOBILE';
  province: string;
  region: VietnamRegion;
  district: string;
  address: string;
  schedule: string;
  scheduleEn: string;
  dateISO: string;
  slotsAvailable: number;
  campaignId?: string;
}

export interface NewsArticleItem {
  id: string;
  tag: string;
  tagEn: string;
  date: string;
  title: string;
  titleEn: string;
  summary: string;
  summaryEn: string;
  content: string;
  contentEn: string;
  urgent?: boolean;
}

export interface StoryItem {
  id: string;
  type: 'PODCAST' | 'STORY';
  duration: string;
  audioUrl: string;
  author: string;
  role: string;
  roleEn: string;
  title: string;
  titleEn: string;
  excerpt: string;
  excerptEn: string;
}

export const STATIC_DONATION_SITES: DonationSiteItem[] = [
  {
    id: 'site-hn-1',
    name: 'Viện Huyết học - Truyền máu Trung ương',
    nameEn: 'National Institute of Hematology & Blood Transfusion (Hanoi)',
    type: 'FIXED',
    province: 'Hà Nội',
    region: 'NORTH',
    district: 'Q. Cầu Giấy, Hà Nội',
    address: 'Phố Phạm Văn Bạch, Q. Cầu Giấy, Hà Nội',
    schedule: 'Thứ 2 – Chủ nhật · 07:00 – 17:00',
    scheduleEn: 'Mon – Sun · 07:00 – 17:00',
    dateISO: new Date().toISOString().slice(0, 10),
    slotsAvailable: 68,
  },
  {
    id: 'site-hn-2',
    name: 'Điểm hiến máu Cố định 26 Lương Ngọc Quyến',
    nameEn: 'Hoan Kiem Fixed Blood Donation Station (Hanoi)',
    type: 'FIXED',
    province: 'Hà Nội',
    region: 'NORTH',
    district: 'Q. Hoàn Kiếm, Hà Nội',
    address: '26 Lương Ngọc Quyến, Q. Hoàn Kiếm, Hà Nội',
    schedule: 'Thứ 3 – Chủ nhật · 08:00 – 17:00',
    scheduleEn: 'Tue – Sun · 08:00 – 17:00',
    dateISO: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
    slotsAvailable: 35,
  },
  {
    id: 'site-hp-1',
    name: 'Trung tâm Huyết học — Bệnh viện Hữu nghị Việt Tiệp',
    nameEn: 'Viet Tiep Friendship Hospital Blood Center (Hai Phong)',
    type: 'FIXED',
    province: 'Hải Phòng',
    region: 'NORTH',
    district: 'Q. Lê Chân, Hải Phòng',
    address: '01 Nhà Thương, Q. Lê Chân, Hải Phòng',
    schedule: 'Thứ 2 – Thứ 7 · 07:30 – 16:30',
    scheduleEn: 'Mon – Sat · 07:30 – 16:30',
    dateISO: new Date().toISOString().slice(0, 10),
    slotsAvailable: 30,
  },
  {
    id: 'site-dn-1',
    name: 'Khoa Huyết học - Truyền máu Bệnh viện Đà Nẵng',
    nameEn: 'Da Nang Hospital Hematology & Blood Transfusion Center',
    type: 'FIXED',
    province: 'Đà Nẵng',
    region: 'CENTRAL',
    district: 'Q. Hải Châu, Đà Nẵng',
    address: '124 Hải Phòng, Q. Hải Châu, Đà Nẵng',
    schedule: 'Thứ 2 – Thứ 7 · 07:00 – 16:30',
    scheduleEn: 'Mon – Sat · 07:00 – 16:30',
    dateISO: new Date().toISOString().slice(0, 10),
    slotsAvailable: 44,
  },
  {
    id: 'site-hue-1',
    name: 'Trung tâm Huyết học Truyền máu — BV Trung ương Huế',
    nameEn: 'Hue Central Hospital Blood Transfusion Center',
    type: 'FIXED',
    province: 'Thừa Thiên Huế',
    region: 'CENTRAL',
    district: 'TP. Huế, Thừa Thiên Huế',
    address: '16 Lê Lợi, TP. Huế, Thừa Thiên Huế',
    schedule: 'Thứ 2 – Thứ 7 · 07:30 – 16:30',
    scheduleEn: 'Mon – Sat · 07:30 – 16:30',
    dateISO: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
    slotsAvailable: 32,
  },
  {
    id: 'site-kh-1',
    name: 'Trung tâm Huyết học - Truyền máu tỉnh Khánh Hòa',
    nameEn: 'Khanh Hoa Provincial Blood Center (Nha Trang)',
    type: 'FIXED',
    province: 'Khánh Hòa',
    region: 'CENTRAL',
    district: 'TP. Nha Trang, Khánh Hòa',
    address: '16 Hồng Bàng, TP. Nha Trang, Khánh Hòa',
    schedule: 'Thứ 2 – Thứ 6 · 07:30 – 16:30',
    scheduleEn: 'Mon – Fri · 07:30 – 16:30',
    dateISO: new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10),
    slotsAvailable: 26,
  },
  {
    id: 'site-dl-1',
    name: 'Điểm hiến máu Cố định BVĐK vùng Tây Nguyên',
    nameEn: 'Central Highlands Regional General Hospital Blood Station',
    type: 'FIXED',
    province: 'Đắk Lắk',
    region: 'CENTRAL',
    district: 'TP. Buôn Ma Thuột, Đắk Lắk',
    address: '184 Trần Quý Cáp, TP. Buôn Ma Thuột, Đắk Lắk',
    schedule: 'Thứ 2 – Thứ 7 · 07:30 – 16:00',
    scheduleEn: 'Mon – Sat · 07:30 – 16:00',
    dateISO: new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10),
    slotsAvailable: 29,
  },
  {
    id: 'site-hcm-1',
    name: 'Trung tâm Hiến máu Nhân đạo TP.HCM',
    nameEn: 'Ho Chi Minh City Humanitarian Blood Center',
    type: 'FIXED',
    province: 'TP.HCM',
    region: 'SOUTH',
    district: 'Q. Tân Bình, TP.HCM',
    address: '106 Thiên Phước, Phường 9, Q. Tân Bình, TP.HCM',
    schedule: 'Thứ 2 – Chủ nhật · 07:00 – 17:00',
    scheduleEn: 'Mon – Sun · 07:00 – 17:00',
    dateISO: new Date().toISOString().slice(0, 10),
    slotsAvailable: 42,
  },
  {
    id: 'site-hcm-2',
    name: 'Điểm hiến máu Cố định Bệnh viện Chợ Rẫy',
    nameEn: 'Cho Ray Hospital Fixed Blood Station (HCMC)',
    type: 'FIXED',
    province: 'TP.HCM',
    region: 'SOUTH',
    district: 'Q.5, TP.HCM',
    address: '201B Nguyễn Chí Thanh, Q.5, TP.HCM',
    schedule: 'Thứ 2 – Thứ 7 · 07:30 – 16:30',
    scheduleEn: 'Mon – Sat · 07:30 – 16:30',
    dateISO: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
    slotsAvailable: 28,
  },
  {
    id: 'site-ct-1',
    name: 'Bệnh viện Huyết học - Truyền máu TP. Cần Thơ',
    nameEn: 'Can Tho Blood Transfusion & Hematology Hospital',
    type: 'FIXED',
    province: 'Cần Thơ',
    region: 'SOUTH',
    district: 'Q. Ninh Kiều, Cần Thơ',
    address: '317 Nguyễn Văn Linh, Q. Ninh Kiều, Cần Thơ',
    schedule: 'Thứ 2 – Chủ nhật · 07:00 – 16:30',
    scheduleEn: 'Mon – Sun · 07:00 – 16:30',
    dateISO: new Date().toISOString().slice(0, 10),
    slotsAvailable: 38,
  },
  {
    id: 'site-hcm-3',
    name: 'Xe lưu động — Nhà Văn hóa Thanh Niên TP.HCM',
    nameEn: 'Mobile Bus — HCMC Youth Cultural House',
    type: 'MOBILE',
    province: 'TP.HCM',
    region: 'SOUTH',
    district: 'Q.1, TP.HCM',
    address: '4 Phạm Ngọc Thạch, Q.1, TP.HCM',
    schedule: 'Cuối tuần này · 07:30 – 11:30',
    scheduleEn: 'This Weekend · 07:30 – 11:30',
    dateISO: new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10),
    slotsAvailable: 65,
  },
];

export const PORTAL_NEWS: NewsArticleItem[] = [
  {
    id: 'news-1',
    tag: 'Chiến dịch trọng điểm',
    tagEn: 'Major Campaign',
    date: '10/12/2026',
    title: 'Lễ hội Xuân Hồng & Hành trình Đỏ 2026: Kêu gọi 5.000 đơn vị máu dự trữ',
    titleEn: 'Xuan Hong Festival & Red Journey 2026: Calling for 5,000 Blood Units',
    summary:
      'Chương trình vận động hiến máu lớn nhất năm chính thức mở cổng đặt lịch trực tuyến trên LifeLink tại hơn 25 điểm cố định và lưu động.',
    summaryEn:
      'The largest annual blood drive opens online booking on LifeLink across 25+ fixed and mobile collection centers.',
    content:
      'Lễ hội Xuân Hồng và Hành trình Đỏ là chuỗi sự kiện hiến máu nhân đạo cấp quốc gia nhằm khắc phục tình trạng khan hiếm máu dịp cao điểm. Người hiến máu đăng ký qua LifeLink được ưu tiên khung giờ check-in nhanh, cấp Thẻ hiến máu điện tử và theo dõi kết quả xét nghiệm 5 bệnh truyền nhiễm miễn phí.',
    contentEn:
      'Xuan Hong Festival and Red Journey are flagship national campaigns preventing seasonal blood shortages. Donors booking on LifeLink receive priority check-in slots, an instant Digital Donor Card, and online access to 5-marker lab screening results.',
  },
  {
    id: 'news-2',
    tag: 'Cảnh báo kho máu',
    tagEn: 'Inventory Alert',
    date: '09/12/2026',
    title: 'Thông báo khẩn: Kho máu cần bổ sung nhóm máu hiếm Rh(-) và nhóm O+',
    titleEn: 'Urgent Notice: Blood Bank Requests Rare Rh(-) and Group O+ Donations',
    summary:
      'Lượng tiểu cầu và khối hồng cầu nhóm O-, AB- tại các bệnh viện tuyến cuối đang ở mức thấp. Người đủ điều kiện được khuyến khích đặt lịch ngay.',
    summaryEn:
      'Platelet and RBC reserves for O- and AB- at tertiary hospitals are running low. Eligible donors are encouraged to book immediately.',
    content:
      'Theo thống kê điều phối FEFO trong tuần, nhu cầu cấp cứu ngoại khoa và sản khoa tăng cao khiến nhóm máu Rh âm và O+ giảm nhanh. Các điểm hiến máu cố định mở cửa xuyên trưa để tiếp nhận người hiến máu tình nguyện.',
    contentEn:
      'Weekly FEFO dispatch reports show heightened surgical and emergency demand, reducing Rh-negative and O+ stocks. Fixed donation centers remain open through lunch hours to welcome volunteers.',
    urgent: true,
  },
  {
    id: 'news-3',
    tag: 'Hướng dẫn sức khỏe',
    tagEn: 'Health Guide',
    date: '05/12/2026',
    title: 'Lưu ý ăn uống và nghỉ ngơi 24 giờ trước khi tham gia hiến máu',
    titleEn: 'Nutrition and Rest Checklist 24 Hours Before Donating Blood',
    summary:
      'Ngủ đủ 6–8 tiếng, ăn nhẹ ít dầu mỡ, uống thêm 500 ml nước và mang theo CCCD gắn chip khi đến điểm tiếp nhận.',
    summaryEn:
      'Sleep 6–8 hours, eat a light low-fat meal, drink 500 ml of water, and bring your national ID to the donation site.',
    content:
      'Trước khi hiến máu không nên thức khuya, không uống rượu bia trong 24 giờ và không nhịn đói hoàn toàn. Tại điểm tiếp nhận, bác sĩ sẽ đo huyết áp, nhịp tim và kiểm tra chỉ số Hemoglobin (≥ 12.0 g/dL) để đảm bảo an toàn tuyệt đối cho người hiến.',
    contentEn:
      'Avoid staying up late, consuming alcohol for 24 hours, or fasting completely before donation. Medical staff will check blood pressure, pulse, and hemoglobin levels (≥ 12.0 g/dL) to ensure donor safety.',
  },
];

export const MEDIA_STORIES: StoryItem[] = [
  {
    id: 'story-1',
    type: 'PODCAST',
    duration: '00:58',
    audioUrl: '/media/podcast-tuan.mp3',
    author: 'Anh Phạm Anh Tuấn (16 lần hiến máu)',
    role: 'Người hiến máu thường xuyên · Nhóm máu O+',
    roleEn: 'Frequent Donor · Blood Group O+',
    title: '“Hiến máu nhắc lại giúp tôi kiểm tra sức khỏe định kỳ và sống trách nhiệm hơn”',
    titleEn: '“Regular donation keeps me mindful of my health and connected to the community”',
    excerpt:
      'Mỗi 84 ngày nhận được thông báo đủ điều kiện từ LifeLink là một niềm vui nhỏ vì biết mình lại có thể giúp thêm một bệnh nhân vượt qua ca phẫu thuật.',
    excerptEn:
      'Every 84 days, receiving an eligibility reminder feels rewarding knowing another patient can safely get through surgery.',
  },
  {
    id: 'story-2',
    type: 'STORY',
    duration: '00:49',
    audioUrl: '/media/story-chau.mp3',
    author: 'Chị Nguyễn Minh Châu',
    role: 'Bệnh nhân từng tiếp nhận 6 đơn vị máu cấp cứu',
    roleEn: 'Recipient of 6 Emergency Blood Units',
    title: '“Nhờ những giọt máu vô danh từ kho FEFO, tôi đã kịp trở về bên gia đình”',
    titleEn: '“Thanks to anonymous donors in the blood reserve, I made it back home to my family”',
    excerpt:
      'Sau ca tai nạn mất máu cấp tại Bệnh viện Chợ Rẫy, 6 túi máu tương thích đã được điều phối chỉ trong vài phút. Tôi biết ơn từng người hiến máu thầm lặng.',
    excerptEn:
      'After severe trauma at Cho Ray Hospital, 6 compatible units arrived in minutes. I remain deeply grateful to every silent volunteer.',
  },
];

export const GUIDE_VIDEO = {
  src: '/media/guide-blood-donation.mp4',
  poster: '/images/video-aftercare.jpg',
  durationLabel: '01:35 · HD',
  chapters: [
    {
      time: 0,
      timeLabel: '00:00',
      titleVi: 'Trước khi hiến máu',
      titleEn: 'Before Donating',
      descVi: 'Ngủ đủ 6–8 tiếng, ăn nhẹ ít dầu mỡ, uống 500 ml nước và mang theo CCCD.',
      descEn: 'Sleep 6–8 hours, eat a light low-fat meal, drink 500 ml of water, and bring your ID.',
    },
    {
      time: 30.2,
      timeLabel: '00:30',
      titleVi: 'Khám sàng lọc & Thực hiện hiến',
      titleEn: 'Clinical Screening & Collection',
      descVi: 'Đo huyết áp, nhịp tim, chỉ số Hb ≥ 12.0 g/dL; thả lỏng tay 5–10 phút lấy máu vô trùng.',
      descEn: 'Vitals & hemoglobin check (≥ 12.0 g/dL); sterile 5–10 minute blood collection.',
    },
    {
      time: 56.9,
      timeLabel: '00:57',
      titleVi: 'Chăm sóc 24 giờ sau hiến',
      titleEn: '24-Hour Post-Donation Care',
      descVi: 'Nghỉ tại chỗ 15 phút, dùng trà đường/sữa, tránh mang vác nặng tay lấy máu và bổ sung sắt.',
      descEn: 'Rest 15 minutes with refreshments, avoid heavy lifting, hydrate, and eat iron-rich foods.',
    },
  ],
} as const;

export const PORTAL_COPY = {
  vi: {
    brandSub: 'Cổng Thông Tin Hiến Máu Nhân Đạo',
    searchPlaceholder: 'Tìm điểm hiến máu, tin tức, hướng dẫn...',
    loginLookupBtn: 'Đăng nhập / Tra cứu lịch sử hiến máu',
    registerShort: 'Đăng ký',
    heroBadge: 'Chiến dịch Nhân đạo Quốc gia · Kết nối Sự sống',
    heroSlogan: 'Một giọt máu cho đi — Một cuộc đời ở lại',
    heroDesc:
      'Chung tay xây dựng nguồn máu an toàn, kịp thời cho cấp cứu và điều trị. Đặt lịch hiến máu trực tuyến, theo dõi chỉ số sức khỏe và đồng hành cùng hàng nghìn tình nguyện viên trên cả nước.',
    ctaRegister: 'Đăng ký hiến máu ngay',
    ctaFindSite: 'Tìm điểm hiến máu gần nhất',
    statUnits: 'Đơn vị máu đã tiếp nhận',
    statDonors: 'Người tình nguyện tham gia',
    statHospitals: 'Bệnh viện được hỗ trợ',
    stepsHeading: 'Quy trình hiến máu 4 bước chuẩn y khoa',
    stepsSub: 'An toàn · Vô trùng · Nhanh chóng · Theo dõi kết quả xét nghiệm trực tuyến',
    steps: [
      {
        title: 'Bước 1 — Đăng ký & Khai báo y tế',
        desc: 'Đặt lịch hiến máu trực tuyến, chọn khung giờ và điền thông tin sàng lọc ban đầu.',
      },
      {
        title: 'Bước 2 — Khám sàng lọc & Xét nghiệm nhanh',
        desc: 'Bác sĩ kiểm tra sức khỏe tổng quát, đo huyết áp, nhịp tim và chỉ số huyết sắc tố (Hb).',
      },
      {
        title: 'Bước 3 — Thực hiện hiến máu',
        desc: 'Quy trình vô trùng, an toàn, nhanh chóng (250–450 ml) dưới sự hỗ trợ của nhân viên y tế.',
      },
      {
        title: 'Bước 4 — Nghỉ ngơi & Nhận giấy chứng nhận',
        desc: 'Nghỉ ngơi tại chỗ, nhận quà lưu niệm, giấy chứng nhận hiến máu và theo dõi kết quả xét nghiệm.',
      },
    ],
    newsAndScheduleTitle: 'Tin tức Chiến dịch & Lịch tiếp nhận máu',
    newsColumnTitle: 'Tin tức & Cảnh báo Kho máu',
    scheduleColumnTitle: 'Lịch tiếp nhận máu cố định & lưu động',
    audienceTitle: 'Dành riêng cho từng đối tượng tham gia',
    audienceSub: 'Chọn hành trình phù hợp với bạn để bắt đầu hoặc tiếp tục lan tỏa nghĩa cử cao đẹp',
    mediaTitle: 'Góc Truyền thông & Câu chuyện Truyền cảm hứng',
    mediaSub: 'Album ngày hội hiến máu, video hướng dẫn chăm sóc sức khỏe và podcast chia sẻ thực tế',
    footerHotlineTitle: 'Đường dây nóng Tư vấn Hiến máu',
    footerSitesTitle: 'Địa chỉ các Điểm hiến máu Cố định',
    footerAppTitle: 'Tải ứng dụng Hiến máu LifeLink',
    footerLinksTitle: 'Liên kết nhanh & Pháp lý',
  },
  en: {
    brandSub: 'National Humanitarian Blood Portal',
    searchPlaceholder: 'Search donation sites, news, guides...',
    loginLookupBtn: 'Sign In / Lookup Donation History',
    registerShort: 'Register',
    heroBadge: 'National Humanitarian Initiative · Connecting Lives',
    heroSlogan: 'A drop of blood given — A life saved',
    heroDesc:
      'Help sustain a safe, timely blood supply for emergency care and treatment. Book your donation slot online, track your health screening results, and join thousands of active volunteers.',
    ctaRegister: 'Register to Donate Now',
    ctaFindSite: 'Find Nearest Donation Site',
    statUnits: 'Blood Units Collected',
    statDonors: 'Volunteer Donors',
    statHospitals: 'Hospitals Supported',
    stepsHeading: '4-Step Medical Blood Donation Process',
    stepsSub: 'Safe · Sterile · Fast · Online Lab Results & Digital Donor Card',
    steps: [
      {
        title: 'Step 1 — Online Booking & Health Declaration',
        desc: 'Schedule your preferred campaign slot online and complete pre-screening questions.',
      },
      {
        title: 'Step 2 — Clinical Screening & Rapid Check',
        desc: 'Medical staff assess overall vitals, blood pressure, heart rate, and hemoglobin.',
      },
      {
        title: 'Step 3 — Safe Blood Collection',
        desc: 'Sterile, comfortable 250–450 ml collection supervised by certified medical professionals.',
      },
      {
        title: 'Step 4 — Rest & Official Certificate',
        desc: 'Relax with refreshments, receive your donation certificate, and view lab results online.',
      },
    ],
    newsAndScheduleTitle: 'Campaign News & Blood Collection Schedule',
    newsColumnTitle: 'News & Blood Reserve Alerts',
    scheduleColumnTitle: 'Fixed & Mobile Collection Schedule',
    audienceTitle: 'Tailored Journeys for Every Participant',
    audienceSub: 'Choose the pathway that fits your role in our humanitarian network',
    mediaTitle: 'Media Hub & Inspiring Stories',
    mediaSub: 'Campaign photo albums, preparation & aftercare video guide, and community podcasts',
    footerHotlineTitle: 'Blood Donation Advisory Hotline',
    footerSitesTitle: 'Fixed Blood Donation Centers',
    footerAppTitle: 'Download LifeLink Mobile App',
    footerLinksTitle: 'Quick Links & Legal Policies',
  },
} as const;
