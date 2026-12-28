/* ==========================================================================
   CBS Inter College — Validation, Escaping & Formatting Utilities
   ========================================================================== */

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function cleanPhone(value) {
  return String(value ?? '').replace(/[^0-9]/g, '');
}

export function isValidIndianPhone(value) {
  const digits = cleanPhone(value);
  return digits.length >= 10 && digits.length <= 13;
}

export function isValidEmail(value) {
  if (!value) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value).trim());
}

export function checkPasswordStrength(pwd) {
  const value = String(pwd ?? '');
  let score = 0;
  const checks = {
    length: value.length >= 8,
    upper: /[A-Z]/.test(value),
    lower: /[a-z]/.test(value),
    digit: /\d/.test(value),
    symbol: /[^A-Za-z0-9]/.test(value)
  };
  Object.values(checks).forEach(ok => { if (ok) score++; });
  let label = 'Too weak';
  let color = '#991b1b';
  if (score >= 5) { label = 'Strong'; color = '#166534'; }
  else if (score >= 4) { label = 'Good'; color = '#216658'; }
  else if (score >= 3) { label = 'Fair'; color = '#854d0e'; }
  else if (score >= 1) { label = 'Weak'; color = '#b45309'; }
  return { score, percent: Math.round((score / 5) * 100), label, color, checks };
}

export function validateField(input) {
  const name = input.name || input.id || 'This field';
  const val = String(input.value ?? '').trim();
  if (input.required && !val) return 'This field is required.';
  if (val && input.type === 'email' && !isValidEmail(val)) return 'Please enter a valid email address.';
  if (val && input.type === 'tel' && !isValidIndianPhone(val)) return 'Enter a valid 10–13 digit phone number.';
  if (val && input.minLength > 0 && val.length < input.minLength) return `Enter at least ${input.minLength} characters.`;
  if (val && input.maxLength > 0 && val.length > input.maxLength) return `Must be under ${input.maxLength} characters.`;
  if (input.dataset.match) {
    const other = input.form?.querySelector(`[name="${input.dataset.match}"], #${input.dataset.match}`);
    if (other && val !== other.value) return 'Values do not match.';
  }
  return '';
}

export function validateForm(form) {
  let valid = true;
  const fields = [...form.querySelectorAll('input, select, textarea')].filter(el => !el.disabled && el.type !== 'hidden' && el.type !== 'button' && el.type !== 'submit');
  fields.forEach(input => {
    let err = '';
    if (input.type === 'checkbox' && input.required && !input.checked) {
      err = 'Please confirm this checkbox.';
    } else {
      err = validateField(input);
    }
    const errEl = form.querySelector(`[data-error-for="${input.id || input.name}"]`);
    if (err) {
      valid = false;
      input.setAttribute('aria-invalid', 'true');
      if (errEl) errEl.textContent = err;
    } else {
      input.removeAttribute('aria-invalid');
      if (errEl) errEl.textContent = '';
    }
  });
  if (!valid) {
    const firstInvalid = form.querySelector('[aria-invalid="true"]');
    firstInvalid?.focus();
  }
  return valid;
}

export function formatDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso.includes('T') ? iso : iso + 'T00:00:00');
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function formatCurrency(num) {
  const n = Number(num);
  if (Number.isNaN(n)) return '—';
  return '₹' + n.toLocaleString('en-IN');
}

export function debounce(fn, ms = 180) {
  let t;
  return (...args) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...args), ms);
  };
}

export function generatePreviewRef(prefix = 'CBS-PRV') {
  const year = new Date().getFullYear();
  const rnd = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${year}-${rnd}`;
}
