const VALID_GENDERS = ['Male', 'Female', 'Other'];
const VALID_PLAY_TIMES = [
  '1–2h',
  '2–3h',
  '3–4h',
  '4–5h',
  '5–6h',
  '6–7h',
  '7–8h',
  '8–9h',
  '9–10h',
  '10–11h',
  '11–12h',
];
const VALID_STATUSES = ['PENDING', 'APPROVED', 'REJECTED', 'UNDER REVIEW'];

export function sanitizeText(value, maxLen = 500) {
  if (typeof value !== 'string') return '';
  return value.replace(/[<>]/g, '').trim().slice(0, maxLen);
}

export function validateApplicationPayload(body) {
  const errors = {};

  const name = sanitizeText(body.name, 150);
  const applicantId = sanitizeText(body.applicant_id, 60);
  const gender = sanitizeText(body.gender, 20);
  const additionalInfo = sanitizeText(body.additional_info || '', 2000);
  const phone = sanitizeText(body.phone || '', 40);
  const email = sanitizeText(body.email || '', 150);
  const playTime = sanitizeText(body.play_time, 20);

  if (!name || name.length < 2) {
    errors.name = 'Name is required (minimum 2 characters).';
  }

  if (!applicantId || !/^[A-Za-z0-9_-]{2,40}$/.test(applicantId)) {
    errors.applicant_id =
      'Applicant ID is required (2–40 alphanumeric characters, hyphens, or underscores).';
  }

  if (!VALID_GENDERS.includes(gender)) {
    errors.gender = 'Please select a valid gender (Male, Female, or Other).';
  }

  if (!VALID_PLAY_TIMES.includes(playTime)) {
    errors.play_time = 'Please select a valid play time option.';
  }

  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = 'Please enter a valid email address.';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    sanitized: {
      name,
      applicant_id: applicantId,
      gender,
      additional_info: additionalInfo,
      phone,
      email,
      play_time: playTime,
    },
  };
}

export function validateStatus(status) {
  return VALID_STATUSES.includes(status);
}
