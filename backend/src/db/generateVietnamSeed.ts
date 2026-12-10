import fs from 'fs';
import path from 'path';

// Deterministic PRNG (Mulberry32) so generated SQL is reproducible and clean
function mulberry32(seed: number) {
  let a = seed;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rand = mulberry32(20261210);
const pick = <T,>(arr: T[]): T => arr[Math.floor(rand() * arr.length)];
const randInt = (min: number, max: number) => Math.floor(rand() * (max - min + 1)) + min;

const PASSWORD_HASH = '$2a$10$roXJcrPVQbDkkmq5fotpgua8KZTyvsOGDE6Yt8TAYGRBLGp8hvWKW'; // 123456
const ADMIN_ID = '10000000-0000-0000-0000-000000000001';
const DOCTOR_ID = '10000000-0000-0000-0000-000000000002';
const INVENTORY_ID = '10000000-0000-0000-0000-000000000003';
const CHORAY_HOSP_ID = '20000000-0000-0000-0000-000000000001';
const BACHMAI_HOSP_ID = '20000000-0000-0000-0000-000000000002';
const DONOR1_ID = '30000000-0000-0000-0000-000000000011';

function esc(val: string | null | undefined): string {
  if (val === null || val === undefined) return 'NULL';
  return `'${val.replace(/'/g, "''")}'`;
}

function pad(n: number, len: number): string {
  return String(n).padStart(len, '0');
}

function makeUuid(prefix: string, idx: number): string {
  return `${prefix}-0000-0000-0000-${pad(idx, 12)}`;
}

// 28 provinces/cities spanning North, Central, Highlands, South & Mekong Delta
interface ProvinceInfo {
  name: string;
  cccdCode: string;
  region: 'NORTH' | 'CENTRAL' | 'SOUTH';
  weight: number;
  districts: string[];
  streets: string[];
}

const PROVINCES: ProvinceInfo[] = [
  // Miền Bắc
  {
    name: 'Hà Nội',
    cccdCode: '001',
    region: 'NORTH',
    weight: 48,
    districts: ['Q. Hoàn Kiếm', 'Q. Ba Đình', 'Q. Đống Đa', 'Q. Hai Bà Trưng', 'Q. Cầu Giấy', 'Q. Thanh Xuân', 'Q. Tây Hồ', 'Q. Hoàng Mai', 'Q. Long Biên', 'Q. Hà Đông', 'Q. Nam Từ Liêm'],
    streets: ['Giải Phóng', 'Xuân Thủy', 'Trần Duy Hưng', 'Láng Hạ', 'Kim Mã', 'Phố Huế', 'Nguyễn Trãi', 'Phạm Văn Đồng', 'Tôn Đức Thắng', 'Lê Văn Lương'],
  },
  {
    name: 'Hải Phòng',
    cccdCode: '031',
    region: 'NORTH',
    weight: 18,
    districts: ['Q. Hồng Bàng', 'Q. Ngô Quyền', 'Q. Lê Chân', 'Q. Hải An', 'Q. Kiến An', 'TP. Thủy Nguyên'],
    streets: ['Lạch Tray', 'Trần Phú', 'Điện Biên Phủ', 'Tô Hiệu', 'Nguyễn Đức Cảnh', 'Cầu Đất'],
  },
  {
    name: 'Quảng Ninh',
    cccdCode: '022',
    region: 'NORTH',
    weight: 12,
    districts: ['TP. Hạ Long', 'TP. Cẩm Phả', 'TP. Uông Bí', 'TP. Móng Cái'],
    streets: ['Trần Hưng Đạo', 'Nguyễn Văn Cừ', 'Lê Thánh Tông', 'Bãi Cháy', 'Trần Quốc Nghiễn'],
  },
  {
    name: 'Bắc Ninh',
    cccdCode: '027',
    region: 'NORTH',
    weight: 10,
    districts: ['TP. Bắc Ninh', 'TP. Từ Sơn', 'TX. Quế Võ', 'TX. Thuận Thành'],
    streets: ['Ngô Gia Tự', 'Nguyễn Gia Thiều', 'Trần Hưng Đạo', 'Lý Thái Tổ'],
  },
  {
    name: 'Thái Nguyên',
    cccdCode: '019',
    region: 'NORTH',
    weight: 10,
    districts: ['TP. Thái Nguyên', 'TP. Sông Công', 'TP. Phổ Yên'],
    streets: ['Lương Ngọc Quyến', 'Hoàng Văn Thụ', 'Cách Mạng Tháng Tám', 'Minh Cầu'],
  },
  {
    name: 'Nam Định',
    cccdCode: '036',
    region: 'NORTH',
    weight: 9,
    districts: ['TP. Nam Định', 'H. Hải Hậu', 'H. Giao Thủy', 'H. Nam Trực'],
    streets: ['Trần Hưng Đạo', 'Hùng Vương', 'Điện Biên', 'Đông A'],
  },
  {
    name: 'Hải Dương',
    cccdCode: '030',
    region: 'NORTH',
    weight: 9,
    districts: ['TP. Hải Dương', 'TP. Chí Linh', 'TX. Kinh Môn'],
    streets: ['Trường Chinh', 'Nguyễn Lương Bằng', 'Lê Thanh Nghị', 'Bạch Đằng'],
  },
  {
    name: 'Hưng Yên',
    cccdCode: '033',
    region: 'NORTH',
    weight: 8,
    districts: ['TP. Hưng Yên', 'TX. Mỹ Hào', 'H. Văn Giang'],
    streets: ['Điện Biên', 'Nguyễn Văn Linh', 'Tô Hiệu', 'Chùa Chuông'],
  },
  {
    name: 'Vĩnh Phúc',
    cccdCode: '026',
    region: 'NORTH',
    weight: 8,
    districts: ['TP. Vĩnh Yên', 'TP. Phúc Yên', 'H. Tam Đảo'],
    streets: ['Mê Linh', 'Nguyễn Tất Thành', 'Hai Bà Trưng', 'Lạc Long Quân'],
  },
  {
    name: 'Lào Cai',
    cccdCode: '010',
    region: 'NORTH',
    weight: 7,
    districts: ['TP. Lào Cai', 'TX. Sa Pa', 'H. Bảo Thắng'],
    streets: ['Hoàng Liên', 'Trần Hưng Đạo', 'An Dương Vương', 'Ngô Minh Loan'],
  },

  // Miền Trung & Tây Nguyên
  {
    name: 'Đà Nẵng',
    cccdCode: '048',
    region: 'CENTRAL',
    weight: 28,
    districts: ['Q. Hải Châu', 'Q. Thanh Khê', 'Q. Sơn Trà', 'Q. Ngũ Hành Sơn', 'Q. Liên Chiểu', 'Q. Cẩm Lệ'],
    streets: ['Nguyễn Văn Linh', 'Bạch Đằng', 'Lê Duẩn', 'Điện Biên Phủ', 'Võ Nguyên Giáp', 'Hùng Vương', 'Phan Châu Trinh'],
  },
  {
    name: 'Thừa Thiên Huế',
    cccdCode: '046',
    region: 'CENTRAL',
    weight: 16,
    districts: ['TP. Huế', 'TX. Hương Thủy', 'TX. Hương Trà', 'H. Phú Vang'],
    streets: ['Lê Lợi', 'Hùng Vương', 'Nguyễn Huệ', 'Bà Triệu', 'Mai Thúc Loan', 'Trần Hưng Đạo'],
  },
  {
    name: 'Thanh Hóa',
    cccdCode: '038',
    region: 'CENTRAL',
    weight: 13,
    districts: ['TP. Thanh Hóa', 'TP. Sầm Sơn', 'TX. Bỉm Sơn', 'TX. Nghi Sơn'],
    streets: ['Lê Lợi', 'Quang Trung', 'Trần Phú', 'Nguyễn Trãi', 'Hạc Thành'],
  },
  {
    name: 'Nghệ An',
    cccdCode: '040',
    region: 'CENTRAL',
    weight: 15,
    districts: ['TP. Vinh', 'TX. Cửa Lò', 'TX. Thái Hòa', 'H. Diễn Châu'],
    streets: ['Lê Duẩn', 'Nguyễn Thị Minh Khai', 'Quang Trung', 'Lê Hồng Phong', 'Trường Thi'],
  },
  {
    name: 'Quảng Nam',
    cccdCode: '049',
    region: 'CENTRAL',
    weight: 10,
    districts: ['TP. Tam Kỳ', 'TP. Hội An', 'TX. Điện Bàn'],
    streets: ['Phan Châu Trinh', 'Hùng Vương', 'Trần Hưng Đạo', 'Lý Thường Kiệt'],
  },
  {
    name: 'Khánh Hòa',
    cccdCode: '056',
    region: 'CENTRAL',
    weight: 15,
    districts: ['TP. Nha Trang', 'TP. Cam Ranh', 'TX. Ninh Hòa'],
    streets: ['Trần Phú', 'Lê Thánh Tôn', 'Thống Nhất', 'Nguyễn Thiện Thuật', 'Yersin'],
  },
  {
    name: 'Bình Định',
    cccdCode: '052',
    region: 'CENTRAL',
    weight: 10,
    districts: ['TP. Quy Nhơn', 'TX. An Nhơn', 'TX. Hoài Nhơn'],
    streets: ['Nguyễn Tất Thành', 'An Dương Vương', 'Lê Hồng Phong', 'Xuân Diệu'],
  },
  {
    name: 'Đắk Lắk',
    cccdCode: '066',
    region: 'CENTRAL',
    weight: 13,
    districts: ['TP. Buôn Ma Thuột', 'TX. Buôn Hồ', 'H. Krông Pắc'],
    streets: ['Lê Duẩn', 'Nguyễn Tất Thành', 'Phan Chu Trinh', 'Y Jút', 'Trần Phú'],
  },
  {
    name: 'Lâm Đồng',
    cccdCode: '068',
    region: 'CENTRAL',
    weight: 12,
    districts: ['TP. Đà Lạt', 'TP. Bảo Lộc', 'H. Đức Trọng'],
    streets: ['Trần Phú', 'Phan Đình Phùng', 'Nguyễn Văn Cừ', 'Hai Bà Trưng', 'Bùi Thị Xuân'],
  },
  {
    name: 'Gia Lai',
    cccdCode: '064',
    region: 'CENTRAL',
    weight: 8,
    districts: ['TP. Pleiku', 'TX. An Khê', 'TX. Ayun Pa'],
    streets: ['Hùng Vương', 'Trần Phú', 'Lê Lợi', 'Phạm Văn Đồng'],
  },

  // Miền Nam & ĐBSCL
  {
    name: 'TP.HCM',
    cccdCode: '079',
    region: 'SOUTH',
    weight: 46,
    districts: ['Q.1', 'Q.3', 'Q.5', 'Q.7', 'Q.10', 'Q. Bình Thạnh', 'Q. Phú Nhuận', 'Q. Tân Bình', 'Q. Gò Vấp', 'TP. Thủ Đức'],
    streets: ['Nguyễn Thị Minh Khai', 'Cách Mạng Tháng Tám', 'Lý Thường Kiệt', 'Điện Biên Phủ', 'Võ Văn Tần', 'Phan Xích Long', 'Nguyễn Văn Linh', 'Lê Văn Việt'],
  },
  {
    name: 'Đồng Nai',
    cccdCode: '075',
    region: 'SOUTH',
    weight: 16,
    districts: ['TP. Biên Hòa', 'TP. Long Khánh', 'H. Long Thành', 'H. Nhơn Trạch'],
    streets: ['Nguyễn Ái Quốc', 'Phạm Văn Thuận', 'Đồng Khởi', '30 Tháng 4', 'Võ Thị Sáu'],
  },
  {
    name: 'Bình Dương',
    cccdCode: '074',
    region: 'SOUTH',
    weight: 16,
    districts: ['TP. Thủ Dầu Một', 'TP. Dĩ An', 'TP. Thuận An', 'TP. Bến Cát'],
    streets: ['Đại lộ Bình Dương', 'Cách Mạng Tháng Tám', 'Yersin', 'Phú Lợi', 'Nguyễn An Ninh'],
  },
  {
    name: 'Bà Rịa - Vũng Tàu',
    cccdCode: '077',
    region: 'SOUTH',
    weight: 11,
    districts: ['TP. Vũng Tàu', 'TP. Bà Rịa', 'TX. Phú Mỹ'],
    streets: ['Thùy Vân', 'Lê Hồng Phong', 'Ba Cu', 'Trương Công Định', 'Cách Mạng Tháng Tám'],
  },
  {
    name: 'Cần Thơ',
    cccdCode: '092',
    region: 'SOUTH',
    weight: 22,
    districts: ['Q. Ninh Kiều', 'Q. Bình Thủy', 'Q. Cái Răng', 'Q. Ô Môn', 'Q. Thốt Nốt'],
    streets: ['30 Tháng 4', '3 Tháng 2', 'Nguyễn Văn Cừ', 'Hòa Bình', 'Mậu Thân', 'Cách Mạng Tháng Tám'],
  },
  {
    name: 'An Giang',
    cccdCode: '089',
    region: 'SOUTH',
    weight: 10,
    districts: ['TP. Long Xuyên', 'TP. Châu Đốc', 'TX. Tân Châu'],
    streets: ['Trần Hưng Đạo', 'Hà Hoàng Hổ', 'Nguyễn Trãi', 'Tôn Đức Thắng'],
  },
  {
    name: 'Kiên Giang',
    cccdCode: '091',
    region: 'SOUTH',
    weight: 10,
    districts: ['TP. Rạch Giá', 'TP. Phú Quốc', 'TP. Hà Tiên'],
    streets: ['Nguyễn Trung Trực', 'Lạc Hồng', 'Trần Phú', '30 Tháng 4'],
  },
  {
    name: 'Long An',
    cccdCode: '080',
    region: 'SOUTH',
    weight: 10,
    districts: ['TP. Tân An', 'H. Đức Hòa', 'H. Bến Lức', 'H. Cần Giuộc'],
    streets: ['Hùng Vương', 'Nguyễn Đình Chiểu', 'Trương Định', 'Quốc lộ 1A'],
  },
];

const provincePool: ProvinceInfo[] = [];
for (const p of PROVINCES) {
  for (let i = 0; i < p.weight; i++) provincePool.push(p);
}

const SURNAMES = [
  'Nguyễn', 'Nguyễn', 'Nguyễn', 'Nguyễn', 'Nguyễn',
  'Trần', 'Trần', 'Trần',
  'Lê', 'Lê', 'Lê',
  'Phạm', 'Phạm',
  'Hoàng', 'Huỳnh',
  'Phan', 'Vũ', 'Võ',
  'Đặng', 'Bùi', 'Đỗ', 'Hồ', 'Ngô', 'Dương', 'Lý', 'Đinh', 'Trịnh', 'Đào', 'Mai', 'Lương', 'Tạ', 'Châu', 'Cao', 'Tô',
];

const MALE_MIDDLE = ['Văn', 'Minh', 'Quốc', 'Đức', 'Anh', 'Hoàng', 'Gia', 'Thanh', 'Xuân', 'Hữu', 'Ngọc', 'Quang', 'Trung', 'Tiến', 'Thành', 'Tuấn', 'Công', 'Nhật', 'Bảo', 'Tấn'];
const FEMALE_MIDDLE = ['Thị', 'Ngọc', 'Thu', 'Thanh', 'Minh', 'Hoàng', 'Phương', 'Thùy', 'Khánh', 'Hồng', 'Kim', 'Mỹ', 'Bích', 'Bảo', 'Gia', 'Lan', 'Diệu', 'Ánh', 'Kiều', 'Yến'];

const MALE_GIVEN = [
  'An', 'Bảo', 'Bình', 'Cường', 'Dũng', 'Duy', 'Đạt', 'Đức', 'Hải', 'Hiếu',
  'Hoàng', 'Hùng', 'Huy', 'Khang', 'Khánh', 'Khoa', 'Khôi', 'Kiên', 'Lâm', 'Long',
  'Mạnh', 'Minh', 'Nam', 'Nghĩa', 'Nhân', 'Phong', 'Phúc', 'Quân', 'Quang', 'Sơn',
  'Tài', 'Tâm', 'Tân', 'Thái', 'Thành', 'Thịnh', 'Toàn', 'Trí', 'Trung', 'Tuấn',
  'Tùng', 'Việt', 'Vinh', 'Vũ',
];

const FEMALE_GIVEN = [
  'An', 'Anh', 'Ánh', 'Châu', 'Chi', 'Dung', 'Duyên', 'Giang', 'Hà', 'Hân',
  'Hằng', 'Hiền', 'Hoa', 'Hồng', 'Hương', 'Huyền', 'Khánh', 'Lan', 'Linh', 'Loan',
  'Ly', 'Mai', 'Minh', 'My', 'Nga', 'Ngân', 'Ngọc', 'Nhi', 'Nhung', 'Như',
  'Oanh', 'Phương', 'Quỳnh', 'Tâm', 'Thảo', 'Thi', 'Thơ', 'Thu', 'Thủy', 'Tiên',
  'Trang', 'Trâm', 'Trinh', 'Tú', 'Tuyền', 'Uyên', 'Vân', 'Vy', 'Xuân', 'Yến',
];

const PHONE_PREFIXES = ['090', '091', '093', '094', '096', '097', '098', '032', '033', '034', '035', '036', '037', '038', '039', '070', '077', '079', '083', '084', '085', '086', '088', '089'];

const BLOOD_TYPES_ALL = ['O+', 'B+', 'A+', 'AB+', 'O-', 'A-', 'B-', 'AB-'] as const;

// Balanced national blood group distribution (ensuring rare Rh- groups also have healthy national stock!)
function pickBloodTypeForIndex(i: number): string {
  // Guarantee strong minimum representation across all 8 groups
  const r = rand() * 100;
  if (r < 28.0) return 'O+';
  if (r < 50.0) return 'B+';
  if (r < 69.0) return 'A+';
  if (r < 79.0) return 'AB+';
  if (r < 85.0) return 'O-';
  if (r < 90.5) return 'A-';
  if (r < 95.5) return 'B-';
  return 'AB-';
}

const TEMP_DEFERRAL_REASONS = [
  'Vừa phẫu thuật nha khoa trong vòng 14 ngày',
  'Đang điều trị cảm cúm / dùng kháng sinh',
  'Vừa xăm hình thẩm mỹ dưới 6 tháng',
  'Huyết sắc tố (Hb) tạm thời thấp hơn 12.0 g/dL',
  'Vừa tiêm vắc-xin sống giảm độc lực',
  'Vừa đi công tác vùng dịch tễ sốt rét',
];

const PERM_DEFERRAL_REASONS = [
  'Tiền sử bệnh tim mạch mạn tính - bác sĩ khuyến nghị ngừng hiến máu',
  'Có chỉ số kháng thể viêm gan B dương tính qua sàng lọc',
  'Bệnh lý huyết học mạn tính cần theo dõi dài hạn',
];

const HEALTH_NOTES = [
  null,
  null,
  null,
  null,
  'Sức khỏe ổn định, không tiền sử dị ứng',
  'Tập thể thao thường xuyên, huyết áp ổn định',
  'Không mắc bệnh nền mạn tính',
  'Dị ứng nhẹ hải sản (không ảnh hưởng hiến máu)',
  'Sẵn sàng hiến máu cấp cứu khi bệnh viện cần',
];

// Regional Medical & Inventory Staff across North, Central, Highlands, South & Mekong
const EXTRA_STAFF = [
  { idx: 201, email: 'doctor.hn@lifelink.vn', name: 'BS. Nguyễn Minh Đức', phone: '0904100201', role: 'MEDICAL_STAFF', code: 'EMP-HN-01', dept: 'Trung tâm Máu Quốc gia — Hà Nội', lic: 'BS-HN-1024', pos: 'Bác sĩ Sàng lọc Miền Bắc' },
  { idx: 202, email: 'doctor.dn@lifelink.vn', name: 'BS. Lê Thị Thanh Tâm', phone: '0905100202', role: 'MEDICAL_STAFF', code: 'EMP-DN-01', dept: 'Trạm Tiếp nhận & Xét nghiệm Đà Nẵng', lic: 'BS-DN-2041', pos: 'Bác sĩ Xét nghiệm Miền Trung' },
  { idx: 203, email: 'doctor.hue@lifelink.vn', name: 'BS. Hoàng Công Thành', phone: '0905100203', role: 'MEDICAL_STAFF', code: 'EMP-HUE-01', dept: 'Khoa Huyết học — Khu vực Huế', lic: 'BS-HUE-1182', pos: 'Bác sĩ Sàng lọc Lâm sàng' },
  { idx: 204, email: 'doctor.ct@lifelink.vn', name: 'BS. Võ Ngọc Bích', phone: '0907100204', role: 'MEDICAL_STAFF', code: 'EMP-CT-01', dept: 'Trung tâm Truyền máu Tây Nam Bộ', lic: 'BS-CT-3095', pos: 'Bác sĩ Trưởng ca Cần Thơ' },
  { idx: 205, email: 'doctor.hp@lifelink.vn', name: 'BS. Phạm Văn Dũng', phone: '0904100205', role: 'MEDICAL_STAFF', code: 'EMP-HP-01', dept: 'Trạm Hiến máu Đất Cảng Hải Phòng', lic: 'BS-HP-4120', pos: 'Bác sĩ Tiếp nhận Lưu động' },
  { idx: 206, email: 'doctor.tn@lifelink.vn', name: 'BS. Y Blưk Êban', phone: '0906100206', role: 'MEDICAL_STAFF', code: 'EMP-DL-01', dept: 'Trạm Tiếp nhận Vùng Tây Nguyên', lic: 'BS-DL-5012', pos: 'Bác sĩ Sàng lọc Đắk Lắk' },
  { idx: 207, email: 'doctor.kh@lifelink.vn', name: 'BS. Trần Thị Mỹ Linh', phone: '0905100207', role: 'MEDICAL_STAFF', code: 'EMP-KH-01', dept: 'Trung tâm Huyết học Khánh Hòa', lic: 'BS-KH-6034', pos: 'Bác sĩ Kiểm định An toàn máu' },
  { idx: 208, email: 'doctor.hcm2@lifelink.vn', name: 'BS. Đặng Hoàng Phúc', phone: '0908100208', role: 'MEDICAL_STAFF', code: 'EMP-HCM-02', dept: 'Khoa Xét nghiệm NAT — TP.HCM', lic: 'BS-HCM-7741', pos: 'Trưởng nhóm Xét nghiệm 5 bệnh' },
  { idx: 209, email: 'inv.north@lifelink.vn', name: 'Trần Quốc Hưng', phone: '0913200209', role: 'INVENTORY_STAFF', code: 'EMP-KHO-MB', dept: 'Kho Lạnh Trung ương Miền Bắc', lic: 'KTV-MB-101', pos: 'Điều phối FEFO Miền Bắc' },
  { idx: 210, email: 'inv.central@lifelink.vn', name: 'Nguyễn Thị Thu Thủy', phone: '0914200210', role: 'INVENTORY_STAFF', code: 'EMP-KHO-MT', dept: 'Kho Máu Khu vực Miền Trung — Đà Nẵng', lic: 'KTV-MT-202', pos: 'Điều phối FEFO Miền Trung' },
  { idx: 211, email: 'inv.south@lifelink.vn', name: 'Lâm Thành Phát', phone: '0918200211', role: 'INVENTORY_STAFF', code: 'EMP-KHO-MN', dept: 'Kho Máu Khu vực TP.HCM & Đông Nam Bộ', lic: 'KTV-MN-303', pos: 'Chuyên viên Lưu trữ Chế phẩm' },
  { idx: 212, email: 'inv.mekong@lifelink.vn', name: 'Huỳnh Tấn Tài', phone: '0919200212', role: 'INVENTORY_STAFF', code: 'EMP-KHO-DB', dept: 'Kho Máu Tây Nam Bộ — Cần Thơ', lic: 'KTV-DB-404', pos: 'Trưởng kho khu vực ĐBSCL' },
  { idx: 213, email: 'inv.highlands@lifelink.vn', name: 'Đoàn Thị Mai Anh', phone: '0916200213', role: 'INVENTORY_STAFF', code: 'EMP-KHO-TN', dept: 'Kho Máu Tây Nguyên — Đắk Lắk', lic: 'KTV-TN-505', pos: 'Điều phối Cấp cứu Tuyến tỉnh' },
  { idx: 214, email: 'admin.vn@lifelink.vn', name: 'TS. Vũ Phương Thảo', phone: '0901000214', role: 'ADMIN', code: 'EMP-ADM-02', dept: 'Ban Điều phối Máu Quốc gia', lic: 'ADM-2026-02', pos: 'Phó Giám đốc Điều hành Toàn quốc' },
];

// 12 Additional Nationwide Partner Hospitals (Total 14 with Chợ Rẫy & Bạch Mai)
const EXTRA_HOSPITALS = [
  { idx: 101, email: 'nihbt@lifelink.vn', contact: 'PGS.TS. Nguyễn Hà Thanh', phone: '0243782189', code: 'BV-NIHBT', name: 'Viện Huyết học - Truyền máu Trung ương', address: 'Phố Phạm Văn Bạch, Q. Cầu Giấy, Hà Nội', license: 'BYT-HN-001' },
  { idx: 102, email: 'vietduc@lifelink.vn', contact: 'BS. Lê Quang Minh', phone: '0243825353', code: 'BV-VD', name: 'Bệnh viện Hữu nghị Việt Đức', address: '40 Tràng Thi, Q. Hoàn Kiếm, Hà Nội', license: 'BYT-HN-003' },
  { idx: 103, email: 'bthhcm@lifelink.vn', contact: 'BS. Phù Chí Dũng', phone: '0283957134', code: 'BV-BTH', name: 'Bệnh viện Truyền máu Huyết học TP.HCM', address: '118 Hồng Bàng, Q.5, TP.HCM', license: 'BYT-HCM-002' },
  { idx: 104, email: 'danang@lifelink.vn', contact: 'BS. Lê Đức Nhân', phone: '0236382111', code: 'BV-DN', name: 'Bệnh viện Đà Nẵng', address: '124 Hải Phòng, Q. Hải Châu, Đà Nẵng', license: 'BYT-DN-001' },
  { idx: 105, email: 'bvhue@lifelink.vn', contact: 'GS.TS. Phạm Như Hiệp', phone: '0234382232', code: 'BV-HUE', name: 'Bệnh viện Trung ương Huế', address: '16 Lê Lợi, TP. Huế, Thừa Thiên Huế', license: 'BYT-HUE-001' },
  { idx: 106, email: 'viettiep@lifelink.vn', contact: 'BS. Đỗ Mạnh Thắng', phone: '0225370043', code: 'BV-VT', name: 'Bệnh viện Hữu nghị Việt Tiệp', address: '01 Nhà Thương, Q. Lê Chân, Hải Phòng', license: 'BYT-HP-001' },
  { idx: 107, email: 'cantho@lifelink.vn', contact: 'BS. Nguyễn Xuân Việt', phone: '0292382007', code: 'BV-CT', name: 'Bệnh viện Huyết học - Truyền máu TP. Cần Thơ', address: '317 Nguyễn Văn Linh, Q. Ninh Kiều, Cần Thơ', license: 'BYT-CT-001' },
  { idx: 108, email: 'khanhhoa@lifelink.vn', contact: 'BS. Phan Hữu Chính', phone: '0258382217', code: 'BV-KH', name: 'Bệnh viện Đa khoa tỉnh Khánh Hòa', address: '19 Yersin, TP. Nha Trang, Khánh Hòa', license: 'BYT-KH-001' },
  { idx: 109, email: 'nghean@lifelink.vn', contact: 'BS. Nguyễn Văn Hương', phone: '0238384452', code: 'BV-NA', name: 'Bệnh viện Hữu nghị Đa khoa Nghệ An', address: 'Km5 Đại lộ V.I. Lê Nin, TP. Vinh, Nghệ An', license: 'BYT-NA-001' },
  { idx: 110, email: 'taynguyen@lifelink.vn', contact: 'BS. Nguyễn Đăng Giáp', phone: '0262385241', code: 'BV-TN', name: 'Bệnh viện Đa khoa vùng Tây Nguyên', address: '184 Trần Quý Cáp, TP. Buôn Ma Thuột, Đắk Lắk', license: 'BYT-DL-001' },
  { idx: 111, email: 'dongnai@lifelink.vn', contact: 'BS. Ngô Đức Tuấn', phone: '0251896999', code: 'BV-DNAI', name: 'Bệnh viện Đa khoa Đồng Nai', address: '02 Đồng Khởi, TP. Biên Hòa, Đồng Nai', license: 'BYT-DNAI-001' },
  { idx: 112, email: 'quangninh@lifelink.vn', contact: 'BS. Nguyễn Bá Việt', phone: '0203382549', code: 'BV-QN', name: 'Bệnh viện Đa khoa tỉnh Quảng Ninh', address: 'Phố Tuệ Tĩnh, TP. Hạ Long, Quảng Ninh', license: 'BYT-QN-001' },
];

const ALL_HOSPITAL_IDS = [
  CHORAY_HOSP_ID,
  BACHMAI_HOSP_ID,
  ...EXTRA_HOSPITALS.map((h) => makeUuid('20000000', h.idx)),
];

// 17 Additional Nationwide Campaigns (Active + Upcoming + Completed across all 12 months of 2026)
const EXTRA_CAMPAIGNS = [
  // ACTIVE (7)
  { idx: 101, title: 'Hành Trình Đỏ Thủ Đô 2026', desc: 'Chiến dịch hiến máu quy mô lớn khu vực miền Bắc tại Viện Huyết học - Truyền máu Trung ương.', location: 'Viện Huyết học - Truyền máu Trung ương', address: 'Phố Phạm Văn Bạch, Q. Cầu Giấy, Hà Nội', startOffset: -28, endOffset: 25, target: 350, maxPerDay: 150, status: 'ACTIVE' },
  { idx: 102, title: 'Giọt Hồng Sông Hàn 2026', desc: 'Ngày hội hiến máu tình nguyện trọng điểm miền Trung phục vụ cấp cứu các bệnh viện tại Đà Nẵng.', location: 'Cung Thể thao Tiên Sơn', address: 'Phan Đăng Lưu, Q. Hải Châu, Đà Nẵng', startOffset: -26, endOffset: 22, target: 220, maxPerDay: 100, status: 'ACTIVE' },
  { idx: 103, title: 'Sắc Đỏ Tây Đô — Cần Thơ 2026', desc: 'Vận động hiến máu khu vực Đồng bằng Sông Cửu Long, bổ sung nguồn máu dự trữ cho Cần Thơ và các tỉnh lân cận.', location: 'Nhà Văn hóa Lao động TP. Cần Thơ', address: '91 Cách Mạng Tháng Tám, Q. Ninh Kiều, Cần Thơ', startOffset: -24, endOffset: 18, target: 200, maxPerDay: 90, status: 'ACTIVE' },
  { idx: 104, title: 'Giọt Hồng Đất Cảng Hải Phòng', desc: 'Chương trình hiến máu nhân đạo kết nối đoàn viên, công nhân viên chức và sinh viên Hải Phòng.', location: 'Cung Văn hóa LĐHN Việt Tiệp', address: '53 Lạch Tray, Q. Ngô Quyền, Hải Phòng', startOffset: -22, endOffset: 20, target: 180, maxPerDay: 85, status: 'ACTIVE' },
  { idx: 105, title: 'Cố Đô Trao Giọt Máu Đào', desc: 'Chiến dịch hiến máu tình nguyện phối hợp cùng Bệnh viện Trung ương Huế hỗ trợ bệnh nhân miền Trung.', location: 'Trung tâm Văn hóa - Điện ảnh Thừa Thiên Huế', address: '41A Hùng Vương, TP. Huế, Thừa Thiên Huế', startOffset: -20, endOffset: 24, target: 160, maxPerDay: 80, status: 'ACTIVE' },
  { idx: 106, title: 'Giọt Hồng Biển Xanh Nha Trang', desc: 'Ngày hội hiến máu nhân đạo phục vụ ngành y tế tỉnh Khánh Hòa và khu vực Nam Trung Bộ.', location: 'Trung tâm Hội nghị tỉnh Khánh Hòa', address: '46 Trần Phú, TP. Nha Trang, Khánh Hòa', startOffset: -19, endOffset: 19, target: 150, maxPerDay: 75, status: 'ACTIVE' },
  { idx: 107, title: 'Hành Trình Đỏ Tây Nguyên — Đắk Lắk', desc: 'Kết nối trái tim cộng đồng các dân tộc Tây Nguyên, dự trữ máu cho Bệnh viện Đa khoa vùng Tây Nguyên.', location: 'Nhà Văn hóa Thanh thiếu nhi Đắk Lắk', address: '03 Lê Duẩn, TP. Buôn Ma Thuột, Đắk Lắk', startOffset: -21, endOffset: 16, target: 170, maxPerDay: 80, status: 'ACTIVE' },

  // UPCOMING (4)
  { idx: 108, title: 'Chủ Nhật Đỏ — ĐH Bách Khoa Hà Nội', desc: 'Ngày hội hiến máu sinh viên lớn nhất khu vực Thủ đô với hàng nghìn bạn trẻ đăng ký tham gia.', location: 'Hội trường C2 — ĐH Bách Khoa Hà Nội', address: '01 Đại Cồ Việt, Q. Hai Bà Trưng, Hà Nội', startOffset: 6, endOffset: 15, target: 300, maxPerDay: 140, status: 'UPCOMING' },
  { idx: 109, title: 'Giọt Hồng Xứ Nghệ 2026', desc: 'Chiến dịch hiến máu tình nguyện tại TP. Vinh phối hợp cùng Hội Chữ thập đỏ tỉnh Nghệ An.', location: 'Hội trường A — Trường Đại học Vinh', address: '182 Lê Duẩn, TP. Vinh, Nghệ An', startOffset: 9, endOffset: 18, target: 180, maxPerDay: 90, status: 'UPCOMING' },
  { idx: 110, title: 'Giọt Hồng Cao Nguyên Đà Lạt', desc: 'Chương trình hiến máu ấm áp giữa lòng phố núi dành cho người dân và sinh viên tỉnh Lâm Đồng.', location: 'Quảng trường Lâm Viên', address: 'Đường Trần Quốc Toản, TP. Đà Lạt, Lâm Đồng', startOffset: 11, endOffset: 20, target: 140, maxPerDay: 70, status: 'UPCOMING' },
  { idx: 111, title: 'Ngày Hội Hiến Máu Khu Công Nghiệp Biên Hòa', desc: 'Vận động cán bộ công nhân viên các doanh nghiệp trên địa bàn tỉnh Đồng Nai tham gia hiến máu.', location: 'Trung tâm Hội nghị & Sự kiện tỉnh Đồng Nai', address: '01 Nguyễn Ái Quốc, TP. Biên Hòa, Đồng Nai', startOffset: 5, endOffset: 16, target: 220, maxPerDay: 110, status: 'UPCOMING' },

  // COMPLETED throughout 2026 (6) -> powers full 12-month analytics!
  { idx: 112, title: 'Giọt Hồng Đất Mỏ — Hạ Long', desc: 'Chiến dịch hiến máu mùa thu tại Quảng Ninh hoàn thành vượt chỉ tiêu tiếp nhận.', location: 'Cung Quy hoạch, Hội chợ & Triển lãm Quảng Ninh', address: 'Đường Trần Quốc Nghiễn, TP. Hạ Long, Quảng Ninh', startOffset: -100, endOffset: -65, target: 160, maxPerDay: 80, status: 'COMPLETED' },
  { idx: 113, title: 'Lễ Hội Xuân Hồng Toàn Quốc — Hà Nội', desc: 'Chiến dịch hiến máu sau Tết Nguyên đán tại Thủ đô, thu nhận nguồn máu dự trữ quý I.', location: 'Trung tâm Hội nghị Quốc gia Mỹ Đình', address: 'Phạm Hùng, Q. Nam Từ Liêm, Hà Nội', startOffset: -335, endOffset: -295, target: 280, maxPerDay: 130, status: 'COMPLETED' },
  { idx: 114, title: 'Sắc Đỏ Tháng Ba — Miền Trung', desc: 'Tháng Thanh niên hiến máu tình nguyện tại Đà Nẵng và Thừa Thiên Huế.', location: 'Đại học Đà Nẵng', address: '41 Lê Duẩn, Q. Hải Châu, Đà Nẵng', startOffset: -280, endOffset: -240, target: 210, maxPerDay: 100, status: 'COMPLETED' },
  { idx: 115, title: 'Giọt Hồng Tháng Năm — TP.HCM & Đông Nam Bộ', desc: 'Chiến dịch hiến máu hè tại TP.HCM, Bình Dương và Đồng Nai.', location: 'Nhà Thi đấu Phú Thọ', address: '01 Lữ Gia, Q.11, TP.HCM', startOffset: -225, endOffset: -180, target: 260, maxPerDay: 120, status: 'COMPLETED' },
  { idx: 116, title: 'Hành Trình Đỏ Mùa Hè — Đồng bằng Sông Cửu Long', desc: 'Chuỗi ngày hội hiến máu xuyên miền Tây tại Cần Thơ, An Giang và Kiên Giang.', location: 'Hội trường Rùa — Đại học Cần Thơ', address: 'Khu II, Đường 3/2, Q. Ninh Kiều, Cần Thơ', startOffset: -170, endOffset: -125, target: 200, maxPerDay: 95, status: 'COMPLETED' },
  { idx: 117, title: 'Thu Hồng Yêu Thương — Bắc Trung Bộ', desc: 'Vận động hiến máu tháng 10–11 tại Nghệ An, Thanh Hóa và Hải Phòng.', location: 'Quảng trường Hồ Chí Minh', address: 'Trường Thi, TP. Vinh, Nghệ An', startOffset: -65, endOffset: -32, target: 190, maxPerDay: 90, status: 'COMPLETED' },
];

const ACTIVE_CAMPAIGN_IDS = [
  '40000000-0000-0000-0000-000000000001', // TP.HCM Active
  makeUuid('40000000', 101), // Hà Nội
  makeUuid('40000000', 102), // Đà Nẵng
  makeUuid('40000000', 103), // Cần Thơ
  makeUuid('40000000', 104), // Hải Phòng
  makeUuid('40000000', 105), // Huế
  makeUuid('40000000', 106), // Nha Trang
  makeUuid('40000000', 107), // Đắk Lắk
];

const STORAGE_BY_COMP: Record<string, string[]> = {
  RED_BLOOD_CELLS: [
    'Kho Trung ương Hà Nội — Tủ lạnh 4°C (HN-A1)',
    'Kho Trung ương Hà Nội — Tủ lạnh 4°C (HN-A2)',
    'Kho Miền Trung Đà Nẵng — Tủ lạnh 4°C (DN-A1)',
    'Kho Miền Nam TP.HCM — Tủ lạnh 4°C (HCM-A1)',
    'Kho Miền Nam TP.HCM — Tủ lạnh 4°C (HCM-A2)',
    'Kho Tây Nam Bộ Cần Thơ — Tủ lạnh 4°C (CT-A1)',
  ],
  PLASMA: [
    'Kho lạnh sâu -30°C Miền Bắc (HN-B1)',
    'Kho lạnh sâu -30°C Miền Trung (DN-B1)',
    'Kho lạnh sâu -30°C Miền Nam (HCM-B1)',
    'Kho lạnh sâu -30°C ĐBSCL (CT-B1)',
  ],
  PLATELETS: [
    'Máy lắc tiểu cầu 22°C Hà Nội (HN-P1)',
    'Máy lắc tiểu cầu 22°C Đà Nẵng (DN-P1)',
    'Máy lắc tiểu cầu 22°C TP.HCM (HCM-P1)',
    'Máy lắc tiểu cầu 22°C Cần Thơ (CT-P1)',
  ],
  WHOLE_BLOOD: [
    'Kho cách ly & Máu toàn phần Hà Nội (HN-W1)',
    'Kho cách ly & Máu toàn phần Đà Nẵng (DN-W1)',
    'Kho cách ly & Máu toàn phần TP.HCM (HCM-W1)',
    'Kho cách ly & Máu toàn phần Cần Thơ (CT-W1)',
  ],
};

const PATIENT_DIAGNOSES = [
  'Chấn thương đa vùng mất máu cấp do tai nạn giao thông',
  'Phẫu thuật tim hở thay van hai lá',
  'Băng huyết sau sinh cần truyền máu khẩn cấp',
  'Xuất huyết tiêu hóa nặng do giãn tĩnh mạch thực quản',
  'Sốt xuất huyết Dengue giảm tiểu cầu nặng',
  'Điều trị ung thư máu / suy tủy xương định kỳ',
  'Phẫu thuật ghép gan & hồi sức ngoại khoa',
  'Thalassemia (tan máu bẩm sinh) truyền khối hồng cầu định kỳ',
  'Rối loạn đông máu sau phẫu thuật sọ não',
  'Suy thận mạn thiếu máu nặng trước lọc máu',
];

function randomVietnameseName(gender: 'MALE' | 'FEMALE'): string {
  const surname = pick(SURNAMES);
  const middle = gender === 'MALE' ? pick(MALE_MIDDLE) : pick(FEMALE_MIDDLE);
  const given = gender === 'MALE' ? pick(MALE_GIVEN) : pick(FEMALE_GIVEN);
  return `${surname} ${middle} ${given}`;
}

function generateSql(): string {
  const lines: string[] = [];
  lines.push('-- ============================================================================');
  lines.push('-- LifeLink DBMS - National Vietnam Scale Expansion Seed');
  lines.push('-- 480 nationwide donors across 28 provinces/cities, 14 partner hospitals,');
  lines.push('-- 18 staff accounts, 20 nationwide campaigns, ~560 donations across 12 months,');
  lines.push('-- ~750+ blood units across all 8 blood types & 4 components, ~64 active');
  lines.push('-- medical appointments, and 60 nationwide hospital blood requests.');
  lines.push('-- Idempotent: safe to re-run on existing databases.');
  lines.push('-- ============================================================================');
  lines.push('');

  // Safe v1 -> v2 upgrade block (preserves all user-created accounts & core demo records)
  lines.push('-- 0. SAFE UPGRADE FROM V1 SEED (only runs once if migrating from earlier v1 expansion)');
  lines.push(`DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM audit_logs WHERE action = 'NATIONAL_SCALE_SEEDED')
     AND EXISTS (SELECT 1 FROM donor_profiles WHERE id = '31000000-0000-0000-0000-000000000001') THEN
    DELETE FROM inventory_transactions WHERE blood_unit_id::text LIKE '81000000-%';
    DELETE FROM lab_tests WHERE donation_id::text LIKE '71000000-%';
    DELETE FROM blood_units WHERE id::text LIKE '81000000-%';
    DELETE FROM donations WHERE id::text LIKE '71000000-%';
    DELETE FROM health_screenings WHERE id::text LIKE '61000000-%';
    DELETE FROM appointments WHERE id::text LIKE '51000000-%';
    DELETE FROM blood_requests WHERE id::text IN (
      '90000000-0000-0000-0000-000000000101',
      '90000000-0000-0000-0000-000000000102',
      '90000000-0000-0000-0000-000000000103',
      '90000000-0000-0000-0000-000000000104'
    );
    UPDATE donor_profiles
    SET last_donation_date = NULL,
        deferred_until = NULL,
        is_permanently_deferred = FALSE,
        deferral_reason = NULL
    WHERE id::text LIKE '31000000-%';
  END IF;
END $$;
`);

  // 1. Extra Staff Users & Profiles
  lines.push('-- 1. NATIONWIDE STAFF USERS (14 additional medical, inventory & admin staff)');
  lines.push('INSERT INTO users (id, email, password_hash, full_name, phone, role) VALUES');
  lines.push(
    EXTRA_STAFF.map(
      (s) =>
        `  (${esc(makeUuid('10000000', s.idx))}, ${esc(s.email)}, ${esc(PASSWORD_HASH)}, ${esc(s.name)}, ${esc(s.phone)}, ${esc(s.role)})`
    ).join(',\n') + '\nON CONFLICT DO NOTHING;\n'
  );

  lines.push('INSERT INTO staff_profiles (user_id, employee_code, department, license_number, position) VALUES');
  lines.push(
    EXTRA_STAFF.map(
      (s) =>
        `  (${esc(makeUuid('10000000', s.idx))}, ${esc(s.code)}, ${esc(s.dept)}, ${esc(s.lic)}, ${esc(s.pos)})`
    ).join(',\n') + '\nON CONFLICT DO NOTHING;\n'
  );

  const ALL_DOCTOR_IDS = [
    DOCTOR_ID,
    ...EXTRA_STAFF.filter((s) => s.role === 'MEDICAL_STAFF').map((s) => makeUuid('10000000', s.idx)),
  ];
  const ALL_INVENTORY_IDS = [
    INVENTORY_ID,
    ...EXTRA_STAFF.filter((s) => s.role === 'INVENTORY_STAFF').map((s) => makeUuid('10000000', s.idx)),
  ];

  // 2. Nationwide Hospital Users & Hospitals
  lines.push('-- 2. NATIONWIDE HOSPITAL USERS & PROFILES (12 additional -> 14 total)');
  lines.push('INSERT INTO users (id, email, password_hash, full_name, phone, role) VALUES');
  lines.push(
    EXTRA_HOSPITALS.map(
      (h) =>
        `  (${esc(makeUuid('10000000', h.idx))}, ${esc(h.email)}, ${esc(PASSWORD_HASH)}, ${esc(h.contact)}, ${esc(h.phone)}, 'HOSPITAL')`
    ).join(',\n') + '\nON CONFLICT DO NOTHING;\n'
  );

  lines.push('INSERT INTO hospitals (id, user_id, hospital_code, hospital_name, address, contact_person, contact_phone, license_code) VALUES');
  lines.push(
    EXTRA_HOSPITALS.map(
      (h) =>
        `  (${esc(makeUuid('20000000', h.idx))}, ${esc(makeUuid('10000000', h.idx))}, ${esc(h.code)}, ${esc(h.name)}, ${esc(h.address)}, ${esc(h.contact)}, ${esc(h.phone)}, ${esc(h.license)})`
    ).join(',\n') + '\nON CONFLICT DO NOTHING;\n'
  );

  // 3. Nationwide Campaigns
  lines.push('-- 3. NATIONWIDE BLOOD DONATION CAMPAIGNS (17 additional -> 20 total across 12 months)');
  lines.push('INSERT INTO campaigns (id, title, description, location_name, address, start_date, end_date, target_units, max_donors_per_day, status, created_by) VALUES');
  lines.push(
    EXTRA_CAMPAIGNS.map((c) => {
      const startExpr =
        c.startOffset < 0
          ? `NOW() - INTERVAL '${Math.abs(c.startOffset)} days'`
          : `NOW() + INTERVAL '${c.startOffset} days'`;
      const endExpr =
        c.endOffset < 0
          ? `NOW() - INTERVAL '${Math.abs(c.endOffset)} days'`
          : `NOW() + INTERVAL '${c.endOffset} days'`;
      return `  (${esc(makeUuid('40000000', c.idx))}, ${esc(c.title)}, ${esc(c.desc)}, ${esc(c.location)}, ${esc(c.address)}, ${startExpr}, ${endExpr}, ${c.target}, ${c.maxPerDay}, ${esc(c.status)}, ${esc(ADMIN_ID)})`;
    }).join(',\n') + '\nON CONFLICT DO NOTHING;\n'
  );

  // 4. Generate 480 Vietnamese Donors across 28 provinces
  const DONOR_COUNT = 480;
  const usedPhones = new Set<string>();
  const usedCccd = new Set<string>();

  interface GeneratedDonor {
    idx: number;
    userId: string;
    donorId: string;
    email: string;
    fullName: string;
    phone: string;
    nationalId: string;
    dob: string;
    gender: 'MALE' | 'FEMALE';
    bloodType: string;
    weightKg: number;
    address: string;
    province: string;
    emergencyName: string;
    emergencyPhone: string;
    notes: string | null;
    lastDonationDaysAgo: number | null;
    totalDonations: number;
    isPermDeferred: boolean;
    deferredUntilDaysAhead: number | null;
    deferralReason: string | null;
  }

  const donors: GeneratedDonor[] = [];

  // Partition 480 donors cleanly so triggers never conflict:
  // 1..300: Donors with real recorded donations (1-2 chronological donations across 12 months -> ~440+ donations!)
  //   - 1..150: 1 recent donation (1..28 days ago) -> produces AVAILABLE RBC/Platelets/Plasma/Whole + QUARANTINE units
  //   - 151..260: 2 chronological donations (1 old 150..340d ago + 1 recent 2..28d ago OR 95..140d ago) -> builds full 12-month trend & ISSUED + AVAILABLE stock!
  //   - 261..300: 1 older donation (95..320d ago) -> eligible again now, produces ISSUED + Plasma AVAILABLE!
  // 301..366: 66 donors with ACTIVE appointments in Medical Staff Queue (28 SCHEDULED, 22 CHECKED_IN, 16 SCREENING_PASSED)
  // 367..480: 114 additional donors (mix of eligible repeat donors, new registrants, temporary deferrals, permanent deferrals)

  for (let i = 1; i <= DONOR_COUNT; i++) {
    const prov = i <= PROVINCES.length ? PROVINCES[i - 1] : pick(provincePool);
    const gender: 'MALE' | 'FEMALE' = rand() < 0.54 ? 'MALE' : 'FEMALE';
    const fullName = randomVietnameseName(gender);

    const birthYear = randInt(1970, 2005);
    const birthMonth = randInt(1, 12);
    const birthDay = randInt(1, 28);
    const dob = `${birthYear}-${pad(birthMonth, 2)}-${pad(birthDay, 2)}`;

    const genderCenturyDigit =
      birthYear < 2000 ? (gender === 'MALE' ? 0 : 1) : gender === 'MALE' ? 2 : 3;
    let nationalId = '';
    let tries = 0;
    do {
      const seq = pad((i * 1973 + tries * 37) % 999999, 6);
      nationalId = `${prov.cccdCode}${genderCenturyDigit}${String(birthYear).slice(-2)}${seq}`;
      tries++;
    } while (usedCccd.has(nationalId));
    usedCccd.add(nationalId);

    let phone = '';
    do {
      phone = `${pick(PHONE_PREFIXES)}${pad(randInt(1000000, 9999999), 7)}`;
    } while (usedPhones.has(phone));
    usedPhones.add(phone);

    const emergencyPhone = `${pick(PHONE_PREFIXES)}${pad(randInt(1000000, 9999999), 7)}`;
    const emergencyName = randomVietnameseName(rand() < 0.5 ? 'MALE' : 'FEMALE');

    const houseNo = randInt(1, 380);
    const street = pick(prov.streets);
    const district = pick(prov.districts);
    const address = `${houseNo} ${street}, ${district}, ${prov.name}`;

    const weightKg =
      gender === 'MALE'
        ? Number((randInt(540, 880) / 10).toFixed(1))
        : Number((randInt(455, 670) / 10).toFixed(1));

    // Guarantee strong coverage of all 8 blood groups across recent donors
    let bloodType: string;
    if (i <= 260) {
      bloodType = i <= 64 ? BLOOD_TYPES_ALL[(i - 1) % 8] : pickBloodTypeForIndex(i);
    } else {
      bloodType = pickBloodTypeForIndex(i);
    }

    let lastDonationDaysAgo: number | null = null;
    let totalDonations = 0;
    let isPermDeferred = false;
    let deferredUntilDaysAhead: number | null = null;
    let deferralReason: string | null = null;

    if (i <= 300) {
      // Will receive real appointments + donations below (triggers set last_donation_date & increment total_donations)
      totalDonations = randInt(0, 6);
      lastDonationDaysAgo = null;
    } else if (i <= 366) {
      // Active Medical Queue donors -> must be eligible at booking time!
      totalDonations = randInt(0, 8);
      lastDonationDaysAgo = totalDonations > 0 ? randInt(105, 420) : null;
    } else {
      const statusRoll = rand();
      if (statusRoll < 0.08) {
        isPermDeferred = true;
        deferralReason = pick(PERM_DEFERRAL_REASONS);
        totalDonations = randInt(0, 2);
        lastDonationDaysAgo = totalDonations > 0 ? randInt(180, 900) : null;
      } else if (statusRoll < 0.22) {
        deferredUntilDaysAhead = randInt(10, 90);
        deferralReason = pick(TEMP_DEFERRAL_REASONS);
        totalDonations = randInt(0, 4);
        lastDonationDaysAgo = totalDonations > 0 ? randInt(100, 450) : null;
      } else if (statusRoll < 0.45) {
        lastDonationDaysAgo = randInt(8, 78);
        totalDonations = randInt(1, 14);
      } else if (statusRoll < 0.82) {
        lastDonationDaysAgo = randInt(92, 620);
        totalDonations = randInt(1, 18);
      } else {
        lastDonationDaysAgo = null;
        totalDonations = 0;
      }
    }

    donors.push({
      idx: i,
      userId: makeUuid('11000000', i),
      donorId: makeUuid('31000000', i),
      email: `donor.vn${pad(i, 3)}@lifelink.vn`,
      fullName,
      phone,
      nationalId,
      dob,
      gender,
      bloodType,
      weightKg,
      address,
      province: prov.name,
      emergencyName,
      emergencyPhone,
      notes: pick(HEALTH_NOTES),
      lastDonationDaysAgo,
      totalDonations,
      isPermDeferred,
      deferredUntilDaysAhead,
      deferralReason,
    });
  }

  // Emit Donor Users
  lines.push(`-- 4. NATIONWIDE DONOR USER ACCOUNTS (${DONOR_COUNT} donors across 28 provinces/cities)`);
  for (let start = 0; start < donors.length; start += 120) {
    const chunk = donors.slice(start, start + 120);
    lines.push('INSERT INTO users (id, email, password_hash, full_name, phone, role) VALUES');
    lines.push(
      chunk
        .map(
          (d) =>
            `  (${esc(d.userId)}, ${esc(d.email)}, ${esc(PASSWORD_HASH)}, ${esc(d.fullName)}, ${esc(d.phone)}, 'DONOR')`
        )
        .join(',\n') + '\nON CONFLICT DO NOTHING;\n'
    );
  }

  // Emit Donor Profiles
  lines.push(`-- 5. NATIONWIDE DONOR PROFILES (${DONOR_COUNT} profiles)`);
  for (let start = 0; start < donors.length; start += 120) {
    const chunk = donors.slice(start, start + 120);
    lines.push(
      'INSERT INTO donor_profiles (id, user_id, national_id, date_of_birth, gender, blood_type, weight_kg, address, emergency_contact_name, emergency_contact_phone, medical_history_notes, last_donation_date, total_donations, is_permanently_deferred, deferred_until, deferral_reason) VALUES'
    );
    lines.push(
      chunk
        .map((d) => {
          const lastDonExpr =
            d.lastDonationDaysAgo !== null
              ? `(CURRENT_DATE - INTERVAL '${d.lastDonationDaysAgo} days')::date`
              : 'NULL';
          const defUntilExpr =
            d.deferredUntilDaysAhead !== null
              ? `(CURRENT_DATE + INTERVAL '${d.deferredUntilDaysAhead} days')::date`
              : 'NULL';
          return `  (${esc(d.donorId)}, ${esc(d.userId)}, ${esc(d.nationalId)}, ${esc(d.dob)}, ${esc(d.gender)}, ${esc(d.bloodType)}, ${d.weightKg}, ${esc(d.address)}, ${esc(d.emergencyName)}, ${esc(d.emergencyPhone)}, ${esc(d.notes)}, ${lastDonExpr}, ${d.totalDonations}, ${d.isPermDeferred ? 'TRUE' : 'FALSE'}, ${defUntilExpr}, ${esc(d.deferralReason)})`;
        })
        .join(',\n') + '\nON CONFLICT DO NOTHING;\n'
    );
  }

  // 6. Nationwide Hospital Blood Requests (60 requests across all 14 hospitals; 14 specifically for Chợ Rẫy!)
  interface SeedRequest {
    idx: number;
    id: string;
    code: string;
    hospitalId: string;
    bloodType: string;
    componentType: 'RED_BLOOD_CELLS' | 'PLASMA' | 'PLATELETS' | 'WHOLE_BLOOD';
    unitsRequested: number;
    unitsFulfilled: number;
    urgency: 'ROUTINE' | 'URGENT' | 'EMERGENCY';
    patientName: string;
    diagnosis: string;
    neededOffsetHours: number;
    status: 'PENDING' | 'APPROVED' | 'PARTIALLY_FULFILLED' | 'FULFILLED';
    reviewedBy: string | null;
  }

  const seedRequests: SeedRequest[] = [];
  const REQ_COMPS: ('RED_BLOOD_CELLS' | 'PLASMA' | 'PLATELETS' | 'WHOLE_BLOOD')[] = [
    'RED_BLOOD_CELLS', 'RED_BLOOD_CELLS', 'RED_BLOOD_CELLS',
    'PLASMA', 'PLASMA',
    'PLATELETS',
    'WHOLE_BLOOD',
  ];

  // Build 60 realistic requests:
  // - 1..14: Bệnh viện Chợ Rẫy (default demo hospital@lifelink.vn -> 6 FULFILLED, 2 PARTIALLY_FULFILLED, 3 APPROVED, 3 PENDING)
  // - 15..60: Other 13 hospitals nationwide (22 FULFILLED, 6 PARTIALLY_FULFILLED, 9 APPROVED, 9 PENDING)
  for (let r = 1; r <= 60; r++) {
    const hospitalId =
      r <= 14 ? CHORAY_HOSP_ID : ALL_HOSPITAL_IDS[1 + ((r - 15) % (ALL_HOSPITAL_IDS.length - 1))];
    const bloodType = BLOOD_TYPES_ALL[(r - 1) % 8];
    const componentType = REQ_COMPS[r % REQ_COMPS.length];
    const unitsRequested = randInt(2, 6);

    let status: 'PENDING' | 'APPROVED' | 'PARTIALLY_FULFILLED' | 'FULFILLED';
    if (r <= 14) {
      if (r <= 6) status = 'FULFILLED';
      else if (r <= 8) status = 'PARTIALLY_FULFILLED';
      else if (r <= 11) status = 'APPROVED';
      else status = 'PENDING';
    } else {
      const m = (r - 15) % 46;
      if (m < 22) status = 'FULFILLED';
      else if (m < 28) status = 'PARTIALLY_FULFILLED';
      else if (m < 37) status = 'APPROVED';
      else status = 'PENDING';
    }

    const unitsFulfilled =
      status === 'FULFILLED'
        ? unitsRequested
        : status === 'PARTIALLY_FULFILLED'
          ? Math.max(1, Math.floor(unitsRequested / 2))
          : 0;

    const urgency: 'ROUTINE' | 'URGENT' | 'EMERGENCY' =
      r % 5 === 0 ? 'EMERGENCY' : r % 2 === 0 ? 'URGENT' : 'ROUTINE';

    const neededOffsetHours =
      status === 'FULFILLED'
        ? -randInt(48, 2400)
        : urgency === 'EMERGENCY'
          ? randInt(2, 6)
          : urgency === 'URGENT'
            ? randInt(8, 24)
            : randInt(24, 96);

    seedRequests.push({
      idx: 100 + r,
      id: makeUuid('90000000', 100 + r),
      code: `REQ-VN26-${pad(r, 3)}`,
      hospitalId,
      bloodType,
      componentType,
      unitsRequested,
      unitsFulfilled,
      urgency,
      patientName: randomVietnameseName(rand() < 0.5 ? 'MALE' : 'FEMALE'),
      diagnosis: pick(PATIENT_DIAGNOSES),
      neededOffsetHours,
      status,
      reviewedBy: status === 'PENDING' ? null : pick(ALL_INVENTORY_IDS),
    });
  }

  lines.push('-- 6. NATIONWIDE HOSPITAL BLOOD REQUESTS (60 requests across 14 hospitals)');
  lines.push('INSERT INTO blood_requests (id, request_code, hospital_id, blood_type, component_type, units_requested, units_fulfilled, urgency, patient_name, patient_diagnosis, needed_by, status, reviewed_by) VALUES');
  lines.push(
    seedRequests
      .map((rq) => {
        const neededExpr =
          rq.neededOffsetHours < 0
            ? `NOW() - INTERVAL '${Math.abs(rq.neededOffsetHours)} hours'`
            : `NOW() + INTERVAL '${rq.neededOffsetHours} hours'`;
        return `  (${esc(rq.id)}, ${esc(rq.code)}, ${esc(rq.hospitalId)}, ${esc(rq.bloodType)}, ${esc(rq.componentType)}, ${rq.unitsRequested}, ${rq.unitsFulfilled}, ${esc(rq.urgency)}, ${esc(rq.patientName)}, ${esc(rq.diagnosis)}, ${neededExpr}, ${esc(rq.status)}, ${esc(rq.reviewedBy)})`;
      })
      .join(',\n') + '\nON CONFLICT DO NOTHING;\n'
  );

  // Build pool of fulfilled/partially-fulfilled request slots to link ISSUED blood units to!
  interface IssuedSlot {
    requestId: string;
    requestCode: string;
    bloodType: string;
    componentType: 'RED_BLOOD_CELLS' | 'PLASMA' | 'PLATELETS' | 'WHOLE_BLOOD';
  }
  const issuedSlots: IssuedSlot[] = [];
  for (const rq of seedRequests) {
    for (let k = 0; k < rq.unitsFulfilled; k++) {
      issuedSlots.push({
        requestId: rq.id,
        requestCode: rq.code,
        bloodType: rq.bloodType,
        componentType: rq.componentType,
      });
    }
  }

  // 7. Build 12-Month Nationwide Completed Donations (~450 donations from donors 1..300)
  // Map daysAgo -> appropriate campaign from that time period
  function campaignForDaysAgo(daysAgo: number, seed: number): string {
    if (daysAgo <= 30) return ACTIVE_CAMPAIGN_IDS[seed % ACTIVE_CAMPAIGN_IDS.length];
    if (daysAgo <= 64) return makeUuid('40000000', 117); // Oct-Nov
    if (daysAgo <= 105) return makeUuid('40000000', 112); // Sep-Oct Hạ Long
    if (daysAgo <= 170) return makeUuid('40000000', 116); // Jul-Aug ĐBSCL
    if (daysAgo <= 228) return makeUuid('40000000', 115); // May-Jun TP.HCM
    if (daysAgo <= 285) return makeUuid('40000000', 114); // Mar-Apr Miền Trung
    return makeUuid('40000000', 113); // Jan-Feb Hà Nội
  }

  interface DonationEvent {
    seq: number;
    donor: GeneratedDonor;
    campaignId: string;
    doctorId: string;
    daysAgo: number;
    timeSlot: string;
    volumeMl: 250 | 350 | 450;
    isQuarantineOnly: boolean;
    units: {
      unitSeq: number;
      componentType: 'RED_BLOOD_CELLS' | 'PLASMA' | 'PLATELETS' | 'WHOLE_BLOOD';
      volumeMl: number;
      expiryDaysAhead: number;
      storageLocation: string;
      issuedTo?: IssuedSlot;
    }[];
  }

  const TIME_SLOTS = ['07:30-08:30', '08:00-09:00', '09:00-10:00', '10:00-11:00', '14:00-15:00'];
  const donationEvents: DonationEvent[] = [];
  let donSeq = 1001;
  let unitSeq = 1001;
  let issuedIdx = 0;

  // Helper to allocate an issued slot if available
  const takeIssuedSlot = (): IssuedSlot | undefined => {
    if (issuedIdx < issuedSlots.length) {
      return issuedSlots[issuedIdx++];
    }
    return undefined;
  };

  // Pass A: Older historical donations (donors 151..300) across months 1..11 (92 to 345 days ago)
  // Inserted FIRST so chronological order is strictly preserved for triggers!
  for (let i = 151; i <= 300; i++) {
    const donor = donors[i - 1];
    // Evenly distribute across 92..345 days ago so every month Jan-Sep has 25-45 donations!
    const daysAgo = 92 + Math.floor(((i - 151) / 150) * 253);
    const volumeMl: 250 | 350 | 450 = donor.weightKg >= 65 ? 450 : donor.weightKg >= 50 ? 350 : 250;
    const doctorId = ALL_DOCTOR_IDS[donSeq % ALL_DOCTOR_IDS.length];
    const campaignId = campaignForDaysAgo(daysAgo, i);

    const units: DonationEvent['units'] = [];
    // Plasma from historical donation (365-day shelf life -> still AVAILABLE today!)
    units.push({
      unitSeq: unitSeq++,
      componentType: 'PLASMA',
      volumeMl: 200,
      expiryDaysAhead: Math.max(20, 365 - daysAgo),
      storageLocation: pick(STORAGE_BY_COMP.PLASMA),
    });

    // Also attach an ISSUED unit to fulfill historical hospital requests
    const slot = takeIssuedSlot();
    if (slot) {
      units.push({
        unitSeq: unitSeq++,
        componentType: slot.componentType,
        volumeMl: slot.componentType === 'PLATELETS' ? 150 : slot.componentType === 'PLASMA' ? 200 : 250,
        expiryDaysAhead: Math.max(15, 365 - daysAgo),
        storageLocation: pick(STORAGE_BY_COMP[slot.componentType]),
        issuedTo: slot,
      });
    }

    donationEvents.push({
      seq: donSeq++,
      donor,
      campaignId,
      doctorId,
      daysAgo,
      timeSlot: TIME_SLOTS[i % TIME_SLOTS.length],
      volumeMl,
      isQuarantineOnly: false,
      units,
    });
  }

  // Pass B: Second wave — Mid-autumn donations (donors 1..70 who also donated earlier, OR wait:
  // Donors 1..260 haven't donated in the past 84 days yet (donors 151..260 last donated >= 92 days ago!).
  // Let's give donors 1..260 a RECENT donation (1..27 days ago) -> 260 recent donations!
  // Plus let's give donors 1..100 an OLDER donation BEFORE their recent donation? Wait: we must emit OLDER before RECENT!
  // So let's add Pass A2 for donors 1..100 (110..340 days ago) BEFORE Pass B!
  const earlyWave2: DonationEvent[] = [];
  for (let i = 1; i <= 100; i++) {
    const donor = donors[i - 1];
    // Distribute evenly across 95..345 days ago (covers Jan..Sep cleanly!)
    const daysAgo = 95 + Math.floor(((i - 1) / 100) * 250);
    const volumeMl: 250 | 350 | 450 = donor.weightKg >= 65 ? 450 : donor.weightKg >= 50 ? 350 : 250;
    const doctorId = ALL_DOCTOR_IDS[donSeq % ALL_DOCTOR_IDS.length];
    const campaignId = campaignForDaysAgo(daysAgo, i + 7);

    const units: DonationEvent['units'] = [];
    // Plasma (valid 365d -> still AVAILABLE!)
    units.push({
      unitSeq: unitSeq++,
      componentType: 'PLASMA',
      volumeMl: 200,
      expiryDaysAhead: Math.max(20, 365 - daysAgo),
      storageLocation: pick(STORAGE_BY_COMP.PLASMA),
    });

    const slot = takeIssuedSlot();
    if (slot) {
      units.push({
        unitSeq: unitSeq++,
        componentType: slot.componentType,
        volumeMl: slot.componentType === 'PLATELETS' ? 150 : 250,
        expiryDaysAhead: Math.max(15, 365 - daysAgo),
        storageLocation: pick(STORAGE_BY_COMP[slot.componentType]),
        issuedTo: slot,
      });
    }

    earlyWave2.push({
      seq: donSeq++,
      donor,
      campaignId,
      doctorId,
      daysAgo,
      timeSlot: TIME_SLOTS[i % TIME_SLOTS.length],
      volumeMl,
      isQuarantineOnly: false,
      units,
    });
  }
  donationEvents.push(...earlyWave2);

  // Pass C: Recent wave (donors 1..260, 1..60 days ago — covering Oct, Nov, Dec!)
  // Because donors 1..100 & 151..260 last donated >= 92 days ago, wait: if a donor donated 92 days ago and donates again 20 days ago, interval is 72 days (< 84 days -> trigger rejects!).
  // Let's guarantee interval >= 90 days!
  // For any donor who already donated in Pass A / A2 (lastDaysAgo), their second donation must have:
  //   newDaysAgo <= lastDaysAgo - 90!
  // Let's track each donor's previous daysAgo so interval is ALWAYS >= 90 days!
  const prevDaysAgoByDonor = new Map<number, number>();
  for (const ev of donationEvents) {
    prevDaysAgoByDonor.set(ev.donor.idx, ev.daysAgo);
  }

  for (let i = 1; i <= 260; i++) {
    const donor = donors[i - 1];
    const prevDays = prevDaysAgoByDonor.get(i);

    let daysAgo: number;
    // First 44 donors (i = 1..44): recent 1..3 days ago -> QUARANTINE waiting for Medical Staff Lab Test!
    const isQuarantineOnly = i <= 44;
    if (isQuarantineOnly) {
      daysAgo = 1 + (i % 3);
    } else if (i <= 74) {
      // 30 expiring-soon units (Platelets collected 1-2d ago expiring in 2-4d, or RBC collected 36-39d ago expiring in 3-6d)
      daysAgo = i % 2 === 0 ? 1 + (i % 2) : 36 + (i % 4);
    } else if (i <= 210) {
      // 136 recent donations in the last 3..28 days (December + late November)
      daysAgo = 3 + ((i * 7) % 25);
    } else {
      // 50 donations 32..62 days ago (October + November)
      daysAgo = 32 + ((i * 5) % 30);
    }

    // Ensure strict >= 90-day gap from previous donation if donor donated earlier
    if (prevDays !== undefined && prevDays - daysAgo < 90) {
      daysAgo = Math.max(1, prevDays - 92);
    }
    // Skip if still impossible (should never happen since min prevDays is 92 and min daysAgo is 1 -> 91 >= 84)
    if (prevDays !== undefined && prevDays - daysAgo < 86) {
      continue;
    }

    const volumeMl: 250 | 350 | 450 = donor.weightKg >= 65 ? 450 : donor.weightKg >= 50 ? 350 : 250;
    const doctorId = ALL_DOCTOR_IDS[donSeq % ALL_DOCTOR_IDS.length];
    const campaignId = campaignForDaysAgo(daysAgo, i);

    const units: DonationEvent['units'] = [];
    if (isQuarantineOnly) {
      // Waiting for lab test in QUARANTINE
      const comp = i % 3 === 0 ? 'WHOLE_BLOOD' : 'RED_BLOOD_CELLS';
      units.push({
        unitSeq: unitSeq++,
        componentType: comp,
        volumeMl: comp === 'WHOLE_BLOOD' ? volumeMl : 250,
        expiryDaysAhead: comp === 'WHOLE_BLOOD' ? 35 - daysAgo : 42 - daysAgo,
        storageLocation: pick(STORAGE_BY_COMP[comp]),
      });
    } else if (i <= 74 && i % 2 === 0) {
      // Expiring-soon Platelets + RBC
      units.push({
        unitSeq: unitSeq++,
        componentType: 'PLATELETS',
        volumeMl: 150,
        expiryDaysAhead: Math.max(2, 5 - daysAgo),
        storageLocation: pick(STORAGE_BY_COMP.PLATELETS),
      });
      units.push({
        unitSeq: unitSeq++,
        componentType: 'RED_BLOOD_CELLS',
        volumeMl: 250,
        expiryDaysAhead: Math.max(10, 42 - daysAgo),
        storageLocation: pick(STORAGE_BY_COMP.RED_BLOOD_CELLS),
      });
    } else if (daysAgo <= 28) {
      // Fresh blood separation: RBC + Plasma (or Whole Blood)
      if (i % 5 === 0) {
        units.push({
          unitSeq: unitSeq++,
          componentType: 'WHOLE_BLOOD',
          volumeMl,
          expiryDaysAhead: Math.max(5, 35 - daysAgo),
          storageLocation: pick(STORAGE_BY_COMP.WHOLE_BLOOD),
        });
      } else {
        units.push({
          unitSeq: unitSeq++,
          componentType: 'RED_BLOOD_CELLS',
          volumeMl: 250,
          expiryDaysAhead: Math.max(5, 42 - daysAgo),
          storageLocation: pick(STORAGE_BY_COMP.RED_BLOOD_CELLS),
        });
        if (i % 2 === 0) {
          units.push({
            unitSeq: unitSeq++,
            componentType: 'PLASMA',
            volumeMl: 200,
            expiryDaysAhead: 365 - daysAgo,
            storageLocation: pick(STORAGE_BY_COMP.PLASMA),
          });
        }
      }
    } else {
      // 32..62 days ago: RBC expiring soon (if <= 39d) or Plasma (valid 1 year)
      if (daysAgo <= 39) {
        units.push({
          unitSeq: unitSeq++,
          componentType: 'RED_BLOOD_CELLS',
          volumeMl: 250,
          expiryDaysAhead: Math.max(2, 42 - daysAgo),
          storageLocation: pick(STORAGE_BY_COMP.RED_BLOOD_CELLS),
        });
      }
      units.push({
        unitSeq: unitSeq++,
        componentType: 'PLASMA',
        volumeMl: 200,
        expiryDaysAhead: 365 - daysAgo,
        storageLocation: pick(STORAGE_BY_COMP.PLASMA),
      });
    }

    donationEvents.push({
      seq: donSeq++,
      donor,
      campaignId,
      doctorId,
      daysAgo,
      timeSlot: TIME_SLOTS[i % TIME_SLOTS.length],
      volumeMl,
      isQuarantineOnly,
      units,
    });
  }

  // Emit completed donation appointments, screenings, donations, blood_units, lab_tests in chronological chunks!
  // IMPORTANT: Because Pass A/A2 donors also appear in Pass C, we MUST insert Pass A/A2 (appointments -> screenings -> donations)
  // BEFORE inserting Pass C appointments, OR even simpler: insert Wave 1 (daysAgo >= 90) completely first, then Wave 2 (daysAgo < 90)!
  const wave1 = donationEvents.filter((e) => e.daysAgo >= 90);
  const wave2 = donationEvents.filter((e) => e.daysAgo < 90);

  function emitDonationWave(waveLabel: string, events: DonationEvent[]) {
    lines.push(`-- ${waveLabel} (${events.length} donations)`);

    // Appointments (skip existing before BEFORE INSERT eligibility trigger fires!)
    for (let start = 0; start < events.length; start += 100) {
      const chunk = events.slice(start, start + 100);
      lines.push('INSERT INTO appointments (id, donor_id, campaign_id, scheduled_at, time_slot, status, notes)');
      lines.push('SELECT v.id::uuid, v.donor_id::uuid, v.campaign_id::uuid, v.scheduled_at, v.time_slot, v.status::appointment_status, v.notes');
      lines.push('FROM (VALUES');
      lines.push(
        chunk
          .map(
            (e) =>
              `  (${esc(makeUuid('52000000', e.seq))}, ${esc(e.donor.donorId)}, ${esc(e.campaignId)}, NOW() - INTERVAL '${e.daysAgo} days', ${esc(e.timeSlot)}, 'SCHEDULED', ${esc(`Đăng ký hiến máu tại ${e.donor.province}`)})`
          )
          .join(',\n')
      );
      lines.push(') AS v(id, donor_id, campaign_id, scheduled_at, time_slot, status, notes)');
      lines.push('WHERE NOT EXISTS (SELECT 1 FROM appointments a WHERE a.id = v.id::uuid);\n');
    }

    // Health Screenings
    for (let start = 0; start < events.length; start += 100) {
      const chunk = events.slice(start, start + 100);
      lines.push('INSERT INTO health_screenings (id, appointment_id, donor_id, staff_id, weight_kg, height_cm, temperature_c, systolic_bp, diastolic_bp, heart_rate, hemoglobin_g_dl, questionnaire_ok, result, notes, screened_at) VALUES');
      lines.push(
        chunk
          .map((e) => {
            const height = e.donor.gender === 'MALE' ? randInt(165, 182) : randInt(152, 168);
            const temp = (36.3 + (e.seq % 6) * 0.1).toFixed(1);
            const sys = randInt(110, 128);
            const dia = randInt(70, 84);
            const hr = randInt(66, 84);
            const hb = (e.donor.gender === 'MALE' ? randInt(136, 162) / 10 : randInt(124, 146) / 10).toFixed(1);
            return `  (${esc(makeUuid('62000000', e.seq))}, ${esc(makeUuid('52000000', e.seq))}, ${esc(e.donor.donorId)}, ${esc(e.doctorId)}, ${e.donor.weightKg}, ${height}, ${temp}, ${sys}, ${dia}, ${hr}, ${hb}, TRUE, 'PASSED', 'Đạt tiêu chuẩn hiến máu an toàn', NOW() - INTERVAL '${e.daysAgo} days')`;
          })
          .join(',\n') + '\nON CONFLICT DO NOTHING;\n'
      );
    }

    // Donations
    for (let start = 0; start < events.length; start += 100) {
      const chunk = events.slice(start, start + 100);
      lines.push('INSERT INTO donations (id, appointment_id, screening_id, donor_id, campaign_id, collected_by, volume_ml, bag_barcode, donated_at) VALUES');
      lines.push(
        chunk
          .map(
            (e) =>
              `  (${esc(makeUuid('72000000', e.seq))}, ${esc(makeUuid('52000000', e.seq))}, ${esc(makeUuid('62000000', e.seq))}, ${esc(e.donor.donorId)}, ${esc(e.campaignId)}, ${esc(e.doctorId)}, ${e.volumeMl}, ${esc(`LL-VN26-${pad(e.seq, 5)}`)}, NOW() - INTERVAL '${e.daysAgo} days')`
          )
          .join(',\n') + '\nON CONFLICT DO NOTHING;\n'
      );
    }

    // Blood Units
    const allUnits = events.flatMap((e) =>
      e.units.map((u) => ({
        ...u,
        donationId: makeUuid('72000000', e.seq),
        bloodType: u.issuedTo ? u.issuedTo.bloodType : e.donor.bloodType,
        daysAgo: e.daysAgo,
      }))
    );

    for (let start = 0; start < allUnits.length; start += 120) {
      const chunk = allUnits.slice(start, start + 120);
      lines.push('INSERT INTO blood_units (id, unit_code, donation_id, blood_type, component_type, volume_ml, collection_date, expiry_date, storage_location, status, reserved_request_id) VALUES');
      lines.push(
        chunk
          .map((u) => {
            const compChar =
              u.componentType === 'RED_BLOOD_CELLS'
                ? 'R'
                : u.componentType === 'PLASMA'
                  ? 'P'
                  : u.componentType === 'PLATELETS'
                    ? 'T'
                    : 'W';
            // If pre-allocated as ISSUED, insert directly as ISSUED (so lab_test trigger leaves it ISSUED, only releasing QUARANTINE ones!)
            const initialStatus = u.issuedTo ? 'ISSUED' : 'QUARANTINE';
            const reqIdExpr = u.issuedTo ? esc(u.issuedTo.requestId) : 'NULL';
            return `  (${esc(makeUuid('82000000', u.unitSeq))}, ${esc(`BAG-VN26-${pad(u.unitSeq, 5)}-${compChar}`)}, ${esc(u.donationId)}, ${esc(u.bloodType)}, ${esc(u.componentType)}, ${u.volumeMl}, (CURRENT_DATE - INTERVAL '${u.daysAgo} days')::date, (CURRENT_DATE + INTERVAL '${u.expiryDaysAhead} days')::date, ${esc(u.storageLocation)}, ${esc(initialStatus)}, ${reqIdExpr})`;
          })
          .join(',\n') + '\nON CONFLICT DO NOTHING;\n'
      );
    }

    // Lab Tests (for non-quarantine donations -> releases QUARANTINE units to AVAILABLE automatically!)
    const testedEvents = events.filter((e) => !e.isQuarantineOnly);
    for (let start = 0; start < testedEvents.length; start += 100) {
      const chunk = testedEvents.slice(start, start + 100);
      lines.push('INSERT INTO lab_tests (donation_id, tested_by, confirmed_blood_type, hiv_status, hbv_status, hcv_status, syphilis_status, malaria_status, notes, tested_at) VALUES');
      lines.push(
        chunk
          .map(
            (e) =>
              `  (${esc(makeUuid('72000000', e.seq))}, ${esc(e.doctorId)}, ${esc(e.donor.bloodType)}, 'NEGATIVE', 'NEGATIVE', 'NEGATIVE', 'NEGATIVE', 'NEGATIVE', 'Đạt chuẩn xét nghiệm sàng lọc NAT 5 tác nhân', NOW() - INTERVAL '${Math.max(0, e.daysAgo - 1)} days')`
          )
          .join(',\n') + '\nON CONFLICT DO NOTHING;\n'
      );
    }

    // Log ISSUE inventory transactions for pre-issued hospital bags (idempotent)
    const issuedUnits = allUnits.filter((u) => u.issuedTo);
    if (issuedUnits.length > 0) {
      lines.push('INSERT INTO inventory_transactions (blood_unit_id, request_id, transaction_type, performed_by, notes, created_at)');
      lines.push('SELECT v.unit_id::uuid, v.request_id::uuid, \'ISSUE\'::inventory_tx_type, v.performed_by::uuid, v.notes, v.created_at');
      lines.push('FROM (VALUES');
      lines.push(
        issuedUnits
          .map(
            (u) =>
              `  (${esc(makeUuid('82000000', u.unitSeq))}, ${esc(u.issuedTo!.requestId)}, ${esc(pick(ALL_INVENTORY_IDS))}, ${esc(`Xuất kho FEFO cấp phát cho yêu cầu ${u.issuedTo!.requestCode}`)}, NOW() - INTERVAL '${Math.max(1, u.daysAgo - 2)} days')`
          )
          .join(',\n')
      );
      lines.push(') AS v(unit_id, request_id, performed_by, notes, created_at)');
      lines.push(`WHERE NOT EXISTS (SELECT 1 FROM inventory_transactions it WHERE it.blood_unit_id = v.unit_id::uuid AND it.transaction_type = 'ISSUE');\n`);
    }
  }

  emitDonationWave('7A. WAVE 1 HISTORICAL DONATIONS (3–11 MONTHS AGO)', wave1);
  emitDonationWave('7B. WAVE 2 RECENT DONATIONS (PAST 2 MONTHS)', wave2);

  // 8. Active Medical Staff Queue (Donors 301..366 -> 28 SCHEDULED, 22 CHECKED_IN, 16 SCREENING_PASSED)
  lines.push('-- 8. ACTIVE MEDICAL STAFF QUEUE (66 live appointments nationwide: 28 SCHEDULED, 22 CHECKED_IN, 16 SCREENING_PASSED)');
  const queueItems = donors.slice(300, 366).map((d, idx) => {
    const seq = 3001 + idx;
    const status: 'SCHEDULED' | 'CHECKED_IN' | 'SCREENING_PASSED' =
      idx < 28 ? 'SCHEDULED' : idx < 50 ? 'CHECKED_IN' : 'SCREENING_PASSED';
    const campaignId = ACTIVE_CAMPAIGN_IDS[idx % ACTIVE_CAMPAIGN_IDS.length];
    const daysAhead = status === 'SCHEDULED' ? 1 + (idx % 6) : 0;
    return { seq, donor: d, status, campaignId, daysAhead, doctorId: ALL_DOCTOR_IDS[idx % ALL_DOCTOR_IDS.length] };
  });

  lines.push('INSERT INTO appointments (id, donor_id, campaign_id, scheduled_at, time_slot, status, notes)');
  lines.push('SELECT v.id::uuid, v.donor_id::uuid, v.campaign_id::uuid, v.scheduled_at, v.time_slot, v.status::appointment_status, v.notes');
  lines.push('FROM (VALUES');
  lines.push(
    queueItems
      .map(
        (q) =>
          `  (${esc(makeUuid('53000000', q.seq))}, ${esc(q.donor.donorId)}, ${esc(q.campaignId)}, NOW() + INTERVAL '${q.daysAhead} days', ${esc(TIME_SLOTS[q.seq % TIME_SLOTS.length])}, ${esc(q.status)}, ${esc(`Lịch hẹn tại ${q.donor.province}`)})`
      )
      .join(',\n')
  );
  lines.push(') AS v(id, donor_id, campaign_id, scheduled_at, time_slot, status, notes)');
  lines.push('WHERE NOT EXISTS (SELECT 1 FROM appointments a WHERE a.id = v.id::uuid);\n');

  // Screenings for the 16 SCREENING_PASSED queue items (ready for immediate blood collection by Medical Staff!)
  const passedQueue = queueItems.filter((q) => q.status === 'SCREENING_PASSED');
  lines.push('INSERT INTO health_screenings (id, appointment_id, donor_id, staff_id, weight_kg, height_cm, temperature_c, systolic_bp, diastolic_bp, heart_rate, hemoglobin_g_dl, questionnaire_ok, result, notes) VALUES');
  lines.push(
    passedQueue
      .map((q) => {
        const height = q.donor.gender === 'MALE' ? randInt(165, 180) : randInt(154, 167);
        const hb = (q.donor.gender === 'MALE' ? randInt(138, 158) / 10 : randInt(125, 144) / 10).toFixed(1);
        return `  (${esc(makeUuid('63000000', q.seq))}, ${esc(makeUuid('53000000', q.seq))}, ${esc(q.donor.donorId)}, ${esc(q.doctorId)}, ${q.donor.weightKg}, ${height}, 36.6, ${randInt(112, 126)}, ${randInt(72, 82)}, ${randInt(68, 82)}, ${hb}, TRUE, 'PASSED', 'Đã đạt sàng lọc — sẵn sàng vào ghế lấy máu')`;
      })
      .join(',\n') + '\nON CONFLICT DO NOTHING;\n'
  );

  // 9. Enrich demo Donor 1 (Phạm Anh Tuấn) with 3 earlier historical donations (430d, 325d, 225d ago)
  // so Donor Dashboard shows 4 total completed donations while keeping last_donation_date = 125d ago (still eligible!)
  lines.push('-- 9. ENRICH DEMO DONOR 1 (Phạm Anh Tuấn) WITH HISTORICAL DONATIONS (keeps 125d-ago eligibility intact)');
  lines.push(`DO $$
DECLARE
  v_prev_date DATE;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM donations WHERE id = '70000000-0000-0000-0000-000000000091') THEN
    SELECT last_donation_date INTO v_prev_date FROM donor_profiles WHERE id = '${DONOR1_ID}';
    UPDATE donor_profiles SET last_donation_date = NULL WHERE id = '${DONOR1_ID}';

    INSERT INTO appointments (id, donor_id, campaign_id, scheduled_at, time_slot, status, notes) VALUES
      ('50000000-0000-0000-0000-000000000091', '${DONOR1_ID}', '${makeUuid('40000000', 113)}', NOW() - INTERVAL '430 days', '08:00-09:00', 'SCHEDULED', 'Hiến máu tình nguyện năm trước'),
      ('50000000-0000-0000-0000-000000000092', '${DONOR1_ID}', '${makeUuid('40000000', 114)}', NOW() - INTERVAL '325 days', '09:00-10:00', 'SCHEDULED', 'Hiến máu định kỳ quý I'),
      ('50000000-0000-0000-0000-000000000093', '${DONOR1_ID}', '${makeUuid('40000000', 115)}', NOW() - INTERVAL '225 days', '08:00-09:00', 'SCHEDULED', 'Hiến máu định kỳ mùa hè')
    ON CONFLICT DO NOTHING;

    INSERT INTO health_screenings (id, appointment_id, donor_id, staff_id, weight_kg, height_cm, temperature_c, systolic_bp, diastolic_bp, heart_rate, hemoglobin_g_dl, questionnaire_ok, result, notes, screened_at) VALUES
      ('60000000-0000-0000-0000-000000000091', '50000000-0000-0000-0000-000000000091', '${DONOR1_ID}', '${DOCTOR_ID}', 68.0, 172, 36.6, 118, 78, 72, 14.6, TRUE, 'PASSED', 'Sức khỏe ổn định', NOW() - INTERVAL '430 days'),
      ('60000000-0000-0000-0000-000000000092', '50000000-0000-0000-0000-000000000092', '${DONOR1_ID}', '${DOCTOR_ID}', 68.2, 172, 36.5, 120, 80, 74, 14.9, TRUE, 'PASSED', 'Sức khỏe tốt', NOW() - INTERVAL '325 days'),
      ('60000000-0000-0000-0000-000000000093', '50000000-0000-0000-0000-000000000093', '${DONOR1_ID}', '${DOCTOR_ID}', 68.5, 172, 36.6, 119, 79, 73, 15.0, TRUE, 'PASSED', 'Đạt chuẩn hiến 450ml', NOW() - INTERVAL '225 days')
    ON CONFLICT DO NOTHING;

    INSERT INTO donations (id, appointment_id, screening_id, donor_id, campaign_id, collected_by, volume_ml, bag_barcode, donated_at) VALUES
      ('70000000-0000-0000-0000-000000000091', '50000000-0000-0000-0000-000000000091', '60000000-0000-0000-0000-000000000091', '${DONOR1_ID}', '${makeUuid('40000000', 113)}', '${DOCTOR_ID}', 350, 'LL-2025-0901', NOW() - INTERVAL '430 days'),
      ('70000000-0000-0000-0000-000000000092', '50000000-0000-0000-0000-000000000092', '60000000-0000-0000-0000-000000000092', '${DONOR1_ID}', '${makeUuid('40000000', 114)}', '${DOCTOR_ID}', 350, 'LL-2026-0902', NOW() - INTERVAL '325 days'),
      ('70000000-0000-0000-0000-000000000093', '50000000-0000-0000-0000-000000000093', '60000000-0000-0000-0000-000000000093', '${DONOR1_ID}', '${makeUuid('40000000', 115)}', '${DOCTOR_ID}', 450, 'LL-2026-0903', NOW() - INTERVAL '225 days')
    ON CONFLICT DO NOTHING;

    INSERT INTO lab_tests (donation_id, tested_by, confirmed_blood_type, hiv_status, hbv_status, hcv_status, syphilis_status, malaria_status, notes, tested_at) VALUES
      ('70000000-0000-0000-0000-000000000091', '${DOCTOR_ID}', 'O+', 'NEGATIVE', 'NEGATIVE', 'NEGATIVE', 'NEGATIVE', 'NEGATIVE', 'Đạt chuẩn an toàn truyền máu', NOW() - INTERVAL '429 days'),
      ('70000000-0000-0000-0000-000000000092', '${DOCTOR_ID}', 'O+', 'NEGATIVE', 'NEGATIVE', 'NEGATIVE', 'NEGATIVE', 'NEGATIVE', 'Đạt chuẩn an toàn truyền máu', NOW() - INTERVAL '324 days'),
      ('70000000-0000-0000-0000-000000000093', '${DOCTOR_ID}', 'O+', 'NEGATIVE', 'NEGATIVE', 'NEGATIVE', 'NEGATIVE', 'NEGATIVE', 'Đạt chuẩn an toàn truyền máu', NOW() - INTERVAL '224 days')
    ON CONFLICT DO NOTHING;

    UPDATE donor_profiles
    SET last_donation_date = COALESCE(v_prev_date, (SELECT MAX(donated_at)::date FROM donations WHERE donor_id = '${DONOR1_ID}'))
    WHERE id = '${DONOR1_ID}';
  END IF;
END $$;
`);

  // 10. Rich National Audit Logs
  lines.push('-- 10. NATIONAL AUDIT LOGS');
  lines.push(`INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details, created_at)
SELECT v.user_id::uuid, v.action, v.entity_type, v.entity_id, v.details::jsonb, v.created_at
FROM (VALUES
  ('${ADMIN_ID}', 'NATIONAL_SCALE_SEEDED', 'system', 'lifelink-vn-v2', '{"donors_added": ${DONOR_COUNT}, "provinces": ${PROVINCES.length}, "donations_seeded": ${donationEvents.length}, "hospitals": 14, "campaigns": 20}', NOW() - INTERVAL '1 hour'),
  ('${makeUuid('10000000', 209)}', 'BLOOD_UNITS_ISSUED_FEFO', 'blood_requests', 'REQ-VN26-001', '{"region": "Miền Bắc", "allocated": 4}', NOW() - INTERVAL '3 hours'),
  ('${makeUuid('10000000', 210)}', 'BLOOD_UNITS_ISSUED_FEFO', 'blood_requests', 'REQ-VN26-018', '{"region": "Miền Trung", "allocated": 3}', NOW() - INTERVAL '5 hours'),
  ('${makeUuid('10000000', 211)}', 'BLOOD_UNITS_ISSUED_FEFO', 'blood_requests', 'REQ-VN26-003', '{"region": "Miền Nam", "allocated": 5}', NOW() - INTERVAL '7 hours'),
  ('${makeUuid('10000000', 201)}', 'LAB_TEST_SUBMITTED', 'lab_tests', 'NAT-BATCH-HN', '{"batch_size": 32, "region": "Hà Nội"}', NOW() - INTERVAL '9 hours'),
  ('${makeUuid('10000000', 202)}', 'LAB_TEST_SUBMITTED', 'lab_tests', 'NAT-BATCH-DN', '{"batch_size": 24, "region": "Đà Nẵng"}', NOW() - INTERVAL '11 hours'),
  ('${makeUuid('10000000', 204)}', 'LAB_TEST_SUBMITTED', 'lab_tests', 'NAT-BATCH-CT', '{"batch_size": 28, "region": "Cần Thơ"}', NOW() - INTERVAL '14 hours'),
  ('${makeUuid('10000000', 214)}', 'CAMPAIGN_CREATED', 'campaigns', 'hanh-trinh-do-2026', '{"scope": "Toàn quốc", "provinces": 28}', NOW() - INTERVAL '1 day')
) AS v(user_id, action, entity_type, entity_id, details, created_at)
WHERE NOT EXISTS (SELECT 1 FROM audit_logs WHERE action = 'NATIONAL_SCALE_SEEDED');
`);

  return lines.join('\n');
}

const outPath = path.resolve(__dirname, '../../../database/04_seed_vietnam_expansion.sql');
const sql = generateSql();
fs.writeFileSync(outPath, sql, 'utf-8');
console.log(`Generated ${outPath} (${(sql.length / 1024).toFixed(1)} KB)`);
