import { TRPCError } from '@trpc/server';
import prisma from '../../config/prismaClient';
import { supabase } from '../../config/supabase';
import type { JudgeApplicationSubmit, JudgeFileUpload } from './judgeApplication.schemas';

export const JUDGE_BUCKET = 'judge-applications';
const MAX_FILE_BYTES = 4 * 1024 * 1024;
const ALLOWED_TYPES: Record<JudgeFileUpload['kind'], string[]> = {
  resume: ['application/pdf'],
  headshot: ['image/jpeg', 'image/png', 'image/webp']
};

let bucketReady: Promise<void> | null = null;
function ensureBucket() {
  bucketReady ??= (async () => {
    const { data } = await supabase.storage.getBucket(JUDGE_BUCKET);
    if (!data) {
      const { error } = await supabase.storage.createBucket(JUDGE_BUCKET, { public: false });
      if (error && !/already exists/i.test(error.message)) {
        bucketReady = null;
        throw error;
      }
    }
  })();
  return bucketReady;
}

export async function uploadJudgeFile(userId: string, eventId: string, input: JudgeFileUpload) {
  if (!ALLOWED_TYPES[input.kind].includes(input.contentType)) {
    throw new TRPCError({
      code: 'BAD_REQUEST',
      message: input.kind === 'resume' ? 'Resume must be a PDF.' : 'Headshot must be JPG, PNG or WebP.'
    });
  }
  const bytes = Buffer.from(input.base64, 'base64');
  if (bytes.length === 0 || bytes.length > MAX_FILE_BYTES) {
    throw new TRPCError({ code: 'BAD_REQUEST', message: 'Files must be under 4 MB.' });
  }

  await ensureBucket();
  const ext = input.fileName.includes('.') ? input.fileName.split('.').pop()!.toLowerCase().replace(/[^a-z0-9]/g, '') : 'bin';
  const path = `${eventId}/${userId}/${input.kind}-${Date.now()}.${ext}`;
  const { error } = await supabase.storage
    .from(JUDGE_BUCKET)
    .upload(path, bytes, { contentType: input.contentType, upsert: true });
  if (error) {
    throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'Upload failed. Please try again.' });
  }
  return { path };
}

export async function submitJudgeApplication(userId: string, eventId: string, input: JudgeApplicationSubmit) {
  const prefix = `${eventId}/${userId}/`;
  if (!input.resumePath.startsWith(prefix) || !input.headshotPath.startsWith(prefix)) {
    throw new TRPCError({ code: 'BAD_REQUEST', message: 'Please upload your files again.' });
  }

  const existing = await prisma.judgeApplication.findUnique({
    where: { eventId_userId: { eventId, userId } }
  });
  if (existing) {
    throw new TRPCError({ code: 'CONFLICT', message: 'You have already applied as a judge.' });
  }

  return prisma.judgeApplication.create({
    data: {
      ...input,
      portfolioUrl: input.portfolioUrl || null,
      partialAvailability: input.partialAvailability || null,
      eventId,
      userId
    }
  });
}

export function getMyJudgeApplication(userId: string, eventId: string) {
  return prisma.judgeApplication.findUnique({ where: { eventId_userId: { eventId, userId } } });
}

export function listJudgeApplications(eventId: string) {
  return prisma.judgeApplication.findMany({ where: { eventId }, orderBy: { createdAt: 'desc' } });
}

export async function updateJudgeApplicationStatus(
  eventId: string,
  judgeApplicationId: string,
  status: 'pending' | 'rejected' | 'accepted' | 'waitlisted'
) {
  const application = await prisma.judgeApplication.findFirst({ where: { id: judgeApplicationId, eventId } });
  if (!application) throw new TRPCError({ code: 'NOT_FOUND', message: 'Judge application not found' });
  return prisma.judgeApplication.update({ where: { id: application.id }, data: { status } });
}

export async function getJudgeFileUrl(eventId: string, judgeApplicationId: string, kind: 'resume' | 'headshot') {
  const application = await prisma.judgeApplication.findFirst({ where: { id: judgeApplicationId, eventId } });
  if (!application) throw new TRPCError({ code: 'NOT_FOUND', message: 'Judge application not found' });
  const path = kind === 'resume' ? application.resumePath : application.headshotPath;
  const { data, error } = await supabase.storage.from(JUDGE_BUCKET).createSignedUrl(path, 60 * 10);
  if (error || !data) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'Could not open the file.' });
  return { url: data.signedUrl };
}
