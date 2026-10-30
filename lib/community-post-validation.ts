const TITLE_MIN_LENGTH = 5;
const TITLE_MAX_LENGTH = 120;
const BODY_MIN_LENGTH = 20;
const BODY_MAX_LENGTH = 10_000;
const TARGET_MAX_LENGTH = 80;

export type DiscussionFieldErrors = {
  title?: string;
  body?: string;
  target?: string;
};

export type DiscussionTarget =
  | { kind: "ship"; id: string }
  | { kind: "site"; id: string }
  | null;

export type ValidatedDiscussionInput = {
  title: string;
  body: string;
  target: DiscussionTarget;
};

export type DiscussionValidationResult =
  | { success: true; data: ValidatedDiscussionInput }
  | { success: false; fieldErrors: DiscussionFieldErrors };

export const readSingleFormString = (formData: FormData, field: string) => {
  const values = formData.getAll(field);

  if (values.length !== 1 || typeof values[0] !== "string") return null;

  return values[0];
};

const normalizeTitle = (value: string) => value.trim().replace(/\s+/g, " ");

const normalizeBody = (value: string) => value.replace(/\r\n?/g, "\n").trim();

const parseTarget = (value: string): DiscussionTarget | undefined => {
  if (!value) return null;
  if (value.length > TARGET_MAX_LENGTH) return undefined;

  const match = /^(ship|site):([a-zA-Z0-9_-]{1,64})$/.exec(value);

  if (!match) return undefined;

  const [, kind, id] = match;

  return kind === "ship" ? { kind, id } : { kind: "site", id };
};

export function validateDiscussionFormData(formData: FormData): DiscussionValidationResult {
  const submittedTitle = readSingleFormString(formData, "title");
  const submittedBody = readSingleFormString(formData, "body");
  const submittedTarget = readSingleFormString(formData, "target");
  const title = submittedTitle === null ? "" : normalizeTitle(submittedTitle);
  const body = submittedBody === null ? "" : normalizeBody(submittedBody);
  const target = submittedTarget === null ? undefined : parseTarget(submittedTarget);
  const fieldErrors: DiscussionFieldErrors = {};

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
    return { success: false, fieldErrors };
  }

  return {
    success: true,
    data: {
      title,
      body,
      target: target ?? null,
    },
  };
}
