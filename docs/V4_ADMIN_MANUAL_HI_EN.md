# CBS Inter College — V4 Administrator Manual (English / हिन्दी)

> **Security Note:** Never share administrator passwords in email, WhatsApp, or public documents. Always sign out after using a shared office computer.

---

## 1. Sign In & Sign Out (लॉगिन और लॉगआउट)

- **Staff Access Gateway:** `/staff-access`
- **Administrator Login:** `/admin/login`
- **Teacher Login:** `/teacher/login`
- **Password Reset:** Click **Forgot password?** on either login page. Enter your registered email to receive a real Supabase Auth reset link. *(Requires custom SMTP configured in Supabase Auth for reliable delivery.)*
- **Sign Out:** Always click **Sign Out** in the sidebar bottom or top-right profile menu.

---

## 2. Managing School Services

### Admission Enquiries (`प्रवेश पूछताछ`)
1. Open **Admission Enquiries** in the sidebar.
2. Search by reference number (`CBS-ADM-...`), student name, or phone.
3. Click **Manage** to:
   - Update status (`received` → `under_review` → `parent_contacted` → `school_visit_scheduled` → `completed` / `closed`).
   - Assign an active staff member (optional).
   - Write a **Public Response** (visible to parents on `/admissions/track`).
   - Add a **Private Office Note** (visible only to Admins).
   - Check **Archive** when finished.
4. Click **Export CSV** to download enquiries for office records.

### Grievances (`शिकायत निवारण`)
1. Open **Grievances** and click **Manage** on any item.
2. Update status, assign staff, post a public response, or add private internal notes.
3. Tracked publicly on `/complaints` (Track Status tab) using **both** reference number and registered mobile number.

### Transfer Certificates (`टीसी सत्यापन`)
1. Open **Transfer Certificates** → **Add TC Record**.
2. Enter official verified details and optionally upload a private PDF/JPG scan (stored in `private-documents` bucket — never public).
3. Use **Edit** to correct details or **Revoke / Restore** to update public lookup status immediately.

---

## 3. Website Management (Live Sync — No Coding Needed)

All saved and **published/approved** updates appear on the live public website automatically:

- **Principal's Message** → `/principal` (upload portrait + message + check *Approved*).
- **Management Profiles** → `/management` (add/edit/reorder + check *Publish*).
- **Teachers Directory** → `/teachers` (separate from teacher logins; email/phone are never exposed publicly).
- **Notices** → `/notices` (create, edit, pin, highlight Important, attach PDF, archive).
- **Gallery** → `/gallery` (upload photo with required consent confirmation checkbox).
- **Documents** → `/documents` (upload PDF; toggle Public vs Staff Only).
- **Academic Calendar** → `/calendar` (add/edit holidays, exams, events, meetings).
- **Fee Structure** → `/fees` (add/edit approved class-wise fees; no online payment collection).
- **Website Settings** → Homepage ticker, admission banner, phone, email, address & office hours.

---

## 4. Teacher Registration & Approvals

1. New teachers apply at `/teacher-registration`.
2. Applications appear under **Teacher Approvals** (`CBS-TCH-...`).
3. Click **Review**, **Approve**, **Reject**, **Suspend**, or **Reactivate**.
4. **Approving** enables `/teacher/dashboard` access only — it does **not** automatically publish personal info to `/teachers`.
5. **Suspending** or disabling under **Staff Accounts** immediately blocks access to protected staff data.

---

## 5. Secure First-Administrator Onboarding

1. In Supabase Dashboard → **Authentication → Users**, create the administrator account (`email_confirm: true` with a strong unique password).
2. In **SQL Editor**, assign the `admin` role in `public.profiles` (lookup `roles.id` where `code = 'admin'`).
3. Enable **MFA** on the administrator account when supported.
4. Change password anytime under **System → Account Settings**.
