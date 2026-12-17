/**
 * App configuration. The only value that lives in .env is the backend address:
 *   VITE_API_BASE_URL=http://10.0.105.92:8000
 * Everything else is a fixed project setting.
 */
export const config = Object.freeze({
  apiBaseUrl: '', // mock mode: no server address needed
  apiPrefix: '/api/v1',
  authMode: 'token', // Authorization: Bearer <token>
  mePath: '', // no "current user" endpoint: the user from auth/login is kept in local storage
  notificationPollMs: 30000,
  currency: 'PKR',
  routerMode: 'history',
  // Public sign-up for the Admin role (dev/testing only — in production admins come from the seeder).
  allowAdminSignup: true, // mock mode: the Admin tab on sign-up is always shown
  /**
   * Screens whose endpoints are NOT in the agreed API list. While a flag is false the page shows
   * an "API pending" notice instead of calling a URL that does not exist (no 404 spam).
   * Flip a flag to true once the backend ships the endpoint.
   */
  features: Object.freeze({
    publicCompanies: true, // true once GET companies works without a token (the server currently answers 401)
    jobPause: true, // PATCH employer/jobs/{id}/status { status: 'paused' | 'open' }
    notifications: true, // GET notifications, PATCH notifications/{id}/read
    reportJobs: true, // POST jobs/{id}/report, admin reports
    adminUsers: true, // admin/users CRUD
    adminJobModeration: true, // admin/jobs, admin/jobs/{id}/status
    adminReports: true, // admin/reports
    adminActivity: true, // admin/activity
  }),
})
