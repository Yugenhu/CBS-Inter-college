/* ==========================================================================
   CBS Inter College — Verified School Facts (Single Source of Truth)
   Only facts verified from the existing repository are stored here.
   Do NOT invent affiliations, staff records, results, or official documents.
   ========================================================================== */

export const SCHOOL = Object.freeze({
  name: 'Chandra Bhan Singh Inter College',
  shortName: 'CBS Inter College',
  tagline: 'Study. Grow. Rise.',
  locationShort: 'Itbahra · Gaur · Basti',
  streetAddress: 'Itbahra, Halua Road, Near Railway Crossing, Gaur Block',
  locality: 'Basti',
  region: 'Uttar Pradesh',
  postalCode: '272163',
  country: 'India',
  fullAddress: 'Itbahra, Halua Road, Near Railway Crossing, Gaur Block, Basti, Uttar Pradesh – 272163',
  foundedYear: '2009',
  type: 'Co-educational · Private unaided',
  udise: '09550518726',
  board: 'UP Board curriculum (stated in supplied school profile; CBSE affiliation is not asserted)',
  medium: 'English & Hindi medium instruction',
  classesRange: 'Playway / Nursery through Class XII',
  streams: ['Science', 'Arts'],
  phoneDisplay: '+91 98382 80008',
  phoneHref: 'tel:+919838280008',
  whatsappNumber: '919838280008',
  email: 'sandeepsinghsingh8008@gmail.com',
  emailHref: 'mailto:sandeepsinghsingh8008@gmail.com',
  mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Chandra+Bhan+Singh+Inter+College+Itbahra+Gaur+Basti+272163',
  productionUrl: 'https://cbs-inter-college.eatoniainfotech.workers.dev',
  crestPath: '/assets/cbs-crest.png',
  campusPosterWebp: '/assets/campus-poster.webp',
  campusPosterJpg: '/assets/campus-poster.jpg',
  campusVideoMp4: '/assets/campus-hero.mp4',
  studentPortrait: '/assets/student-portrait.jpg',
  confirmedFacilities: [
    'Classrooms',
    'Electricity',
    'Hand-pump drinking water',
    'Separate sanitation for boys and girls'
  ],
  pendingVerificationFacilities: [
    'Library',
    'Science Laboratories',
    'Computer Education Lab',
    'Sports Ground & Equipment',
    'Student Safety & Fire/Building Certificates'
  ]
});

export function buildWhatsAppAdmissionUrl({ student, klass, phone, parentName = '', session = '', message = '' }) {
  const lines = [
    'Hello CBS Inter College, I would like admission information.',
    `Student: ${student}`,
    `Class: ${klass}`,
    parentName ? `Parent/Guardian: ${parentName}` : '',
    `Parent mobile: ${phone}`,
    session ? `Session: ${session}` : '',
    message ? `Note: ${message}` : '',
    'Please share fees, availability and admission details.'
  ].filter(Boolean);
  return `https://wa.me/${SCHOOL.whatsappNumber}?text=${encodeURIComponent(lines.join('\n'))}`;
}
