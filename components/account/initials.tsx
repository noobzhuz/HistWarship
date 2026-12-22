export function Initials({ name }: { name: string }) {
  const letters = name.trim().split(/\s+/).slice(0, 2).map(word => Array.from(word)[0]).join("").toUpperCase();
  return <span aria-hidden className="grid size-16 shrink-0 place-items-center rounded-full border-[3px] border-white bg-sky-100 text-xl font-black text-sky-950 shadow-sm @min-[48rem]/banner:size-24 @min-[48rem]/banner:text-3xl">{letters}</span>;
}
