import { Entry } from "../entry";
import type { Query } from "../auth-ui";

export const metadata = { title: "Set or reset password" };

export default function Page({ searchParams }: { searchParams: Query }) {
  return <Entry searchParams={searchParams} mode="recover" />;
}
