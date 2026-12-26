import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { connectDB, disconnectDB } from '../src/config/db.js';
import { createApp } from '../src/app.js';
import { User, Community } from '../src/models/index.js';
import { ROLES, COMMUNITY_APPROVAL } from '../src/constants/enums.js';

let mongoServer;
let app;

let adminToken;
let userToken;
let secondUserToken;
let communityId;
let communitySlug;
let postId;
let eventId;

beforeAll(async () => {
  process.env.NODE_ENV = 'test';
  mongoServer = await MongoMemoryServer.create();
  await connectDB(mongoServer.getUri());
  app = createApp();
}, 60000);

afterAll(async () => {
  await disconnectDB();
  if (mongoServer) await mongoServer.stop();
});

describe('Hometown Hub API Integration Tests', () => {
  it('GET /api/v1/health returns healthy status', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.database).toBe('connected');
  });

  it('registers users, prevents duplicate email, and logs in', async () => {
    const adminReg = await request(app).post('/api/v1/auth/register').send({
      fullName: 'Super Admin',
      username: 'test_admin',
      email: 'admin@test.com',
      password: 'Password123!',
      hometown: 'Madurai',
      state: 'Tamil Nadu',
    });
    expect(adminReg.status).toBe(201);
    adminToken = adminReg.body.data.accessToken;
    expect(adminReg.body.data.user.passwordHash).toBeUndefined();

    // Promote first user to SUPER_ADMIN for testing approval flows
    await User.updateOne({ email: 'admin@test.com' }, { $set: { role: ROLES.SUPER_ADMIN } });

    const userReg = await request(app).post('/api/v1/auth/register').send({
      fullName: 'Ananya Tester',
      username: 'ananya_t',
      email: 'user@test.com',
      password: 'Password123!',
      hometown: 'Kothaluthu',
      state: 'Tamil Nadu',
    });
    expect(userReg.status).toBe(201);
    userToken = userReg.body.data.accessToken;

    const dupReg = await request(app).post('/api/v1/auth/register').send({
      fullName: 'Duplicate',
      username: 'dup_user',
      email: 'user@test.com',
      password: 'Password123!',
    });
    expect(dupReg.status).toBe(409);

    const secondReg = await request(app).post('/api/v1/auth/register').send({
      fullName: 'Second Member',
      username: 'second_m',
      email: 'second@test.com',
      password: 'Password123!',
    });
    expect(secondReg.status).toBe(201);
    secondUserToken = secondReg.body.data.accessToken;

    const loginRes = await request(app).post('/api/v1/auth/login').send({
      email: 'user@test.com',
      password: 'Password123!',
    });
    expect(loginRes.status).toBe(200);
    expect(loginRes.body.data.accessToken).toBeDefined();
  });

  it('enforces RBAC on admin endpoints', async () => {
    const unauth = await request(app).get('/api/v1/admin/dashboard');
    expect(unauth.status).toBe(401);

    const forbidden = await request(app)
      .get('/api/v1/admin/dashboard')
      .set('Authorization', `Bearer ${userToken}`);
    expect(forbidden.status).toBe(403);

    const allowed = await request(app)
      .get('/api/v1/admin/dashboard')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(allowed.status).toBe(200);
    expect(allowed.body.data.totalUsers).toBeGreaterThanOrEqual(3);
  });

  it('creates community pending approval, detects duplicates, and allows admin approval', async () => {
    const createRes = await request(app)
      .post('/api/v1/communities')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        name: 'Kothaluthu Heritage Hub',
        type: 'VILLAGE',
        locationName: 'Kothaluthu',
        district: 'Theni',
        state: 'Tamil Nadu',
        description: 'Official heritage and development hub for Kothaluthu village residents and diaspora.',
        visibility: 'PRIVATE',
      });
    expect(createRes.status).toBe(201);
    expect(createRes.body.data.approvalStatus).toBe(COMMUNITY_APPROVAL.PENDING);
    communityId = createRes.body.data._id;
    communitySlug = createRes.body.data.slug;

    // Duplicate detection
    const dupRes = await request(app)
      .post('/api/v1/communities')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        name: 'Kothaluthu Heritage Hub',
        type: 'VILLAGE',
        locationName: 'Kothaluthu',
        district: 'Theni',
        state: 'Tamil Nadu',
        description: 'Duplicate attempt for the exact same village community name and location.',
      });
    expect(dupRes.status).toBe(409);

    // Approve by Super Admin
    const approveRes = await request(app)
      .patch(`/api/v1/admin/communities/${communityId}/approval`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ approvalStatus: 'APPROVED', isFeatured: true });
    expect(approveRes.status).toBe(200);
    expect(approveRes.body.data.approvalStatus).toBe('APPROVED');

    // Second user requests to join private community
    const joinRes = await request(app)
      .post(`/api/v1/communities/${communityId}/join`)
      .set('Authorization', `Bearer ${secondUserToken}`);
    expect(joinRes.status).toBe(200);
    expect(joinRes.body.data.joined).toBe(false);

    // Super Admin sees pending join requests across all communities with accurate count
    const adminPendingJoin = await request(app)
      .get('/api/v1/admin/membership-requests')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminPendingJoin.status).toBe(200);
    expect(adminPendingJoin.body.data.length).toBe(1);
    expect(adminPendingJoin.body.meta.total).toBe(1);

    const adminDashCounts = await request(app)
      .get('/api/v1/admin/dashboard')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminDashCounts.body.data.pendingMembershipRequests).toBe(1);

    // Community creator views pending requests and approves
    const reqList = await request(app)
      .get(`/api/v1/communities/${communityId}/requests`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(reqList.status).toBe(200);
    expect(reqList.body.data.length).toBe(1);

    const membershipId = reqList.body.data[0]._id;
    const approveMember = await request(app)
      .patch(`/api/v1/communities/${communityId}/members/${membershipId}`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ status: 'APPROVED' });
    expect(approveMember.status).toBe(200);

    const updatedComm = await Community.findById(communityId);
    expect(updatedComm.memberCount).toBe(2);
  });

  it('supports posts, duplicate-safe likes, nested comments, and saves', async () => {
    const createPost = await request(app)
      .post('/api/v1/posts')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        community: communityId,
        title: 'Temple Festival Dates Announced',
        content: 'Our annual celebration starts on the 15th! All families abroad can join the livestream.',
        postType: 'ANNOUNCEMENT',
        category: 'Culture',
      });
    expect(createPost.status).toBe(201);
    postId = createPost.body.data._id;

    // Like and toggle off
    const like1 = await request(app)
      .post(`/api/v1/posts/${postId}/like`)
      .set('Authorization', `Bearer ${secondUserToken}`);
    expect(like1.status).toBe(200);
    expect(like1.body.data.liked).toBe(true);
    expect(like1.body.data.likeCount).toBe(1);

    const like2 = await request(app)
      .post(`/api/v1/posts/${postId}/like`)
      .set('Authorization', `Bearer ${secondUserToken}`);
    expect(like2.body.data.liked).toBe(false);
    expect(like2.body.data.likeCount).toBe(0);

    // Comment + reply
    const commentRes = await request(app)
      .post(`/api/v1/posts/${postId}/comments`)
      .set('Authorization', `Bearer ${secondUserToken}`)
      .send({ content: 'Count me in for the livestream!' });
    expect(commentRes.status).toBe(201);

    const replyRes = await request(app)
      .post(`/api/v1/posts/${postId}/comments`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ content: 'Awesome, we will share the link soon!', parentComment: commentRes.body.data._id });
    expect(replyRes.status).toBe(201);

    const commentsList = await request(app).get(`/api/v1/posts/${postId}/comments`);
    expect(commentsList.status).toBe(200);
    expect(commentsList.body.data[0].replies.length).toBe(1);

    // Save post
    const saveRes = await request(app)
      .post(`/api/v1/posts/${postId}/save`)
      .set('Authorization', `Bearer ${secondUserToken}`);
    expect(saveRes.status).toBe(200);
    expect(saveRes.body.data.saved).toBe(true);
  });

  it('prevents duplicate event registration and enforces atomic max capacity', async () => {
    const createEvent = await request(app)
      .post('/api/v1/events')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        title: 'Limited Seat Heritage Walk',
        description: 'Walking tour through the historic temple streets and village pond.',
        community: communityId,
        venue: 'Main Square',
        city: 'Kothaluthu',
        eventDate: new Date(Date.now() + 7 * 86400000).toISOString(),
        startTime: '06:30 AM',
        maxParticipants: 1,
        category: 'Cultural Festival',
      });
    expect(createEvent.status).toBe(201);
    eventId = createEvent.body.data._id;

    // Concurrent registration attempts for 1 seat
    const [r1, r2] = await Promise.all([
      request(app).post(`/api/v1/events/${eventId}/register`).set('Authorization', `Bearer ${userToken}`),
      request(app).post(`/api/v1/events/${eventId}/register`).set('Authorization', `Bearer ${secondUserToken}`),
    ]);

    const statuses = [r1.status, r2.status].sort();
    expect(statuses).toEqual([201, 409]);

    // Duplicate registration attempt by winner
    const winnerToken = r1.status === 201 ? userToken : secondUserToken;
    const dupReg = await request(app)
      .post(`/api/v1/events/${eventId}/register`)
      .set('Authorization', `Bearer ${winnerToken}`);
    expect(dupReg.status).toBe(409);

    // Cancel frees seat
    const cancelRes = await request(app)
      .delete(`/api/v1/events/${eventId}/register`)
      .set('Authorization', `Bearer ${winnerToken}`);
    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.data.participantCount).toBe(0);
  });

  it('handles notifications, reports, moderation, and global search', async () => {
    // Report a post
    const reportRes = await request(app)
      .post('/api/v1/reports')
      .set('Authorization', `Bearer ${secondUserToken}`)
      .send({
        entityType: 'POST',
        entityId: postId,
        reason: 'SPAM',
        description: 'Testing report workflow.',
      });
    expect(reportRes.status).toBe(201);

    // Admin resolves report & hides post (soft moderation)
    const resolveRes = await request(app)
      .patch(`/api/v1/reports/${reportRes.body.data._id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'RESOLVED', actionTaken: 'HIDE_CONTENT', resolutionNotes: 'Hidden during review' });
    expect(resolveRes.status).toBe(200);

    // Regular USER does not receive privileged MEMBERSHIP_REQUEST notifications
    const userNotifRes = await request(app)
      .get('/api/v1/notifications')
      .set('Authorization', `Bearer ${secondUserToken}`);
    expect(userNotifRes.status).toBe(200);
    expect(userNotifRes.body.data.length).toBeGreaterThan(0);
    expect(userNotifRes.body.meta.role).toBe(ROLES.USER);
    expect(userNotifRes.body.meta.allowedTypes).not.toContain('MEMBERSHIP_REQUEST');
    expect(userNotifRes.body.data.some((n) => n.type === 'MEMBERSHIP_REQUEST')).toBe(false);

    // Explicit query for a disallowed type never leaks restricted notifications to USER
    const filteredUserNotif = await request(app)
      .get('/api/v1/notifications?type=MEMBERSHIP_REQUEST')
      .set('Authorization', `Bearer ${secondUserToken}`);
    expect(filteredUserNotif.status).toBe(200);
    expect(filteredUserNotif.body.data.some((n) => n.type === 'MEMBERSHIP_REQUEST')).toBe(false);

    // COMMUNITY_ADMIN (creator of approved community) receives MEMBERSHIP_REQUEST notifications
    const commAdminNotifRes = await request(app)
      .get('/api/v1/notifications')
      .set('Authorization', `Bearer ${userToken}`);
    expect(commAdminNotifRes.status).toBe(200);
    expect(commAdminNotifRes.body.meta.role).toBe(ROLES.COMMUNITY_ADMIN);
    expect(commAdminNotifRes.body.meta.allowedTypes).toContain('MEMBERSHIP_REQUEST');
    expect(commAdminNotifRes.body.data.some((n) => n.type === 'MEMBERSHIP_REQUEST')).toBe(true);

    // SUPER_ADMIN receives platform-wide MEMBERSHIP_REQUEST notifications
    const adminNotifRes = await request(app)
      .get('/api/v1/notifications')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminNotifRes.status).toBe(200);
    expect(adminNotifRes.body.meta.role).toBe(ROLES.SUPER_ADMIN);
    expect(adminNotifRes.body.meta.allowedTypes).toContain('MEMBERSHIP_REQUEST');
    expect(adminNotifRes.body.data.some((n) => n.type === 'MEMBERSHIP_REQUEST')).toBe(true);

    // Search finds community
    const searchRes = await request(app).get('/api/v1/search?q=Kothaluthu');
    expect(searchRes.status).toBe(200);
    expect(searchRes.body.data.communities.some((c) => c.slug === communitySlug)).toBe(true);
  });

  it('builds safe HTML email templates and dispatches notification emails cleanly', async () => {
    const { buildEmailTemplate, sendEmail } = await import('../src/utils/email.js');
    const html = buildEmailTemplate({
      title: 'Test <script>alert(1)</script>',
      greeting: 'Hi Ananya',
      message: 'Welcome to Kothaluthu!',
      actionLabel: 'Open Hub',
      actionUrl: 'https://example.com/feed',
    });
    expect(html).not.toContain('<script>');
    expect(html).toContain('&lt;script&gt;');
    expect(html).toContain('Open Hub');

    const res = await sendEmail({
      to: 'user@test.com',
      toName: 'Ananya',
      subject: 'Hello from Hometown Hub',
      text: 'Notification body',
    });
    expect(res.delivered).toBe(true);
    expect(res.provider).toBe('console');
  });

  it('restricts full analytics to Super Admin and allows full community editing', async () => {
    // Non-Super-Admin community dashboard hides engagement breakdown
    const commDashUser = await request(app)
      .get(`/api/v1/communities/${communityId}/dashboard`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(commDashUser.status).toBe(200);
    expect(commDashUser.body.data.canViewAnalytics).toBe(false);
    expect(commDashUser.body.data.stats.totalEngagement).toBeUndefined();

    // Super Admin receives full community engagement analytics
    const commDashAdmin = await request(app)
      .get(`/api/v1/communities/${communityId}/dashboard`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(commDashAdmin.status).toBe(200);
    expect(commDashAdmin.body.data.canViewAnalytics).toBe(true);
    expect(commDashAdmin.body.data.stats.totalEngagement).toBeDefined();

    // Super Admin can edit community type, location, featured flag, and rules
    const editRes = await request(app)
      .patch(`/api/v1/communities/${communityId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        type: 'TOWN',
        isFeatured: true,
        description: 'Updated heritage hub description managed by Super Admin.',
        rules: [{ title: 'Be Kind', description: 'Welcome every neighbor warmly.' }],
      });
    expect(editRes.status).toBe(200);
    expect(editRes.body.data.type).toBe('TOWN');
    expect(editRes.body.data.rules.length).toBe(1);

    // Super Admin platform analytics includes usersByRole and communitiesByType
    const analyticsRes = await request(app)
      .get('/api/v1/admin/analytics')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(analyticsRes.status).toBe(200);
    expect(analyticsRes.body.data.usersByRole.length).toBeGreaterThan(0);
    expect(analyticsRes.body.data.communitiesByType.length).toBeGreaterThan(0);

    // Newly created/updated records appear first in listings
    const secondComm = await request(app)
      .post('/api/v1/communities')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Madurai Cultural Square',
        type: 'CITY',
        locationName: 'Madurai',
        district: 'Madurai',
        state: 'Tamil Nadu',
        description: 'City cultural square hub used to verify newest-updated-first sorting.',
        visibility: 'PUBLIC',
      });
    expect(secondComm.status).toBe(201);

    await new Promise((r) => setTimeout(r, 25));
    await request(app)
      .patch(`/api/v1/communities/${communityId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ description: 'Freshly updated Kothaluthu description should float to top.' });

    const listRes = await request(app)
      .get('/api/v1/admin/communities')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.data[0]._id).toBe(communityId);

    // Removing a member sends a notification to the removed user
    const membersList = await request(app).get(`/api/v1/communities/${communityId}/members`);
    const secondMem = membersList.body.data.find((m) => m.user?.email === 'second@test.com' || m.role === 'MEMBER');
    expect(secondMem).toBeDefined();

    const removeRes = await request(app)
      .patch(`/api/v1/communities/${communityId}/members/${secondMem._id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'REMOVED' });
    expect(removeRes.status).toBe(200);

    const removedNotifs = await request(app)
      .get('/api/v1/notifications')
      .set('Authorization', `Bearer ${secondUserToken}`);
    expect(
      removedNotifs.body.data.some(
        (n) => n.type === 'MODERATOR_ACTION' && /removed from/i.test(n.title)
      )
    ).toBe(true);

    // Rejoin & test assigning another Community Admin so sole admin can leave
    await request(app)
      .post(`/api/v1/communities/${communityId}/join`)
      .set('Authorization', `Bearer ${secondUserToken}`);
    const rejoinReqs = await request(app)
      .get(`/api/v1/communities/${communityId}/requests`)
      .set('Authorization', `Bearer ${adminToken}`);
    const rejoinId = rejoinReqs.body.data[0]._id;
    await request(app)
      .patch(`/api/v1/communities/${communityId}/members/${rejoinId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'APPROVED' });

    const promoteRes = await request(app)
      .patch(`/api/v1/communities/${communityId}/members/${rejoinId}`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ role: 'ADMIN' });
    expect(promoteRes.status).toBe(200);
    expect(promoteRes.body.data.role).toBe('ADMIN');

    // Original admin can now leave cleanly
    const leaveRes = await request(app)
      .post(`/api/v1/communities/${communityId}/leave`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(leaveRes.status).toBe(200);

    // Super Admin can soft-delete/archive a community and it disappears from listings
    const delCommRes = await request(app)
      .delete(`/api/v1/communities/${secondComm.body.data._id}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(delCommRes.status).toBe(200);

    const afterDelList = await request(app)
      .get('/api/v1/admin/communities')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(afterDelList.body.data.some((c) => c._id === secondComm.body.data._id)).toBe(false);
  });
});
