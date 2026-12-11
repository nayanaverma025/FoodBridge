import React from 'react';
import { ArrowRight, CheckCircle2, Compass, HeartHandshake, MapPin, ShieldAlert, Truck } from 'lucide-react';
import { HERO_IMAGE_PATH, SAMPLE_DONATIONS, SAMPLE_IMPACT_RECORDS, VOLUNTEER_IMAGE_PATH } from '../data/sampleData';
import { FoodImage } from '../components/FoodImage';
import { StatusBadge } from '../components/StatusBadge';

interface LandingPageProps {
  isAuthenticated: boolean;
  onGetStarted: () => void;
  onEnterDemo: (role: 'donor' | 'ngo' | 'volunteer') => void;
  onGoToDashboard: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  isAuthenticated,
  onGetStarted,
  onEnterDemo,
  onGoToDashboard,
}) => {
  const totalSampleKg = SAMPLE_IMPACT_RECORDS.reduce((acc, r) => acc + r.quantityKg, 0);
  const totalSampleMeals = SAMPLE_IMPACT_RECORDS.reduce((acc, r) => acc + r.estimatedMeals, 0);
  const totalSampleCo2 = SAMPLE_IMPACT_RECORDS.reduce((acc, r) => acc + r.estimatedCo2Kg, 0);

  return (
    <div className="min-h-screen bg-[#F8FAF8] text-[#1F2937]">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 bg-[#F8FAF8]/95 backdrop-blur border-b border-slate-200/80">
        <div className="max-w-[1280px] mx-auto px-6 py-4 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="font-display text-xl font-bold tracking-tight text-[#166534] whitespace-nowrap shrink-0"
          >
            FoodBridge
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a href="#how-it-works" className="hover:text-[#166534] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0">
              How It Works
            </a>
            <a href="#benefits" className="hover:text-[#166534] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0">
              Platform Benefits
            </a>
            <a href="#featured-donations" className="hover:text-[#166534] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0">
              Surplus Feed
            </a>
            <a href="#testimonials" className="hover:text-[#166534] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0">
              Community Stories
            </a>
          </nav>

          <div className="shrink-0">
            <button
              onClick={isAuthenticated ? onGoToDashboard : onGetStarted}
              className="px-4 py-2 rounded-lg bg-[#166534] hover:bg-[#14532d] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              {isAuthenticated ? 'Open Workspace' : 'Launch Platform'}
            </button>
          </div>
        </div>
      </header>

      <main id="top">
        {/* Hero Split */}
        <section className="max-w-[1280px] mx-auto px-6 pt-10 pb-12 lg:pt-16 lg:pb-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-between py-2">
              <div className="space-y-5">
                <p className="text-sm font-semibold text-[#166534]">
                  Rescue Food. Reduce Waste. Feed Communities.
                </p>
                <h1
                  className="font-display font-bold tracking-tight text-[#1F2937] text-balance leading-[1.1]"
                  style={{ fontSize: 'clamp(2.25rem, 4vw, 3.5rem)' }}
                >
                  Bridge surplus commercial kitchens with nearby communities in real time.
                </h1>
                <p className="text-base text-slate-600 leading-relaxed max-w-xl">
                  FoodBridge coordinates restaurants, hotels, NGOs, and volunteer drivers through
                  Gemini AI food recognition, transparent multi-factor NGO matching, and live
                  OpenStreetMap pickup routing.
                </p>

                <div className="pt-2 flex flex-wrap items-center gap-4">
                  <button
                    onClick={isAuthenticated ? onGoToDashboard : onGetStarted}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#166534] hover:bg-[#14532d] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
                  >
                    <span>{isAuthenticated ? 'Go to Dashboard' : 'Start Food Rescue'}</span>
                    <ArrowRight className="w-4 h-4 text-[#FACC15]" />
                  </button>

                  <button
                    onClick={() => onEnterDemo('donor')}
                    className="text-sm font-semibold text-[#166534] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
                  >
                    Try Interactive Demo as Donor
                  </button>
                </div>
              </div>

              <div className="pt-8 mt-8 border-t border-slate-200 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-500">
                <span>AI-Assisted Listing</span>
                <span aria-hidden="true">·</span>
                <span>Single-Winner Reservation Lock</span>
                <span aria-hidden="true">·</span>
                <span>Donor-Verified Safety Checklist</span>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="h-full min-h-[320px] rounded-2xl overflow-hidden border border-slate-200 bg-white shadow-sm">
                <FoodImage
                  src={HERO_IMAGE_PATH}
                  alt="Chefs packing surplus prepared meals into labeled insulated FoodBridge containers"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>

          {/* 4-Column Impact Strip Below Hero */}
          <div className="mt-12 bg-white rounded-2xl border border-slate-200 p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 mb-5 border-b border-slate-100">
              <h2 className="font-display text-sm font-semibold text-[#1F2937]">
                Redistribution Impact Snapshot
              </h2>
              <span className="text-xs text-slate-500">
                Sample Demonstration Baseline (sign in to record live rescues)
              </span>
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
              <div>
                <div className="font-mono text-2xl sm:text-3xl font-bold text-[#166534] tabular-nums">
                  {totalSampleKg.toFixed(0)} kg
                </div>
                <div className="text-xs text-slate-600 mt-1">Surplus food diverted (sample)</div>
              </div>
              <div>
                <div className="font-mono text-2xl sm:text-3xl font-bold text-[#1F2937] tabular-nums">
                  {totalSampleMeals}
                </div>
                <div className="text-xs text-slate-600 mt-1">Estimated meals (~0.5 kg/meal)</div>
              </div>
              <div>
                <div className="font-mono text-2xl sm:text-3xl font-bold text-[#10B981] tabular-nums">
                  {totalSampleCo2.toFixed(0)} kg
                </div>
                <div className="text-xs text-slate-600 mt-1">Estimated CO2e avoided (~2.5x factor)</div>
              </div>
              <div>
                <div className="font-mono text-2xl sm:text-3xl font-bold text-[#1F2937] tabular-nums">
                  7 Stages
                </div>
                <div className="text-xs text-slate-600 mt-1">End-to-end chain-of-custody tracking</div>
              </div>
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section id="how-it-works" className="bg-white border-y border-slate-200 py-16">
          <div className="max-w-[1280px] mx-auto px-6">
            <div className="max-w-2xl mb-10">
              <p className="text-xs font-semibold text-[#166534] mb-2">Operational Workflow</p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#1F2937] text-balance">
                Three coordinated steps from surplus kitchen to community table
              </h2>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
              <div className="lg:col-span-6 space-y-6">
                <div className="pb-6 border-b border-slate-100">
                  <h3 className="font-display text-lg font-semibold text-[#1F2937]">
                    01. List Surplus with AI Recognition & Safety Checks
                  </h3>
                  <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                    Donors snap a photo of surplus food. Gemini AI suggests the food type, category,
                    tags, and concise description—while the donor verifies temperature, prep time,
                    and safe-handling standards before publishing.
                  </p>
                </div>

                <div className="pb-6 border-b border-slate-100">
                  <h3 className="font-display text-lg font-semibold text-[#1F2937]">
                    02. Transparent Weighted NGO Matching
                  </h3>
                  <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                    Our deterministic engine ranks verified NGOs by proximity (30%), category fit
                    (20%), quantity capacity (20%), intake availability (15%), and pickup deadline
                    urgency (15%). Atomic transactions prevent double-booking.
                  </p>
                </div>

                <div>
                  <h3 className="font-display text-lg font-semibold text-[#1F2937]">
                    03. Volunteer Dispatch & Impact Accounting
                  </h3>
                  <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                    Once a donor accepts a request, volunteers receive a mapped route with pickup and
                    drop-off coordinates, advance live delivery milestones, and log completed kg into
                    the impact ledger.
                  </p>
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="h-full min-h-[300px] rounded-2xl overflow-hidden border border-slate-200">
                  <FoodImage
                    src={VOLUNTEER_IMAGE_PATH}
                    alt="Community volunteer loading green insulated food rescue crates into delivery van"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Platform Benefits by Role */}
        <section id="benefits" className="max-w-[1280px] mx-auto px-6 py-16">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-semibold text-[#166534] mb-2">Role-Specific Workspaces</p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#1F2937]">
                Purpose-built dashboards for every partner
              </h2>
            </div>
            <span className="text-xs text-slate-500">
              Select any role below to preview the live interactive demo
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-col justify-between">
              <div>
                <div className="w-10 h-10 rounded-xl bg-[#166534]/10 text-[#166534] flex items-center justify-center mb-4">
                  <HeartHandshake className="w-5 h-5" />
                </div>
                <h3 className="font-display text-lg font-bold text-[#1F2937]">
                  Food Donors (Restaurants & Hotels)
                </h3>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                  Publish listings in under 60 seconds with AI image tagging, approve one NGO request
                  with zero double-booking, and export redistribution history.
                </p>
              </div>
              <button
                onClick={() => onEnterDemo('donor')}
                className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-[#166534] hover:underline"
              >
                <span>Preview Donor Dashboard</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-col justify-between">
              <div>
                <div className="w-10 h-10 rounded-xl bg-[#10B981]/15 text-[#166534] flex items-center justify-center mb-4">
                  <Compass className="w-5 h-5" />
                </div>
                <h3 className="font-display text-lg font-bold text-[#1F2937]">
                  NGOs & Community Charities
                </h3>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                  Filter surplus food by category, weight, and distance, inspect transparent match
                  scores, request pickups, and track inbound cold-chain arrivals.
                </p>
              </div>
              <button
                onClick={() => onEnterDemo('ngo')}
                className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-[#166534] hover:underline"
              >
                <span>Preview NGO Dashboard</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-col justify-between">
              <div>
                <div className="w-10 h-10 rounded-xl bg-[#FACC15]/30 text-[#1F2937] flex items-center justify-center mb-4">
                  <Truck className="w-5 h-5" />
                </div>
                <h3 className="font-display text-lg font-bold text-[#1F2937]">
                  Volunteer Rescue Couriers
                </h3>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                  Claim nearby pickup routes on an OpenStreetMap dispatch board, view pickup and
                  drop-off pins, and confirm collection and delivery milestones.
                </p>
              </div>
              <button
                onClick={() => onEnterDemo('volunteer')}
                className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-[#166534] hover:underline"
              >
                <span>Preview Volunteer Dashboard</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </section>

        {/* Featured Food Donations (Sample Dataset) */}
        <section id="featured-donations" className="bg-white border-y border-slate-200 py-16">
          <div className="max-w-[1280px] mx-auto px-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
              <div>
                <p className="text-xs font-semibold text-[#166534] mb-1">
                  Sample Surplus Feed
                </p>
                <h2 className="font-display text-2xl font-bold text-[#1F2937]">
                  Active demonstration donation listings
                </h2>
              </div>
              <button
                onClick={() => onEnterDemo('ngo')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-200 hover:border-[#166534] text-sm font-medium text-[#1F2937] transition-colors whitespace-nowrap shrink-0"
              >
                <span>Explore Full Marketplace</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {SAMPLE_DONATIONS.slice(0, 3).map((don) => (
                <article
                  key={don.donationId}
                  className="bg-[#F8FAF8] rounded-2xl border border-slate-200 overflow-hidden flex flex-col"
                >
                  <FoodImage
                    src={don.imageUrl}
                    alt={don.foodName}
                    className="w-full h-48 object-cover"
                    fallbackTitle={don.foodName}
                  />
                  <div className="p-5 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="text-xs font-medium text-slate-500">
                          Sample Listing · {don.category}
                        </span>
                        <StatusBadge status={don.status} />
                      </div>
                      <h3 className="font-display text-base font-bold text-[#1F2937] line-clamp-2">
                        {don.foodName}
                      </h3>
                      <p className="text-xs text-slate-600 mt-2 line-clamp-2">{don.description}</p>
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-200/80 flex items-center justify-between text-xs text-slate-600">
                      <span className="font-mono font-medium tabular-nums">
                        {don.quantity} {don.unit} · {don.estimatedKg} kg
                      </span>
                      <span className="inline-flex items-center gap-1 truncate max-w-[160px]">
                        <MapPin className="w-3.5 h-3.5 text-[#166534] shrink-0" />
                        <span className="truncate">{don.donorName}</span>
                      </span>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Testimonials (Clearly Labelled Sample Content) */}
        <section id="testimonials" className="max-w-[1280px] mx-auto px-6 py-16">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-8">
            <div>
              <p className="text-xs font-semibold text-[#166534] mb-1">
                Sample Community Stories
              </p>
              <h2 className="font-display text-2xl font-bold text-[#1F2937]">
                How redistribution workflows help local partners
              </h2>
            </div>
            <span className="text-xs text-slate-500">
              Clearly labelled illustrative sample testimonials
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <blockquote className="bg-white rounded-2xl border border-slate-200 p-6">
              <p className="text-sm text-slate-700 leading-relaxed">
                "Before FoodBridge, unserved banquet trays required dozens of phone calls before
                nightfall. Now AI categorization drafts the listing in seconds and an NGO confirms
                pickup within minutes."
              </p>
              <footer className="mt-4 pt-3 border-t border-slate-100 text-xs">
                <div className="font-semibold text-[#1F2937]">Elena Vance</div>
                <div className="text-slate-500">
                  Executive Chef · Harbor Grand Hotel (Sample Testimonial)
                </div>
              </footer>
            </blockquote>

            <blockquote className="bg-white rounded-2xl border border-slate-200 p-6">
              <p className="text-sm text-slate-700 leading-relaxed">
                "Seeing transparent match scores—capacity, cold-storage compatibility, and exact
                distance—means our kitchen only requests surplus batches we can serve safely the same
                evening."
              </p>
              <footer className="mt-4 pt-3 border-t border-slate-100 text-xs">
                <div className="font-semibold text-[#1F2937]">Marcus Chen</div>
                <div className="text-slate-500">
                  Operations Director · Mission Community Table (Sample Testimonial)
                </div>
              </footer>
            </blockquote>

            <blockquote className="bg-white rounded-2xl border border-slate-200 p-6">
              <p className="text-sm text-slate-700 leading-relaxed">
                "The Leaflet route board gives me exact loading dock notes and drop-off addresses
                before I leave home, cutting delivery handoffs down to a single 25-minute loop."
              </p>
              <footer className="mt-4 pt-3 border-t border-slate-100 text-xs">
                <div className="font-semibold text-[#1F2937]">Priya Nair</div>
                <div className="text-slate-500">
                  Volunteer Courier · Bay Rescue Couriers (Sample Testimonial)
                </div>
              </footer>
            </blockquote>
          </div>

          {/* Safety Assurance Notice */}
          <div className="mt-10 bg-white rounded-2xl border border-slate-200 p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <ShieldAlert className="w-5 h-5 text-[#166534] shrink-0 mt-0.5" />
              <div className="text-xs text-slate-600 leading-relaxed">
                <strong className="text-[#1F2937]">Food Safety Verification Policy:</strong> AI
                image analysis assists with food naming and categorization only. Donors must verify
                preparation timestamps, storage temperatures, and handling checks before publishing.
              </div>
            </div>
            <button
              onClick={isAuthenticated ? onGoToDashboard : onGetStarted}
              className="px-4 py-2 rounded-lg bg-[#166534] hover:bg-[#14532d] text-white text-xs font-semibold whitespace-nowrap shrink-0 inline-flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-4 h-4 text-[#FACC15]" />
              <span>Join FoodBridge</span>
            </button>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white py-8">
        <div className="max-w-[1280px] mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div className="font-display font-bold text-sm text-[#166534]">
            FoodBridge — Rescue Food. Reduce Waste. Feed Communities.
          </div>
          <div className="flex items-center gap-5">
            <a href="#how-it-works" className="hover:text-[#166534]">How It Works</a>
            <a href="#benefits" className="hover:text-[#166534]">Roles</a>
            <a href="#featured-donations" className="hover:text-[#166534]">Surplus Feed</a>
            <button onClick={onGetStarted} className="hover:text-[#166534]">Sign In</button>
          </div>
        </div>
      </footer>
    </div>
  );
};
