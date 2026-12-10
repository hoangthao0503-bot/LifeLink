import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { query, withTransaction } from '../db';
import { authenticate, signToken } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';
import { asyncHandler } from '../utils/asyncHandler';
import { logAudit } from '../utils/audit';

const router = Router();

const registerDonorSchema = z.object({
  role: z.enum(['DONOR', 'HOSPITAL']).default('DONOR'),
  email: z.string().email('Email không hợp lệ'),
  password: z.string().min(6, 'Mật khẩu tối thiểu 6 ký tự'),
  fullName: z.string().min(2, 'Họ tên quá ngắn'),
  phone: z.string().min(9, 'Số điện thoại không hợp lệ'),
  // Donor fields
  nationalId: z.string().min(9).optional(),
  dateOfBirth: z.string().optional(),
  gender: z.enum(['MALE', 'FEMALE', 'OTHER']).optional(),
  bloodType: z
    .enum(['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'UNKNOWN'])
    .default('UNKNOWN'),
  weightKg: z.coerce.number().min(30).max(250).optional(),
  address: z.string().optional(),
  // Hospital fields
  hospitalCode: z.string().min(2).optional(),
  hospitalName: z.string().min(2).optional(),
});

const loginSchema = z.object({
  email: z.string().email('Email không hợp lệ'),
  password: z.string().min(1, 'Vui lòng nhập mật khẩu'),
});

router.post(
  '/register',
  asyncHandler(async (req, res) => {
    const data = registerDonorSchema.parse(req.body);
    const passwordHash = await bcrypt.hash(data.password, 10);

    const created = await withTransaction(async (client) => {
      const existing = await client.query(
        'SELECT id FROM users WHERE LOWER(email) = LOWER($1)',
        [data.email]
      );
      if (existing.rows.length > 0) {
        throw new AppError('Email này đã được đăng ký', 409);
      }

      const userRes = await client.query<{
        id: string;
        email: string;
        full_name: string;
        role: 'DONOR' | 'HOSPITAL';
      }>(
        `INSERT INTO users (email, password_hash, full_name, phone, role)
         VALUES (LOWER($1), $2, $3, $4, $5)
         RETURNING id, email, full_name, role`,
        [data.email, passwordHash, data.fullName, data.phone, data.role]
      );
      const user = userRes.rows[0];

      if (data.role === 'DONOR') {
        if (!data.nationalId || !data.dateOfBirth || !data.gender) {
          throw new AppError(
            'Người hiến máu cần cung cấp CCCD, ngày sinh và giới tính',
            400
          );
        }
        await client.query(
          `INSERT INTO donor_profiles
            (user_id, national_id, date_of_birth, gender, blood_type, weight_kg, address)
           VALUES ($1, $2, $3, $4, $5, $6, $7)`,
          [
            user.id,
            data.nationalId,
            data.dateOfBirth,
            data.gender,
            data.bloodType,
            data.weightKg ?? null,
            data.address ?? null,
          ]
        );
      } else {
        if (!data.hospitalCode || !data.hospitalName || !data.address) {
          throw new AppError(
            'Bệnh viện cần cung cấp mã bệnh viện, tên bệnh viện và địa chỉ',
            400
          );
        }
        await client.query(
          `INSERT INTO hospitals
            (user_id, hospital_code, hospital_name, address, contact_person, contact_phone)
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [
            user.id,
            data.hospitalCode,
            data.hospitalName,
            data.address,
            data.fullName,
            data.phone,
          ]
        );
      }

      await logAudit(
        {
          userId: user.id,
          action: 'USER_REGISTERED',
          entityType: 'users',
          entityId: user.id,
          details: { role: user.role, email: user.email },
        },
        client
      );

      return user;
    });

    const token = signToken({
      id: created.id,
      email: created.email,
      role: created.role,
      fullName: created.full_name,
    });

    res.status(201).json({
      token,
      user: {
        id: created.id,
        email: created.email,
        fullName: created.full_name,
        role: created.role,
      },
    });
  })
);

router.post(
  '/login',
  asyncHandler(async (req, res) => {
    const { email, password } = loginSchema.parse(req.body);
    const result = await query<{
      id: string;
      email: string;
      password_hash: string;
      full_name: string;
      phone: string | null;
      role: 'DONOR' | 'MEDICAL_STAFF' | 'INVENTORY_STAFF' | 'HOSPITAL' | 'ADMIN';
      is_active: boolean;
    }>(
      `SELECT id, email, password_hash, full_name, phone, role, is_active
       FROM users
       WHERE LOWER(email) = LOWER($1)`,
      [email]
    );

    const user = result.rows[0];
    if (!user) {
      throw new AppError('Email hoặc mật khẩu không chính xác', 401);
    }
    if (!user.is_active) {
      throw new AppError('Tài khoản đã bị khóa, vui lòng liên hệ quản trị viên', 403);
    }

    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) {
      throw new AppError('Email hoặc mật khẩu không chính xác', 401);
    }

    const token = signToken({
      id: user.id,
      email: user.email,
      role: user.role,
      fullName: user.full_name,
    });

    res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        fullName: user.full_name,
        phone: user.phone,
        role: user.role,
      },
    });
  })
);

router.get(
  '/me',
  authenticate,
  asyncHandler(async (req, res) => {
    const userRes = await query<{
      id: string;
      email: string;
      full_name: string;
      phone: string | null;
      role: string;
      is_active: boolean;
      created_at: string;
    }>(
      `SELECT id, email, full_name, phone, role, is_active, created_at
       FROM users WHERE id = $1`,
      [req.user!.id]
    );
    const user = userRes.rows[0];
    if (!user) {
      throw new AppError('Không tìm thấy tài khoản', 404);
    }

    let profile: Record<string, unknown> | null = null;
    if (user.role === 'DONOR') {
      const p = await query(
        `SELECT dp.*, ve.next_eligible_date, ve.is_eligible_now
         FROM donor_profiles dp
         JOIN v_donor_eligibility ve ON ve.donor_id = dp.id
         WHERE dp.user_id = $1`,
        [user.id]
      );
      profile = p.rows[0] ?? null;
    } else if (user.role === 'HOSPITAL') {
      const p = await query(`SELECT * FROM hospitals WHERE user_id = $1`, [user.id]);
      profile = p.rows[0] ?? null;
    } else {
      const p = await query(`SELECT * FROM staff_profiles WHERE user_id = $1`, [user.id]);
      profile = p.rows[0] ?? null;
    }

    res.json({
      user: {
        id: user.id,
        email: user.email,
        fullName: user.full_name,
        phone: user.phone,
        role: user.role,
        isActive: user.is_active,
        createdAt: user.created_at,
      },
      profile,
    });
  })
);

router.put(
  '/profile',
  authenticate,
  asyncHandler(async (req, res) => {
    const schema = z.object({
      fullName: z.string().min(2).optional(),
      phone: z.string().min(9).optional(),
      address: z.string().optional(),
      weightKg: z.coerce.number().min(30).max(250).optional(),
      emergencyContactName: z.string().optional(),
      emergencyContactPhone: z.string().optional(),
      medicalHistoryNotes: z.string().optional(),
    });
    const data = schema.parse(req.body);

    await withTransaction(async (client) => {
      if (data.fullName || data.phone) {
        await client.query(
          `UPDATE users
           SET full_name = COALESCE($1, full_name),
               phone = COALESCE($2, phone)
           WHERE id = $3`,
          [data.fullName ?? null, data.phone ?? null, req.user!.id]
        );
      }
      if (req.user!.role === 'DONOR') {
        await client.query(
          `UPDATE donor_profiles
           SET address = COALESCE($1, address),
               weight_kg = COALESCE($2, weight_kg),
               emergency_contact_name = COALESCE($3, emergency_contact_name),
               emergency_contact_phone = COALESCE($4, emergency_contact_phone),
               medical_history_notes = COALESCE($5, medical_history_notes)
           WHERE user_id = $6`,
          [
            data.address ?? null,
            data.weightKg ?? null,
            data.emergencyContactName ?? null,
            data.emergencyContactPhone ?? null,
            data.medicalHistoryNotes ?? null,
            req.user!.id,
          ]
        );
      }
    });

    res.json({ message: 'Cập nhật hồ sơ thành công' });
  })
);

export default router;
