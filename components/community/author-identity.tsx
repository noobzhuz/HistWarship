import Link from "next/link";
import { Avatar } from "@/components/avatar";
import type { PublicAuthor } from "@/lib/identity";

export function AuthorIdentity({ author, feed = false }: { author: PublicAuthor; feed?: boolean }) {
  const { authorName, authorUsername, avatarUrl } = author;
  const identity = <>
    <Avatar name={authorName} url={avatarUrl} size={feed ? "feed" : "small"} />
    <bdi className="min-w-0 [overflow-wrap:anywhere]">{authorName}</bdi>
  </>;
  const style = "inline-flex min-w-0 max-w-full items-center gap-2 align-middle font-bold";
  return authorUsername ? (
    <Link href={"/u/" + authorUsername} prefetch={false}
      className={style + " rounded hover:text-sky-800 hover:underline focus-visible:outline-2 focus-visible:outline-sky-700"}>
      {identity}
    </Link>
  ) : <span className={style}>{identity}</span>;
}
