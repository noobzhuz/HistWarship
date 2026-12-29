BEGIN;

CREATE TABLE public."ModerationAction" (
    "id" BIGSERIAL PRIMARY KEY,
    "actorId" UUID NOT NULL REFERENCES public."UserProfile"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    "postId" TEXT NOT NULL REFERENCES public."Post"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    "commentId" TEXT REFERENCES public."Comment"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    "action" TEXT NOT NULL,
    "previousStatus" public."ContentStatus" NOT NULL,
    "newStatus" public."ContentStatus" NOT NULL,
    "revision" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ModerationAction_transition" CHECK (
        ("action" = 'REMOVE' AND "previousStatus" = 'PUBLISHED' AND "newStatus" = 'HIDDEN')
        OR ("action" = 'RESTORE' AND "previousStatus" = 'HIDDEN' AND "newStatus" = 'PUBLISHED')
    )
);

CREATE INDEX "ModerationAction_postId_commentId_id_idx" ON public."ModerationAction" ("postId", "commentId", "id");
CREATE INDEX "ModerationAction_commentId_id_idx" ON public."ModerationAction" ("commentId", "id");
CREATE INDEX "ModerationAction_actorId_createdAt_idx" ON public."ModerationAction" ("actorId", "createdAt");

ALTER TABLE public."ModerationAction" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public."ModerationAction" FROM PUBLIC, anon, authenticated;
REVOKE ALL ON SEQUENCE public."ModerationAction_id_seq" FROM PUBLIC, anon, authenticated;

CREATE FUNCTION public.protect_moderation_history() RETURNS trigger
LANGUAGE plpgsql SET search_path = pg_catalog AS $$
BEGIN
    RAISE EXCEPTION 'Moderation history is append-only';
END;
$$;
REVOKE EXECUTE ON FUNCTION public.protect_moderation_history() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER protect_moderation_history BEFORE UPDATE OR DELETE OR TRUNCATE
ON public."ModerationAction" FOR EACH STATEMENT EXECUTE FUNCTION public.protect_moderation_history();

COMMIT;
