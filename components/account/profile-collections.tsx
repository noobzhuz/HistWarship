import Link from "next/link";
import { Check, Flag, Search, Star } from "lucide-react";
import { ImageCredit } from "@/components/image-credit";
import { VisitTimeline } from "./visit-timeline";
import { VisitObject } from "@/components/collections/visit-object";
import { getHeroImageAltText, getHeroImageObjectClass } from "@/lib/image-attributions";
import type { Personal } from "@/lib/collections/profile";
import type { Category } from "@/lib/collections/states";
import { CardPhoto, CollectionForm, CollectionPending, RefreshProfile, SortSelect } from "./collection-controls";

const categories = {
  favorite: { label: "Favorites", icon: Star, color: "text-[#FFBF00] fill-current" },
  want: { label: "Want to visit", icon: Flag, color: "text-[#66D4FF] fill-current" },
  visited: { label: "Visited", icon: Check, color: "text-[#047857] stroke-[3]" },
};
const date = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" });
const link = "text-sm font-bold text-sky-800 hover:underline";
type Grid = NonNullable<Personal["grid"]>;
type Props = { data: Personal; base: string; preview: boolean; owner: boolean };

function CollectionCard({ item, visible }: { item: Grid["items"][number]; visible: Category[] }) {
  const ship = item.entity === "ship";
  const fallback = ship ? "/placeholder-ship.svg" : "/placeholder-site.svg";
  const image = item.image || fallback;
  const type = item.typeLabel || item.type?.toLowerCase().replaceAll("_", " ").replace(/^./, c => c.toUpperCase());
  return <article className="relative flex min-w-0 flex-col rounded-xl border border-slate-200 bg-white shadow-sm transition hover:border-sky-400 hover:shadow-md">
    <div className="relative aspect-[16/10] rounded-t-xl bg-slate-100">
      <CardPhoto key={image} image={image} fallback={fallback} fit={getHeroImageObjectClass(image) + " rounded-t-xl"}
        alt={item.image ? getHeroImageAltText(image, item.name) : ""}>
        <ImageCredit imagePath={image} className="absolute inset-x-1 bottom-1 z-10 pointer-events-none open:z-30 [&>*]:pointer-events-auto [&>summary]:px-2 [&>summary]:py-0.5 [&>summary]:text-[10px] [&>div]:top-full [&>div]:bottom-auto [&>div]:w-full [&>div]:mt-1 [&>div]:max-h-52 [&>div]:overflow-auto"/>
      </CardPhoto>
    </div>
    <div className="flex flex-1 flex-col gap-1 p-3 [overflow-wrap:anywhere] sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-1 text-xs font-semibold text-slate-500">
        {ship ? type || "Ship" : "Museum"}
        <span className="flex gap-1.5">{visible.map(key => {
          const { icon: Icon, color, label } = categories[key];
          return item[key] && <span key={key} title={label}><Icon size={17} className={color}/><span className="sr-only">{label}</span></span>;
        })}</span>
      </div>
      <h3 className="text-sm font-extrabold text-slate-950 sm:text-base">
        <Link prefetch={false} className="after:absolute after:inset-0 after:rounded-xl hover:text-sky-800"
          href={(ship ? "/ships/" : "/sites/") + item.slug}>{item.name}</Link>
      </h3>
      <p className="text-xs text-slate-600 sm:text-sm">{[item.city, item.country].filter(Boolean).join(", ")}</p>
      {(item.visits || item.latest) && <p className="mt-auto pt-2 text-xs font-semibold text-emerald-800">
        {!!item.visits && <span>{`${item.visits} ${item.visits === 1 ? "visit" : "visits"}`}</span>}
        {!!item.visits && (item.latest || item.hasUndated) && <span> · </span>}
        {item.latest ? <>
          {(!item.visits || item.hasUndated) && <span>Latest known </span>}
          <time className="whitespace-nowrap" dateTime={item.latest}>{date.format(new Date(item.latest))}</time>
        </> : item.hasUndated && <span>Undated</span>}
      </p>}
    </div>
  </article>;
}

export function ProfileCollections({ data: { visible, grid, timeline, overview, snapshot }, base, preview, owner }: Props) {
  const params = { tab: "collection", ...(preview && { preview: "public" }) };
  function href(category: Category, scope = "all", extra: Record<string, string> = {}) {
    return base + "?" + new URLSearchParams({ ...params, category, scope, ...extra });
  }
  const timelineHref = base + "?" + new URLSearchParams({ ...params, category: "visited", view: "timeline" });
  const refresh = (owner || preview) && <RefreshProfile snapshot={owner ? snapshot : undefined} />;
  if (overview && visible.length) {
    const { favorite, want, visited, recent } = overview;
    function stat(key: Category, count: number, label = categories[key].label, scope = "all") {
      const { icon: Icon, color } = categories[key];
      return <Link href={href(key, scope)} className="rounded-xl border border-slate-200 bg-white px-3 py-3 shadow-sm hover:border-sky-400 sm:px-4">
        <span className="flex items-center gap-2 text-2xl font-extrabold"><Icon className={color} size={21}/>{count}</span>
        <span className="text-sm font-semibold text-slate-600">{label}</span><CollectionPending />
      </Link>;
    }
    return <>{refresh}
      <section aria-label="Collection statistics" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {favorite && stat("favorite", favorite.ships + favorite.museums)}
        {want && stat("want", want.ships + want.museums)}
        {visited && stat("visited", visited.ships, "Ships visited", "ships")}
        {visited && stat("visited", visited.museums, "Museums visited", "museums")}
      </section>
      {!!recent.length && <section>
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-xl font-extrabold tracking-tight">Recent visits</h2>
          <Link href={timelineHref} className={link}>View all<CollectionPending /></Link>
        </div>
        {recent.map(({ day, site, ships }, index) => <div key={index} className="flex flex-col gap-1 border-b border-slate-200 py-3 text-sm sm:flex-row sm:gap-4">
          <span className="w-28 shrink-0 font-semibold text-slate-500">{day ? date.format(new Date(day)) : "Undated"}</span>
          <div className="min-w-0 [overflow-wrap:anywhere]">
            <Link className="font-bold hover:underline" href={"/sites/" + site.slug}>
              <VisitObject kind="Museum" name={site.name} />
            </Link>
            <div className="flex flex-wrap gap-x-3">{ships.map(ship => <Link className={link} key={ship.id} href={"/ships/" + ship.slug}>
              <VisitObject kind="Ship" name={ship.name} />
            </Link>)}</div>
          </div>
        </div>)}
      </section>}
    </>;
  }
  if (!grid && !timeline) return null;
  const category = grid?.filters.category ?? "visited";
  const scope = grid?.filters.scope ?? "all";
  const sort = grid?.filters.sort ?? (owner ? "recent" : "name");
  const search = grid?.filters.search ?? timeline?.search ?? "";
  const extra = { sort, ...(search && { q: search }) };
  const timelineLink = timelineHref + (search ? "&" + new URLSearchParams({ q: search }) : "");
  const header = <>
    {refresh}
    <nav aria-label="Collection categories" className="flex gap-4 border-b border-slate-200 sm:gap-7">
      {visible.map(key => <Link key={key} scroll={false} href={timeline && key === "visited" ? timelineLink : href(key, scope, { ...extra, sort: sort === "date" && key !== "visited" ? "name" : sort })}
        aria-current={key === category ? "page" : undefined}
        className="-mb-px border-b-2 border-transparent py-3 text-sm font-bold text-slate-600 hover:text-sky-800 aria-[current=page]:border-sky-800 aria-[current=page]:text-sky-900">
        {categories[key].label}<CollectionPending />
      </Link>)}
    </nav>
    {category === "visited" && (timeline || grid?.history) && <nav aria-label="Visited view" className="inline-flex rounded-xl bg-slate-200/80 p-1">
      {(["Collection", "Timeline"] as const).map(label => <Link key={label} scroll={false}
        href={label === "Timeline" ? timelineLink : href("visited", scope, extra)}
        aria-current={(label === "Timeline") === !!timeline ? "page" : undefined}
        className="rounded-lg px-4 py-1.5 text-sm font-bold text-slate-600 aria-[current=page]:bg-white aria-[current=page]:text-slate-950 aria-[current=page]:shadow-sm">
        {label}<CollectionPending />
      </Link>)}
    </nav>}
  </>;
  if (timeline) return <section aria-label="My Collection" className="space-y-4">
    {header}
    <VisitTimeline timeline={timeline} base={base} preview={preview}/>
  </section>;
  if (!grid) return null;
  const { filters: { offset, limit }, items, total } = grid;
  const filtered = !!search || scope !== "all" || !!offset;
  const page = offset / limit + 1;
  return <section aria-label="My Collection" className="space-y-4">
    {header}
    <div className="flex flex-wrap items-center justify-between gap-3">
      <nav aria-label="Object type" className="flex gap-1">
        {(["all", "ships", "museums"] as const).map(key => <Link key={key} scroll={false} href={href(category, key, extra)}
          aria-current={key === scope ? "page" : undefined}
          className="rounded-full bg-slate-100 px-3 py-2 text-xs font-bold capitalize text-slate-700 aria-[current=page]:bg-slate-900 aria-[current=page]:text-white">{key}<CollectionPending /></Link>)}
      </nav>
      <CollectionForm key={href(category, scope, extra)} base={base}>
        {Object.entries({ ...params, category, scope }).map(([name, value]) => <input key={name} type="hidden" name={name} value={value}/>)}
        <div className="flex min-w-0 flex-1 rounded-lg border border-slate-300 bg-white">
          <input type="search" name="q" maxLength={150} defaultValue={search} aria-label="Search by name" placeholder="Search by name" className="w-full min-w-0 rounded-lg px-2 text-sm"/>
          <button aria-label="Search collection" className="px-2 text-slate-600"><Search size={17}/></button>
        </div>
        <SortSelect value={sort}>
          {owner && <option value="recent">Recently added</option>}
          <option value="name">Alphabetical</option>
          <option value="country">Country</option>
          {category === "visited" && grid.dates && <option value="date">Visit date</option>}
        </SortSelect>
      </CollectionForm>
    </div>
    {items.length ? <>
      <div className="flex justify-between text-xs text-slate-600" role="status">
        <span>{`${offset + 1}–${offset + items.length} of ${total}`}</span>
        {filtered && <Link className={link} href={href(category, "all", { sort })}>Clear filters<CollectionPending /></Link>}
      </div>
      <div className="grid gap-3 min-[360px]:grid-cols-2 sm:gap-5 lg:grid-cols-3">
        {items.map(item => <CollectionCard key={item.entity + item.id} item={item} visible={visible}/>)}
      </div>
      {total > limit && <nav aria-label="Collection pages" className="flex justify-center gap-5 py-4 text-sm">
        {offset > 0 && <Link className={link} href={href(category, scope, { ...extra, page: String(page - 1) })}>Previous<CollectionPending /></Link>}
        <span>{`Page ${page} of ${Math.ceil(total / limit)}`}</span>
        {offset + limit < total && <Link className={link} href={href(category, scope, { ...extra, page: String(page + 1) })}>Next<CollectionPending /></Link>}
      </nav>}
    </> : <div role="status" className="rounded-xl border border-dashed border-slate-300 px-4 py-10 text-center text-sm text-slate-600">
      <p className="mb-2 font-bold text-slate-900">{filtered ? "No matching ships or museums" :
        { favorite: "No favorites yet", want: "No places on the wish list yet", visited: "No visits yet" }[category]}</p>
      {filtered ? <Link className={link} href={href(category, "all", { sort })}>Clear filters<CollectionPending /></Link> :
        owner && <>Open a ship or museum to add it here. <Link className={link} href="/">Explore the catalog</Link></>}
    </div>}
  </section>;
}
