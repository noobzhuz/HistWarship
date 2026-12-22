import Link from "next/link";
import { CalendarDays, Ship } from "lucide-react";
import type { ReactNode } from "react";
import type { Cover } from "@/lib/profile-cover";
import { CoverPhoto, ReadBio } from "./cover-photo";
import { Avatar } from "@/components/avatar";

export const control = "inline-flex items-center gap-2 rounded-full bg-slate-950/75 px-3 py-2 text-xs font-semibold ring-1 ring-white/25 hover:bg-slate-950";
const month = new Intl.DateTimeFormat("en", { month: "long", year: "numeric", timeZone: "UTC" });

type BannerProps = {
  name: string;
  username: string;
  bio: string | null;
  joined: string | null;
  cover: Cover | null;
  y: number;
  avatarUrl: string | null;
  editor?: ReactNode;
  actions?: ReactNode;
  credit?: ReactNode;
};

// Container breakpoints let the editor render a reference viewport at its native width.
export function ProfileBanner({ name, username, bio, joined, cover, y, avatarUrl, editor, actions, credit }: BannerProps) {
  return (
    <section data-profile-banner aria-label="Profile" className="@container/banner relative isolate z-10 bg-slate-900 text-white">
      {cover && <CoverPhoto cover={cover} y={y} />}
      <div className="absolute inset-0 bg-[linear-gradient(25deg,rgba(2,12,30,.96),rgba(2,12,30,.72)_40%,transparent_78%)]" />
      <div className="relative mx-auto flex min-h-[220px] max-w-7xl flex-col-reverse justify-between gap-2 px-5 py-2.5 @min-[48rem]/banner:min-h-[clamp(180px,calc(var(--profile-vh,1vh)*20),280px)] @min-[48rem]/banner:flex-row @min-[48rem]/banner:items-end @min-[48rem]/banner:gap-8 @min-[48rem]/banner:py-5 @min-[64rem]/banner:px-8">
        <div className="flex min-w-0 items-center gap-3 @min-[48rem]/banner:gap-5">
          {editor ?? <Avatar name={name} url={avatarUrl} size="profile" />}
          <div className="min-w-0 max-w-xl [text-shadow:0_1px_4px_#020617]">
            <h1 className="truncate text-[22px] leading-8 font-extrabold tracking-tight @min-[48rem]/banner:text-2xl" title={name}>{name}</h1>
            <p className="truncate text-sm font-medium text-slate-100">@{username}</p>
            {bio && <ReadBio text={bio} />}
            {joined && <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-slate-100">
              <CalendarDays size={14} /> Joined {month.format(new Date(joined + "-01T00:00:00Z"))}
            </p>}
          </div>
        </div>
        <div className="flex w-full shrink-0 flex-col items-end gap-2 @min-[48rem]/banner:w-auto @min-[48rem]/banner:gap-4">
          {actions}
          {cover && <div className="flex max-w-full items-center gap-2">
            <Link href={"/ships/" + cover.slug} className={control}><Ship size={14}/><span className="max-w-[32cqw] truncate @min-[48rem]/banner:max-w-40">{cover.name}</span></Link>
            {credit}
          </div>}
        </div>
      </div>
    </section>
  );
}
