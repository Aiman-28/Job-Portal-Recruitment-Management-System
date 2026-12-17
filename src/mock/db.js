/**
 * Kaamyab MOCK DATABASE — no backend. Seed data + persistence in localStorage ("hirely.mockdb").
 *
 * Demo accounts (password for all: Password1)
 *   Candidate : ali@kaamyab.pk
 *   Employer  : hr@techverse.pk
 *   Admin     : admin@kaamyab.pk
 *
 * Reset everything: localStorage.removeItem('kaamyab.mockdb') and refresh.
 */
const KEY = 'kaamyab.mockdb'
const DAY = 86400000
const ago = (days, hours = 0) => new Date(Date.now() - days * DAY - hours * 3600000).toISOString()
const ahead = (days) => new Date(Date.now() + days * DAY).toISOString().slice(0, 10)

const CATEGORIES = ['Software Development', 'Design & Creative', 'Marketing', 'Sales', 'Finance & Accounting', 'Human Resources', 'Customer Support', 'Data & Analytics', 'Engineering', 'Education']

const COMPANIES = [
  { name: 'TechVerse Solutions', industry: 'Software', location: 'Lahore', website: 'https://techverse.example.pk', description: 'TechVerse builds web and mobile products for clients across Pakistan, the Gulf and the UK. We are a team of 120 engineers, designers and product people who care about clean code and good coffee.' },
  { name: 'Systems Nova', industry: 'IT Services', location: 'Karachi', website: 'https://systemsnova.example.pk', description: 'Enterprise software, cloud migration and managed IT services for banks and telecoms.' },
  { name: 'GreenLeaf Foods', industry: 'FMCG', location: 'Faisalabad', website: 'https://greenleaf.example.pk', description: 'One of the fastest-growing packaged food brands in Punjab, with 14 product lines.' },
  { name: 'PakPay', industry: 'Fintech', location: 'Islamabad', website: 'https://pakpay.example.pk', description: 'Digital wallet and payments for small businesses. Licensed by the State Bank of Pakistan.' },
  { name: 'Bright Minds Academy', industry: 'Education', location: 'Lahore', website: 'https://brightminds.example.pk', description: 'A network of 9 schools and an online learning platform for O/A Level students.' },
  { name: 'Indus Motors Works', industry: 'Automotive', location: 'Karachi', website: 'https://indusmw.example.pk', description: 'Auto parts manufacturing and engineering services for local assemblers.' },
  { name: 'Pixel Bazaar', industry: 'E-commerce', location: 'Rawalpindi', website: 'https://pixelbazaar.example.pk', description: 'Online marketplace for electronics and home goods, delivering to 120+ cities.' },
  { name: 'CareLink Health', industry: 'Healthcare', location: 'Multan', website: 'https://carelink.example.pk', description: 'Telemedicine and clinic-management software used by 800 doctors.' },
]

// [companyIndex, title, categoryIndex, job_type, salary_min, salary_max, daysAgo, status]
const JOBS = [
  [0, 'Senior Vue.js Developer', 0, 'full_time', 250000, 380000, 1, 'approved'],
  [0, 'Laravel Backend Engineer', 0, 'full_time', 200000, 320000, 3, 'approved'],
  [0, 'UI/UX Designer', 1, 'full_time', 150000, 240000, 6, 'approved'],
  [0, 'QA Automation Intern', 0, 'internship', 40000, 60000, 2, 'pending'],
  [0, 'DevOps Engineer', 8, 'contract', 280000, 400000, 20, 'closed'],
  [0, 'Product Marketing Lead', 2, 'full_time', 220000, 300000, 9, 'paused'],
  [1, 'Cloud Solutions Architect', 0, 'full_time', 450000, 650000, 4, 'approved'],
  [1, 'IT Support Officer', 6, 'full_time', 80000, 120000, 5, 'approved'],
  [1, 'Business Analyst', 7, 'full_time', 180000, 260000, 12, 'approved'],
  [2, 'Brand Manager', 2, 'full_time', 200000, 280000, 2, 'approved'],
  [2, 'Sales Executive', 3, 'full_time', 70000, 110000, 7, 'approved'],
  [2, 'Accounts Officer', 4, 'full_time', 90000, 130000, 15, 'approved'],
  [3, 'Android Developer (Kotlin)', 0, 'full_time', 220000, 340000, 1, 'approved'],
  [3, 'Data Analyst', 7, 'remote', 160000, 230000, 3, 'approved'],
  [3, 'Risk & Compliance Associate', 4, 'full_time', 150000, 210000, 10, 'approved'],
  [4, 'Mathematics Teacher (A Level)', 9, 'part_time', 70000, 100000, 4, 'approved'],
  [4, 'Content Writer (Education)', 1, 'remote', 60000, 90000, 8, 'approved'],
  [5, 'Mechanical Design Engineer', 8, 'full_time', 140000, 200000, 6, 'approved'],
  [5, 'HR Generalist', 5, 'full_time', 100000, 150000, 11, 'approved'],
  [6, 'Social Media Executive', 2, 'full_time', 70000, 100000, 2, 'approved'],
  [6, 'Customer Support Representative', 6, 'part_time', 45000, 65000, 3, 'approved'],
  [6, 'Frontend Developer (React)', 0, 'full_time', 180000, 280000, 14, 'approved'],
  [7, 'Medical Data Coordinator', 7, 'temporary', 80000, 110000, 5, 'approved'],
  [7, 'Graphic Designer', 1, 'contract', 90000, 140000, 9, 'approved'],
]

const DESCRIPTION = (title, company, city) => `${company} is hiring a ${title} to join our team in ${city}.\n\nYou will work with a friendly, cross-functional team, own your work from idea to release and help shape how we build. We value clear communication, curiosity and steady improvement.\n\nWhat we offer:\n• Market-competitive salary in PKR, paid on time\n• Medical cover for you and your family\n• Hybrid working and flexible hours\n• Yearly learning budget and a clear growth path`
const REQUIREMENTS = (title) => [
  `2+ years of hands-on experience relevant to the ${title} role`,
  'Strong written and spoken English and Urdu',
  'Able to plan your own work and meet deadlines',
  'A portfolio, GitHub or examples of past work is a plus',
  'Bachelor’s degree in a related field (or equivalent experience)',
].join('\n')

const CANDIDATES = [
  ['Ali Raza', 'ali@kaamyab.pk', 'Frontend developer · Vue & Laravel'],
  ['Ayesha Khan', 'ayesha@example.pk', 'UI/UX designer'],
  ['Hamza Iqbal', 'hamza@example.pk', 'Full-stack developer'],
  ['Fatima Noor', 'fatima@example.pk', 'Backend engineer (PHP)'],
  ['Usman Tariq', 'usman@example.pk', 'Junior web developer'],
  ['Zainab Ahmed', 'zainab@example.pk', 'Product designer'],
  ['Bilal Hussain', 'bilal@example.pk', 'Software engineer'],
  ['Maryam Siddiqui', 'maryam@example.pk', 'QA engineer'],
  ['Saad Malik', 'saad@example.pk', 'DevOps engineer'],
  ['Hira Shah', 'hira@example.pk', 'Marketing specialist'],
]
const STATUS_ORDER = ['applied', 'under_review', 'shortlisted', 'interview', 'offered', 'hired']

function seed() {
  const d = {
    seq: {}, users: [], companies: [], categories: [], jobs: [], profiles: [], cvs: [], applications: [],
    saved: [], reports: [], activity: [], notifications: [], tokens: {}, resets: {},
  }
  const id = (k) => (d.seq[k] = (d.seq[k] || 0) + 1)
  const user = (name, email, role, extra = {}) => {
    const u = { id: id('users'), name, email, password: 'Password1', role, status: 'active', phone: '03' + String(100000000 + d.users.length * 7919137).slice(0, 9), avatar: null, created_at: ago(120 - d.users.length * 3), ...extra }
    d.users.push(u); return u
  }
  const admin = user('Kaamyab Admin', 'admin@kaamyab.pk', 'admin')
  const employers = COMPANIES.map((c, i) => user(i === 0 ? 'Sana Javed' : `${c.name.split(' ')[0]} HR`, i === 0 ? 'hr@techverse.pk' : `hr@${c.name.toLowerCase().replace(/[^a-z]/g, '')}.example.pk`, 'employer'))
  COMPANIES.forEach((c, i) => d.companies.push({ id: id('companies'), user_id: employers[i].id, ...c, status: i === 6 ? 'inactive' : 'active', logo: null, created_at: ago(110 - i * 9) }))
  CATEGORIES.forEach((name) => d.categories.push({ id: id('categories'), name, slug: name.toLowerCase().replace(/[^a-z]+/g, '-'), created_at: ago(200) }))
  JOBS.forEach(([ci, title, cat, type, min, max, days, status]) => {
    const c = d.companies[ci]
    d.jobs.push({
      id: id('jobs'), company_id: c.id, user_id: c.user_id, title, description: DESCRIPTION(title, c.name, c.location), requirements: REQUIREMENTS(title),
      category_id: d.categories[cat].id, job_type: type, location: c.location, salary_min: min, salary_max: max,
      deadline: status === 'closed' ? ahead(-3) : ahead(14 + (days * 3) % 25), status,
      approved_at: status === 'pending' ? null : ago(days - 0.2), rejection_reason: null, created_at: ago(days, 3), updated_at: ago(days),
    })
  })
  const cands = CANDIDATES.map(([name, email, headline], i) => {
    const u = user(name, email, 'candidate')
    d.profiles.push({
      id: id('profiles'), user_id: u.id, name, headline, summary: `${headline} with a focus on clean, accessible and well-tested work. Looking for a team where I can learn and grow.`,
      location: ['Lahore', 'Karachi', 'Islamabad', 'Rawalpindi', 'Faisalabad'][i % 5], linkedin: `https://linkedin.com/in/${email.split('@')[0]}`,
      skills: i === 0 ? ['Vue.js', 'JavaScript', 'Laravel', 'MySQL', 'Tailwind CSS', 'Git'] : ['Communication', 'Teamwork', headline.split(' ')[0]],
      education: [{ degree: 'BS Computer Science', institute: ['UCP Lahore', 'FAST NUCES', 'COMSATS', 'UET Lahore', 'NUST'][i % 5], start_year: 2022, end_year: 2026 }, { inter: 'Pre-Engineering', institute: 'Punjab Group of Colleges', start_year: 2020, end_year: 2022 }],
      experience: i === 0 ? [{ title: 'Frontend Intern', company: 'CodeCraft Studio', start_date: '2025-06-01', end_date: '2025-09-30', description: 'Built Vue 3 dashboards and connected them to Laravel APIs.' }] : [],
      created_at: ago(60),
    })
    d.cvs.push({ id: id('cvs'), user_id: u.id, original_name: `${name.replace(/ /g, '_')}_CV.pdf`, size: 182000 + i * 9000, mime: 'application/pdf', is_current: true, data: null, created_at: ago(40) })
    return u
  })
  // second (older) CV for Ali
  d.cvs.push({ id: id('cvs'), user_id: cands[0].id, original_name: 'Ali_Raza_CV_2025.pdf', size: 151000, mime: 'application/pdf', is_current: false, data: null, created_at: ago(200) })

  const history = (status, created, employerName) => {
    const steps = status === 'rejected' ? ['applied', 'under_review', 'rejected'] : STATUS_ORDER.slice(0, STATUS_ORDER.indexOf(status) + 1)
    return steps.map((s, k) => ({ id: id('history'), previous_status: k ? steps[k - 1] : null, new_status: s, changed_by: { name: k ? employerName : 'Candidate' }, created_at: new Date(new Date(created).getTime() + k * DAY * 0.8).toISOString() }))
  }
  const apply = (job, cand, status, days) => {
    const created = ago(days, 2), emp = d.users.find((u) => u.id === job.user_id)
    const cv = d.cvs.find((c) => c.user_id === cand.id && c.is_current)
    d.applications.push({ id: id('applications'), job_id: job.id, user_id: cand.id, cv_id: cv?.id, cover_letter: `Dear hiring team,\n\nI’m excited to apply for the ${job.title} role. My background as a ${d.profiles.find((p) => p.user_id === cand.id).headline.toLowerCase()} fits what you are looking for, and I’d love to contribute to your team.\n\nKind regards,\n${cand.name}`, status, history: history(status, created, emp.name), created_at: created, updated_at: ago(Math.max(0, days - 1)) })
  }
  const tv = d.jobs.filter((j) => j.company_id === d.companies[0].id)
  const plan = [
    [0, 1, 'interview', 1], [0, 2, 'shortlisted', 1], [0, 3, 'under_review', 0.6], [0, 4, 'applied', 0.4], [0, 6, 'applied', 0.2], [0, 7, 'rejected', 1], [0, 8, 'offered', 1],
    [1, 3, 'interview', 2], [1, 6, 'applied', 1], [1, 2, 'under_review', 2], [1, 8, 'hired', 3],
    [2, 1, 'shortlisted', 4], [2, 5, 'applied', 3], [2, 9, 'under_review', 5],
    [4, 8, 'hired', 15], [4, 6, 'rejected', 17], [5, 9, 'applied', 7],
  ]
  plan.forEach(([j, c, st, days]) => apply(tv[j], cands[c], st, days))
  // Ali's own applications
  apply(tv[0], cands[0], 'shortlisted', 1)
  apply(d.jobs.find((j) => j.title.startsWith('Android')), cands[0], 'applied', 0.5)
  apply(d.jobs.find((j) => j.title.startsWith('Frontend Developer')), cands[0], 'interview', 9)
  apply(d.jobs.find((j) => j.title.startsWith('Business Analyst')), cands[0], 'rejected', 10)
  ;['Cloud Solutions', 'Data Analyst', 'Laravel Backend'].forEach((t, i) => d.saved.push({ user_id: cands[0].id, job_id: d.jobs.find((j) => j.title.startsWith(t)).id, created_at: ago(i + 1) }))

  const ali = cands[0]
  d.applications.filter((a) => a.user_id === ali.id && a.status !== 'applied').forEach((a, i) => {
    const job = d.jobs.find((j) => j.id === a.job_id)
    d.notifications.push({ id: id('notifications'), user_id: ali.id, type: 'ApplicationStatusChanged', data: { application_id: a.id, job_title: job.title, status: a.status }, read_at: i > 1 ? ago(1) : null, created_at: ago(i * 2 + 0.3) })
  })
  d.notifications.push({ id: id('notifications'), user_id: ali.id, type: 'Welcome', data: { message: 'Welcome to Kaamyab! Complete your profile to get noticed by employers.' }, read_at: ago(30), created_at: ago(60) })

  d.reports.push(
    { id: id('reports'), job_id: d.jobs.find((j) => j.title.startsWith('Sales Executive')).id, user_id: cands[4].id, reason: 'The job asks for a registration fee before the interview.', status: 'pending', reviewer: null, reviewed_at: null, created_at: ago(1) },
    { id: id('reports'), job_id: d.jobs.find((j) => j.title.startsWith('Customer Support')).id, user_id: cands[3].id, reason: 'Salary shown does not match what the recruiter said on the phone.', status: 'pending', reviewer: null, reviewed_at: null, created_at: ago(2) },
    { id: id('reports'), job_id: d.jobs.find((j) => j.title.startsWith('Graphic')).id, user_id: cands[1].id, reason: 'Duplicate posting.', status: 'dismissed', reviewer: { name: admin.name }, reviewed_at: ago(3), created_at: ago(5) },
  )
  const act = (who, event, description, subject_type, subject_id, days) => d.activity.push({ id: id('activity'), causer: { id: who.id, name: who.name, email: who.email }, user: { id: who.id, name: who.name }, event, action: event, description, subject_type, subject_id, created_at: ago(days) })
  act(employers[0], 'created', 'Posted the job “QA Automation Intern”', 'Job', tv[3].id, 2)
  act(cands[0], 'applied', 'Applied for “Senior Vue.js Developer”', 'Application', 1, 1)
  act(employers[0], 'updated', 'Moved an application to Interview', 'Application', 1, 0.8)
  act(admin, 'approved', 'Approved the job “Senior Vue.js Developer”', 'Job', tv[0].id, 1)
  act(cands[4], 'reported', 'Reported the job “Sales Executive”', 'Report', 1, 1)
  act(admin, 'updated', 'Set Pixel Bazaar to inactive', 'Company', 7, 4)
  act(employers[3], 'created', 'Posted the job “Android Developer (Kotlin)”', 'Job', 13, 1)
  return d
}

let cache = null
export function db() {
  if (cache) return cache
  try { cache = JSON.parse(localStorage.getItem(KEY)) } catch { cache = null }
  if (!cache?.users) { cache = seed(); save() }
  return cache
}
export function save() {
  try { localStorage.setItem(KEY, JSON.stringify(cache)) } catch { /* storage full: data stays in memory for this visit */ }
}
export const nextId = (k) => (db().seq[k] = (db().seq[k] || 0) + 1)
export const now = () => new Date().toISOString()
