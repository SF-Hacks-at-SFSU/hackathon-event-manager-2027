import { z } from 'zod';

export const JUDGE_EXPERTISE_AREAS = [
  'Web Development',
  'Mobile Apps',
  'AI / Machine Learning',
  'Game Development',
  'Cybersecurity',
  'Design / UI/UX',
  'Hardware / IoT',
  'Open Innovation / Other'
] as const;

export const JUDGE_FILE_KINDS = ['resume', 'headshot'] as const;

const requiredText = (message: string) => z.string().trim().min(1, message);

export const judgeApplicationSubmitSchema = z.object({
  fullName: requiredText('Full name is required'),
  phoneNumber: requiredText('Phone number is required'),
  email: z.email('Enter a valid email'),
  organization: requiredText('Company or organization is required'),
  jobTitle: requiredText('Job title is required'),
  linkedinUrl: z.url('Enter a valid URL'),
  portfolioUrl: z.union([z.url('Enter a valid URL'), z.literal('')]).optional(),
  resumePath: requiredText('Resume is required'),
  headshotPath: requiredText('Headshot is required'),
  gender: requiredText('Select an option'),
  raceEthnicity: requiredText('Select an option'),
  priorExperience: requiredText('This answer is required'),
  evaluationApproach: requiredText('This answer is required'),
  expertiseAreas: z.array(z.enum(JUDGE_EXPERTISE_AREAS)).min(1, 'Select at least one area'),
  whyGoodFit: requiredText('This answer is required'),
  whatYouEnjoy: requiredText('This answer is required'),
  availability: requiredText('Select an option'),
  partialAvailability: z.string().trim().optional(),
  closingCeremony: requiredText('Select an option'),
  signature: requiredText('Type your full name to sign')
});
export type JudgeApplicationSubmit = z.infer<typeof judgeApplicationSubmitSchema>;

// Files are sent base64-encoded; the API stores them in a private bucket.
export const judgeFileUploadSchema = z.object({
  kind: z.enum(JUDGE_FILE_KINDS),
  fileName: z.string().min(1).max(200),
  contentType: z.string().min(1).max(100),
  base64: z.string().min(1).max(6_000_000)
});
export type JudgeFileUpload = z.infer<typeof judgeFileUploadSchema>;

export const judgeApplicationStatusSchema = z.object({
  judgeApplicationId: z.uuid(),
  status: z.enum(['pending', 'rejected', 'accepted', 'waitlisted'])
});

export const judgeFileUrlSchema = z.object({ judgeApplicationId: z.uuid(), kind: z.enum(JUDGE_FILE_KINDS) });
