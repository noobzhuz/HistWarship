export const productionProject = "ddsyfvmbxowseykvyozf";
export const developmentProject = "djxhoinbjqwrksgguvnz";
export const productionSite = "https://warshipexplorer.com";

type Project = typeof productionProject | typeof developmentProject;

// Match the entire connection string. Extra authorities, schema/host overrides,
// duplicate options and credentials that need URL normalization are unsafe.
export function databaseTarget(value: string | undefined, project: Project, session = false) {
  if (!value) return false;
  try {
    const url = new URL(value);
    const native = session && url.hostname === "db." + project + ".supabase.co";
    if (!native && !/^aws-\d+-[a-z]{2}-[a-z]+-\d+\.pooler\.supabase\.com$/.test(url.hostname)) return false;
    const username = native ? "postgres" : "postgres." + project;
    if (!/^(?:[\w.~-]|%[\da-f]{2})+$/i.test(url.password) || !decodeURIComponent(url.password)) return false;
    const expected = `postgresql://${username}:${url.password}@${url.hostname}:${session ? 5432 : 6543}/postgres${url.search}`;
    if (value !== expected) return false;
    const params = url.searchParams;
    if (params.get("sslmode") !== "require" || (!session && params.get("pgbouncer") !== "true")) return false;
    for (const [name, option] of params) {
      if (params.getAll(name).length !== 1) return false;
      if (name === "sslmode" || (!session && name === "pgbouncer")) continue;
      if (session || !["connection_limit", "pool_timeout"].includes(name) || !/^[1-9]\d*$/.test(option)) return false;
    }
    return true;
  } catch {
    return false;
  }
}
