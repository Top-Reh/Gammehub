export const isNonEmptyString = (value) => typeof value === 'string' && value.trim() !== '';

export const isEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

// Empty values are allowed (the field is optional); otherwise it must be an http(s) URL.
export const isOptionalUrl = (value) => {
  if (value === undefined || value === '') return true;
  if (typeof value !== 'string') return false;
  try {
    return ['http:', 'https:'].includes(new URL(value).protocol);
  } catch {
    return false;
  }
};

export const isValidDate = (value) => typeof value === 'string' && !Number.isNaN(Date.parse(value));
