/* ==========================================================================
   CBS Inter College — Stage A Fictional Sample / Preview Data
   ALL RECORDS HERE ARE EXPLICITLY FICTIONAL DEMONSTRATION DATA.
   Do NOT treat any person, fee, result, TC, notice, or complaint below as real.
   ========================================================================== */

export const MOCK_NOTICE_FLAG = 'SAMPLE PREVIEW DATA — FICTIONAL ONLY';

export const SAMPLE_SESSIONS = ['2026–27', '2025–26'];

export const SAMPLE_CLASSES = [
  'Playway / Nursery', 'Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5',
  'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10',
  'Class 11 (Science)', 'Class 11 (Arts)', 'Class 12 (Science)', 'Class 12 (Arts)'
];

export const SAMPLE_SECTIONS = ['A', 'B'];

export const SAMPLE_SUBJECTS = [
  'Hindi', 'English', 'Mathematics', 'Science', 'Social Science',
  'Physics', 'Chemistry', 'Biology', 'History', 'Geography', 'Civics', 'Computer Basics'
];

export const SAMPLE_STUDENTS = [
  { id: 'STU-D01', roll: 1, name: 'Aarav Verma [Sample]', class: 'Class 10', section: 'A', guardian: 'Rakesh Verma', phone: '90000 00001', attendancePct: 94, feeStatus: 'Paid', status: 'Active' },
  { id: 'STU-D02', roll: 2, name: 'Ananya Mishra [Sample]', class: 'Class 10', section: 'A', guardian: 'Suresh Mishra', phone: '90000 00002', attendancePct: 96, feeStatus: 'Paid', status: 'Active' },
  { id: 'STU-D03', roll: 3, name: 'Rohan Yadav [Sample]', class: 'Class 10', section: 'A', guardian: 'Manoj Yadav', phone: '90000 00003', attendancePct: 86, feeStatus: 'Pending', status: 'Active' },
  { id: 'STU-D04', roll: 4, name: 'Kavya Tiwari [Sample]', class: 'Class 10', section: 'A', guardian: 'Dinesh Tiwari', phone: '90000 00004', attendancePct: 91, feeStatus: 'Paid', status: 'Active' },
  { id: 'STU-D05', roll: 5, name: 'Aditya Singh [Sample]', class: 'Class 10', section: 'A', guardian: 'Vikram Singh', phone: '90000 00005', attendancePct: 79, feeStatus: 'Overdue', status: 'Active' },
  { id: 'STU-D06', roll: 6, name: 'Priya Pandey [Sample]', class: 'Class 10', section: 'A', guardian: 'Ashok Pandey', phone: '90000 00006', attendancePct: 92, feeStatus: 'Paid', status: 'Active' },
  { id: 'STU-D07', roll: 7, name: 'Nikhil Gupta [Sample]', class: 'Class 10', section: 'A', guardian: 'Santosh Gupta', phone: '90000 00007', attendancePct: 88, feeStatus: 'Pending', status: 'Active' },
  { id: 'STU-D08', roll: 8, name: 'Shruti Dubey [Sample]', class: 'Class 10', section: 'A', guardian: 'Prakash Dubey', phone: '90000 00008', attendancePct: 95, feeStatus: 'Paid', status: 'Active' },
  { id: 'STU-D09', roll: 9, name: 'Harsh Patel [Sample]', class: 'Class 11 (Science)', section: 'A', guardian: 'Kishore Patel', phone: '90000 00009', attendancePct: 90, feeStatus: 'Paid', status: 'Active' },
  { id: 'STU-D10', roll: 10, name: 'Meera Shukla [Sample]', class: 'Class 12 (Arts)', section: 'A', guardian: 'Ajay Shukla', phone: '90000 00010', attendancePct: 93, feeStatus: 'Paid', status: 'Active' }
];

export const SAMPLE_TEACHERS = [
  { id: 'TCH-D01', name: 'Faculty Demo A [Sample]', role: 'Senior Lecturer', dept: 'Science', subjects: ['Physics', 'Mathematics'], qualification: 'M.Sc., B.Ed.', classes: 'XI–XII Science', attendance: 'Present', status: 'Active' },
  { id: 'TCH-D02', name: 'Faculty Demo B [Sample]', role: 'Assistant Teacher', dept: 'Languages', subjects: ['Hindi', 'English'], qualification: 'M.A., B.Ed.', classes: 'IX–X', attendance: 'Present', status: 'Active' },
  { id: 'TCH-D03', name: 'Faculty Demo C [Sample]', role: 'Lecturer', dept: 'Humanities', subjects: ['History', 'Civics'], qualification: 'M.A., B.Ed.', classes: 'XI–XII Arts', attendance: 'Leave', status: 'Active' },
  { id: 'TCH-D04', name: 'Faculty Demo D [Sample]', role: 'Assistant Teacher', dept: 'Primary', subjects: ['Mathematics', 'Science'], qualification: 'B.Sc., D.El.Ed.', classes: 'I–V', attendance: 'Present', status: 'Active' },
  { id: 'TCH-D05', name: 'Faculty Demo E [Sample]', role: 'Lab Demonstrator', dept: 'Science', subjects: ['Chemistry', 'Biology'], qualification: 'M.Sc.', classes: 'XI–XII Science', attendance: 'Present', status: 'Active' }
];

export const SAMPLE_PARENTS = [
  { id: 'PAR-D01', name: 'Rakesh Verma [Sample]', phone: '90000 00001', linkedStudents: ['Aarav Verma [Sample] (Class 10-A)'], status: 'Active' },
  { id: 'PAR-D02', name: 'Suresh Mishra [Sample]', phone: '90000 00002', linkedStudents: ['Ananya Mishra [Sample] (Class 10-A)'], status: 'Active' },
  { id: 'PAR-D03', name: 'Manoj Yadav [Sample]', phone: '90000 00003', linkedStudents: ['Rohan Yadav [Sample] (Class 10-A)'], status: 'Active' }
];

export const SAMPLE_TEACHER_APPROVALS = [
  { id: 'APP-D01', applicant: 'Applicant Demo 1 [Sample]', qualification: 'M.Sc. Physics, B.Ed.', subjects: 'Physics, Maths', appliedOn: '2026-12-20', status: 'Pending' },
  { id: 'APP-D02', applicant: 'Applicant Demo 2 [Sample]', qualification: 'M.A. Hindi, B.Ed.', subjects: 'Hindi, Sanskrit', appliedOn: '2026-12-22', status: 'Pending' }
];

export const SAMPLE_NOTICES = [
  {
    id: 'NTC-PRV-01',
    title: '[Demo] Admissions Open Enquiry for Session 2026–27',
    date: '2026-12-26',
    category: 'Admissions',
    pinned: true,
    important: true,
    archived: false,
    summary: 'Demo announcement: Enquiries open for Playway through Class XII (Science & Arts). Confirm seat availability with the school office.',
    body: 'This is a DEMO notice placed for website preview only. Contact the school office on +91 98382 80008 for authentic admission dates, forms, and fee confirmation.',
    hasPdf: true,
    pdfName: 'demo-admission-guide.pdf (sample slot)'
  },
  {
    id: 'NTC-PRV-02',
    title: '[Demo] Pre-Board Examination Schedule Released',
    date: '2026-12-20',
    category: 'Examinations',
    pinned: true,
    important: false,
    archived: false,
    summary: 'Demo preview of how UP Board High School & Intermediate pre-board timetables and instructions are published.',
    body: 'Demo notice: Students of Classes X and XII are advised to check subject-wise revision slots and laboratory practical instructions.',
    hasPdf: true,
    pdfName: 'demo-preboard-timetable.pdf (sample slot)'
  },
  {
    id: 'NTC-PRV-03',
    title: '[Demo] Winter Vacation & School Reopening Notice',
    date: '2026-12-15',
    category: 'Holidays',
    pinned: false,
    important: false,
    archived: false,
    summary: 'Demo holiday notice card illustrating holiday dates and parent communication layout.',
    body: 'Official school holiday circulars are approved solely by the CBS Inter College Principal and office.',
    hasPdf: false,
    pdfName: ''
  },
  {
    id: 'NTC-PRV-04',
    title: '[Demo] Parent–Teacher Interaction & Progress Review',
    date: '2026-12-11',
    category: 'General',
    pinned: false,
    important: false,
    archived: false,
    summary: 'Demo notice showing PTM timing, venue and academic review instructions.',
    body: 'Parents and guardians can preview how meeting invitations and reminders will appear once Stage B CMS is live.',
    hasPdf: false,
    pdfName: ''
  },
  {
    id: 'NTC-PRV-05',
    title: '[Demo] Cyber Safety & Student Awareness Workshop',
    date: '2026-12-04',
    category: 'General',
    pinned: false,
    important: false,
    archived: false,
    summary: 'Illustrative circular highlighting student safety, health and cyber awareness sessions.',
    body: 'Chandra Bhan Singh Inter College emphasizes awareness activities alongside classroom instruction.',
    hasPdf: false,
    pdfName: ''
  },
  {
    id: 'NTC-PRV-06',
    title: '[Demo] Archived Summer Orientation Circular',
    date: '2026-07-02',
    category: 'Admissions',
    pinned: false,
    important: false,
    archived: true,
    summary: 'Example archived item visible when viewing past announcements.',
    body: 'Archived circulars remain searchable for reference once Stage B is connected.',
    hasPdf: false,
    pdfName: ''
  }
];

export const SAMPLE_CALENDAR_EVENTS = [
  { id: 'EV-01', date: '2026-12-03', title: '[Demo] Morning Safety Assembly', category: 'event', desc: 'Demo preview: health and cyber-safety awareness assembly.' },
  { id: 'EV-02', date: '2026-12-05', title: '[Demo] Unit Test Review', category: 'exam', desc: 'Demo preview: internal assessment feedback session.' },
  { id: 'EV-03', date: '2026-12-12', title: '[Demo] Parent-Teacher Meet', category: 'meeting', desc: 'Demo preview: quarterly guardian interaction day.' },
  { id: 'EV-04', date: '2026-12-19', title: '[Demo] Cultural Programme', category: 'event', desc: 'Demo preview: student cultural performances & awards.' },
  { id: 'EV-05', date: '2026-12-25', title: '[Demo] Winter Holiday', category: 'holiday', desc: 'Demo preview: holiday indicator styling.' },
  { id: 'EV-06', date: '2026-12-28', title: '[Demo] Sports Practice Day', category: 'event', desc: 'Demo preview: annual sports preparation slot.' },
  { id: 'EV-07', date: '2027-01-12', title: '[Demo] Youth Day Observance', category: 'event', desc: 'Illustrative calendar preview item.' },
  { id: 'EV-08', date: '2027-01-18', title: '[Demo] Pre-Board Exams Begin', category: 'exam', desc: 'Illustrative examination schedule preview.' },
  { id: 'EV-09', date: '2027-01-26', title: '[Demo] Republic Day', category: 'holiday', desc: 'National observance placeholder.' },
  { id: 'EV-10', date: '2027-02-06', title: '[Demo] Science Exhibition', category: 'event', desc: 'Illustrative student project showcase.' },
  { id: 'EV-11', date: '2027-02-15', title: '[Demo] Practical Exam Week', category: 'exam', desc: 'Illustrative Class XII practical preview.' },
  { id: 'EV-12', date: '2027-03-20', title: '[Demo] Annual Result Preview', category: 'meeting', desc: 'Illustrative session wrap-up & PTM.' },
  { id: 'EV-13', date: '2026-11-14', title: "[Demo] Children's Day", category: 'event', desc: 'Illustrative school event preview.' }
];

export const SAMPLE_TC_RECORDS = [
  {
    tcNumber: 'CBS-SAMPLE-2026-001',
    status: 'Valid',
    studentName: 'Demo Student Name [SAMPLE ONLY]',
    fatherName: 'Demo Guardian Name [SAMPLE ONLY]',
    classLastStudied: 'Class X (Preview)',
    admissionNo: 'ADM-DEMO-001',
    issueDate: '2026-05-15',
    session: '2025–26',
    remarks: 'Fictional demonstration record created strictly for Stage A UI verification. NOT an official Transfer Certificate.'
  },
  {
    tcNumber: 'CBS-SAMPLE-REVOKED-002',
    status: 'Invalid',
    studentName: 'Demo Cancelled Record [SAMPLE ONLY]',
    fatherName: '—',
    classLastStudied: '—',
    admissionNo: '—',
    issueDate: '2026-04-02',
    session: '2025–26',
    remarks: 'Demonstration of a revoked/invalid certificate verification state.'
  }
];

export const SAMPLE_ADMISSIONS = [
  { id: 'ENQ-D01', student: 'Vihaan Sharma [Sample]', parent: 'Pankaj Sharma', phone: '90000 11101', class: 'Class 6', session: '2026–27', date: '2026-12-26', status: 'New' },
  { id: 'ENQ-D02', student: 'Diya Patel [Sample]', parent: 'Ramesh Patel', phone: '90000 11102', class: 'Class 11 (Science)', session: '2026–27', date: '2026-12-24', status: 'Under Review' },
  { id: 'ENQ-D03', student: 'Arjun Verma [Sample]', parent: 'Sunil Verma', phone: '90000 11103', class: 'Playway / Nursery', session: '2026–27', date: '2026-12-21', status: 'Approved' }
];

export const SAMPLE_HOMEWORK = [
  { id: 'HW-D01', class: 'Class 10-A', subject: 'Mathematics', title: 'Quadratic Equations Exercise 4.2 [Sample]', dueDate: '2026-12-30', teacher: 'Faculty Demo A', submitted: 24, total: 32, status: 'Active', studentStatus: 'Pending' },
  { id: 'HW-D02', class: 'Class 10-A', subject: 'English', title: 'Formal Letter Writing Practice [Sample]', dueDate: '2026-12-29', teacher: 'Faculty Demo B', submitted: 29, total: 32, status: 'Active', studentStatus: 'Submitted' },
  { id: 'HW-D03', class: 'Class 10-A', subject: 'Science', title: 'Light — Reflection Ray Diagrams [Sample]', dueDate: '2027-01-03', teacher: 'Faculty Demo E', submitted: 15, total: 32, status: 'Active', studentStatus: 'Pending' }
];

export const SAMPLE_TIMETABLE = [
  { time: '08:30 – 09:15', mon: ['Mathematics', 'Room 101'], tue: ['Science', 'Lab 1'], wed: ['Mathematics', 'Room 101'], thu: ['English', 'Room 101'], fri: ['Hindi', 'Room 101'], sat: ['Social Science', 'Room 101'] },
  { time: '09:15 – 10:00', mon: ['English', 'Room 101'], tue: ['Hindi', 'Room 101'], wed: ['Science', 'Room 101'], thu: ['Mathematics', 'Room 101'], fri: ['English', 'Room 101'], sat: ['Computer Basics', 'Room 104'] },
  { time: '10:00 – 10:45', mon: ['Science', 'Room 101'], tue: ['Mathematics', 'Room 101'], wed: ['Hindi', 'Room 101'], thu: ['Social Science', 'Room 101'], fri: ['Science', 'Room 101'], sat: ['Co-curricular', 'Hall'] },
  { isBreak: true, label: 'Short Break · 10:45 – 11:05' },
  { time: '11:05 – 11:50', mon: ['Hindi', 'Room 101'], tue: ['Social Science', 'Room 101'], wed: ['English', 'Room 101'], thu: ['Hindi', 'Room 101'], fri: ['Mathematics', 'Room 101'], sat: ['Library Slot', 'Pending'] },
  { time: '11:50 – 12:35', mon: ['Social Science', 'Room 101'], tue: ['English', 'Room 101'], wed: ['Social Science', 'Room 101'], thu: ['Science', 'Room 101'], fri: ['Social Science', 'Room 101'], sat: ['Half-Day Wrap', 'Room 101'] }
];

export const SAMPLE_EXAMS = [
  { id: 'EX-D01', name: 'Half-Yearly Assessment [Sample]', class: 'Class 10', date: '2026-10-15', subject: 'Mathematics', maxMarks: 100, status: 'Published' },
  { id: 'EX-D02', name: 'Pre-Board Practice Test [Sample]', class: 'Class 10', date: '2027-01-18', subject: 'Science', maxMarks: 100, status: 'Scheduled' },
  { id: 'EX-D03', name: 'Unit Test III [Sample]', class: 'Class 11 (Science)', date: '2027-01-22', subject: 'Physics', maxMarks: 50, status: 'Draft' }
];

export const SAMPLE_MARKS = [
  { subject: 'Hindi', max: 100, obtained: 84, grade: 'A' },
  { subject: 'English', max: 100, obtained: 79, grade: 'B+' },
  { subject: 'Mathematics', max: 100, obtained: 88, grade: 'A' },
  { subject: 'Science', max: 100, obtained: 81, grade: 'A' },
  { subject: 'Social Science', max: 100, obtained: 76, grade: 'B+' }
];

export const SAMPLE_FEE_LEDGER = [
  { id: 'FEE-D01', student: 'Aarav Verma [Sample]', class: 'Class 10-A', head: 'Quarter 3 Tuition [Sample]', amount: 0, displayAmount: 'Pending school data', dueDate: '2026-12-15', status: 'Paid', receipt: 'PRV-RCP-001' },
  { id: 'FEE-D02', student: 'Rohan Yadav [Sample]', class: 'Class 10-A', head: 'Quarter 3 Tuition [Sample]', amount: 0, displayAmount: 'Pending school data', dueDate: '2026-12-15', status: 'Pending', receipt: '—' },
  { id: 'FEE-D03', student: 'Aditya Singh [Sample]', class: 'Class 10-A', head: 'Quarter 2 Tuition [Sample]', amount: 0, displayAmount: 'Pending school data', dueDate: '2026-09-15', status: 'Overdue', receipt: '—' },
  { id: 'FEE-D04', student: 'Ananya Mishra [Sample]', class: 'Class 10-A', head: 'Quarter 3 Tuition [Sample]', amount: 0, displayAmount: 'Pending school data', dueDate: '2026-12-15', status: 'Paid', receipt: 'PRV-RCP-002' }
];

export const SAMPLE_COMPLAINTS = [
  {
    ref: 'CBS-GRV-PRV-101',
    complainant: 'Demo Parent [Sample]',
    category: 'Transport / Safety',
    date: '2026-12-18',
    assignedTo: 'Administration Desk [Sample]',
    status: 'Under Review',
    description: 'Fictional demonstration grievance used strictly to preview status tracking and timeline UI.',
    response: 'Sample office note: Request received and assigned for review.',
    internalNotes: 'Demo internal note — visible only to admin/principal roles in Stage B.',
    timeline: [
      { label: 'Received', date: '2026-12-18', note: 'Grievance recorded (simulation preview).' },
      { label: 'Under Review', date: '2026-12-20', note: 'Assigned to Administration Desk [Sample].' }
    ]
  },
  {
    ref: 'CBS-GRV-PRV-102',
    complainant: 'Demo Guardian [Sample]',
    category: 'Academic / Homework',
    date: '2026-12-05',
    assignedTo: 'Academic Coordinator [Sample]',
    status: 'Resolved',
    description: 'Fictional demonstration grievance showing a completed resolution state.',
    response: 'Sample response: Issue clarified with class teacher.',
    internalNotes: 'Closed after confirmation.',
    timeline: [
      { label: 'Received', date: '2026-12-05', note: 'Grievance logged.' },
      { label: 'Under Review', date: '2026-12-06', note: 'Reviewed by Academic Coordinator.' },
      { label: 'Resolved', date: '2026-12-08', note: 'Resolution communicated to guardian.' }
    ]
  }
];

export const SAMPLE_DOCUMENTS = [
  { id: 'DOC-01', title: 'Admission Enquiry Form (Template Slot)', category: 'Admission Forms', type: 'PDF', updated: 'Pending upload', status: 'Pending' },
  { id: 'DOC-02', title: 'Fee Structure Circular (2026–27)', category: 'Fee Structure', type: 'PDF', updated: 'Pending upload', status: 'Pending' },
  { id: 'DOC-03', title: 'Academic Calendar (2026–27)', category: 'Academic Calendars', type: 'PDF', updated: 'Pending upload', status: 'Pending' },
  { id: 'DOC-04', title: 'School Conduct & Uniform Guidelines', category: 'Approved Policies', type: 'PDF', updated: 'Pending upload', status: 'Pending' },
  { id: 'DOC-05', title: 'Transfer Certificate Application Form', category: 'School Forms', type: 'PDF', updated: 'Pending upload', status: 'Pending' },
  { id: 'DOC-06', title: 'Quarterly Examination Circular', category: 'Circulars', type: 'PDF', updated: 'Pending upload', status: 'Pending' }
];
