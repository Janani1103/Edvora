import mongoose from 'mongoose';

const platformSchema = new mongoose.Schema({
  enabled: { type: Boolean, default: false },
  handle: { type: String, default: '' },
  profileUrl: { type: String, default: '' },
  followers: { type: Number, default: 0 },
  weeklyReach: { type: Number, default: 0 },
  postEngagements: { type: Number, default: 0 },
  pageImpressions: { type: Number, default: 0 },
  pageVisits: { type: Number, default: 0 },
  fanLoyaltyRate: { type: Number, default: 0 },
  healthScore: { type: Number, default: 0 },
  recommendedPostsWeek: { type: String, default: '-' },
  responseTimeGoal: { type: String, default: '-' },
  heroTagline: { type: String, default: '' },
  followerGrowth: [{ month: String, followers: Number, reach: Number }],
  dailyAnalytics: [{
    date: String,
    day: String,
    newFollowers: Number,
    reach: Number,
    impressions: Number,
    engagements: Number,
    postsCount: Number,
    peakHour: String,
    status: String
  }],
  contentTypePerformance: [{
    typeName: String,
    share: Number,
    engagement: Number,
    reach: Number
  }],
  recentPosts: [{
    title: String,
    date: String,
    reach: Number,
    engagementRate: Number,
    likes: Number,
    comments: Number,
    shares: Number
  }]
}, { _id: false });

const socialAnalyticsSchema = new mongoose.Schema({
  platforms: {
    facebook: { type: platformSchema, default: () => ({}) },
    instagram: { type: platformSchema, default: () => ({}) },
    tiktok: { type: platformSchema, default: () => ({}) },
    youtube: { type: platformSchema, default: () => ({}) },
    whatsapp: { type: platformSchema, default: () => ({}) }
  },
  lastUpdated: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

const SocialAnalytics = mongoose.model('SocialAnalytics', socialAnalyticsSchema);

export default SocialAnalytics;
