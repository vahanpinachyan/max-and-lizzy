/**
 * The three things a shopper wants to know before they commit: how they get
 * the toy, how fast, and what happens if it's wrong.
 *
 * All three facts already existed — in /policies/returns, in
 * data/fulfillment.ts and in the announcement bar — but nowhere near the
 * moment someone actually decides. PostHog showed 17 of 20 people who added
 * a toy to the basket never even opened the cart page: the basket panel gave
 * them a price and a button and no reason to carry on. So this sits in two
 * places, both of them decision points: under the price on a product page,
 * and above the checkout button in the basket panel.
 *
 * It takes its copy as props rather than reading the dictionary itself, so
 * the same component works in the Server Component product page (which uses
 * `getServerDictionary`) and in the client-side basket panel (which uses
 * `useTranslations`).
 */

export interface AssuranceCopy {
  pickup: string;
  delivery: string;
  returns: string;
}

/** Shared geometry so the three icons sit on the same optical baseline. */
const ICON_PROPS = {
  width: 18,
  height: 18,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.5,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
} as const;

function StorefrontIcon() {
  return (
    <svg {...ICON_PROPS}>
      <path d="M3.5 9.5V19a1 1 0 0 0 1 1h15a1 1 0 0 0 1-1V9.5" />
      <path d="M2.5 9.5 4.8 4.6a1 1 0 0 1 .9-.6h12.6a1 1 0 0 1 .9.6l2.3 4.9" />
      <path d="M9.5 20v-5.5h5V20" />
    </svg>
  );
}

function VanIcon() {
  return (
    <svg {...ICON_PROPS}>
      <path d="M2.5 6.5h10v9h-10a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1Z" />
      <path d="M12.5 9h4l3 3.2v3.3h-7" />
      <circle cx="7" cy="17.5" r="1.8" />
      <circle cx="17" cy="17.5" r="1.8" />
    </svg>
  );
}

function ReturnIcon() {
  return (
    <svg {...ICON_PROPS}>
      <path d="M3.5 11.5a8.5 8.5 0 1 1 2.8 6.3" />
      <path d="M3.5 6v5.5H9" />
    </svg>
  );
}

const ROWS = [
  { key: "pickup", Icon: StorefrontIcon },
  { key: "delivery", Icon: VanIcon },
  { key: "returns", Icon: ReturnIcon },
] as const;

export function Assurances({
  copy,
  className = "",
}: {
  copy: AssuranceCopy;
  /** Lands on the list itself, so each placement supplies its own framing. */
  className?: string;
}) {
  return (
    <ul className={`space-y-2.5 text-sm text-espresso/80 ${className}`}>
      {ROWS.map(({ key, Icon }) => (
        <li key={key} className="flex items-start gap-2.5">
          <span className="mt-px shrink-0 text-sage-dark">
            <Icon />
          </span>
          {/* min-w-0 so a long unbroken word wraps rather than pushing the
              row wider than the panel. */}
          <span className="min-w-0">{copy[key]}</span>
        </li>
      ))}
    </ul>
  );
}
