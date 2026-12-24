BEGIN;
SET LOCAL search_path = public;

-- CreateEnum
CREATE TYPE "IntentKind" AS ENUM ('FAVORITE', 'WANT_TO_VISIT');

-- CreateTable
CREATE TABLE "PersonalCollection" (
    "ownerId" UUID NOT NULL,
    "revision" UUID NOT NULL,
    "favoritesPublic" BOOLEAN NOT NULL DEFAULT false,
    "wantToVisitPublic" BOOLEAN NOT NULL DEFAULT false,
    "visitedPublic" BOOLEAN NOT NULL DEFAULT false,
    "visitDatesPublic" BOOLEAN NOT NULL DEFAULT false,
    "visitHistoryPublic" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "PersonalCollection_pkey" PRIMARY KEY ("ownerId")
);

-- CreateTable
CREATE TABLE "ShipIntent" (
    "ownerId" UUID NOT NULL,
    "kind" "IntentKind" NOT NULL,
    "shipId" TEXT NOT NULL,
    "addedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ShipIntent_pkey" PRIMARY KEY ("ownerId","kind","shipId")
);

-- CreateTable
CREATE TABLE "SiteIntent" (
    "ownerId" UUID NOT NULL,
    "kind" "IntentKind" NOT NULL,
    "siteId" TEXT NOT NULL,
    "addedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SiteIntent_pkey" PRIMARY KEY ("ownerId","kind","siteId")
);

-- CreateTable
CREATE TABLE "Visit" (
    "id" TEXT NOT NULL,
    "ownerId" UUID NOT NULL,
    "siteId" TEXT NOT NULL,
    "visitedOn" DATE,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Visit_notes_length" CHECK (char_length("notes") <= 2000),
    CONSTRAINT "Visit_day_range" CHECK ("visitedOn" BETWEEN DATE '0001-01-01' AND DATE '9999-12-31'),
    CONSTRAINT "Visit_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VisitShip" (
    "visitId" TEXT NOT NULL,
    "shipId" TEXT NOT NULL,
    "addedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "VisitShip_pkey" PRIMARY KEY ("visitId","shipId")
);

-- CreateIndex
CREATE INDEX "ShipIntent_shipId_idx" ON "ShipIntent"("shipId");

-- CreateIndex
CREATE INDEX "SiteIntent_siteId_idx" ON "SiteIntent"("siteId");

-- CreateIndex
CREATE INDEX "Visit_ownerId_siteId_visitedOn_id_idx" ON "Visit"("ownerId", "siteId", "visitedOn", "id");

-- CreateIndex
CREATE INDEX "Visit_ownerId_visitedOn_id_idx" ON "Visit"("ownerId", "visitedOn", "id");

-- CreateIndex
CREATE INDEX "Visit_siteId_idx" ON "Visit"("siteId");

-- CreateIndex
CREATE INDEX "VisitShip_shipId_visitId_idx" ON "VisitShip"("shipId", "visitId");

-- AddForeignKey
ALTER TABLE "PersonalCollection" ADD CONSTRAINT "PersonalCollection_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "UserProfile"("id") ON DELETE CASCADE ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "ShipIntent" ADD CONSTRAINT "ShipIntent_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "PersonalCollection"("ownerId") ON DELETE CASCADE ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "ShipIntent" ADD CONSTRAINT "ShipIntent_shipId_fkey" FOREIGN KEY ("shipId") REFERENCES "Ship"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "SiteIntent" ADD CONSTRAINT "SiteIntent_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "PersonalCollection"("ownerId") ON DELETE CASCADE ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "SiteIntent" ADD CONSTRAINT "SiteIntent_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "MuseumSite"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "Visit" ADD CONSTRAINT "Visit_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "PersonalCollection"("ownerId") ON DELETE CASCADE ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "Visit" ADD CONSTRAINT "Visit_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "MuseumSite"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "VisitShip" ADD CONSTRAINT "VisitShip_visitId_fkey" FOREIGN KEY ("visitId") REFERENCES "Visit"("id") ON DELETE CASCADE ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "VisitShip" ADD CONSTRAINT "VisitShip_shipId_fkey" FOREIGN KEY ("shipId") REFERENCES "Ship"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- A saved event cannot be reassigned to a different person or museum.
CREATE FUNCTION public.guard_visit_origin() RETURNS trigger
LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
BEGIN
  IF NEW."ownerId" IS DISTINCT FROM OLD."ownerId" OR NEW."siteId" IS DISTINCT FROM OLD."siteId" THEN
    RAISE EXCEPTION 'Visit origin is immutable' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER "Visit_origin" BEFORE UPDATE OF "ownerId", "siteId" ON public."Visit"
FOR EACH ROW EXECUTE FUNCTION public.guard_visit_origin();

-- Check association only at insertion. A permanent composite FK would invalidate
-- historical visits on relocation. SHARE serializes this check with a ship move.
CREATE FUNCTION public.guard_visit_ship() RETURNS trigger
LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
BEGIN
  IF TG_OP = 'UPDATE' THEN
    IF NEW."visitId" IS DISTINCT FROM OLD."visitId" OR NEW."shipId" IS DISTINCT FROM OLD."shipId" THEN
      RAISE EXCEPTION 'Visit membership keys are immutable' USING ERRCODE = '23514';
    END IF;
    RETURN NEW;
  END IF;
  PERFORM 1 FROM public."Ship" s JOIN public."Visit" v ON v."siteId" = s."siteId"
    WHERE s.id = NEW."shipId" AND v.id = NEW."visitId" FOR SHARE OF s;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Ship and visit museum must match' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER "VisitShip_association" BEFORE INSERT OR UPDATE OF "visitId", "shipId" ON public."VisitShip"
FOR EACH ROW EXECUTE FUNCTION public.guard_visit_ship();

ALTER TABLE public."PersonalCollection" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."ShipIntent" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."SiteIntent" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."Visit" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."VisitShip" ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public."PersonalCollection", public."ShipIntent", public."SiteIntent",
  public."Visit", public."VisitShip" FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TYPE public."IntentKind" FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.guard_visit_origin(), public.guard_visit_ship()
  FROM PUBLIC, anon, authenticated;

COMMIT;
