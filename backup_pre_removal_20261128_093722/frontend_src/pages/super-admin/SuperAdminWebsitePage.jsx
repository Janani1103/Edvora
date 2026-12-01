import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import {
  Globe,
  Layout,
  BookOpen,
  Newspaper,
  Image,
  PhoneCall,
  Search,
  Save,
  CheckCircle2,
  ExternalLink,
  Plus
} from 'lucide-react';

const SuperAdminWebsitePage = () => {
  const location = useLocation();
  const searchParams = new URLSearchParams(location.search);
  const initialTab = searchParams.get('tab') || 'website-settings';

  const [activeTab, setActiveTab] = useState(initialTab);
  const [toast, setToast] = useState('');

  useEffect(() => {
    const tabFromUrl = searchParams.get('tab');
    if (tabFromUrl) setActiveTab(tabFromUrl);
  }, [location.search]);

  // Sub-tab 15.1 Website Settings
  const [websiteConfig, setWebsiteConfig] = useState({
    siteName: 'EDVORA Higher Educational Institute',
    siteUrl: 'https://edvora.lk',
    contactEmail: 'contact@edvora.lk',
    contactPhone: '+94 11 234 5678',
    address: 'No 45, Reid Avenue, Colombo 07, Sri Lanka',
    heroHeadline: 'Unlock Academic Excellence with Top-Tier Faculty',
    heroSubhead: 'Sri Lanka’s most trusted hybrid LMS & physical tuition institute with 96.4% student success rate.',
    primaryCta: 'Explore Courses & Admissions',
    seoMetaTitle: 'EDVORA Institute - Premier Advanced Level & Ordinary Level Coaching',
    seoKeywords: 'Edvora, tuition institute, A/L combined maths, physics, chemistry, ordinary level, colombo'
  });

  const showNotification = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  const handleSave = (e) => {
    e.preventDefault();
    showNotification('Website CMS settings published successfully.');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', fontFamily: 'Inter, sans-serif' }}>
      {/* Header */}
      <div style={{
        background: '#FFFFFF',
        border: '1px solid #E2E8F0',
        borderRadius: '12px',
        padding: '1.5rem 1.75rem',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '1rem'
      }}>
        <div>
          <span style={{
            fontSize: '0.72rem',
            fontWeight: 800,
            textTransform: 'uppercase',
            letterSpacing: '0.06em',
            color: '#3730A3',
            background: '#EEF2FF',
            padding: '0.2rem 0.6rem',
            borderRadius: '999px',
            border: '1px solid #C7D2FE'
          }}>
            Parent Tab 15
          </span>
          <h1 style={{ fontSize: '1.6rem', fontWeight: 800, color: '#3730A3', margin: '0.35rem 0 0.2rem 0' }}>
            15. Website & Public Portal Management (CMS)
          </h1>
          <p style={{ margin: 0, fontSize: '0.86rem', color: '#475569' }}>
            Control public landing page content, course catalogs, news, gallery images, student inquiries, and SEO metadata.
          </p>
        </div>

        <button
          onClick={handleSave}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.5rem',
            background: '#3730A3',
            color: '#FFFFFF',
            border: 'none',
            borderRadius: '8px',
            padding: '0.6rem 1.2rem',
            fontSize: '0.84rem',
            fontWeight: 700,
            cursor: 'pointer',
            boxShadow: '0 2px 8px rgba(55, 48, 163, 0.25)'
          }}
        >
          <Save size={15} /> Save & Publish Live
        </button>
      </div>

      {toast && (
        <div style={{ background: '#ECFDF5', border: '1px solid #A7F3D0', color: '#065F46', padding: '0.85rem 1.25rem', borderRadius: '8px', fontSize: '0.86rem', fontWeight: 600 }}>
          {toast}
        </div>
      )}

      {/* Sub-tabs Navigation */}
      <div style={{
        display: 'flex',
        gap: '0.4rem',
        background: '#FFFFFF',
        border: '1px solid #E2E8F0',
        borderRadius: '12px',
        padding: '0.4rem',
        overflowX: 'auto'
      }}>
        {[
          { id: 'website-settings', label: '15.1 Website Settings', icon: Globe },
          { id: 'homepage', label: '15.2 Homepage CMS', icon: Layout },
          { id: 'publishing', label: '15.3 Course Publishing', icon: BookOpen },
          { id: 'news-events', label: '15.4 News & Events', icon: Newspaper },
          { id: 'gallery', label: '15.5 Gallery Management', icon: Image },
          { id: 'contact', label: '15.6 Contact & Form Inbox', icon: PhoneCall },
          { id: 'seo', label: '15.7 SEO & Meta Tags', icon: Search }
        ].map((t) => {
          const Icon = t.icon;
          const isActive = activeTab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.5rem',
                padding: '0.6rem 1rem',
                borderRadius: '8px',
                border: 'none',
                background: isActive ? '#3730A3' : 'transparent',
                color: isActive ? '#FFFFFF' : '#64748B',
                fontSize: '0.84rem',
                fontWeight: 600,
                cursor: 'pointer',
                whiteSpace: 'nowrap'
              }}
            >
              <Icon size={15} />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* 15.1 Website Settings */}
      {activeTab === 'website-settings' && (
        <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '1.75rem' }}>
          <h3 style={{ fontSize: '1.15rem', fontWeight: 700, color: '#3730A3', margin: '0 0 1.25rem 0' }}>Public Website Brand Configuration</h3>
          <form onSubmit={handleSave} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.25rem' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#475569', marginBottom: '0.3rem' }}>Site Name</label>
              <input type="text" value={websiteConfig.siteName} onChange={(e) => setWebsiteConfig({ ...websiteConfig, siteName: e.target.value })} style={{ width: '100%', padding: '0.55rem 0.8rem', border: '1px solid #CBD5E1', borderRadius: '6px', boxSizing: 'border-box' }} />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#475569', marginBottom: '0.3rem' }}>Public URL</label>
              <input type="text" value={websiteConfig.siteUrl} onChange={(e) => setWebsiteConfig({ ...websiteConfig, siteUrl: e.target.value })} style={{ width: '100%', padding: '0.55rem 0.8rem', border: '1px solid #CBD5E1', borderRadius: '6px', boxSizing: 'border-box' }} />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#475569', marginBottom: '0.3rem' }}>Contact Email</label>
              <input type="email" value={websiteConfig.contactEmail} onChange={(e) => setWebsiteConfig({ ...websiteConfig, contactEmail: e.target.value })} style={{ width: '100%', padding: '0.55rem 0.8rem', border: '1px solid #CBD5E1', borderRadius: '6px', boxSizing: 'border-box' }} />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#475569', marginBottom: '0.3rem' }}>Contact Phone</label>
              <input type="text" value={websiteConfig.contactPhone} onChange={(e) => setWebsiteConfig({ ...websiteConfig, contactPhone: e.target.value })} style={{ width: '100%', padding: '0.55rem 0.8rem', border: '1px solid #CBD5E1', borderRadius: '6px', boxSizing: 'border-box' }} />
            </div>

            <div style={{ gridColumn: '1 / -1' }}>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#475569', marginBottom: '0.3rem' }}>Campus Address</label>
              <input type="text" value={websiteConfig.address} onChange={(e) => setWebsiteConfig({ ...websiteConfig, address: e.target.value })} style={{ width: '100%', padding: '0.55rem 0.8rem', border: '1px solid #CBD5E1', borderRadius: '6px', boxSizing: 'border-box' }} />
            </div>
          </form>
        </div>
      )}

      {/* 15.2 Homepage CMS */}
      {activeTab === 'homepage' && (
        <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '1.75rem' }}>
          <h3 style={{ fontSize: '1.15rem', fontWeight: 700, color: '#3730A3', margin: '0 0 1.25rem 0' }}>Landing Page Hero & Content Sections</h3>
          <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#475569', marginBottom: '0.3rem' }}>Main Hero Heading</label>
              <input type="text" value={websiteConfig.heroHeadline} onChange={(e) => setWebsiteConfig({ ...websiteConfig, heroHeadline: e.target.value })} style={{ width: '100%', padding: '0.55rem 0.8rem', border: '1px solid #CBD5E1', borderRadius: '6px', boxSizing: 'border-box' }} />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#475569', marginBottom: '0.3rem' }}>Hero Sub-headline / Pitch</label>
              <textarea rows={2} value={websiteConfig.heroSubhead} onChange={(e) => setWebsiteConfig({ ...websiteConfig, heroSubhead: e.target.value })} style={{ width: '100%', padding: '0.55rem 0.8rem', border: '1px solid #CBD5E1', borderRadius: '6px', boxSizing: 'border-box' }} />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.25rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#475569', marginBottom: '0.3rem' }}>Primary CTA Button Text</label>
                <input type="text" value={websiteConfig.primaryCta} onChange={(e) => setWebsiteConfig({ ...websiteConfig, primaryCta: e.target.value })} style={{ width: '100%', padding: '0.55rem 0.8rem', border: '1px solid #CBD5E1', borderRadius: '6px', boxSizing: 'border-box' }} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#475569', marginBottom: '0.3rem' }}>Featured Course Section</label>
                <select style={{ width: '100%', padding: '0.55rem 0.8rem', border: '1px solid #CBD5E1', borderRadius: '6px', boxSizing: 'border-box' }}>
                  <option>Show Top 6 Enrolled Subjects</option>
                  <option>Show All Active Batches</option>
                  <option>Show Special Revision Seminars</option>
                </select>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* 15.7 SEO Settings */}
      {activeTab === 'seo' && (
        <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '1.75rem' }}>
          <h3 style={{ fontSize: '1.15rem', fontWeight: 700, color: '#3730A3', margin: '0 0 1.25rem 0' }}>Search Engine Optimization (SEO) Metadata</h3>
          <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#475569', marginBottom: '0.3rem' }}>Meta Title</label>
              <input type="text" value={websiteConfig.seoMetaTitle} onChange={(e) => setWebsiteConfig({ ...websiteConfig, seoMetaTitle: e.target.value })} style={{ width: '100%', padding: '0.55rem 0.8rem', border: '1px solid #CBD5E1', borderRadius: '6px', boxSizing: 'border-box' }} />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#475569', marginBottom: '0.3rem' }}>Meta Keywords (Comma separated)</label>
              <input type="text" value={websiteConfig.seoKeywords} onChange={(e) => setWebsiteConfig({ ...websiteConfig, seoKeywords: e.target.value })} style={{ width: '100%', padding: '0.55rem 0.8rem', border: '1px solid #CBD5E1', borderRadius: '6px', boxSizing: 'border-box' }} />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#475569', marginBottom: '0.3rem' }}>Robots.txt & Sitemap Status</label>
              <div style={{ background: '#F8FAFC', padding: '0.75rem', borderRadius: '6px', border: '1px solid #E2E8F0', fontSize: '0.8rem', color: '#059669', fontWeight: 600 }}>
                ✓ sitemap.xml automatically generated at https://edvora.lk/sitemap.xml (All courses indexed)
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default SuperAdminWebsitePage;
