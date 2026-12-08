import { ACCEPTED_EVIDENCE_FORMATS, MAX_EVIDENCE_FILE_MB } from '../config/constants';

export function isValidPinCode(pin: string): boolean {
  return /^[1-9][0-9]{5}$/.test(pin.trim());
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function isValidIndianMobile(mobile: string): boolean {
  return /^[6-9]\d{9}$/.test(mobile.replace(/\s+/g, ''));
}

export function validateEvidenceFile(file: File): string | null {
  if (!ACCEPTED_EVIDENCE_FORMATS.includes(file.type)) {
    return `Unsupported file type (${file.type || 'unknown'}). Allowed: JPG, PNG, WebP, MP4.`;
  }
  const mb = file.size / (1024 * 1024);
  if (mb > MAX_EVIDENCE_FILE_MB) {
    return `File exceeds ${MAX_EVIDENCE_FILE_MB} MB limit (${mb.toFixed(1)} MB).`;
  }
  return null;
}
