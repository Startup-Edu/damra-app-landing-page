import type { ReactNode } from "react"
import Link from "next/link"
import { ArrowUpDown, CircleCheckBig, Coins, Link2, ListChecks, Map, Medal, TextCursorInput, ToggleLeft, Trophy } from "lucide-react"
import { Badge, Icon, buttonClass, cx } from "@/ds"
import type { Locale } from "@/i18n/config"
import type { Dictionary } from "@/i18n/km"
import { DASHBOARD_URL } from "@/lib/site"
import { SAMPLES } from "./samples"
import { TryQuiz } from "./TryQuiz"

const WIDTH = "mx-auto w-full max-w-6xl px-4 sm:px-6"
const FEATURE_ICONS = { paths: Map, contests: Trophy, coins: Coins, leaderboard: Medal }
const TYPE_ICONS = {
  MCQ: CircleCheckBig,
  MULTI_SELECT: ListChecks,
  TRUE_FALSE: ToggleLeft,
  FILL_BLANK: TextCursorInput,
  MATCHING: Link2,
  ORDER: ArrowUpDown,
}
const keysOf = <T extends object>(o: T) => Object.keys(o) as (keyof T)[]

function Section({ id, title, lead, sunken, children }: { id?: string; title: string; lead?: string; sunken?: boolean; children: ReactNode }) {
  return (
    <section id={id} className={cx("scroll-mt-16 py-16 lg:py-24", sunken && "bg-surface-sunken")}>
      <div className={WIDTH}>
        <h2 className="text-balance text-ink [font:var(--text-h2)] lg:[font:var(--text-h1)]">{title}</h2>
        {lead ? <p className="body-lg mt-3 max-w-2xl text-ink-muted">{lead}</p> : null}
        <div className="mt-10">{children}</div>
      </div>
    </section>
  )
}

export function Landing({ locale, t }: { locale: Locale; t: Dictionary }) {
  const l = t.landing
  const other = locale === "km" ? { locale: "en", label: "English" } : { locale: "km", label: "ខ្មែរ" }
  const signUp = `/${locale}/sign-up`
  const signIn = `/${locale}/sign-in`
  const sections = { learn: l.nav.learn, questions: l.nav.questions, teachers: l.nav.teachers, faq: l.nav.faq }
  const bilingual = SAMPLES[2]

  return (
    <>
      <header className="sticky top-0 z-10 bg-surface pt-[env(safe-area-inset-top)] shadow-xs">
        <div className={cx(WIDTH, "flex h-16 items-center gap-2")}>
          <span className="h3 mr-auto font-bold text-ink">{t.appName}</span>
          <nav aria-label={l.nav.label} className="mr-4 hidden gap-6 lg:flex">
            {keysOf(sections).map((id) => (
              <a key={id} href={`#${id}`} className="label text-ink-muted hover:text-ink">
                {sections[id]}
              </a>
            ))}
          </nav>
          {/* Plain links: this page is shown at /km and /en, not at its own address. */}
          <Link href={`/${other.locale}`} lang={other.locale} hrefLang={other.locale} prefetch={false} className={buttonClass({ variant: "ghost" })}>
            {other.label}
          </Link>
          <Link href={signIn} className={buttonClass()}>
            {t.auth.signIn}
          </Link>
          <Link href={signUp} className={cx(buttonClass({ variant: "primary" }), "max-sm:hidden!")}>
            {t.welcome.getStarted}
          </Link>
        </div>
      </header>

      <main>
        <section className={cx(WIDTH, "grid items-center gap-12 py-12 lg:grid-cols-[1fr_440px] lg:gap-20 lg:py-20")}>
          <div>
            <h1 className="text-balance text-ink [font:var(--text-h1)] lg:[font:var(--text-display-xl)]">{t.tagline}</h1>
            <p className="body-lg mt-5 max-w-xl text-ink-muted">{l.hero.lead}</p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link href={signUp} className={buttonClass({ variant: "primary", size: "lg" })}>
                {t.welcome.getStarted}
              </Link>
              <a href="#try" className={cx(buttonClass({ size: "lg" }), "lg:hidden!")}>
                {l.try.title}
              </a>
            </div>
            <p className="body-sm mt-4 text-ink-muted">{l.hero.note}</p>
          </div>
          <div id="try" className="scroll-mt-20">
            <p className="label mb-3 text-ink-muted">{l.try.lead}</p>
            <TryQuiz locale={locale} labels={t.play} copy={l.try} typeNames={l.types.names} />
          </div>
        </section>

        <Section id="learn" title={l.features.title} lead={l.features.lead} sunken>
          <ul className="grid gap-x-12 gap-y-10 sm:grid-cols-2">
            {keysOf(FEATURE_ICONS).map((key) => {
              const FeatureIcon = FEATURE_ICONS[key]
              return (
                <li key={key} className="flex gap-4">
                  <span className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary-text">
                    <FeatureIcon size={24} strokeWidth={1.75} aria-hidden />
                  </span>
                  <div>
                    <h3 className="h4 text-ink">{l.features[key].title}</h3>
                    <p className="body mt-1 text-ink-muted">{l.features[key].body}</p>
                  </div>
                </li>
              )
            })}
          </ul>
        </Section>

        <Section title={l.steps.title}>
          <ol className="grid gap-8 md:grid-cols-3 md:gap-12">
            {[l.steps.one, l.steps.two, l.steps.three].map((step, i) => (
              <li key={step.title}>
                <span className="text-primary-text [font:var(--text-display)]" aria-hidden>
                  {i + 1}
                </span>
                <h3 className="h4 mt-2 text-ink">{step.title}</h3>
                <p className="body mt-1 text-ink-muted">{step.body}</p>
              </li>
            ))}
          </ol>
        </Section>

        <Section id="questions" title={l.types.title} lead={l.types.lead} sunken>
          <ul className="grid gap-x-12 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
            {keysOf(TYPE_ICONS).map((type) => {
              const TypeIcon = TYPE_ICONS[type]
              return (
                <li key={type} className="flex gap-3">
                  <TypeIcon size={24} strokeWidth={1.75} className="mt-0.5 shrink-0 text-primary-text" aria-hidden />
                  <div>
                    <h3 className="h4 text-ink">{l.types.names[type]}</h3>
                    <p className="body-sm text-ink-muted">{l.types.bodies[type]}</p>
                  </div>
                </li>
              )
            })}
          </ul>
        </Section>

        <Section title={l.bilingual.title} lead={l.bilingual.lead}>
          <div className="grid gap-4 md:grid-cols-2">
            {[
              { lang: "km", name: "ខ្មែរ", question: bilingual.question.questionTextKh, why: bilingual.explanationKh },
              { lang: "en", name: "English", question: bilingual.question.questionTextEn, why: bilingual.explanationEn },
            ].map((side) => (
              <div key={side.lang} lang={side.lang} className="rounded-lg bg-surface-sunken p-6">
                <p className="label text-primary-text">{side.name}</p>
                <p className="h4 mt-3 text-ink">{side.question}</p>
                <p className="body mt-2 text-ink-muted">{side.why}</p>
              </div>
            ))}
          </div>
        </Section>

        <Section id="teachers" title={l.teachers.title} lead={l.teachers.lead} sunken>
          <ul className="grid gap-x-12 gap-y-4 md:grid-cols-2">
            {[l.teachers.write, l.teachers.import, l.teachers.contests, l.teachers.approve].map((text) => (
              <li key={text} className="body flex gap-3 text-ink">
                <Icon name="check" className="mt-0.5 text-primary-text" />
                {text}
              </li>
            ))}
          </ul>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <a href={`${DASHBOARD_URL}/auth/register`} className={buttonClass({ size: "lg" })}>
              {l.teachers.signUp}
            </a>
            <a href={`${DASHBOARD_URL}/auth/login`} className={buttonClass({ variant: "ghost", size: "lg" })}>
              {l.teachers.signIn}
            </a>
          </div>
        </Section>

        <Section title={l.soon.title}>
          <ul className="grid gap-8 md:grid-cols-2 md:gap-12">
            {[l.soon.battles, l.soon.exams].map((item) => (
              <li key={item.title}>
                <Badge>{t.common.comingSoon}</Badge>
                <h3 className="h4 mt-3 text-ink">{item.title}</h3>
                <p className="body mt-1 text-ink-muted">{item.body}</p>
              </li>
            ))}
          </ul>
        </Section>

        <Section id="faq" title={l.faq.title} sunken>
          <div className="max-w-3xl divide-y divide-line">
            {[l.faq.free, l.faq.coins, l.faq.device, l.faq.offline, l.faq.teacher].map((item) => (
              <details key={item.q} className="group">
                <summary className="h4 flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-ink [&::-webkit-details-marker]:hidden">
                  {item.q}
                  <Icon name="chevron-down" className="text-ink-muted transition-transform group-open:rotate-180 motion-reduce:transition-none" />
                </summary>
                <p className="body pb-5 text-ink-muted">{item.a}</p>
              </details>
            ))}
          </div>
        </Section>

        <section className="bg-primary py-16 text-on-primary lg:py-20">
          <div className={cx(WIDTH, "flex flex-col items-start gap-8 lg:flex-row lg:items-center lg:justify-between")}>
            <h2 className="text-balance [font:var(--text-h1)]">{l.final.title}</h2>
            <Link href={signUp} className={cx(buttonClass({ size: "lg" }), "shrink-0")}>
              {t.auth.signUp}
            </Link>
          </div>
        </section>
      </main>

      <footer className={cx(WIDTH, "flex flex-col gap-4 py-10 pb-[max(env(safe-area-inset-bottom),40px)] sm:flex-row sm:items-center sm:justify-between")}>
        <p className="body-sm text-ink-muted">
          <span className="font-semibold text-ink">{t.appName}</span> · {l.footer.motto}
        </p>
        <p className="body-sm text-ink-muted">© 2026 Damra</p>
      </footer>
    </>
  )
}
