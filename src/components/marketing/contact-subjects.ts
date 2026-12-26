/** Values reach the enquiry inbox as the email subject, so keep them stable. */
export const CONTACT_SUBJECTS = ['Registration', 'Technical', 'General', 'Group Booking', 'Faculty / Teach With Us'] as const;

/** Short names for links such as /contact?about=teaching. */
export const SUBJECT_BY_TOPIC: Record<string, string> = {
  teaching: 'Faculty / Teach With Us',
  groups: 'Group Booking',
  dates: 'General',
};
