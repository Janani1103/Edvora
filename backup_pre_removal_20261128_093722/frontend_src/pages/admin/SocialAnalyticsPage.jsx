import React, { useState, useEffect, useMemo, useRef } from 'react';
import Sidebar from '../../components/admin/Sidebar';
import Topbar from '../../components/admin/Topbar';
import { useSettings } from '../../context/SettingsContext';
import { useNotification } from '../../context/NotificationContext';
import API_CONFIG from '../../config/api';
import { generatePdfReport } from '../../utils/pdfReportGenerator';
import { generateExcelReport } from '../../utils/excelReportGenerator';
import './SocialAnalyticsPage.css';

// Platform Brand SVG Icons
const GlobeIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="10" />
    <line x1="2" y1="12" x2="22" y2="12" />
    <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
  </svg>
);

const FacebookIcon = ({ size = 18, color = 'currentColor' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
  </svg>
);

const InstagramIcon = ({ size = 18, color = 'currentColor' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/>
  </svg>
);

const TikTokIcon = ({ size = 18, color = 'currentColor' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.24 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z"/>
  </svg>
);

const YouTubeIcon = ({ size = 18, color = 'currentColor' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
  </svg>
);

const WhatsAppIcon = ({ size = 18, color = 'currentColor' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/>
  </svg>
);

const ArrowRightIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <line x1="5" y1="12" x2="19" y2="12" />
    <polyline points="12 5 19 12 12 19" />
  </svg>
);

const RefreshIcon = ({ spinning }) => (
  <svg className={spinning ? 'spin-icon' : ''} width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="23 4 23 10 17 10" />
    <polyline points="1 20 1 14 7 14" />
    <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
  </svg>
);

const EditIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
  </svg>
);

const DownloadIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
    <polyline points="7 10 12 15 17 10" />
    <line x1="12" y1="15" x2="12" y2="3" />
  </svg>
);

const FilePdfIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
    <polyline points="14 2 14 8 20 8" />
    <line x1="16" y1="13" x2="8" y2="13" />
    <line x1="16" y1="17" x2="8" y2="17" />
  </svg>
);

const ExcelFileIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
    <polyline points="14 2 14 8 20 8" />
    <rect x="8" y="12" width="8" height="6" rx="1" />
  </svg>
);

const formatK = (num) => {
  if (num === undefined || num === null) return '0';
  const val = Number(num);
  if (val >= 1000000) return (val / 1000000).toFixed(1) + 'M';
  if (val >= 1000) return (val / 1000).toFixed(1) + 'K';
  return val.toLocaleString();
};

// Default clean zero-state data - no fabricated or hardcoded metrics
const createEmptyPlatformData = (heroTagline = '') => ({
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

const DEFAULT_SOCIAL_DATA = {
  facebook: createEmptyPlatformData('Facebook is ideal for student inquiries, event promos, and building trust with local families and learners.'),
  instagram: createEmptyPlatformData('Instagram drives student engagement through class reels, live stories, campus highlights, and quick study guides.'),
  tiktok: createEmptyPlatformData('TikTok expands organic reach with viral revision tips, tutor challenges, educational snippets, and trending sounds.'),
  youtube: createEmptyPlatformData('YouTube builds academic authority through recorded lessons, masterclass seminars, exam paper discussions, and playlists.'),
  whatsapp: createEmptyPlatformData('WhatsApp Channel delivers urgent class notices, timetable changes, PDF materials, and direct links to students & parents.'),
  global: createEmptyPlatformData('Track cross-channel brand reach, engagement, subscriber acquisition, and campaign performance across all official institute social profiles.')
};

const SocialAnalyticsPage = () => {
  const { instituteName } = useSettings();
  const notification = useNotification();
  const toastSuccess = notification?.toastSuccess || notification?.showToast || console.log;

  const [activeTab, setActiveTab] = useState('global');
  const [period, setPeriod] = useState('Last 30 days');
  const [chartGranularity, setChartGranularity] = useState('daily');
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [socialData, setSocialData] = useState(DEFAULT_SOCIAL_DATA);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);

  // Edit Modal State
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingPlatform, setEditingPlatform] = useState('facebook');
  const [editFormData, setEditFormData] = useState({});
  const [savingEdit, setSavingEdit] = useState(false);

  // Hover state for follower growth chart
  const [hoveredGrowthMonth, setHoveredGrowthMonth] = useState(null);

  // Fetch data
  const fetchData = async (isManualRefresh = false) => {
    if (isManualRefresh) setRefreshing(true);
    try {
      const res = await fetch(`${API_CONFIG.API_URL}/social-analytics`);
      const data = await res.json();
      if (data.success && data.data?.platforms) {
        setSocialData((prev) => ({
          ...prev,
          ...data.data.platforms
        }));
      }
    } catch (err) {
      console.warn('Backend social analytics not connected, using client state:', err);
      if (isManualRefresh) {
        showNotification('Metrics synced with local state', 'info');
      }
    } finally {
      setLoading(false);
      if (isManualRefresh) {
        setTimeout(() => setRefreshing(false), 500);
      }
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const currentPlatformData = useMemo(() => {
    if (!socialData) return DEFAULT_SOCIAL_DATA.global;
    return socialData[activeTab] || DEFAULT_SOCIAL_DATA[activeTab] || DEFAULT_SOCIAL_DATA.global;
  }, [socialData, activeTab]);

  // Open edit modal
  const openEditModal = (platformKey) => {
    const pKey = platformKey || (activeTab === 'global' ? 'facebook' : activeTab);
    setEditingPlatform(pKey);
    const p = (socialData && socialData[pKey]) || DEFAULT_SOCIAL_DATA[pKey];
    setEditFormData({
      handle: p?.handle || '',
      profileUrl: p?.profileUrl || '',
      followers: p?.followers || 0,
      weeklyReach: p?.weeklyReach || 0,
      postEngagements: p?.postEngagements || 0,
      pageImpressions: p?.pageImpressions || 0,
      pageVisits: p?.pageVisits || 0,
      fanLoyaltyRate: p?.fanLoyaltyRate || 0,
      healthScore: p?.healthScore || 0,
      heroTagline: p?.heroTagline || ''
    });
    setIsEditModalOpen(true);
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    setSavingEdit(true);
    const updatedValues = {
      ...editFormData,
      followers: Number(editFormData.followers) || 0,
      weeklyReach: Number(editFormData.weeklyReach) || 0,
      postEngagements: Number(editFormData.postEngagements) || 0,
      pageImpressions: Number(editFormData.pageImpressions) || 0,
      pageVisits: Number(editFormData.pageVisits) || 0,
      fanLoyaltyRate: Number(editFormData.fanLoyaltyRate) || 0,
      healthScore: Number(editFormData.healthScore) || 0
    };

    // Update local state immediately
    setSocialData((prev) => ({
      ...prev,
      [editingPlatform]: {
        ...(prev[editingPlatform] || {}),
        ...updatedValues
      }
    }));

    try {
      const res = await fetch(`${API_CONFIG.API_URL}/social-analytics`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          platformKey: editingPlatform,
          updates: updatedValues
        })
      });
      const json = await res.json();
      if (json.success) {
        showNotification(`${editingPlatform.toUpperCase()} metrics updated successfully!`, 'success');
      }
    } catch (err) {
      console.warn('Saved to local dashboard session:', err);
      showNotification(`${editingPlatform.toUpperCase()} metrics updated!`, 'success');
    } finally {
      setIsEditModalOpen(false);
      setSavingEdit(false);
    }
  };

  // Platform Tab Configs - only display count badge when followers > 0
  const tabConfigs = [
    { id: 'global', label: 'Global', icon: GlobeIcon, badge: Number(socialData?.global?.followers) > 0 ? formatK(socialData.global.followers) : null },
    { id: 'facebook', label: 'Facebook', icon: () => <FacebookIcon size={16} color="#1877F2" />, activeColor: '#1877F2', badge: Number(socialData?.facebook?.followers) > 0 ? formatK(socialData.facebook.followers) : null },
    { id: 'instagram', label: 'Instagram', icon: () => <InstagramIcon size={16} color="#E4405F" />, activeColor: '#E4405F', badge: Number(socialData?.instagram?.followers) > 0 ? formatK(socialData.instagram.followers) : null },
    { id: 'tiktok', label: 'TikTok', icon: () => <TikTokIcon size={16} color="#000000" />, activeColor: '#000000', badge: Number(socialData?.tiktok?.followers) > 0 ? formatK(socialData.tiktok.followers) : null },
    { id: 'youtube', label: 'YouTube', icon: () => <YouTubeIcon size={16} color="#FF0000" />, activeColor: '#FF0000', badge: Number(socialData?.youtube?.followers) > 0 ? formatK(socialData.youtube.followers) : null },
    { id: 'whatsapp', label: 'WhatsApp', icon: () => <WhatsAppIcon size={16} color="#25D366" />, activeColor: '#25D366', badge: Number(socialData?.whatsapp?.followers) > 0 ? formatK(socialData.whatsapp.followers) : null }
  ];

  // Hero Card Theming
  const getHeroTheme = (tab) => {
    switch (tab) {
      case 'facebook':
        return {
          bgClass: 'hero-theme-facebook',
          icon: <FacebookIcon size={34} color="#ffffff" />,
          category: 'FACEBOOK PAGE',
          titleSuffix: 'Facebook fans — your community hub',
          profileBtnText: 'View live profile',
          subtitle: currentPlatformData?.heroTagline || `Facebook is ideal for student inquiries, event promos, and building trust with local families in Sri Lanka.`
        };
      case 'instagram':
        return {
          bgClass: 'hero-theme-instagram',
          icon: <InstagramIcon size={34} color="#ffffff" />,
          category: 'INSTAGRAM PROFILE',
          titleSuffix: 'Instagram followers — student reels & stories',
          profileBtnText: 'View live profile',
          subtitle: currentPlatformData?.heroTagline || `Instagram drives youth engagement through lecture reels, study motivation tips, and campus life updates.`
        };
      case 'tiktok':
        return {
          bgClass: 'hero-theme-tiktok',
          icon: <TikTokIcon size={34} color="#ffffff" />,
          category: 'TIKTOK CHANNEL',
          titleSuffix: 'TikTok followers — viral education content',
          profileBtnText: 'View TikTok account',
          subtitle: currentPlatformData?.heroTagline || `TikTok expands organic reach with short revision hacks, tutor challenges, formulas, and trending sounds.`
        };
      case 'youtube':
        return {
          bgClass: 'hero-theme-youtube',
          icon: <YouTubeIcon size={34} color="#ffffff" />,
          category: 'YOUTUBE CHANNEL',
          titleSuffix: 'YouTube subscribers — full video lectures',
          profileBtnText: 'View YouTube channel',
          subtitle: currentPlatformData?.heroTagline || `YouTube builds academic authority with paper discussions, recorded classes, live streams, and revision playlists.`
        };
      case 'whatsapp':
        return {
          bgClass: 'hero-theme-whatsapp',
          icon: <WhatsAppIcon size={34} color="#ffffff" />,
          category: 'WHATSAPP CHANNEL & COMMUNITY',
          titleSuffix: 'channel members — direct broadcast community',
          profileBtnText: 'Join WhatsApp Channel',
          subtitle: currentPlatformData?.heroTagline || `WhatsApp Channel delivers instant class updates, exam schedules, study materials, and direct links to students & parents with top open rates.`
        };
      default:
        return {
          bgClass: 'hero-theme-global',
          icon: <GlobeIcon size={34} color="#ffffff" />,
          category: 'UNIFIED SOCIAL REACH',
          titleSuffix: 'Total community reach across all social channels',
          profileBtnText: 'View Institute Website',
          subtitle: currentPlatformData?.heroTagline || `Overview of all connected social accounts for ${instituteName || 'Educo'}, tracking aggregate growth and digital campaigns.`
        };
    }
  };

  const heroTheme = getHeroTheme(activeTab);

  // Build Report Data for any platform (individual or global)
  const buildReportData = (platformKey) => {
    const pData = socialData[platformKey] || DEFAULT_SOCIAL_DATA[platformKey] || {};
    const tabObj = tabConfigs.find(t => t.id === platformKey) || { label: platformKey };
    const platformLabel = tabObj.label === 'Global' ? 'Global Community (All Channels)' : tabObj.label;

    const title = `${platformLabel} Social Analytics & Performance Report`;
    const subtitle = `${instituteName || 'Educo Institute'} • Official Community Reach, Audience Growth & Engagement Audit (${period})`;
    const filename = `social-${platformKey}-report-${new Date().toISOString().slice(0, 10)}`;

    const summaryCards = [
      { label: 'Followers / Audience', value: formatK(pData.followers || 0) },
      { label: 'Weekly Reach', value: formatK(pData.weeklyReach || 0) },
      { label: 'Post Engagements', value: formatK(pData.postEngagements || 0) },
      { label: 'Page Impressions', value: formatK(pData.pageImpressions || 0) },
      { label: 'Page Visits', value: formatK(pData.pageVisits || 0) },
      { label: 'Fan Loyalty', value: `${pData.fanLoyaltyRate || 0}%` },
      { label: 'Health Score', value: `${pData.healthScore || 0}%` }
    ];

    const filterInfo = [
      { label: 'Social Channel', value: platformLabel },
      { label: 'Handle / Channel Name', value: pData.handle || '-' },
      { label: 'Audit Time Period', value: period },
      { label: 'Optimal Posting Frequency', value: `${pData.recommendedPostsWeek || '-'} posts/week` },
      { label: 'Response Target', value: pData.responseTimeGoal || '-' },
      { label: 'Report Generated Date', value: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) }
    ];

    let headers = [];
    let rows = [];

    if (platformKey === 'global') {
      headers = [
        'Channel / Network',
        'Official Account / Handle',
        'Audience / Followers',
        'Weekly Reach',
        'Engagements',
        'Impressions',
        'Visits',
        'Loyalty Rate',
        'Health Score'
      ];

      const specificChannels = ['facebook', 'instagram', 'tiktok', 'youtube', 'whatsapp'];
      rows = specificChannels.map(key => {
        const itemData = socialData[key] || DEFAULT_SOCIAL_DATA[key] || {};
        const itemTab = tabConfigs.find(t => t.id === key) || { label: key };
        return [
          itemTab.label,
          itemData.handle || '-',
          formatK(itemData.followers || 0),
          formatK(itemData.weeklyReach || 0),
          formatK(itemData.postEngagements || 0),
          formatK(itemData.pageImpressions || 0),
          formatK(itemData.pageVisits || 0),
          `${itemData.fanLoyaltyRate || 0}%`,
          `${itemData.healthScore || 0}%`
        ];
      });

      rows.push([
        'TOTAL (UNIFIED REACH)',
        pData.handle || 'All Connected Channels',
        formatK(pData.followers || 0),
        formatK(pData.weeklyReach || 0),
        formatK(pData.postEngagements || 0),
        formatK(pData.pageImpressions || 0),
        formatK(pData.pageVisits || 0),
        `${pData.fanLoyaltyRate || 0}%`,
        `${pData.healthScore || 0}%`
      ]);
    } else {
      headers = [
        'Date',
        'Day',
        'New Followers',
        'Reach',
        'Impressions',
        'Engagements',
        'Posts Count',
        'Peak Activity Hour',
        'Status'
      ];

      const dailyList = pData.dailyAnalytics || [];
      rows = dailyList.map(item => [
        item.date || '-',
        item.day || '-',
        item.newFollowers !== undefined ? item.newFollowers : 0,
        item.reach ? item.reach.toLocaleString() : '0',
        item.impressions ? item.impressions.toLocaleString() : '0',
        item.engagements ? item.engagements.toLocaleString() : '0',
        item.postsCount !== undefined ? item.postsCount : 0,
        item.peakHour || '-',
        item.status || 'Normal'
      ]);
    }

    return {
      title,
      subtitle,
      filename,
      summaryCards,
      filterInfo,
      headers,
      rows,
      orientation: 'landscape'
    };
  };

  // Handler to download a specific platform report
  const handleDownloadPlatformReport = (platformKey, format = 'pdf') => {
    const config = buildReportData(platformKey);
    const tabObj = tabConfigs.find(t => t.id === platformKey) || { label: platformKey };
    const platformLabel = tabObj.label === 'Global' ? 'Global Community' : tabObj.label;

    if (format === 'excel') {
      generateExcelReport(config);
      toastSuccess(`${platformLabel} Excel report downloaded!`);
    } else {
      generatePdfReport(config);
      toastSuccess(`${platformLabel} PDF report downloaded!`);
    }
  };

  // Handler to download all 5 platforms separately
  const handleDownloadAllSeparate = (format = 'pdf') => {
    const channels = ['facebook', 'instagram', 'tiktok', 'youtube', 'whatsapp'];
    channels.forEach((key, idx) => {
      setTimeout(() => {
        handleDownloadPlatformReport(key, format);
      }, idx * 600);
    });
    toastSuccess(`Generating separate reports for all 5 social platforms (${format.toUpperCase()})...`);
    setIsReportModalOpen(false);
  };

  // Growth Chart Calculations (Daily & Monthly)
  const dailyList = currentPlatformData?.dailyAnalytics || [];
  const maxDailyGain = Math.max(...dailyList.map((d) => d.newFollowers || 0), 1);
  const growthList = currentPlatformData?.followerGrowth || [];
  const maxFollowersInGrowth = Math.max(...growthList.map((g) => g.followers || 0), 1);

  return (
    <div className="admin-dashboard social-analytics-page-root">
      <Sidebar />
      <div className="admin-main-content">
        <Topbar userName="Educo Admin" showSearch={true} />
        <div className="admin-content social-analytics-container">
          
          {/* Top Page Header */}
          <div className="social-analytics-header">
            <div>
              <h1 className="social-page-title">Social Media Analytics</h1>
              <p className="social-page-subtitle">
                Real-time engagement, audience reach &amp; follower growth for {instituteName || 'Educo'} official channels
              </p>
            </div>

            <div className="social-header-controls">
              <select
                className="social-period-select"
                value={period}
                onChange={(e) => setPeriod(e.target.value)}
                aria-label="Time period selector"
              >
                <option value="Last 7 days">Last 7 days</option>
                <option value="Last 30 days">Last 30 days</option>
                <option value="Last 6 months">Last 6 months</option>
                <option value="Last 1 year">Last 1 year</option>
              </select>

              {/* Export Reports Button (Opens Centered Dialog - Zero UI Clash) */}
              <button
                type="button"
                className="social-action-btn btn-secondary"
                onClick={() => setIsReportModalOpen(true)}
                title="Download Social Media Reports Separately"
              >
                <DownloadIcon />
                <span>Export Reports</span>
              </button>

              <button
                type="button"
                className="social-action-btn btn-secondary"
                onClick={() => openEditModal(activeTab === 'global' ? 'facebook' : activeTab)}
              >
                <EditIcon />
                <span>Configure Account</span>
              </button>

              <button
                type="button"
                className="social-action-btn btn-refresh"
                onClick={() => fetchData(true)}
                disabled={refreshing}
                title="Refresh metrics"
              >
                <RefreshIcon spinning={refreshing} />
                <span>{refreshing ? 'Syncing...' : 'Sync Data'}</span>
              </button>
            </div>
          </div>

          {/* Platform Switcher Tabs */}
          <div className="social-platforms-bar">
            {tabConfigs.map((tab) => {
              const TabIcon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  className={`social-platform-tab ${isActive ? 'tab-active' : ''} tab-${tab.id}`}
                  onClick={() => setActiveTab(tab.id)}
                >
                  <span className="tab-icon-wrap">
                    <TabIcon />
                  </span>
                  <span className="tab-label">{tab.label}</span>
                  {tab.badge && (
                    <span className="tab-badge">{tab.badge}</span>
                  )}
                </button>
              );
            })}
          </div>

          {loading ? (
            <div className="social-loading-skeleton">
              <div className="skeleton-hero" />
              <div className="skeleton-kpis-grid">
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <div key={n} className="skeleton-kpi-card" />
                ))}
              </div>
            </div>
          ) : (
            <>
              {/* Featured Hero Banner Card */}
              <div className={`social-hero-card ${heroTheme.bgClass}`}>
                <div className="hero-content-wrap">
                  <div className="hero-icon-bubble">
                    {heroTheme.icon}
                  </div>
                  <div className="hero-text-details">
                    <span className="hero-category-tag" style={{ color: 'rgba(255, 255, 255, 0.9)' }}>
                      {heroTheme.category}
                    </span>
                    <h2 className="hero-title" style={{ color: '#ffffff' }}>
                      {formatK(currentPlatformData?.followers || 0)} {heroTheme.titleSuffix}
                    </h2>
                    <p className="hero-desc" style={{ color: 'rgba(255, 255, 255, 0.95)' }}>
                      {heroTheme.subtitle}
                    </p>
                    
                    <div className="hero-actions-row">
                      {currentPlatformData?.profileUrl && currentPlatformData?.profileUrl !== '#' ? (
                        <a
                          href={currentPlatformData.profileUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="hero-action-link"
                        >
                          <span>{heroTheme.profileBtnText}</span>
                          <ArrowRightIcon />
                        </a>
                      ) : (
                        <button
                          type="button"
                          className="hero-action-link"
                          onClick={() => openEditModal(activeTab === 'global' ? 'facebook' : activeTab)}
                        >
                          <span>Connect Live URL</span>
                          <ArrowRightIcon />
                        </button>
                      )}

                      <button
                        type="button"
                        className="hero-glass-btn"
                        onClick={() => openEditModal(activeTab === 'global' ? 'facebook' : activeTab)}
                      >
                        <EditIcon />
                        <span>Edit stats</span>
                      </button>

                      {/* Quick Download Buttons for the Active Social Channel */}
                      <button
                        type="button"
                        className="hero-glass-btn"
                        onClick={() => handleDownloadPlatformReport(activeTab, 'pdf')}
                        title={`Download ${tabConfigs.find(t => t.id === activeTab)?.label || 'Active'} PDF Report`}
                      >
                        <FilePdfIcon />
                        <span>Download PDF</span>
                      </button>

                      <button
                        type="button"
                        className="hero-glass-btn"
                        onClick={() => handleDownloadPlatformReport(activeTab, 'excel')}
                        title={`Download ${tabConfigs.find(t => t.id === activeTab)?.label || 'Active'} Excel Report`}
                      >
                        <ExcelFileIcon />
                        <span>Download Excel</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Row 1: Six Key Metric Cards */}
              <div className="social-metrics-grid">
                {/* 1. Page Followers */}
                <div className="social-metric-card">
                  <span className="metric-header-label">
                    {activeTab === 'youtube' ? 'SUBSCRIBERS' : activeTab === 'whatsapp' ? 'CHANNEL MEMBERS' : activeTab === 'global' ? 'TOTAL AUDIENCE' : 'PAGE FOLLOWERS'}
                  </span>
                  <div className="metric-main-val">
                    {formatK(currentPlatformData?.followers || 0)}
                  </div>
                  <div className="metric-footer-note">
                    {Number(currentPlatformData?.followers) > 0 ? (
                      <>
                        <span className="metric-live-dot" />
                        <span>Live from {activeTab === 'facebook' || activeTab === 'instagram' ? 'Meta API' : activeTab === 'whatsapp' ? 'WhatsApp Channel' : activeTab === 'global' ? 'All Connected Channels' : 'Channel API'}</span>
                      </>
                    ) : (
                      <span>Not connected</span>
                    )}
                  </div>
                </div>

                {/* 2. Weekly Reach */}
                <div className="social-metric-card">
                  <span className="metric-header-label">WEEKLY REACH</span>
                  <div className="metric-main-val">
                    {formatK(currentPlatformData?.weeklyReach || 0)}
                  </div>
                  <div className="metric-footer-note">
                    {Number(currentPlatformData?.weeklyReach) > 0 ? (
                      <>
                        <span className="metric-trend-up">Active</span>
                        <span>Estimated unique reach</span>
                      </>
                    ) : (
                      <span>No reach data</span>
                    )}
                  </div>
                </div>

                {/* 3. Post Engagements */}
                <div className="social-metric-card">
                  <span className="metric-header-label">POST ENGAGEMENTS</span>
                  <div className="metric-main-val">
                    {formatK(currentPlatformData?.postEngagements || 0)}
                  </div>
                  <div className="metric-footer-note">
                    <span>Likes, comments &amp; shares</span>
                  </div>
                </div>

                {/* 4. Page Impressions */}
                <div className="social-metric-card">
                  <span className="metric-header-label">PAGE IMPRESSIONS</span>
                  <div className="metric-main-val">
                    {formatK(currentPlatformData?.pageImpressions || 0)}
                  </div>
                  <div className="metric-footer-note">
                    <span>Times content was seen</span>
                  </div>
                </div>

                {/* 5. Page Visits */}
                <div className="social-metric-card">
                  <span className="metric-header-label">PAGE VISITS</span>
                  <div className="metric-main-val">
                    {formatK(currentPlatformData?.pageVisits || 0)}
                  </div>
                  <div className="metric-footer-note">
                    <span>Profile clicks &amp; views</span>
                  </div>
                </div>

                {/* 6. Fan Loyalty */}
                <div className="social-metric-card">
                  <span className="metric-header-label">FAN LOYALTY</span>
                  <div className="metric-main-val">
                    {currentPlatformData?.fanLoyaltyRate || 0}%
                  </div>
                  <div className="metric-footer-note">
                    {Number(currentPlatformData?.fanLoyaltyRate) > 0 ? (
                      <>
                        <span className="metric-highlight-badge">{currentPlatformData.fanLoyaltyRate >= 70 ? 'High' : 'Active'}</span>
                        <span>Returning visitors</span>
                      </>
                    ) : (
                      <span>No activity data</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Row 2: Performance Goals (3 cards) */}
              <div className="social-goals-grid">
                <div className="social-goal-card">
                  <div className="goal-label-row">
                    <span className="goal-title">PAGE HEALTH SCORE</span>
                    <span className="goal-score-tag">{currentPlatformData?.healthScore || 0} / 100</span>
                  </div>
                  <div className="goal-progress-bar">
                    <div
                      className="goal-progress-fill fill-health"
                      style={{ width: `${Math.min(100, Math.max(0, currentPlatformData?.healthScore || 0))}%` }}
                    />
                  </div>
                  <p className="goal-footnote">
                    {currentPlatformData?.healthScore > 0 ? 'Strong follower base & healthy engagement ratio' : 'Configure accounts to calculate health score'}
                  </p>
                </div>

                <div className="social-goal-card">
                  <div className="goal-label-row">
                    <span className="goal-title">RECOMMENDED POSTS/WEEK</span>
                    <span className="goal-val-highlight">{currentPlatformData?.recommendedPostsWeek || '-'}</span>
                  </div>
                  <div className="goal-progress-bar">
                    <div className="goal-progress-fill fill-cadence" style={{ width: currentPlatformData?.recommendedPostsWeek && currentPlatformData.recommendedPostsWeek !== '-' ? '85%' : '0%' }} />
                  </div>
                  <p className="goal-footnote">Optimal posting cadence to maximize algorithmic reach</p>
                </div>

                <div className="social-goal-card">
                  <div className="goal-label-row">
                    <span className="goal-title">RESPONSE TIME GOAL</span>
                    <span className="goal-val-highlight highlight-speed">{currentPlatformData?.responseTimeGoal || '-'}</span>
                  </div>
                  <div className="goal-progress-bar">
                    <div className="goal-progress-fill fill-response" style={{ width: currentPlatformData?.responseTimeGoal && currentPlatformData.responseTimeGoal !== '-' ? '90%' : '0%' }} />
                  </div>
                  <p className="goal-footnote">Target reply speed for student enquiries &amp; messenger chats</p>
                </div>
              </div>

              {/* Row 3: Follower Growth & Content Type Performance */}
              <div className="social-charts-grid">
                {/* Follower Growth Chart */}
                <div className="dashboard-panel social-growth-panel">
                  <div className="panel-header">
                    <div>
                      <h3 className="panel-title">
                        {chartGranularity === 'daily' ? 'Daily Audience Growth' : 'Monthly Follower Growth'}
                      </h3>
                      <p className="panel-subtitle">
                        {chartGranularity === 'daily'
                          ? 'Day-by-day new audience joins & daily reach'
                          : 'Audience expansion trend over the last 6 months'}
                      </p>
                    </div>

                    <div className="chart-granularity-toggle">
                      <button
                        type="button"
                        className={`granularity-pill ${chartGranularity === 'daily' ? 'pill-active' : ''}`}
                        onClick={() => setChartGranularity('daily')}
                      >
                        Daily (7 Days)
                      </button>
                      <button
                        type="button"
                        className={`granularity-pill ${chartGranularity === 'monthly' ? 'pill-active' : ''}`}
                        onClick={() => setChartGranularity('monthly')}
                      >
                        Monthly (6 Mos)
                      </button>
                    </div>
                  </div>

                  <div className="growth-chart-container">
                    {(chartGranularity === 'daily' ? dailyList : growthList).length > 0 ? (
                      <div className="growth-bars-row">
                        {chartGranularity === 'daily' ? (
                          dailyList.map((item, idx) => {
                            const pct = Math.max(10, Math.min(100, Math.round((item.newFollowers / maxDailyGain) * 100)));
                            const isHovered = hoveredGrowthMonth === item.date;
                            return (
                              <div
                                key={item.date || idx}
                                className={`growth-col-group ${isHovered ? 'growth-col-hovered' : ''}`}
                                onMouseEnter={() => setHoveredGrowthMonth(item.date)}
                                onMouseLeave={() => setHoveredGrowthMonth(null)}
                              >
                                <div className="growth-bar-track">
                                  {isHovered && (
                                    <div className="growth-tooltip">
                                      <strong>+{item.newFollowers} {activeTab === 'whatsapp' ? 'Members' : 'Followers'}</strong>
                                      <span>Reach: {formatK(item.reach)}</span>
                                      <span>Engagements: {item.engagements}</span>
                                      <span>Peak: {item.peakHour}</span>
                                    </div>
                                  )}
                                  <div
                                    className="growth-bar-fill fill-daily"
                                    style={{ height: `${pct}%` }}
                                  />
                                </div>
                                <span className="growth-month-label">{item.day?.split(' ')[0]} {item.date?.split(' ')[1]}</span>
                              </div>
                            );
                          })
                        ) : (
                          growthList.map((item, idx) => {
                            const pct = Math.max(8, Math.min(100, Math.round((item.followers / maxFollowersInGrowth) * 100)));
                            const isHovered = hoveredGrowthMonth === item.month;
                            return (
                              <div
                                key={item.month || idx}
                                className={`growth-col-group ${isHovered ? 'growth-col-hovered' : ''}`}
                                onMouseEnter={() => setHoveredGrowthMonth(item.month)}
                                onMouseLeave={() => setHoveredGrowthMonth(null)}
                              >
                                <div className="growth-bar-track">
                                  {isHovered && (
                                    <div className="growth-tooltip">
                                      <strong>{formatK(item.followers)}</strong>
                                      <span>Reach: {formatK(item.reach)}</span>
                                    </div>
                                  )}
                                  <div
                                    className="growth-bar-fill"
                                    style={{ height: `${pct}%` }}
                                  />
                                </div>
                                <span className="growth-month-label">{item.month}</span>
                              </div>
                            );
                          })
                        )}
                      </div>
                    ) : (
                      <div className="social-empty-chart-state">
                        <p>No audience growth data recorded yet.</p>
                        <span>Connect your live account or enter metrics via &quot;Configure Account&quot;</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Content Type Performance */}
                <div className="dashboard-panel social-content-panel">
                  <div className="panel-header">
                    <div>
                      <h3 className="panel-title">Content Type Performance</h3>
                      <p className="panel-subtitle">What format performs best on this channel</p>
                    </div>
                  </div>

                  <div className="content-breakdown-list">
                    {(currentPlatformData?.contentTypePerformance || []).length > 0 ? (
                      (currentPlatformData.contentTypePerformance).map((ct, idx) => (
                        <div key={ct.typeName || idx} className="content-type-item">
                          <div className="content-type-header">
                            <span className="content-type-name">{ct.typeName}</span>
                            <span className="content-type-metrics">
                              <strong>{ct.engagement}%</strong> eng • {formatK(ct.reach)} reach
                            </span>
                          </div>
                          <div className="content-type-track">
                            <div
                              className="content-type-fill"
                              style={{ width: `${ct.share || 25}%` }}
                            />
                          </div>
                          <div className="content-type-subinfo">
                            <span>{ct.share}% of total content output</span>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="social-empty-chart-state">
                        <p>No content distribution data available.</p>
                        <span>Metrics will populate as posts and media campaigns are recorded.</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Row 3.5: Daily Performance & Activity Breakdown Table */}
              <div className="dashboard-panel social-daily-panel">
                <div className="panel-header">
                  <div>
                    <h3 className="panel-title">Daily Activity &amp; Growth Analysis</h3>
                    <p className="panel-subtitle">Day-by-day new audience acquisition, unique reach, impressions, post volume &amp; peak active hours</p>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
                    {(currentPlatformData?.dailyAnalytics || []).length > 0 && (
                      <div className="daily-today-chip">
                        <span className="live-pulse-dot" />
                        <span>Today&apos;s Gain: <strong>+{currentPlatformData.dailyAnalytics[currentPlatformData.dailyAnalytics.length - 1]?.newFollowers || 0}</strong> • Peak: <strong>{currentPlatformData.dailyAnalytics[currentPlatformData.dailyAnalytics.length - 1]?.peakHour || '-'}</strong></span>
                      </div>
                    )}
                    <div style={{ display: 'flex', gap: '0.35rem' }}>
                      <button
                        type="button"
                        className="social-table-export-btn"
                        onClick={() => handleDownloadPlatformReport(activeTab, 'pdf')}
                        title={`Download ${tabConfigs.find(t => t.id === activeTab)?.label} PDF Report`}
                      >
                        <FilePdfIcon />
                        <span>PDF</span>
                      </button>
                      <button
                        type="button"
                        className="social-table-export-btn"
                        onClick={() => handleDownloadPlatformReport(activeTab, 'excel')}
                        title={`Download ${tabConfigs.find(t => t.id === activeTab)?.label} Excel Report`}
                      >
                        <ExcelFileIcon />
                        <span>Excel</span>
                      </button>
                    </div>
                  </div>
                </div>

                <div className="social-table-responsive">
                  <table className="social-posts-table social-daily-table">
                    <thead>
                      <tr>
                        <th>DATE &amp; DAY</th>
                        <th>NEW {activeTab === 'whatsapp' ? 'MEMBERS' : activeTab === 'youtube' ? 'SUBSCRIBERS' : 'FOLLOWERS'}</th>
                        <th>DAILY REACH</th>
                        <th>IMPRESSIONS</th>
                        <th>ENGAGEMENTS</th>
                        <th>OUTPUT (POSTS)</th>
                        <th>PEAK ACTIVE TIME</th>
                        <th>ACTIVITY STATUS</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(currentPlatformData?.dailyAnalytics || []).length > 0 ? (
                        currentPlatformData.dailyAnalytics.slice().reverse().map((d, idx) => (
                          <tr key={idx}>
                            <td className="daily-date-col">
                              <span className="daily-bullet" />
                              <strong>{d.date}</strong> <span className="day-name-tag">({d.day})</span>
                            </td>
                            <td>
                              <span className="daily-gain-badge">+{d.newFollowers}</span>
                            </td>
                            <td><strong>{formatK(d.reach)}</strong></td>
                            <td>{formatK(d.impressions)}</td>
                            <td><strong>{d.engagements?.toLocaleString() || 0}</strong></td>
                            <td>{d.postsCount} {activeTab === 'whatsapp' ? 'notices' : 'posts'}</td>
                            <td>
                              <span className="peak-hour-badge">{d.peakHour}</span>
                            </td>
                            <td>
                              <span className={`status-badge status-${(d.status || 'steady').toLowerCase().replace(/[^a-z]/g, '')}`}>{d.status}</span>
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan="8" style={{ textAlign: 'center', padding: '2.5rem 1rem', color: 'var(--text-muted, #64748b)' }}>
                            No daily activity logged. Click &quot;Configure Account&quot; to set up channel statistics.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Row 4: Recent Posts & Campaign Performance */}
              <div className="dashboard-panel social-posts-panel">
                <div className="panel-header">
                  <div>
                    <h3 className="panel-title">Recent Campaigns &amp; Top Posts</h3>
                    <p className="panel-subtitle">Performance breakdown of recent social media publications</p>
                  </div>
                </div>

                <div className="social-table-responsive">
                  <table className="social-posts-table">
                    <thead>
                      <tr>
                        <th>POST / CAMPAIGN TITLE</th>
                        <th>DATE</th>
                        <th>EST. REACH</th>
                        <th>ENGAGEMENT RATE</th>
                        <th>LIKES</th>
                        <th>COMMENTS</th>
                        <th>SHARES</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(currentPlatformData?.recentPosts || []).length > 0 ? (
                        currentPlatformData.recentPosts.map((post, idx) => (
                          <tr key={idx}>
                            <td className="post-title-col">
                              <span className="post-bullet" />
                              <span className="post-title-text">{post.title}</span>
                            </td>
                            <td className="post-date-col">{post.date}</td>
                            <td><strong>{formatK(post.reach)}</strong></td>
                            <td>
                              <span className="engagement-badge">
                                {post.engagementRate}%
                              </span>
                            </td>
                            <td>{post.likes?.toLocaleString() || 0}</td>
                            <td>{post.comments?.toLocaleString() || 0}</td>
                            <td>{post.shares?.toLocaleString() || 0}</td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan="7" style={{ textAlign: 'center', padding: '2.5rem 1rem', color: 'var(--text-muted, #64748b)' }}>
                            No recent publications or campaigns tracked yet.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}

          {/* Edit / Configure Modal */}
          {isEditModalOpen && (
            <div className="social-modal-overlay" onClick={() => setIsEditModalOpen(false)}>
              <div className="social-modal-box" onClick={(e) => e.stopPropagation()}>
                <div className="modal-header">
                  <h3>Configure {editingPlatform.toUpperCase()} Metrics &amp; Account</h3>
                  <button
                    type="button"
                    className="modal-close-btn"
                    onClick={() => setIsEditModalOpen(false)}
                  >
                    ×
                  </button>
                </div>

                <form onSubmit={handleSaveEdit} className="social-edit-form">
                  <div className="form-group-row">
                    <div className="form-group">
                      <label>Platform Handle / Account Name</label>
                      <input
                        type="text"
                        value={editFormData.handle || ''}
                        onChange={(e) => setEditFormData({ ...editFormData, handle: e.target.value })}
                        placeholder="e.g. @educo_institute"
                      />
                    </div>
                    <div className="form-group">
                      <label>Live Profile URL</label>
                      <input
                        type="url"
                        value={editFormData.profileUrl || ''}
                        onChange={(e) => setEditFormData({ ...editFormData, profileUrl: e.target.value })}
                        placeholder="https://facebook.com/your-institute"
                      />
                    </div>
                  </div>

                  <div className="form-group">
                    <label>Hero Description / Purpose Tagline</label>
                    <textarea
                      rows={2}
                      value={editFormData.heroTagline || ''}
                      onChange={(e) => setEditFormData({ ...editFormData, heroTagline: e.target.value })}
                      placeholder="Short summary of what this channel is used for..."
                    />
                  </div>

                  <div className="form-grid-three">
                    <div className="form-group">
                      <label>Followers / Subscribers</label>
                      <input
                        type="number"
                        value={editFormData.followers || 0}
                        onChange={(e) => setEditFormData({ ...editFormData, followers: e.target.value })}
                      />
                    </div>
                    <div className="form-group">
                      <label>Weekly Reach</label>
                      <input
                        type="number"
                        value={editFormData.weeklyReach || 0}
                        onChange={(e) => setEditFormData({ ...editFormData, weeklyReach: e.target.value })}
                      />
                    </div>
                    <div className="form-group">
                      <label>Post Engagements</label>
                      <input
                        type="number"
                        value={editFormData.postEngagements || 0}
                        onChange={(e) => setEditFormData({ ...editFormData, postEngagements: e.target.value })}
                      />
                    </div>
                  </div>

                  <div className="form-grid-three">
                    <div className="form-group">
                      <label>Page Impressions</label>
                      <input
                        type="number"
                        value={editFormData.pageImpressions || 0}
                        onChange={(e) => setEditFormData({ ...editFormData, pageImpressions: e.target.value })}
                      />
                    </div>
                    <div className="form-group">
                      <label>Page Visits</label>
                      <input
                        type="number"
                        value={editFormData.pageVisits || 0}
                        onChange={(e) => setEditFormData({ ...editFormData, pageVisits: e.target.value })}
                      />
                    </div>
                    <div className="form-group">
                      <label>Fan Loyalty Rate (%)</label>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        value={editFormData.fanLoyaltyRate ?? 0}
                        onChange={(e) => setEditFormData({ ...editFormData, fanLoyaltyRate: e.target.value })}
                      />
                    </div>
                  </div>

                  <div className="form-grid-two">
                    <div className="form-group">
                      <label>Health Score (0-100)</label>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        value={editFormData.healthScore ?? 0}
                        onChange={(e) => setEditFormData({ ...editFormData, healthScore: e.target.value })}
                      />
                    </div>
                  </div>

                  <div className="modal-actions-row">
                    <button
                      type="button"
                      className="btn-cancel"
                      onClick={() => setIsEditModalOpen(false)}
                      disabled={savingEdit}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="btn-save"
                      disabled={savingEdit}
                    >
                      {savingEdit ? 'Saving...' : 'Save & Update Metrics'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* Export Reports Modal - Zero UI Clash Dialog */}
          {isReportModalOpen && (
            <div className="social-modal-overlay" onClick={() => setIsReportModalOpen(false)}>
              <div
                className="social-modal-box social-report-modal"
                onClick={(e) => e.stopPropagation()}
                role="dialog"
                aria-modal="true"
                aria-labelledby="report-modal-title"
              >
                <div className="modal-header">
                  <div className="social-report-modal-title-wrap">
                    <div className="social-report-modal-icon-badge">
                      <DownloadIcon />
                    </div>
                    <div>
                      <h3 id="report-modal-title">Export Social Media Reports</h3>
                      <p className="social-report-modal-subtitle">
                        Download comprehensive performance audits separately by channel or as a complete bundle ({period})
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="modal-close-btn"
                    onClick={() => setIsReportModalOpen(false)}
                    aria-label="Close export dialog"
                  >
                    ×
                  </button>
                </div>

                <div className="social-report-modal-body">
                  {/* Active Platform Quick Download Card */}
                  <div className="social-report-modal-active-card">
                    <div className="social-report-modal-active-info">
                      <div className="active-view-badge">Current Active Channel</div>
                      <h4 className="active-view-title">
                        {tabConfigs.find((t) => t.id === activeTab)?.label} Analytics Report
                      </h4>
                      <p className="active-view-desc">
                        Full engagement audit, reach, follower growth, and activity logs for {period}.
                      </p>
                    </div>
                    <div className="social-report-modal-active-actions">
                      <button
                        type="button"
                        className="social-report-modal-btn btn-pdf"
                        onClick={() => {
                          handleDownloadPlatformReport(activeTab, 'pdf');
                          setIsReportModalOpen(false);
                        }}
                      >
                        <FilePdfIcon />
                        <span>Download PDF</span>
                      </button>
                      <button
                        type="button"
                        className="social-report-modal-btn btn-excel"
                        onClick={() => {
                          handleDownloadPlatformReport(activeTab, 'excel');
                          setIsReportModalOpen(false);
                        }}
                      >
                        <ExcelFileIcon />
                        <span>Download Excel</span>
                      </button>
                    </div>
                  </div>

                  {/* Section Title */}
                  <div className="social-report-modal-section-title">
                    <h4>Download Platform Reports Separately</h4>
                    <span>Select any channel to download its dedicated report</span>
                  </div>

                  {/* 2-Column Responsive Channel Cards Grid */}
                  <div className="social-report-channels-grid">
                    {tabConfigs.map((tab) => {
                      const TabIcon = tab.icon;
                      const isCurrent = activeTab === tab.id;
                      const platformData = socialData[tab.id] || DEFAULT_SOCIAL_DATA[tab.id] || {};

                      return (
                        <div
                          key={tab.id}
                          className={`social-report-channel-card ${isCurrent ? 'is-active-card' : ''}`}
                        >
                          <div className="social-report-card-header">
                            <div className="social-report-card-brand">
                              <span className="social-report-brand-icon">
                                <TabIcon />
                              </span>
                              <div>
                                <span className="social-report-brand-name">
                                  {tab.label}
                                  {isCurrent && <span className="social-active-tag">Active</span>}
                                </span>
                                <span className="social-report-brand-handle">
                                  {platformData.handle || (tab.id === 'global' ? 'All Channels Combined' : 'Not configured')}
                                </span>
                              </div>
                            </div>
                            {tab.badge && (
                              <span className="social-report-card-badge">{tab.badge}</span>
                            )}
                          </div>

                          <div className="social-report-card-btn-row">
                            <button
                              type="button"
                              className="social-report-card-download-btn btn-pdf"
                              onClick={() => {
                                handleDownloadPlatformReport(tab.id, 'pdf');
                                setIsReportModalOpen(false);
                              }}
                              title={`Download ${tab.label} PDF Report`}
                            >
                              <FilePdfIcon />
                              <span>PDF</span>
                            </button>
                            <button
                              type="button"
                              className="social-report-card-download-btn btn-excel"
                              onClick={() => {
                                handleDownloadPlatformReport(tab.id, 'excel');
                                setIsReportModalOpen(false);
                              }}
                              title={`Download ${tab.label} Excel Report`}
                            >
                              <ExcelFileIcon />
                              <span>Excel</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Batch Export Card */}
                  <div className="social-report-modal-batch-box">
                    <div className="social-report-batch-details">
                      <div className="batch-icon-badge">📦</div>
                      <div>
                        <h5>Download All 5 Platforms in One Click</h5>
                        <p>Downloads separate audit reports for Facebook, Instagram, TikTok, YouTube &amp; WhatsApp.</p>
                      </div>
                    </div>
                    <div className="social-report-batch-actions">
                      <button
                        type="button"
                        className="social-report-batch-btn-large btn-pdf"
                        onClick={() => {
                          handleDownloadAllSeparate('pdf');
                          setIsReportModalOpen(false);
                        }}
                      >
                        <FilePdfIcon />
                        <span>All 5 PDFs</span>
                      </button>
                      <button
                        type="button"
                        className="social-report-batch-btn-large btn-excel"
                        onClick={() => {
                          handleDownloadAllSeparate('excel');
                          setIsReportModalOpen(false);
                        }}
                      >
                        <ExcelFileIcon />
                        <span>All 5 Excels</span>
                      </button>
                    </div>
                  </div>
                </div>

                <div className="modal-actions-row">
                  <button
                    type="button"
                    className="btn-cancel"
                    onClick={() => setIsReportModalOpen(false)}
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
};

export default SocialAnalyticsPage;
