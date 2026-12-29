# CBS Inter College V3 — Admin Manual, Onboarding & Retired Modules

## 1. Retired / Removed Modules (V3 Simplification)
The following ERP modules were removed from public navigation, authentication, and active dashboards (database tables remain preserved safely with client API privileges revoked):
- Student Login & Student Portal (`/student/dashboard` → retired notice)
- Parent Login & Parent Portal (`/parent/dashboard` → retired notice)
- Separate Principal Dashboard (`/principal/dashboard` → redirects to `/principal`)
- Student/Parent Directories, Attendance Management, Homework/Assignments, Exams/Marks/Report Cards, Timetable Editor, Student Fee Ledger, Online Fee Collection, Role-Preview Bypass Links.

## 2. Secure First Administrator Provisioning
No default password or unrestricted admin signup exists in code. To provision the first Administrator:
1. Open **Supabase Dashboard** → project `cbs-inter-college` (`ystwnwcrzqrfaepxrhmp`) → **Authentication → Users → Add User** (Auto Confirm = ON).
2. Copy the new user's UUID.
3. Run in **SQL Editor**:
   ```sql
   insert into public.profiles (id, role_id, full_name, is_active)
   select '<USER_UUID>'::uuid, r.id, 'CBS Administrator', true
   from public.roles r where r.code = 'admin'
   on conflict (id) do update set role_id = excluded.role_id, is_active = true;
   ```
4. Sign in at `/admin/login`. Enable MFA in Supabase Auth once configured.

## 3. Simple Administrator User Manual (Hindi / English)
- **Admission Enquiries:** Parents `/admissions` से form भरेंगे → आपको dashboard में **Admission Enquiries** के अंदर `CBS-ADM-XXXXXXXX` दिखेगा। Click **Manage** → status बदलें (`Parent Contacted`, `School Visit Scheduled`, `Completed`) और Public Response लिखें → parent `/admissions/track` पर वही update देख पाएंगे।
- **Grievances:** Complaints tab में नई शिकायतें देखें → **Manage** में जाकर Public Response या Private Note जोड़ें और status बदलें।
- **Teacher Approvals:** नए teachers `/teacher-registration` से apply करते हैं → **Teacher Approvals** में **Approve / Reject / Suspend** दबाने पर database में उनका access अपने-आप चालू या बंद हो जाता है।
- **Notices / Documents / Gallery / Calendar:** जो भी item यहाँ Publish करेंगे, वह बिना GitHub या code छुए सीधे live website पर दिखेगा।
- **Transfer Certificates (TC):** केवल verified TC record जोड़ें या **Revoke** करें। Public `/tc-verification` पर सिर्फ़ validity, date और office contact दिखता है — छात्र का पूरा व्यक्तिगत डेटा सुरक्षित रहता है।

## 4. Infrastructure & Free-Tier Limits
- **Hosting:** Cloudflare Workers Static Assets (Free: 100,000 req/day).
- **Database & Auth:** Supabase Free (`ap-south-1`, Mumbai): 500 MB DB, 1 GB Storage, 50k MAU, projects pause after 7 days of inactivity on Free tier.
- **Email / SMTP:** Configure custom SMTP in Supabase Auth → Authentication → SMTP Settings for reliable production email verification, password recovery, and approval notifications.
