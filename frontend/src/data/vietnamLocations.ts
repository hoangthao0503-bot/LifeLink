export type VietnamRegion = 'NORTH' | 'CENTRAL' | 'SOUTH';

export interface VietnamProvinceOption {
  name: string;
  region: VietnamRegion;
  aliases?: string[];
}

export const VIETNAM_REGION_LABELS: Record<VietnamRegion, { vi: string; en: string }> = {
  NORTH: { vi: 'Miền Bắc', en: 'Northern Vietnam' },
  CENTRAL: { vi: 'Miền Trung & Tây Nguyên', en: 'Central & Highlands' },
  SOUTH: { vi: 'Miền Nam & ĐBSCL', en: 'Southern & Mekong Delta' },
};

export const VIETNAM_PROVINCES: VietnamProvinceOption[] = [
  // Miền Bắc
  { name: 'Hà Nội', region: 'NORTH', aliases: ['HN', 'Ha Noi'] },
  { name: 'Hải Phòng', region: 'NORTH', aliases: ['Hai Phong'] },
  { name: 'Quảng Ninh', region: 'NORTH', aliases: ['Hạ Long', 'Quang Ninh'] },
  { name: 'Bắc Ninh', region: 'NORTH', aliases: ['Bac Ninh'] },
  { name: 'Thái Nguyên', region: 'NORTH', aliases: ['Thai Nguyen'] },
  { name: 'Nam Định', region: 'NORTH', aliases: ['Nam Dinh'] },
  { name: 'Hải Dương', region: 'NORTH', aliases: ['Hai Duong'] },
  { name: 'Hưng Yên', region: 'NORTH', aliases: ['Hung Yen'] },
  { name: 'Vĩnh Phúc', region: 'NORTH', aliases: ['Vinh Phuc'] },
  { name: 'Lào Cai', region: 'NORTH', aliases: ['Lao Cai'] },

  // Miền Trung & Tây Nguyên
  { name: 'Đà Nẵng', region: 'CENTRAL', aliases: ['Da Nang'] },
  { name: 'Thừa Thiên Huế', region: 'CENTRAL', aliases: ['Huế', 'Hue'] },
  { name: 'Thanh Hóa', region: 'CENTRAL', aliases: ['Thanh Hoa'] },
  { name: 'Nghệ An', region: 'CENTRAL', aliases: ['TP. Vinh', 'Nghe An'] },
  { name: 'Quảng Nam', region: 'CENTRAL', aliases: ['Quang Nam'] },
  { name: 'Khánh Hòa', region: 'CENTRAL', aliases: ['Nha Trang', 'Khanh Hoa'] },
  { name: 'Bình Định', region: 'CENTRAL', aliases: ['Quy Nhơn', 'Binh Dinh'] },
  { name: 'Đắk Lắk', region: 'CENTRAL', aliases: ['Buôn Ma Thuột', 'Dak Lak'] },
  { name: 'Lâm Đồng', region: 'CENTRAL', aliases: ['Đà Lạt', 'Lam Dong'] },
  { name: 'Gia Lai', region: 'CENTRAL', aliases: ['Pleiku', 'Gia Lai'] },

  // Miền Nam & ĐBSCL
  { name: 'TP.HCM', region: 'SOUTH', aliases: ['Hồ Chí Minh', 'TPHCM', 'HCM', 'Ho Chi Minh'] },
  { name: 'Đồng Nai', region: 'SOUTH', aliases: ['Biên Hòa', 'Dong Nai'] },
  { name: 'Bình Dương', region: 'SOUTH', aliases: ['Thủ Dầu Một', 'Binh Duong'] },
  { name: 'Bà Rịa - Vũng Tàu', region: 'SOUTH', aliases: ['Vũng Tàu', 'Ba Ria'] },
  { name: 'Cần Thơ', region: 'SOUTH', aliases: ['Can Tho'] },
  { name: 'An Giang', region: 'SOUTH', aliases: ['Long Xuyên', 'An Giang'] },
  { name: 'Kiên Giang', region: 'SOUTH', aliases: ['Rạch Giá', 'Phú Quốc', 'Kien Giang'] },
  { name: 'Long An', region: 'SOUTH', aliases: ['Tân An', 'Long An'] },
];

export function detectProvinceFromAddress(address?: string | null): VietnamProvinceOption {
  const text = (address || '').toLowerCase();
  for (const p of VIETNAM_PROVINCES) {
    if (text.includes(p.name.toLowerCase())) return p;
    if (p.aliases?.some((a) => text.includes(a.toLowerCase()))) return p;
  }
  return { name: 'Toàn quốc', region: 'SOUTH' };
}
