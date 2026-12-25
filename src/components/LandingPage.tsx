import React, { useState } from 'react';
import { ArrowRight, ChevronDown, Check, Menu, X } from 'lucide-react';
import {
  ALL_PLATFORMS,
  DESK_IMAGE_URL,
  FAQ_ITEMS,
  HERO_IMAGE_URL,
  PLATFORM_META,
  PRICING_PLANS,
  SAMPLE_GROWTH_MONTHLY,
  SAMPLE_TESTIMONIALS,
  TEAM_IMAGE_URL,
} from '../lib/constants';
import { useApp } from '../context/AppContext';
import { PlatformIcon } from './PlatformIcon';
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis } from 'recharts';

export const LandingPage: React.FC = () => {
  const { openAuthModal, enterDemoWorkspace, setMode, currentUser } = useApp();
  const [annual, setAnnual] = useState(true);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const handlePrimaryAction = () => {
    if (currentUser) {
      setMode('app');
    } else {
      openAuthModal('signup');
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F5F0] text-[#1A1918]">
      {/* Strictly 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-40 bg-[#F7F5F0]/95 backdrop-blur-sm border-b border-[#E2DED6]">
        <div className="max-w-[1280px] mx-auto px-6 md:px-10 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="font-display text-xl font-medium tracking-tight text-[#1A1918] whitespace-nowrap shrink-0"
          >
            SOCIALPILOT
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#5A5854]">
            <a href="#features" className="hover:text-[#1A1918] transition-colors whitespace-nowrap shrink-0">
              Features
            </a>
            <a href="#platforms" className="hover:text-[#1A1918] transition-colors whitespace-nowrap shrink-0">
              Platforms
            </a>
            <a href="#pricing" className="hover:text-[#1A1918] transition-colors whitespace-nowrap shrink-0">
              Pricing
            </a>
            <a href="#faq" className="hover:text-[#1A1918] transition-colors whitespace-nowrap shrink-0">
              FAQ
            </a>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handlePrimaryAction}
              className="hidden sm:inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium bg-[#161615] text-[#F7F5F0] rounded-sm hover:bg-[#2E2D2B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {currentUser ? 'Open Command Centre' : 'Start Free Workspace'}
            </button>
            <button
              type="button"
              onClick={() => setMobileNavOpen((v) => !v)}
              aria-label="Toggle menu"
              className="md:hidden p-2 text-[#1A1918] hover:bg-[#EFECE6] rounded-sm cursor-pointer"
            >
              {mobileNavOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileNavOpen && (
          <div className="md:hidden border-t border-[#E2DED6] bg-[#F7F5F0] px-6 py-4 space-y-3">
            <a href="#features" onClick={() => setMobileNavOpen(false)} className="block py-2 text-sm text-[#1A1918]">
              Features
            </a>
            <a href="#platforms" onClick={() => setMobileNavOpen(false)} className="block py-2 text-sm text-[#1A1918]">
              Platforms
            </a>
            <a href="#pricing" onClick={() => setMobileNavOpen(false)} className="block py-2 text-sm text-[#1A1918]">
              Pricing
            </a>
            <a href="#faq" onClick={() => setMobileNavOpen(false)} className="block py-2 text-sm text-[#1A1918]">
              FAQ
            </a>
            <button
              type="button"
              onClick={() => {
                setMobileNavOpen(false);
                handlePrimaryAction();
              }}
              className="w-full py-2.5 text-sm font-medium bg-[#161615] text-[#F7F5F0] rounded-sm cursor-pointer"
            >
              {currentUser ? 'Open Command Centre' : 'Start Free Workspace'}
            </button>
          </div>
        )}
      </header>

      <main id="top">
        {/* Editorial Split Hero */}
        <section className="max-w-[1280px] mx-auto px-6 md:px-10 pt-14 pb-20 md:pt-20 md:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-between py-2">
              <div>
                <p className="text-sm text-[#8B6B43] font-medium mb-5">
                  Your Social Media. One Command Centre.
                </p>
                <h1 className="font-display text-[clamp(2.5rem,4.4vw,4rem)] leading-[1.06] tracking-[-0.02em] font-normal text-[#1A1918] max-w-xl">
                  Plan, write, review, and schedule every channel with calm precision.
                </h1>
                <p className="mt-6 text-base md:text-lg leading-relaxed text-[#5A5854] max-w-lg">
                  Built for independent creators, marketing teams, and multi-client agencies. Draft captions with Gemini, organize interactive calendars, manage approvals, and track channel readiness in one place.
                </p>

                <div className="mt-9 flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={handlePrimaryAction}
                    className="inline-flex items-center gap-2.5 px-6 py-3 text-sm font-medium bg-[#161615] text-[#F7F5F0] rounded-sm hover:bg-[#8B6B43] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Create Account
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={enterDemoWorkspace}
                    className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium text-[#1A1918] border border-[#CBC5BA] rounded-sm hover:border-[#1A1918] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Explore Workspace Preview
                  </button>
                </div>

                <div className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#7B7872]">
                  <span>Personal &amp; agency workspaces</span>
                  <span aria-hidden="true">·</span>
                  <span>Server-side Gemini integration</span>
                  <span aria-hidden="true">·</span>
                  <span>Honest OAuth connection states</span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative h-full min-h-[340px] lg:min-h-[460px] overflow-hidden border border-[#E2DED6] bg-[#EFECE6]">
                <img
                  src={HERO_IMAGE_URL}
                  alt="Editorial creative studio workspace with charcoal desk and warm ivory walls"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>

          {/* Grounded 4-column summary strip below hero */}
          <div className="mt-14 pt-8 border-t border-[#E2DED6] grid grid-cols-2 md:grid-cols-4 gap-8">
            <div>
              <p className="font-mono text-2xl font-medium text-[#1A1918] tabular-nums">6</p>
              <p className="mt-1 text-sm text-[#5A5854]">Supported platform formats</p>
            </div>
            <div>
              <p className="font-mono text-2xl font-medium text-[#1A1918] tabular-nums">3</p>
              <p className="mt-1 text-sm text-[#5A5854]">Calendar views with drag-and-drop</p>
            </div>
            <div>
              <p className="font-mono text-2xl font-medium text-[#1A1918] tabular-nums">Gemini</p>
              <p className="mt-1 text-sm text-[#5A5854]">Captions, hooks &amp; strategy plans</p>
            </div>
            <div>
              <p className="font-mono text-2xl font-medium text-[#1A1918] tabular-nums">0 fake</p>
              <p className="mt-1 text-sm text-[#5A5854]">Simulated account connections</p>
            </div>
          </div>
        </section>

        {/* Interactive Product Dashboard Preview */}
        <section className="bg-[#161615] text-[#F7F5F0] py-20 md:py-24">
          <div className="max-w-[1280px] mx-auto px-6 md:px-10">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
              <div className="max-w-2xl">
                <p className="text-sm text-[#C7A77D] mb-3">Command Centre Preview</p>
                <h2 className="font-display text-3xl md:text-4xl font-normal tracking-[-0.015em]">
                  Every draft, approval, and schedule aligned on one editorial screen.
                </h2>
              </div>
              <p className="text-xs text-[#A8A39A] max-w-xs">
                Preview figures below are clearly labelled sample data until official social OAuth integrations are configured.
              </p>
            </div>

            <div className="border border-[#2E2D2A] bg-[#20201E] p-6 md:p-8">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                <div className="lg:col-span-4 space-y-6">
                  <div className="border-b border-[#343330] pb-5">
                    <p className="text-xs text-[#A8A39A]">Active workspace</p>
                    <p className="mt-1 font-display text-xl text-[#F7F5F0]">Editorial Studio</p>
                    <p className="mt-1 text-xs text-[#C7A77D]">Sample data preview · Europe/London</p>
                  </div>
                  <div className="grid grid-cols-2 gap-6">
                    <div>
                      <p className="text-xs text-[#A8A39A]">Scheduled posts</p>
                      <p className="mt-1 font-mono text-2xl tabular-nums text-[#F7F5F0]">1</p>
                    </div>
                    <div>
                      <p className="text-xs text-[#A8A39A]">Pending review</p>
                      <p className="mt-1 font-mono text-2xl tabular-nums text-[#F7F5F0]">1</p>
                    </div>
                    <div>
                      <p className="text-xs text-[#A8A39A]">Connected channels</p>
                      <p className="mt-1 font-mono text-2xl tabular-nums text-[#F7F5F0]">0 / 6</p>
                    </div>
                    <div>
                      <p className="text-xs text-[#A8A39A]">Sample engagement</p>
                      <p className="mt-1 font-mono text-2xl tabular-nums text-[#F7F5F0]">6.3%</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={enterDemoWorkspace}
                    className="w-full py-2.5 px-4 text-sm font-medium bg-[#8B6B43] text-[#F7F5F0] hover:bg-[#9C7A4E] transition-colors cursor-pointer"
                  >
                    Open Live Workspace
                  </button>
                </div>

                <div className="lg:col-span-8 border border-[#343330] bg-[#1A1A18] p-5 md:p-6">
                  <div className="flex items-center justify-between gap-4 mb-5">
                    <div>
                      <p className="text-sm font-medium text-[#F7F5F0]">Audience Growth (Sample Data)</p>
                      <p className="text-xs text-[#A8A39A]">Illustrative 6-month trend across 6 channels</p>
                    </div>
                    <span className="font-mono text-xs text-[#C7A77D] tabular-nums">+48.0% sample</span>
                  </div>
                  <div className="h-[220px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={SAMPLE_GROWTH_MONTHLY} margin={{ top: 4, right: 8, left: -24, bottom: 0 }}>
                        <defs>
                          <linearGradient id="previewBronze" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#8B6B43" stopOpacity={0.35} />
                            <stop offset="95%" stopColor="#8B6B43" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <XAxis dataKey="period" stroke="#7B7872" fontSize={12} tickLine={false} axisLine={false} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#232321',
                            border: '1px solid #3D3B37',
                            color: '#F7F5F0',
                            fontSize: 12,
                          }}
                        />
                        <Area
                          type="monotone"
                          dataKey="followers"
                          stroke="#C7A77D"
                          strokeWidth={2}
                          fill="url(#previewBronze)"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Core Capabilities — Asymmetric Editorial Bento */}
        <section id="features" className="max-w-[1280px] mx-auto px-6 md:px-10 py-20 md:py-28">
          <div className="max-w-2xl mb-14">
            <p className="text-sm text-[#8B6B43] font-medium mb-3">Platform Capabilities</p>
            <h2 className="font-display text-3xl md:text-4xl font-normal tracking-[-0.015em] text-[#1A1918]">
              Structured tools that keep creative work moving without noise.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
            <div className="md:col-span-7 border border-[#E2DED6] bg-[#FCFBFA] p-8 flex flex-col justify-between">
              <div>
                <p className="font-mono text-xs text-[#8B6B43] mb-3">01. Content Creation &amp; Scheduling</p>
                <h3 className="font-display text-2xl font-normal text-[#1A1918]">
                  Write once, preview per platform, and drag posts directly across your calendar.
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-[#5A5854] max-w-xl">
                  Upload imagery or video assets, inspect live feed previews for Instagram, LinkedIn, X, TikTok, YouTube, and Facebook, and reschedule between dates in monthly, weekly, or daily views.
                </p>
              </div>
              <div className="mt-8 aspect-[16/9] overflow-hidden border border-[#E2DED6] bg-[#EFECE6]">
                <img
                  src={DESK_IMAGE_URL}
                  alt="Editorial desk setup with camera, clothbound notebook, and bronze pen"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>

            <div className="md:col-span-5 flex flex-col gap-6">
              <div className="border border-[#E2DED6] bg-[#FCFBFA] p-8 flex-1">
                <p className="font-mono text-xs text-[#8B6B43] mb-3">02. AI Caption &amp; Strategy Studio</p>
                <h3 className="font-display text-2xl font-normal text-[#1A1918]">
                  Grounded drafting powered by Google Gemini.
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-[#5A5854]">
                  Generate multi-variation captions, rewrite drafts in distinct voices, craft opening hooks, build 7-day content plans, or upload CSV performance exports for structured analysis.
                </p>
              </div>

              <div className="border border-[#E2DED6] bg-[#FCFBFA] p-8 flex-1">
                <p className="font-mono text-xs text-[#8B6B43] mb-3">03. Hashtag Collections</p>
                <h3 className="font-display text-2xl font-normal text-[#1A1918]">
                  Organize reusable tag groups without invented volume scores.
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-[#5A5854]">
                  Explore thematically grouped hashtags, star favourites, save reusable collections per client, and copy groups into your post composer in one click.
                </p>
              </div>
            </div>

            <div className="md:col-span-5 border border-[#E2DED6] bg-[#FCFBFA] p-8">
              <p className="font-mono text-xs text-[#8B6B43] mb-3">04. Honest Integrations</p>
              <h3 className="font-display text-2xl font-normal text-[#1A1918]">
                Transparent OAuth &amp; publishing readiness.
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-[#5A5854]">
                Every platform shows exact server-side environment requirements, OAuth scopes, and callback URLs. Posts never falsely claim to be published when credentials are absent.
              </p>
            </div>

            <div className="md:col-span-7 border border-[#E2DED6] bg-[#FCFBFA] p-8 grid grid-cols-1 sm:grid-cols-2 gap-6 items-center">
              <div>
                <p className="font-mono text-xs text-[#8B6B43] mb-3">05. Team &amp; Approval Workflows</p>
                <h3 className="font-display text-2xl font-normal text-[#1A1918]">
                  Role-based review trails for agencies and brand teams.
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-[#5A5854]">
                  Assign owners, editors, reviewers, and viewers across separate workspaces. Approve drafts, leave revision notes, and track team deliverables in one shared queue.
                </p>
              </div>
              <div className="aspect-[4/3] overflow-hidden border border-[#E2DED6] bg-[#EFECE6]">
                <img
                  src={TEAM_IMAGE_URL}
                  alt="Creative agency team reviewing campaign printouts around an oak table"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Platform Compatibility */}
        <section id="platforms" className="border-y border-[#E2DED6] bg-[#EFECE6]/60 py-20">
          <div className="max-w-[1280px] mx-auto px-6 md:px-10">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
              <div>
                <p className="text-sm text-[#8B6B43] font-medium mb-2">Channel Compatibility</p>
                <h2 className="font-display text-3xl font-normal text-[#1A1918]">
                  Six social networks, prepared for official OAuth APIs.
                </h2>
              </div>
              <p className="text-sm text-[#5A5854] max-w-sm">
                Plan and preview content for every major channel today; connect live credentials when deploying your OAuth apps.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-px bg-[#E2DED6] border border-[#E2DED6]">
              {ALL_PLATFORMS.map((id) => {
                const meta = PLATFORM_META[id];
                return (
                  <div key={id} className="bg-[#FCFBFA] p-6">
                    <div className="flex items-center justify-between mb-4">
                      <span className="inline-flex items-center justify-center w-9 h-9 bg-[#EFECE6] text-[#1A1918]">
                        <PlatformIcon platform={id} className="w-4 h-4" />
                      </span>
                      <span className="font-mono text-xs text-[#7B7872] tabular-nums">
                        {meta.maxChars.toLocaleString()} chars
                      </span>
                    </div>
                    <h3 className="font-display text-xl text-[#1A1918]">{meta.name}</h3>
                    <p className="mt-1.5 text-sm text-[#5A5854]">{meta.formatLabel}</p>
                    <p className="mt-3 text-xs text-[#7B7872]">Official OAuth 2.0 ready</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Pricing Section */}
        <section id="pricing" className="max-w-[1280px] mx-auto px-6 md:px-10 py-20 md:py-28">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div>
              <p className="text-sm text-[#8B6B43] font-medium mb-2">Pricing Plans</p>
              <h2 className="font-display text-3xl md:text-4xl font-normal text-[#1A1918]">
                Straightforward tiers for solo creators to agencies.
              </h2>
              <p className="mt-3 text-xs text-[#7B7872]">
                Billing is inactive in this preview. Paid subscriptions require a live payment integration such as Stripe.
              </p>
            </div>

            <div className="inline-flex items-center p-1 bg-[#EFECE6] border border-[#E2DED6] self-start">
              <button
                type="button"
                onClick={() => setAnnual(false)}
                className={`px-4 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  !annual ? 'bg-[#FCFBFA] text-[#1A1918] shadow-xs' : 'text-[#5A5854] hover:text-[#1A1918]'
                }`}
              >
                Monthly
              </button>
              <button
                type="button"
                onClick={() => setAnnual(true)}
                className={`px-4 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  annual ? 'bg-[#FCFBFA] text-[#1A1918] shadow-xs' : 'text-[#5A5854] hover:text-[#1A1918]'
                }`}
              >
                Annual (Save 20%)
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
            {PRICING_PLANS.map((plan) => (
              <div
                key={plan.id}
                className={`flex flex-col justify-between p-8 border ${
                  plan.featured
                    ? 'bg-[#161615] text-[#F7F5F0] border-[#161615]'
                    : 'bg-[#FCFBFA] text-[#1A1918] border-[#E2DED6]'
                }`}
              >
                <div>
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="font-display text-2xl font-normal">{plan.name}</h3>
                    {plan.featured && <span className="text-xs text-[#C7A77D]">Recommended</span>}
                  </div>
                  <p className={`mt-1 text-xs ${plan.featured ? 'text-[#A8A39A]' : 'text-[#7B7872]'}`}>
                    {plan.audience}
                  </p>

                  <div className="mt-6 flex items-baseline gap-1.5">
                    <span className="font-mono text-4xl font-medium tabular-nums">
                      {annual ? plan.annualPrice : plan.monthlyPrice}
                    </span>
                    <span className={`text-sm ${plan.featured ? 'text-[#A8A39A]' : 'text-[#5A5854]'}`}>
                      / month
                    </span>
                  </div>

                  <p className={`mt-4 text-sm leading-relaxed ${plan.featured ? 'text-[#D8D3CA]' : 'text-[#5A5854]'}`}>
                    {plan.summary}
                  </p>

                  <ul className="mt-7 space-y-3 border-t pt-6 text-sm border-current/15">
                    {plan.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2.5">
                        <Check
                          className={`w-4 h-4 mt-0.5 shrink-0 ${
                            plan.featured ? 'text-[#C7A77D]' : 'text-[#8B6B43]'
                          }`}
                        />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => openAuthModal('signup')}
                  className={`mt-8 w-full py-3 text-sm font-medium transition-colors cursor-pointer ${
                    plan.featured
                      ? 'bg-[#8B6B43] text-[#F7F5F0] hover:bg-[#9C7A4E]'
                      : 'border border-[#CBC5BA] text-[#1A1918] hover:border-[#1A1918]'
                  }`}
                >
                  Start Free Preview ({plan.name})
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* Sample Testimonials */}
        <section className="border-y border-[#E2DED6] bg-[#FCFBFA] py-20">
          <div className="max-w-[1280px] mx-auto px-6 md:px-10">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
              <div>
                <p className="text-sm text-[#8B6B43] font-medium mb-2">
                  Customer Perspectives · Sample Content
                </p>
                <h2 className="font-display text-3xl font-normal text-[#1A1918]">
                  How editorial teams structure their week.
                </h2>
              </div>
              <p className="text-xs text-[#7B7872] max-w-xs">
                Notice: The quotes and outcomes below are illustrative sample content created for product presentation.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {SAMPLE_TESTIMONIALS.map((item) => (
                <figure key={item.name} className="border-t border-[#E2DED6] pt-6 flex flex-col justify-between">
                  <blockquote className="text-base leading-relaxed text-[#1A1918]">
                    “{item.quote}”
                  </blockquote>
                  <figcaption className="mt-6">
                    <p className="text-sm font-medium text-[#1A1918]">{item.name}</p>
                    <p className="text-xs text-[#5A5854]">
                      {item.role} · {item.organization}
                    </p>
                    <p className="mt-2 text-xs text-[#8B6B43]">{item.outcome}</p>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="max-w-[920px] mx-auto px-6 md:px-10 py-20 md:py-28">
          <div className="mb-12">
            <p className="text-sm text-[#8B6B43] font-medium mb-2">Frequently Asked Questions</p>
            <h2 className="font-display text-3xl md:text-4xl font-normal text-[#1A1918]">
              Clear answers on integrations, data, and setup.
            </h2>
          </div>

          <div className="divide-y divide-[#E2DED6] border-y border-[#E2DED6]">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.question}>
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full py-5 flex items-center justify-between gap-4 text-left cursor-pointer group"
                    aria-expanded={isOpen}
                  >
                    <span className="text-base font-medium text-[#1A1918] group-hover:text-[#8B6B43] transition-colors">
                      {item.question}
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-[#5A5854] shrink-0 transition-transform duration-200 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <p className="pb-6 text-sm leading-relaxed text-[#5A5854] max-w-2xl">
                      {item.answer}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Final Call to Action */}
        <section className="max-w-[1280px] mx-auto px-6 md:px-10 pb-24">
          <div className="border border-[#161615] bg-[#161615] text-[#F7F5F0] px-8 py-14 md:p-16 flex flex-col md:flex-row md:items-center justify-between gap-8">
            <div className="max-w-xl">
              <h2 className="font-display text-3xl md:text-4xl font-normal tracking-[-0.015em]">
                Bring every social workflow into one quiet command centre.
              </h2>
              <p className="mt-3 text-sm text-[#A8A39A]">
                Start a personal creator or agency workspace in seconds, draft with Gemini, and review setup documentation whenever you are ready for production integrations.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <button
                type="button"
                onClick={() => openAuthModal('signup')}
                className="px-6 py-3 text-sm font-medium bg-[#8B6B43] text-[#F7F5F0] hover:bg-[#9C7A4E] transition-colors cursor-pointer whitespace-nowrap"
              >
                Create Free Account
              </button>
              <button
                type="button"
                onClick={() => openAuthModal('login')}
                className="px-6 py-3 text-sm font-medium border border-[#45433E] text-[#F7F5F0] hover:border-[#F7F5F0] transition-colors cursor-pointer whitespace-nowrap"
              >
                Sign In
              </button>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#E2DED6] bg-[#F7F5F0]">
        <div className="max-w-[1280px] mx-auto px-6 md:px-10 py-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <p className="font-display text-lg text-[#1A1918]">SOCIALPILOT</p>
            <p className="mt-1 text-xs text-[#7B7872]">Your Social Media. One Command Centre.</p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-xs text-[#5A5854]">
            <a href="#features" className="hover:text-[#1A1918]">Features</a>
            <a href="#platforms" className="hover:text-[#1A1918]">Platforms</a>
            <a href="#pricing" className="hover:text-[#1A1918]">Pricing</a>
            <a href="#faq" className="hover:text-[#1A1918]">FAQ</a>
            <button type="button" onClick={enterDemoWorkspace} className="hover:text-[#1A1918] cursor-pointer">
              Workspace Preview
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
