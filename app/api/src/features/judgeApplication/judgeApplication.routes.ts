import { organizerProcedure, requireAuth, requireEvent } from '../../common/common.middleware';
import { t } from '../../core/trpc';
import {
  getJudgeFileUrl,
  getMyJudgeApplication,
  listJudgeApplications,
  submitJudgeApplication,
  updateJudgeApplicationStatus,
  uploadJudgeFile
} from './judgeApplication.controller';
import {
  judgeApplicationStatusSchema,
  judgeApplicationSubmitSchema,
  judgeFileUploadSchema,
  judgeFileUrlSchema
} from './judgeApplication.schemas';

const applicantProcedure = t.procedure.use(requireAuth).use(requireEvent);

export const judgeApplicationRouter = t.router({
  me: applicantProcedure.query(({ ctx }) => getMyJudgeApplication(ctx.user!.id, ctx.event.id)),

  uploadFile: applicantProcedure
    .input(judgeFileUploadSchema)
    .mutation(({ ctx, input }) => uploadJudgeFile(ctx.user!.id, ctx.event.id, input)),

  submit: applicantProcedure
    .input(judgeApplicationSubmitSchema)
    .mutation(({ ctx, input }) => submitJudgeApplication(ctx.user!.id, ctx.event.id, input)),

  // organizer-only review
  listByEvent: organizerProcedure.query(({ ctx }) => listJudgeApplications(ctx.event!.id)),

  updateStatus: organizerProcedure
    .input(judgeApplicationStatusSchema)
    .mutation(({ ctx, input }) =>
      updateJudgeApplicationStatus(ctx.event!.id, input.judgeApplicationId, input.status)
    ),

  fileUrl: organizerProcedure
    .input(judgeFileUrlSchema)
    .query(({ ctx, input }) => getJudgeFileUrl(ctx.event!.id, input.judgeApplicationId, input.kind))
});
