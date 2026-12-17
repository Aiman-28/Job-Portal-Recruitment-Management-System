import { config } from '@/utils/config'

const PublicLayout = () => import('@/layouts/PublicLayout.vue')
const AuthLayout = () => import('@/layouts/AuthLayout.vue')
const CandidateLayout = () => import('@/layouts/CandidateLayout.vue')
const EmployerLayout = () => import('@/layouts/EmployerLayout.vue')
const AdminLayout = () => import('@/layouts/AdminLayout.vue')

const PendingApi = () => import('@/pages/errors/PendingApiPage.vue')
/** Real page when the backend endpoint exists (config.features), otherwise an "API pending" notice. */
const gated = (flag, loader, meta) => ({
  component: config.features[flag] ? loader : PendingApi,
  meta: config.features[flag] ? { title: meta.title } : meta,
})

export const routes = [
  /* ---------------- Public / Guest ---------------- */
  {
    path: '/',
    component: PublicLayout,
    children: [
      { path: '', name: 'home', component: () => import('@/pages/public/HomePage.vue'), meta: { title: 'Find your next job', seekerOnly: true } },
      { path: 'jobs', name: 'jobs', component: () => import('@/pages/public/JobListPage.vue'), meta: { title: 'Browse jobs', seekerOnly: true } },
      { path: 'jobs/:id', name: 'job-details', component: () => import('@/pages/public/JobDetailsPage.vue'), props: true, meta: { title: 'Job details' } },
      { path: 'companies', name: 'companies', component: () => import('@/pages/public/CompanyListPage.vue'), meta: { title: 'Companies', seekerOnly: true } },
      { path: 'companies/:id', name: 'company', component: () => import('@/pages/public/CompanyProfilePage.vue'), props: true, meta: { title: 'Company', seekerOnly: true } },
      { path: 'forbidden', name: 'forbidden', component: () => import('@/pages/errors/ForbiddenPage.vue'), meta: { title: 'Access denied' } },
    ],
  },

  /* ---------------- Authentication ---------------- */
  {
    path: '/',
    component: AuthLayout,
    children: [
      { path: 'login', name: 'login', component: () => import('@/pages/auth/LoginPage.vue'), meta: { guestOnly: true, title: 'Sign in' } },
      { path: 'register', name: 'register', component: () => import('@/pages/auth/RegisterPage.vue'), meta: { guestOnly: true, title: 'Create account' } },
      { path: 'forgot-password', name: 'forgot-password', component: () => import('@/pages/auth/ForgotPasswordPage.vue'), meta: { guestOnly: true, title: 'Forgot password' } },
      { path: 'reset-password/:token?', name: 'reset-password', component: () => import('@/pages/auth/ResetPasswordPage.vue'), meta: { title: 'Reset password' } },
    ],
  },

  /* ---------------- Candidate ---------------- */
  {
    path: '/candidate',
    component: CandidateLayout,
    meta: { requiresAuth: true, roles: ['candidate'] },
    children: [
      { path: '', redirect: { name: 'candidate.dashboard' } },
      { path: 'dashboard', name: 'candidate.dashboard', component: () => import('@/pages/candidate/DashboardPage.vue'), meta: { title: 'Dashboard' } },
      { path: 'profile', name: 'candidate.profile', component: () => import('@/pages/candidate/ProfilePage.vue'), meta: { title: 'My profile' } },
      { path: 'cv', name: 'candidate.cv', component: () => import('@/pages/candidate/CvPage.vue'), meta: { title: 'My CV' } },
      { path: 'applications', name: 'candidate.applications', component: () => import('@/pages/candidate/ApplicationsPage.vue'), meta: { title: 'My applications' } },
      { path: 'applications/:id', name: 'candidate.application', component: () => import('@/pages/candidate/ApplicationDetailPage.vue'), props: true, meta: { title: 'Application' } },
      { path: 'saved-jobs', name: 'candidate.saved', component: () => import('@/pages/candidate/SavedJobsPage.vue'), meta: { title: 'Saved jobs' } },
      { path: 'notifications', name: 'candidate.notifications', ...gated('notifications', () => import('@/pages/candidate/NotificationsPage.vue'), { title: 'Notifications', subtitle: 'Updates about your applications.', endpoint: 'GET notifications, PATCH notifications/{id}/read' }) },
      { path: 'settings', name: 'candidate.settings', component: () => import('@/pages/settings/SettingsPage.vue'), meta: { title: 'Settings' } },
    ],
  },

  /* ---------------- Employer ---------------- */
  {
    path: '/employer',
    component: EmployerLayout,
    meta: { requiresAuth: true, roles: ['employer'] },
    children: [
      { path: '', redirect: { name: 'employer.jobs' } },
      { path: 'dashboard', name: 'employer.dashboard', component: () => import('@/pages/employer/DashboardPage.vue'), meta: { title: 'Analytics' } },
      { path: 'analytics/jobs', name: 'employer.report-jobs', component: () => import('@/pages/employer/JobsReportPage.vue'), meta: { title: 'Jobs performance' } },
      { path: 'analytics/insights', name: 'employer.insights', component: () => import('@/pages/employer/InsightsPage.vue'), meta: { title: 'Hiring insights' } },
      { path: 'jobs/tags', name: 'employer.tags', component: () => import('@/pages/employer/TagsPage.vue'), meta: { title: 'Job tags' } },
      { path: 'interviews', name: 'employer.interviews', component: () => import('@/pages/employer/InterviewsPage.vue'), meta: { title: 'Interviews' } },
      { path: 'interviews/availability', name: 'employer.availability', component: () => import('@/pages/employer/AvailabilityPage.vue'), meta: { title: 'Interview availability' } },
      { path: 'interviews/events', name: 'employer.events', component: () => import('@/pages/employer/EventsPage.vue'), meta: { title: 'Hiring events' } },
      { path: 'tools', name: 'employer.tools', component: () => import('@/pages/employer/tools/ToolsPage.vue'), meta: { title: 'Tools' } },
      { path: 'tools/actions', name: 'employer.actions', component: () => import('@/pages/employer/tools/ActionCentrePage.vue'), meta: { title: 'Action centre' } },
      { path: 'tools/automations', name: 'employer.automations', component: () => import('@/pages/employer/tools/AutomationsPage.vue'), meta: { title: 'Automations' } },
      { path: 'tools/resources', name: 'employer.resources', component: () => import('@/pages/employer/tools/ResourcesPage.vue'), meta: { title: 'Resource library' } },
      { path: 'tools/exports', name: 'employer.exports', component: () => import('@/pages/employer/tools/ExportsPage.vue'), meta: { title: 'Exports' } },
      { path: 'help', name: 'employer.help', component: () => import('@/pages/employer/HelpPage.vue'), meta: { title: 'Help' } },
      { path: 'company', name: 'employer.company', component: () => import('@/pages/employer/CompanyPage.vue'), meta: { title: 'Company profile' } },
      { path: 'jobs', name: 'employer.jobs', component: () => import('@/pages/employer/JobsPage.vue'), meta: { title: 'Jobs' } },
      { path: 'candidates', name: 'employer.candidates', component: () => import('@/pages/employer/CandidatesPage.vue'), meta: { title: 'Candidates' } },
      { path: 'jobs/new', name: 'employer.job-create', component: () => import('@/pages/employer/JobFormPage.vue'), meta: { title: 'Post a job' } },
      { path: 'jobs/:id/edit', name: 'employer.job-edit', component: () => import('@/pages/employer/JobFormPage.vue'), props: true, meta: { title: 'Edit job' } },
      { path: 'jobs/:id/applicants', name: 'employer.applicants', component: () => import('@/pages/employer/ApplicantsPage.vue'), props: true, meta: { title: 'Applicants' } },
      { path: 'jobs/:id/board', name: 'employer.board', component: () => import('@/pages/employer/KanbanPage.vue'), props: true, meta: { title: 'Hiring board' } },
      { path: 'settings', name: 'employer.settings', component: () => import('@/pages/settings/SettingsPage.vue'), meta: { title: 'Settings' } },
      { path: 'applications/:id', name: 'employer.application', component: () => import('@/pages/employer/ApplicantDetailPage.vue'), props: true, meta: { title: 'Applicant' } },
    ],
  },

  /* ---------------- Admin ---------------- */
  {
    path: '/admin',
    component: AdminLayout,
    meta: { requiresAuth: true, roles: ['admin'] },
    children: [
      { path: '', redirect: { name: 'admin.dashboard' } },
      { path: 'dashboard', name: 'admin.dashboard', component: () => import('@/pages/admin/DashboardPage.vue'), meta: { title: 'Admin dashboard' } },
      { path: 'users', name: 'admin.users', ...gated('adminUsers', () => import('@/pages/admin/UsersPage.vue'), { title: 'Users', subtitle: 'Manage all user accounts.', endpoint: 'GET/POST/PUT/DELETE admin/users' }) },
      { path: 'companies', name: 'admin.companies', component: () => import('@/pages/admin/CompaniesPage.vue'), meta: { title: 'Companies' } },
      { path: 'categories', name: 'admin.categories', component: () => import('@/pages/admin/CategoriesPage.vue'), meta: { title: 'Categories' } },
      { path: 'jobs', name: 'admin.jobs', ...gated('adminJobModeration', () => import('@/pages/admin/JobModerationPage.vue'), { title: 'Job moderation', subtitle: 'Approve, reject or remove job postings.', endpoint: 'GET admin/jobs, PATCH admin/jobs/{id}/status' }) },
      { path: 'reports', name: 'admin.reports', ...gated('adminReports', () => import('@/pages/admin/ReportsPage.vue'), { title: 'Reported jobs', subtitle: 'Review jobs reported by candidates.', endpoint: 'GET admin/reports, PATCH admin/reports/{id}' }) },
      { path: 'settings', name: 'admin.settings', component: () => import('@/pages/settings/SettingsPage.vue'), meta: { title: 'Settings' } },
      { path: 'activity', name: 'admin.activity', ...gated('adminActivity', () => import('@/pages/admin/ActivityPage.vue'), { title: 'Activity log', subtitle: 'Monitor platform activity.', endpoint: 'GET admin/activity' }) },
    ],
  },

  /* ---------------- 404 ---------------- */
  {
    path: '/:pathMatch(.*)*',
    component: PublicLayout,
    children: [{ path: '', name: 'not-found', component: () => import('@/pages/errors/NotFoundPage.vue'), meta: { title: 'Page not found' } }],
  },
]
