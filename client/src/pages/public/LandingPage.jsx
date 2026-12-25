import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  Calendar,
  Globe2,
  HeartHandshake,
  MapPin,
  MessageSquare,
  Search,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import api from '../../services/api.js';
import CommunityCard from '../../components/cards/CommunityCard.jsx';
import EventCard from '../../components/cards/EventCard.jsx';
import { SkeletonCard } from '../../components/common/UI.jsx';
import { formatCompactNumber, formatRelativeTime } from '../../utils/formatters.js';
import aboutHeroImg from '../../assets/about-community-hero.jpg';
import aboutDiasporaImg from '../../assets/about-diaspora-bridge.jpg';
import howDiscoverImg from '../../assets/how-it-works-discover.jpg';
import howEventsImg from '../../assets/how-it-works-events.jpg';

const STEPS = [
  {
    icon: MapPin,
    title: 'Find Your Hometown',
    desc: 'Search your village, town, city, or district and join verified community hubs built by locals.',
  },
  {
    icon: MessageSquare,
    title: 'Share & Discuss',
    desc: 'Stay updated on local news, preserve traditions, raise civic questions, and connect with neighbors.',
  },
  {
    icon: Calendar,
    title: 'Organize & Celebrate',
    desc: 'RSVP to cultural festivals, blood donation camps, educational drives, and village meetings.',
  },
  {
    icon: Globe2,
    title: 'Stay Close From Anywhere',
    desc: 'Whether living at home or working overseas, never lose touch with the people who shaped you.',
  },
];

const TESTIMONIALS = [
  {
    quote: 'Living in Singapore, I finally know what is happening in our village library and temple festival in real time.',
    name: 'Meenakshi Devi',
    role: 'Trichy Community Member',
  },
  {
    quote: 'Our Kothaluthu youth raised support for student scholarships and renovated the village reading room in weeks.',
    name: 'Senthil Kumar',
    role: 'Teacher, Kothaluthu Village',
  },
  {
    quote: 'Approving members, sharing announcements, and coordinating blood donation camps feels effortless.',
    name: 'Priya Sundaram',
    role: 'Community Admin, Chennai',
  },
];

export default function LandingPage() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');

  const { data: stats } = useQuery({
    queryKey: ['public-stats'],
    queryFn: async () => (await api.get('/stats/public')).data.data,
    staleTime: 60_000,
  });

  const { data: discover, isLoading } = useQuery({
    queryKey: ['public-discover'],
    queryFn: async () => (await api.get('/discover')).data.data,
    staleTime: 60_000,
  });

  const handleSearch = (e) => {
    e.preventDefault();
    navigate(searchQuery.trim() ? `/discover?search=${encodeURIComponent(searchQuery.trim())}` : '/discover');
  };

  return (
    <div className="space-y-20">
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-emerald-950 via-emerald-900 to-teal-900 text-white">
        <div className="absolute inset-0 opacity-15 bg-[radial-gradient(circle_at_20%_20%,#34d399,transparent_40%),radial-gradient(circle_at_80%_75%,#fb923c,transparent_40%)]" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-20 lg:py-28 grid lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7 space-y-6">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/20 px-4 py-1.5 text-xs font-medium text-emerald-100 backdrop-blur-sm">
              <Sparkles className="h-3.5 w-3.5 text-orange-300" />
              Stay Connected to Your Roots, Wherever You Are.
            </span>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.1]">
              Your Hometown, <span className="text-orange-400">United</span> in One Digital Space.
            </h1>
            <p className="text-base sm:text-lg text-emerald-100/90 max-w-2xl leading-relaxed">
              Connect with village residents, city neighbors, students, and diaspora families.
              Discuss local topics, organize festivals, volunteer for causes, and keep heritage alive.
            </p>

            {/* Hometown search */}
            <form
              onSubmit={handleSearch}
              className="flex flex-col sm:flex-row gap-2.5 bg-white p-2 rounded-2xl shadow-xl max-w-xl"
            >
              <div className="relative flex-1">
                <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search your village, town, or city (e.g. Madurai, Kothaluthu)"
                  className="w-full rounded-xl pl-10 pr-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                />
              </div>
              <button type="submit" className="btn-warm !rounded-xl !px-6 !py-3 shrink-0">
                Explore <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            <div className="flex flex-wrap items-center gap-4 text-xs text-emerald-100/80 pt-1">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-emerald-300" /> Moderated & Verified Hubs
              </span>
              <span className="inline-flex items-center gap-1.5">
                <HeartHandshake className="h-4 w-4 text-orange-300" /> Free for Communities
              </span>
            </div>
          </div>

          {/* Live impact card */}
          <div className="lg:col-span-5">
            <div className="rounded-3xl bg-white/10 border border-white/15 backdrop-blur-md p-6 sm:p-8 space-y-6">
              <h2 className="font-display text-lg font-semibold text-white">Live Community Pulse</h2>
              <div className="grid grid-cols-2 gap-4">
                {[
                  { label: 'Active Members', value: stats?.totalUsers ?? '—' },
                  { label: 'Approved Hubs', value: stats?.totalCommunities ?? '—' },
                  { label: 'Discussions', value: stats?.totalPosts ?? '—' },
                  { label: 'Local Events', value: stats?.totalEvents ?? '—' },
                ].map((item) => (
                  <div key={item.label} className="rounded-2xl bg-white/10 p-4 border border-white/10">
                    <p className="font-display text-2xl sm:text-3xl font-bold text-white">
                      {typeof item.value === 'number' ? formatCompactNumber(item.value) : item.value}
                    </p>
                    <p className="text-xs text-emerald-100/80 mt-1">{item.label}</p>
                  </div>
                ))}
              </div>
              <p className="text-xs text-emerald-100/75">
                Real-time statistics fetched directly from MongoDB — zero placeholder figures.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-orange-600">How It Works</p>
            <h2 className="font-display text-3xl font-bold text-fg">Built for Every Village, Town & City</h2>
            <p className="text-sm text-fg-muted">
              From finding your hometown hub to hosting cultural festivals and staying informed in real time.
            </p>
          </div>
          <Link to="/how-it-works" className="btn-secondary !text-xs shrink-0 self-start sm:self-auto">
            Full guide <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {STEPS.map(({ icon: StepIcon, title, desc }, i) => (
            <div key={title} className="card-base p-6 space-y-3 hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between">
                <div className="h-11 w-11 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 flex items-center justify-center text-emerald-700 dark:text-emerald-400">
                  <StepIcon className="h-5 w-5" />
                </div>
                <span className="font-display text-2xl font-bold text-border">0{i + 1}</span>
              </div>
              <h3 className="font-display font-semibold text-base text-fg">{title}</h3>
              <p className="text-sm text-fg-muted leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          <div className="relative overflow-hidden rounded-3xl border border-border shadow-md group">
            <img
              src={howDiscoverImg}
              alt="Friends exploring hometown communities on a laptop and smartphone"
              loading="lazy"
              decoding="async"
              className="w-full h-56 sm:h-64 object-cover group-hover:scale-105 transition-transform duration-500"
            />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent p-5 text-white">
              <p className="font-display font-semibold text-base">Discover Hubs & Share Stories</p>
              <p className="text-xs text-white/85 mt-0.5">
                Post photos, tag hashtags, ask local questions, and follow verified hometown feeds.
              </p>
            </div>
          </div>
          <div className="relative overflow-hidden rounded-3xl border border-border shadow-md group">
            <img
              src={howEventsImg}
              alt="Community volunteers organizing an evening book drive and celebration"
              loading="lazy"
              decoding="async"
              className="w-full h-56 sm:h-64 object-cover group-hover:scale-105 transition-transform duration-500"
            />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent p-5 text-white">
              <p className="font-display font-semibold text-base">Turn Conversations Into Action</p>
              <p className="text-xs text-white/85 mt-0.5">
                RSVP to book drives, blood camps, and festivals with atomic capacity protection.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* About Our Mission */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="card-base overflow-hidden grid lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-6 p-7 sm:p-10 flex flex-col justify-center space-y-5">
            <p className="text-xs font-semibold uppercase tracking-widest text-emerald-700 dark:text-emerald-400">
              About Hometown Hub
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-fg leading-snug">
              Stay Connected to Your Roots, Wherever Life Takes You
            </h2>
            <p className="text-sm sm:text-base text-fg-muted leading-relaxed">
              Whether you live beside your village square or thousands of miles away, Hometown Hub
              gives residents, students, and global diaspora families a trusted, moderated home to
              preserve traditions, support local causes, and celebrate together.
            </p>
            <div className="grid grid-cols-2 gap-3 text-xs sm:text-sm text-fg">
              <span className="inline-flex items-center gap-2 font-medium">
                <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                Verified Community Hubs
              </span>
              <span className="inline-flex items-center gap-2 font-medium">
                <Globe2 className="h-4 w-4 text-orange-600 dark:text-orange-400 shrink-0" />
                Built for Global Diaspora
              </span>
              <span className="inline-flex items-center gap-2 font-medium">
                <HeartHandshake className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                Local Drives & Festivals
              </span>
              <span className="inline-flex items-center gap-2 font-medium">
                <Users className="h-4 w-4 text-orange-600 dark:text-orange-400 shrink-0" />
                Role-Based Moderation
              </span>
            </div>
            <div className="pt-1">
              <Link to="/about" className="btn-primary !text-xs">
                Read Our Story <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
          <div className="lg:col-span-6 grid grid-rows-2 gap-2 p-2 bg-surface-muted/60">
            <img
              src={aboutHeroImg}
              alt="Multi-generational South Indian community gathering outside a local library"
              loading="lazy"
              decoding="async"
              className="w-full h-48 lg:h-full object-cover rounded-2xl"
            />
            <img
              src={aboutDiasporaImg}
              alt="Young woman connecting from her city apartment with parents on a hometown veranda"
              loading="lazy"
              decoding="async"
              className="w-full h-48 lg:h-full object-cover rounded-2xl"
            />
          </div>
        </div>
      </section>

      {/* Featured Communities */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-emerald-700 dark:text-emerald-400">
              Featured Hubs
            </p>
            <h2 className="font-display text-3xl font-bold text-fg mt-1">Trending Hometown Communities</h2>
          </div>
          <Link to="/discover" className="btn-secondary !text-xs shrink-0">
            Browse all <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {isLoading
            ? Array.from({ length: 3 }).map((_, i) => <SkeletonCard key={i} />)
            : discover?.trendingCommunities?.slice(0, 6).map((c) => (
                <CommunityCard key={c._id} community={c} />
              ))}
        </div>
      </section>

      {/* Popular Discussions */}
      {discover?.popularPosts?.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-orange-600">Community Voices</p>
            <h2 className="font-display text-3xl font-bold text-fg mt-1">Popular Local Discussions</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {discover.popularPosts.slice(0, 3).map((post) => (
              <Link
                key={post._id}
                to={`/communities/${post.community?.slug || ''}`}
                className="card-base p-5 flex flex-col justify-between gap-3 hover:border-emerald-500/60 transition-colors"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs text-fg-muted">
                    <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                      {post.community?.name}
                    </span>
                    <span>{formatRelativeTime(post.createdAt)}</span>
                  </div>
                  <h3 className="font-display font-semibold text-base text-fg line-clamp-2">
                    {post.title || post.content.slice(0, 70)}
                  </h3>
                  <p className="text-sm text-fg-muted line-clamp-3">{post.content}</p>
                </div>
                <div className="pt-2 border-t border-border flex items-center justify-between text-xs text-fg-muted">
                  <span>By {post.author?.fullName}</span>
                  <span>
                    {post.likeCount} likes • {post.commentCount} comments
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Upcoming Events */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-orange-600">Gatherings</p>
            <h2 className="font-display text-3xl font-bold text-fg mt-1">Upcoming Community Events</h2>
          </div>
          <Link to="/events" className="btn-secondary !text-xs shrink-0">
            All events <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {isLoading
            ? Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)
            : discover?.upcomingEvents?.slice(0, 4).map((ev) => (
                <EventCard key={ev._id} event={ev} />
              ))}
        </div>
      </section>

      {/* Testimonials */}
      <section className="bg-surface border-y border-border py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-10">
          <div className="text-center space-y-2">
            <p className="text-xs font-semibold uppercase tracking-widest text-emerald-700 dark:text-emerald-400">
              Stories
            </p>
            <h2 className="font-display text-3xl font-bold text-fg">Loved by Residents & Diaspora Families</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {TESTIMONIALS.map((t) => (
              <div key={t.name} className="rounded-2xl bg-bg border border-border p-6 space-y-4">
                <p className="text-sm text-fg leading-relaxed">“{t.quote}”</p>
                <div>
                  <p className="font-semibold text-sm text-fg">{t.name}</p>
                  <p className="text-xs text-fg-muted">{t.role}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6">
        <div className="rounded-3xl bg-gradient-to-r from-emerald-800 to-teal-700 p-10 sm:p-14 text-center text-white space-y-5 shadow-lg">
          <Users className="h-10 w-10 mx-auto text-orange-300" />
          <h2 className="font-display text-3xl sm:text-4xl font-bold">
            Bring Your Hometown Together Today
          </h2>
          <p className="text-emerald-100 max-w-xl mx-auto text-sm sm:text-base">
            Join an existing community or request to launch one for your village, town, or district.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link to="/register" className="btn-warm !px-7 !py-3">
              Create Free Account
            </Link>
            <Link
              to="/discover"
              className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-6 py-3 text-sm font-semibold text-white hover:bg-white/20 transition-colors"
            >
              Browse Communities
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
