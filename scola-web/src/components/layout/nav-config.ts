import {
  AlertCircle,
  BarChart,
  Bell,
  Briefcase,
  Calendar,
  CheckSquare,
  ClipboardList,
  Clock,
  BookOpen,
  CreditCard,
  FileText,
  Heart,
  Inbox,
  LayoutDashboard,
  Megaphone,
  MessageSquare,
  Star,
  TrendingUp,
  UserCheck,
  UserPlus,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import type { Role } from "@/types";

export interface NavLink {
  href: string;
  label: string;
  icon: LucideIcon;
}
export interface NavGroup {
  label?: string;
  links: NavLink[];
}

export const NAV_BY_ROLE: Record<Role, NavGroup[]> = {
  DIRECTOR: [
    { links: [{ href: "/dashboard/director", label: "Overview", icon: LayoutDashboard }] },
    {
      label: "Academic",
      links: [
        { href: "/dashboard/director/students", label: "Students", icon: Users },
        { href: "/dashboard/director/staff", label: "Staff", icon: Briefcase },
        { href: "/dashboard/director/classes", label: "Classes", icon: BookOpen },
      ],
    },
    {
      label: "Finance",
      links: [
        { href: "/dashboard/director/fees", label: "Fee Overview", icon: TrendingUp },
        { href: "/dashboard/director/reports", label: "Reports", icon: FileText },
      ],
    },
  ],
  DOS: [
    { links: [{ href: "/dashboard/dos", label: "Overview", icon: LayoutDashboard }] },
    {
      label: "Academic Setup",
      links: [
        { href: "/dashboard/dos/academic-year", label: "Academic Year", icon: Calendar },
        { href: "/dashboard/dos/classes", label: "Classes & Subjects", icon: BookOpen },
        { href: "/dashboard/dos/timetable", label: "Timetable", icon: Clock },
        { href: "/dashboard/dos/assignments", label: "Teacher Assignments", icon: UserCheck },
      ],
    },
    {
      label: "Monitoring",
      links: [
        { href: "/dashboard/dos/performance", label: "Performance", icon: BarChart },
        { href: "/dashboard/dos/attendance", label: "Attendance Overview", icon: CheckSquare },
      ],
    },
  ],
  BURSAR: [
    { links: [{ href: "/dashboard/bursar", label: "Overview", icon: LayoutDashboard }] },
    {
      label: "Students",
      links: [
        { href: "/dashboard/bursar/students", label: "All Students", icon: Users },
        { href: "/dashboard/bursar/enrollment", label: "Enrollment", icon: UserPlus },
      ],
    },
    {
      label: "Finance",
      links: [
        { href: "/dashboard/bursar/invoices", label: "Invoices", icon: FileText },
        { href: "/dashboard/bursar/payments", label: "Payments", icon: CreditCard },
        { href: "/dashboard/bursar/defaulters", label: "Defaulters", icon: AlertCircle },
      ],
    },
    {
      label: "Reports",
      links: [{ href: "/dashboard/bursar/reports", label: "Financial Reports", icon: TrendingUp }],
    },
  ],
  TEACHER: [
    { links: [{ href: "/dashboard/teacher", label: "Overview", icon: LayoutDashboard }] },
    {
      label: "My Work",
      links: [
        { href: "/dashboard/teacher/classes", label: "My Classes", icon: BookOpen },
        { href: "/dashboard/teacher/timetable", label: "Timetable", icon: Clock },
      ],
    },
    {
      label: "Daily",
      links: [
        { href: "/dashboard/teacher/attendance", label: "Attendance", icon: CheckSquare },
        { href: "/dashboard/teacher/grades", label: "Grades", icon: Star },
      ],
    },
    {
      label: "Reports",
      links: [{ href: "/dashboard/teacher/report-cards", label: "Report Cards", icon: FileText }],
    },
  ],
  SECRETARY: [
    { links: [{ href: "/dashboard/secretary", label: "Overview", icon: LayoutDashboard }] },
    {
      label: "Front desk",
      links: [
        { href: "/dashboard/secretary/visitors", label: "Visitors", icon: ClipboardList },
        { href: "/dashboard/secretary/inquiries", label: "Inquiries", icon: Inbox },
      ],
    },
    {
      label: "Communications",
      links: [
        { href: "/dashboard/secretary/communications", label: "Messages", icon: MessageSquare },
        { href: "/dashboard/secretary/notices", label: "Notices", icon: Megaphone },
      ],
    },
    {
      label: "Records",
      links: [{ href: "/dashboard/secretary/documents", label: "Documents", icon: FileText }],
    },
  ],
  PARENT: [
    { links: [{ href: "/dashboard/parent", label: "Overview", icon: LayoutDashboard }] },
    {
      label: "Family",
      links: [{ href: "/dashboard/parent/children", label: "My children", icon: Heart }],
    },
    {
      label: "School",
      links: [
        { href: "/dashboard/parent/fees", label: "Fees", icon: Wallet },
        { href: "/dashboard/parent/notices", label: "Notices", icon: Bell },
      ],
    },
  ],
  ADMIN: [
    { links: [{ href: "/dashboard/director", label: "Overview", icon: LayoutDashboard }] },
    {
      label: "Manage",
      links: [
        { href: "/dashboard/director/students", label: "Students", icon: Users },
        { href: "/dashboard/director/staff", label: "Staff", icon: Briefcase },
      ],
    },
  ],
};
