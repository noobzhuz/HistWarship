import { getViewer } from "@/lib/auth";
import { version } from "@/lib/collections/rules";
import { ActionBar } from "./action-bar";

export type Identity = { id: string; name: string };
export type Target = { site: Identity; ship?: Identity; ships?: Identity[] };

export async function DetailActions(target: Target) {
  const viewer = await getViewer();
  const account = viewer ? version(viewer.id) : "";
  return <ActionBar key={account + (target.ship ?? target.site).id} target={target} account={account} />;
}
