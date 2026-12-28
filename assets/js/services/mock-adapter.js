/* ==========================================================================
   CBS Inter College — Stage A Mock Service Adapter
   Simulates async API calls in memory (never stores sensitive student records
   or credentials in localStorage/cookies).
   ========================================================================== */

import {
  SAMPLE_NOTICES,
  SAMPLE_TC_RECORDS,
  SAMPLE_COMPLAINTS,
  SAMPLE_STUDENTS,
  SAMPLE_TEACHERS,
  SAMPLE_ADMISSIONS,
  SAMPLE_HOMEWORK,
  SAMPLE_EXAMS,
  SAMPLE_FEE_LEDGER,
  SAMPLE_DOCUMENTS
} from '../data/mock-data.js';
import { generatePreviewRef } from '../utils/validate.js';

const delay = (ms = 260) => new Promise(res => setTimeout(res, ms));

// Ephemeral in-memory state (resets on full reload — safe for Stage A demos)
const memory = {
  complaints: structuredClone(SAMPLE_COMPLAINTS),
  notices: structuredClone(SAMPLE_NOTICES),
  students: structuredClone(SAMPLE_STUDENTS),
  teachers: structuredClone(SAMPLE_TEACHERS),
  admissions: structuredClone(SAMPLE_ADMISSIONS),
  homework: structuredClone(SAMPLE_HOMEWORK),
  exams: structuredClone(SAMPLE_EXAMS),
  fees: structuredClone(SAMPLE_FEE_LEDGER),
  attendanceDrafts: {}
};

export const mockService = {
  mode: 'STAGE_A_SIMULATION',

  async listNotices({ category = 'All', includeArchived = false } = {}) {
    await delay(180);
    return memory.notices.filter(n => (includeArchived ? true : !n.archived) && (category === 'All' || n.category === category));
  },

  async verifyTc(tcNumber) {
    await delay(550);
    const key = String(tcNumber ?? '').trim().toUpperCase();
    if (!key) return { state: 'invalid', message: 'Please enter a Transfer Certificate number.' };
    if (key.length < 5) return { state: 'invalid', message: 'TC number format is too short. Try CBS-SAMPLE-2026-001 to preview.' };
    const found = SAMPLE_TC_RECORDS.find(r => r.tcNumber.toUpperCase() === key);
    if (!found) return { state: 'not_found', message: `No sample preview record matched "${key}".` };
    return { state: found.status === 'Valid' ? 'valid' : 'invalid_record', record: found };
  },

  async submitComplaint(payload) {
    await delay(420);
    const ref = generatePreviewRef('CBS-GRV-PRV');
    const entry = {
      ref,
      complainant: payload.name || 'Preview User',
      category: payload.category,
      date: new Date().toISOString().slice(0, 10),
      assignedTo: 'Pending Triage [Simulated]',
      status: 'Received',
      description: payload.description,
      response: 'Simulation only — no real grievance has been registered on a school server.',
      internalNotes: '',
      timeline: [{ label: 'Received (Simulated)', date: new Date().toISOString().slice(0, 10), note: 'Generated locally for Stage A UI preview.' }]
    };
    memory.complaints.unshift(entry);
    return { simulated: true, ref, entry };
  },

  async trackComplaint(ref) {
    await delay(380);
    const key = String(ref ?? '').trim().toUpperCase();
    const entry = memory.complaints.find(c => c.ref.toUpperCase() === key);
    if (!entry) return { found: false };
    return { found: true, entry };
  },

  async listDocuments() {
    await delay(140);
    return SAMPLE_DOCUMENTS;
  },

  async simulateAuthLogin({ username }) {
    await delay(450);
    return {
      simulated: true,
      message: `Stage A preview: authentication is disabled. No session was created for "${username}". Use the Role Preview links below to inspect dashboards.`
    };
  },

  async simulateTeacherRegistration(payload) {
    await delay(450);
    return {
      simulated: true,
      ref: generatePreviewRef('CBS-TCH-PRV'),
      status: 'Pending Admin Approval (Simulated)',
      applicant: payload.fullName
    };
  },

  async simulateOtpRequest() {
    await delay(400);
    return { simulated: true, demoOtp: '123456', note: 'Stage A simulation: no real email or SMS was sent. Use demo code 123456.' };
  },

  getStore() {
    return memory;
  }
};
