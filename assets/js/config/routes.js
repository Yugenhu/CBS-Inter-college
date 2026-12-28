/* ==========================================================================
   CBS Inter College — Centralized Route Configuration & Navigation Groups
   Note: /disclosure remains accessible directly, NOT in primary navigation,
   until official verified documents are supplied by the school.
   ========================================================================== */

export const ROUTES = Object.freeze({
  home: '/',
  about: '/about',
  academics: '/academics',
  campus: '/campus',
  admissions: '/admissions',
  contact: '/contact',
  disclosure: '/disclosure',
  principal: '/principal',
  management: '/management',
  teachers: '/teachers',
  notices: '/notices',
  gallery: '/gallery',
  calendar: '/calendar',
  fees: '/fees',
  documents: '/documents',
  complaints: '/complaints',
  tcVerification: '/tc-verification',
  staffLogin: '/staff-login',
  teacherRegistration: '/teacher-registration',
  forgotPassword: '/forgot-password',
  principalDashboard: '/principal/dashboard',
  adminDashboard: '/admin/dashboard',
  teacherDashboard: '/teacher/dashboard',
  studentDashboard: '/student/dashboard',
  parentDashboard: '/parent/dashboard',
  offline: '/offline'
});

export const NAV_GROUPS = [
  {
    id: 'about',
    label: 'About',
    items: [
      { label: 'Our School', href: '/about', page: 'about' },
      { label: "Principal's Message", href: '/principal', page: 'principal' },
      { label: 'Management & Leadership', href: '/management', page: 'management' },
      { label: 'Teachers Directory', href: '/teachers', page: 'teachers' },
      { label: 'Campus Life & Facilities', href: '/campus', page: 'campus' }
    ]
  },
  {
    id: 'academics',
    label: 'Academics',
    items: [
      { label: 'Programmes & Journey', href: '/academics', page: 'academics' },
      { label: 'Notice Board', href: '/notices', page: 'notices' },
      { label: 'Academic Calendar', href: '/calendar', page: 'calendar' },
      { label: 'Fee Structure', href: '/fees', page: 'fees' },
      { label: 'Digital Document Centre', href: '/documents', page: 'documents' },
      { label: 'Campus Gallery', href: '/gallery', page: 'gallery' }
    ]
  },
  {
    id: 'services',
    label: 'Services',
    items: [
      { label: 'TC Verification', href: '/tc-verification', page: 'tc-verification' },
      { label: 'Grievance & Tracking', href: '/complaints', page: 'complaints' },
      { label: 'Contact Office', href: '/contact', page: 'contact' }
    ]
  },
  {
    id: 'portals',
    label: 'Portals',
    alignRight: true,
    items: [
      { section: 'Authentication' },
      { label: 'Staff Login', href: '/staff-login', page: 'staff-login' },
      { label: 'Teacher Registration', href: '/teacher-registration', page: 'teacher-registration' },
      { separator: true },
      { section: 'Stage A Role Previews' },
      { label: 'Principal Dashboard', href: '/principal/dashboard', page: 'principal-dashboard', pill: 'Preview' },
      { label: 'Admin Dashboard', href: '/admin/dashboard', page: 'admin-dashboard', pill: 'Preview' },
      { label: 'Teacher Dashboard', href: '/teacher/dashboard', page: 'teacher-dashboard', pill: 'Preview' },
      { label: 'Student Portal', href: '/student/dashboard', page: 'student-dashboard', pill: 'Preview' },
      { label: 'Parent Portal', href: '/parent/dashboard', page: 'parent-dashboard', pill: 'Preview' }
    ]
  }
];

export const PORTAL_LINKS = [
  { role: 'principal', label: 'Principal', href: '/principal/dashboard' },
  { role: 'admin', label: 'Admin', href: '/admin/dashboard' },
  { role: 'teacher', label: 'Teacher', href: '/teacher/dashboard' },
  { role: 'student', label: 'Student', href: '/student/dashboard' },
  { role: 'parent', label: 'Parent', href: '/parent/dashboard' }
];
