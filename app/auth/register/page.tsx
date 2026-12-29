import { Entry } from "../entry";
import type { Query } from "../auth-ui";

export const metadata = { title: "Create an account" };

export default function Page({ searchParams }: { searchParams: Query }) {
  return <Entry searchParams={searchParams} mode="register" />;
}
