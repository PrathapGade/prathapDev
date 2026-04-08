import Image from 'next/image';
import Link from 'next/link';
import { ButtonLink } from '@/components/ui/button';
import { VrTemplateGallery } from '@/components/marketing/vr-template-gallery';
import { demoEventPath, demoEventSpatialPath } from '@/lib/demo-routes';

/** Consistent Next.js navigation for marketing → app routes (avoids stale prefetch RSC payloads). */
const demoNav = { prefetch: false as const, scroll: true as const };

const FOOTER_COLUMNS: { title: string; links: { href: string; label: string }[] }[] = [
  {
    title: 'Product',
    links: [
      { href: demoEventPath, label: 'Live demo event' },
      { href: demoEventSpatialPath, label: 'Spatial venue demo' },
      { href: '/auth/login', label: 'Sign in' },
    ],
  },
  {
    title: 'Learn more',
    links: [
      { href: '#venues', label: 'Venue environments' },
      { href: '#platform', label: 'Platform overview' },
      { href: '#solutions', label: 'Use cases' },
      { href: '#faq', label: 'FAQ' },
    ],
  },
];

/** Screens used in #platform — files in /public/marketing-platform */
const PLATFORM_VISUALS = [
  {
    src: '/marketing-platform/lobby-university-fair.png',
    alt: 'Virtual university fair lobby with exhibitor booths, info desk, and wayfinding under a glass dome',
    title: 'Exhibit lobby',
    caption: 'Central arrival, university booths, seminar and networking signage, and concierge-style support.',
    layout: 'hero' as const,
  },
  {
    src: '/marketing-platform/auditorium-plenary.png',
    alt: 'University fair conference auditorium with large stage screen and tiered seating',
    title: 'Keynote auditorium',
    caption: 'Plenary screen, presenter stage, and tiered seating for flagship sessions and live programming.',
    layout: 'half' as const,
  },
  {
    src: '/marketing-platform/auditorium-info-desk.png',
    alt: 'Auditorium with information desk, directional signage, and main presentation screen',
    title: 'Welcome & orientation',
    caption: 'Info desk, session branding on the main display, and clear paths to webinar hall, exhibits, and counselling.',
    layout: 'half' as const,
  },
];

const PLATFORM_POINTS = [
  {
    title: 'Branded event sites',
    text: 'Public pages, registration, and help content scoped per tenant with consistent visual identity.',
  },
  {
    title: 'Structured venues',
    text: 'Lobby, zones, booths, and rooms so attendees navigate a programme—not a flat microsite.',
  },
  {
    title: 'Live programming',
    text: 'Sessions and rooms designed to keep participants inside one experience during live moments.',
  },
  {
    title: 'Lead capture',
    text: 'Forms at exhibitor touchpoints with data your team can export or connect to downstream tools.',
  },
] as const;

const SOLUTIONS = [
  {
    title: 'Trade shows & expos',
    text: 'Exhibit halls, partner booths, and session tracks for sponsor-led and association programmes.',
  },
  {
    title: 'Education & career journeys',
    text: 'Fairs, onboarding flows, and multi-stakeholder events where clarity and trust matter.',
  },
  {
    title: 'Corporate & internal',
    text: 'Briefings, SKOs, and internal benefits or training events with role-aware access.',
  },
] as const;

const FAQ = [
  {
    q: 'What does the platform include?',
    a: 'Multi-tenant isolation, branded public sites, venue structure (lobby, zones, booths, rooms), optional 3D spatial navigation, scheduling, live session flows where configured, and operator tooling for content and registrations.',
  },
  {
    q: 'How can we evaluate it?',
    a: 'Open the live demo event for the full attendee site, or the spatial demo for the walkable 3D floor. Teams with credentials use the manager console for back-office workflows.',
  },
  {
    q: 'Is branding supported?',
    a: 'Yes. Primary, accent, and secondary colors, logos, and support contacts can be reflected across public pages and console surfaces via tenant profile data.',
  },
  {
    q: 'How does live video work?',
    a: 'The application supports in-browser live experiences when your deployment integrates a realtime provider. Capacity and provider specifics depend on your environment.',
  },
] as const;

export function PlatformMarketingPage() {
  return (
    <div className="min-h-dvh bg-white text-slate-900 antialiased">
      <header className="sticky top-0 z-50 border-b border-slate-200 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-[4.25rem] max-w-7xl items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-900 text-sm font-bold tracking-tight text-white">
              VEP
            </span>
            <span className="hidden text-[0.9375rem] font-semibold tracking-tight text-slate-900 sm:inline">
              Virtual Event Platform
            </span>
          </Link>
          <nav className="hidden items-center gap-10 text-[0.8125rem] font-semibold text-slate-600 md:flex" aria-label="Primary">
            <a href="#venues" className="transition-colors hover:text-slate-900">
              Venues
            </a>
            <a href="#platform" className="transition-colors hover:text-slate-900">
              Platform
            </a>
            <a href="#solutions" className="transition-colors hover:text-slate-900">
              Solutions
            </a>
            <a href="#faq" className="transition-colors hover:text-slate-900">
              FAQ
            </a>
          </nav>
          <div className="flex items-center gap-3">
            <Link
              href="/auth/login"
              prefetch={false}
              className="text-[0.8125rem] font-semibold text-slate-600 transition-colors hover:text-slate-900"
            >
              Sign in
            </Link>
            <ButtonLink
              href={demoEventPath}
              {...demoNav}
              variant="outline"
              className="rounded-md border-slate-300 px-4 py-2.5 text-[0.8125rem] font-semibold text-slate-900 shadow-sm hover:bg-slate-50"
            >
              View demo
            </ButtonLink>
          </div>
        </div>
      </header>

      <main>
        {/* Hero — vFairs-style: headline, supporting line, CTAs, product imagery */}
        <section className="border-b border-slate-200 bg-slate-50/80">
          <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:flex lg:items-center lg:gap-16 lg:px-8 lg:py-24">
            <div className="max-w-xl shrink-0 lg:max-w-[34rem]">
              <p className="text-[0.6875rem] font-bold uppercase tracking-[0.14em] text-slate-500">Event management software</p>
              <h1 className="mt-4 font-display text-[2rem] font-bold leading-[1.15] tracking-tight text-slate-900 sm:text-4xl lg:text-[2.75rem] lg:leading-[1.1]">
                Run virtual and hybrid programmes on one platform
              </h1>
              <p className="mt-5 text-base leading-relaxed text-slate-600 sm:text-lg">
                Registration, branded sites, lobby and auditorium experiences, exhibit structure, and live sessions—organized
                per tenant so each organization’s attendees stay in a single, coherent venue.
              </p>
              <ul className="mt-6 space-y-2.5 text-sm text-slate-600">
                <li className="flex gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-400" aria-hidden />
                  Multi-tenant isolation and branding
                </li>
                <li className="flex gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-400" aria-hidden />
                  2D event sites plus optional 3D spatial navigation
                </li>
                <li className="flex gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-400" aria-hidden />
                  Operator console for content and registrations
                </li>
              </ul>
              <div className="mt-9 flex flex-wrap gap-3">
                <ButtonLink
                  href={demoEventPath}
                  {...demoNav}
                  variant="secondary"
                  className="min-h-11 rounded-md px-7 text-[0.875rem] font-semibold shadow-sm"
                >
                  Explore live demo
                </ButtonLink>
                <ButtonLink
                  href={demoEventSpatialPath}
                  {...demoNav}
                  variant="outline"
                  className="min-h-11 rounded-md border-slate-300 px-7 text-[0.875rem] font-semibold"
                >
                  Open spatial demo
                </ButtonLink>
              </div>
            </div>
            <div className="relative mt-14 min-h-[280px] flex-1 lg:mt-0 lg:min-h-[420px]">
              <div className="relative mx-auto aspect-[16/10] w-full max-w-2xl overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg lg:max-w-none">
                <Image
                  src="/vr-templates/atrium-lobby.png"
                  alt="Virtual event atrium lobby with exhibition layout"
                  fill
                  className="object-cover"
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  priority
                />
              </div>
              <div className="relative z-[1] mx-auto mt-4 w-[88%] max-w-md overflow-hidden rounded-xl border border-slate-200 bg-white shadow-md sm:absolute sm:bottom-0 sm:left-0 sm:mt-0 sm:w-[46%] sm:max-w-sm lg:w-[42%]">
                <div className="relative aspect-[16/10] w-full">
                  <Image
                    src="/vr-templates/auditorium-stage.png"
                    alt="Virtual keynote auditorium with stage and seating"
                    fill
                    className="object-cover"
                    sizes="(max-width: 640px) 88vw, 320px"
                  />
                </div>
                <p className="border-t border-slate-100 bg-slate-50 px-3 py-2 text-center text-[0.6875rem] font-semibold uppercase tracking-wide text-slate-500">
                  Keynote auditorium
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Credibility strip */}
        <section className="border-b border-slate-200 bg-white py-10">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <p className="text-center text-[0.6875rem] font-bold uppercase tracking-[0.16em] text-slate-500">
              Built for professional programmes
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-x-10 gap-y-3 text-sm font-semibold text-slate-700">
              <span>Structured venues</span>
              <span className="hidden h-4 w-px bg-slate-200 sm:block" aria-hidden />
              <span>Tenant-scoped data</span>
              <span className="hidden h-4 w-px bg-slate-200 sm:block" aria-hidden />
              <span>Spatial-ready</span>
              <span className="hidden h-4 w-px bg-slate-200 sm:block" aria-hidden />
              <span>Manager console</span>
            </div>
          </div>
        </section>

        {/* Lobby + auditorium narrative with images */}
        <section id="venues" className="scroll-mt-24 border-b border-slate-200 bg-white py-16 sm:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-3xl text-center">
              <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                Lobby and auditorium experiences attendees recognize
              </h2>
              <p className="mt-4 text-base leading-relaxed text-slate-600">
                Reference environments mirror how real trade shows and conferences are laid out—central arrival, orientation,
                and a dedicated space for keynotes and plenary content.
              </p>
            </div>

            <div className="mt-16 grid gap-14 lg:grid-cols-2 lg:items-center lg:gap-20">
              <div className="order-2 lg:order-1">
                <p className="text-[0.6875rem] font-bold uppercase tracking-[0.14em] text-slate-500">Arrival & orientation</p>
                <h3 className="mt-3 font-display text-xl font-bold text-slate-900 sm:text-2xl">Atrium lobby & expo hub</h3>
                <p className="mt-4 text-sm leading-relaxed text-slate-600 sm:text-base">
                  A clear entry point with wayfinding, exhibitor presence, and paths into halls and sessions. Suited to
                  public programmes where first impressions and sponsor visibility matter.
                </p>
              </div>
              <div className="order-1 lg:order-2">
                <div className="relative aspect-[16/10] overflow-hidden rounded-xl border border-slate-200 shadow-md">
                  <Image
                    src="/vr-templates/atrium-lobby.png"
                    alt="Atrium and expo hub lobby environment"
                    fill
                    className="object-cover"
                    sizes="(max-width: 1024px) 100vw, 50vw"
                  />
                </div>
              </div>
            </div>

            <div className="mt-20 grid gap-14 lg:grid-cols-2 lg:items-center lg:gap-20">
              <div className="relative aspect-[16/10] overflow-hidden rounded-xl border border-slate-200 shadow-md">
                <Image
                  src="/vr-templates/auditorium-stage.png"
                  alt="Keynote auditorium with stage and screen"
                  fill
                  className="object-cover"
                  sizes="(max-width: 1024px) 100vw, 50vw"
                />
              </div>
              <div>
                <p className="text-[0.6875rem] font-bold uppercase tracking-[0.14em] text-slate-500">Programme & plenary</p>
                <h3 className="mt-3 font-display text-xl font-bold text-slate-900 sm:text-2xl">Keynote auditorium</h3>
                <p className="mt-4 text-sm leading-relaxed text-slate-600 sm:text-base">
                  Tiered seating and stage focus for flagship sessions. Pairs with scheduled programming and live join flows
                  so plenary content sits alongside exhibit and breakout activity.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Reference gallery — all three template images */}
        <section className="border-b border-slate-200 bg-slate-50 py-16 sm:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-3xl text-center">
              <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                Reference environment library
              </h2>
              <p className="mt-4 text-base text-slate-600">
                Production spatial experiences can follow the same visual language across lobby, auditorium, and main hall.
              </p>
            </div>
            <div className="mt-12">
              <VrTemplateGallery />
            </div>
          </div>
        </section>

        {/* Platform — product visuals + capability grid */}
        <section id="platform" className="scroll-mt-24 border-b border-slate-200 bg-white py-16 sm:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-3xl">
              <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Platform overview</h2>
              <p className="mt-4 text-base leading-relaxed text-slate-600">
                From attendee-facing sites to operator workflows—modular capabilities you can phase in without fragmenting the
                experience. Below are reference environments for lobby, plenary, and welcome flows.
              </p>
            </div>

            <div className="mt-12 space-y-8">
              {PLATFORM_VISUALS.filter((v) => v.layout === 'hero').map((v) => (
                <figure key={v.src} className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50 shadow-sm">
                  <div className="relative aspect-[21/9] w-full min-h-[200px] sm:aspect-[2/1]">
                    <Image src={v.src} alt={v.alt} fill className="object-cover object-center" sizes="(max-width: 1280px) 100vw, 1280px" priority />
                  </div>
                  <figcaption className="border-t border-slate-200 bg-white px-5 py-4 sm:px-6">
                    <h3 className="text-base font-bold text-slate-900 sm:text-lg">{v.title}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-slate-600">{v.caption}</p>
                  </figcaption>
                </figure>
              ))}
              <div className="grid gap-8 lg:grid-cols-2">
                {PLATFORM_VISUALS.filter((v) => v.layout === 'half').map((v) => (
                  <figure key={v.src} className="flex h-full flex-col overflow-hidden rounded-xl border border-slate-200 bg-slate-50 shadow-sm">
                    <div className="relative aspect-[16/10] w-full min-h-[180px] flex-1">
                      <Image src={v.src} alt={v.alt} fill className="object-cover object-center" sizes="(max-width: 1024px) 100vw, 50vw" />
                    </div>
                    <figcaption className="border-t border-slate-200 bg-white px-5 py-4">
                      <h3 className="text-base font-bold text-slate-900">{v.title}</h3>
                      <p className="mt-1 text-sm leading-relaxed text-slate-600">{v.caption}</p>
                    </figcaption>
                  </figure>
                ))}
              </div>
            </div>

            <ul className="mt-16 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
              {PLATFORM_POINTS.map((item) => (
                <li key={item.title} className="rounded-lg border border-slate-200 bg-slate-50/50 p-6">
                  <h3 className="text-[0.9375rem] font-bold text-slate-900">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.text}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="solutions" className="scroll-mt-24 border-b border-slate-200 bg-slate-50 py-16 sm:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Common use cases</h2>
            <p className="mt-4 max-w-3xl text-base text-slate-600">
              Organizations use the stack wherever a programme should feel like a venue—not a folder of disconnected links.
            </p>
            <ul className="mt-12 grid gap-6 md:grid-cols-3">
              {SOLUTIONS.map((s) => (
                <li key={s.title} className="rounded-lg border border-slate-200 bg-white p-8 shadow-sm">
                  <h3 className="text-lg font-bold text-slate-900">{s.title}</h3>
                  <p className="mt-3 text-sm leading-relaxed text-slate-600">{s.text}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="faq" className="scroll-mt-24 bg-white py-16 sm:py-24">
          <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
            <h2 className="text-center font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Frequently asked questions
            </h2>
            <div className="mt-12 space-y-2">
              {FAQ.map((item) => (
                <details
                  key={item.q}
                  className="group rounded-lg border border-slate-200 bg-slate-50/30 px-5 open:bg-white open:shadow-sm"
                >
                  <summary className="cursor-pointer list-none py-4 text-left text-[0.9375rem] font-semibold text-slate-900 [&::-webkit-details-marker]:hidden">
                    <span className="flex items-center justify-between gap-4">
                      {item.q}
                      <span className="text-slate-400 transition group-open:rotate-180" aria-hidden>
                        ▼
                      </span>
                    </span>
                  </summary>
                  <p className="border-t border-slate-100 pb-4 pt-3 text-sm leading-relaxed text-slate-600">{item.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="border-t border-slate-200 bg-slate-900 py-16 text-white">
          <div className="mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8">
            <h2 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">See the platform in action</h2>
            <p className="mx-auto mt-3 max-w-xl text-sm text-slate-300 sm:text-base">
              Open the demo event for the full site experience, or the spatial demo for the 3D venue walkthrough.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <ButtonLink href={demoEventPath} {...demoNav} variant="onDark" className="min-h-11 rounded-md px-8">
                View demo
              </ButtonLink>
              <ButtonLink
                href={demoEventSpatialPath}
                {...demoNav}
                variant="outlineOnDark"
                className="min-h-11 rounded-md border-slate-500 px-8"
              >
                Spatial demo
              </ButtonLink>
              <ButtonLink href="/auth/login" prefetch={false} scroll variant="outlineOnDark" className="min-h-11 rounded-md border-slate-500 px-8">
                Sign in
              </ButtonLink>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-slate-50">
        <div className="mx-auto grid max-w-7xl gap-12 px-4 py-14 sm:grid-cols-2 sm:px-6 md:grid-cols-4 lg:px-8">
          <div className="md:col-span-2">
            <p className="text-sm font-bold text-slate-900">Virtual Event Platform</p>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-slate-600">
              Event management software for virtual and hybrid programmes: registration, venues, live experiences, and
              operator tools—in one tenant-aware stack.
            </p>
          </div>
          {FOOTER_COLUMNS.map((col) => (
            <div key={col.title}>
              <p className="text-[0.6875rem] font-bold uppercase tracking-wider text-slate-500">{col.title}</p>
              <ul className="mt-4 space-y-2.5">
                {col.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      {...(link.href.startsWith('/t/') ? { prefetch: false as const } : {})}
                      className="text-sm font-medium text-slate-700 hover:text-slate-900"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="border-t border-slate-200 py-6 text-center text-xs text-slate-500">
          © {new Date().getFullYear()} Virtual Event Platform. All rights reserved.
        </div>
      </footer>
    </div>
  );
}
