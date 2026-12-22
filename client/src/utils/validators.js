export const isValidEmail = (email) => /^\S+@\S+\.\S+$/.test(String(email || '').trim());

export const getPasswordStrength = (password = '') => {
  let score = 0;
  if (password.length >= 6) score += 1;
  if (password.length >= 10) score += 1;
  if (/[A-Z]/.test(password)) score += 1;
  if (/[0-9]/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;

  if (score <= 1) return { score, label: 'Weak', color: 'bg-rose-500' };
  if (score <= 3) return { score, label: 'Good', color: 'bg-amber-500' };
  return { score, label: 'Strong', color: 'bg-emerald-500' };
};
