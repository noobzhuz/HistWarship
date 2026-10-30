const COMMENT_MAX_LENGTH = 2_000;

export type CommentFieldErrors = {
  body?: string;
};

export type CommentValidationResult =
  | { success: true; data: { body: string } }
  | { success: false; fieldErrors: CommentFieldErrors };

const readSingleString = (formData: FormData, field: string) => {
  const values = formData.getAll(field);

  if (values.length !== 1 || typeof values[0] !== "string") return null;

  return values[0];
};

const normalizeCommentBody = (value: string) => value.replace(/\r\n?/g, "\n").trim();

export const normalizeCommentForDuplicateCheck = (value: string) =>
  value.trim().toLocaleLowerCase("en").replace(/\s+/g, " ");

export function validateCommentFormData(formData: FormData): CommentValidationResult {
  const submittedBody = readSingleString(formData, "body");
  const body = submittedBody === null ? "" : normalizeCommentBody(submittedBody);
  const fieldErrors: CommentFieldErrors = {};

  if (body.includes("\0")) {
    fieldErrors.body = "Comment contains an unsupported character.";
  } else if (body.length === 0) {
    fieldErrors.body = "Comment cannot be empty.";
  } else if (body.length > COMMENT_MAX_LENGTH) {
    fieldErrors.body = `Comment must be ${COMMENT_MAX_LENGTH.toLocaleString("en")} characters or fewer.`;
  }

  if (fieldErrors.body) {
    return { success: false, fieldErrors };
  }

  return { success: true, data: { body } };
}
