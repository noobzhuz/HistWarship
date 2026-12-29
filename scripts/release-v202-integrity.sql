-- One aggregate row. Run read-only before backup and after isolated restore.
SELECT
  (SELECT count(*) FROM auth.users) AS accounts,
  (SELECT count(*) FROM auth.identities) AS identities,
  (SELECT count(*) FROM auth.identities i LEFT JOIN auth.users u ON u.id=i.user_id WHERE u.id IS NULL) AS orphan_identities,
  (SELECT count(*) FROM auth.users u LEFT JOIN public."UserProfile" p ON p.id=u.id WHERE p.id IS NULL) AS missing_profiles,
  (SELECT count(*) FROM auth.users u LEFT JOIN public."UserProfile" p ON p.id=u.id WHERE p.id IS NULL AND u.last_sign_in_at IS NOT NULL) AS signed_in_missing_profiles,
  (SELECT count(*) FROM public."UserProfile" p LEFT JOIN auth.users u ON u.id=p.id WHERE u.id IS NULL AND p.id<>'00000000-0000-4000-8000-000000000001') AS unexpected_orphan_profiles,
  (SELECT count(*) FROM public."UserProfile") AS profiles,
  (SELECT count(*) FROM public."UserProfile" WHERE role='ADMIN') AS admins,
  (SELECT count(*) FROM public."UserProfile" WHERE role='MODERATOR') AS moderators,
  (SELECT count(*) FROM public."Post") AS posts,
  (SELECT count(*) FROM public."Comment") AS comments,
  (SELECT count(*) FROM public."Comment" WHERE "parentId" IS NOT NULL) AS replies,
  (SELECT count(*) FROM public."Post" WHERE status='HIDDEN') AS hidden_posts,
  (SELECT count(*) FROM public."Comment" WHERE status='HIDDEN') AS hidden_comments,
  (SELECT count(*) FROM public."Comment" r JOIN public."Comment" p ON p.id=r."parentId"
    WHERE r."postId"<>p."postId" OR p."parentId" IS NOT NULL) AS invalid_replies,
  (SELECT count(*) FROM public."MuseumSite") AS sites,
  (SELECT count(*) FROM public."Ship") AS ships,
  (SELECT count(*) FROM public."PostTag") AS tags,
  (SELECT count(*) FROM public."_PostToPostTag") AS links,
  (SELECT count(*) FROM public."EditProposal") AS proposals,
  (SELECT count(*) FROM public."PersonalCollection") AS collections,
  (SELECT count(*) FROM public."ShipIntent") AS ship_intents,
  (SELECT count(*) FROM public."SiteIntent") AS site_intents,
  (SELECT count(*) FROM public."Visit") AS visits,
  (SELECT count(*) FROM public."VisitShip") AS visit_ships,
  (SELECT count(*) FROM pg_index i JOIN pg_class t ON t.oid=i.indrelid
    WHERE t.relnamespace IN ('public'::regnamespace,'auth'::regnamespace)
      AND NOT (i.indisvalid AND i.indisready AND i.indislive)) AS invalid_indexes,
  (SELECT count(*) FROM pg_constraint WHERE connamespace='public'::regnamespace AND contype='f' AND convalidated) AS public_fks,
  (SELECT count(*) FROM pg_constraint WHERE connamespace IN ('public'::regnamespace,'auth'::regnamespace) AND NOT convalidated) AS unvalidated,
  (SELECT count(*) FROM pg_class WHERE relnamespace='public'::regnamespace AND relkind IN ('r','p') AND relrowsecurity) AS public_rls,
  (SELECT count(*) FROM pg_trigger g JOIN pg_class t ON t.oid=g.tgrelid
    WHERE t.relnamespace='public'::regnamespace AND NOT g.tgisinternal AND g.tgenabled='O') AS public_triggers;

SELECT sum(bad) AS orphaned_application_links FROM (
  SELECT count(*) bad FROM public."Comment" x LEFT JOIN public."UserProfile" y ON y."id"=x."authorId" WHERE x."authorId" IS NOT NULL AND y."id" IS NULL
  UNION ALL
  SELECT count(*) bad FROM public."Comment" x LEFT JOIN public."Comment" y ON y."id"=x."parentId" WHERE x."parentId" IS NOT NULL AND y."id" IS NULL
  UNION ALL
  SELECT count(*) bad FROM public."Comment" x LEFT JOIN public."Post" y ON y."id"=x."postId" WHERE x."postId" IS NOT NULL AND y."id" IS NULL
  UNION ALL
  SELECT count(*) bad FROM public."EditProposal" x LEFT JOIN public."UserProfile" y ON y."id"=x."reviewedById" WHERE x."reviewedById" IS NOT NULL AND y."id" IS NULL
  UNION ALL
  SELECT count(*) bad FROM public."EditProposal" x LEFT JOIN public."UserProfile" y ON y."id"=x."submittedById" WHERE x."submittedById" IS NOT NULL AND y."id" IS NULL
  UNION ALL
  SELECT count(*) bad FROM public."PersonalCollection" x LEFT JOIN public."UserProfile" y ON y."id"=x."ownerId" WHERE x."ownerId" IS NOT NULL AND y."id" IS NULL
  UNION ALL
  SELECT count(*) bad FROM public."Post" x LEFT JOIN public."UserProfile" y ON y."id"=x."authorId" WHERE x."authorId" IS NOT NULL AND y."id" IS NULL
  UNION ALL
  SELECT count(*) bad FROM public."Post" x LEFT JOIN public."Ship" y ON y."id"=x."shipId" WHERE x."shipId" IS NOT NULL AND y."id" IS NULL
  UNION ALL
  SELECT count(*) bad FROM public."Post" x LEFT JOIN public."MuseumSite" y ON y."id"=x."siteId" WHERE x."siteId" IS NOT NULL AND y."id" IS NULL
  UNION ALL
  SELECT count(*) bad FROM public."Ship" x LEFT JOIN public."MuseumSite" y ON y."id"=x."siteId" WHERE x."siteId" IS NOT NULL AND y."id" IS NULL
  UNION ALL
  SELECT count(*) bad FROM public."ShipIntent" x LEFT JOIN public."PersonalCollection" y ON y."ownerId"=x."ownerId" WHERE x."ownerId" IS NOT NULL AND y."ownerId" IS NULL
  UNION ALL
  SELECT count(*) bad FROM public."ShipIntent" x LEFT JOIN public."Ship" y ON y."id"=x."shipId" WHERE x."shipId" IS NOT NULL AND y."id" IS NULL
  UNION ALL
  SELECT count(*) bad FROM public."SiteIntent" x LEFT JOIN public."PersonalCollection" y ON y."ownerId"=x."ownerId" WHERE x."ownerId" IS NOT NULL AND y."ownerId" IS NULL
  UNION ALL
  SELECT count(*) bad FROM public."SiteIntent" x LEFT JOIN public."MuseumSite" y ON y."id"=x."siteId" WHERE x."siteId" IS NOT NULL AND y."id" IS NULL
  UNION ALL
  SELECT count(*) bad FROM public."UserProfile" x LEFT JOIN public."Ship" y ON y."id"=x."coverShipId" WHERE x."coverShipId" IS NOT NULL AND y."id" IS NULL
  UNION ALL
  SELECT count(*) bad FROM public."Visit" x LEFT JOIN public."PersonalCollection" y ON y."ownerId"=x."ownerId" WHERE x."ownerId" IS NOT NULL AND y."ownerId" IS NULL
  UNION ALL
  SELECT count(*) bad FROM public."Visit" x LEFT JOIN public."MuseumSite" y ON y."id"=x."siteId" WHERE x."siteId" IS NOT NULL AND y."id" IS NULL
  UNION ALL
  SELECT count(*) bad FROM public."VisitShip" x LEFT JOIN public."Ship" y ON y."id"=x."shipId" WHERE x."shipId" IS NOT NULL AND y."id" IS NULL
  UNION ALL
  SELECT count(*) bad FROM public."VisitShip" x LEFT JOIN public."Visit" y ON y."id"=x."visitId" WHERE x."visitId" IS NOT NULL AND y."id" IS NULL
  UNION ALL
  SELECT count(*) bad FROM public."_PostToPostTag" x LEFT JOIN public."Post" y ON y."id"=x."A" WHERE x."A" IS NOT NULL AND y."id" IS NULL
  UNION ALL
  SELECT count(*) bad FROM public."_PostToPostTag" x LEFT JOIN public."PostTag" y ON y."id"=x."B" WHERE x."B" IS NOT NULL AND y."id" IS NULL
) checks;
