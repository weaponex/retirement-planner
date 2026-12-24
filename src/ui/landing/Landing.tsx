// The landing page (G-UX2, UX4, UX5; mockup docs/designs/mockups/ux/landing.html):
// what the planner is, screenshots of the sample plan's charts, what it
// covers, what it is not, and the three ways in. It reads nothing from the
// store except through the buttons.
import balancesDesktop from './shots/balances-desktop.png';
import balancesDesktopDark from './shots/balances-desktop-dark.png';
import balancesPhone from './shots/balances-phone.png';
import balancesPhoneDark from './shots/balances-phone-dark.png';
import incomeDesktop from './shots/income-desktop.png';
import incomeDesktopDark from './shots/income-desktop-dark.png';
import incomePhone from './shots/income-phone.png';
import incomePhoneDark from './shots/income-phone-dark.png';
import estateDesktop from './shots/estate-desktop.png';
import estateDesktopDark from './shots/estate-desktop-dark.png';
import estatePhone from './shots/estate-phone.png';
import estatePhoneDark from './shots/estate-phone-dark.png';
import { HOW } from '../content/howItWorks';
import { LANDING } from '../content/landing';
import { useOpenHow } from '../howItWorks/context';
import { ImportButton, SampleButton } from '../planButtons';
import { useTheme, type Theme } from '../theme';

/** Starting any way counts as accepting the line by the buttons (UX3). */
export const SEEN_KEY = 'rp.disclaimer.seen';
export function markSeen() {
  try {
    localStorage.setItem(SEEN_KEY, '1');
  } catch {
    // Private windows can refuse storage; nothing else depends on the flag.
  }
}

/** One picture's files: a look for each width (UX5, UX26). */
interface ShotFiles {
  desktop: string;
  phone: string;
}
const SHOTS: Record<'balances' | 'income' | 'estate', Record<Theme, ShotFiles>> = {
  balances: {
    light: { desktop: balancesDesktop, phone: balancesPhone },
    dark: { desktop: balancesDesktopDark, phone: balancesPhoneDark },
  },
  income: {
    light: { desktop: incomeDesktop, phone: incomePhone },
    dark: { desktop: incomeDesktopDark, phone: incomePhoneDark },
  },
  estate: {
    light: { desktop: estateDesktop, phone: estatePhone },
    dark: { desktop: estateDesktopDark, phone: estatePhoneDark },
  },
};

function Shot({ chart, alt }: { chart: keyof typeof SHOTS; alt: string }) {
  const { desktop, phone } = SHOTS[chart][useTheme()];
  return (
    <picture>
      <source media="(max-width: 760px)" srcSet={phone} />
      <img src={desktop} alt={alt} loading="lazy" className="land-shot" />
    </picture>
  );
}

export function Landing({ onNew, onStarted }: { onNew(): void; onStarted(): void }) {
  const started = () => {
    markSeen();
    onStarted();
  };
  const startNew = () => {
    markSeen();
    onNew();
  };
  const openHow = useOpenHow();
  const a = LANDING.actions;
  return (
    <div className="landing">
      <section className="land-hero">
        <div className="land-hero-text">
          <p className="land-kicker">{LANDING.kicker}</p>
          <p className="land-greeting">{LANDING.greeting}</p>
          <h1 className="display">{LANDING.title}</h1>
          <p className="lead">{LANDING.lead}</p>
          <div className="row">
            <button type="button" className="btn-primary" onClick={startNew}>
              {LANDING.startNew}
            </button>
            <SampleButton className="btn" label={LANDING.lookAround} onLoaded={started} />
          </div>
          <p className="note">{LANDING.accept}</p>
        </div>
        <figure className="card land-chart">
          <figcaption>
            <span className="note">{LANDING.chartCaption}</span>
            <b>Savings over time</b>
          </figcaption>
          <Shot
            chart="balances"
            alt="Sample plan: savings by account type over the years, rising to retirement and then drawn down."
          />
        </figure>
      </section>

      <section className="land-tiles" aria-label="What you can do">
        {LANDING.tiles.map((t) => (
          <div key={t.title} className="card land-tile">
            <p className="land-tile-title">{t.title}</p>
            <p className="land-tile-sub">{t.sub}</p>
            <p className="note">{t.text}</p>
          </div>
        ))}
      </section>

      <section className="land-more" aria-label="More from the sample plan">
        <figure className="card land-chart">
          <figcaption>
            <span className="note">{LANDING.chartCaption}</span>
            <b>Income by source</b>
          </figcaption>
          <Shot
            chart="income"
            alt="Sample plan: each year's money by source, from pay, CPP, OAS, pensions and withdrawals."
          />
        </figure>
        <figure className="card land-chart">
          <figcaption>
            <span className="note">{LANDING.chartCaption}</span>
            <b>Estate</b>
          </figcaption>
          <Shot
            chart="estate"
            alt="Sample plan: the estate at the second death, with the tax and probate taken off."
          />
        </figure>
      </section>

      <section className="land-covers" aria-labelledby="land-covers">
        <h2 id="land-covers" className="card-title">
          {LANDING.coversTitle}
        </h2>
        <ul className="land-badges">
          {LANDING.covers.map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ul>
      </section>

      <section className="land-actions" aria-label="Ways to start">
        <div className="card land-action">
          <p className="land-tile-title">{a.sample.title}</p>
          <p className="note">{a.sample.text}</p>
          <SampleButton className="btn" label="Sample" onLoaded={started} />
        </div>
        <div className="card land-action">
          <p className="land-tile-title">{a.new.title}</p>
          <p className="note">{a.new.text}</p>
          <button type="button" className="btn-primary" onClick={startNew}>
            New
          </button>
        </div>
        <div className="card land-action">
          <p className="land-tile-title">{a.import.title}</p>
          <p className="note">{a.import.text}</p>
          <ImportButton label="Import" className="btn" onLoaded={started} />
        </div>
      </section>

      <section className="land-not" role="note" aria-labelledby="land-not">
        <p id="land-not" className="land-tile-title">
          <span aria-hidden="true">⚠ </span>
          {LANDING.notTitle}
        </p>
        <p>{LANDING.notText}</p>
        <p>
          <button type="button" className="link" onClick={() => openHow()}>
            {HOW.name}
          </button>
        </p>
      </section>
    </div>
  );
}
