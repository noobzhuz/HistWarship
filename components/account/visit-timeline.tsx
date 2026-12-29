import Link from "next/link";
import { LockKeyhole, Search } from "lucide-react";
import { VisitObject } from "@/components/collections/visit-object";
import { TimelineActions } from "@/components/collections/timeline-actions";
import { ImageCredit } from "@/components/image-credit";
import { getHeroImageAltText, getHeroImageObjectClass } from "@/lib/image-attributions";
import type { Personal } from "@/lib/collections/profile";
import { CardPhoto, CollectionForm, CollectionPending } from "./collection-controls";

const month = new Intl.DateTimeFormat("en", { month: "long", timeZone: "UTC" });
const day = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" });
const link = "text-sm font-bold text-sky-800 hover:underline";
type Timeline = NonNullable<Personal["timeline"]>;

function VisitRow({ event }: { event: Timeline["events"][number] }) {
  const { site, ships, editor } = event;
  const fallback = "/placeholder-site.svg";
  const image = site.image || fallback;
  return <article className="relative mb-4 grid min-w-0 grid-cols-[76px_minmax(0,1fr)] gap-x-3 gap-y-2 rounded-xl border border-slate-200 bg-white p-3 shadow-sm sm:grid-cols-[144px_minmax(0,1fr)] sm:gap-x-5 sm:p-4">
    {"day" in event && <span aria-hidden className="absolute -left-[23px] top-6 size-3 rounded-full border-2 border-white bg-sky-800 ring-1 ring-sky-800 sm:-left-[31px]" />}
    <div className="relative aspect-square rounded-lg bg-slate-100 sm:aspect-[4/3]">
      <CardPhoto key={image} image={image} fallback={fallback} fit={getHeroImageObjectClass(image) + " rounded-lg"}
        sizes="(min-width: 640px) 144px, 76px" alt={site.image ? getHeroImageAltText(image, site.name) : ""}>
        <ImageCredit imagePath={image} className="absolute inset-x-0 bottom-0 z-10 open:z-30 [&>summary]:px-1.5 [&>summary]:py-0.5 [&>summary]:text-[10px] [&>div]:left-0 [&>div]:max-w-[calc(100vw-6rem)]" />
      </CardPhoto>
    </div>
    <div className="min-w-0 space-y-1 text-sm [overflow-wrap:anywhere]">
      {event.day && <time className="block text-xs font-bold text-slate-500" dateTime={event.day}>{day.format(new Date(event.day))}</time>}
      <h3 className="font-extrabold text-slate-950 sm:text-base">
        <Link className="hover:underline" href={"/sites/" + site.slug}><VisitObject kind="Museum" name={site.name}/></Link>
      </h3>
      <p className="text-xs text-slate-600 sm:text-sm">{[site.city, site.country].filter(Boolean).join(", ")}</p>
      <div className="flex flex-wrap gap-x-4 gap-y-1 pt-1">
        {ships.map(ship => <Link className={link} key={ship.slug} href={"/ships/" + ship.slug}>
          <VisitObject kind="Ship" name={ship.name}/>
        </Link>)}
        {!ships.length && <span className="text-xs text-slate-500">Museum only</span>}
      </div>
    </div>
    {editor?.entry.notes && <div className="col-span-2 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-700 sm:col-span-1 sm:col-start-2">
      <div className="mb-1 flex items-center gap-1 text-xs font-semibold text-slate-500"><LockKeyhole size={13} aria-hidden />Private note</div>
      <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">{editor.entry.notes}</p>
    </div>}
    {editor && <div className="col-span-2 sm:col-span-1 sm:col-start-2">
      <TimelineActions key={editor.version + editor.entry.visitId} editor={editor}/>
    </div>}
  </article>;
}

export function VisitTimeline({ timeline, base, preview }: { timeline: Timeline; base: string; preview: boolean }) {
  const { events, page, total, more, dates, search } = timeline;
  const params = { tab: "collection", category: "visited", view: "timeline", ...(preview && { preview: "public" }) };
  function href(next: number, q = search) {
    return base + "?" + new URLSearchParams({ ...params, ...(q && { q }), ...(next > 1 && { page: String(next) }) });
  }
  return <>
    <div className="flex flex-wrap items-center justify-between gap-3">
      <span className="text-sm font-semibold text-slate-600" role="status">
        <span>{events.length ? total + (total === 1 ? " visit" : " visits") : "Visit history"}</span>
        {!dates && <span> · By museum name</span>}
      </span>
      <CollectionForm key={search} base={base}>
        {Object.entries(params).map(([key, value]) => <input type="hidden" name={key} value={value} key={key}/>)}
        <div className="flex w-full rounded-lg border border-slate-300 bg-white">
          <input type="search" name="q" maxLength={150} defaultValue={search} aria-label="Search visits"
            placeholder="Search museums or ships" className="min-w-0 flex-1 rounded-lg px-3 py-2 text-sm"/>
          <button aria-label="Search timeline" className="px-3 text-slate-600"><Search size={17}/></button>
        </div>
      </CollectionForm>
    </div>
    {search && <Link className={link} href={href(1, "")}>Clear search<CollectionPending /></Link>}
    {!events.length && <p className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-600">
      {page > 1 ? "No more visits on this page." : search ? "No visits match this search." : "No visits yet."}
    </p>}
    <div className={dates ? "ml-1 border-l-2 border-slate-200 pl-4 sm:ml-2 sm:pl-6" : undefined}>
      {events.map((event, index) => {
        const previous = events[index - 1]?.day;
        const year = event.day?.slice(0, 4);
        return <div key={event.editor?.entry.visitId ?? index}>
          {dates && year && year !== previous?.slice(0, 4) && <h3 className="pt-1 text-2xl font-black tracking-tight">{year}</h3>}
          {dates && event.day && event.day.slice(0, 7) !== previous?.slice(0, 7) &&
            <h4 className="mb-3 mt-1 font-bold text-slate-600">{month.format(new Date(event.day))}</h4>}
          {dates && !event.day && (!index || previous) && <h3 className="mb-3 mt-6 text-xl font-extrabold">Date unknown</h3>}
          <VisitRow event={event}/>
        </div>;
      })}
    </div>
    {(more || page > 1) && <nav aria-label="Visit pages" className="flex items-center justify-center gap-5 py-3 text-sm">
      {page > 1 && <Link className={link} href={href(page - 1)}>Previous<CollectionPending /></Link>}
      <span>{`Page ${page}`}</span>
      {more && <Link className={link} href={href(page + 1)}>Next<CollectionPending /></Link>}
    </nav>}
  </>;
}
