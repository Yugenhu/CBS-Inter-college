/* ==========================================================================
   CBS Inter College — Service Layer Contracts (Stage B Supabase Integration)
   Replace MockAdapter in mock-adapter.js with SupabaseAdapter during Stage B
   without changing any UI component code.
   ========================================================================== */

export const SERVICE_CONTRACTS = {
  auth: ['signIn', 'signOut', 'getSession', 'requestPasswordReset', 'verifyOtp', 'resetPassword', 'registerTeacher'],
  notices: ['list', 'getById', 'create', 'update', 'archive'],
  admissions: ['submitEnquiry', 'listEnquiries', 'checkStatus'],
  complaints: ['submit', 'trackByRef', 'listAll', 'updateStatus', 'addInternalNote'],
  tc: ['verifyByNumber'],
  documents: ['list', 'getSignedDownloadUrl'],
  attendance: ['getSheet', 'saveDraft', 'submit', 'getSummary'],
  homework: ['list', 'create', 'submitStudentWork', 'gradeSubmission'],
  timetable: ['getByClass', 'getByTeacher', 'checkConflicts', 'saveSlot'],
  exams: ['list', 'create', 'saveMarks', 'publishResults'],
  fees: ['getStructures', 'getLedger', 'getTransactions']
};
