// Shared "inner page" routing convention for both admin and student shells.
// Inner pages render their own slim back-arrow header AND hide the bottom nav,
// so they feel like focused detail screens.

export const ADMIN_INNER_PAGES = [
  '/more', '/settings', '/admin/expenses', '/admin/listings', '/admin/chat', '/staff',
  '/billing', '/admin/feedback', '/admin/help', '/admin/privacy', '/analytics',
  '/attendance-history', '/membership-requests', '/seats', '/admin/master', '/admin/fee-list',
  '/admin/manage-earn', '/students', '/admin/earn-apps', '/workspace',
];

// The 5 primary student tabs that DO show the bottom nav.
// Anything not in this list is treated as an inner page.
export const STUDENT_PRIMARY_TABS = [
  '/student/home',
  '/student/explore',
  '/student/scanner',
  '/student/my-library',
  '/student/more',
];

/**
 * Returns true when the pathname matches one of `paths` exactly OR is a
 * sub-route (e.g. `/admin/listings/abc` matches `/admin/listings`).
 */
export const isInnerPath = (pathname: string, paths: string[]) =>
  paths.some((p) => pathname === p || pathname.startsWith(p + '/'));

export const isStudentPrimaryTab = (pathname: string) =>
  STUDENT_PRIMARY_TABS.includes(pathname);
