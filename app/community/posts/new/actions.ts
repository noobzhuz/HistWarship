"use server";

import { ContentStatus, PostType, Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const TITLE_MIN_LENGTH = 5;
const TITLE_MAX_LENGTH = 120;
const BODY_MIN_LENGTH = 20;
const BODY_MAX_LENGTH = 10_000;
const TARGET_MAX_LENGTH = 80;

const ONE_MINUTE_MS = 60 * 1000;
const TEN_MINUTES_MS = 10 * ONE_MINUTE_MS;
const ONE_HOUR_MS = 60 * ONE_MINUTE_MS;
const ONE_DAY_MS = 24 * ONE_HOUR_MS;

type FieldErrors = {
  title?: string;
  body?: string;
  target?: string;
};

export type CreateDiscussionState = {
  message: string | null;
  fieldErrors: FieldErrors;
};

type ParsedTarget =
  | { kind: "ship"; id: string }
  | { kind: "site"; id: string }
  | null;

type SubmissionErrorCode = "account" | "duplicate" | "rate-limit" | "target";

class SubmissionError extends Error {
  constructor(readonly code: SubmissionErrorCode) {
    super(code);
    this.name = "SubmissionError";
  }
}

const readSingleString = (formData: FormData, field: string) => {
  const values = formData.getAll(field);

  if (values.length !== 1 || typeof values[0] !== "string") return null;

  return values[0];
};

const normalizeTitle = (value: string) => value.trim().replace(/\s+/g, " ");

const normalizeBody = (value: string) => value.replace(/\r\n?/g, "\n").trim();

const normalizeForDuplicateCheck = (value: string) =>
  value.trim().toLocaleLowerCase("en").replace(/\s+/g, " ");

const parseTarget = (value: string): ParsedTarget | undefined => {
  if (!value) return null;
  if (value.length > TARGET_MAX_LENGTH) return undefined;

  const match = /^(ship|site):([a-zA-Z0-9_-]{1,64})$/.exec(value);

  if (!match) return undefined;

  const [, kind, id] = match;

  return kind === "ship" ? { kind, id } : { kind: "site", id };
};

const errorState = (
  message: string,
  fieldErrors: FieldErrors = {},
): CreateDiscussionState => ({
  message,
  fieldErrors,
});

const safeErrorDetails = (error: unknown) => {
  if (!error || typeof error !== "object") return { name: "UnknownError" };

  const candidate = error as { name?: unknown; code?: unknown };

  return {
    name: typeof candidate.name === "string" ? candidate.name : "UnknownError",
    code: typeof candidate.code === "string" ? candidate.code : undefined,
  };
};

export async function createDiscussion(
  previousState: CreateDiscussionState,
  formData: FormData,
): Promise<CreateDiscussionState> {
  void previousState;

  const submittedTitle = readSingleString(formData, "title");
  const submittedBody = readSingleString(formData, "body");
  const submittedTarget = readSingleString(formData, "target");
  const website = readSingleString(formData, "website");

  let userId: string;

  try {
    ({ id: userId } = await requireUser());
  } catch {
    return errorState("Your account or session could not be verified. Please sign in again.");
  }

  if (website === null || website.trim()) {
    return errorState("We could not publish this discussion. Please try again.");
  }

  const fieldErrors: FieldErrors = {};
  const title = submittedTitle === null ? "" : normalizeTitle(submittedTitle);
  const body = submittedBody === null ? "" : normalizeBody(submittedBody);
  const target = submittedTarget === null ? undefined : parseTarget(submittedTarget);

  if (title.includes("\0")) {
    fieldErrors.title = "Title contains an unsupported character.";
  } else if (title.length < TITLE_MIN_LENGTH) {
    fieldErrors.title = `Title must be at least ${TITLE_MIN_LENGTH} characters.`;
  } else if (title.length > TITLE_MAX_LENGTH) {
    fieldErrors.title = `Title must be ${TITLE_MAX_LENGTH} characters or fewer.`;
  }

  if (body.includes("\0")) {
    fieldErrors.body = "Body contains an unsupported character.";
  } else if (body.length < BODY_MIN_LENGTH) {
    fieldErrors.body = `Body must be at least ${BODY_MIN_LENGTH} characters.`;
  } else if (body.length > BODY_MAX_LENGTH) {
    fieldErrors.body = `Body must be ${BODY_MAX_LENGTH.toLocaleString("en")} characters or fewer.`;
  }

  if (target === undefined) {
    fieldErrors.target = "Choose a valid ship, museum site, or general discussion.";
  }

  if (Object.keys(fieldErrors).length > 0) {
    return errorState("Review the highlighted fields and try again.", fieldErrors);
  }

  const now = new Date();
  let postId: string;

  try {
    const post = await prisma.$transaction(
      async (transaction) => {
        const profile = await transaction.userProfile.findUnique({
          where: { id: userId },
          select: { id: true },
        });

        if (!profile) throw new SubmissionError("account");

        let shipId: string | null = null;
        let siteId: string | null = null;

        if (target?.kind === "ship") {
          const ship = await transaction.ship.findUnique({
            where: { id: target.id },
            select: { id: true },
          });

          if (!ship) throw new SubmissionError("target");
          shipId = ship.id;
        } else if (target?.kind === "site") {
          const site = await transaction.museumSite.findUnique({
            where: { id: target.id },
            select: { id: true },
          });

          if (!site) throw new SubmissionError("target");
          siteId = site.id;
        }

        const duplicateCandidates = await transaction.post.findMany({
          where: {
            authorId: userId,
            createdAt: { gte: new Date(now.getTime() - TEN_MINUTES_MS) },
          },
          select: {
            title: true,
            body: true,
          },
        });
        const normalizedTitle = normalizeForDuplicateCheck(title);
        const normalizedBody = normalizeForDuplicateCheck(body);
        const isDuplicate = duplicateCandidates.some(
          (candidate) =>
            normalizeForDuplicateCheck(candidate.title) === normalizedTitle &&
            normalizeForDuplicateCheck(candidate.body) === normalizedBody,
        );

        if (isDuplicate) throw new SubmissionError("duplicate");

        const [latestPost, postsInLastHour, postsInLastDay] = await Promise.all([
          transaction.post.findFirst({
            where: { authorId: userId },
            select: { createdAt: true },
            orderBy: { createdAt: "desc" },
          }),
          transaction.post.count({
            where: {
              authorId: userId,
              createdAt: { gte: new Date(now.getTime() - ONE_HOUR_MS) },
            },
          }),
          transaction.post.count({
            where: {
              authorId: userId,
              createdAt: { gte: new Date(now.getTime() - ONE_DAY_MS) },
            },
          }),
        ]);

        if (
          (latestPost && latestPost.createdAt > new Date(now.getTime() - ONE_MINUTE_MS)) ||
          postsInLastHour >= 5 ||
          postsInLastDay >= 20
        ) {
          throw new SubmissionError("rate-limit");
        }

        return transaction.post.create({
          data: {
            title,
            body,
            type: PostType.DISCUSSION,
            status: ContentStatus.PUBLISHED,
            authorId: userId,
            shipId,
            siteId,
          },
          select: { id: true },
        });
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );

    postId = post.id;
  } catch (error) {
    if (error instanceof SubmissionError) {
      if (error.code === "account") {
        return errorState("Your account or session could not be verified. Please sign in again.");
      }

      if (error.code === "target") {
        return errorState(
          "The selected related place is no longer available.",
          { target: "Choose another ship, museum site, or general discussion." },
        );
      }

      if (error.code === "duplicate") {
        return errorState("You recently published the same discussion. Please review your existing post.");
      }

      return errorState("You are posting too quickly. Please wait and try again later.");
    }

    const errorDetails = safeErrorDetails(error);

    if (errorDetails.code === "P2034") {
      return errorState("Another submission was processed at the same time. Please wait a moment and try again.");
    }

    console.error("Discussion creation failed.", errorDetails);
    return errorState("We could not publish this discussion. Please wait a moment and try again.");
  }

  revalidatePath("/");
  revalidatePath("/community");
  revalidatePath(`/community/posts/${postId}`);
  redirect(`/community/posts/${postId}`);
}
