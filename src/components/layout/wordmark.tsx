import Link from "@/components/ui/link";

/** La marca: el nombre en minúsculas con un sello pequeño de «verificado» al lado. */
export function Wordmark({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="group inline-flex items-center gap-2 rounded-[var(--radius-control)]">
      <span
        aria-hidden="true"
        className="border-stamp text-stamp inline-grid size-7 -rotate-6 place-items-center rounded-[4px] border-2 text-sm font-black"
      >
        k
      </span>
      <span className="text-xl font-extrabold tracking-tight">kotaro</span>
    </Link>
  );
}
