export type Role = "DIRECTOR" | "DOS" | "BURSAR" | "TEACHER" | "SECRETARY" | "ADMIN" | "PARENT";

export interface ChildSummary {
  id: string;
  first_name: string;
  last_name: string;
  reg_number: string;
  class_id: string;
  class_name: string | null;
  relationship: GuardianRelationship;
}
export type Theme = "LIGHT" | "DARK" | "ONYX" | "SYSTEM";
export type Gender = "M" | "F";
export type AttendanceStatus = "PRESENT" | "ABSENT" | "LATE" | "EXCUSED";
export type GradeType = "CAT1" | "CAT2" | "EXAM" | "FINAL";
export type InvoiceStatus = "PENDING" | "PARTIAL" | "PAID" | "OVERDUE";
export type PaymentMethod = "CASH" | "MOMO" | "BANK_TRANSFER";
export type GuardianRelationship = "FATHER" | "MOTHER" | "GUARDIAN";

export interface UserPreference {
  id: string;
  staff_id: string;
  theme: Theme;
  language: string;
  email_notifications: boolean;
  sms_notifications: boolean;
}

export interface CurrentUser {
  id: string;
  email: string | null;
  first_name: string;
  last_name: string;
  role: Role;
  school_id: string | null;
  avatar_url: string | null;
  preferences: UserPreference | null;
  /** Only populated for PARENT sessions. */
  children?: ChildSummary[] | null;
}

export interface TokenPair {
  access_token: string;
  refresh_token: string;
  token_type: string;
  user: CurrentUser;
}

export interface Page<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  pages: number;
}

export interface School {
  id: string;
  name: string;
  location?: string | null;
  logo_url?: string | null;
  phone?: string | null;
  email?: string | null;
  address?: string | null;
  is_active: boolean;
}

export interface Student {
  id: string;
  class_id: string;
  first_name: string;
  last_name: string;
  reg_number: string;
  date_of_birth?: string | null;
  gender: Gender;
  photo_url?: string | null;
  is_active: boolean;
  enrollment_date: string;
}

export interface Staff {
  id: string;
  school_id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone?: string | null;
  role: Role;
  is_active: boolean;
  avatar_url?: string | null;
}

export interface SchoolClass {
  id: string;
  year_id: string;
  name: string;
  level: number;
  capacity: number;
}

export interface Subject {
  id: string;
  class_id: string;
  name: string;
  code: string;
  is_active: boolean;
}

export interface Invoice {
  id: string;
  student_id: string;
  term_id: string;
  amount: string;
  paid_amount: string;
  status: InvoiceStatus;
  due_date: string;
  notes?: string | null;
}

export interface Payment {
  id: string;
  invoice_id: string;
  amount: string;
  method: PaymentMethod;
  reference_number?: string | null;
  recorded_by?: string | null;
  paid_at: string;
  notes?: string | null;
}

export interface ApiError {
  detail: string;
  code: string;
}
