/** Starting points for job posts and candidate messages. Edit before using. */
export const JOB_TEMPLATES = [
  {
    key: 'software-developer', name: 'Software developer',
    title: 'Software Developer', job_type: 'full_time',
    description: 'We are looking for a software developer to build and maintain our products. You will work with the team to plan features, write clean code, review changes and fix issues.',
    requirements: 'Experience building web applications\nGood knowledge of at least one backend or frontend framework\nComfortable with Git and code review\nClear communication',
  },
  {
    key: 'marketing', name: 'Marketing executive',
    title: 'Marketing Executive', job_type: 'full_time',
    description: 'We are looking for a marketing executive to plan and run campaigns, create content for our channels and report on what works.',
    requirements: 'Experience with social media or digital campaigns\nStrong writing skills\nAbility to read campaign results and act on them',
  },
  {
    key: 'intern', name: 'Internship',
    title: 'Intern', job_type: 'internship',
    description: 'This internship gives students and recent graduates practical experience. You will be paired with a mentor and work on real tasks with the team.',
    requirements: 'Currently studying or recently graduated in a related field\nEager to learn\nAvailable for the full internship period',
  },
]

export const MESSAGE_TEMPLATES = [
  { name: 'Interview invitation', text: 'Hello [name],\n\nThank you for applying for the [job] position. We would like to invite you to an interview on [date and time]. Please reply to confirm.\n\nKind regards,\n[company]' },
  { name: 'Request more information', text: 'Hello [name],\n\nThank you for your application for [job]. Could you please share [documents or details]?\n\nKind regards,\n[company]' },
  { name: 'Offer', text: 'Hello [name],\n\nWe are pleased to offer you the [job] position. The details of the offer are: [salary, start date, conditions]. Please reply by [date].\n\nKind regards,\n[company]' },
  { name: 'Not selected', text: 'Hello [name],\n\nThank you for the time you gave to your application for [job]. We have decided to move forward with other candidates. We wish you the best in your search.\n\nKind regards,\n[company]' },
]
