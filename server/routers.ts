import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { TRPCError } from "@trpc/server";
import { nanoid } from "nanoid";
import { z } from "zod";
import {
  issueCategories,
  issuePriorities,
  issueStatuses,
  issueUrgencies,
} from "../drizzle/schema";
import {
  addCollegeStaff,
  createCampusIssue,
  createCollege,
  getCampusAnalytics,
  getCampusIssueWithUpdates,
  getCollegeAccess,
  getCollegeBySlug,
  leaveCampusFeedback,
  listCampusIssues,
  listCollegeStaff,
  listColleges,
  reopenCampusIssue,
  updateCampusIssueByStaff,
} from "./db";
import { systemRouter } from "./_core/systemRouter";
import {
  adminProcedure,
  protectedProcedure,
  publicProcedure,
  router,
} from "./_core/trpc";

async function withCampusDatabase<T>(operation: () => Promise<T>): Promise<T> {
  try {
    return await operation();
  } catch (error) {
    if (error instanceof TRPCError) throw error;
    console.error("[CampusFix] Database operation failed:", error);
    throw new TRPCError({
      code: "INTERNAL_SERVER_ERROR",
      message: "CampusFix could not save or load that information right now.",
    });
  }
}
const trackingId = z.string().trim().min(8).max(32);
const collegeSlug = z
  .string()
  .trim()
  .min(2)
  .max(80)
  .regex(
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    "Use lowercase letters, numbers, and hyphens."
  );

async function getAuthorizedCollege(
  user: { id: number; email: string | null; role: string },
  slug: string,
  requireManager = false
) {
  const access = await getCollegeAccess(
    slug,
    user.id,
    user.email,
    user.role === "admin"
  );
  if (!access)
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "You do not have staff access to this college workspace.",
    });
  if (requireManager && access.role !== "manager")
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "Only this college's manager can manage staff access.",
    });
  return access.college;
}

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),
  campus: router({
    colleges: publicProcedure.query(() =>
      withCampusDatabase(() => listColleges())
    ),
    staffAccess: publicProcedure
      .input(z.object({ collegeSlug }))
      .query(({ ctx, input }) =>
        withCampusDatabase(async () => {
          if (!ctx.user) return null;
          const access = await getCollegeAccess(
            input.collegeSlug,
            ctx.user.id,
            ctx.user.email,
            ctx.user.role === "admin"
          );
          return access
            ? {
                college: {
                  id: access.college.id,
                  name: access.college.name,
                  slug: access.college.slug,
                },
                role: access.role,
              }
            : null;
        })
      ),
    createCollege: adminProcedure
      .input(
        z.object({
          name: z.string().trim().min(2).max(180),
          slug: collegeSlug,
        })
      )
      .mutation(({ ctx, input }) =>
        withCampusDatabase(async () => {
          if (!ctx.user.email)
            throw new TRPCError({
              code: "BAD_REQUEST",
              message:
                "Your account needs an email address before it can manage a college.",
            });
          return createCollege({
            ...input,
            userId: ctx.user.id,
            email: ctx.user.email,
          });
        })
      ),
    addStaff: protectedProcedure
      .input(
        z.object({ collegeSlug, email: z.string().trim().email().max(320) })
      )
      .mutation(({ ctx, input }) =>
        withCampusDatabase(async () => {
          const college = await getAuthorizedCollege(
            ctx.user,
            input.collegeSlug,
            true
          );
          return addCollegeStaff(college.id, input.email);
        })
      ),
    staffMembers: protectedProcedure
      .input(z.object({ collegeSlug }))
      .query(({ ctx, input }) =>
        withCampusDatabase(async () => {
          const college = await getAuthorizedCollege(
            ctx.user,
            input.collegeSlug,
            true
          );
          return listCollegeStaff(college.id);
        })
      ),
    submit: publicProcedure
      .input(
        z.object({
          collegeSlug,
          category: z.enum(issueCategories),
          location: z.string().trim().min(2).max(160),
          description: z.string().trim().min(8).max(1200),
          urgency: z.enum(issueUrgencies),
        })
      )
      .mutation(({ input }) =>
        withCampusDatabase(async () => {
          const college = await getCollegeBySlug(input.collegeSlug);
          if (!college)
            throw new TRPCError({
              code: "NOT_FOUND",
              message: "Choose a valid college before submitting a report.",
            });
          const id = nanoid(16);
          await createCampusIssue({
            id,
            collegeId: college.id,
            category: input.category,
            location: input.location,
            description: input.description,
            urgency: input.urgency,
          });
          return { id, collegeSlug: college.slug };
        })
      ),
    track: publicProcedure
      .input(z.object({ collegeSlug, id: trackingId }))
      .query(({ input }) =>
        withCampusDatabase(async () => {
          const college = await getCollegeBySlug(input.collegeSlug);
          if (!college) return null;
          return getCampusIssueWithUpdates(input.id, college.id);
        })
      ),
    reopen: publicProcedure
      .input(z.object({ collegeSlug, id: trackingId }))
      .mutation(({ input }) =>
        withCampusDatabase(async () => {
          const college = await getCollegeBySlug(input.collegeSlug);
          if (!college || !(await reopenCampusIssue(input.id, college.id)))
            throw new TRPCError({
              code: "BAD_REQUEST",
              message:
                "Only an existing resolved report in this college can be reopened.",
            });
          return { success: true } as const;
        })
      ),
    feedback: publicProcedure
      .input(
        z.object({
          collegeSlug,
          id: trackingId,
          feedback: z.string().trim().min(2).max(500),
        })
      )
      .mutation(({ input }) =>
        withCampusDatabase(async () => {
          const college = await getCollegeBySlug(input.collegeSlug);
          if (
            !college ||
            !(await leaveCampusFeedback(input.id, college.id, input.feedback))
          )
            throw new TRPCError({
              code: "BAD_REQUEST",
              message:
                "Feedback can be added once after a report in this college is resolved.",
            });
          return { success: true } as const;
        })
      ),
    staffList: protectedProcedure
      .input(
        z.object({
          collegeSlug,
          status: z.enum(issueStatuses).optional(),
          category: z.enum(issueCategories).optional(),
          priority: z.enum(issuePriorities).optional(),
          search: z.string().trim().max(100).optional(),
        })
      )
      .query(({ ctx, input }) =>
        withCampusDatabase(async () => {
          const college = await getAuthorizedCollege(
            ctx.user,
            input.collegeSlug
          );
          return listCampusIssues({
            collegeId: college.id,
            status: input.status,
            category: input.category,
            priority: input.priority,
            search: input.search,
          });
        })
      ),
    staffDetail: protectedProcedure
      .input(z.object({ collegeSlug, id: trackingId }))
      .query(({ ctx, input }) =>
        withCampusDatabase(async () => {
          const college = await getAuthorizedCollege(
            ctx.user,
            input.collegeSlug
          );
          return getCampusIssueWithUpdates(input.id, college.id);
        })
      ),
    staffUpdate: protectedProcedure
      .input(
        z.object({
          collegeSlug,
          id: trackingId,
          status: z.enum(issueStatuses).optional(),
          priority: z.enum(issuePriorities).optional(),
          assignedTeam: z.string().trim().max(120).nullable().optional(),
          note: z.string().trim().max(900).optional(),
          estimateHours: z.number().int().min(1).max(720).nullable().optional(),
        })
      )
      .mutation(({ ctx, input }) =>
        withCampusDatabase(async () => {
          const college = await getAuthorizedCollege(
            ctx.user,
            input.collegeSlug
          );
          const issue = await updateCampusIssueByStaff({
            ...input,
            collegeId: college.id,
          });
          if (!issue)
            throw new TRPCError({
              code: "NOT_FOUND",
              message: "That report does not exist in this college.",
            });
          return issue;
        })
      ),
    analytics: protectedProcedure
      .input(z.object({ collegeSlug }))
      .query(({ ctx, input }) =>
        withCampusDatabase(async () => {
          const college = await getAuthorizedCollege(
            ctx.user,
            input.collegeSlug
          );
          return getCampusAnalytics(college.id);
        })
      ),
  }),
});

export type AppRouter = typeof appRouter;
