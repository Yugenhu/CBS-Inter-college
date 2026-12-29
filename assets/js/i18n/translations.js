/* ==========================================================================
   CBS Inter College V4 — Lightweight English / Hindi Translations
   Persists language choice in localStorage ('cbs-lang') & sets <html lang>.
   ========================================================================== */

export const TRANSLATIONS = {
  en: {
    'nav.home': 'Home',
    'nav.about': 'About',
    'nav.academics': 'Academics',
    'nav.services': 'Services',
    'nav.staff': 'Staff Access',
    'nav.cta': 'Admissions',
    'nav.school': 'Our School',
    'nav.principal': "Principal's Message",
    'nav.management': 'Management & Leadership',
    'nav.teachers': 'Teachers Directory',
    'nav.campus': 'Campus Life',
    'nav.gallery': 'Photo Gallery',
    'nav.programmes': 'Academic Programmes',
    'nav.notices': 'Notice Board',
    'nav.calendar': 'Academic Calendar',
    'nav.fees': 'Fee Structure',
    'nav.documents': 'Document Centre',
    'nav.admissions': 'Online Admission Enquiry',
    'nav.admissionsTrack': 'Track Admission Enquiry',
    'nav.tc': 'TC Verification',
    'nav.complaints': 'Grievance Portal',
    'nav.contact': 'Contact Office',
    'nav.staffGateway': 'Staff Access Gateway',
    'nav.adminLogin': 'Administrator Login',
    'nav.teacherLogin': 'Teacher Login',
    'nav.teacherReg': 'New Teacher Registration',
    'footer.explore': 'Explore',
    'footer.services': 'School Services',
    'footer.contact': 'Contact & Staff',
    'footer.privacy': 'Privacy Policy',
    'lang.toggle': 'हिन्दी',
    'lang.aria': 'Switch language to Hindi'
  },
  hi: {
    'nav.home': 'मुख्य पृष्ठ',
    'nav.about': 'विद्यालय',
    'nav.academics': 'शैक्षणिक',
    'nav.services': 'सेवाएँ',
    'nav.staff': 'स्टाफ प्रवेश',
    'nav.cta': 'प्रवेश',
    'nav.school': 'हमारा विद्यालय',
    'nav.principal': 'प्रधानाचार्य का संदेश',
    'nav.management': 'प्रबंधन एवं नेतृत्व',
    'nav.teachers': 'शिक्षक निर्देशिका',
    'nav.campus': 'परिसर जीवन',
    'nav.gallery': 'फोटो गैलरी',
    'nav.programmes': 'शैक्षणिक कार्यक्रम',
    'nav.notices': 'सूचना पट्ट',
    'nav.calendar': 'शैक्षणिक कैलेंडर',
    'nav.fees': 'शुल्क संरचना',
    'nav.documents': 'दस्तावेज़ केंद्र',
    'nav.admissions': 'ऑनलाइन प्रवेश पूछताछ',
    'nav.admissionsTrack': 'प्रवेश स्थिति देखें',
    'nav.tc': 'टीसी सत्यापन',
    'nav.complaints': 'शिकायत निवारण',
    'nav.contact': 'संपर्क कार्यालय',
    'nav.staffGateway': 'स्टाफ प्रवेश द्वार',
    'nav.adminLogin': 'प्रशासक लॉगिन',
    'nav.teacherLogin': 'शिक्षक लॉगिन',
    'nav.teacherReg': 'नया शिक्षक पंजीकरण',
    'footer.explore': 'जानकारी',
    'footer.services': 'विद्यालय सेवाएँ',
    'footer.contact': 'संपर्क एवं स्टाफ',
    'footer.privacy': 'गोपनीयता नीति',
    'lang.toggle': 'EN',
    'lang.aria': 'Switch language to English'
  }
};

export function getLang() {
  try {
    return localStorage.getItem('cbs-lang') === 'hi' ? 'hi' : 'en';
  } catch {
    return 'en';
  }
}

export function setLang(lang) {
  const next = lang === 'hi' ? 'hi' : 'en';
  try { localStorage.setItem('cbs-lang', next); } catch { /* ignore */ }
  document.documentElement.lang = next;
  applyTranslations(next);
  document.dispatchEvent(new CustomEvent('cbs:langchange', { detail: { lang: next } }));
  return next;
}

export function t(key, lang = getLang()) {
  return TRANSLATIONS[lang]?.[key] || TRANSLATIONS.en[key] || key;
}

export function applyTranslations(lang = getLang()) {
  document.documentElement.lang = lang;
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    const val = TRANSLATIONS[lang]?.[key] || TRANSLATIONS.en[key];
    if (val) el.textContent = val;
  });
  document.querySelectorAll('[data-i18n-btn]').forEach((btn) => {
    btn.textContent = t('lang.toggle', lang);
    btn.setAttribute('aria-label', t('lang.aria', lang));
  });
}
