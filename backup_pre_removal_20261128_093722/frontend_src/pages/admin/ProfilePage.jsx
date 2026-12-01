import React, { useState, useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import Sidebar from '../../components/admin/Sidebar';
import Topbar from '../../components/admin/Topbar';
import API_CONFIG from '../../config/api';
import { useNotification } from '../../context/NotificationContext';
import { useSettings } from '../../context/SettingsContext';
import { getImageUrl } from '../../utils/imageUtils';
import {
  AVAILABLE_FONTS,
  THEME_PRESETS,
  DEFAULT_THEME_CONFIG,
  applyThemeConfig
} from '../../utils/themeManager';
import './ProfilePage.css';

const ProfilePage = () => {
  const { showSuccess, showError } = useNotification();
  const {
    instituteName,
    logoUrl,
    landingPageConfig,
    themeConfig,
    setInstituteNameLocal,
    setInstituteLogoLocal,
    setLandingPageConfigLocal,
    setThemeConfigLocal,
    refreshSettings
  } = useSettings();
  const location = useLocation();

  const token = localStorage.getItem('adminToken');
  const userType = localStorage.getItem('userType');
  const isAdmin = userType === 'admin';

  const [activeTab, setActiveTab] = useState(
    location.state && location.state.tab === 'institute' && isAdmin
      ? 'institute'
      : location.state && location.state.tab === 'landing' && isAdmin
      ? 'landing'
      : location.state && location.state.tab === 'theme' && isAdmin
      ? 'theme'
      : 'personal'
  );

  const [themeForm, setThemeForm] = useState(() => ({
    ...DEFAULT_THEME_CONFIG,
    ...(themeConfig || {})
  }));
  const [previewMode, setPreviewMode] = useState('light');

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [profile, setProfile] = useState({
    name: '',
    email: '',
    phone: '',
    role: '',
    profileImage: ''
  });

  const [personalForm, setPersonalForm] = useState({ name: '', email: '', phone: '' });
  const [passwordForm, setPasswordForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });

  const [instituteForm, setInstituteForm] = useState({ instituteName: '' });
  const [landingForm, setLandingForm] = useState({
    heroHeadline: '',
    heroSubtext: '',
    heroBgImage: '',
    aboutHeading: '',
    aboutParagraph1: '',
    aboutParagraph2: '',
    aboutParagraph3: '',
    phone: '',
    email: '',
    address: '',
    statStudents: '',
    statTeachers: '',
    statYears: '',
    statPassRate: '',
    resultsHeading: '',
    resultsSubtext: '',
    resultsStat1Number: '',
    resultsStat1Label: '',
    resultsStat2Number: '',
    resultsStat2Label: '',
    resultsStat3Number: '',
    resultsStat3Label: '',
    subjectsList: [],
    teachersList: [],
    newsList: [],
    galleryList: [],
    testimonialsList: []
  });
  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState(null);
  const [uploadingSectionImage, setUploadingSectionImage] = useState(false);

  const fileInputRef = useRef(null);
  const logoInputRef = useRef(null);
  const landingImageInputRef = useRef(null);
  const currentUploadTargetRef = useRef(null); // stores callback or path to set image

  useEffect(() => {
    fetchProfile();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    setInstituteForm({ instituteName });
  }, [instituteName]);

  useEffect(() => {
    if (landingPageConfig) {
      setLandingForm({
        heroHeadline: landingPageConfig.heroHeadline || 'Empowering Future Leaders with Knowledge & Excellence',
        heroSubtext: landingPageConfig.heroSubtext || 'Join Sri Lanka’s premier educational institute offering premier O/L & A/L tuition, career guidance, and interactive digital learning.',
        heroBgImage: landingPageConfig.heroBgImage || 'https://images.unsplash.com/photo-1523240795612-9a054b0db644?q=80&w=1920&auto=format&fit=crop',
        aboutHeading: landingPageConfig.aboutHeading || 'Welcome to Educo Institute',
        aboutParagraph1: landingPageConfig.aboutParagraph1 || 'Established as a center of academic excellence in Sri Lanka, Educo Institute has guided thousands of ambitious students towards outstanding success in National and International curricula.',
        aboutParagraph2: landingPageConfig.aboutParagraph2 || 'We blend traditional disciplined classroom teaching with state-of-the-art digital learning platforms, ensuring every student receives tailored attention, comprehensive study notes, and continuous progress assessment.',
        aboutParagraph3: landingPageConfig.aboutParagraph3 || 'Our passionate faculty comprises island-ranked educators, authors, and industry specialists committed to transforming student potential into top-tier university admissions and thriving careers.',
        aboutMission: landingPageConfig.aboutMission || 'To provide rigorous, accessible, and transformative education through high-caliber teaching and next-generation learning technology.',
        aboutVision: landingPageConfig.aboutVision || 'To be Sri Lanka’s hallmark institution for academic distinction, empowering every student to unlock top university admissions.',
        phone: landingPageConfig.phone || '+94 11 234 5678',
        email: landingPageConfig.email || 'info@educoinstitute.lk',
        address: landingPageConfig.address || 'No. 45, Peradeniya Road, Kandy, Sri Lanka',
        statStudents: landingPageConfig.statStudents || '10,000+',
        statTeachers: landingPageConfig.statTeachers || '50+',
        statYears: landingPageConfig.statYears || '15+',
        statPassRate: landingPageConfig.statPassRate || '98.5%',
        resultsHeading: landingPageConfig.resultsHeading || 'Celebrating Island & District Best Ranks',
        resultsSubtext: landingPageConfig.resultsSubtext || 'In the latest G.C.E. Advanced Level & Ordinary Level examinations, Educo Institute students achieved over 450+ 3A Passes and numerous top-tier university selections.',
        resultsStat1Number: landingPageConfig.resultsStat1Number || '#1',
        resultsStat1Label: landingPageConfig.resultsStat1Label || 'District Rank - Maths',
        resultsStat2Number: landingPageConfig.resultsStat2Number || '#4',
        resultsStat2Label: landingPageConfig.resultsStat2Label || 'Island Rank - Bio',
        resultsStat3Number: landingPageConfig.resultsStat3Number || '89%',
        resultsStat3Label: landingPageConfig.resultsStat3Label || 'A & B Grade Percentage',
        footerBio: landingPageConfig.footerBio || "Sri Lanka's leading institute providing structured, innovative, and results-oriented education for O/L and A/L students.",
        facebookUrl: landingPageConfig.facebookUrl || 'https://facebook.com',
        youtubeUrl: landingPageConfig.youtubeUrl || 'https://youtube.com',
        instagramUrl: landingPageConfig.instagramUrl || 'https://instagram.com',
        footerCurriculum: landingPageConfig.footerCurriculum || "English Language & Literature\nCombined Mathematics\nPhysics & Chemistry\nBiology & Agricultural Science\nInformation Technology (ICT)\nAccounting & Business Studies",
        footerCopyright: landingPageConfig.footerCopyright || 'All rights reserved. Powered by Sri Lanka Education Systems.',
        topAchieversList: Array.isArray(landingPageConfig.topAchieversList) && landingPageConfig.topAchieversList.length > 0 ? landingPageConfig.topAchieversList : [
          {
            name: 'Kavindu Senarathne',
            exam: 'G.C.E. A/L 2025',
            stream: 'Physical Science (Maths)',
            rank: 'District 1st • Island 5th',
            results: '3A (Combined Maths A, Physics A, Chemistry A)',
            zScore: 'Z-Score: 2.8942',
            university: 'Selected for University of Moratuwa (Engineering)',
            image: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?q=80&w=600&auto=format&fit=crop'
          },
          {
            name: 'Dinithi Jayawardena',
            exam: 'G.C.E. A/L 2025',
            stream: 'Biological Science',
            rank: 'District 2nd • Island 4th',
            results: '3A (Biology A, Chemistry A, Physics A)',
            zScore: 'Z-Score: 2.9104',
            university: 'Selected for Faculty of Medicine, University of Colombo',
            image: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?q=80&w=600&auto=format&fit=crop'
          },
          {
            name: 'Tharindu Wickramasinghe',
            exam: 'G.C.E. A/L 2025',
            stream: 'Commerce Stream',
            rank: 'District 1st • Island 8th',
            results: '3A (Accounting A, Business Studies A, Economics A)',
            zScore: 'Z-Score: 2.7681',
            university: 'Selected for Faculty of Management, University of Sri Jayewardenepura',
            image: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?q=80&w=600&auto=format&fit=crop'
          },
          {
            name: 'Sachini Fernando',
            exam: 'G.C.E. O/L 2025',
            stream: 'Ordinary Level Examination',
            rank: 'All Island 9A Distinction Achiever',
            results: '9A Distinction Passes (Maths A, Science A, English A)',
            zScore: 'Ranked in Island Top 50',
            university: 'Continuing A/L Bio Science with Full Scholarship',
            image: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?q=80&w=600&auto=format&fit=crop'
          }
        ],
        subjectsList: Array.isArray(landingPageConfig.subjectsList) && landingPageConfig.subjectsList.length > 0 ? landingPageConfig.subjectsList : [
          {
            id: 1,
            title: 'English Language & Literature',
            grade: 'Grade 10 - 11 & A/L',
            image: 'https://images.unsplash.com/photo-1457369804613-52c61a468e7d?q=80&w=800&auto=format&fit=crop',
            lessons: '24 Lessons',
            hours: '48 Hours',
            price: 'LKR 3,500 / month',
            description: 'Master spoken, written grammar, essay composition, and literary analysis with interactive paper discussions.'
          },
          {
            id: 2,
            title: 'Science & Biology',
            grade: 'Grade 10 - 11 & A/L',
            image: 'https://images.unsplash.com/photo-1532094349884-543bc11b234d?q=80&w=800&auto=format&fit=crop',
            lessons: '32 Lessons',
            hours: '64 Hours',
            price: 'LKR 4,000 / month',
            description: 'In-depth conceptual understanding of physics, chemistry, and biological systems with practical video walkthroughs.'
          },
          {
            id: 3,
            title: 'Mathematics & Applied Maths',
            grade: 'Grade 10 - 11 & Combined Maths',
            image: 'https://images.unsplash.com/photo-1635070041078-e363dbe005cb?q=80&w=800&auto=format&fit=crop',
            lessons: '28 Lessons',
            hours: '56 Hours',
            price: 'LKR 4,200 / month',
            description: 'Step-by-step problem solving, past paper breakdowns, and speed calculation techniques for high exam ranks.'
          }
        ],
        teachersList: Array.isArray(landingPageConfig.teachersList) && landingPageConfig.teachersList.length > 0 ? landingPageConfig.teachersList : [
          {
            name: 'Dr. Rohan Jayasinghe',
            subject: 'Combined Mathematics',
            qualifications: 'B.Sc (Hons), Ph.D (UOC), 18+ Years Teaching',
            bio: 'Renowned author of 6 national A/L mathematics workbooks and former chief examiner consultant.',
            studentsTaught: '15,000+',
            rating: '4.95',
            image: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=600&auto=format&fit=crop'
          },
          {
            name: 'Prof. Anoma Wickramasinghe',
            subject: 'Physics & Chemistry',
            qualifications: 'M.Sc (Physics), Senior Lecturer, Syllabus Consultant',
            bio: 'Known for groundbreaking visual demonstrations of wave optics, mechanics, and particle physics.',
            studentsTaught: '20,000+',
            rating: '4.98',
            image: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?q=80&w=600&auto=format&fit=crop'
          },
          {
            name: 'Mr. Kanishka Perera',
            subject: 'English Language & General English',
            qualifications: 'BA (English), Cambridge CELTA Certified',
            bio: 'Expert in communicative mastery, structured composition drills, and O/L & A/L literature analysis.',
            studentsTaught: '14,000+',
            rating: '4.90',
            image: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=600&auto=format&fit=crop'
          },
          {
            name: 'Mrs. Devika Senaratne',
            subject: 'Biology & Life Sciences',
            qualifications: 'B.Sc (Bio), Former Chief Examiner, 14+ Years',
            bio: 'Specialist in genetics, histology, and high-yield structured essay answering protocols.',
            studentsTaught: '12,000+',
            rating: '4.96',
            image: 'https://images.unsplash.com/photo-1580894732444-8ecded7900cd?q=80&w=600&auto=format&fit=crop'
          }
        ],
        newsList: Array.isArray(landingPageConfig.newsList) && landingPageConfig.newsList.length > 0 ? landingPageConfig.newsList : [
          {
            id: 1,
            tag: 'Academic Alert',
            date: 'October 15, 2026',
            title: '2026 O/L & A/L Revision Seminars & Model Paper Series Announced',
            snippet: 'Intensive mock exam discussions and targeted question spot analyses to help candidates achieve distinction (A) grades.',
            image: 'https://images.unsplash.com/photo-1434030216411-0b793f4b4173?q=80&w=800&auto=format&fit=crop'
          },
          {
            id: 2,
            tag: 'Institute Event',
            date: 'November 02, 2026',
            title: 'Annual Academic Excellence & Scholarship Award Ceremony',
            snippet: 'Honoring top district achievers with higher education grants, gold medals, and recognition for their hard work.',
            image: 'https://images.unsplash.com/photo-1523580494863-6f3031224c94?q=80&w=800&auto=format&fit=crop'
          },
          {
            id: 3,
            tag: 'New Program',
            date: 'December 01, 2026',
            title: 'Launch of Hybrid Interactive Smart Classrooms & Recorded LMS Portal',
            snippet: 'Students can now seamlessly attend live stream lectures and rewatch HD recordings on-demand anytime from home.',
            image: 'https://images.unsplash.com/photo-1509062522246-3755977927d7?q=80&w=800&auto=format&fit=crop'
          }
        ],
        galleryList: Array.isArray(landingPageConfig.galleryList) && landingPageConfig.galleryList.length > 0 ? landingPageConfig.galleryList : [
          { id: 1, title: 'Institute Facility', category: 'Institute', image: 'https://images.unsplash.com/photo-1523240795612-9a054b0db644?q=80&w=600&auto=format&fit=crop' },
          { id: 2, title: 'Library & Study Area', category: 'Institute', image: 'https://images.unsplash.com/photo-1524178232363-1fb2b075b655?q=80&w=600&auto=format&fit=crop' },
          { id: 3, title: 'Digital Computer Lab', category: 'Labs', image: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?q=80&w=600&auto=format&fit=crop' },
          { id: 4, title: 'Lecture Hall', category: 'Classes', image: 'https://images.unsplash.com/photo-1509062522246-3755977927d7?q=80&w=600&auto=format&fit=crop' }
        ],
        testimonialsList: Array.isArray(landingPageConfig.testimonialsList) && landingPageConfig.testimonialsList.length > 0 ? landingPageConfig.testimonialsList : [
          {
            name: 'Kasun Bandara',
            role: 'District 1st - Combined Maths (Colombo)',
            feedback: 'Educo Institute provided crystal clear theory explanations and speed exam techniques. The online portal recordings helped me catch up whenever I had school practice.',
            stars: 5
          },
          {
            name: 'Sanduni Fernando',
            role: 'Island Rank 14 - Bio Science',
            feedback: 'The teachers are immensely encouraging and answer every single doubt. Educo Institute’s mock exams were identical to the final national paper difficulty.',
            stars: 5
          },
          {
            name: 'Dineth Perera',
            role: 'O/L 9A Achiever',
            feedback: 'The organized study packs, friendly teaching environment, and digital attendance tracking made studying focused, stress-free, and enjoyable.',
            stars: 5
          }
        ]
      });
    }
  }, [landingPageConfig]);

  const fetchProfile = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_CONFIG.API_URL}/admin/profile`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) {
        const u = data.data.user;
        setProfile(u);
        setPersonalForm({ name: u.name || '', email: u.email || '', phone: u.phone || '' });
      } else {
        showError('Failed to load profile', data.message || '');
      }
    } catch (err) {
      showError('Network error', 'Could not load your profile.');
    } finally {
      setLoading(false);
    }
  };

  // Broadcast the updated user object so the Sidebar/Topbar refresh instantly
  const broadcastUserUpdate = (updatedFields) => {
    const storedUser = JSON.parse(localStorage.getItem('user') || '{}');
    const merged = { ...storedUser, ...updatedFields };
    localStorage.setItem('user', JSON.stringify(merged));
    window.dispatchEvent(new Event('profile-updated'));
  };

  const handlePersonalChange = (e) => {
    setPersonalForm({ ...personalForm, [e.target.name]: e.target.value });
  };

  const handlePasswordChange = (e) => {
    setPasswordForm({ ...passwordForm, [e.target.name]: e.target.value });
  };

  const handleSavePersonal = async (e) => {
    e.preventDefault();

    if (passwordForm.newPassword || passwordForm.confirmPassword || passwordForm.currentPassword) {
      if (passwordForm.newPassword.length > 0 && passwordForm.newPassword.length < 6) {
        showError('Weak password', 'New password must be at least 6 characters.');
        return;
      }
      if (passwordForm.newPassword !== passwordForm.confirmPassword) {
        showError('Passwords do not match', 'New password and confirm password must match.');
        return;
      }
      if (passwordForm.newPassword && !passwordForm.currentPassword) {
        showError('Current password required', 'Please enter your current password to set a new one.');
        return;
      }
    }

    setSaving(true);
    try {
      const body = {
        name: personalForm.name,
        email: personalForm.email,
        phone: personalForm.phone
      };
      if (passwordForm.newPassword) {
        body.currentPassword = passwordForm.currentPassword;
        body.newPassword = passwordForm.newPassword;
      }

      const res = await fetch(`${API_CONFIG.API_URL}/admin/profile`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(body)
      });
      const data = await res.json();

      if (res.ok && data.success) {
        setProfile((prev) => ({ ...prev, ...data.data.user }));
        broadcastUserUpdate({
          name: data.data.user.name,
          email: data.data.user.email
        });
        setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
        showSuccess('Profile Updated', 'Your personal details have been saved.');
      } else {
        showError('Update Failed', data.message || 'Could not update your profile.');
      }
    } catch (err) {
      showError('Network error', 'Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handlePickImage = () => {
    fileInputRef.current && fileInputRef.current.click();
  };

  const handleImageSelected = async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;

    setSaving(true);
    try {
      const formData = new FormData();
      formData.append('profileImage', file);

      const res = await fetch(`${API_CONFIG.API_URL}/admin/profile/image`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData
      });
      const data = await res.json();

      if (res.ok && data.success) {
        setProfile((prev) => ({ ...prev, profileImage: data.data.profileImage }));
        broadcastUserUpdate({ profileImage: data.data.profileImage });
        showSuccess('Profile Picture Updated', 'Your new photo has been saved.');
      } else {
        showError('Upload Failed', data.message || 'Could not upload the image.');
      }
    } catch (err) {
      showError('Network error', 'Could not upload the image.');
    } finally {
      setSaving(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleInstituteNameChange = (e) => {
    setInstituteForm({ instituteName: e.target.value });
  };

  const handleSaveInstitute = async (e) => {
    e.preventDefault();
    if (!instituteForm.instituteName.trim()) {
      showError('Name required', 'Institute name cannot be empty.');
      return;
    }

    setSaving(true);
    try {
      const res = await fetch(`${API_CONFIG.API_URL}/settings`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ instituteName: instituteForm.instituteName.trim() })
      });
      const data = await res.json();

      if (res.ok && data.success) {
        const savedName = data.data.instituteName || instituteForm.instituteName.trim();
        setInstituteNameLocal(savedName);
        try {
          localStorage.setItem('instituteName', savedName);
        } catch (e) {}
        window.dispatchEvent(new CustomEvent('institute-settings-updated', { detail: data.data }));
        showSuccess('Institute Updated', 'The institute name has been saved across the portal.');
        refreshSettings();
      } else {
        showError('Update Failed', data.message || 'Could not update institute settings.');
      }
    } catch (err) {
      showError('Network error', 'Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleLandingChange = (e) => {
    const { name, value } = e.target;
    setLandingForm((prev) => ({ ...prev, [name]: value }));
  };

  // Generic image upload for any landing page field or list item
  const triggerSectionImageUpload = (callback) => {
    currentUploadTargetRef.current = callback;
    if (landingImageInputRef.current) {
      landingImageInputRef.current.value = '';
      landingImageInputRef.current.click();
    }
  };

  const handleSectionImageSelected = async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;

    setUploadingSectionImage(true);
    try {
      const formData = new FormData();
      formData.append('image', file);

      const res = await fetch(`${API_CONFIG.API_URL}/settings/image`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData
      });
      const data = await res.json();

      if (res.ok && data.success && data.imageUrl) {
        // Resolve full URL
        const fullUrl = getImageUrl(data.imageUrl);
        if (typeof currentUploadTargetRef.current === 'function') {
          currentUploadTargetRef.current(fullUrl);
        }
        showSuccess('Image Uploaded', 'Section photo has been uploaded successfully.');
      } else {
        showError('Upload Failed', data.message || 'Could not upload the image.');
      }
    } catch (err) {
      showError('Upload Error', 'Could not upload the image file.');
    } finally {
      setUploadingSectionImage(false);
      if (landingImageInputRef.current) landingImageInputRef.current.value = '';
    }
  };

  // Helper updater for subjectsList
  const updateSubjectItem = (index, field, value) => {
    setLandingForm((prev) => {
      const list = [...(prev.subjectsList || [])];
      list[index] = { ...list[index], [field]: value };
      return { ...prev, subjectsList: list };
    });
  };
  const addSubjectItem = () => {
    setLandingForm((prev) => ({
      ...prev,
      subjectsList: [
        ...(prev.subjectsList || []),
        {
          id: Date.now(),
          title: 'New Subject Title',
          grade: 'Grade 10 - 11 & A/L',
          lessons: '24 Lessons',
          hours: '48 Hours',
          price: 'LKR 3,500 / month',
          description: 'Comprehensive subject curriculum and structured weekly past paper discussions.',
          image: ''
        }
      ]
    }));
  };
  const removeSubjectItem = (index) => {
    setLandingForm((prev) => ({
      ...prev,
      subjectsList: (prev.subjectsList || []).filter((_, i) => i !== index)
    }));
  };

  // Helper updater for teachersList
  const updateTeacherItem = (index, field, value) => {
    setLandingForm((prev) => {
      const list = [...(prev.teachersList || [])];
      list[index] = { ...list[index], [field]: value };
      return { ...prev, teachersList: list };
    });
  };
  const addTeacherItem = () => {
    setLandingForm((prev) => ({
      ...prev,
      teachersList: [
        ...(prev.teachersList || []),
        {
          name: 'Teacher Name',
          subject: 'Subject Specialization',
          qualifications: 'B.Sc (Hons), 10+ Years Island Teaching',
          bio: 'Renowned lecturer with proven exam track record and paper analysis masterclasses.',
          studentsTaught: '5,000+',
          rating: '4.95',
          image: ''
        }
      ]
    }));
  };
  const removeTeacherItem = (index) => {
    setLandingForm((prev) => ({
      ...prev,
      teachersList: (prev.teachersList || []).filter((_, i) => i !== index)
    }));
  };

  // Helper updater for topAchieversList
  const updateAchieverItem = (index, field, value) => {
    setLandingForm((prev) => {
      const list = [...(prev.topAchieversList || [])];
      list[index] = { ...list[index], [field]: value };
      return { ...prev, topAchieversList: list };
    });
  };
  const addAchieverItem = () => {
    setLandingForm((prev) => ({
      ...prev,
      topAchieversList: [
        ...(prev.topAchieversList || []),
        {
          name: 'Student Name',
          exam: 'G.C.E. A/L 2026',
          stream: 'Physical Science (Maths)',
          rank: 'District 1st',
          results: '3A Passes',
          zScore: 'Z-Score: 2.8500',
          university: 'Selected for State University',
          image: ''
        }
      ]
    }));
  };
  const removeAchieverItem = (index) => {
    setLandingForm((prev) => ({
      ...prev,
      topAchieversList: (prev.topAchieversList || []).filter((_, i) => i !== index)
    }));
  };

  // Helper updater for newsList
  const updateNewsItem = (index, field, value) => {
    setLandingForm((prev) => {
      const list = [...(prev.newsList || [])];
      list[index] = { ...list[index], [field]: value };
      return { ...prev, newsList: list };
    });
  };
  const addNewsItem = () => {
    setLandingForm((prev) => ({
      ...prev,
      newsList: [
        ...(prev.newsList || []),
        {
          id: Date.now(),
          tag: 'Announcements',
          date: new Date().toLocaleDateString('en-US', { month: 'long', day: '2-digit', year: 'numeric' }),
          title: 'New Announcement Title',
          snippet: 'Description of the seminar, timetable, or scholarship ceremony.',
          image: ''
        }
      ]
    }));
  };
  const removeNewsItem = (index) => {
    setLandingForm((prev) => ({
      ...prev,
      newsList: (prev.newsList || []).filter((_, i) => i !== index)
    }));
  };

  // Helper updater for galleryList
  const updateGalleryItem = (index, field, value) => {
    setLandingForm((prev) => {
      const list = [...(prev.galleryList || [])];
      list[index] = { ...list[index], [field]: value };
      return { ...prev, galleryList: list };
    });
  };
  const addGalleryItem = () => {
    setLandingForm((prev) => ({
      ...prev,
      galleryList: [
        ...(prev.galleryList || []),
        {
          id: Date.now(),
          title: 'Institute Life & Activities',
          category: 'Institute',
          image: ''
        }
      ]
    }));
  };
  const removeGalleryItem = (index) => {
    setLandingForm((prev) => ({
      ...prev,
      galleryList: (prev.galleryList || []).filter((_, i) => i !== index)
    }));
  };

  // Helper updater for testimonialsList
  const updateTestimonialItem = (index, field, value) => {
    setLandingForm((prev) => {
      const list = [...(prev.testimonialsList || [])];
      list[index] = { ...list[index], [field]: value };
      return { ...prev, testimonialsList: list };
    });
  };
  const addTestimonialItem = () => {
    setLandingForm((prev) => ({
      ...prev,
      testimonialsList: [
        ...(prev.testimonialsList || []),
        {
          name: 'Student Name',
          role: 'O/L or A/L Achiever',
          feedback: 'Sharing feedback and study advice about Educo Institute classes and educators.',
          stars: 5
        }
      ]
    }));
  };
  const removeTestimonialItem = (index) => {
    setLandingForm((prev) => ({
      ...prev,
      testimonialsList: (prev.testimonialsList || []).filter((_, i) => i !== index)
    }));
  };

  const handleSaveLanding = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch(`${API_CONFIG.API_URL}/settings`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ landingPageConfig: landingForm })
      });
      const data = await res.json();

      if (res.ok && data.success) {
        setLandingPageConfigLocal(data.data.landingPageConfig);
        showSuccess('Landing Page Updated', 'Website details and all sections have been updated successfully.');
        refreshSettings();
      } else {
        showError('Update Failed', data.message || 'Could not update landing page details.');
      }
    } catch (err) {
      showError('Network error', 'Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handlePickLogo = () => {
    logoInputRef.current && logoInputRef.current.click();
  };

  const handleLogoSelected = async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;

    setLogoFile(file);
    setLogoPreview(URL.createObjectURL(file));

    setSaving(true);
    try {
      const formData = new FormData();
      formData.append('logo', file);

      const res = await fetch(`${API_CONFIG.API_URL}/settings/logo`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData
      });
      const data = await res.json();

      if (res.ok && data.success) {
        setInstituteLogoLocal(data.data.instituteLogo);
        window.dispatchEvent(new CustomEvent('institute-settings-updated', { detail: data.data }));
        showSuccess('Logo Updated', 'The institute logo has been saved across the portal.');
        refreshSettings();
      } else {
        showError('Upload Failed', data.message || 'Could not upload the logo.');
      }
    } catch (err) {
      showError('Network error', 'Could not upload the logo.');
    } finally {
      setSaving(false);
      setLogoFile(null);
      if (logoInputRef.current) logoInputRef.current.value = '';
    }
  };

  useEffect(() => {
    if (themeConfig && Object.keys(themeConfig).length > 0) {
      setThemeForm(prev => ({ ...prev, ...themeConfig }));
    }
  }, [themeConfig]);

  const persistTheme = async (configToSave, notifySuccess = false) => {
    try {
      const res = await fetch(`${API_CONFIG.API_URL}/settings`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ themeConfig: configToSave })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        if (setThemeConfigLocal) setThemeConfigLocal(data.data.themeConfig || configToSave);
        applyThemeConfig(data.data.themeConfig || configToSave);
        if (notifySuccess) {
          showSuccess('Theme Saved Successfully', 'Typography and custom color theme are now active across the entire system.');
        }
        refreshSettings();
        return true;
      }
    } catch (err) {
      console.error('Failed to save theme:', err);
      if (notifySuccess) {
        showError('Network Error', 'Please check server connection and try again.');
      }
    }
    return false;
  };

  const handleThemeColorChange = (field, value) => {
    const updated = { ...themeForm, [field]: value };
    setThemeForm(updated);
    applyThemeConfig(updated);
  };

  const handleSelectFont = (fontId) => {
    const updated = { ...themeForm, fontFamily: fontId };
    setThemeForm(updated);
    applyThemeConfig(updated);
    persistTheme(updated);
    showSuccess('Font Selected', `Typography changed to "${fontId}" across the entire platform.`);
  };

  const handleApplyPreset = (preset) => {
    const updated = {
      ...themeForm,
      themePreset: preset.id,
      primaryColor: preset.primaryColor,
      primaryHoverColor: preset.primaryHoverColor,
      primarySoftColor: preset.primarySoftColor,
      pageBgColor: preset.pageBgColor,
      cardBgColor: preset.cardBgColor,
      textColor: preset.textColor,
      textMutedColor: preset.textMutedColor,
      headingColor: preset.headingColor,
      darkPrimaryColor: preset.darkPrimaryColor,
      darkPageBgColor: preset.darkPageBgColor,
      darkCardBgColor: preset.darkCardBgColor,
      darkTextColor: preset.darkTextColor,
      darkHeadingColor: preset.darkHeadingColor
    };
    setThemeForm(updated);
    applyThemeConfig(updated);
    persistTheme(updated);
    showSuccess('Preset Applied', `"${preset.name}" colors applied live across portals.`);
  };

  const handleResetTheme = () => {
    setThemeForm(DEFAULT_THEME_CONFIG);
    applyThemeConfig(DEFAULT_THEME_CONFIG);
    persistTheme(DEFAULT_THEME_CONFIG);
    showSuccess('Reset to Default', 'Theme reverted to standard SaaS colors.');
  };

  const handleSaveTheme = async (e) => {
    if (e) e.preventDefault();
    setSaving(true);
    await persistTheme(themeForm, true);
    setSaving(false);
  };

  const initials = (profile.name || 'A').trim().split(/\s+/).map((p) => p[0]).slice(0, 2).join('').toUpperCase();

  return (
    <div className="profile-page">
      <Sidebar />
      <div className="profile-main-content">
        <Topbar userName={profile.name} />

        <div className="profile-content">
          <div className="profile-header">
            <h1>My Profile</h1>
            <p className="profile-subtitle">Manage your personal details, photo and institute branding</p>
          </div>

          <div className="profile-tabs">
            <button
              type="button"
              className={`profile-tab-btn ${activeTab === 'personal' ? 'active' : ''}`}
              onClick={() => setActiveTab('personal')}
            >
              Personal Details
            </button>
            {isAdmin && (
              <>
                <button
                  type="button"
                  className={`profile-tab-btn ${activeTab === 'institute' ? 'active' : ''}`}
                  onClick={() => setActiveTab('institute')}
                >
                  Institute Settings
                </button>
                <button
                  type="button"
                  className={`profile-tab-btn ${activeTab === 'landing' ? 'active' : ''}`}
                  onClick={() => setActiveTab('landing')}
                >
                  Landing Page Editor
                </button>
                <button
                  type="button"
                  className={`profile-tab-btn ${activeTab === 'theme' ? 'active' : ''}`}
                  onClick={() => setActiveTab('theme')}
                >
                  Theme & Styling
                </button>
              </>
            )}
          </div>

          {loading ? (
            <div className="profile-loading">Loading profile...</div>
          ) : (
            <>
              <input
                type="file"
                ref={landingImageInputRef}
                accept="image/*"
                style={{ display: 'none' }}
                onChange={handleSectionImageSelected}
              />
              {activeTab === 'personal' && (
                <div className="profile-card">
                  <div className="profile-picture-section">
                    <div className="profile-picture-wrapper" onClick={handlePickImage} title="Change profile picture">
                      {profile.profileImage ? (
                        <img src={getImageUrl(profile.profileImage)} alt="Profile" className="profile-picture-img" />
                      ) : (
                        <div className="profile-picture-fallback">{initials}</div>
                      )}
                      <div className="profile-picture-overlay">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
                          <circle cx="12" cy="13" r="4" />
                        </svg>
                      </div>
                    </div>
                    <input
                      type="file"
                      ref={fileInputRef}
                      accept="image/*"
                      style={{ display: 'none' }}
                      onChange={handleImageSelected}
                    />
                    <div className="profile-picture-meta">
                      <button type="button" className="change-photo-btn" onClick={handlePickImage} disabled={saving}>
                        Change Photo
                      </button>
                      <span className="profile-picture-hint">JPG, PNG, GIF or WEBP. Max 5MB.</span>
                    </div>
                  </div>

                  <form className="profile-form" onSubmit={handleSavePersonal}>
                    <h3 className="profile-section-title">Personal Details</h3>
                    <div className="profile-form-row">
                      <div className="profile-form-group">
                        <label htmlFor="name">Full Name</label>
                        <input
                          type="text"
                          id="name"
                          name="name"
                          value={personalForm.name}
                          onChange={handlePersonalChange}
                          required
                        />
                      </div>
                      <div className="profile-form-group">
                        <label htmlFor="email">Email Address</label>
                        <input
                          type="email"
                          id="email"
                          name="email"
                          value={personalForm.email}
                          onChange={handlePersonalChange}
                          required
                        />
                      </div>
                    </div>
                    <div className="profile-form-row">
                      <div className="profile-form-group">
                        <label htmlFor="phone">Phone Number</label>
                        <input
                          type="text"
                          id="phone"
                          name="phone"
                          placeholder="e.g. 077 123 4567"
                          value={personalForm.phone}
                          onChange={handlePersonalChange}
                        />
                      </div>
                      <div className="profile-form-group">
                        <label>Role</label>
                        <input type="text" value={isAdmin ? 'Administrator' : (profile.role || 'Staff')} disabled />
                      </div>
                    </div>

                    <h3 className="profile-section-title">Change Password</h3>
                    <p className="profile-section-hint">Leave blank if you don't want to change your password.</p>
                    <div className="profile-form-row">
                      <div className="profile-form-group">
                        <label htmlFor="currentPassword">Current Password</label>
                        <input
                          type="password"
                          id="currentPassword"
                          name="currentPassword"
                          value={passwordForm.currentPassword}
                          onChange={handlePasswordChange}
                          autoComplete="current-password"
                        />
                      </div>
                    </div>
                    <div className="profile-form-row">
                      <div className="profile-form-group">
                        <label htmlFor="newPassword">New Password</label>
                        <input
                          type="password"
                          id="newPassword"
                          name="newPassword"
                          value={passwordForm.newPassword}
                          onChange={handlePasswordChange}
                          autoComplete="new-password"
                        />
                      </div>
                      <div className="profile-form-group">
                        <label htmlFor="confirmPassword">Confirm New Password</label>
                        <input
                          type="password"
                          id="confirmPassword"
                          name="confirmPassword"
                          value={passwordForm.confirmPassword}
                          onChange={handlePasswordChange}
                          autoComplete="new-password"
                        />
                      </div>
                    </div>

                    <div className="profile-form-actions">
                      <button type="submit" className="profile-save-btn" disabled={saving}>
                        {saving ? 'Saving...' : 'Save Changes'}
                      </button>
                    </div>
                  </form>
                </div>
              )}

              {activeTab === 'institute' && isAdmin && (
                <div className="profile-card">
                  <div className="profile-picture-section">
                    <div className="profile-picture-wrapper institute-logo-wrapper" onClick={handlePickLogo} title="Change institute logo">
                      <img src={logoPreview || logoUrl} alt="Institute Logo" className="profile-picture-img" />
                      <div className="profile-picture-overlay">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
                          <circle cx="12" cy="13" r="4" />
                        </svg>
                      </div>
                    </div>
                    <input
                      type="file"
                      ref={logoInputRef}
                      accept="image/*"
                      style={{ display: 'none' }}
                      onChange={handleLogoSelected}
                    />
                    <div className="profile-picture-meta">
                      <button type="button" className="change-photo-btn" onClick={handlePickLogo} disabled={saving}>
                        Change Logo
                      </button>
                      <span className="profile-picture-hint">Shown on the sidebar across the admin portal.</span>
                    </div>
                  </div>

                  <form className="profile-form" onSubmit={handleSaveInstitute}>
                    <h3 className="profile-section-title">Institute Details</h3>
                    <div className="profile-form-row">
                      <div className="profile-form-group">
                        <label htmlFor="instituteName">Institute Name</label>
                        <input
                          type="text"
                          id="instituteName"
                          name="instituteName"
                          value={instituteForm.instituteName}
                          onChange={handleInstituteNameChange}
                          required
                        />
                      </div>
                    </div>
                    <div className="profile-form-actions">
                      <button type="submit" className="profile-save-btn" disabled={saving}>
                        {saving ? 'Saving...' : 'Save Institute Name'}
                      </button>
                    </div>
                  </form>
                </div>
              )}

              {activeTab === 'landing' && isAdmin && (
                <div className="profile-card">
                  <form className="profile-form" onSubmit={handleSaveLanding}>
                    <h3 className="profile-section-title">Landing Page Customization</h3>
                    <p className="profile-picture-hint" style={{ marginBottom: '1.25rem' }}>
                      Customize marketing website texts, contact info, statistics, and about statements shown on the main landing page.
                    </p>

                    <h4 style={{ fontSize: '0.95rem', fontWeight: '700', color: 'var(--primary, #0B4F8A)', marginBottom: '0.75rem' }}>
                      1. Hero Banner
                    </h4>
                    <div className="profile-form-row">
                      <div className="profile-form-group">
                        <label htmlFor="heroHeadline">Hero Main Headline</label>
                        <input
                          type="text"
                          id="heroHeadline"
                          name="heroHeadline"
                          value={landingForm.heroHeadline}
                          onChange={handleLandingChange}
                          required
                        />
                      </div>
                    </div>
                    <div className="profile-form-row">
                      <div className="profile-form-group">
                        <label htmlFor="heroSubtext">Hero Subtitle / Description</label>
                        <textarea
                          id="heroSubtext"
                          name="heroSubtext"
                          rows="2"
                          value={landingForm.heroSubtext}
                          onChange={handleLandingChange}
                          style={{
                            width: '100%',
                            padding: '0.65rem 0.85rem',
                            border: '1px solid #d1d5db',
                            borderRadius: '6px',
                            fontFamily: 'inherit',
                            fontSize: '0.9rem'
                          }}
                        />
                      </div>
                    </div>
                    <div className="profile-form-row">
                      <div className="profile-form-group">
                        <label htmlFor="heroBgImage">Hero Background Image</label>
                        <input
                          type="text"
                          id="heroBgImage"
                          name="heroBgImage"
                          value={landingForm.heroBgImage}
                          onChange={handleLandingChange}
                          placeholder="Image URL or upload below"
                        />
                        <div className="landing-image-upload-box">
                          {landingForm.heroBgImage && (
                            <img src={landingForm.heroBgImage} alt="Hero BG" className="landing-image-preview-thumb" />
                          )}
                          <div>
                            <button
                              type="button"
                              className="landing-upload-btn"
                              disabled={uploadingSectionImage}
                              onClick={() => triggerSectionImageUpload((url) => setLandingForm((prev) => ({ ...prev, heroBgImage: url })))}
                            >
                              📁 {uploadingSectionImage ? 'Uploading...' : 'Upload Hero Photo'}
                            </button>
                            <p style={{ margin: '4px 0 0', fontSize: '0.78rem', color: '#64748b' }}>
                              Recommended 1920x1080px or high resolution banner.
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>

                    <h4 style={{ fontSize: '0.95rem', fontWeight: '700', color: 'var(--primary, #0B4F8A)', marginTop: '1.5rem', marginBottom: '0.75rem' }}>
                      2. Welcome / About Section
                    </h4>
                    <div className="profile-form-row">
                      <div className="profile-form-group">
                        <label htmlFor="aboutHeading">About Heading</label>
                        <input
                          type="text"
                          id="aboutHeading"
                          name="aboutHeading"
                          value={landingForm.aboutHeading}
                          onChange={handleLandingChange}
                        />
                      </div>
                    </div>
                    <div className="profile-form-row">
                      <div className="profile-form-group">
                        <label htmlFor="aboutParagraph1">About Paragraph 1</label>
                        <textarea
                          id="aboutParagraph1"
                          name="aboutParagraph1"
                          rows="3"
                          value={landingForm.aboutParagraph1}
                          onChange={handleLandingChange}
                          style={{ width: '100%', padding: '0.65rem 0.85rem', border: '1px solid #d1d5db', borderRadius: '6px', fontSize: '0.9rem', minHeight: '85px', lineHeight: '1.5' }}
                        />
                      </div>
                    </div>
                    <div className="profile-form-row">
                      <div className="profile-form-group">
                        <label htmlFor="aboutParagraph2">About Paragraph 2</label>
                        <textarea
                          id="aboutParagraph2"
                          name="aboutParagraph2"
                          rows="3"
                          value={landingForm.aboutParagraph2}
                          onChange={handleLandingChange}
                          style={{ width: '100%', padding: '0.65rem 0.85rem', border: '1px solid #d1d5db', borderRadius: '6px', fontSize: '0.9rem', minHeight: '85px', lineHeight: '1.5' }}
                        />
                      </div>
                    </div>
                    <div className="profile-form-row">
                      <div className="profile-form-group">
                        <label htmlFor="aboutParagraph3">About Paragraph 3</label>
                        <textarea
                          id="aboutParagraph3"
                          name="aboutParagraph3"
                          rows="3"
                          value={landingForm.aboutParagraph3}
                          onChange={handleLandingChange}
                          style={{ width: '100%', padding: '0.65rem 0.85rem', border: '1px solid #d1d5db', borderRadius: '6px', fontSize: '0.9rem', minHeight: '85px', lineHeight: '1.5' }}
                        />
                      </div>
                    </div>
                    <div className="profile-form-row">
                      <div className="profile-form-group">
                        <label htmlFor="aboutMission">Institute Mission Statement</label>
                        <textarea
                          id="aboutMission"
                          name="aboutMission"
                          rows="5"
                          value={landingForm.aboutMission || ''}
                          onChange={handleLandingChange}
                          placeholder="Our mission statement..."
                          style={{ width: '100%', padding: '0.65rem 0.85rem', border: '1px solid #d1d5db', borderRadius: '6px', fontSize: '0.9rem', minHeight: '130px', lineHeight: '1.5' }}
                        />
                      </div>
                      <div className="profile-form-group">
                        <label htmlFor="aboutVision">Institute Vision Statement</label>
                        <textarea
                          id="aboutVision"
                          name="aboutVision"
                          rows="5"
                          value={landingForm.aboutVision || ''}
                          onChange={handleLandingChange}
                          placeholder="Our vision statement..."
                          style={{ width: '100%', padding: '0.65rem 0.85rem', border: '1px solid #d1d5db', borderRadius: '6px', fontSize: '0.9rem', minHeight: '130px', lineHeight: '1.5' }}
                        />
                      </div>
                    </div>

                    <h4 style={{ fontSize: '0.95rem', fontWeight: '700', color: 'var(--primary, #0B4F8A)', marginTop: '1.5rem', marginBottom: '0.75rem' }}>
                      3. Statistics Strip
                    </h4>
                    <div className="profile-form-row">
                      <div className="profile-form-group">
                        <label htmlFor="statStudents">Total Students (e.g. 10,000+)</label>
                        <input
                          type="text"
                          id="statStudents"
                          name="statStudents"
                          value={landingForm.statStudents}
                          onChange={handleLandingChange}
                        />
                      </div>
                      <div className="profile-form-group">
                        <label htmlFor="statTeachers">Teachers Count (e.g. 50+)</label>
                        <input
                          type="text"
                          id="statTeachers"
                          name="statTeachers"
                          value={landingForm.statTeachers}
                          onChange={handleLandingChange}
                        />
                      </div>
                    </div>
                    <div className="profile-form-row">
                      <div className="profile-form-group">
                        <label htmlFor="statYears">Years of Excellence (e.g. 15+)</label>
                        <input
                          type="text"
                          id="statYears"
                          name="statYears"
                          value={landingForm.statYears}
                          onChange={handleLandingChange}
                        />
                      </div>
                      <div className="profile-form-group">
                        <label htmlFor="statPassRate">Exam Pass Rate (e.g. 98.5%)</label>
                        <input
                          type="text"
                          id="statPassRate"
                          name="statPassRate"
                          value={landingForm.statPassRate}
                          onChange={handleLandingChange}
                        />
                      </div>
                    </div>

                    {/* 4. OUR SUBJECTS SECTION */}
                    <div className="landing-section-divider">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                        <h4 style={{ fontSize: '0.95rem', fontWeight: '700', color: 'var(--primary, #0B4F8A)', margin: 0 }}>
                          4. Subjects & Curriculum Cards ({((landingForm.subjectsList || []).length)})
                        </h4>
                        <button type="button" className="landing-add-btn" onClick={addSubjectItem}>
                          + Add Subject Card
                        </button>
                      </div>
                      {(landingForm.subjectsList || []).map((sub, idx) => (
                        <div key={idx} className="landing-card-item">
                          <div className="landing-card-item-header">
                            <span style={{ fontWeight: '700', fontSize: '0.88rem', color: '#0E1B2E' }}>
                              Subject Card #{idx + 1}: {sub.title}
                            </span>
                            <button
                              type="button"
                              className="landing-delete-btn"
                              onClick={() => removeSubjectItem(idx)}
                              title="Delete Subject"
                            >
                              ✕ Remove
                            </button>
                          </div>
                          <div className="profile-form-row">
                            <div className="profile-form-group">
                              <label>Subject Title</label>
                              <input
                                type="text"
                                value={sub.title || ''}
                                onChange={(e) => updateSubjectItem(idx, 'title', e.target.value)}
                              />
                            </div>
                            <div className="profile-form-group">
                              <label>Target Grade / Level</label>
                              <input
                                type="text"
                                value={sub.grade || ''}
                                onChange={(e) => updateSubjectItem(idx, 'grade', e.target.value)}
                              />
                            </div>
                          </div>
                          <div className="profile-form-row">
                            <div className="profile-form-group">
                              <label>Lessons Count</label>
                              <input
                                type="text"
                                value={sub.lessons || ''}
                                onChange={(e) => updateSubjectItem(idx, 'lessons', e.target.value)}
                              />
                            </div>
                            <div className="profile-form-group">
                              <label>Duration / Hours</label>
                              <input
                                type="text"
                                value={sub.hours || ''}
                                onChange={(e) => updateSubjectItem(idx, 'hours', e.target.value)}
                              />
                            </div>
                            <div className="profile-form-group">
                              <label>Monthly Fee Text</label>
                              <input
                                type="text"
                                value={sub.price || ''}
                                onChange={(e) => updateSubjectItem(idx, 'price', e.target.value)}
                              />
                            </div>
                          </div>
                          <div className="profile-form-row">
                            <div className="profile-form-group">
                              <label>Short Description</label>
                              <textarea
                                rows="2"
                                value={sub.description || ''}
                                onChange={(e) => updateSubjectItem(idx, 'description', e.target.value)}
                                style={{ width: '100%', padding: '0.5rem', border: '1px solid #d1d5db', borderRadius: '6px', fontSize: '0.88rem' }}
                              />
                            </div>
                          </div>
                          <div className="profile-form-row">
                            <div className="profile-form-group">
                              <label>Subject Card Photo</label>
                              <div className="landing-image-upload-box">
                                {sub.image && (
                                  <img src={sub.image} alt={sub.title} className="landing-image-preview-thumb" />
                                )}
                                <div>
                                  <button
                                    type="button"
                                    className="landing-upload-btn"
                                    disabled={uploadingSectionImage}
                                    onClick={() => triggerSectionImageUpload((url) => updateSubjectItem(idx, 'image', url))}
                                  >
                                    📁 {uploadingSectionImage ? 'Uploading...' : 'Upload Subject Photo'}
                                  </button>
                                  <input
                                    type="text"
                                    value={sub.image || ''}
                                    onChange={(e) => updateSubjectItem(idx, 'image', e.target.value)}
                                    placeholder="Or paste image URL"
                                    style={{ marginTop: '6px', width: '100%', padding: '0.35rem 0.5rem', fontSize: '0.82rem', border: '1px solid #d1d5db', borderRadius: '4px' }}
                                  />
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* 5. DISTINGUISHED TEACHERS SECTION */}
                    <div className="landing-section-divider">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                        <h4 style={{ fontSize: '0.95rem', fontWeight: '700', color: 'var(--primary, #0B4F8A)', margin: 0 }}>
                          5. Faculty & Teachers Cards ({((landingForm.teachersList || []).length)})
                        </h4>
                        <button type="button" className="landing-add-btn" onClick={addTeacherItem}>
                          + Add Teacher
                        </button>
                      </div>
                      {(landingForm.teachersList || []).map((teacher, idx) => (
                        <div key={idx} className="landing-card-item">
                          <div className="landing-card-item-header">
                            <span style={{ fontWeight: '700', fontSize: '0.88rem', color: '#0E1B2E' }}>
                              Teacher #{idx + 1}: {teacher.name}
                            </span>
                            <button
                              type="button"
                              className="landing-delete-btn"
                              onClick={() => removeTeacherItem(idx)}
                              title="Delete Teacher"
                            >
                              ✕ Remove
                            </button>
                          </div>
                          <div className="profile-form-row">
                            <div className="profile-form-group">
                              <label>Teacher Name</label>
                              <input
                                type="text"
                                value={teacher.name || ''}
                                onChange={(e) => updateTeacherItem(idx, 'name', e.target.value)}
                              />
                            </div>
                            <div className="profile-form-group">
                              <label>Subject Specialization</label>
                              <input
                                type="text"
                                value={teacher.subject || ''}
                                onChange={(e) => updateTeacherItem(idx, 'subject', e.target.value)}
                              />
                            </div>
                          </div>
                          <div className="profile-form-row">
                            <div className="profile-form-group">
                              <label>Qualifications</label>
                              <input
                                type="text"
                                value={teacher.qualifications || ''}
                                onChange={(e) => updateTeacherItem(idx, 'qualifications', e.target.value)}
                              />
                            </div>
                            <div className="profile-form-group">
                              <label>Students Mentored (e.g. 15,000+)</label>
                              <input
                                type="text"
                                value={teacher.studentsTaught || ''}
                                onChange={(e) => updateTeacherItem(idx, 'studentsTaught', e.target.value)}
                              />
                            </div>
                            <div className="profile-form-group">
                              <label>Rating (e.g. 4.95)</label>
                              <input
                                type="text"
                                value={teacher.rating || ''}
                                onChange={(e) => updateTeacherItem(idx, 'rating', e.target.value)}
                              />
                            </div>
                          </div>
                          <div className="profile-form-row">
                            <div className="profile-form-group">
                              <label>Bio / Description</label>
                              <textarea
                                rows="2"
                                value={teacher.bio || ''}
                                onChange={(e) => updateTeacherItem(idx, 'bio', e.target.value)}
                                style={{ width: '100%', padding: '0.5rem', border: '1px solid #d1d5db', borderRadius: '6px', fontSize: '0.88rem' }}
                              />
                            </div>
                          </div>
                          <div className="profile-form-row">
                            <div className="profile-form-group">
                              <label>Teacher Profile Photo</label>
                              <div className="landing-image-upload-box">
                                {teacher.image && (
                                  <img src={teacher.image} alt={teacher.name} className="landing-image-preview-thumb" style={{ height: '70px', width: '70px', borderRadius: '50%' }} />
                                )}
                                <div>
                                  <button
                                    type="button"
                                    className="landing-upload-btn"
                                    disabled={uploadingSectionImage}
                                    onClick={() => triggerSectionImageUpload((url) => updateTeacherItem(idx, 'image', url))}
                                  >
                                    📁 {uploadingSectionImage ? 'Uploading...' : 'Upload Teacher Photo'}
                                  </button>
                                  <input
                                    type="text"
                                    value={teacher.image || ''}
                                    onChange={(e) => updateTeacherItem(idx, 'image', e.target.value)}
                                    placeholder="Or paste image URL"
                                    style={{ marginTop: '6px', width: '100%', padding: '0.35rem 0.5rem', fontSize: '0.82rem', border: '1px solid #d1d5db', borderRadius: '4px' }}
                                  />
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* 6. RESULTS & ACHIEVEMENTS SECTION */}
                    <div className="landing-section-divider">
                      <h4 style={{ fontSize: '0.95rem', fontWeight: '700', color: 'var(--primary, #0B4F8A)', marginBottom: '0.75rem' }}>
                        6. Results & Achievements Banner
                      </h4>
                      <div className="profile-form-row">
                        <div className="profile-form-group">
                          <label>Results Headline</label>
                          <input
                            type="text"
                            name="resultsHeading"
                            value={landingForm.resultsHeading || ''}
                            onChange={handleLandingChange}
                          />
                        </div>
                      </div>
                      <div className="profile-form-row">
                        <div className="profile-form-group">
                          <label>Results Subtext</label>
                          <textarea
                            name="resultsSubtext"
                            rows="2"
                            value={landingForm.resultsSubtext || ''}
                            onChange={handleLandingChange}
                            style={{ width: '100%', padding: '0.5rem', border: '1px solid #d1d5db', borderRadius: '6px', fontSize: '0.88rem' }}
                          />
                        </div>
                      </div>
                      <div className="profile-form-row">
                        <div className="profile-form-group">
                          <label>Achievement #1 Number</label>
                          <input
                            type="text"
                            name="resultsStat1Number"
                            value={landingForm.resultsStat1Number || ''}
                            onChange={handleLandingChange}
                          />
                        </div>
                        <div className="profile-form-group">
                          <label>Achievement #1 Label</label>
                          <input
                            type="text"
                            name="resultsStat1Label"
                            value={landingForm.resultsStat1Label || ''}
                            onChange={handleLandingChange}
                          />
                        </div>
                      </div>
                      <div className="profile-form-row">
                        <div className="profile-form-group">
                          <label>Achievement #2 Number</label>
                          <input
                            type="text"
                            name="resultsStat2Number"
                            value={landingForm.resultsStat2Number || ''}
                            onChange={handleLandingChange}
                          />
                        </div>
                        <div className="profile-form-group">
                          <label>Achievement #2 Label</label>
                          <input
                            type="text"
                            name="resultsStat2Label"
                            value={landingForm.resultsStat2Label || ''}
                            onChange={handleLandingChange}
                          />
                        </div>
                      </div>
                      <div className="profile-form-row">
                        <div className="profile-form-group">
                          <label>Achievement #3 Number</label>
                          <input
                            type="text"
                            name="resultsStat3Number"
                            value={landingForm.resultsStat3Number || ''}
                            onChange={handleLandingChange}
                          />
                        </div>
                        <div className="profile-form-group">
                          <label>Achievement #3 Label</label>
                          <input
                            type="text"
                            name="resultsStat3Label"
                            value={landingForm.resultsStat3Label || ''}
                            onChange={handleLandingChange}
                          />
                        </div>
                      </div>

                      {/* Top Achievers / Hall of Fame List */}
                      <div style={{ marginTop: '1.25rem', paddingTop: '1.25rem', borderTop: '1px dashed #cbd5e1' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                          <h5 style={{ fontSize: '0.9rem', fontWeight: '700', color: '#0E1B2E', margin: 0 }}>
                            Hall of Fame: Top Ranked Scholars ({((landingForm.topAchieversList || []).length)})
                          </h5>
                          <button type="button" className="landing-add-btn" onClick={addAchieverItem}>
                            + Add Top Scholar
                          </button>
                        </div>
                        {(landingForm.topAchieversList || []).map((student, idx) => (
                          <div key={idx} className="landing-card-item">
                            <div className="landing-card-item-header">
                              <span style={{ fontWeight: '700', fontSize: '0.88rem', color: '#0E1B2E' }}>
                                Scholar #{idx + 1}: {student.name}
                              </span>
                              <button
                                type="button"
                                className="landing-delete-btn"
                                onClick={() => removeAchieverItem(idx)}
                                title="Delete Scholar"
                              >
                                ✕ Remove
                              </button>
                            </div>
                            <div className="profile-form-row">
                              <div className="profile-form-group">
                                <label>Student Name</label>
                                <input
                                  type="text"
                                  value={student.name || ''}
                                  onChange={(e) => updateAchieverItem(idx, 'name', e.target.value)}
                                />
                              </div>
                              <div className="profile-form-group">
                                <label>Exam (e.g. G.C.E. A/L 2025)</label>
                                <input
                                  type="text"
                                  value={student.exam || ''}
                                  onChange={(e) => updateAchieverItem(idx, 'exam', e.target.value)}
                                />
                              </div>
                            </div>
                            <div className="profile-form-row">
                              <div className="profile-form-group">
                                <label>Stream (e.g. Physical Science / Maths)</label>
                                <input
                                  type="text"
                                  value={student.stream || ''}
                                  onChange={(e) => updateAchieverItem(idx, 'stream', e.target.value)}
                                />
                              </div>
                              <div className="profile-form-group">
                                <label>Rank / Achievement Badge (e.g. District 1st • Island 5th)</label>
                                <input
                                  type="text"
                                  value={student.rank || ''}
                                  onChange={(e) => updateAchieverItem(idx, 'rank', e.target.value)}
                                />
                              </div>
                            </div>
                            <div className="profile-form-row">
                              <div className="profile-form-group">
                                <label>Exam Results (e.g. 3A Passes)</label>
                                <input
                                  type="text"
                                  value={student.results || ''}
                                  onChange={(e) => updateAchieverItem(idx, 'results', e.target.value)}
                                />
                              </div>
                              <div className="profile-form-group">
                                <label>Z-Score</label>
                                <input
                                  type="text"
                                  value={student.zScore || ''}
                                  onChange={(e) => updateAchieverItem(idx, 'zScore', e.target.value)}
                                />
                              </div>
                            </div>
                            <div className="profile-form-row">
                              <div className="profile-form-group">
                                <label>University / Higher Education Selection</label>
                                <input
                                  type="text"
                                  value={student.university || ''}
                                  onChange={(e) => updateAchieverItem(idx, 'university', e.target.value)}
                                />
                              </div>
                            </div>
                            <div className="profile-form-row">
                              <div className="profile-form-group">
                                <label>Student Photo</label>
                                <div className="landing-image-upload-box">
                                  {student.image && (
                                    <img src={student.image} alt={student.name} className="landing-image-preview-thumb" style={{ height: '70px', width: '70px', borderRadius: '50%' }} />
                                  )}
                                  <div>
                                    <button
                                      type="button"
                                      className="landing-upload-btn"
                                      disabled={uploadingSectionImage}
                                      onClick={() => triggerSectionImageUpload((url) => updateAchieverItem(idx, 'image', url))}
                                    >
                                      📁 {uploadingSectionImage ? 'Uploading...' : 'Upload Scholar Photo'}
                                    </button>
                                    <input
                                      type="text"
                                      value={student.image || ''}
                                      onChange={(e) => updateAchieverItem(idx, 'image', e.target.value)}
                                      placeholder="Or paste photo URL"
                                      style={{ marginTop: '6px', width: '100%', padding: '0.35rem 0.5rem', fontSize: '0.82rem', border: '1px solid #d1d5db', borderRadius: '4px' }}
                                    />
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* 7. LATEST NEWS & EVENTS SECTION */}
                    <div className="landing-section-divider">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                        <h4 style={{ fontSize: '0.95rem', fontWeight: '700', color: 'var(--primary, #0B4F8A)', margin: 0 }}>
                          7. News & Announcements Cards ({((landingForm.newsList || []).length)})
                        </h4>
                        <button type="button" className="landing-add-btn" onClick={addNewsItem}>
                          + Add News Article
                        </button>
                      </div>
                      {(landingForm.newsList || []).map((news, idx) => (
                        <div key={idx} className="landing-card-item">
                          <div className="landing-card-item-header">
                            <span style={{ fontWeight: '700', fontSize: '0.88rem', color: '#0E1B2E' }}>
                              News Card #{idx + 1}: {news.title}
                            </span>
                            <button
                              type="button"
                              className="landing-delete-btn"
                              onClick={() => removeNewsItem(idx)}
                              title="Delete News"
                            >
                              ✕ Remove
                            </button>
                          </div>
                          <div className="profile-form-row">
                            <div className="profile-form-group">
                              <label>Tag / Badge</label>
                              <input
                                type="text"
                                value={news.tag || ''}
                                onChange={(e) => updateNewsItem(idx, 'tag', e.target.value)}
                              />
                            </div>
                            <div className="profile-form-group">
                              <label>Date</label>
                              <input
                                type="text"
                                value={news.date || ''}
                                onChange={(e) => updateNewsItem(idx, 'date', e.target.value)}
                              />
                            </div>
                          </div>
                          <div className="profile-form-row">
                            <div className="profile-form-group">
                              <label>Headline Title</label>
                              <input
                                type="text"
                                value={news.title || ''}
                                onChange={(e) => updateNewsItem(idx, 'title', e.target.value)}
                              />
                            </div>
                          </div>
                          <div className="profile-form-row">
                            <div className="profile-form-group">
                              <label>Snippet / Description</label>
                              <textarea
                                rows="2"
                                value={news.snippet || ''}
                                onChange={(e) => updateNewsItem(idx, 'snippet', e.target.value)}
                                style={{ width: '100%', padding: '0.5rem', border: '1px solid #d1d5db', borderRadius: '6px', fontSize: '0.88rem' }}
                              />
                            </div>
                          </div>
                          <div className="profile-form-row">
                            <div className="profile-form-group">
                              <label>News Photo</label>
                              <div className="landing-image-upload-box">
                                {news.image && (
                                  <img src={news.image} alt={news.title} className="landing-image-preview-thumb" />
                                )}
                                <div>
                                  <button
                                    type="button"
                                    className="landing-upload-btn"
                                    disabled={uploadingSectionImage}
                                    onClick={() => triggerSectionImageUpload((url) => updateNewsItem(idx, 'image', url))}
                                  >
                                    📁 {uploadingSectionImage ? 'Uploading...' : 'Upload News Photo'}
                                  </button>
                                  <input
                                    type="text"
                                    value={news.image || ''}
                                    onChange={(e) => updateNewsItem(idx, 'image', e.target.value)}
                                    placeholder="Or paste image URL"
                                    style={{ marginTop: '6px', width: '100%', padding: '0.35rem 0.5rem', fontSize: '0.82rem', border: '1px solid #d1d5db', borderRadius: '4px' }}
                                  />
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* 8. INSTITUTE & STUDENT GALLERY */}
                    <div className="landing-section-divider">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                        <h4 style={{ fontSize: '0.95rem', fontWeight: '700', color: 'var(--primary, #0B4F8A)', margin: 0 }}>
                          8. Institute & Student Gallery Photos ({((landingForm.galleryList || []).length)})
                        </h4>
                        <button type="button" className="landing-add-btn" onClick={addGalleryItem}>
                          + Add Photo
                        </button>
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1rem' }}>
                        {(landingForm.galleryList || []).map((photo, idx) => (
                          <div key={idx} className="landing-card-item" style={{ padding: '0.85rem' }}>
                            <div className="landing-card-item-header">
                              <span style={{ fontWeight: '700', fontSize: '0.82rem', color: '#0E1B2E' }}>
                                Photo #{idx + 1}
                              </span>
                              <button
                                type="button"
                                className="landing-delete-btn"
                                onClick={() => removeGalleryItem(idx)}
                                title="Delete Photo"
                              >
                                ✕ Remove
                              </button>
                            </div>
                            <div style={{ height: '120px', borderRadius: '8px', overflow: 'hidden', background: '#e2e8f0', marginBottom: '0.5rem' }}>
                              <img src={photo.image} alt={`Gallery ${idx + 1}`} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                            </div>
                            <div style={{ marginBottom: '0.5rem' }}>
                              <label style={{ fontSize: '0.75rem', fontWeight: 600, color: '#64748b', display: 'block', marginBottom: '2px' }}>Caption / Title</label>
                              <input
                                type="text"
                                value={photo.title || ''}
                                onChange={(e) => updateGalleryItem(idx, 'title', e.target.value)}
                                placeholder="Photo title"
                                style={{ width: '100%', padding: '0.35rem 0.5rem', fontSize: '0.8rem', border: '1px solid #d1d5db', borderRadius: '4px' }}
                              />
                            </div>
                            <div style={{ marginBottom: '0.5rem' }}>
                              <label style={{ fontSize: '0.75rem', fontWeight: 600, color: '#64748b', display: 'block', marginBottom: '2px' }}>Category Tag</label>
                              <select
                                value={photo.category || 'Institute'}
                                onChange={(e) => updateGalleryItem(idx, 'category', e.target.value)}
                                style={{ width: '100%', padding: '0.35rem 0.5rem', fontSize: '0.8rem', border: '1px solid #d1d5db', borderRadius: '4px', background: '#fff' }}
                              >
                                <option value="Classes">Classes</option>
                                <option value="Labs">Labs</option>
                                <option value="Events">Events</option>
                                <option value="Achievements">Achievements</option>
                                <option value="Seminars">Seminars</option>
                                <option value="Institute">Institute</option>
                              </select>
                            </div>
                            <button
                              type="button"
                              className="landing-upload-btn"
                              style={{ width: '100%', justifyContent: 'center' }}
                              disabled={uploadingSectionImage}
                              onClick={() => triggerSectionImageUpload((url) => updateGalleryItem(idx, 'image', url))}
                            >
                              📁 Upload Photo
                            </button>
                            <input
                              type="text"
                              value={photo.image || ''}
                              onChange={(e) => updateGalleryItem(idx, 'image', e.target.value)}
                              placeholder="Or Photo URL"
                              style={{ marginTop: '6px', width: '100%', padding: '0.3rem 0.4rem', fontSize: '0.78rem', border: '1px solid #d1d5db', borderRadius: '4px' }}
                            />
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* 9. TESTIMONIALS */}
                    <div className="landing-section-divider">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                        <h4 style={{ fontSize: '0.95rem', fontWeight: '700', color: 'var(--primary, #0B4F8A)', margin: 0 }}>
                          9. Student Testimonials ({((landingForm.testimonialsList || []).length)})
                        </h4>
                        <button type="button" className="landing-add-btn" onClick={addTestimonialItem}>
                          + Add Testimonial
                        </button>
                      </div>
                      {(landingForm.testimonialsList || []).map((t, idx) => (
                        <div key={idx} className="landing-card-item">
                          <div className="landing-card-item-header">
                            <span style={{ fontWeight: '700', fontSize: '0.88rem', color: '#0E1B2E' }}>
                              Testimonial #{idx + 1}: {t.name}
                            </span>
                            <button
                              type="button"
                              className="landing-delete-btn"
                              onClick={() => removeTestimonialItem(idx)}
                              title="Delete Testimonial"
                            >
                              ✕ Remove
                            </button>
                          </div>
                          <div className="profile-form-row">
                            <div className="profile-form-group">
                              <label>Student Name</label>
                              <input
                                type="text"
                                value={t.name || ''}
                                onChange={(e) => updateTestimonialItem(idx, 'name', e.target.value)}
                              />
                            </div>
                            <div className="profile-form-group">
                              <label>Achievement / Role</label>
                              <input
                                type="text"
                                value={t.role || ''}
                                onChange={(e) => updateTestimonialItem(idx, 'role', e.target.value)}
                              />
                            </div>
                          </div>
                          <div className="profile-form-row">
                            <div className="profile-form-group">
                              <label>Testimonial Feedback</label>
                              <textarea
                                rows="2"
                                value={t.feedback || ''}
                                onChange={(e) => updateTestimonialItem(idx, 'feedback', e.target.value)}
                                style={{ width: '100%', padding: '0.5rem', border: '1px solid #d1d5db', borderRadius: '6px', fontSize: '0.88rem' }}
                              />
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* 10. CONTACT INFORMATION */}
                    <div className="landing-section-divider">
                      <h4 style={{ fontSize: '0.95rem', fontWeight: '700', color: 'var(--primary, #0B4F8A)', marginBottom: '0.75rem' }}>
                        10. Contact Information & Utility Bar
                      </h4>
                      <div className="profile-form-row">
                        <div className="profile-form-group">
                          <label htmlFor="phone">Contact Hotline</label>
                          <input
                            type="text"
                            id="phone"
                            name="phone"
                            value={landingForm.phone}
                            onChange={handleLandingChange}
                          />
                        </div>
                        <div className="profile-form-group">
                          <label htmlFor="email">Institute Email</label>
                          <input
                            type="email"
                            id="email"
                            name="email"
                            value={landingForm.email}
                            onChange={handleLandingChange}
                          />
                        </div>
                      </div>
                      <div className="profile-form-row">
                        <div className="profile-form-group">
                          <label htmlFor="address">Institute Address</label>
                          <input
                            type="text"
                            id="address"
                            name="address"
                            value={landingForm.address}
                            onChange={handleLandingChange}
                          />
                        </div>
                      </div>
                    </div>

                    {/* 11. WEBSITE FOOTER & SOCIAL MEDIA LINKS */}
                    <div className="landing-section-divider">
                      <h4 style={{ fontSize: '0.95rem', fontWeight: '700', color: 'var(--primary, #0B4F8A)', marginBottom: '0.75rem' }}>
                        11. Website Footer & Social Media Links
                      </h4>
                      <div className="profile-form-row">
                        <div className="profile-form-group">
                          <label htmlFor="footerBio">Footer About Tagline / Description</label>
                          <textarea
                            id="footerBio"
                            name="footerBio"
                            rows="3"
                            value={landingForm.footerBio || ''}
                            onChange={handleLandingChange}
                            placeholder="Brief description shown under the logo in the footer..."
                            style={{ width: '100%', padding: '0.65rem 0.85rem', border: '1px solid #d1d5db', borderRadius: '6px', fontSize: '0.9rem', minHeight: '80px', lineHeight: '1.5' }}
                          />
                        </div>
                      </div>
                      <div className="profile-form-row">
                        <div className="profile-form-group">
                          <label htmlFor="facebookUrl">Facebook Page URL</label>
                          <input
                            type="text"
                            id="facebookUrl"
                            name="facebookUrl"
                            value={landingForm.facebookUrl || ''}
                            onChange={handleLandingChange}
                            placeholder="https://facebook.com/your-institute"
                          />
                        </div>
                        <div className="profile-form-group">
                          <label htmlFor="youtubeUrl">YouTube Channel URL</label>
                          <input
                            type="text"
                            id="youtubeUrl"
                            name="youtubeUrl"
                            value={landingForm.youtubeUrl || ''}
                            onChange={handleLandingChange}
                            placeholder="https://youtube.com/@your-institute"
                          />
                        </div>
                        <div className="profile-form-group">
                          <label htmlFor="instagramUrl">Instagram Profile URL</label>
                          <input
                            type="text"
                            id="instagramUrl"
                            name="instagramUrl"
                            value={landingForm.instagramUrl || ''}
                            onChange={handleLandingChange}
                            placeholder="https://instagram.com/your-institute"
                          />
                        </div>
                      </div>
                      <div className="profile-form-row">
                        <div className="profile-form-group">
                          <label htmlFor="footerCurriculum">Core Curriculum (One subject per line)</label>
                          <textarea
                            id="footerCurriculum"
                            name="footerCurriculum"
                            rows="6"
                            value={landingForm.footerCurriculum || ''}
                            onChange={handleLandingChange}
                            placeholder="English Language & Literature&#10;Combined Mathematics&#10;Physics & Chemistry"
                            style={{ width: '100%', padding: '0.65rem 0.85rem', border: '1px solid #d1d5db', borderRadius: '6px', fontSize: '0.9rem', minHeight: '135px', lineHeight: '1.5' }}
                          />
                        </div>
                      </div>
                      <div className="profile-form-row">
                        <div className="profile-form-group">
                          <label htmlFor="footerCopyright">Bottom Bar Copyright Note</label>
                          <input
                            type="text"
                            id="footerCopyright"
                            name="footerCopyright"
                            value={landingForm.footerCopyright || ''}
                            onChange={handleLandingChange}
                            placeholder="All rights reserved. Powered by Sri Lanka Education Systems."
                          />
                        </div>
                      </div>
                    </div>

                    <div className="profile-form-actions" style={{ marginTop: '1.5rem' }}>
                      <button type="submit" className="profile-save-btn" disabled={saving}>
                        {saving ? 'Saving...' : 'Save Landing Page Details'}
                      </button>
                    </div>
                  </form>
                </div>
              )}

              {activeTab === 'theme' && isAdmin && (
                <div className="profile-card">
                  <div className="profile-card-header">
                    <h2>Portal Appearance & Styling</h2>
                    <p className="profile-section-hint">
                      Customize institute-wide typography, font colors, and page colors. Changes are synchronized across both the Admin Portal and Student Portal.
                    </p>
                  </div>

                  {/* 1. Quick Presets */}
                  <div className="theme-editor-section">
                    <div className="theme-section-title">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <circle cx="12" cy="12" r="10"></circle>
                        <path d="m4.93 4.93 4.24 4.24"></path>
                        <path d="m14.83 9.17 4.24-4.24"></path>
                        <path d="m14.83 14.83 4.24 4.24"></path>
                        <path d="m9.17 14.83-4.24 4.24"></path>
                      </svg>
                      1. Quick Color Presets
                    </div>
                    <div className="theme-section-subtitle">
                      Choose a pre-designed, cohesive color scheme or customize each color individually below.
                    </div>
                    <div className="theme-presets-grid">
                      {THEME_PRESETS.map((preset) => {
                        const isActive = themeForm.themePreset === preset.id;
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            className={`theme-preset-card ${isActive ? 'active' : ''}`}
                            onClick={() => handleApplyPreset(preset)}
                          >
                            <div className="preset-card-top">
                              <div className="preset-color-dots">
                                <span className="preset-dot" style={{ backgroundColor: preset.primaryColor }} title="Primary Color" />
                                <span className="preset-dot" style={{ backgroundColor: preset.pageBgColor }} title="Page Background" />
                                <span className="preset-dot" style={{ backgroundColor: preset.textColor }} title="Text Color" />
                              </div>
                              {isActive && <span className="preset-active-badge">Active</span>}
                            </div>
                            <span className="preset-name">{preset.name}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* 2. Typography & Font Style */}
                  <div className="theme-editor-section">
                    <div className="theme-section-title">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="4 7 4 4 20 4 20 7"></polyline>
                        <line x1="9" y1="20" x2="15" y2="20"></line>
                        <line x1="12" y1="4" x2="12" y2="20"></line>
                      </svg>
                      2. Font Style & Typography
                    </div>
                    <div className="theme-section-subtitle">
                      Select your preferred typeface for all titles, buttons, tables, and texts across the entire portal.
                    </div>
                    <div className="theme-fonts-grid">
                      {AVAILABLE_FONTS.map((font) => {
                        const isSelected = themeForm.fontFamily === font.id;
                        return (
                          <div
                            key={font.id}
                            className={`theme-font-card ${isSelected ? 'active' : ''}`}
                            onClick={() => handleSelectFont(font.id)}
                          >
                            <div className="theme-font-header">
                              <span className="theme-font-name" style={{ fontFamily: font.id }}>{font.name}</span>
                              <span className="theme-font-badge">{font.category}</span>
                            </div>
                            <div className="theme-font-preview" style={{ fontFamily: font.id }}>
                              Educo Institute — Empowering Future Leaders
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* 3. Custom Colors (Light Mode & Dark Mode) */}
                  <div className="theme-editor-section">
                    <div className="theme-section-title">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"></path>
                      </svg>
                      3. Color Palette Customization
                    </div>
                    <div className="theme-section-subtitle">
                      Adjust brand accent colors, page backgrounds, and font colors.
                    </div>

                    <div className="theme-color-groups-grid">
                      {/* Light Mode Colors Box */}
                      <div className="theme-color-box">
                        <div className="theme-color-box-title">
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                            <circle cx="12" cy="12" r="5"></circle>
                            <line x1="12" y1="1" x2="12" y2="3"></line>
                            <line x1="12" y1="21" x2="12" y2="23"></line>
                            <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line>
                            <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line>
                            <line x1="1" y1="12" x2="3" y2="12"></line>
                            <line x1="21" y1="12" x2="23" y2="12"></line>
                            <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line>
                            <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line>
                          </svg>
                          Light Mode Colors
                        </div>
                        <div className="theme-color-rows">
                          {/* Primary Brand Color */}
                          <div className="theme-color-row">
                            <div className="theme-color-info">
                              <span className="theme-color-label">Primary Brand Color</span>
                              <span className="theme-color-desc">Main buttons, badges, links, sidebar active</span>
                            </div>
                            <div className="theme-color-controls">
                              <input
                                type="color"
                                className="theme-color-picker"
                                value={themeForm.primaryColor || '#0B4F8A'}
                                onChange={(e) => handleThemeColorChange('primaryColor', e.target.value)}
                              />
                              <input
                                type="text"
                                className="theme-color-hex-input"
                                value={themeForm.primaryColor || '#0B4F8A'}
                                onChange={(e) => handleThemeColorChange('primaryColor', e.target.value)}
                              />
                            </div>
                          </div>

                          {/* Primary Hover Color */}
                          <div className="theme-color-row">
                            <div className="theme-color-info">
                              <span className="theme-color-label">Primary Hover Color</span>
                              <span className="theme-color-desc">Button mouse-over highlight shade</span>
                            </div>
                            <div className="theme-color-controls">
                              <input
                                type="color"
                                className="theme-color-picker"
                                value={themeForm.primaryHoverColor || '#083B66'}
                                onChange={(e) => handleThemeColorChange('primaryHoverColor', e.target.value)}
                              />
                              <input
                                type="text"
                                className="theme-color-hex-input"
                                value={themeForm.primaryHoverColor || '#083B66'}
                                onChange={(e) => handleThemeColorChange('primaryHoverColor', e.target.value)}
                              />
                            </div>
                          </div>

                          {/* Page Background */}
                          <div className="theme-color-row">
                            <div className="theme-color-info">
                              <span className="theme-color-label">Page Background</span>
                              <span className="theme-color-desc">Background color for all portal pages</span>
                            </div>
                            <div className="theme-color-controls">
                              <input
                                type="color"
                                className="theme-color-picker"
                                value={themeForm.pageBgColor || '#F4F6FA'}
                                onChange={(e) => handleThemeColorChange('pageBgColor', e.target.value)}
                              />
                              <input
                                type="text"
                                className="theme-color-hex-input"
                                value={themeForm.pageBgColor || '#F4F6FA'}
                                onChange={(e) => handleThemeColorChange('pageBgColor', e.target.value)}
                              />
                            </div>
                          </div>

                          {/* Card / Surface Background */}
                          <div className="theme-color-row">
                            <div className="theme-color-info">
                              <span className="theme-color-label">Card Background</span>
                              <span className="theme-color-desc">Containers, tables, and modal surface color</span>
                            </div>
                            <div className="theme-color-controls">
                              <input
                                type="color"
                                className="theme-color-picker"
                                value={themeForm.cardBgColor || '#FFFFFF'}
                                onChange={(e) => handleThemeColorChange('cardBgColor', e.target.value)}
                              />
                              <input
                                type="text"
                                className="theme-color-hex-input"
                                value={themeForm.cardBgColor || '#FFFFFF'}
                                onChange={(e) => handleThemeColorChange('cardBgColor', e.target.value)}
                              />
                            </div>
                          </div>

                          {/* Headings Color */}
                          <div className="theme-color-row">
                            <div className="theme-color-info">
                              <span className="theme-color-label">Headings Color</span>
                              <span className="theme-color-desc">Titles, H1, H2, card headers</span>
                            </div>
                            <div className="theme-color-controls">
                              <input
                                type="color"
                                className="theme-color-picker"
                                value={themeForm.headingColor || '#0A2540'}
                                onChange={(e) => handleThemeColorChange('headingColor', e.target.value)}
                              />
                              <input
                                type="text"
                                className="theme-color-hex-input"
                                value={themeForm.headingColor || '#0A2540'}
                                onChange={(e) => handleThemeColorChange('headingColor', e.target.value)}
                              />
                            </div>
                          </div>

                          {/* Body Text Color */}
                          <div className="theme-color-row">
                            <div className="theme-color-info">
                              <span className="theme-color-label">Body Text Color</span>
                              <span className="theme-color-desc">Standard labels, table text, paragraphs</span>
                            </div>
                            <div className="theme-color-controls">
                              <input
                                type="color"
                                className="theme-color-picker"
                                value={themeForm.textColor || '#0E1B2E'}
                                onChange={(e) => handleThemeColorChange('textColor', e.target.value)}
                              />
                              <input
                                type="text"
                                className="theme-color-hex-input"
                                value={themeForm.textColor || '#0E1B2E'}
                                onChange={(e) => handleThemeColorChange('textColor', e.target.value)}
                              />
                            </div>
                          </div>

                          {/* Muted Text Color */}
                          <div className="theme-color-row">
                            <div className="theme-color-info">
                              <span className="theme-color-label">Muted / Subtitle Color</span>
                              <span className="theme-color-desc">Secondary subtitles, timestamps, breadcrumbs</span>
                            </div>
                            <div className="theme-color-controls">
                              <input
                                type="color"
                                className="theme-color-picker"
                                value={themeForm.textMutedColor || '#5D6B82'}
                                onChange={(e) => handleThemeColorChange('textMutedColor', e.target.value)}
                              />
                              <input
                                type="text"
                                className="theme-color-hex-input"
                                value={themeForm.textMutedColor || '#5D6B82'}
                                onChange={(e) => handleThemeColorChange('textMutedColor', e.target.value)}
                              />
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Dark Mode Colors Box */}
                      <div className="theme-color-box">
                        <div className="theme-color-box-title">
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#38bdf8" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>
                          </svg>
                          Dark Mode Colors
                        </div>
                        <div className="theme-color-rows">
                          {/* Dark Mode Primary Accent */}
                          <div className="theme-color-row">
                            <div className="theme-color-info">
                              <span className="theme-color-label">Dark Accent Brand Color</span>
                              <span className="theme-color-desc">Bright accent color for buttons & active tags</span>
                            </div>
                            <div className="theme-color-controls">
                              <input
                                type="color"
                                className="theme-color-picker"
                                value={themeForm.darkPrimaryColor || '#38BDF8'}
                                onChange={(e) => handleThemeColorChange('darkPrimaryColor', e.target.value)}
                              />
                              <input
                                type="text"
                                className="theme-color-hex-input"
                                value={themeForm.darkPrimaryColor || '#38BDF8'}
                                onChange={(e) => handleThemeColorChange('darkPrimaryColor', e.target.value)}
                              />
                            </div>
                          </div>

                          {/* Dark Page Background */}
                          <div className="theme-color-row">
                            <div className="theme-color-info">
                              <span className="theme-color-label">Dark Page Background</span>
                              <span className="theme-color-desc">Main dark mode body background</span>
                            </div>
                            <div className="theme-color-controls">
                              <input
                                type="color"
                                className="theme-color-picker"
                                value={themeForm.darkPageBgColor || '#0A1220'}
                                onChange={(e) => handleThemeColorChange('darkPageBgColor', e.target.value)}
                              />
                              <input
                                type="text"
                                className="theme-color-hex-input"
                                value={themeForm.darkPageBgColor || '#0A1220'}
                                onChange={(e) => handleThemeColorChange('darkPageBgColor', e.target.value)}
                              />
                            </div>
                          </div>

                          {/* Dark Card / Surface Background */}
                          <div className="theme-color-row">
                            <div className="theme-color-info">
                              <span className="theme-color-label">Dark Card Background</span>
                              <span className="theme-color-desc">Cards, tables, and panels in dark mode</span>
                            </div>
                            <div className="theme-color-controls">
                              <input
                                type="color"
                                className="theme-color-picker"
                                value={themeForm.darkCardBgColor || '#111C2E'}
                                onChange={(e) => handleThemeColorChange('darkCardBgColor', e.target.value)}
                              />
                              <input
                                type="text"
                                className="theme-color-hex-input"
                                value={themeForm.darkCardBgColor || '#111C2E'}
                                onChange={(e) => handleThemeColorChange('darkCardBgColor', e.target.value)}
                              />
                            </div>
                          </div>

                          {/* Dark Headings Color */}
                          <div className="theme-color-row">
                            <div className="theme-color-info">
                              <span className="theme-color-label">Dark Headings Color</span>
                              <span className="theme-color-desc">High-contrast heading text in dark mode</span>
                            </div>
                            <div className="theme-color-controls">
                              <input
                                type="color"
                                className="theme-color-picker"
                                value={themeForm.darkHeadingColor || '#FFFFFF'}
                                onChange={(e) => handleThemeColorChange('darkHeadingColor', e.target.value)}
                              />
                              <input
                                type="text"
                                className="theme-color-hex-input"
                                value={themeForm.darkHeadingColor || '#FFFFFF'}
                                onChange={(e) => handleThemeColorChange('darkHeadingColor', e.target.value)}
                              />
                            </div>
                          </div>

                          {/* Dark Text Color */}
                          <div className="theme-color-row">
                            <div className="theme-color-info">
                              <span className="theme-color-label">Dark Text Color</span>
                              <span className="theme-color-desc">Primary content text on dark backgrounds</span>
                            </div>
                            <div className="theme-color-controls">
                              <input
                                type="color"
                                className="theme-color-picker"
                                value={themeForm.darkTextColor || '#E8EEF8'}
                                onChange={(e) => handleThemeColorChange('darkTextColor', e.target.value)}
                              />
                              <input
                                type="text"
                                className="theme-color-hex-input"
                                value={themeForm.darkTextColor || '#E8EEF8'}
                                onChange={(e) => handleThemeColorChange('darkTextColor', e.target.value)}
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* 4. Live Interactive Preview */}
                  <div className="theme-editor-section">
                    <div className="theme-section-title">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                        <circle cx="12" cy="12" r="3"></circle>
                      </svg>
                      4. Live Interactive Preview
                    </div>
                    <div className="theme-section-subtitle">
                      See how your typography and color selections look together.
                    </div>

                    <div className="theme-preview-wrapper">
                      <div className="theme-preview-toolbar">
                        <span className="theme-preview-toolbar-title">Component Mockup</span>
                        <div className="theme-preview-mode-toggle">
                          <button
                            type="button"
                            className={`theme-preview-mode-btn ${previewMode === 'light' ? 'active' : ''}`}
                            onClick={() => setPreviewMode('light')}
                          >
                            Light View
                          </button>
                          <button
                            type="button"
                            className={`theme-preview-mode-btn ${previewMode === 'dark' ? 'active' : ''}`}
                            onClick={() => setPreviewMode('dark')}
                          >
                            Dark View
                          </button>
                        </div>
                      </div>

                      <div
                        className="theme-preview-stage"
                        style={{
                          backgroundColor: previewMode === 'light' ? (themeForm.pageBgColor || '#F4F6FA') : (themeForm.darkPageBgColor || '#0A1220'),
                          fontFamily: themeForm.fontFamily || 'Plus Jakarta Sans'
                        }}
                      >
                        <div
                          style={{
                            maxWidth: '700px',
                            margin: '0 auto',
                            background: previewMode === 'light' ? (themeForm.cardBgColor || '#FFFFFF') : (themeForm.darkCardBgColor || '#111C2E'),
                            borderRadius: '12px',
                            padding: '1.5rem',
                            border: `1px solid ${previewMode === 'light' ? '#E2E8F0' : '#22314A'}`,
                            boxShadow: previewMode === 'light' ? '0 4px 16px rgba(0,0,0,0.06)' : '0 4px 16px rgba(0,0,0,0.3)'
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                            <div>
                              <h3
                                style={{
                                  margin: 0,
                                  fontSize: '1.25rem',
                                  fontWeight: 700,
                                  color: previewMode === 'light' ? (themeForm.headingColor || '#0A2540') : (themeForm.darkHeadingColor || '#FFFFFF')
                                }}
                              >
                                {instituteName || 'Educo Institute'}
                              </h3>
                              <p
                                style={{
                                  margin: '0.25rem 0 0',
                                  fontSize: '0.85rem',
                                  color: previewMode === 'light' ? (themeForm.textMutedColor || '#5D6B82') : '#94A3B8'
                                }}
                              >
                                Typography: <strong>{themeForm.fontFamily || 'Plus Jakarta Sans'}</strong>
                              </p>
                            </div>
                            <span
                              style={{
                                padding: '0.25rem 0.75rem',
                                borderRadius: '9999px',
                                fontSize: '0.75rem',
                                fontWeight: 700,
                                backgroundColor: previewMode === 'light' ? (themeForm.primarySoftColor || '#E8F1FB') : 'rgba(56,189,248,0.15)',
                                color: previewMode === 'light' ? (themeForm.primaryColor || '#0B4F8A') : (themeForm.darkPrimaryColor || '#38BDF8')
                              }}
                            >
                              Active Status
                            </span>
                          </div>

                          <p
                            style={{
                              fontSize: '0.9rem',
                              lineHeight: 1.5,
                              color: previewMode === 'light' ? (themeForm.textColor || '#0E1B2E') : (themeForm.darkTextColor || '#E8EEF8'),
                              marginBottom: '1.25rem'
                            }}
                          >
                            This is a live preview demonstrating how body typography, heading weights, and button accents will appear to students and staff across the platform.
                          </p>

                          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                            <button
                              type="button"
                              style={{
                                padding: '0.55rem 1.25rem',
                                borderRadius: '8px',
                                border: 'none',
                                fontWeight: 600,
                                fontSize: '0.875rem',
                                cursor: 'pointer',
                                backgroundColor: previewMode === 'light' ? (themeForm.primaryColor || '#0B4F8A') : (themeForm.darkPrimaryColor || '#38BDF8'),
                                color: previewMode === 'light' ? '#FFFFFF' : '#0F172A'
                              }}
                            >
                              Primary Action
                            </button>
                            <button
                              type="button"
                              style={{
                                padding: '0.55rem 1.25rem',
                                borderRadius: '8px',
                                border: `1px solid ${previewMode === 'light' ? '#CBD5E1' : '#334155'}`,
                                fontWeight: 600,
                                fontSize: '0.875rem',
                                cursor: 'pointer',
                                backgroundColor: 'transparent',
                                color: previewMode === 'light' ? (themeForm.textColor || '#0E1B2E') : (themeForm.darkTextColor || '#E8EEF8')
                              }}
                            >
                              Secondary Button
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* 5. Actions Row */}
                  <div className="theme-actions-row">
                    <button
                      type="button"
                      className="btn-theme-reset"
                      onClick={handleResetTheme}
                      disabled={saving}
                    >
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="1 4 1 10 7 10"></polyline>
                        <path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"></path>
                      </svg>
                      Reset to Default
                    </button>
                    <button
                      type="button"
                      className="btn-theme-save"
                      onClick={handleSaveTheme}
                      disabled={saving}
                    >
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"></path>
                        <polyline points="17 21 17 13 7 13 7 21"></polyline>
                        <polyline points="7 3 7 8 15 8"></polyline>
                      </svg>
                      {saving ? 'Saving Theme...' : 'Save Theme Changes'}
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProfilePage;