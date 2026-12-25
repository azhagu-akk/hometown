export const ROLES = {
  USER: 'USER',
  MODERATOR: 'MODERATOR',
  COMMUNITY_ADMIN: 'COMMUNITY_ADMIN',
  SUPER_ADMIN: 'SUPER_ADMIN',
};

export const COMMUNITY_TYPES = [
  { value: 'VILLAGE', label: 'Village' },
  { value: 'TOWN', label: 'Town' },
  { value: 'CITY', label: 'City' },
  { value: 'DISTRICT', label: 'District' },
  { value: 'REGIONAL', label: 'Regional Community' },
];

export const POST_TYPES = [
  { value: 'GENERAL', label: 'General Post' },
  { value: 'ANNOUNCEMENT', label: 'Announcement' },
  { value: 'QUESTION', label: 'Question' },
  { value: 'DISCUSSION', label: 'Discussion' },
  { value: 'LOCAL_NEWS', label: 'Local News' },
  { value: 'CULTURAL', label: 'Cultural Post' },
  { value: 'EVENT_UPDATE', label: 'Event Update' },
  { value: 'INITIATIVE', label: 'Community Initiative' },
];

export const POST_CATEGORIES = [
  'General',
  'Culture',
  'Local News',
  'Education',
  'Village Development',
  'Sports',
  'Social Service',
  'Food',
  'Heritage',
];

export const EVENT_CATEGORIES = [
  'Cultural Festival',
  'Village Celebration',
  'Community Meeting',
  'Sports Event',
  'Educational Program',
  'Blood Donation Camp',
  'Social Service',
  'Religious & Traditional',
  'Local Competition',
  'Other',
];

export const REPORT_REASONS = [
  { value: 'SPAM', label: 'Spam or misleading promotion' },
  { value: 'HARASSMENT', label: 'Harassment or bullying' },
  { value: 'HATE_SPEECH', label: 'Hate speech or discrimination' },
  { value: 'FALSE_INFO', label: 'False or unverified information' },
  { value: 'INAPPROPRIATE', label: 'Inappropriate content' },
  { value: 'IMPERSONATION', label: 'Impersonation' },
  { value: 'OTHER', label: 'Other' },
];

export const CATEGORY_SCOPE_COLORS = {
  POST: '#0284c7',      // Sky Blue
  COMMUNITY: '#059669', // Emerald Green
  EVENT: '#ea580c',     // Warm Orange
  GENERAL: '#7c3aed',   // Violet
};

export const INDIAN_STATES = [
  'Tamil Nadu',
  'Kerala',
  'Karnataka',
  'Andhra Pradesh',
  'Telangana',
  'Maharashtra',
  'Delhi',
  'Gujarat',
  'West Bengal',
  'Rajasthan',
  'Uttar Pradesh',
  'Punjab',
];
