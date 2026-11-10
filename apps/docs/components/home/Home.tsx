import { Feature } from '@/components/site/Feature';
import { ButtonLink, PillLink, RiseWords } from '@/components/site/Hero';
import { HeroSky } from '@/components/site/HeroSky';
import { InstallButton } from '@/components/site/InstallButton';
import { LightFlood } from '@/components/site/LightFlood';
import { SiteFooter } from '@/components/site/SiteFooter';
import { CONTAINER } from '@/components/site/prose';
import { SiteNav } from '@/components/site/SiteNav';
import { CodeSample } from './CodeSample';
import { AccessArt, MorphArt, SpringArt, ThemeArt } from './FeatureArt';
import { HeroShowcase } from './HeroShowcase';
import { PositionArt } from './PositionArt';
import { RunCode } from './RunCode';
import { TryRow } from './TryRow';
import { cn } from '@/lib/cn';

const H2 = 'text-[clamp(32px,3.6vw,44px)] leading-[1.08] font-semibold tracking-[-0.03em] text-balance text-ink';
/** Inline code chip on paper; sized per context below. */
const CODE_CHIP = 'rounded-md bg-sunk px-1.5 py-0.5 font-mono whitespace-nowrap text-ink';
/** Inline code in 15px feature copy. */
const INLINE_CODE = cn(CODE_CHIP, 'text-[14px]');
/** Inline code in 18px lead copy. */
const INLINE_CODE_LG = cn(CODE_CHIP, 'text-[16px]');

/** Hero: pill, rising headline, subhead, install + docs, and the Try row of live toasts, on the sky. Returns the hero. */
function Hero() {
  return (
    <HeroSky>
      <div className="mx-auto flex w-full max-w-[1120px] flex-col items-center text-center">
        <div data-parallax="0.24">
          <PillLink href="/react-toast-animation/" className="hero-pill">
            Spring physics, zero dependencies
          </PillLink>
        </div>
        <div data-parallax="0.167" className="mt-[29px]">
          <RiseWords text="Toasts that feel alive" className="max-w-[680px] text-[clamp(44px,6.2vw,84px)] leading-[1.02] font-semibold tracking-[-0.042em] text-balance text-white" />
        </div>
        <div data-parallax="0.111" className="mt-6">
          <p className="hero-sub max-w-[600px] text-[19px] leading-[1.55] text-balance text-white/78">
            Boing is a React toast that springs, squashes and morphs in place instead of stacking. Zero dependencies. One component and one function call.
          </p>
        </div>
        <div data-parallax="0.069" className="mt-9 flex max-w-full flex-wrap justify-center gap-3">
          <InstallButton className="hero-install" />
          <ButtonLink href="/docs/" className="hero-secondary">
            Read the docs
          </ButtonLink>
        </div>
        <div data-parallax="0.069" className="hero-try mt-6 max-w-full">
          <TryRow />
        </div>
      </div>
    </HeroSky>
  );
}

/** "How it feels": five feature rows, each a real capability; most carry a code line that runs it, and the last moves the page's toaster. Returns a section. */
function Features() {
  return (
    <section aria-labelledby="how-it-feels" className={cn(CONTAINER, 'py-28 max-sm:py-20')}>
      <div className="mb-14 grid max-w-[680px] gap-4">
        <h2 id="how-it-feels" className={H2}>
          How it feels
        </h2>
        <p className="text-[18px] leading-relaxed text-pretty text-text-2">
          One toast on screen that changes shape as your app changes state, moved by a real spring.
        </p>
      </div>
      <div className="grid gap-6">
        <Feature
          title="One toast that morphs in place"
          art={<MorphArt />}
          skin="light"
          action={<RunCode id="promise" />}
          link={{ href: '/docs/#update', label: 'Update in place' }}
        >
          When a toast changes, Boing reshapes the one already on screen. Loading becomes success, an action becomes its confirmation, and width, height and
          content move together, so nothing piles up in the corner.
        </Feature>
        <Feature
          title="A spring you can tune"
          art={<SpringArt />}
          skin="dark"
          reverse
          action={<RunCode id="success" />}
          link={{ href: '/react-toast-animation/', label: 'How the animation works' }}
        >
          Motion comes from a damped spring, not a fixed-duration curve. <code className={INLINE_CODE}>springEasing()</code> bakes the same spring into a CSS{' '}
          <code className={INLINE_CODE}>linear()</code> easing and a duration, for your own transitions and Web Animations.
        </Feature>
        <Feature
          title="Accessible by default"
          art={<AccessArt />}
          skin="dawn"
          action={<RunCode id="error" />}
          link={{ href: '/toast-accessibility/', label: 'Toast accessibility' }}
        >
          Toasts are announced through polite status and assertive alert regions. Escape dismisses, Alt+T moves focus into the toast and pauses its timer.
          With reduced motion on, toasts fade instead of moving.
        </Feature>
        <Feature title="Styled with CSS variables" art={<ThemeArt />} skin="dark" reverse link={{ href: '/docs/#styling', label: 'Styling reference' }}>
          No stylesheet to import. Pick a light, dark or system theme, or set <code className={INLINE_CODE}>--boing-bg</code>,{' '}
          <code className={INLINE_CODE}>--boing-radius</code> and the status colours on <code className={INLINE_CODE}>.boing-viewport</code>.
        </Feature>
        <Feature title="Any corner of the screen" art={<PositionArt />} skin="dawn" link={{ href: '/docs/#options', label: 'Toaster options' }}>
          Put the toaster top or bottom, left, centre or right with one <code className={INLINE_CODE}>position</code> prop. Pick a spot on the screen
          here and this page’s toasts move there.
        </Feature>
      </div>
    </section>
  );
}

/** Setup section: what to write, beside the copyable snippet. Returns a section. */
function Setup() {
  return (
    <section aria-labelledby="setup" className={cn(CONTAINER, 'pb-32 max-sm:pb-20')}>
      <div className="grid items-center gap-10 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-16">
        <div className="grid gap-4">
          <h2 id="setup" className={H2}>
            One component, one function
          </h2>
          <p className="max-w-[46ch] text-[18px] leading-relaxed text-pretty text-text-2">
            Render <code className={INLINE_CODE_LG}>{'<Toaster />'}</code> once, then call <code className={INLINE_CODE_LG}>toast()</code> from anywhere.
            There is no provider to wrap and no stylesheet to import.
          </p>
          <ButtonLink href="/docs/#setup" variant="dark" className="mt-2 justify-self-start">
            Setup guide
          </ButtonLink>
        </div>
        <CodeSample />
      </div>
    </section>
  );
}

/** Home page: nav, hero (with its Try row) and the showcase frame, feature rows, setup code, light-flood closing scene and footer. Returns the page. */
export function Home() {
  return (
    <>
      <SiteNav tone="dark" />
      <main id="main" className="overflow-x-clip">
        <Hero />
        {/* The showcase overlaps the hero's bottom 280px, so the frame starts just under the buttons. */}
        <div className={cn(CONTAINER, 'relative z-10 -mt-[280px] pt-[22px]')}>
          <HeroShowcase />
        </div>
        <Features />
        <Setup />
        <LightFlood />
      </main>
      <SiteFooter />
    </>
  );
}
