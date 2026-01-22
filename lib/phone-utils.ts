/**
 * Phone number utilities for normalization and formatting
 * Lightweight implementation without external dependencies
 */

/**
 * Normalize a phone number to E.164-like format (just digits, with country code)
 * Handles common US phone formats
 */
export function normalizePhone(phone: string | null | undefined): string | null {
  if (!phone) return null;
  
  // Remove all non-digit characters
  const digits = phone.replace(/\D/g, '');
  
  // Handle empty result
  if (digits.length === 0) return null;
  
  // US phone number handling
  if (digits.length === 10) {
    // Standard 10-digit US number -> add country code
    return `+1${digits}`;
  } else if (digits.length === 11 && digits.startsWith('1')) {
    // 11-digit starting with 1 -> format as +1
    return `+${digits}`;
  } else if (digits.length === 7) {
    // 7-digit local number (less common now)
    return digits;
  }
  
  // Return as-is if it doesn't match US patterns (might be international)
  return digits.length > 6 ? `+${digits}` : null;
}

/**
 * Format phone for display in US format: (XXX) XXX-XXXX
 */
export function formatPhoneDisplay(phone: string | null | undefined): string {
  if (!phone) return '';
  
  const normalized = normalizePhone(phone);
  if (!normalized) return phone;
  
  // Remove + and country code for US numbers
  let digits = normalized.replace(/^\+1?/, '');
  
  // Format as (XXX) XXX-XXXX for 10-digit numbers
  if (digits.length === 10) {
    return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
  }
  
  // Return original if can't format
  return phone;
}

/**
 * Create a search-friendly version of phone (just digits)
 * Used for fuzzy matching in database queries
 */
export function phoneForSearch(phone: string | null | undefined): string | null {
  if (!phone) return null;
  const digits = phone.replace(/\D/g, '');
  // Return last 10 digits for US numbers (strips country code)
  return digits.length >= 10 ? digits.slice(-10) : digits.length > 0 ? digits : null;
}

/**
 * Check if two phone numbers match (normalized comparison)
 */
export function phonesMatch(phone1: string | null | undefined, phone2: string | null | undefined): boolean {
  const norm1 = normalizePhone(phone1);
  const norm2 = normalizePhone(phone2);
  
  if (!norm1 || !norm2) return false;
  
  // Compare the last 10 digits (handles country code variations)
  const digits1 = norm1.replace(/\D/g, '').slice(-10);
  const digits2 = norm2.replace(/\D/g, '').slice(-10);
  
  return digits1 === digits2 && digits1.length >= 7;
}

/**
 * Validate if a string looks like a valid phone number
 */
export function isValidPhone(phone: string | null | undefined): boolean {
  if (!phone) return false;
  const digits = phone.replace(/\D/g, '');
  // Valid if 7-15 digits (international range)
  return digits.length >= 7 && digits.length <= 15;
}
