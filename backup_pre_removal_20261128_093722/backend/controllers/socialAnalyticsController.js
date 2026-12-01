import SocialAnalytics from '../models/SocialAnalytics.js';

// Clean empty platform generator - no hardcoded/mock metrics
const createEmptyPlatform = (heroTagline = '') => ({
  enabled: false,
  handle: '',
  profileUrl: '',
  followers: 0,
  weeklyReach: 0,
  postEngagements: 0,
  pageImpressions: 0,
  pageVisits: 0,
  fanLoyaltyRate: 0,
  healthScore: 0,
  recommendedPostsWeek: '-',
  responseTimeGoal: '-',
  heroTagline,
  followerGrowth: [],
  dailyAnalytics: [],
  contentTypePerformance: [],
  recentPosts: []
});

const getDefaultSocialData = () => {
  return {
    platforms: {
      facebook: createEmptyPlatform('Facebook is ideal for student inquiries, event promos, and building trust with local families and learners.'),
      instagram: createEmptyPlatform('Instagram drives student engagement through class reels, live stories, campus highlights, and quick study guides.'),
      tiktok: createEmptyPlatform('TikTok expands organic reach with revision tips, tutor challenges, educational snippets, and trending sounds.'),
      youtube: createEmptyPlatform('YouTube builds academic authority through recorded lessons, masterclass seminars, exam paper discussions, and playlists.'),
      whatsapp: createEmptyPlatform('WhatsApp Channel delivers urgent class notices, timetable changes, PDF materials, and direct links to students & parents.')
    }
  };
};

// GET /api/social-analytics
export const getSocialAnalytics = async (req, res) => {
  try {
    let data = await SocialAnalytics.findOne().sort({ createdAt: -1 });

    if (!data) {
      const defaultData = getDefaultSocialData();
      data = new SocialAnalytics(defaultData);
      await data.save();
    }

    const defaultData = getDefaultSocialData();
    const platforms = data.platforms || {};

    // Ensure all 5 platforms exist
    const keys = ['facebook', 'instagram', 'tiktok', 'youtube', 'whatsapp'];
    keys.forEach(k => {
      if (!platforms[k]) {
        platforms[k] = defaultData.platforms[k];
      }
    });

    let totalFollowers = 0;
    let totalWeeklyReach = 0;
    let totalPostEngagements = 0;
    let totalImpressions = 0;
    let totalPageVisits = 0;
    let healthSum = 0;
    let loyaltySum = 0;
    let activePlatformCount = 0;

    keys.forEach(key => {
      const p = platforms[key];
      if (p) {
        if (!p.dailyAnalytics) p.dailyAnalytics = [];
        if (!p.followerGrowth) p.followerGrowth = [];
        if (!p.contentTypePerformance) p.contentTypePerformance = [];
        if (!p.recentPosts) p.recentPosts = [];

        if (p.enabled) {
          totalFollowers += Number(p.followers) || 0;
          totalWeeklyReach += Number(p.weeklyReach) || 0;
          totalPostEngagements += Number(p.postEngagements) || 0;
          totalImpressions += Number(p.pageImpressions) || 0;
          totalPageVisits += Number(p.pageVisits) || 0;
          if (p.healthScore > 0) healthSum += Number(p.healthScore);
          if (p.fanLoyaltyRate > 0) loyaltySum += Number(p.fanLoyaltyRate);
          activePlatformCount += 1;
        }
      }
    });

    const avgHealth = activePlatformCount > 0 && healthSum > 0 ? Math.round(healthSum / activePlatformCount) : 0;
    const avgLoyalty = activePlatformCount > 0 && loyaltySum > 0 ? Math.round(loyaltySum / activePlatformCount) : 0;

    // Aggregate monthly follower growth only if individual platforms have growth records
    const allGrowthMonths = new Set();
    keys.forEach(k => {
      (platforms[k]?.followerGrowth || []).forEach(g => {
        if (g.month) allGrowthMonths.add(g.month);
      });
    });

    const globalGrowth = Array.from(allGrowthMonths).map(m => {
      let mFollowers = 0;
      let mReach = 0;
      keys.forEach(k => {
        const item = platforms[k]?.followerGrowth?.find(g => g.month === m);
        if (item) {
          mFollowers += Number(item.followers) || 0;
          mReach += Number(item.reach) || 0;
        }
      });
      return { month: m, followers: mFollowers, reach: mReach };
    });

    // Aggregate daily analytics only if individual platforms have daily records
    const allDailyDates = new Map();
    keys.forEach(k => {
      (platforms[k]?.dailyAnalytics || []).forEach(d => {
        if (d.date && !allDailyDates.has(d.date)) {
          allDailyDates.set(d.date, { day: d.day, peakHour: d.peakHour, status: d.status });
        }
      });
    });

    const globalDaily = Array.from(allDailyDates.entries()).map(([dateStr, meta]) => {
      let newFollowers = 0;
      let reach = 0;
      let impressions = 0;
      let engagements = 0;
      let postsCount = 0;
      keys.forEach(k => {
        const item = platforms[k]?.dailyAnalytics?.find(d => d.date === dateStr);
        if (item) {
          newFollowers += Number(item.newFollowers) || 0;
          reach += Number(item.reach) || 0;
          impressions += Number(item.impressions) || 0;
          engagements += Number(item.engagements) || 0;
          postsCount += Number(item.postsCount) || 0;
        }
      });
      return {
        date: dateStr,
        day: meta.day || '',
        newFollowers,
        reach,
        impressions,
        engagements,
        postsCount,
        peakHour: meta.peakHour || '-',
        status: meta.status || 'Normal'
      };
    });

    // Aggregate recent posts across all platforms
    const globalRecentPosts = [];
    keys.forEach(k => {
      (platforms[k]?.recentPosts || []).forEach(rp => {
        globalRecentPosts.push(rp);
      });
    });

    const globalPlatform = {
      enabled: activePlatformCount > 0,
      handle: activePlatformCount > 0 ? 'Educo Unified Social Presence' : '',
      profileUrl: '#',
      followers: totalFollowers,
      weeklyReach: totalWeeklyReach,
      postEngagements: totalPostEngagements,
      pageImpressions: totalImpressions,
      pageVisits: totalPageVisits,
      fanLoyaltyRate: avgLoyalty,
      healthScore: avgHealth,
      recommendedPostsWeek: activePlatformCount > 0 ? '17-24' : '-',
      responseTimeGoal: activePlatformCount > 0 ? '< 1.5 hrs' : '-',
      heroTagline: 'Track cross-channel brand reach, engagement, subscriber acquisition, and campaign performance across all official institute social profiles.',
      followerGrowth: globalGrowth,
      dailyAnalytics: globalDaily,
      contentTypePerformance: [],
      recentPosts: globalRecentPosts
    };

    return res.status(200).json({
      success: true,
      data: {
        platforms: {
          global: globalPlatform,
          facebook: platforms.facebook,
          instagram: platforms.instagram,
          tiktok: platforms.tiktok,
          youtube: platforms.youtube,
          whatsapp: platforms.whatsapp
        },
        lastUpdated: data.lastUpdated || new Date()
      }
    });
  } catch (error) {
    console.error('Error fetching social analytics:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve social analytics: ' + error.message
    });
  }
};

// PUT /api/social-analytics
export const updateSocialAnalytics = async (req, res) => {
  try {
    const { platformKey, updates } = req.body;

    let data = await SocialAnalytics.findOne().sort({ createdAt: -1 });
    if (!data) {
      data = new SocialAnalytics(getDefaultSocialData());
    }

    if (platformKey && updates && data.platforms[platformKey]) {
      // Mark platform enabled if followers or handle is configured
      if (updates.followers > 0 || (updates.handle && updates.handle.trim())) {
        updates.enabled = true;
      }
      Object.assign(data.platforms[platformKey], updates);
      data.markModified(`platforms.${platformKey}`);
    } else if (req.body.platforms) {
      data.platforms = req.body.platforms;
      data.markModified('platforms');
    }

    data.lastUpdated = new Date();
    await data.save();

    return res.status(200).json({
      success: true,
      message: 'Social analytics updated successfully',
      data
    });
  } catch (error) {
    console.error('Error updating social analytics:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to update social analytics: ' + error.message
    });
  }
};
