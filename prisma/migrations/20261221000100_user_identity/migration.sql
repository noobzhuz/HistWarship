BEGIN;

ALTER TABLE public."UserProfile"
  ADD COLUMN "username" VARCHAR(24),
  ADD COLUMN "bioPublic" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "joinDatePublic" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN "postListPublic" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN "commentListPublic" BOOLEAN NOT NULL DEFAULT true,
  ADD CONSTRAINT "UserProfile_username_format" CHECK (
    username IS NULL OR (
      username COLLATE "C" ~ '^[a-z0-9_]{3,24}$'
      AND username NOT IN ('admin','administrator','support','official','system','moderator','root','api','auth','settings','account','help','warshipexplorer')
    )
  );

-- Existing rows retain false. Only future inserts default to public.
ALTER TABLE public."UserProfile" ALTER COLUMN "bioPublic" SET DEFAULT true;
CREATE UNIQUE INDEX "UserProfile_username_key" ON public."UserProfile" (username);

CREATE FUNCTION public.prevent_username_change() RETURNS trigger
LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  IF OLD.username IS NOT NULL AND NEW.username IS DISTINCT FROM OLD.username THEN
    RAISE EXCEPTION 'Username already claimed' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.prevent_username_change() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER "UserProfile_username_immutable"
  BEFORE UPDATE OF username ON public."UserProfile"
  FOR EACH ROW EXECUTE FUNCTION public.prevent_username_change();

COMMIT;
