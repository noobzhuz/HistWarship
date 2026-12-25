import { AvatarEditor } from "./avatar-editor";
import Link from "next/link";
import { CollectionPending } from "./collection-controls";
import { ProfileCollections } from "./profile-collections";
import { Library, MapPinned, Eye, LayoutGrid, MessageSquare, Newspaper, Pencil, Reply, Settings } from "lucide-react";
import { CommunityFeed } from "@/components/community/community-feed";
import { ImageCredit } from "@/components/image-credit";
import { commentDeepLink } from "@/lib/community-comments/links";
import type { ProfilePageData } from "@/lib/profile-page";
import { MyCommentsList, ResponsesToMeList } from "./profile-activity";
import { ProfileBanner, control } from "./profile-banner";

const link = "text-sm font-bold text-sky-800 hover:underline";

export function ProfileView({ data, children }: { data: ProfilePageData; children?: React.ReactNode }) {
  const { username, owner, preview, cover, tab } = data;
  const base = "/u/" + username;
  function href(section: string, cursor?: string) {
    const query = new URLSearchParams({ tab: section });
    if (preview) query.set("preview", "public");
    if (cursor) query.set("cursor", cursor);
    return base + "?" + query;
  }
  const sections = [
    { key: "overview", label: "Overview", icon: LayoutGrid },
    ...(data.personal.visible.length ? [{ key: "collection", label: "My Collection", icon: Library }] : []),
    ...(data.personal.mapVisible ? [{ key: "map", label: owner ? "My Map" : "Map", icon: MapPinned }] : []),
    ...(data.showPosts ? [{ key: "posts", label: "Posts", icon: Newspaper }] : []),
    ...(data.showComments ? [{ key: "comments", label: "Comments", icon: MessageSquare }] : []),
    ...(owner ? [{ key: "responses", label: "Responses", icon: Reply }, { key: "settings", label: "Settings", icon: Settings }] : []),
  ];
  function heading(section: string, label: string) {
    return <div className="flex items-center justify-between gap-2">
      <h2 className="text-xl font-extrabold tracking-tight text-slate-950">{tab === "overview" ? "Recent " : ""}{tab === "overview" ? label.toLowerCase() : label}</h2>
      {tab === "overview" && <Link className={link} href={href(section)}>All {label.toLowerCase()} →</Link>}
    </div>;
  }

  return (
    <>
      <ProfileBanner
        name={data.name} username={username} bio={data.bio} joined={data.joined}
        cover={cover} y={data.y} avatarUrl={data.avatarUrl}
        editor={owner && data.revision ? <AvatarEditor banner name={data.name} url={data.avatarUrl} revision={data.revision} /> : null}
        credit={cover && <ImageCredit imagePath={cover.image} className="relative z-20 shrink-0 rounded-full bg-slate-950/70 [&>div]:top-full [&>div]:bottom-auto [&>div]:mt-2"/>}
        actions={(
          <>
            {owner && <div className="flex gap-2">
              <Link href="/settings/profile" className="inline-flex items-center gap-2 rounded-full bg-amber-400 px-3 py-2 text-xs font-bold text-slate-950 hover:bg-amber-300"><Pencil size={14}/>Edit profile</Link>
              <Link className={control} href={base + "?preview=public"}><Eye size={15}/>View as public</Link>
            </div>}
            {preview && <Link className={control} href={base}><Eye size={15}/>Exit public preview</Link>}
          </>
        )}
      />
      <div className="mx-auto grid max-w-7xl gap-6 px-5 pb-16 md:grid-cols-[minmax(160px,1fr)_4fr] md:gap-10 md:pt-8 lg:px-8">
        <nav aria-label="Profile sections" className="flex gap-1 overflow-x-auto border-b border-slate-200 py-3 md:sticky md:top-20 md:flex-col md:self-start md:border-0 md:py-0">
          {sections.map(({ key, label, icon: Icon }) => (
            <Link key={key} href={key === "settings" ? "/settings/profile" : href(key)} aria-current={tab === key ? "page" : undefined}
              className="flex shrink-0 items-center gap-3 rounded-lg px-2 py-2 text-xs font-bold text-slate-600 hover:bg-slate-200 aria-[current]:bg-slate-900 aria-[current]:text-white md:px-4 md:py-3 md:text-sm">
              <Icon className="hidden md:block" size={17}/>{label}{key === "collection" && <CollectionPending />}
            </Link>
          ))}
        </nav>
        <div className="min-w-0 space-y-8">
          {children ?? <ProfileCollections data={data.personal} base={base} preview={preview} owner={owner} />}
          {data.cursor && <Link href={href(tab)} className={link}>← First page</Link>}
          {data.posts && <section>
            {heading("posts", "Posts")}
            {data.posts.items.length ? <CommunityFeed page={{ items: data.posts.items, nextCursor: null }} filters={{}} targets={[]} paginated={false}/> :
              <p className="py-5 text-sm text-slate-600">No posts yet. {owner && <Link href="/community/posts/new" className={link}>Start a discussion</Link>}</p>}
          </section>}
          {data.ownComments && <section>
            {heading("comments", "Comments")}
            <MyCommentsList page={data.ownComments} />
          </section>}
          {data.responses && <section>
            {heading("responses", "Responses to me")}
            <ResponsesToMeList page={data.responses} />
          </section>}
          {data.comments && <section>
            {heading("comments", "Comments")}
            {!data.comments.length && <p className="py-5 text-sm text-slate-600">No comments yet.</p>}
            {data.comments.map(comment => (
              <article key={comment.id} className="border-b border-slate-200 py-5 [overflow-wrap:anywhere]">
                <Link className={link} href={commentDeepLink(comment.post.id, comment.id)}>{comment.post.title}</Link>
                <p className="mt-2 line-clamp-3 text-[15px] leading-6 text-slate-700">{comment.body}</p>
              </article>
            ))}
          </section>}
          {tab === "overview" && !data.showPosts && !data.showComments && !data.personal.visible.length && <p className="text-sm text-slate-600">No public activity to show.</p>}
          {data.next && <Link className={link} href={href(tab, data.next)}>Older {tab} →</Link>}
        </div>
      </div>
    </>
  );
}
