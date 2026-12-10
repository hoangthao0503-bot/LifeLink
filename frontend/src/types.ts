export type UserRole =
  | 'DONOR'
  | 'MEDICAL_STAFF'
  | 'INVENTORY_STAFF'
  | 'HOSPITAL'
  | 'ADMIN';

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  phone?: string | null;
  role: UserRole;
}

export const ROLE_LABELS: Record<UserRole, string> = {
  DONOR: 'Người hiến máu',
  MEDICAL_STAFF: 'Nhân viên y tế / Bác sĩ',
  INVENTORY_STAFF: 'Quản lý kho máu',
  HOSPITAL: 'Bệnh viện / Đơn vị nhận',
  ADMIN: 'Quản lý / Admin',
};

export const COMPONENT_LABELS: Record<string, string> = {
  WHOLE_BLOOD: 'Máu toàn phần',
  RED_BLOOD_CELLS: 'Khối hồng cầu',
  PLASMA: 'Huyết tương',
  PLATELETS: 'Tiểu cầu',
};

export const STATUS_LABELS: Record<string, string> = {
  SCHEDULED: 'Đã đặt lịch',
  CHECKED_IN: 'Đã check-in',
  SCREENING_PASSED: 'Đạt sàng lọc',
  SCREENING_DEFERRED: 'Tạm hoãn',
  COMPLETED: 'Hoàn thành',
  CANCELLED: 'Đã hủy',
  NO_SHOW: 'Vắng mặt',
  QUARANTINE: 'Chờ xét nghiệm',
  AVAILABLE: 'Sẵn sàng',
  RESERVED: 'Đã giữ chỗ',
  ISSUED: 'Đã cấp phát',
  EXPIRED: 'Hết hạn',
  DISCARDED: 'Đã hủy bỏ',
  PENDING: 'Chờ duyệt',
  APPROVED: 'Đã duyệt',
  PARTIALLY_FULFILLED: 'Cấp một phần',
  FULFILLED: 'Đã cấp đủ',
  REJECTED: 'Từ chối',
  ACTIVE: 'Đang diễn ra',
  UPCOMING: 'Sắp diễn ra',
  ROUTINE: 'Định kỳ',
  URGENT: 'Ưu tiên',
  EMERGENCY: 'Khẩn cấp',
  NEGATIVE: 'Âm tính',
  POSITIVE: 'Dương tính',
  INCONCLUSIVE: 'Chưa kết luận',
};

export function formatDate(value?: string | null): string {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString('vi-VN');
}

export function formatDateTime(value?: string | null): string {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
