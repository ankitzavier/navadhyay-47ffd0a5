/** Single source of truth for the master/founder account email. */
export const MASTER_EMAIL = 'ankitzavier@gmail.com';

export const isMasterEmail = (email?: string | null) =>
  !!email && email.toLowerCase() === MASTER_EMAIL;
