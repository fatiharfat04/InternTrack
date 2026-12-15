export type UserRole = 'student' | 'company' | 'admin';

export type EducationLevel = 'SMA/MA' | 'SMK' | 'Diploma' | 'Sarjana (S1)';
export type EducationStatus = 'Sedang menempuh' | 'Sudah lulus';

export type VerificationStatus = 'Pending' | 'Approved' | 'Rejected';
export type JobStatus = 'Draft' | 'Published' | 'Closed';
export type WorkMode = 'Remote' | 'Hybrid' | 'Onsite';
export type CompensationType = 'Paid' | 'Unpaid';

export type ApplicationStatus =
  | 'Submitted'
  | 'Reviewing'
  | 'Shortlisted'
  | 'Interview'
  | 'Accepted'
  | 'Rejected'
  | 'Withdrawn';

export type ErrorCode = '403' | '404' | '419' | '429' | '500';

export type AppRoute =
  | 'public-jobs'
  | 'job-detail'
  | 'login'
  | 'register'
  | 'student-dashboard'
  | 'student-applications'
  | 'student-interviews'
  | 'student-edu-profile'
  | 'account-profile'
  | 'notifications'
  | 'company-dashboard'
  | 'company-jobs'
  | 'company-applicants'
  | 'company-calendar'
  | 'company-profile'
  | 'admin-dashboard'
  | 'admin-users'
  | 'admin-companies'
  | 'admin-categories'
  | 'admin-monitoring'
  | 'admin-statistics'
  | 'error';

export interface User {
  id: string;
  name: string;
  email: string;
  password: string;
  role: UserRole;
  isActive: boolean;
  avatarUrl?: string;
  createdAt: string;
}

export interface StudentProfile {
  id: string;
  userId: string;
  educationLevel: EducationLevel | '';
  educationStatus: EducationStatus | '';
  institution: string;
  major: string;
  studentNumber: string; // Optional: NIS, NISN, or NIM
  currentPeriod: string; // Class (SMA/SMK) or Semester (Diploma/S1)
  graduationYear: string; // When graduated
  gradeOrGpa: string; // Optional: 0-100 or 0.00-4.00
  phone: string;
  updatedAt: string;
}

export interface Company {
  id: string;
  userId: string;
  name: string;
  description: string;
  address: string;
  website: string;
  whatsappNumber: string;
  contactEmail: string;
  verificationStatus: VerificationStatus;
  submittedForReview: boolean;
  submittedAt?: string;
  verifiedAt?: string;
  rejectionReason?: string;
  logoInitials: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
}

export interface Job {
  id: string;
  companyId: string;
  categoryId: string;
  title: string;
  description: string;
  requirements: string;
  location: string;
  workMode: WorkMode;
  compensationType: CompensationType;
  allowanceAmount?: number;
  quota: number;
  durationMonths: number;
  deadline: string; // YYYY-MM-DD
  status: JobStatus;
  createdAt: string;
}

export interface Application {
  id: string;
  jobId: string;
  studentUserId: string;
  status: ApplicationStatus;
  cvFilename: string;
  cvSizeLabel: string;
  cvSummary: string;
  portfolioUrl?: string;
  coverLetter: string;
  appliedAt: string;
  updatedAt: string;
}

export interface ApplicationStatusHistory {
  id: string;
  applicationId: string;
  fromStatus?: ApplicationStatus;
  toStatus: ApplicationStatus;
  note?: string;
  changedByRole: 'student' | 'company' | 'system';
  changedByName: string;
  changedAt: string;
}

export interface Interview {
  id: string;
  applicationId: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  locationOrLink: string;
  notes?: string;
  createdAt: string;
}

export interface Notification {
  id: string;
  userId: string;
  title: string;
  description: string;
  isRead: boolean;
  createdAt: string;
  targetRoute?: AppRoute;
}

export interface InternTrackDatabase {
  users: User[];
  studentProfiles: StudentProfile[];
  companies: Company[];
  categories: Category[];
  jobs: Job[];
  applications: Application[];
  histories: ApplicationStatusHistory[];
  interviews: Interview[];
  notifications: Notification[];
}
