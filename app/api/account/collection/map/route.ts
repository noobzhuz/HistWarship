import { getVerifiedUserId } from "@/lib/auth";
import { permissions, privateSettings, version } from "@/lib/collections/rules";
import { museumMarks } from "@/lib/collections/states";
import { prisma } from "@/lib/prisma";

function reply(body: unknown, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
}

export async function GET(request: Request) {
  try {
    const owner = await getVerifiedUserId();
    // A restored page may belong to the previous session. Never use its
    // account hint to select the owner or send it another viewer's marks.
    if (!owner || request.headers.get("X-Map-Account") !== version(owner)) return reply({}, 401);
    return reply(await museumMarks(prisma, owner, permissions(privateSettings, true)));
  } catch {
    return reply({}, 500);
  }
}
