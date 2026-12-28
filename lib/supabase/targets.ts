export const productionProject = "ddsyfvmbxowseykvyozf";
export const developmentProject = "djxhoinbjqwrksgguvnz";
export const productionSite = "https://warshipexplorer.com";

type Project = typeof productionProject | typeof developmentProject;

// Match the entire connection string. Extra authorities, schema/host overrides,
// duplicate options and credentials that need URL normalization are unsafe.
export function databaseTarget(value: string | undefined, project: Project, session = false) {
  return databaseTargetIssue(value, project, session) === null;
}

// Keep the migration guard and avatar diagnostics on the same allowlist.
// Only return fixed literals. URL errors can contain the entire input.
export function databaseTargetIssue(value: string | undefined, project: Project, session = false) {
  if (!value) return "MISSING";
  if (/\s/.test(value)) return "WHITESPACE";
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return "PARSE";
  }
  if (url.protocol !== "postgresql:") return "PROTOCOL";
  const native = session && url.hostname === "db." + project + ".supabase.co";
  if (!native && !/^aws-\d+-[a-z]{2}-[a-z]+-\d+\.pooler\.supabase\.com$/.test(url.hostname)) return "HOST";
  const username = native ? "postgres" : "postgres." + project;
  if (url.username !== username) return "USERNAME";
  if (!url.password) return "PASSWORD_MISSING";
  if (!/^(?:[\w.~-]|%[\da-f]{2})+$/i.test(url.password)) return "PASSWORD_ENCODING";
  try {
    decodeURIComponent(url.password);
  } catch {
    return "PASSWORD_UTF8";
  }
  if (url.port !== (session ? "5432" : "6543")) return "PORT";
  if (url.pathname !== "/postgres") return "DATABASE";
  if (url.hash) return "FRAGMENT";
  const expected = "postgresql://" + username + ":" + url.password + "@" + url.hostname + ":" + url.port + "/postgres" + url.search;
  if (value !== expected) return "NON_CANONICAL";

  const params = url.searchParams;
  for (const name of params.keys()) {
    if (params.getAll(name).length !== 1) return "DUPLICATE_PARAMETER";
  }
  if (!params.has("sslmode")) return "SSL_MISSING";
  if (params.get("sslmode") !== "require") return "SSL_MODE";
  if (!session && !params.has("pgbouncer")) return "PGBOUNCER_MISSING";
  if (!session && params.get("pgbouncer") !== "true") return "PGBOUNCER_MODE";
  for (const [name, option] of params) {
    if (name === "sslmode" || (!session && name === "pgbouncer")) continue;
    if (session || !["connection_limit", "pool_timeout"].includes(name)) return "UNSUPPORTED_PARAMETER";
    if (!/^[1-9]\d*$/.test(option)) return name === "connection_limit" ? "CONNECTION_LIMIT" : "POOL_TIMEOUT";
  }
  return null;
}
