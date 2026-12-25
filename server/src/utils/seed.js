import mongoose from 'mongoose';
import { connectDB, disconnectDB } from '../config/db.js';
import { env } from '../config/env.js';
import {
  ActivityLog,
  Category,
  Comment,
  Community,
  CommunityMembership,
  Event,
  EventRegistration,
  Notification,
  PlatformSetting,
  Post,
  PostLike,
  Report,
  SavedPost,
  User,
} from '../models/index.js';
import {
  ACCOUNT_STATUS,
  CATEGORY_SCOPE_COLORS,
  CATEGORY_SCOPES,
  COMMUNITY_APPROVAL,
  COMMUNITY_TYPES,
  COMMUNITY_VISIBILITY,
  EVENT_STATUS,
  MEMBERSHIP_ROLES,
  MEMBERSHIP_STATUS,
  MODERATION_STATUS,
  NOTIFICATION_TYPES,
  POST_TYPES,
  REGISTRATION_STATUS,
  REPORT_ENTITY_TYPES,
  REPORT_REASONS,
  REPORT_STATUS,
  ROLES,
} from '../constants/enums.js';
import { buildCommunityNormalizedKey, slugify } from './slugify.js';
import { logger } from './logger.js';

const daysAgo = (days) => new Date(Date.now() - days * 86400000);
const daysAhead = (days) => new Date(Date.now() + days * 86400000);

function svgBanner(title, subtitle, c1, c2) {
  const safe = (s) =>
    String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="420" viewBox="0 0 960 420">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${c1}"/>
        <stop offset="100%" stop-color="${c2}"/>
      </linearGradient>
    </defs>
    <rect width="960" height="420" fill="url(#g)"/>
    <circle cx="820" cy="80" r="140" fill="rgba(255,255,255,0.08)"/>
    <circle cx="130" cy="360" r="180" fill="rgba(255,255,255,0.07)"/>
    <text x="64" y="195" font-family="Arial, sans-serif" font-size="44" font-weight="700" fill="#ffffff">${safe(title)}</text>
    <text x="64" y="245" font-family="Arial, sans-serif" font-size="22" fill="rgba(255,255,255,0.88)">${safe(subtitle)}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

async function seed() {
  if (env.isProd && process.env.ALLOW_PROD_SEED !== 'true') {
    throw new Error('Refusing to seed production database without ALLOW_PROD_SEED=true');
  }

  await connectDB();
  logger.info('Starting comprehensive Hometown Hub sample seed...');

  const passwordHash = await User.hashPassword(env.SEED_DEFAULT_PASSWORD);

  // 1. Seed Users (all roles + active & suspended + privacy showcase + staggered dates for analytics)
  const usersData = [
    {
      fullName: 'Arun Karthik',
      username: 'superadmin',
      email: env.SEED_ADMIN_EMAIL,
      role: ROLES.SUPER_ADMIN,
      accountStatus: ACCOUNT_STATUS.ACTIVE,
      hometown: 'Madurai',
      district: 'Madurai',
      currentCity: 'Chennai',
      state: 'Tamil Nadu',
      occupation: 'Platform Architect',
      bio: 'Keeping hometown communities connected across the globe.',
      interests: ['Culture', 'Technology', 'Social Service'],
      isEmailVerified: true,
      createdAt: daysAgo(13),
      lastActiveAt: daysAgo(0),
    },
    {
      fullName: 'Priya Sundaram',
      username: 'communityadmin',
      email: env.SEED_COMMUNITY_ADMIN_EMAIL,
      role: ROLES.COMMUNITY_ADMIN,
      accountStatus: ACCOUNT_STATUS.ACTIVE,
      hometown: 'Chennai',
      district: 'Chennai',
      currentCity: 'Chennai',
      state: 'Tamil Nadu',
      occupation: 'Community Organizer',
      bio: 'Organizing cultural programs, neighborhood drives, and local dialogues.',
      interests: ['Culture', 'Education', 'Social Service'],
      isEmailVerified: true,
      createdAt: daysAgo(12),
      lastActiveAt: daysAgo(0),
    },
    {
      fullName: 'Vignesh Rajan',
      username: 'vignesh_mod',
      email: 'moderator@hometownhub.com',
      role: ROLES.MODERATOR,
      accountStatus: ACCOUNT_STATUS.ACTIVE,
      hometown: 'Theni',
      district: 'Theni',
      currentCity: 'Bengaluru',
      state: 'Tamil Nadu',
      occupation: 'Software Engineer',
      bio: 'Passionate about preserving Kothaluthu & Theni heritage.',
      interests: ['Sports', 'Heritage', 'Village Development'],
      isEmailVerified: true,
      createdAt: daysAgo(11),
      lastActiveAt: daysAgo(0.2),
    },
    {
      fullName: 'Ananya Murugan',
      username: 'ananya_user',
      email: env.SEED_USER_EMAIL,
      role: ROLES.USER,
      accountStatus: ACCOUNT_STATUS.ACTIVE,
      hometown: 'Coimbatore',
      district: 'Coimbatore',
      currentCity: 'Hyderabad',
      state: 'Tamil Nadu',
      occupation: 'Product Designer',
      bio: 'Living away from home, always longing for Kovai mornings and village festivals.',
      interests: ['Culture', 'Local News', 'Food', 'Education'],
      isEmailVerified: true,
      createdAt: daysAgo(9),
      lastActiveAt: daysAgo(0.1),
    },
    {
      fullName: 'Senthil Kumar',
      username: 'senthil_kothaluthu',
      email: 'senthil@hometownhub.com',
      role: ROLES.USER,
      accountStatus: ACCOUNT_STATUS.ACTIVE,
      hometown: 'Kothaluthu',
      district: 'Theni',
      currentCity: 'Kothaluthu',
      state: 'Tamil Nadu',
      occupation: 'High School Teacher',
      bio: 'Helping coordinate village educational programs and student mentorship.',
      interests: ['Education', 'Village Development', 'Sports'],
      isEmailVerified: true,
      createdAt: daysAgo(7),
      lastActiveAt: daysAgo(1),
    },
    {
      fullName: 'Meenakshi Devi',
      username: 'meenakshi_trichy',
      email: 'meenakshi@hometownhub.com',
      role: ROLES.USER,
      accountStatus: ACCOUNT_STATUS.ACTIVE,
      hometown: 'Trichy',
      district: 'Tiruchirappalli',
      currentCity: 'Singapore',
      state: 'Tamil Nadu',
      occupation: 'Registered Nurse',
      bio: 'Connecting diaspora families back to Trichy traditions.',
      interests: ['Culture', 'Social Service', 'Education'],
      isEmailVerified: true,
      privacy: {
        showEmail: false,
        showDateOfBirth: false,
        showOccupation: true,
        showCurrentCity: true,
        showInEventAttendees: false, // Demonstrates attendee privacy filter
        allowCommunityInvites: true,
      },
      createdAt: daysAgo(5),
      lastActiveAt: daysAgo(2),
    },
    {
      fullName: 'Karthik Vel',
      username: 'karthik_diaspora',
      email: 'karthik@hometownhub.com',
      role: ROLES.USER,
      accountStatus: ACCOUNT_STATUS.ACTIVE,
      hometown: 'Pollachi',
      district: 'Coimbatore',
      currentCity: 'Dubai',
      state: 'Tamil Nadu',
      occupation: 'Civil Engineer',
      bio: 'Always cheering for Kongu region entrepreneurs and farmers.',
      interests: ['Village Development', 'Culture'],
      isEmailVerified: true,
      createdAt: daysAgo(3),
      lastActiveAt: daysAgo(1),
    },
    {
      fullName: 'Divya Subramanian',
      username: 'divya_student',
      email: 'divya@hometownhub.com',
      role: ROLES.USER,
      accountStatus: ACCOUNT_STATUS.ACTIVE,
      hometown: 'Madurai',
      district: 'Madurai',
      currentCity: 'Pune',
      state: 'Tamil Nadu',
      occupation: 'M.Sc Student',
      bio: 'Student away from home exploring heritage photography and local food.',
      interests: ['Culture', 'Education', 'Food'],
      isEmailVerified: false, // Demonstrates unverified user
      createdAt: daysAgo(1),
      lastActiveAt: daysAgo(0.5),
    },
    {
      fullName: 'Ramesh Demo (Suspended)',
      username: 'ramesh_suspended',
      email: 'suspended@hometownhub.com',
      role: ROLES.USER,
      accountStatus: ACCOUNT_STATUS.SUSPENDED,
      warningCount: 3,
      hometown: 'Chennai',
      district: 'Chennai',
      currentCity: 'Chennai',
      state: 'Tamil Nadu',
      bio: 'Sample suspended account for testing Admin reactivation & login blocking.',
      isEmailVerified: false,
      createdAt: daysAgo(10),
      lastActiveAt: daysAgo(8),
    },
  ];

  const users = {};
  for (const data of usersData) {
    let u = await User.findOne({ email: data.email });
    if (!u) {
      u = await User.create({
        ...data,
        passwordHash,
      });
    }
    users[data.username] = u;
  }

  const admin = users.superadmin;
  const commAdmin = users.communityadmin;
  const mod = users.vignesh_mod;
  const sampleUser = users.ananya_user;
  const senthil = users.senthil_kothaluthu;
  const meenakshi = users.meenakshi_trichy;
  const karthik = users.karthik_diaspora;
  const divya = users.divya_student;
  const suspendedUser = users.ramesh_suspended;

  // 2. Seed Categories (all scopes with unified 4-color mapping)
  const categoryItems = [
    { name: 'Culture', scope: CATEGORY_SCOPES.POST, description: 'Festivals, traditions, and heritage stories.' },
    { name: 'Local News', scope: CATEGORY_SCOPES.POST, description: 'Verified updates from your town or village.' },
    { name: 'Education', scope: CATEGORY_SCOPES.POST, description: 'Schools, scholarships, and mentoring.' },
    { name: 'Village Development', scope: CATEGORY_SCOPES.COMMUNITY, description: 'Roads, water, greenery, and civic projects.' },
    { name: 'Sports', scope: CATEGORY_SCOPES.GENERAL, description: 'Local tournaments and youth clubs.' },
    { name: 'Social Service', scope: CATEGORY_SCOPES.EVENT, description: 'Blood donation, relief, and volunteering.' },
    { name: 'Food', scope: CATEGORY_SCOPES.POST, description: 'Local cuisines, recipes, and classic eateries.' },
    { name: 'Heritage', scope: CATEGORY_SCOPES.COMMUNITY, description: 'Historical archives and elders’ stories.' },
    { name: 'General', scope: CATEGORY_SCOPES.GENERAL, description: 'Everyday community conversations.' },
  ];
  for (const c of categoryItems) {
    const color = CATEGORY_SCOPE_COLORS[c.scope] || CATEGORY_SCOPE_COLORS.GENERAL;
    await Category.updateOne(
      { slug: slugify(c.name) },
      {
        $set: { scope: c.scope, color },
        $setOnInsert: { name: c.name, description: c.description, slug: slugify(c.name), isActive: true, createdBy: admin._id },
      },
      { upsert: true }
    );
  }

  // 3. Seed Communities (all 5 types + PUBLIC & PRIVATE + APPROVED, PENDING & REJECTED)
  const communitySpecs = [
    {
      name: 'Chennai Community',
      type: COMMUNITY_TYPES.CITY,
      locationName: 'Chennai',
      district: 'Chennai',
      state: 'Tamil Nadu',
      description: 'The vibrant hub for Chennai residents and global Chennaites. Discuss neighborhood issues, Marina mornings, Margazhi concerts, tech meetups, and civic drives.',
      categories: ['Culture', 'Local News', 'Education', 'Social Service'],
      visibility: COMMUNITY_VISIBILITY.PUBLIC,
      approvalStatus: COMMUNITY_APPROVAL.APPROVED,
      isFeatured: true,
      coverImage: { url: svgBanner('Chennai Community', 'Marina mornings to global diaspora', '#064e3b', '#0f766e'), publicId: 'sample_chennai' },
      rules: [
        { title: 'Be respectful to neighbors', description: 'Keep conversations friendly and constructive.' },
        { title: 'Verify local news before sharing', description: 'Avoid spreading unverified rumors or spam.' },
      ],
      createdAt: daysAgo(13),
    },
    {
      name: 'Madurai Community',
      type: COMMUNITY_TYPES.CITY,
      locationName: 'Madurai',
      district: 'Madurai',
      state: 'Tamil Nadu',
      description: 'Connecting the Temple City with its worldwide diaspora. Celebrate Chithirai festival, share local heritage, discuss city progress, and support local artisans.',
      categories: ['Culture', 'Heritage', 'Local News', 'Food'],
      visibility: COMMUNITY_VISIBILITY.PUBLIC,
      approvalStatus: COMMUNITY_APPROVAL.APPROVED,
      isFeatured: true,
      coverImage: { url: svgBanner('Madurai Community', 'Heritage, festivals & Temple City pride', '#7c2d12', '#065f46'), publicId: 'sample_madurai' },
      rules: [{ title: 'Celebrate local heritage', description: 'Respect cultural diversity and traditions.' }],
      createdAt: daysAgo(11),
    },
    {
      name: 'Coimbatore Community',
      type: COMMUNITY_TYPES.CITY,
      locationName: 'Coimbatore',
      district: 'Coimbatore',
      state: 'Tamil Nadu',
      description: 'From Siruvani waters to thriving startups — a community space for Kovai families, students, entrepreneurs, and migrants living around the world.',
      categories: ['Education', 'Local News', 'Village Development', 'Food'],
      visibility: COMMUNITY_VISIBILITY.PUBLIC,
      approvalStatus: COMMUNITY_APPROVAL.APPROVED,
      isFeatured: true,
      coverImage: { url: svgBanner('Coimbatore Community', 'Kovai warmth, innovation & greenery', '#065f46', '#155e75'), publicId: 'sample_kovai' },
      rules: [{ title: 'No unsolicited promotions', description: 'Share genuine local initiatives and events.' }],
      createdAt: daysAgo(10),
    },
    {
      name: 'Theni Community',
      type: COMMUNITY_TYPES.DISTRICT,
      locationName: 'Theni',
      district: 'Theni',
      state: 'Tamil Nadu',
      description: 'Nestled beside the Western Ghats, Theni Community brings together farmers, students, professionals, and towns across the district.',
      categories: ['Village Development', 'Sports', 'Culture'],
      visibility: COMMUNITY_VISIBILITY.PUBLIC,
      approvalStatus: COMMUNITY_APPROVAL.APPROVED,
      isFeatured: true,
      coverImage: { url: svgBanner('Theni District', 'Western Ghats, agriculture & youth sports', '#14532d', '#047857'), publicId: 'sample_theni' },
      rules: [{ title: 'Support local growers', description: 'Share helpful agricultural and weather alerts.' }],
      createdAt: daysAgo(9),
    },
    {
      name: 'Trichy Community',
      type: COMMUNITY_TYPES.CITY,
      locationName: 'Trichy',
      district: 'Tiruchirappalli',
      state: 'Tamil Nadu',
      description: 'Rockfort pride! Connect with Trichy alumni, neighborhood groups, blood donation networks, and festive celebrations.',
      categories: ['Social Service', 'Education', 'Culture'],
      visibility: COMMUNITY_VISIBILITY.PUBLIC,
      approvalStatus: COMMUNITY_APPROVAL.APPROVED,
      isFeatured: false,
      coverImage: { url: svgBanner('Trichy Community', 'Rockfort unity & social service', '#0f766e', '#1e3a8a'), publicId: 'sample_trichy' },
      rules: [{ title: 'Keep posts relevant to Trichy', description: 'Tag posts with the appropriate category.' }],
      createdAt: daysAgo(8),
    },
    {
      name: 'Kothaluthu Village Community',
      type: COMMUNITY_TYPES.VILLAGE,
      locationName: 'Kothaluthu',
      district: 'Theni',
      state: 'Tamil Nadu',
      description: 'Our beloved village home online. Share temple festival dates, school scholarship updates, water conservation initiatives, and connect elders with youth working abroad.',
      categories: ['Village Development', 'Culture', 'Education', 'Sports'],
      visibility: COMMUNITY_VISIBILITY.PUBLIC,
      approvalStatus: COMMUNITY_APPROVAL.APPROVED,
      isFeatured: true,
      coverImage: { url: svgBanner('Kothaluthu Village', 'Our roots, library & village celebrations', '#065f46', '#ea580c'), publicId: 'sample_kothaluthu' },
      rules: [
        { title: 'Respect elders and families', description: 'This is a warm family space for our entire village.' },
        { title: 'Coordinate transparently', description: 'Post clear details for village initiatives and donations.' },
      ],
      createdAt: daysAgo(7),
    },
    {
      name: 'Pollachi Growers & Alumni Guild',
      type: COMMUNITY_TYPES.TOWN,
      locationName: 'Pollachi',
      district: 'Coimbatore',
      state: 'Tamil Nadu',
      description: 'A private, approval-gated community for Pollachi families, coconut growers, and town school alumni to collaborate on local initiatives.',
      categories: ['Village Development', 'Heritage', 'Education'],
      visibility: COMMUNITY_VISIBILITY.PRIVATE, // Demonstrates private join request workflow
      approvalStatus: COMMUNITY_APPROVAL.APPROVED,
      isFeatured: false,
      coverImage: { url: svgBanner('Pollachi Private Guild', 'Approval-gated town community', '#134e4a', '#b45309'), publicId: 'sample_pollachi' },
      rules: [
        { title: 'Member verification required', description: 'Mention your Pollachi connection when requesting to join.' },
      ],
      createdAt: daysAgo(5),
    },
    {
      name: 'Kongu Region Diaspora Network',
      type: COMMUNITY_TYPES.REGIONAL,
      locationName: 'Kongu Nadu',
      district: 'Erode',
      state: 'Tamil Nadu',
      description: 'Regional community connecting families across Coimbatore, Tiruppur, Erode, Salem, Namakkal, and Karur living worldwide.',
      categories: ['Culture', 'Food', 'Heritage'],
      visibility: COMMUNITY_VISIBILITY.PUBLIC,
      approvalStatus: COMMUNITY_APPROVAL.APPROVED,
      isFeatured: false,
      coverImage: { url: svgBanner('Kongu Diaspora', 'Connecting towns across regions worldwide', '#047857', '#0284c7'), publicId: 'sample_kongu' },
      rules: [{ title: 'Welcome every Kongu town', description: 'Introduce your hometown when posting.' }],
      createdAt: daysAgo(4),
    },
    {
      name: 'Ooty Hills Community',
      type: COMMUNITY_TYPES.TOWN,
      locationName: 'Ooty',
      district: 'Nilgiris',
      state: 'Tamil Nadu',
      description: 'Connecting Nilgiris residents, eco-conservation volunteers, and former boarding school alumni.',
      categories: ['Culture', 'Village Development'],
      visibility: COMMUNITY_VISIBILITY.PUBLIC,
      approvalStatus: COMMUNITY_APPROVAL.PENDING, // Admin approval queue item #1
      isFeatured: false,
      createdBy: sampleUser._id,
      admins: [sampleUser._id],
      createdAt: daysAgo(2),
    },
    {
      name: 'Kanyakumari Coastal Hub',
      type: COMMUNITY_TYPES.DISTRICT,
      locationName: 'Kanyakumari',
      district: 'Kanyakumari',
      state: 'Tamil Nadu',
      description: 'Connecting fishing villages, students, and coastal conservation groups across Kanyakumari district.',
      categories: ['Social Service', 'Local News'],
      visibility: COMMUNITY_VISIBILITY.PUBLIC,
      approvalStatus: COMMUNITY_APPROVAL.PENDING, // Admin approval queue item #2
      isFeatured: false,
      createdBy: divya._id,
      admins: [divya._id],
      createdAt: daysAgo(1),
    },
    {
      name: 'Duplicate Chennai Test Hub',
      type: COMMUNITY_TYPES.CITY,
      locationName: 'Chennai',
      district: 'Chennai',
      state: 'Tamil Nadu',
      description: 'Sample rejected request demonstrating duplicate-community moderation.',
      categories: ['General'],
      visibility: COMMUNITY_VISIBILITY.PUBLIC,
      approvalStatus: COMMUNITY_APPROVAL.REJECTED,
      rejectionReason: 'An official approved Chennai Community already exists.',
      createdBy: karthik._id,
      admins: [karthik._id],
      createdAt: daysAgo(6),
    },
  ];

  const communities = {};
  for (const spec of communitySpecs) {
    const slug = slugify(spec.name);
    const normalizedKey = buildCommunityNormalizedKey({ ...spec, country: 'India' });
    let comm = await Community.findOne({ slug });
    if (!comm) {
      comm = await Community.create({
        ...spec,
        slug,
        normalizedKey,
        country: 'India',
        approvedBy: spec.approvalStatus === COMMUNITY_APPROVAL.APPROVED ? admin._id : null,
        approvedAt: spec.approvalStatus === COMMUNITY_APPROVAL.APPROVED ? spec.createdAt : null,
        createdBy: spec.createdBy || commAdmin._id,
        admins: spec.admins || [commAdmin._id, admin._id],
        moderators: spec.approvalStatus === COMMUNITY_APPROVAL.APPROVED ? [mod._id] : [],
        memberCount: 0,
        postCount: 0,
        eventCount: 0,
      });
    }
    communities[slug] = comm;
  }

  // 4. Memberships (APPROVED across public hubs + PENDING join requests in private Pollachi hub!)
  const approvedComms = Object.values(communities).filter(
    (c) => c.approvalStatus === COMMUNITY_APPROVAL.APPROVED && c.visibility === COMMUNITY_VISIBILITY.PUBLIC
  );
  const allActiveUsers = [admin, commAdmin, mod, sampleUser, senthil, meenakshi, karthik, divya];

  for (const comm of approvedComms) {
    for (const u of allActiveUsers) {
      const role =
        String(u._id) === String(commAdmin._id) || String(u._id) === String(admin._id)
          ? MEMBERSHIP_ROLES.ADMIN
          : String(u._id) === String(mod._id)
            ? MEMBERSHIP_ROLES.MODERATOR
            : MEMBERSHIP_ROLES.MEMBER;
      await CommunityMembership.updateOne(
        { community: comm._id, user: u._id },
        {
          $setOnInsert: {
            role,
            status: MEMBERSHIP_STATUS.APPROVED,
            joinedAt: daysAgo(Math.floor(Math.random() * 10 + 1)),
          },
        },
        { upsert: true }
      );
    }
    const count = await CommunityMembership.countDocuments({
      community: comm._id,
      status: MEMBERSHIP_STATUS.APPROVED,
    });
    comm.memberCount = count;
    await comm.save();
  }

  // Private Pollachi guild memberships + PENDING requests
  const pollachi = communities['pollachi-growers-alumni-guild'];
  for (const [u, role, status, message] of [
    [admin, MEMBERSHIP_ROLES.ADMIN, MEMBERSHIP_STATUS.APPROVED, ''],
    [commAdmin, MEMBERSHIP_ROLES.ADMIN, MEMBERSHIP_STATUS.APPROVED, ''],
    [mod, MEMBERSHIP_ROLES.MODERATOR, MEMBERSHIP_STATUS.APPROVED, ''],
    [karthik, MEMBERSHIP_ROLES.MEMBER, MEMBERSHIP_STATUS.APPROVED, 'Born and raised near Pollachi!'],
    [sampleUser, MEMBERSHIP_ROLES.MEMBER, MEMBERSHIP_STATUS.PENDING, 'My grandparents live in Pollachi town.'],
    [divya, MEMBERSHIP_ROLES.MEMBER, MEMBERSHIP_STATUS.PENDING, 'Alumna of Pollachi higher secondary school.'],
  ]) {
    await CommunityMembership.updateOne(
      { community: pollachi._id, user: u._id },
      {
        $setOnInsert: {
          role,
          status,
          message,
          joinedAt: status === MEMBERSHIP_STATUS.APPROVED ? daysAgo(4) : null,
        },
      },
      { upsert: true }
    );
  }
  pollachi.memberCount = await CommunityMembership.countDocuments({
    community: pollachi._id,
    status: MEMBERSHIP_STATUS.APPROVED,
  });
  await pollachi.save();

  // Pending community creators membership records
  for (const slug of ['ooty-hills-community', 'kanyakumari-coastal-hub']) {
    const c = communities[slug];
    await CommunityMembership.updateOne(
      { community: c._id, user: c.createdBy },
      { $setOnInsert: { role: MEMBERSHIP_ROLES.ADMIN, status: MEMBERSHIP_STATUS.APPROVED, joinedAt: c.createdAt } },
      { upsert: true }
    );
    c.memberCount = 1;
    await c.save();
  }

  // 5. Seed Posts (ALL 8 POST_TYPES + images + shared post + hidden moderated post + likes + comments + saved posts)
  const existingPostCount = await Post.countDocuments();
  let createdPosts = [];
  if (existingPostCount === 0) {
    const postSpecs = [
      {
        author: commAdmin._id,
        community: communities['chennai-community']._id,
        title: 'Welcome to the refreshed Chennai Community Hub!',
        content: 'Whether you live in Adyar, Tambaram, Anna Nagar, or halfway across the world, this is your digital home for civic updates, neighborhood meetups, and cultural celebrations. Introduce yourself and share which area feels like home!',
        postType: POST_TYPES.ANNOUNCEMENT,
        category: 'General',
        tags: ['welcome', 'chennai', 'introductions'],
        isPinned: true,
        images: [{ url: svgBanner('Welcome, Chennai!', 'Stay connected to your roots', '#065f46', '#0ea5e9'), publicId: 'sample_post_1', alt: 'Chennai welcome banner' }],
        createdAt: daysAgo(12),
      },
      {
        author: senthil._id,
        community: communities['kothaluthu-village-community']._id,
        title: 'Village Library Renovation & Book Drive Update',
        content: 'Thank you to everyone working in Chennai, Bengaluru, and abroad who contributed Tamil literature, science books, and study desks! Our village library now has over 1,400 books ready for students preparing for board exams.',
        postType: POST_TYPES.INITIATIVE,
        category: 'Education',
        tags: ['kothaluthu', 'library', 'students'],
        isPinned: true,
        images: [{ url: svgBanner('1,400+ Books Collected', 'Kothaluthu Village Library Renovation', '#047857', '#ea580c'), publicId: 'sample_post_2', alt: 'Library renovation update' }],
        createdAt: daysAgo(10),
      },
      {
        author: sampleUser._id,
        community: communities['coimbatore-community']._id,
        title: 'Best filter coffee spots open before 6:30 AM near Gandhipuram?',
        content: 'Visiting Coimbatore next weekend after two years away! Would love fresh recommendations from locals for classic morning tiffin and filter coffee places.',
        postType: POST_TYPES.QUESTION,
        category: 'Food',
        tags: ['coffee', 'kovai', 'food'],
        createdAt: daysAgo(8),
      },
      {
        author: mod._id,
        community: communities['theni-community']._id,
        title: 'Vaigai Dam Water Level & Weekend Rain Advisory',
        content: 'Local weather stations report pleasant evening showers along the foothills this weekend. Please plan Bodi Mettu and Meghamalai road trips with daylight hours in mind.',
        postType: POST_TYPES.LOCAL_NEWS,
        category: 'Local News',
        tags: ['theni', 'weather', 'travel'],
        createdAt: daysAgo(7),
      },
      {
        author: meenakshi._id,
        community: communities['trichy-community']._id,
        title: 'Annual Blood Donation Drive — Volunteers Needed',
        content: 'Our Trichy community youth circle is partnering with local hospitals next Sunday. If you can donate or help coordinate registration desks, please RSVP in the Events section!',
        postType: POST_TYPES.EVENT_UPDATE,
        category: 'Social Service',
        tags: ['trichy', 'blood-donation', 'volunteers'],
        createdAt: daysAgo(6),
      },
      {
        author: admin._id,
        community: communities['madurai-community']._id,
        title: 'Preserving Old Madurai Photographs & Family Stories',
        content: 'Do you have vintage photographs of Meenakshi Temple streets, Chithirai festivals from the 80s, or school reunions? Share the stories behind them so the younger generation stays connected to our heritage.',
        postType: POST_TYPES.CULTURAL,
        category: 'Culture',
        tags: ['madurai', 'heritage', 'archive'],
        createdAt: daysAgo(5),
      },
      {
        author: karthik._id,
        community: communities['kongu-region-diaspora-network']._id,
        title: 'How do diaspora families keep Tamil reading habits alive for kids?',
        content: 'For parents living in Dubai, Singapore, Europe, or the US — what weekly routines, storybooks, or online classes have worked best for your children?',
        postType: POST_TYPES.DISCUSSION,
        category: 'Education',
        tags: ['diaspora', 'tamil', 'parenting'],
        createdAt: daysAgo(3),
      },
      {
        author: divya._id,
        community: communities['chennai-community']._id,
        title: 'Weekend Marina beach clean-up group photo idea',
        content: 'Would anyone be interested in organizing a monthly sunrise beach clean-up followed by breakfast at Mylapore?',
        postType: POST_TYPES.GENERAL,
        category: 'Social Service',
        tags: ['chennai', 'cleanup', 'volunteers'],
        createdAt: daysAgo(1),
      },
      {
        author: suspendedUser._id,
        community: communities['chennai-community']._id,
        title: '[Sample Hidden Post] Unverified promotional link',
        content: 'This post was soft-hidden by a moderator during report review to demonstrate non-destructive moderation.',
        postType: POST_TYPES.GENERAL,
        category: 'General',
        tags: ['moderated'],
        moderationStatus: MODERATION_STATUS.HIDDEN,
        moderationNote: 'Hidden after spam report review.',
        moderatedBy: mod._id,
        moderatedAt: daysAgo(2),
        createdAt: daysAgo(4),
      },
    ];

    for (const p of postSpecs) {
      const created = await Post.create(p);
      createdPosts.push(created);
      if (p.moderationStatus !== MODERATION_STATUS.HIDDEN) {
        await Community.updateOne({ _id: p.community }, { $inc: { postCount: 1 } });
      }
    }

    // Internal shared post example
    const shared = await Post.create({
      author: sampleUser._id,
      community: communities['chennai-community']._id,
      title: 'Shared: Village Library Renovation & Book Drive Update',
      content: 'Sharing this inspiring update from Kothaluthu village — let us organize a book box collection in Chennai too!',
      postType: POST_TYPES.INITIATIVE,
      category: 'Education',
      sharedFrom: createdPosts[1]._id,
      createdAt: daysAgo(2),
    });
    createdPosts.push(shared);
    await Post.updateOne({ _id: createdPosts[1]._id }, { $inc: { shareCount: 1 } });
    await Community.updateOne({ _id: communities['chennai-community']._id }, { $inc: { postCount: 1 } });

    // Real PostLike records (consistent counts!)
    const likePairs = [
      [0, [sampleUser, senthil, meenakshi, karthik, divya]],
      [1, [admin, commAdmin, mod, sampleUser, meenakshi, karthik]],
      [2, [commAdmin, senthil, divya]],
      [3, [admin, sampleUser, senthil]],
      [4, [admin, commAdmin, sampleUser, divya]],
      [5, [commAdmin, mod, sampleUser, senthil, meenakshi]],
      [6, [sampleUser, meenakshi, senthil]],
      [7, [sampleUser, commAdmin]],
    ];
    for (const [postIdx, likers] of likePairs) {
      const p = createdPosts[postIdx];
      for (const u of likers) {
        await PostLike.updateOne(
          { post: p._id, user: u._id },
          { $setOnInsert: { post: p._id, user: u._id } },
          { upsert: true }
        );
      }
      await Post.updateOne({ _id: p._id }, { $set: { likeCount: likers.length } });
    }

    // Saved Posts (bookmarks for sampleUser & admin)
    for (const idx of [1, 4, 5]) {
      await SavedPost.updateOne(
        { post: createdPosts[idx]._id, user: sampleUser._id },
        { $setOnInsert: { post: createdPosts[idx]._id, user: sampleUser._id } },
        { upsert: true }
      );
      await Post.updateOne({ _id: createdPosts[idx]._id }, { $inc: { saveCount: 1 } });
    }

    // Comments + nested replies
    const c1 = await Comment.create({
      post: createdPosts[1]._id,
      community: createdPosts[1].community,
      author: sampleUser._id,
      content: 'This is wonderful! I would love to ship another box of English and Tamil storybooks for primary students.',
    });
    await Comment.create({
      post: createdPosts[1]._id,
      community: createdPosts[1].community,
      author: senthil._id,
      parentComment: c1._id,
      content: 'That would mean the world to our children, Ananya! I will message the school address shortly.',
    });
    await Comment.updateOne({ _id: c1._id }, { $set: { replyCount: 1 } });
    await Comment.create({
      post: createdPosts[1]._id,
      community: createdPosts[1].community,
      author: karthik._id,
      content: 'Count me in for sponsoring 2 study tables from Dubai!',
    });
    await Post.updateOne({ _id: createdPosts[1]._id }, { $set: { commentCount: 3 } });

    const c2 = await Comment.create({
      post: createdPosts[2]._id,
      community: createdPosts[2].community,
      author: commAdmin._id,
      content: 'Try Annapoorna near RS Puram — opens early and their sambar + filter coffee is unmatched!',
    });
    await Comment.create({
      post: createdPosts[2]._id,
      community: createdPosts[2].community,
      author: sampleUser._id,
      parentComment: c2._id,
      content: 'Thank you Priya! First stop on Saturday morning for sure.',
    });
    await Comment.updateOne({ _id: c2._id }, { $set: { replyCount: 1 } });
    await Post.updateOne({ _id: createdPosts[2]._id }, { $set: { commentCount: 2 } });
  } else {
    createdPosts = await Post.find().sort({ createdAt: 1 }).limit(10);
  }

  // 6. Seed Events (UPCOMING, FULL CAPACITY, PAST/COMPLETED, CANCELLED + privacy attendee demo)
  if ((await Event.countDocuments()) === 0) {
    const eventSpecs = [
      {
        title: 'Kothaluthu Annual Village Cultural Festival',
        description: 'Three evenings of folk music, kolam competitions, youth sports finals, and a community feast bringing together residents and families returning home for the season.',
        bannerImage: { url: svgBanner('Kothaluthu Festival', 'Folk music, kolam & community feast', '#ea580c', '#065f46'), publicId: 'sample_ev_1' },
        community: communities['kothaluthu-village-community']._id,
        organizer: senthil._id,
        venue: 'Kothaluthu Panchayat Grounds',
        city: 'Kothaluthu',
        state: 'Tamil Nadu',
        eventDate: daysAhead(12),
        startTime: '05:30 PM',
        endTime: '09:30 PM',
        maxParticipants: 250,
        category: 'Village Celebration',
        status: EVENT_STATUS.UPCOMING,
        attendees: [sampleUser, senthil, mod, meenakshi, divya],
      },
      {
        title: 'Chennai Mega Blood Donation & Health Camp',
        description: 'Organized jointly by neighborhood volunteers and doctors. Free basic health checkups, blood typing, and donor refreshments provided for all registered attendees.',
        bannerImage: { url: svgBanner('Blood Donation Camp', 'Besant Nagar Community Hall', '#b91c1c', '#065f46'), publicId: 'sample_ev_2' },
        community: communities['chennai-community']._id,
        organizer: commAdmin._id,
        venue: 'Besant Nagar Community Hall',
        city: 'Chennai',
        state: 'Tamil Nadu',
        eventDate: daysAhead(6),
        startTime: '08:30 AM',
        endTime: '01:30 PM',
        maxParticipants: 120,
        category: 'Blood Donation Camp',
        status: EVENT_STATUS.UPCOMING,
        attendees: [sampleUser, commAdmin, admin, meenakshi],
      },
      {
        title: 'Madurai Heritage Walk (Full Capacity Demo)',
        description: 'Intimate guided sunrise walk exploring historic temple architecture and street food stories. Limited spots — demonstrates Event Full / Capacity Reached state.',
        bannerImage: { url: svgBanner('Heritage Walk – FULL', 'Demonstrating max capacity state', '#9a3412', '#1e293b'), publicId: 'sample_ev_3' },
        community: communities['madurai-community']._id,
        organizer: admin._id,
        venue: 'East Tower Entrance, Meenakshi Temple',
        city: 'Madurai',
        state: 'Tamil Nadu',
        eventDate: daysAhead(9),
        startTime: '06:00 AM',
        endTime: '08:30 AM',
        maxParticipants: 4, // FULL!
        category: 'Cultural Festival',
        status: EVENT_STATUS.UPCOMING,
        attendees: [admin, commAdmin, divya, karthik],
      },
      {
        title: 'Theni District Inter-Village Volleyball Cup',
        description: 'Friendly knockout tournament uniting 16 village youth teams across Theni district. Spectators and families welcome!',
        community: communities['theni-community']._id,
        organizer: mod._id,
        venue: 'Theni District Sports Stadium',
        city: 'Theni',
        state: 'Tamil Nadu',
        eventDate: daysAhead(24),
        startTime: '07:00 AM',
        endTime: '06:00 PM',
        maxParticipants: 300,
        category: 'Sports Event',
        status: EVENT_STATUS.UPCOMING,
        attendees: [mod, senthil],
      },
      {
        title: 'Trichy Student Scholarship Distribution 2026',
        description: 'Completed annual ceremony awarding textbooks and tuition support to 35 deserving high school students.',
        community: communities['trichy-community']._id,
        organizer: meenakshi._id,
        venue: 'St. Joseph Hall, Trichy',
        city: 'Trichy',
        state: 'Tamil Nadu',
        eventDate: daysAgo(15),
        startTime: '10:00 AM',
        endTime: '12:30 PM',
        maxParticipants: 100,
        category: 'Educational Program',
        status: EVENT_STATUS.COMPLETED,
        attendees: [meenakshi, admin, sampleUser],
      },
      {
        title: 'Coimbatore Outdoor Cycling Rally (Weather Cancelled)',
        description: 'Postponed due to heavy monsoon forecast along the Western Ghats foothills.',
        community: communities['coimbatore-community']._id,
        organizer: sampleUser._id,
        venue: 'Race Course Loop',
        city: 'Coimbatore',
        state: 'Tamil Nadu',
        eventDate: daysAhead(3),
        startTime: '06:00 AM',
        endTime: '08:00 AM',
        maxParticipants: 80,
        category: 'Sports Event',
        status: EVENT_STATUS.CANCELLED,
        cancellationReason: 'Cancelled due to heavy rain advisory.',
        attendees: [],
      },
    ];

    for (const ev of eventSpecs) {
      const { attendees, ...fields } = ev;
      const created = await Event.create({
        ...fields,
        participantCount: attendees.length,
      });
      for (let i = 0; i < attendees.length; i += 1) {
        await EventRegistration.create({
          event: created._id,
          user: attendees[i]._id,
          status: REGISTRATION_STATUS.REGISTERED,
          registeredAt: daysAgo(Math.min(12, i + 1)),
          createdAt: daysAgo(Math.min(12, i + 1)),
        });
      }
      await Community.updateOne({ _id: ev.community }, { $inc: { eventCount: 1 } });
    }
  }

  // 7. Platform Settings
  const defaultSettings = [
    { key: 'requireCommunityApproval', value: true, description: 'New communities require Super Admin approval before going live', category: 'communities' },
    { key: 'maxUploadSizeMB', value: 5, description: 'Maximum upload file size per image', category: 'media' },
    { key: 'allowPublicRegistration', value: true, description: 'Allow new users to register accounts', category: 'auth' },
    { key: 'supportEmail', value: 'support@hometownhub.com', description: 'Platform support email address', category: 'general' },
  ];
  for (const s of defaultSettings) {
    await PlatformSetting.updateOne({ key: s.key }, { $setOnInsert: s }, { upsert: true });
  }

  // 8. Rich Notifications (unread & read across roles)
  if ((await Notification.countDocuments()) <= 1) {
    await Notification.deleteMany({});
    const notifSpecs = [
      { recipient: sampleUser._id, actor: commAdmin._id, type: NOTIFICATION_TYPES.COMMUNITY_ANNOUNCEMENT, title: 'Announcement in Chennai Community', message: 'Welcome to the refreshed Chennai Community Hub!', link: '/communities/chennai-community', isRead: false, createdAt: daysAgo(0.2) },
      { recipient: sampleUser._id, actor: senthil._id, type: NOTIFICATION_TYPES.COMMENT_REPLY, title: 'Senthil replied to your comment', message: '"That would mean the world to our children, Ananya!"', link: '/feed', isRead: false, createdAt: daysAgo(0.5) },
      { recipient: sampleUser._id, actor: mod._id, type: NOTIFICATION_TYPES.POST_LIKE, title: 'New like on your post', message: 'Vignesh Rajan liked your Coimbatore filter coffee question.', link: '/feed', isRead: false, createdAt: daysAgo(1) },
      { recipient: sampleUser._id, actor: commAdmin._id, type: NOTIFICATION_TYPES.EVENT_REGISTRATION, title: 'Event registration confirmed', message: 'You are confirmed for Chennai Mega Blood Donation & Health Camp.', link: '/my-events', isRead: true, readAt: daysAgo(1), createdAt: daysAgo(2) },
      { recipient: sampleUser._id, actor: admin._id, type: NOTIFICATION_TYPES.UPCOMING_EVENT, title: 'Reminder: Kothaluthu Festival', message: 'Kothaluthu Annual Village Cultural Festival is coming up in 12 days.', link: '/events', isRead: true, readAt: daysAgo(1), createdAt: daysAgo(3) },
      { recipient: commAdmin._id, actor: sampleUser._id, type: NOTIFICATION_TYPES.MEMBERSHIP_REQUEST, title: 'Join request in Pollachi Guild', message: 'Ananya Murugan requested to join Pollachi Growers & Alumni Guild.', link: '/communities/pollachi-growers-alumni-guild/manage', isRead: false, createdAt: daysAgo(0.4) },
      { recipient: admin._id, actor: sampleUser._id, type: NOTIFICATION_TYPES.MEMBERSHIP_REQUEST, title: 'Community awaiting approval', message: 'Ooty Hills Community is waiting for Super Admin approval.', link: '/admin?tab=approvals', isRead: false, createdAt: daysAgo(1) },
      { recipient: admin._id, actor: divya._id, type: NOTIFICATION_TYPES.MEMBERSHIP_REQUEST, title: 'Community awaiting approval', message: 'Kanyakumari Coastal Hub is waiting for Super Admin approval.', link: '/admin?tab=approvals', isRead: false, createdAt: daysAgo(0.5) },
    ];
    await Notification.insertMany(notifSpecs);
  }

  // 9. Reports (ALL statuses: PENDING, UNDER_REVIEW, RESOLVED, DISMISSED across entity types)
  if ((await Report.countDocuments()) <= 1 && createdPosts.length >= 6) {
    await Report.deleteMany({});
    const sampleEvent = await Event.findOne();
    await Report.insertMany([
      {
        reporter: meenakshi._id,
        community: communities['chennai-community']._id,
        entityType: REPORT_ENTITY_TYPES.POST,
        entityId: createdPosts[2]._id,
        reason: REPORT_REASONS.OTHER,
        description: 'Demo pending report — test Hide Content, Warn User, or Dismiss.',
        status: REPORT_STATUS.PENDING,
        createdAt: daysAgo(1),
      },
      {
        reporter: karthik._id,
        community: communities['madurai-community']._id,
        entityType: REPORT_ENTITY_TYPES.USER,
        entityId: suspendedUser._id,
        reason: REPORT_REASONS.SPAM,
        description: 'Repeated promotional messages in neighborhood threads.',
        status: REPORT_STATUS.UNDER_REVIEW,
        assignedModerator: mod._id,
        createdAt: daysAgo(2),
      },
      {
        reporter: divya._id,
        community: communities['chennai-community']._id,
        entityType: REPORT_ENTITY_TYPES.POST,
        entityId: createdPosts[8]?._id || createdPosts[0]._id,
        reason: REPORT_REASONS.SPAM,
        description: 'Unverified external promotional link posted in Chennai hub.',
        status: REPORT_STATUS.RESOLVED,
        actionTaken: 'HIDE_CONTENT',
        resolutionNotes: 'Post soft-hidden to protect members.',
        assignedModerator: mod._id,
        resolvedBy: admin._id,
        createdAt: daysAgo(4),
        resolvedAt: daysAgo(3.5), // 12h resolution time -> feeds KPI!
      },
      {
        reporter: senthil._id,
        community: sampleEvent?.community || communities['kothaluthu-village-community']._id,
        entityType: REPORT_ENTITY_TYPES.EVENT,
        entityId: sampleEvent?._id || createdPosts[0]._id,
        reason: REPORT_REASONS.FALSE_INFO,
        description: 'Time discrepancy reported — verified accurate with organizer.',
        status: REPORT_STATUS.DISMISSED,
        actionTaken: 'DISMISSED',
        resolutionNotes: 'Confirmed venue timing directly with event organizer.',
        resolvedBy: mod._id,
        createdAt: daysAgo(5),
        resolvedAt: daysAgo(4.75), // 6h resolution time
      },
    ]);
  }

  // 10. Activity Logs (rich audit trail)
  if ((await ActivityLog.countDocuments()) <= 1) {
    await ActivityLog.insertMany([
      { actor: admin._id, action: 'ADMIN_COMMUNITY_APPROVAL', entityType: 'COMMUNITY', community: communities['kothaluthu-village-community']._id, details: { status: 'APPROVED' }, createdAt: daysAgo(7) },
      { actor: admin._id, action: 'ADMIN_COMMUNITY_APPROVAL', entityType: 'COMMUNITY', community: communities['duplicate-chennai-test-hub']._id, details: { status: 'REJECTED' }, createdAt: daysAgo(6) },
      { actor: mod._id, action: 'POST_MODERATED', entityType: 'POST', community: communities['chennai-community']._id, details: { moderationStatus: 'HIDDEN' }, createdAt: daysAgo(2) },
      { actor: admin._id, action: 'ADMIN_USER_STATUS_UPDATED', entityType: 'USER', entityId: suspendedUser._id, details: { accountStatus: 'SUSPENDED' }, createdAt: daysAgo(3) },
      { actor: commAdmin._id, action: 'EVENT_CREATED', entityType: 'EVENT', community: communities['chennai-community']._id, details: { title: 'Chennai Mega Blood Donation & Health Camp' }, createdAt: daysAgo(6) },
      { actor: admin._id, action: 'PLATFORM_SETTING_UPDATED', entityType: 'PLATFORM_SETTING', details: { key: 'requireCommunityApproval', value: true }, createdAt: daysAgo(8) },
      { actor: admin._id, action: 'DATABASE_SEEDED', entityType: 'SYSTEM', details: { communities: Object.keys(communities).length, users: usersData.length }, createdAt: new Date() },
    ]);
  }

  logger.info('Comprehensive seed completed successfully!');
  logger.info('Summary:');
  logger.info(`  Users        : ${usersData.length} (including SUPER_ADMIN, COMMUNITY_ADMIN, MODERATOR, USER, SUSPENDED)`);
  logger.info(`  Communities  : ${Object.keys(communities).length} (PUBLIC, PRIVATE, APPROVED, PENDING x2, REJECTED)`);
  logger.info(`  Posts        : ${await Post.countDocuments()} (all 8 post types + shared + hidden + images)`);
  logger.info(`  Events       : ${await Event.countDocuments()} (upcoming, full capacity, completed, cancelled)`);
  logger.info(`  Saved Posts  : ${await SavedPost.countDocuments()}`);
  logger.info(`  Notifications: ${await Notification.countDocuments()}`);
  logger.info(`  Reports      : ${await Report.countDocuments()} (PENDING, UNDER_REVIEW, RESOLVED, DISMISSED)`);
  logger.info('Development credentials:');
  logger.info(`  SUPER_ADMIN     : ${env.SEED_ADMIN_EMAIL}`);
  logger.info(`  COMMUNITY_ADMIN : ${env.SEED_COMMUNITY_ADMIN_EMAIL}`);
  logger.info(`  MODERATOR       : moderator@hometownhub.com`);
  logger.info(`  USER            : ${env.SEED_USER_EMAIL}`);
  logger.info(`  Seed Password   : ${env.SEED_DEFAULT_PASSWORD}`);

  await disconnectDB();
}

seed().catch(async (err) => {
  logger.error('Seed failed:', err);
  if (mongoose.connection.readyState !== 0) {
    await disconnectDB();
  }
  process.exit(1);
});
