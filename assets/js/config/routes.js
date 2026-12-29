/* ==========================================================================
   CBS Inter College V3 — Centralized Route Configuration & Navigation
   Retired ERP routes (student/parent/principal portals) are removed cleanly.
   /disclosure remains accessible directly, hidden from public navigation.
   ========================================================================== */

export const ROUTES = Object.freeze({
  home: '/',
  about: '/about',
  principal: '/principal',
  management: '/management',
  teachers: '/teachers',
  academics: '/academics',
  campus: '/campus',
  gallery: '/gallery',
  notices: '/notices',
  calendar: '/calendar',
  fees: '/fees',
  admissions: '/admissions',
  admissionsTrack: '/admissions/track',
  documents: '/documents',
  tcVerification: '/tc-verification',
  complaints: '/complaints',
  contact: '/contact',
  disclosure: '/disclosure',
  staffAccess: '/staff-access',
  adminLogin: '/admin/login',
  adminDashboard: '/admin/dashboard',
  teacherLogin: '/teacher/login',
  teacherDashboard: '/teacher/dashboard',
  teacherRegistration: '/teacher-registration',
  forgotPassword: '/forgot-password',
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
      { label: 'Campus Life', href: '/campus', page: 'campus' },
      { label: 'Photo Gallery', href: '/gallery', page: 'gallery' }
    ]
  },
  {
    id: 'academics',
    label: 'Academics',
    items: [
      { label: 'Academic Programmes', href: '/academics', page: 'academics' },
      { label: 'Notice Board', href: '/notices', page: 'notices' },
      { label: 'Academic Calendar', href: '/calendar', page: 'calendar' },
      { label: 'Fee Structure', href: '/fees', page: 'fees' },
      { label: 'Document Centre', href: '/documents', page: 'documents' }
    ]
  },
  {
    id: 'services',
    label: 'Services',
    items: [
      { label: 'Online Admission Enquiry', href: '/admissions', page: 'admissions' },
      { label: 'Track Admission Enquiry', href: '/admissions/track', page: 'admissions-track' },
      { label: 'TC Verification', href: '/tc-verification', page: 'tc-verification' },
      { label: 'Grievance Portal', href: '/complaints', page: 'complaints' },
      { label: 'Contact Office', href: '/contact', page: 'contact' }
    ]
  },
  {
    id: 'staff',
    label: 'Staff Access',
    alignRight: true,
    items: [
      { label: 'Staff Access Gateway', href: '/staff-access', page: 'staff-access' },
      { separator: true },
      { label: 'Administrator Login', href: '/admin/login', page: 'admin-login' },
      { label: 'Teacher Login', href: '/teacher/login', page: 'teacher-login' },
      { label: 'New Teacher Registration', href: '/teacher-registration', page: 'teacher-registration' }
    ]
  }
];
