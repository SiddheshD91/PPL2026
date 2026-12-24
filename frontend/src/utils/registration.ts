export const DUPLICATE_REGISTRATION_MESSAGE =
  'You are already registered with this name and date of birth. Please do not submit again. Contact the league admin if your details need changing.';

export const cleanPlayerName = (name: string): string => name.replace(/\s+/g, ' ').trim();

export const isDuplicateRegistrationError = (error: { code?: string }): boolean =>
  error.code === '23505';
