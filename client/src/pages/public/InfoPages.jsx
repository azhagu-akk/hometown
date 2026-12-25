import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bell,
  BookOpen,
  Briefcase,
  Calendar,
  CheckCircle2,
  Compass,
  Flag,
  Globe2,
  GraduationCap,
  HeartHandshake,
  Home,
  Lock,
  MapPin,
  MessageSquare,
  Shield,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Users,
} from 'lucide-react';
import aboutHeroImg from '../../assets/about-community-hero.jpg';
import aboutDiasporaImg from '../../assets/about-diaspora-bridge.jpg';
import howDiscoverImg from '../../assets/how-it-works-discover.jpg';
import howEventsImg from '../../assets/how-it-works-events.jpg';

const ABOUT_PILLARS = [
  {
    icon: Users,
    title: 'Hyperlocal Focus',
    desc: 'Dedicated hubs for villages, towns, cities, districts, and regions — organized by real geography rather than noisy algorithms.',
  },
  {
    icon: ShieldCheck,
    title: 'Safe Moderation',
    desc: 'Every new community is reviewed before going live. Role-based moderators and soft-hide reporting keep conversations respectful.',
  },
  {
    icon: HeartHandshake,
    title: 'Real-World Impact',
    desc: 'Turn online threads into action: blood donation camps, student scholarships, village library drives, and cultural festivals.',
  },
  {
    icon: Lock,
    title: 'Privacy & Trust First',
    desc: 'Granular profile visibility controls, HTTP-only cookie sessions, rotating refresh tokens, and bcrypt-protected accounts.',
  },
];

const AUDIENCE_GROUPS = [
  {
    icon: Home,
    title: 'Local Residents & Elders',
    desc: 'Share neighborhood announcements, water or road updates, festival timings, and temple or civic schedules.',
  },
  {
    icon: GraduationCap,
    title: 'Students & Young Achievers',
    desc: 'Find mentors from your hometown, celebrate exam milestones, and join career guidance or scholarship drives.',
  },
  {
    icon: Globe2,
    title: 'Migrants & Global Diaspora',
    desc: 'Stay emotionally connected to your roots from another city or country, follow local news, and contribute from afar.',
  },
  {
    icon: Briefcase,
    title: 'Community Organizers',
    desc: 'Coordinate volunteers, manage RSVPs without overbooking, and run clean, moderated member directories.',
  },
];

const PLATFORM_ROLES = [
  {
    role: 'Member',
    badge: 'USER',
    color: 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800',
    desc: 'Join communities, post updates, comment, RSVP to events, save posts, and flag inappropriate content.',
  },
  {
    role: 'Moderator',
    badge: 'MODERATOR',
    color: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800',
    desc: 'Review reported posts and comments, hide unsafe content, restore cleared items, and escalate serious issues.',
  },
  {
    role: 'Community Admin',
    badge: 'COMMUNITY ADMIN',
    color: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800',
    desc: 'Manage assigned hubs, approve or reject join requests, publish pinned announcements, rules, and local events.',
  },
  {
    role: 'Super Admin',
    badge: 'SUPER ADMIN',
    color: 'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-950/40 dark:text-orange-300 dark:border-orange-800',
    desc: 'Approve new community requests, oversee platform health, manage categories, users, disputes, and audit logs.',
  },
];

export function AboutPage() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-16">
      {/* Hero */}
      <section className="grid lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        <div className="lg:col-span-6 space-y-5">
          <span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
            <Sparkles className="h-3.5 w-3.5 text-orange-500" />
            About Hometown Hub
          </span>
          <h1 className="font-display text-3xl sm:text-5xl font-extrabold text-fg leading-tight">
            Your Roots. Your People.{' '}
            <span className="text-emerald-700 dark:text-emerald-400">Your Community.</span>
          </h1>
          <p className="text-base text-fg-muted leading-relaxed">
            Hometown Hub was created to bridge the distance between people living in their hometowns
            and those who moved away for education, careers, or family. From quiet farming villages
            to bustling metro districts, every place deserves a safe, modern digital courtyard where
            traditions are preserved and neighbors help each other thrive.
          </p>
          <p className="text-sm text-fg-muted leading-relaxed">
            Unlike noisy global social feeds, Hometown Hub puts geography and belonging first —
            giving every community verified hubs, structured discussions, RSVP-protected events,
            and transparent moderation built from the ground up.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link to="/discover" className="btn-primary">
              Explore Communities <ArrowRight className="h-4 w-4" />
            </Link>
            <Link to="/how-it-works" className="btn-secondary">
              See How It Works
            </Link>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="relative overflow-hidden rounded-3xl border border-border shadow-xl bg-surface">
            <img
              src={aboutHeroImg}
              alt="Multi-generational hometown community gathering outside a local library courtyard at golden hour"
              fetchPriority="high"
              decoding="async"
              className="w-full h-72 sm:h-96 object-cover"
            />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 via-black/25 to-transparent p-5 text-white">
              <p className="font-display text-sm font-semibold">Where Generations Meet</p>
              <p className="text-xs text-white/85">
                Preserving village heritage, celebrating festivals, and supporting local families together.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Mission Split */}
      <section className="grid lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        <div className="lg:col-span-6 order-2 lg:order-1">
          <div className="overflow-hidden rounded-3xl border border-border shadow-lg bg-surface">
            <img
              src={aboutDiasporaImg}
              alt="Daughter connecting on a video call from her city desk with her smiling parents on their hometown veranda"
              loading="lazy"
              decoding="async"
              className="w-full h-64 sm:h-80 object-cover"
            />
          </div>
        </div>
        <div className="lg:col-span-6 order-1 lg:order-2 space-y-4">
          <p className="text-xs font-semibold uppercase tracking-widest text-orange-600">
            Our Mission
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-fg">
            Bridging Hometown Streets & Global Cities
          </h2>
          <p className="text-sm sm:text-base text-fg-muted leading-relaxed">
            When people relocate to Bengaluru, Chennai, Singapore, London, or Dubai, staying close
            to home shouldn’t rely on scattered chat groups that bury important announcements.
            Hometown Hub organizes everything — local news, school book drives, temple celebrations,
            blood camps, and civic discussions — in one searchable, permanent digital archive.
          </p>
          <div className="grid sm:grid-cols-2 gap-3 pt-2">
            {[
              'Duplicate-safe hometown verification',
              'Public & private community options',
              'Real-time Socket.IO & email alerts',
              'No hard-coded or synthetic metrics',
            ].map((item) => (
              <div key={item} className="flex items-center gap-2 text-sm text-fg">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Core Values */}
      <section className="space-y-8">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <p className="text-xs font-semibold uppercase tracking-widest text-emerald-700 dark:text-emerald-400">
            What Guides Us
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-fg">
            Four Pillars of a Healthy Hometown Hub
          </h2>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {ABOUT_PILLARS.map((pillar) => {
            const PillarIcon = pillar.icon;
            return (
              <div key={pillar.title} className="card-base p-6 space-y-3 hover:shadow-md transition-shadow">
                <div className="h-11 w-11 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 flex items-center justify-center text-emerald-700 dark:text-emerald-400">
                  <PillarIcon className="h-5 w-5" />
                </div>
                <h3 className="font-display font-semibold text-base text-fg">{pillar.title}</h3>
                <p className="text-sm text-fg-muted leading-relaxed">{pillar.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Built For */}
      <section className="space-y-8">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-semibold uppercase tracking-widest text-orange-600">
            Who It’s For
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-fg">
            Designed Around Every Member of Town
          </h2>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {AUDIENCE_GROUPS.map((group) => {
            const GroupIcon = group.icon;
            return (
              <div key={group.title} className="card-base p-5 space-y-2.5">
                <GroupIcon className="h-5 w-5 text-orange-600 dark:text-orange-400" />
                <h3 className="font-display font-semibold text-fg">{group.title}</h3>
                <p className="text-sm text-fg-muted leading-relaxed">{group.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Governance & Roles */}
      <section className="card-base p-6 sm:p-8 space-y-6">
        <div className="space-y-1.5">
          <p className="text-xs font-semibold uppercase tracking-widest text-emerald-700 dark:text-emerald-400">
            Community Governance
          </p>
          <h2 className="font-display text-2xl font-bold text-fg">Clear Roles, Shared Stewardship</h2>
          <p className="text-sm text-fg-muted max-w-2xl">
            Every action and notification on Hometown Hub respects strict role-based permissions
            enforced on both the server and interface.
          </p>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {PLATFORM_ROLES.map((item) => (
            <div key={item.badge} className="rounded-2xl border border-border bg-bg p-4 space-y-2">
              <span className={`inline-block rounded-full border px-2.5 py-0.5 text-[10px] font-bold tracking-wider ${item.color}`}>
                {item.badge}
              </span>
              <h3 className="font-display font-semibold text-sm text-fg">{item.role}</h3>
              <p className="text-xs text-fg-muted leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="rounded-3xl bg-gradient-to-r from-emerald-900 to-teal-800 p-8 sm:p-12 text-white flex flex-col md:flex-row items-start md:items-center justify-between gap-6 shadow-lg">
        <div className="space-y-2 max-w-xl">
          <h2 className="font-display text-2xl sm:text-3xl font-bold">
            Ready to reconnect with your hometown?
          </h2>
          <p className="text-sm text-emerald-100/90">
            Join an active village, town, or district community today — or request to start one for yours.
          </p>
        </div>
        <div className="flex flex-wrap gap-3 shrink-0">
          <Link to="/register" className="btn-warm">
            Join Free
          </Link>
          <Link
            to="/discover"
            className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/20 transition-colors"
          >
            Browse Hubs
          </Link>
        </div>
      </section>
    </div>
  );
}

const HOW_IT_WORKS_STEPS = [
  {
    step: '01',
    icon: UserCheck,
    title: 'Create Your Account & Set Your Roots',
    desc: 'Sign up in seconds, add your hometown, district, state, and current city. Control exactly which details stay private inside Settings.',
    highlight: 'Bcrypt + HTTP-only cookies',
  },
  {
    step: '02',
    icon: MapPin,
    title: 'Discover or Request Your Community',
    desc: 'Browse verified hubs by village, town, city, or district. Missing your hometown? Request a new hub with built-in duplicate checking.',
    highlight: 'Admin-verified hubs',
  },
  {
    step: '03',
    icon: Users,
    title: 'Join Public or Private Discussions',
    desc: 'Join public hubs instantly or send a join request to private communities. Once approved, explore announcements, photos, and local topics.',
    highlight: 'Role-based membership',
  },
  {
    step: '04',
    icon: MessageSquare,
    title: 'Share Stories, News & Hashtags',
    desc: 'Publish updates, questions, cultural stories, initiatives, or multi-photo posts. Add hashtags, reply in threads, like, share, and save.',
    highlight: '8 post types & hashtags',
  },
  {
    step: '05',
    icon: Calendar,
    title: 'Organize & RSVP to Local Events',
    desc: 'Plan cultural festivals, sports meets, blood camps, or village drives. Atomic database checks prevent duplicate RSVPs and overbooking.',
    highlight: 'Live capacity protection',
  },
  {
    step: '06',
    icon: Bell,
    title: 'Stay Alerted & Keep Spaces Safe',
    desc: 'Receive real-time Socket.IO and optional email alerts scoped to your role. Flag harmful content so moderators can review and act fairly.',
    highlight: 'Real-time + email alerts',
  },
];

const HOW_FAQS = [
  {
    q: 'Why do new communities need Super Admin approval?',
    a: 'Reviewing new community requests prevents duplicate pages for the same village or town and ensures each hub represents an authentic hometown identity.',
  },
  {
    q: 'Is Hometown Hub free to use?',
    a: 'Yes. Joining communities, sharing posts, organizing events, and receiving notifications are completely free for residents and diaspora members.',
  },
  {
    q: 'How are notifications delivered?',
    a: 'After signing in, you receive role-scoped live notifications via Socket.IO in your floating notification dock and inbox, plus optional email alerts managed in Settings.',
  },
  {
    q: 'Can I hide my personal contact information?',
    a: 'Yes. Visit Settings → Privacy anytime to control visibility for your email, occupation, date of birth, current city, and event attendee status.',
  },
];

export function HowItWorksPage() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-16">
      {/* Hero */}
      <section className="grid lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        <div className="lg:col-span-6 space-y-5">
          <span className="inline-flex items-center gap-2 rounded-full bg-orange-50 dark:bg-orange-950/50 border border-orange-200 dark:border-orange-800 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-orange-700 dark:text-orange-300">
            <BookOpen className="h-3.5 w-3.5" />
            Step-by-Step Guide
          </span>
          <h1 className="font-display text-3xl sm:text-5xl font-extrabold text-fg leading-tight">
            How <span className="text-emerald-700 dark:text-emerald-400">Hometown Hub</span> Works
          </h1>
          <p className="text-base text-fg-muted leading-relaxed">
            From finding your village in seconds to organizing neighborhood events and receiving
            role-aware notifications — everything on Hometown Hub is built to feel intuitive, fast,
            and welcoming on mobile, tablet, and desktop.
          </p>
          <div className="flex flex-wrap gap-3 pt-1">
            <Link to="/register" className="btn-primary">
              Get Started Free <ArrowRight className="h-4 w-4" />
            </Link>
            <Link to="/events" className="btn-secondary">
              Explore Events
            </Link>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="relative overflow-hidden rounded-3xl border border-border shadow-xl bg-surface">
            <img
              src={howDiscoverImg}
              alt="Two neighbors discovering hometown communities together on a laptop and smartphone at a bright cafe"
              fetchPriority="high"
              decoding="async"
              className="w-full h-72 sm:h-96 object-cover"
            />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 via-black/25 to-transparent p-5 text-white">
              <p className="font-display text-sm font-semibold">Discover, Connect & Participate</p>
              <p className="text-xs text-white/85">
                Responsive across every screen — find hubs, read updates, and RSVP anywhere.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 6-Step Journey */}
      <section className="space-y-8">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <p className="text-xs font-semibold uppercase tracking-widest text-emerald-700 dark:text-emerald-400">
            The Journey
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-fg">
            Six Simple Steps From Sign-Up to Real Impact
          </h2>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {HOW_IT_WORKS_STEPS.map((item) => {
            const StepIcon = item.icon;
            return (
              <div
                key={item.step}
                className="card-base p-6 flex flex-col justify-between gap-4 hover:border-emerald-500/50 hover:shadow-md transition-all"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="h-11 w-11 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 flex items-center justify-center text-emerald-700 dark:text-emerald-400">
                      <StepIcon className="h-5 w-5" />
                    </div>
                    <span className="font-display text-3xl font-extrabold text-border">
                      {item.step}
                    </span>
                  </div>
                  <h3 className="font-display font-semibold text-base text-fg">{item.title}</h3>
                  <p className="text-sm text-fg-muted leading-relaxed">{item.desc}</p>
                </div>
                <div className="pt-3 border-t border-border">
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                    <CheckCircle2 className="h-3.5 w-3.5" /> {item.highlight}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Events & Community Action Feature Showcase */}
      <section className="grid lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        <div className="lg:col-span-6">
          <div className="overflow-hidden rounded-3xl border border-border shadow-xl bg-surface">
            <img
              src={howEventsImg}
              alt="Families and elders volunteering together at an outdoor hometown book drive and evening celebration under warm string lights"
              loading="lazy"
              decoding="async"
              className="w-full h-72 sm:h-96 object-cover"
            />
          </div>
        </div>

        <div className="lg:col-span-6 space-y-5">
          <p className="text-xs font-semibold uppercase tracking-widest text-orange-600">
            Built for Action & Safety
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-fg">
            From Local Discussions to Thriving Community Events
          </h2>
          <p className="text-sm sm:text-base text-fg-muted leading-relaxed">
            Every workflow behind the scenes is engineered for real-world reliability — so when a
            whole village registers for a book drive, cultural celebration, or health camp at once,
            every seat is counted accurately and every update reaches the right people.
          </p>
          <div className="space-y-3">
            {[
              {
                icon: Calendar,
                title: 'Atomic RSVP Capacity Guard',
                desc: 'Prevents duplicate sign-ups and never exceeds max participants, even under concurrent clicks.',
              },
              {
                icon: Bell,
                title: 'Role-Scoped Alerts & Email Delivery',
                desc: 'In-app Socket.IO alerts and transactional emails show only updates relevant to your role and preferences.',
              },
              {
                icon: Flag,
                title: 'Fair Moderation Without Accidental Loss',
                desc: 'Reported items can be soft-hidden, reviewed, restored, or escalated with a full resolution trail.',
              },
              {
                icon: Shield,
                title: 'Fresh Updates Always on Top',
                desc: 'Newly created or updated communities, posts, events, and reports surface immediately at the top of listings.',
              },
            ].map((feature) => {
              const FeatIcon = feature.icon;
              return (
                <div key={feature.title} className="flex items-start gap-3">
                  <div className="h-9 w-9 rounded-xl bg-orange-50 dark:bg-orange-950/50 text-orange-600 dark:text-orange-400 flex items-center justify-center shrink-0 mt-0.5">
                    <FeatIcon className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-fg">{feature.title}</h3>
                    <p className="text-xs sm:text-sm text-fg-muted">{feature.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* FAQs */}
      <section className="space-y-6">
        <div className="space-y-1.5">
          <p className="text-xs font-semibold uppercase tracking-widest text-emerald-700 dark:text-emerald-400">
            Good to Know
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-fg">
            Frequently Asked Questions
          </h2>
        </div>
        <div className="grid sm:grid-cols-2 gap-5">
          {HOW_FAQS.map((faq) => (
            <div key={faq.q} className="card-base p-5 space-y-2">
              <h3 className="font-display font-semibold text-sm sm:text-base text-fg">{faq.q}</h3>
              <p className="text-sm text-fg-muted leading-relaxed">{faq.a}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <div className="card-base p-8 sm:p-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
        <div className="space-y-1.5">
          <h2 className="font-display text-xl sm:text-2xl font-bold text-fg">
            Start connecting with your hometown today
          </h2>
          <p className="text-sm text-fg-muted">
            Create your free account or browse existing communities right now.
          </p>
        </div>
        <div className="flex flex-wrap gap-3 shrink-0">
          <Link to="/register" className="btn-primary">
            Get Started Free
          </Link>
          <Link to="/discover" className="btn-secondary">
            Browse Communities
          </Link>
        </div>
      </div>
    </div>
  );
}

export function PrivacyPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-14 space-y-5">
      <h1 className="font-display text-3xl font-bold text-fg">Privacy Policy</h1>
      <div className="card-base p-6 space-y-4 text-sm text-fg-muted leading-relaxed">
        <p>We respect your privacy and give you granular controls inside Settings → Privacy to hide your email, date of birth, occupation, current city, and event attendance visibility.</p>
        <p>Passwords are hashed with bcrypt and never stored in plaintext. Authentication sessions use HTTP-only cookies and rotating refresh tokens. Sensitive credentials are never placed in localStorage.</p>
        <p>Reported content is reviewed privately by moderators and platform administrators to keep communities safe without permanently deleting records prematurely.</p>
      </div>
    </div>
  );
}

export function TermsPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-14 space-y-5">
      <h1 className="font-display text-3xl font-bold text-fg">Terms & Conditions</h1>
      <div className="card-base p-6 space-y-4 text-sm text-fg-muted leading-relaxed">
        <p>Members agree to treat neighbors with respect, verify local news before sharing, and avoid spam, harassment, hate speech, or impersonation.</p>
        <p>New community requests undergo review by platform administrators to prevent duplicates and preserve authentic hometown identities.</p>
        <p>Repeated violations of community guidelines may result in content moderation, warnings, or account suspension.</p>
      </div>
    </div>
  );
}

export function NotFoundPage() {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center text-center px-4 space-y-4">
      <Compass className="h-12 w-12 text-emerald-700 dark:text-emerald-400" />
      <h1 className="font-display text-4xl font-bold text-fg">404 – Page Not Found</h1>
      <p className="text-sm text-fg-muted max-w-md">
        Looks like this road wandered outside town. Let’s take you back home.
      </p>
      <Link to="/" className="btn-primary">
        Back to Home
      </Link>
    </div>
  );
}
