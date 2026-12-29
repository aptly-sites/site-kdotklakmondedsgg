// Shared by the static form and its Pages Function.
globalThis.valuationContact = {
  email(value) {
    if (typeof value !== 'string') return null;
    const email = value.trim();
    const [local, domain, extra] = email.split('@');
    if (!local || !domain || extra !== undefined || email.length > 254 || local.length > 64) return null;
    if (!/^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+$/.test(local) || /(^\.|\.\.|\.$)/.test(local)) return null;
    const labels = domain.split('.');
    if (labels.length < 2 || !labels.every(label => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(label))) return null;
    return local + '@' + domain.toLowerCase();
  },
  phone(value) {
    if (typeof value !== 'string' || !/^\+?[\d\s().-]+$/.test(value.trim())) return null;
    const digits = value.replace(/\D/g, '').replace(/^1(?=\d{10}$)/, '');
    return /^[2-9]\d{2}[2-9]\d{6}$/.test(digits) ? '+1' + digits : null;
  }
};
