import { Showcase } from '@/components/site/Showcase';
import { BASE } from '@/lib/looks';
import { cn } from '@/lib/cn';

/*
 * TEMPORARY still for the home showcase frame until the showcase video exists: a light mail app the moment after a
 * message is deleted (its row slides out, the next one is open) with one Boing toast offering Undo; the faint pill
 * above it is the state it morphed from. Purely decorative; the real toasts are
 * fired from the hero's Try row.
 */

const LIGHT = BASE.light;

/** 16px stroke icon from a path. Returns an svg. */
function Icon({ d, className = '' }: { d: string; className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 16 16" className={cn('size-4 shrink-0', className)}>
      <path d={d} fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const NAV = [
  { label: 'Inbox', count: '12', d: 'M2 9h3l1 2h4l1-2h3M2 9l2-6h8l2 6v4H2z', active: true },
  { label: 'Starred', count: '', d: 'M8 2l1.8 3.8 4.2.5-3.1 2.9.8 4.1L8 11.3l-3.7 2 .8-4.1L2 6.3l4.2-.5z', active: false },
  { label: 'Sent', count: '', d: 'M14 2L7 9M14 2l-4.5 12L7 9 2 6.5z', active: false },
  { label: 'Drafts', count: '3', d: 'M4 2h5l3 3v9H4zM9 2v3h3', active: false },
  { label: 'Archive', count: '', d: 'M2 3h12v3H2zM3 6v7h10V6M6.5 9h3', active: false },
] as const;

const LABELS = [
  { label: 'Design', colour: '#3d7bff' },
  { label: 'Billing', colour: LIGHT.warning },
  { label: 'Team', colour: LIGHT.success },
] as const;

const MAIL = [
  { from: 'Maya Chen', initials: 'MC', tint: '#dbe6ff', subject: 'Design review notes', snippet: 'Left comments on the new onboarding flow…', time: '9:41' },
  { from: 'Billing', initials: 'B', tint: '#fdecc8', subject: 'Your receipt for November', snippet: 'Thanks for your payment. Your receipt is…', time: '8:15' },
  { from: 'Jonas Weber', initials: 'JW', tint: '#d6f5e5', subject: 'Lunch on Thursday?', snippet: 'There is a new place near the office that…', time: 'Tue' },
  { from: 'Priya Nair', initials: 'PN', tint: '#f3e1ff', subject: 'Q4 roadmap draft', snippet: 'Here is the first pass. Can you look at…', time: 'Mon' },
  { from: 'Leo Martins', initials: 'LM', tint: '#ffe0e0', subject: 'Photos from the offsite', snippet: 'Uploaded everything to the shared album…', time: 'Sun' },
  { from: 'Ana Souza', initials: 'AS', tint: '#e0f2ff', subject: 'Welcome to the team', snippet: 'So glad you are joining us next week…', time: 'Fri' },
] as const;

/** Row index of the message just deleted (sliding out) and the one now open. */
const DELETED = 0;
const OPEN = 1;

const RECEIPT = [
  ['Pro plan, monthly', '$12.00'],
  ['Extra seats (2)', '$8.00'],
  ['Tax', '$0.00'],
] as const;

/** A line of body copy, drawn as a bar, in the reading pane. Returns a span. */
function Line({ w }: { w: string }) {
  return <span className="block h-2 rounded-full bg-ink/[0.07]" style={{ width: w }} />;
}

/** The light mail app window: title bar, sidebar, message list and reading pane. Returns a div. */
function MailApp() {
  return (
    <div className="absolute inset-x-[5%] top-[7%] -bottom-4 flex flex-col overflow-hidden rounded-[16px] bg-white shadow-[0_30px_80px_-30px_rgb(15_45_130/0.35),0_0_0_1px_rgb(5_10_23/0.06)]">
      <div className="flex h-10 shrink-0 items-center gap-1.5 border-b border-ink/[0.06] bg-[#fafbfd] px-4">
        <span className="size-2.5 rounded-full bg-[#ff5f57]" />
        <span className="size-2.5 rounded-full bg-[#febc2e]" />
        <span className="size-2.5 rounded-full bg-[#28c840]" />
        <span className="mx-auto rounded-md bg-ink/[0.04] px-5 py-1 text-[12px] text-ink/45 max-sm:hidden">Mail</span>
      </div>
      <div className="grid min-h-0 flex-1 grid-cols-[180px_300px_1fr] max-lg:grid-cols-[180px_1fr] max-md:grid-cols-1">
        <aside className="flex flex-col gap-0.5 border-r border-ink/[0.06] bg-[#fafbfd] p-3 max-md:hidden">
          <span className="mb-3 flex h-9 items-center justify-center rounded-[10px] bg-blue text-[13px] font-medium text-white">Compose</span>
          {NAV.map((item) => (
            <span
              key={item.label}
              className={cn('flex h-8 items-center gap-2.5 rounded-[8px] px-2.5 text-[13px]', item.active ? 'bg-blue/[0.09] font-medium text-blue' : 'text-ink/65')}
            >
              <Icon d={item.d} />
              {item.label}
              {item.count && <span className="ml-auto text-[12px] tabular-nums opacity-70">{item.count}</span>}
            </span>
          ))}
          <span className="mt-4 mb-1 px-2.5 text-[11px] font-medium text-ink/40">Labels</span>
          {LABELS.map((l) => (
            <span key={l.label} className="flex h-7 items-center gap-2.5 px-2.5 text-[13px] text-ink/65">
              <span className="size-2 rounded-full" style={{ background: l.colour }} />
              {l.label}
            </span>
          ))}
        </aside>
        <div className="flex min-w-0 flex-col overflow-hidden border-r border-ink/[0.06]">
          <div className="flex h-12 shrink-0 items-center gap-2 border-b border-ink/[0.06] px-4">
            <span className="text-[15px] font-semibold tracking-[-0.01em] text-ink">Inbox</span>
            <span className="ml-auto flex h-7 w-36 items-center gap-2 rounded-[8px] bg-ink/[0.04] px-2.5 text-[12px] text-ink/40 max-sm:hidden">
              <Icon d="M7 12A5 5 0 1 0 7 2a5 5 0 0 0 0 10zM14 14l-3.5-3.5" className="size-3.5" />
              Search
            </span>
          </div>
          {MAIL.map((m, i) => (
            <div
              key={m.from}
              className={cn('flex gap-3 border-b border-ink/[0.05] px-4 py-3', i === OPEN && 'bg-blue/[0.06]', i === DELETED && 'translate-x-[38%] bg-[#fff1f1] opacity-40')}
            >
              <span className="grid size-8 shrink-0 place-items-center rounded-full text-[11px] font-semibold text-ink/70" style={{ background: m.tint }}>
                {m.initials}
              </span>
              <span className="grid min-w-0 flex-1 gap-0.5">
                <span className="flex items-baseline gap-2">
                  <span className={cn('truncate text-[13px] text-ink', i <= OPEN && 'font-semibold')}>{m.from}</span>
                  <span className="ml-auto text-[11px] text-ink/40 tabular-nums">{m.time}</span>
                </span>
                <span className="truncate text-[12.5px] text-ink/80">{m.subject}</span>
                <span className="truncate text-[12px] text-ink/45">{m.snippet}</span>
              </span>
            </div>
          ))}
        </div>
        <div className="flex min-w-0 flex-col gap-5 px-7 pt-[72px] max-lg:hidden">
          <span className="text-[19px] font-semibold tracking-[-0.02em] text-ink">Your receipt for November</span>
          <span className="flex items-center gap-3">
            <span className="grid size-9 place-items-center rounded-full bg-[#fdecc8] text-[12px] font-semibold text-ink/70">B</span>
            <span className="grid">
              <span className="text-[13px] font-medium text-ink">Billing</span>
              <span className="text-[12px] text-ink/45">to me, 8:15</span>
            </span>
          </span>
          <span className="grid gap-2.5">
            <Line w="88%" />
            <Line w="62%" />
          </span>
          <span className="grid rounded-[12px] border border-ink/[0.07] text-[13px]">
            {RECEIPT.map(([item, price]) => (
              <span key={item} className="flex justify-between border-b border-ink/[0.06] px-4 py-2.5 text-ink/70">
                {item}
                <span className="tabular-nums">{price}</span>
              </span>
            ))}
            <span className="flex justify-between px-4 py-2.5 font-semibold text-ink">
              Total
              <span className="tabular-nums">$20.00</span>
            </span>
          </span>
        </div>
      </div>
    </div>
  );
}

/** Filled status circle with a check, as the library draws it. Returns an svg. */
function Check() {
  return (
    <svg aria-hidden viewBox="0 0 20 20" className="size-5 shrink-0">
      <circle cx="10" cy="10" r="9" fill={LIGHT.success} />
      <path d="M6 10.4l2.6 2.5L14 7.5" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** The featured toast at the top of the app, with the faint loading pill it morphed from. Returns a div. */
function FeaturedToast() {
  return (
    <div className="absolute top-[calc(7%+58px)] left-1/2 flex -translate-x-1/2 flex-col items-center max-sm:top-[calc(7%+44px)] max-sm:scale-75">
      <span className="absolute -top-3 flex h-9 scale-90 items-center rounded-full bg-white/70 px-4 text-[13px] font-medium text-ink/40 shadow-[0_0_0_1px_rgb(5_10_23/0.05)] blur-[1.5px]">
        Deleting…
      </span>
      <div className="relative flex h-12 scale-110 items-center gap-2.5 overflow-hidden rounded-full bg-white pr-1.5 pl-3.5 text-[15px] font-medium whitespace-nowrap text-ink shadow-[0_18px_40px_-14px_rgb(15_45_130/0.45),0_0_0_1px_rgb(5_10_23/0.07)]">
        <Check />
        Message deleted
        <span className="ml-3 rounded-full bg-ink px-4 py-2 text-[13px] text-white">Undo</span>
        <span className="absolute inset-x-5 bottom-0 h-[2px] rounded-full bg-ink/[0.06]">
          <span className="block h-full w-[62%] rounded-full bg-ink/25" />
        </span>
      </div>
    </div>
  );
}

/**
 * Home showcase frame. TEMPORARY (see the note above): the stage shows a light mail app with one toast over it on a
 * soft sky backdrop. Returns the showcase.
 */
export function HeroShowcase() {
  return (
    <div>
      <Showcase>
        <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden bg-[linear-gradient(180deg,#e9f0ff,#f6f8fc_60%)] select-none">
          <div className="absolute inset-0 bg-[radial-gradient(rgb(31_91_255/0.12)_1px,transparent_1px)] [background-size:22px_22px] [mask-image:linear-gradient(#000,transparent_70%)]" />
          <div className="absolute -top-1/3 left-1/2 h-2/3 w-3/4 -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgb(61_123_255/0.22),transparent)]" />
          <MailApp />
          <FeaturedToast />
        </div>
      </Showcase>
    </div>
  );
}
