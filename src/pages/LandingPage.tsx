import React, { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  Bell,
  BookOpen,
  Brain,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  CreditCard,
  Edit3,
  FileSpreadsheet,
  HeartPulse,
  Languages,
  Mic,
  PackageCheck,
  Receipt,
  ShieldCheck,
  Sparkles,
  Store,
  Sun,
  Truck,
  Users,
  X,
} from 'lucide-react';
import {
  LineReveal,
  MagneticButton,
  RevealOnScroll,
  StackedCardsSection,
  StackedCardItem,
  VoiceWaveform,
} from '../components/animations/MotionPrimitives';
import { Badge, BrandLogo, Button } from '../components/ui/Primitives';
import { useShop } from '../store/ShopContext';
import { formatINR } from '../utils/formatters';

const PROBLEM_ITEMS = [
  {
    title: 'Forgotten transactions',
    desc: 'During rush hours at the counter, small cash sales and quick buys slip through the cracks before evening tally.',
    icon: Receipt,
  },
  {
    title: 'Customer credit confusion',
    desc: 'Scribbled notebooks get misplaced, causing awkward disagreements over who owes ₹300 or already paid ₹200.',
    icon: Users,
  },
  {
    title: 'Stock shortages',
    desc: 'Realizing milk or cooking oil ran out only when a regular customer asks for it at 8 AM.',
    icon: PackageCheck,
  },
  {
    title: 'Supplier payment reminders',
    desc: 'Juggling dairy, wholesale, and snack distributor dues across mental notes and paper slips.',
    icon: Truck,
  },
  {
    title: 'Manual bookkeeping',
    desc: 'Spending late nights after closing the shutters adding up bills instead of resting with family.',
    icon: BookOpen,
  },
];

const SOLUTION_STACK_CARDS: StackedCardItem[] = [
  {
    id: 'listen',
    eyebrow: '01 • LISTEN',
    title: 'Captures natural Tamil, Tanglish, and English mid-rush.',
    description:
      'Tap the microphone once and speak the way you talk to your family or helper. No rigid forms, no accounting jargon, no English-only menus.',
    exampleVoice: 'Innaiku 5000 rupees sales. Ravi-ku 300 rupees credit.',
    exampleOutput: 'Instant two-part capture: Sales ₹5,000 + Ravi Credit ₹300 ready for review.',
    accentColor: '#253A2E',
    icon: <Mic className="h-5 w-5" />,
  },
  {
    id: 'remember',
    eyebrow: '02 • REMEMBER',
    title: 'Keeps every udhaar balance, supplier bill, and shelf count intact.',
    description:
      'KadaiKural links every spoken update directly to your customers, inventory, and supplier ledgers—so nothing gets lost between counter notebooks.',
    exampleVoice: 'Ravi-ku evlo balance?',
    exampleOutput: 'Ravi Kumar currently owes ₹1,250 across 4 recorded entries.',
    accentColor: '#354B3B',
    icon: <Brain className="h-5 w-5" />,
  },
  {
    id: 'think',
    eyebrow: '03 • THINK',
    title: 'Turns daily shop activity into clear morning & evening guidance.',
    description:
      'Instead of noisy charts, KadaiKural tells you which items need reordering today, who has pending payments, and how profit compares with yesterday.',
    exampleVoice: 'Which products are running low?',
    exampleOutput: 'Milk (4 packets left), Cooking Oil (3 litres left), Eggs (12 pieces left).',
    accentColor: '#D8874A',
    icon: <Sparkles className="h-5 w-5" />,
  },
];

const FEATURES_LIST = [
  {
    title: 'Shop Memory',
    desc: 'Remembers every spoken sale, expense, and item context across days.',
    icon: Brain,
  },
  {
    title: 'Udhaar Guardian',
    desc: 'Tracks customer credit, repayments, and respectful payment reminders.',
    icon: Users,
  },
  {
    title: 'Smart Stock Predictor',
    desc: 'Spots low-stock staples early and prepares quick supplier reorder lists.',
    icon: PackageCheck,
  },
  {
    title: 'Bill-to-Books',
    desc: 'Separates multi-part voice notes into structured ledger entries.',
    icon: FileSpreadsheet,
  },
  {
    title: 'Business Health Check',
    desc: 'Shows today’s sales, expenses, and estimated margin at a glance.',
    icon: HeartPulse,
  },
  {
    title: 'Supplier Assistant',
    desc: 'Logs distributor purchases, pending dues, and settled payments.',
    icon: Truck,
  },
  {
    title: 'Smart Reminders',
    desc: 'Sets due-date nudges for stock orders, bills, and udhaar follow-ups.',
    icon: Bell,
  },
  {
    title: 'Opening & Closing Assistant',
    desc: 'Summarizes morning priorities and evening counter tallies cleanly.',
    icon: Clock,
  },
  {
    title: 'Daily Intelligence',
    desc: 'Explains expense spikes and sales trends in plain, human language.',
    icon: Sparkles,
  },
];

const LANGUAGE_DEMOS = {
  ta: {
    label: 'தமிழ்',
    subtitle: 'Natural spoken Tamil',
    spoken: 'இன்னைக்கு 5000 ரூபாய் விற்பனை. ரவிக்கு 300 ரூபாய் கடன்.',
    understood: [
      { label: 'விற்பனை (Sales)', value: '₹5,000' },
      { label: 'ரவி கடன் (Credit)', value: '₹300' },
    ],
    reply: 'இரண்டு பதிவுகள் தயாராக உள்ளன. சேமிக்கலாமா?',
  },
  tanglish: {
    label: 'Tanglish',
    subtitle: 'Everyday Tamil + English mix',
    spoken: 'Innaiku 5000 rupees sales. Ravi-ku 300 rupees credit.',
    understood: [
      { label: "Today's Sales", value: '₹5,000' },
      { label: "Ravi's Credit", value: '₹300' },
    ],
    reply: 'I understood two entries. Shall I save these to Sri Lakshmi Stores?',
  },
  en: {
    label: 'English',
    subtitle: 'Clear Indian English',
    spoken: 'Today sales 5000. Ravi took 300 on credit. Paid 800 for supplies.',
    understood: [
      { label: 'Sales', value: '₹5,000' },
      { label: 'Ravi Credit', value: '₹300' },
      { label: 'Inventory Expense', value: '₹800' },
    ],
    reply: '3 entries extracted and ready for your confirmation.',
  },
};

export const LandingPage: React.FC = () => {
  const { setActiveView, signInDemo, addSale, addCreditTransaction, state, addToast } = useShop();
  const prefersReduced = useReducedMotion();

  // Mouse parallax on Hero visual
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const [headlineAlt, setHeadlineAlt] = useState(false);

  // Interactive Demo Section state
  const [demoSaleAmount, setDemoSaleAmount] = useState(5000);
  const [demoCreditAmount, setDemoCreditAmount] = useState(300);
  const [demoCustomer, setDemoCustomer] = useState('Ravi');
  const [demoEditing, setDemoEditing] = useState(false);
  const [demoStatus, setDemoStatus] = useState<'review' | 'confirmed' | 'cancelled'>('review');

  // Language switcher state
  const [langTab, setLangTab] = useState<'ta' | 'tanglish' | 'en'>('tanglish');

  const handleHeroMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (prefersReduced) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ x: nx * 12, y: ny * 10 });
  };

  const handleConfirmLandingDemo = () => {
    addSale({
      amount: demoSaleAmount,
      description: 'Landing voice demo sale',
      paymentMethod: 'Cash',
      date: new Date().toISOString().slice(0, 10),
      source: 'voice',
    });
    const ravi = state.customers.find((c) =>
      c.name.toLowerCase().includes(demoCustomer.trim().toLowerCase()),
    );
    if (ravi) {
      addCreditTransaction({
        customerId: ravi.id,
        type: 'credit',
        amount: demoCreditAmount,
        note: 'Landing voice demo credit',
        date: new Date().toISOString().slice(0, 10),
        source: 'voice',
      });
    }
    setDemoStatus('confirmed');
    setDemoEditing(false);
    addToast({
      type: 'success',
      title: 'Demo entries saved to Sri Lakshmi Stores',
      description: `Added ${formatINR(demoSaleAmount)} sales and ${formatINR(demoCreditAmount)} credit for ${demoCustomer}.`,
    });
  };

  return (
    <div className="min-h-screen bg-[#F5F0E6] text-[#292821] paper-grain">
      {/* Top Editorial Navigation */}
      <header className="sticky top-0 z-40 border-b border-[#E2D9CB]/80 bg-[#F5F0E6]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 sm:px-8 py-3.5">
          <a href="#top" className="focus:outline-none">
            <BrandLogo size="md" />
          </a>
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#777467]">
            <a href="#problem" className="hover:text-[#292821] transition-colors">
              The Problem
            </a>
            <a href="#voice-demo" className="hover:text-[#292821] transition-colors">
              Voice Demo
            </a>
            <a href="#features" className="hover:text-[#292821] transition-colors">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-[#292821] transition-colors">
              How It Works
            </a>
          </nav>
          <div className="flex items-center gap-2.5">
            <Button variant="ghost" size="sm" onClick={() => setActiveView('auth')}>
              Sign In
            </Button>
            <Button variant="primary" size="sm" onClick={signInDemo}>
              Start Your Shop
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </header>

      {/* SECTION 1: HERO */}
      <section
        id="top"
        onMouseMove={handleHeroMouseMove}
        onMouseLeave={() => setTilt({ x: 0, y: 0 })}
        className="relative overflow-hidden pt-12 pb-20 sm:pt-20 sm:pb-28"
      >
        {/* Subtle parallax organic background shapes */}
        <motion.div
          aria-hidden="true"
          animate={prefersReduced ? undefined : { x: -tilt.x * 1.4, y: -tilt.y * 1.4 }}
          transition={{ type: 'spring', stiffness: 120, damping: 24 }}
          className="pointer-events-none absolute -top-24 -right-24 h-96 w-96 rounded-full bg-[#EDE5D7] opacity-80 blur-3xl"
        />
        <motion.div
          aria-hidden="true"
          animate={prefersReduced ? undefined : { x: tilt.x * 1.1, y: tilt.y * 1.1 }}
          transition={{ type: 'spring', stiffness: 120, damping: 24 }}
          className="pointer-events-none absolute bottom-0 -left-24 h-80 w-80 rounded-full bg-[#F3DFCC]/70 blur-3xl"
        />

        <div className="relative mx-auto grid max-w-7xl gap-12 px-4 sm:px-8 lg:grid-cols-[1.05fr_0.95fr] lg:items-center">
          {/* Left Side */}
          <div>
            <motion.div
              initial={prefersReduced ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#E2D9CB] bg-[#FAF8F3] px-3.5 py-1.5 text-xs font-medium text-[#354B3B]"
            >
              <span className="h-2 w-2 rounded-full bg-[#D8874A]" />
              <span>AI-Powered Digital Shop Manager for India</span>
              <button
                type="button"
                onClick={() => setHeadlineAlt((v) => !v)}
                className="ml-1 rounded-full bg-[#EDE5D7] px-2 py-0.5 text-[10px] font-semibold text-[#292821] hover:bg-[#E2D9CB] cursor-pointer"
              >
                {headlineAlt ? 'Classic View' : 'Story View'}
              </button>
            </motion.div>

            {headlineAlt ? (
              <LineReveal
                key="alt"
                lines={['Running your shop', 'should feel as easy', 'as talking.']}
                lineClassName="font-serif text-5xl sm:text-6xl lg:text-[68px] leading-[1.04] tracking-tight text-[#292821]"
              />
            ) : (
              <LineReveal
                key="main"
                lines={['Your shop.', 'Your voice.', 'Your business.']}
                lineClassName="font-serif text-5xl sm:text-6xl lg:text-[72px] leading-[1.03] tracking-tight text-[#292821]"
              />
            )}

            <motion.p
              initial={prefersReduced ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.35 }}
              className="mt-6 max-w-xl text-lg sm:text-xl text-[#777467] leading-relaxed"
            >
              KadaiKural listens in Tamil, Tanglish, or English—remembering your daily sales,
              customer udhaar, expenses, stock alerts, and supplier dues without making you learn
              software.
            </motion.p>

            <motion.div
              initial={prefersReduced ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.45 }}
              className="mt-8 flex flex-wrap items-center gap-4"
            >
              <MagneticButton
                onClick={signInDemo}
                className="inline-flex items-center gap-2.5 rounded-2xl bg-[#253A2E] px-7 py-4 text-base font-semibold text-[#FAF8F3] shadow-[0_14px_30px_-10px_rgba(37,58,46,0.45)] hover:bg-[#354B3B] cursor-pointer"
              >
                <Mic className="h-5 w-5 text-[#D8874A]" />
                Start Your Shop
                <ArrowRight className="h-4 w-4" />
              </MagneticButton>
              <a
                href="#how-it-works"
                className="inline-flex items-center gap-2 rounded-2xl border border-[#E2D9CB] bg-[#FAF8F3] px-6 py-4 text-base font-medium text-[#292821] hover:bg-[#EDE5D7] transition-colors"
              >
                See How It Works
              </a>
            </motion.div>

            {/* Trust indicators */}
            <motion.div
              initial={prefersReduced ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6, delay: 0.58 }}
              className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-[#777467]"
            >
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-[#354B3B]" />
                Confirms before saving money entries
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Languages className="h-4 w-4 text-[#354B3B]" />
                Tamil • Tanglish • English
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Store className="h-4 w-4 text-[#354B3B]" />
                Local-first offline resilience
              </span>
            </motion.div>
          </div>

          {/* Right Side: Interactive Floating Voice Product Demo */}
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.75, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="relative"
          >
            <motion.div
              animate={prefersReduced ? undefined : { x: tilt.x * 0.5, y: tilt.y * 0.35 }}
              transition={{ type: 'spring', stiffness: 160, damping: 24 }}
              className="relative"
            >
            {/* Floating micro card top-left */}
            <motion.div
              animate={prefersReduced ? undefined : { y: [0, -6, 0] }}
              transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
              className="hidden sm:flex absolute -top-5 -left-6 z-20 items-center gap-2.5 rounded-2xl border border-[#E2D9CB] bg-[#FAF8F3] px-4 py-2.5 shadow-lg"
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#F3DFCC] text-[#D8874A]">
                <PackageCheck className="h-4 w-4" />
              </div>
              <div>
                <p className="text-[11px] font-semibold text-[#777467]">Low Stock Alert</p>
                <p className="text-xs font-bold text-[#292821]">Milk: 4 packets left</p>
              </div>
            </motion.div>

            {/* Main floating voice console */}
            <div className="relative rounded-[28px] border border-[#E2D9CB] bg-[#FAF8F3] p-6 sm:p-8 shadow-[0_26px_65px_-22px_rgba(37,58,46,0.22)]">
              <div className="flex items-center justify-between border-b border-[#E2D9CB] pb-4">
                <div className="flex items-center gap-2.5">
                  <div className="h-2.5 w-2.5 rounded-full bg-[#68886C]" />
                  <span className="text-xs font-semibold tracking-wider text-[#354B3B] uppercase">
                    Sri Lakshmi Stores • Live Companion
                  </span>
                </div>
                <Badge variant="orange">DEMO PREVIEW</Badge>
              </div>

              {/* Dominant Microphone Orb */}
              <div className="my-6 flex flex-col items-center text-center">
                <div className="relative flex h-24 w-24 items-center justify-center">
                  {!prefersReduced && (
                    <>
                      <motion.span
                        animate={{ scale: [1, 1.45, 1], opacity: [0.35, 0, 0.35] }}
                        transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
                        className="absolute inset-0 rounded-full bg-[#7C927B]/40"
                      />
                      <motion.span
                        animate={{ scale: [1, 1.25, 1], opacity: [0.5, 0.1, 0.5] }}
                        transition={{ duration: 2.6, delay: 0.4, repeat: Infinity, ease: 'easeInOut' }}
                        className="absolute inset-2 rounded-full bg-[#354B3B]/30"
                      />
                    </>
                  )}
                  <button
                    type="button"
                    onClick={signInDemo}
                    aria-label="Open live voice assistant"
                    className="relative z-10 flex h-16 w-16 items-center justify-center rounded-full bg-[#253A2E] text-[#FAF8F3] shadow-lg transition-transform hover:scale-105 cursor-pointer"
                  >
                    <Mic className="h-7 w-7 text-[#FAF8F3]" />
                  </button>
                </div>
                <p className="mt-3 font-serif text-xl text-[#253A2E]">
                  “Sollunga, KadaiKural Kekuthu!”
                </p>
                <div className="mt-2">
                  <VoiceWaveform active mode="listening" bars={16} barColor="#354B3B" />
                </div>
              </div>

              {/* Animated Conversation Bubbles */}
              <div className="space-y-3">
                <motion.div
                  initial={prefersReduced ? false : { opacity: 0, x: 14 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.5, duration: 0.5 }}
                  className="ml-auto max-w-[88%] rounded-2xl rounded-br-sm bg-[#253A2E] px-4 py-3 text-sm text-[#FAF8F3]"
                >
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[#7C927B]">
                    Shopkeeper
                  </p>
                  <p className="mt-0.5 leading-relaxed">
                    “Innaiku 5000 rupees sales. Ravi-ku 300 rupees credit.”
                  </p>
                </motion.div>

                <motion.div
                  initial={prefersReduced ? false : { opacity: 0, x: -14 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.85, duration: 0.5 }}
                  className="mr-auto max-w-[95%] rounded-2xl rounded-bl-sm border border-[#E2D9CB] bg-[#EDE5D7]/60 px-4 py-3.5 text-sm text-[#292821]"
                >
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[#354B3B]">
                    KadaiKural AI
                  </p>
                  <p className="mt-1 font-medium">I understood two entries:</p>
                  <div className="mt-2.5 grid grid-cols-2 gap-2">
                    <div className="rounded-xl border border-[#E2D9CB] bg-[#FAF8F3] p-2.5">
                      <span className="text-[11px] text-[#777467]">Today&apos;s Sales</span>
                      <p className="text-base font-bold text-[#253A2E]">₹5,000</p>
                    </div>
                    <div className="rounded-xl border border-[#E2D9CB] bg-[#FAF8F3] p-2.5">
                      <span className="text-[11px] text-[#777467]">Ravi&apos;s Credit</span>
                      <p className="text-base font-bold text-[#D8874A]">₹300</p>
                    </div>
                  </div>
                  <p className="mt-2.5 text-xs font-medium text-[#354B3B]">Shall I save these?</p>
                </motion.div>
              </div>
            </div>

            {/* Floating micro card bottom-right */}
            <motion.div
              animate={prefersReduced ? undefined : { y: [0, 6, 0] }}
              transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
              className="hidden sm:flex absolute -bottom-5 -right-4 z-20 items-center gap-2.5 rounded-2xl border border-[#E2D9CB] bg-[#FAF8F3] px-4 py-2.5 shadow-lg"
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#354B3B]/10 text-[#253A2E]">
                <CheckCircle2 className="h-4 w-4" />
              </div>
              <div>
                <p className="text-[11px] font-semibold text-[#777467]">Ravi&apos;s Udhaar</p>
                <p className="text-xs font-bold text-[#253A2E]">Auto-updated ledger</p>
              </div>
            </motion.div>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* SECTION 2: THE PROBLEM */}
      <section id="problem" className="border-t border-[#E2D9CB] bg-[#EDE5D7]/55 py-20 sm:py-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-8">
          <RevealOnScroll>
            <p className="text-xs font-semibold tracking-[0.2em] text-[#D8874A] uppercase">
              The Everyday Reality
            </p>
            <h2 className="mt-3 max-w-3xl font-serif text-4xl sm:text-5xl text-[#292821] leading-tight">
              Running a shop is hard.
              <br />
              Remembering everything is harder.
            </h2>
            <p className="mt-4 max-w-2xl text-base sm:text-lg text-[#777467]">
              Indian shopkeepers serve hundreds of neighbours a day while mentally juggling credit,
              change, stock levels, and supplier bills.
            </p>
          </RevealOnScroll>

          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
            {PROBLEM_ITEMS.map((item, i) => {
              const Icon = item.icon;
              return (
                <RevealOnScroll key={item.title} delay={i * 0.08}>
                  <div className="h-full rounded-2xl border border-[#E2D9CB] bg-[#FAF8F3] p-6 transition-transform duration-200 hover:-translate-y-1">
                    <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-[#F3DFCC] text-[#9E5622]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="text-base font-bold text-[#292821]">{item.title}</h3>
                    <p className="mt-2 text-sm text-[#777467] leading-relaxed">{item.desc}</p>
                  </div>
                </RevealOnScroll>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 3: THE SOLUTION (STACKED SCROLL CARDS) */}
      <section className="py-20 sm:py-28">
        <div className="mx-auto max-w-5xl px-4 sm:px-8">
          <RevealOnScroll className="mb-10 text-center">
            <p className="text-xs font-semibold tracking-[0.2em] text-[#354B3B] uppercase">
              The Solution
            </p>
            <h2 className="mt-3 font-serif text-4xl sm:text-5xl text-[#292821]">
              What if your shop could understand you?
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-base sm:text-lg text-[#777467]">
              Don&apos;t learn software. Let KadaiKural listen, remember, and think alongside you.
            </p>
          </RevealOnScroll>

          <StackedCardsSection items={SOLUTION_STACK_CARDS} />
        </div>
      </section>

      {/* SECTION 4: INTERACTIVE VOICE DEMONSTRATION */}
      <section id="voice-demo" className="border-y border-[#E2D9CB] bg-[#EDE5D7]/60 py-20 sm:py-28">
        <div className="mx-auto max-w-4xl px-4 sm:px-8">
          <RevealOnScroll className="text-center">
            <Badge variant="green">Interactive Product Demo</Badge>
            <h2 className="mt-3 font-serif text-4xl sm:text-5xl text-[#292821]">
              Try speaking a real shop update.
            </h2>
            <p className="mt-3 text-base text-[#777467]">
              Edit, confirm, or cancel below—confirming saves directly into Sri Lakshmi Stores.
            </p>
          </RevealOnScroll>

          <RevealOnScroll delay={0.12} className="mt-10">
            <div className="rounded-3xl border border-[#E2D9CB] bg-[#FAF8F3] p-6 sm:p-9 shadow-[0_20px_50px_-24px_rgba(37,58,46,0.2)]">
              <div className="flex items-start gap-3.5 rounded-2xl bg-[#253A2E] p-4 sm:p-5 text-[#FAF8F3]">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#354B3B]">
                  <Mic className="h-5 w-5 text-[#D8874A]" />
                </div>
                <div>
                  <p className="text-xs font-semibold tracking-wider text-[#7C927B] uppercase">
                    Shopkeeper Spoke
                  </p>
                  <p className="mt-1 text-base sm:text-lg font-medium">
                    “Innaiku {demoSaleAmount} sales. {demoCustomer}-ku {demoCreditAmount} credit.”
                  </p>
                </div>
              </div>

              <div className="mt-6">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-[#354B3B]">
                    AI: “I understood your transactions.”
                  </p>
                  {demoStatus === 'confirmed' && (
                    <Badge variant="green">Saved to Shop Ledger</Badge>
                  )}
                  {demoStatus === 'cancelled' && <Badge variant="muted">Discarded</Badge>}
                </div>

                {demoEditing ? (
                  <div className="mt-4 grid gap-4 sm:grid-cols-3 rounded-2xl border border-[#E2D9CB] bg-[#F5F0E6] p-4">
                    <label className="text-xs font-semibold text-[#777467]">
                      Sales Amount (₹)
                      <input
                        type="number"
                        value={demoSaleAmount}
                        onChange={(e) => setDemoSaleAmount(Math.max(0, Number(e.target.value)))}
                        className="mt-1 w-full rounded-xl border border-[#E2D9CB] bg-[#FAF8F3] px-3 py-2 text-sm font-semibold text-[#292821]"
                      />
                    </label>
                    <label className="text-xs font-semibold text-[#777467]">
                      Customer Name
                      <input
                        type="text"
                        value={demoCustomer}
                        onChange={(e) => setDemoCustomer(e.target.value)}
                        className="mt-1 w-full rounded-xl border border-[#E2D9CB] bg-[#FAF8F3] px-3 py-2 text-sm font-semibold text-[#292821]"
                      />
                    </label>
                    <label className="text-xs font-semibold text-[#777467]">
                      Credit Amount (₹)
                      <input
                        type="number"
                        value={demoCreditAmount}
                        onChange={(e) => setDemoCreditAmount(Math.max(0, Number(e.target.value)))}
                        className="mt-1 w-full rounded-xl border border-[#E2D9CB] bg-[#FAF8F3] px-3 py-2 text-sm font-semibold text-[#292821]"
                      />
                    </label>
                  </div>
                ) : (
                  <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    <div className="rounded-2xl border border-[#E2D9CB] bg-[#F5F0E6]/70 p-5">
                      <p className="text-xs font-semibold tracking-wider text-[#777467] uppercase">
                        Sales • Today
                      </p>
                      <p className="mt-1 font-serif text-3xl text-[#253A2E]">
                        {formatINR(demoSaleAmount)}
                      </p>
                    </div>
                    <div className="rounded-2xl border border-[#E2D9CB] bg-[#F5F0E6]/70 p-5">
                      <p className="text-xs font-semibold tracking-wider text-[#777467] uppercase">
                        Customer Credit • {demoCustomer}
                      </p>
                      <p className="mt-1 font-serif text-3xl text-[#D8874A]">
                        {formatINR(demoCreditAmount)}
                      </p>
                    </div>
                  </div>
                )}

                <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-3">
                    {demoStatus === 'review' ? (
                      <>
                        <Button variant="primary" onClick={handleConfirmLandingDemo}>
                          <Check className="h-4 w-4" />
                          Confirm
                        </Button>
                        <Button
                          variant="outline"
                          onClick={() => setDemoEditing((prev) => !prev)}
                        >
                          <Edit3 className="h-4 w-4" />
                          {demoEditing ? 'Done Editing' : 'Edit'}
                        </Button>
                        <Button
                          variant="ghost"
                          onClick={() => {
                            setDemoStatus('cancelled');
                            setDemoEditing(false);
                          }}
                        >
                          <X className="h-4 w-4" />
                          Cancel
                        </Button>
                      </>
                    ) : (
                      <>
                        <Button
                          variant="outline"
                          onClick={() => {
                            setDemoStatus('review');
                            setDemoEditing(false);
                          }}
                        >
                          Try Again
                        </Button>
                        {demoStatus === 'confirmed' && (
                          <Button variant="primary" onClick={signInDemo}>
                            Open Live Dashboard
                            <ArrowRight className="h-4 w-4" />
                          </Button>
                        )}
                      </>
                    )}
                  </div>
                  <p className="text-xs text-[#777467]">
                    No financial entry is saved without your explicit confirmation.
                  </p>
                </div>
              </div>
            </div>
          </RevealOnScroll>
        </div>
      </section>

      {/* SECTION 5: 9 FEATURES */}
      <section id="features" className="py-20 sm:py-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-8">
          <RevealOnScroll>
            <p className="text-xs font-semibold tracking-[0.2em] text-[#354B3B] uppercase">
              Built for Real Kirana Workflows
            </p>
            <h2 className="mt-3 font-serif text-4xl sm:text-5xl text-[#292821]">
              Nine intelligent capabilities. Zero clutter.
            </h2>
          </RevealOnScroll>

          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES_LIST.map((f, i) => {
              const Icon = f.icon;
              return (
                <RevealOnScroll key={f.title} delay={i * 0.05}>
                  <div className="group h-full rounded-2xl border border-[#E2D9CB] bg-[#FAF8F3] p-6 transition-all duration-200 hover:-translate-y-1 hover:border-[#7C927B]">
                    <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-[#EDE5D7] text-[#253A2E] transition-colors group-hover:bg-[#253A2E] group-hover:text-[#FAF8F3]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="text-lg font-bold text-[#292821]">{f.title}</h3>
                    <p className="mt-2 text-sm text-[#777467] leading-relaxed">{f.desc}</p>
                  </div>
                </RevealOnScroll>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 6: LANGUAGE */}
      <section className="border-y border-[#E2D9CB] bg-[#253A2E] py-20 sm:py-24 text-[#FAF8F3]">
        <div className="mx-auto max-w-6xl px-4 sm:px-8">
          <RevealOnScroll className="text-center">
            <p className="text-xs font-semibold tracking-[0.2em] text-[#D8874A] uppercase">
              Multilingual by Design
            </p>
            <h2 className="mt-3 font-serif text-4xl sm:text-5xl">
              Speak the language you already speak.
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-base text-[#EDE5D7]/80">
              Switch smoothly between Tamil, Tanglish, and English—even inside the same sentence.
            </p>
          </RevealOnScroll>

          <div className="mt-10 flex justify-center gap-3">
            {(['ta', 'tanglish', 'en'] as const).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setLangTab(key)}
                className={`rounded-full px-5 py-2.5 text-sm font-semibold transition-all cursor-pointer ${
                  langTab === key
                    ? 'bg-[#D8874A] text-[#FAF8F3] shadow-md'
                    : 'bg-[#354B3B] text-[#EDE5D7] hover:bg-[#354B3B]/80'
                }`}
              >
                {LANGUAGE_DEMOS[key].label}
              </button>
            ))}
          </div>

          <div className="mt-8 rounded-3xl border border-[#FAF8F3]/15 bg-[#354B3B]/55 p-6 sm:p-9">
            <div className="grid gap-6 md:grid-cols-2 md:items-center">
              <div>
                <span className="text-xs font-semibold tracking-wider text-[#D8874A] uppercase">
                  {LANGUAGE_DEMOS[langTab].subtitle}
                </span>
                <p className="mt-3 font-serif text-2xl sm:text-3xl leading-snug text-[#FAF8F3]">
                  “{LANGUAGE_DEMOS[langTab].spoken}”
                </p>
              </div>
              <div className="rounded-2xl bg-[#FAF8F3] p-5 text-[#292821]">
                <p className="text-xs font-semibold tracking-wider text-[#354B3B] uppercase">
                  Structured Understanding
                </p>
                <div className="mt-3 space-y-2">
                  {LANGUAGE_DEMOS[langTab].understood.map((row) => (
                    <div
                      key={row.label}
                      className="flex items-center justify-between rounded-xl bg-[#F5F0E6] px-3.5 py-2.5 text-sm"
                    >
                      <span className="font-medium text-[#777467]">{row.label}</span>
                      <span className="font-bold text-[#253A2E]">{row.value}</span>
                    </div>
                  ))}
                </div>
                <p className="mt-3 text-xs font-medium text-[#354B3B]">
                  {LANGUAGE_DEMOS[langTab].reply}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 7: HOW IT WORKS */}
      <section id="how-it-works" className="py-20 sm:py-28">
        <div className="mx-auto max-w-6xl px-4 sm:px-8">
          <RevealOnScroll className="text-center">
            <p className="text-xs font-semibold tracking-[0.2em] text-[#354B3B] uppercase">
              Simple 4-Step Flow
            </p>
            <h2 className="mt-3 font-serif text-4xl sm:text-5xl text-[#292821]">
              From spoken words to clean books in seconds.
            </h2>
          </RevealOnScroll>

          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { step: '01', title: 'Speak naturally.', desc: 'Tap the mic and say your sale, credit, expense, or reminder as you work.', icon: Mic },
              { step: '02', title: 'KadaiKural understands.', desc: 'Separates amounts, customer names, categories, and dates accurately.', icon: Brain },
              { step: '03', title: 'Review the transaction.', desc: 'Inspect clear cards for every item before anything touches your books.', icon: ClipboardCheck },
              { step: '04', title: 'Confirm and save.', desc: 'One tap updates sales, customer udhaar, stock, and daily profit.', icon: CheckCircle2 },
            ].map((item, i) => {
              const Icon = item.icon;
              return (
                <RevealOnScroll key={item.step} delay={i * 0.08}>
                  <div className="h-full rounded-2xl border border-[#E2D9CB] bg-[#FAF8F3] p-6">
                    <div className="flex items-center justify-between">
                      <span className="font-serif text-3xl text-[#D8874A]">{item.step}</span>
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EDE5D7] text-[#253A2E]">
                        <Icon className="h-5 w-5" />
                      </div>
                    </div>
                    <h3 className="mt-5 text-lg font-bold text-[#292821]">{item.title}</h3>
                    <p className="mt-2 text-sm text-[#777467] leading-relaxed">{item.desc}</p>
                  </div>
                </RevealOnScroll>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 8: DAILY INTELLIGENCE */}
      <section className="border-t border-[#E2D9CB] bg-[#EDE5D7]/60 py-20 sm:py-24">
        <div className="mx-auto max-w-5xl px-4 sm:px-8">
          <RevealOnScroll>
            <div className="rounded-3xl border border-[#E2D9CB] bg-[#FAF8F3] p-7 sm:p-11 shadow-[0_18px_45px_-22px_rgba(37,58,46,0.18)]">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2D9CB] pb-4">
                <div className="flex items-center gap-2.5">
                  <Sun className="h-5 w-5 text-[#D8874A]" />
                  <span className="text-sm font-bold text-[#253A2E]">
                    Daily Intelligence — Morning Briefing
                  </span>
                </div>
                <Badge variant="orange">DEMONSTRATION DATA</Badge>
              </div>
              <div className="mt-6 space-y-3 font-serif text-2xl sm:text-3xl leading-snug text-[#292821]">
                <p>“Good morning!</p>
                <p>
                  Yesterday&apos;s sales were <span className="text-[#253A2E] underline decoration-[#D8874A]/60">₹6,500</span>.
                </p>
                <p>3 customers have pending payments.</p>
                <p>Milk and cooking oil are running low.</p>
                <p>A supplier payment is due today.”</p>
              </div>
              <div className="mt-7 flex flex-wrap gap-3">
                <Badge variant="green">
                  <CreditCard className="h-3.5 w-3.5" />3 Udhaar Follow-ups Ready
                </Badge>
                <Badge variant="orange">
                  <PackageCheck className="h-3.5 w-3.5" />2 Critical Reorders
                </Badge>
              </div>
            </div>
          </RevealOnScroll>
        </div>
      </section>

      {/* SECTION 9: IMPACT */}
      <section className="py-20 sm:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-8">
          <RevealOnScroll className="text-center">
            <Badge variant="muted">Proposed Pilot Targets — Not Achieved Results</Badge>
            <h2 className="mt-3 font-serif text-4xl sm:text-5xl text-[#292821]">
              Designed for measurable neighbourhood impact.
            </h2>
            <p className="mx-auto mt-2 max-w-xl text-sm text-[#777467]">
              The figures below represent our proposed hackathon pilot benchmarks, not historical
              results.
            </p>
          </RevealOnScroll>

          <div className="mt-12 grid gap-6 sm:grid-cols-3">
            {[
              {
                figure: '500',
                label: 'Small businesses in initial pilot',
                sub: 'Proposed pilot target across local Tamil Nadu kirana stores',
              },
              {
                figure: '30%',
                label: 'Reduction in record-keeping time',
                sub: 'Proposed target vs. end-of-day manual notebook tallying',
              },
              {
                figure: '90%',
                label: 'Transaction capture accuracy',
                sub: 'Proposed target after shopkeeper review & confirmation',
              },
            ].map((stat, idx) => (
              <RevealOnScroll key={stat.label} delay={idx * 0.08}>
                <div className="h-full rounded-2xl border border-[#E2D9CB] bg-[#FAF8F3] p-7 text-center">
                  <p className="font-serif text-5xl text-[#253A2E]">{stat.figure}</p>
                  <p className="mt-3 text-base font-bold text-[#292821]">{stat.label}</p>
                  <p className="mt-1.5 text-xs text-[#777467]">{stat.sub}</p>
                </div>
              </RevealOnScroll>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 10: FINAL CTA */}
      <section className="border-t border-[#E2D9CB] bg-[#EDE5D7] py-20 sm:py-28">
        <div className="mx-auto max-w-4xl px-4 sm:px-8 text-center">
          <RevealOnScroll>
            <h2 className="font-serif text-5xl sm:text-6xl text-[#292821]">
              Give your business a voice.
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-lg text-[#777467]">
              Step inside Sri Lakshmi Stores and try speaking your first transaction right now.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-4">
              <MagneticButton
                onClick={signInDemo}
                className="inline-flex items-center gap-2.5 rounded-2xl bg-[#253A2E] px-8 py-4 text-base font-semibold text-[#FAF8F3] shadow-lg hover:bg-[#354B3B] cursor-pointer"
              >
                <Mic className="h-5 w-5 text-[#D8874A]" />
                Experience KadaiKural
                <ArrowRight className="h-4 w-4" />
              </MagneticButton>
              <Button variant="outline" size="lg" onClick={() => setActiveView('auth')}>
                Create Your Shop Profile
              </Button>
            </div>
          </RevealOnScroll>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#E2D9CB] bg-[#F5F0E6] py-8">
        <div className="mx-auto flex max-w-7xl flex-col sm:flex-row items-center justify-between gap-4 px-4 sm:px-8 text-xs text-[#777467]">
          <BrandLogo size="sm" />
          <p>KadaiKural • Built for Scalar x Whispr Flow Hackathon • Local-First Demo Mode</p>
        </div>
      </footer>
    </div>
  );
};
