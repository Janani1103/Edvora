import React, { useState, useEffect, useRef, useMemo } from 'react';
import Sidebar from '../../components/admin/Sidebar';
import Topbar from '../../components/admin/Topbar';
import { API_CONFIG } from '../../config/api';
import { getImageUrl } from '../../utils/imageUtils';
import './AdminChatPage.css';

const AdminChatPage = () => {
  const [students, setStudents] = useState([]);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [messages, setMessages] = useState([]);
  const [messageText, setMessageText] = useState('');
  const [loadingStudents, setLoadingStudents] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sending, setSending] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterTab, setFilterTab] = useState('all'); // 'all' | 'messaged' | 'unread'
  const [selectedGrade, setSelectedGrade] = useState('all');
  const [selectedSubject, setSelectedSubject] = useState('all');
  const [selectedFile, setSelectedFile] = useState(null);
  const [filePreview, setFilePreview] = useState(null);
  const [uploadingFile, setUploadingFile] = useState(false);
  const fileInputRef = useRef(null);
  const messagesEndRef = useRef(null);
  const pollTimerRef = useRef(null);

  // Current logged in Teacher or Admin
  const currentUser = useMemo(() => {
    try {
      const u = JSON.parse(localStorage.getItem('user') || '{}');
      const uType = localStorage.getItem('userType') || 'employee';
      return {
        id: u.id || u._id || '6ab0d6ef23de3785a06dc097', // fallback to Kamala Perera demo
        name: u.name || 'Teacher',
        role: u.role || (uType === 'admin' ? 'Admin' : 'Teacher'),
        type: uType,
        profileImage: u.profileImage || ''
      };
    } catch (_) {
      return {
        id: '6ab0d6ef23de3785a06dc097',
        name: 'Kamala Perera',
        role: 'Teacher',
        type: 'employee',
        profileImage: ''
      };
    }
  }, []);

  // Fetch students list
  const fetchStudents = async (silent = false) => {
    if (!silent) setLoadingStudents(true);
    try {
      const url = `${API_CONFIG.API_URL}/chat/students?teacherId=${currentUser.id}&type=${currentUser.type}&role=${currentUser.role}&search=${encodeURIComponent(searchQuery)}`;
      const res = await fetch(url);
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        setStudents(data.data);
        if (!selectedStudent && data.data.length > 0) {
          // Default select the first student with recent messages or first in list
          setSelectedStudent(data.data[0]);
        }
      }
    } catch (err) {
      console.error('Failed to fetch students:', err);
    } finally {
      if (!silent) setLoadingStudents(false);
    }
  };

  // Fetch messages with selected student
  const fetchMessages = async (silent = false) => {
    if (!selectedStudent?._id || !currentUser.id) return;
    if (!silent) setLoadingMessages(true);
    try {
      const res = await fetch(
        `${API_CONFIG.API_URL}/chat/messages?user1=${currentUser.id}&user2=${selectedStudent._id}&type=${currentUser.type}&role=${currentUser.role}`
      );
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        setMessages(data.data);
      }

      // Mark unread messages from this student as read
      await fetch(`${API_CONFIG.API_URL}/chat/read`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          recipientId: currentUser.id,
          senderId: selectedStudent._id
        })
      });

      // Reset student unread badge
      setStudents(prev =>
        prev.map(s => (s._id === selectedStudent._id ? { ...s, unreadCount: 0 } : s))
      );
    } catch (err) {
      console.error('Failed to fetch messages:', err);
    } finally {
      if (!silent) setLoadingMessages(false);
    }
  };

  // Initial fetch on mount & search
  useEffect(() => {
    fetchStudents();
  }, [searchQuery, currentUser.id]);

  // When selected student changes
  useEffect(() => {
    if (selectedStudent) {
      fetchMessages(false);
    }
  }, [selectedStudent?._id]);

  // Polling every 3.5 seconds
  useEffect(() => {
    if (pollTimerRef.current) clearInterval(pollTimerRef.current);
    if (!selectedStudent?._id) return;

    pollTimerRef.current = setInterval(() => {
      fetchMessages(true);
      fetchStudents(true);
    }, 3500);

    return () => {
      if (pollTimerRef.current) clearInterval(pollTimerRef.current);
    };
  }, [selectedStudent?._id, currentUser.id]);

  // Scroll to bottom on messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const formatFileSize = (bytes) => {
    if (!bytes || bytes === 0) return '';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const handleFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 25 * 1024 * 1024) {
      alert('File size exceeds 25MB limit.');
      return;
    }

    const isImage = file.type.startsWith('image/');
    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    if (!isImage && !isPdf) {
      alert('Only image files (JPG, PNG, GIF, WEBP) and PDF documents are allowed.');
      return;
    }

    setSelectedFile(file);
    if (isImage) {
      setFilePreview(URL.createObjectURL(file));
    } else {
      setFilePreview(null);
    }
  };

  const handleRemoveSelectedFile = () => {
    setSelectedFile(null);
    if (filePreview) {
      URL.revokeObjectURL(filePreview);
      setFilePreview(null);
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // Send reply
  const handleSendMessage = async (e) => {
    if (e) e.preventDefault();
    const cleanText = messageText.trim();
    if ((!cleanText && !selectedFile) || !selectedStudent || sending) return;

    setSending(true);

    let uploadedMeta = null;
    if (selectedFile) {
      setUploadingFile(true);
      try {
        const formData = new FormData();
        formData.append('file', selectedFile);
        const upRes = await fetch(`${API_CONFIG.API_URL}/chat/upload`, {
          method: 'POST',
          body: formData
        });
        const upData = await upRes.json();
        if (!upData.success || !upData.data) {
          throw new Error(upData.message || 'File upload failed');
        }
        uploadedMeta = upData.data;
      } catch (uploadErr) {
        alert(uploadErr.message || 'Failed to upload attachment');
        setSending(false);
        setUploadingFile(false);
        return;
      }
      setUploadingFile(false);
    }

    const tempMsg = {
      _id: `temp-${Date.now()}`,
      senderId: currentUser.id,
      senderModel: currentUser.type === 'admin' ? 'Admin' : 'Employee',
      senderName: currentUser.name,
      senderRole: currentUser.type === 'admin' ? 'admin' : 'teacher',
      recipientId: selectedStudent._id,
      recipientModel: 'Student',
      recipientName: selectedStudent.name,
      recipientRole: 'student',
      subjectName: selectedStudent.enrolledSubjects?.[0] || 'Academic Mentorship',
      message: cleanText,
      fileUrl: uploadedMeta?.fileUrl || (filePreview || ''),
      fileName: uploadedMeta?.fileName || selectedFile?.name || '',
      fileType: uploadedMeta?.fileType || (selectedFile?.type?.startsWith('image/') ? 'image' : 'pdf'),
      fileSize: uploadedMeta?.fileSize || selectedFile?.size || 0,
      read: false,
      createdAt: new Date().toISOString()
    };

    setMessages(prev => [...prev, tempMsg]);
    setMessageText('');
    handleRemoveSelectedFile();

    try {
      const res = await fetch(`${API_CONFIG.API_URL}/chat/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          senderId: currentUser.id,
          senderModel: currentUser.type === 'admin' ? 'Admin' : 'Employee',
          senderName: currentUser.name,
          senderRole: currentUser.type === 'admin' ? 'admin' : 'teacher',
          recipientId: selectedStudent._id,
          recipientModel: 'Student',
          recipientName: selectedStudent.name,
          recipientRole: 'student',
          subjectName: selectedStudent.enrolledSubjects?.[0] || 'Academic Mentorship',
          message: cleanText,
          fileUrl: uploadedMeta?.fileUrl || '',
          fileName: uploadedMeta?.fileName || '',
          fileType: uploadedMeta?.fileType || '',
          fileSize: uploadedMeta?.fileSize || 0
        })
      });
      const data = await res.json();
      if (data.success && data.data) {
        setMessages(prev => prev.map(m => (m._id === tempMsg._id ? data.data : m)));
        fetchStudents(true);
      }
    } catch (err) {
      console.error('Error sending message:', err);
    } finally {
      setSending(false);
      setUploadingFile(false);
    }
  };

  // Counts
  const messagedCount = useMemo(() => {
    return students.filter(s => Boolean(s.lastMessage)).length;
  }, [students]);

  const unreadCount = useMemo(() => {
    return students.filter(s => (s.unreadCount || 0) > 0).length;
  }, [students]);

  // Available grades extracted dynamically from students
  const availableGrades = useMemo(() => {
    const gradesSet = new Set();
    students.forEach(s => {
      if (s.grade && s.grade.trim()) {
        gradesSet.add(s.grade.trim());
      }
    });
    return Array.from(gradesSet).sort((a, b) => {
      const numA = parseInt(a.replace(/\D/g, ''), 10) || 0;
      const numB = parseInt(b.replace(/\D/g, ''), 10) || 0;
      if (numA !== numB) return numA - numB;
      return a.localeCompare(b);
    });
  }, [students]);

  // Available subjects extracted dynamically from students
  const availableSubjects = useMemo(() => {
    const subjSet = new Set();
    students.forEach(s => {
      (s.enrolledSubjects || []).forEach(sub => {
        if (sub && sub.trim()) subjSet.add(sub.trim());
      });
    });
    return Array.from(subjSet).sort();
  }, [students]);

  // Check if any filter is active
  const hasActiveFilters = filterTab !== 'all' || selectedGrade !== 'all' || selectedSubject !== 'all' || Boolean(searchQuery.trim());

  // Reset all filters to default
  const handleResetFilters = () => {
    setFilterTab('all');
    setSelectedGrade('all');
    setSelectedSubject('all');
    setSearchQuery('');
  };

  // Filter students by tab, grade, subject, and search query
  const filteredStudents = useMemo(() => {
    return students.filter(s => {
      // 1. Tab filter: 'all' | 'messaged' | 'unread'
      if (filterTab === 'messaged' && !s.lastMessage) return false;
      if (filterTab === 'unread' && (!s.unreadCount || s.unreadCount <= 0)) return false;

      // 2. Grade filter
      if (selectedGrade !== 'all' && (s.grade || '').trim().toLowerCase() !== selectedGrade.trim().toLowerCase()) {
        return false;
      }

      // 3. Subject filter
      if (selectedSubject !== 'all') {
        const studentSubjects = (s.enrolledSubjects || []).map(sub => sub.trim().toLowerCase());
        if (!studentSubjects.includes(selectedSubject.trim().toLowerCase())) {
          return false;
        }
      }

      // 4. Client-side search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchesName = (s.name || '').toLowerCase().includes(q);
        const matchesId = (s.studentId || '').toLowerCase().includes(q);
        const matchesGrade = (s.grade || '').toLowerCase().includes(q);
        const matchesEmail = (s.email || '').toLowerCase().includes(q);
        const matchesSubject = (s.enrolledSubjects || []).some(sub => sub.toLowerCase().includes(q));
        if (!matchesName && !matchesId && !matchesGrade && !matchesEmail && !matchesSubject) {
          return false;
        }
      }

      return true;
    });
  }, [students, filterTab, selectedGrade, selectedSubject, searchQuery]);

  // Keep selected student synchronized when changing filter dropdowns or tabs
  useEffect(() => {
    if (filteredStudents.length > 0) {
      const stillInList = filteredStudents.some(s => s._id === selectedStudent?._id);
      if (!stillInList) {
        setSelectedStudent(filteredStudents[0]);
      }
    }
  }, [filterTab, selectedGrade, selectedSubject]);

  const formatMessageTime = (isoString) => {
    if (!isoString) return '';
    const date = new Date(isoString);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const formatMessageDate = (isoString) => {
    if (!isoString) return '';
    const date = new Date(isoString);
    const today = new Date();
    if (date.toDateString() === today.toDateString()) return 'Today';
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    if (date.toDateString() === yesterday.toDateString()) return 'Yesterday';
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  return (
    <div className="admin-chat-layout">
      <Sidebar />
      <div className="admin-chat-content-pane">
        <Topbar />

        <div className="admin-chat-inner">
          {/* Header */}
          <div className="admin-chat-top-header">
            <div>
              <div className="admin-chat-badge-row">
                <span className="admin-chat-role-pill">
                  {currentUser.role} Portal
                </span>
                <span className="admin-chat-live-indicator">
                  <span className="admin-chat-dot"></span> Live Chat Support
                </span>
              </div>
              <h1 className="admin-chat-title">Student Consultation & Messages</h1>
              <p className="admin-chat-subtitle">
                Communicate directly with registered students, answer academic questions, and send study advice.
              </p>
            </div>
          </div>

          {/* Chat Container */}
          <div className="admin-chat-main-card">
            {/* Left Column: Student Directory */}
            <aside className="admin-chat-left-col">
              {/* Search Bar */}
              <div className="admin-chat-search-section">
                <div className="admin-chat-input-wrapper">
                  <svg className="admin-search-icon" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                  <input
                    type="text"
                    placeholder="Search by ID, name, grade, subject..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="admin-search-input"
                  />
                  {searchQuery && (
                    <button onClick={() => setSearchQuery('')} className="admin-search-clear">✕</button>
                  )}
                </div>

                {/* Filter Tabs */}
                <div className="admin-chat-filter-tabs">
                  <button
                    type="button"
                    onClick={() => setFilterTab('all')}
                    className={`admin-filter-tab ${filterTab === 'all' ? 'active' : ''}`}
                    title="All registered students"
                  >
                    All ({students.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setFilterTab('messaged')}
                    className={`admin-filter-tab ${filterTab === 'messaged' ? 'active' : ''}`}
                    title="Students with active messages"
                  >
                    Messaged ({messagedCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => setFilterTab('unread')}
                    className={`admin-filter-tab ${filterTab === 'unread' ? 'active' : ''}`}
                    title="Students with unread messages"
                  >
                    Unread ({unreadCount})
                  </button>
                </div>

                {/* Filter Dropdowns for Grade & Subject */}
                <div className="admin-chat-filter-controls">
                  <div className="admin-filter-dropdowns-row">
                    <div className="admin-filter-select-wrapper">
                      <select
                        value={selectedGrade}
                        onChange={(e) => setSelectedGrade(e.target.value)}
                        className={`admin-filter-select ${selectedGrade !== 'all' ? 'is-active' : ''}`}
                        title="Filter by Grade"
                      >
                        <option value="all">All Grades</option>
                        {availableGrades.map((g) => (
                          <option key={g} value={g}>{g}</option>
                        ))}
                      </select>
                    </div>

                    <div className="admin-filter-select-wrapper">
                      <select
                        value={selectedSubject}
                        onChange={(e) => setSelectedSubject(e.target.value)}
                        className={`admin-filter-select ${selectedSubject !== 'all' ? 'is-active' : ''}`}
                        title="Filter by Subject"
                      >
                        <option value="all">All Subjects</option>
                        {availableSubjects.map((sub) => (
                          <option key={sub} value={sub}>{sub}</option>
                        ))}
                      </select>
                    </div>

                    {hasActiveFilters && (
                      <button
                        type="button"
                        onClick={handleResetFilters}
                        className="admin-filter-clear-btn"
                        title="Reset all filters"
                      >
                        Clear
                      </button>
                    )}
                  </div>

                  {hasActiveFilters && (
                    <div className="admin-filter-status-info">
                      <span>Filtered: <strong className="admin-filter-status-count">{filteredStudents.length}</strong> of {students.length} students</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Student List */}
              <div className="admin-students-list">
                {loadingStudents ? (
                  <div className="admin-chat-loading-box">
                    <div className="admin-chat-spinner"></div>
                    <p>Loading student contacts...</p>
                  </div>
                ) : filteredStudents.length === 0 ? (
                  <div className="admin-chat-empty-box">
                    <svg className="w-9 h-9 mx-auto text-slate-300 mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                    </svg>
                    <p className="font-semibold text-slate-700">No students match filter</p>
                    <p className="text-xs text-slate-400">Try changing the grade, subject, or tab filter</p>
                    {hasActiveFilters && (
                      <button
                        type="button"
                        onClick={handleResetFilters}
                        className="admin-empty-reset-btn"
                      >
                        Reset All Filters
                      </button>
                    )}
                  </div>
                ) : (
                  filteredStudents.map((student) => {
                    const isSelected = selectedStudent?._id === student._id;
                    const initials = (student.name || 'S')
                      .split(' ')
                      .map(n => n[0])
                      .slice(0, 2)
                      .join('')
                      .toUpperCase();

                    return (
                      <button
                        key={student._id}
                        type="button"
                        onClick={() => setSelectedStudent(student)}
                        className={`admin-student-card ${isSelected ? 'selected' : ''}`}
                      >
                        <div className="relative shrink-0">
                          <div className="admin-student-avatar">
                            {student.profileImage ? (
                              <img
                                src={getImageUrl(student.profileImage)}
                                alt=""
                                className="admin-avatar-img"
                                onError={(e) => {
                                  e.currentTarget.style.display = 'none';
                                  if (e.currentTarget.nextElementSibling) {
                                    e.currentTarget.nextElementSibling.style.display = 'flex';
                                  }
                                }}
                              />
                            ) : null}
                            <span
                              className="admin-avatar-fallback"
                              style={{ display: student.profileImage ? 'none' : 'flex' }}
                            >
                              {initials}
                            </span>
                          </div>
                          <span className="admin-student-online-dot"></span>
                        </div>

                        <div className="admin-student-info">
                          <div className="admin-student-header-line">
                            <span className="admin-student-name truncate">{student.name}</span>
                            {student.lastMessage && (
                              <span className="admin-student-time">
                                {formatMessageTime(student.lastMessage.createdAt)}
                              </span>
                            )}
                          </div>

                          <div className="admin-student-badges">
                            <span className="admin-id-pill">{student.studentId || 'ID'}</span>
                            <span className="admin-grade-pill">{student.grade || 'General'}</span>
                            {student.enrolledSubjects?.length > 0 && (
                              <span
                                className="admin-subject-pill"
                                title={student.enrolledSubjects.join(', ')}
                              >
                                {student.enrolledSubjects[0]}
                                {student.enrolledSubjects.length > 1 ? ` +${student.enrolledSubjects.length - 1}` : ''}
                              </span>
                            )}
                          </div>

                          <div className="admin-student-msg-line">
                            <p className="admin-last-msg truncate">
                              {student.lastMessage ? (
                                student.lastMessage.message
                              ) : (
                                <span className="admin-msg-placeholder">No messages yet</span>
                              )}
                            </p>
                            {student.unreadCount > 0 && (
                              <span className="admin-unread-count">
                                {student.unreadCount}
                              </span>
                            )}
                          </div>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </aside>

            {/* Right Column: Chat Window */}
            <main className="admin-chat-right-col">
              {selectedStudent ? (
                <>
                  {/* Chat Conversation Header */}
                  <div className="admin-conv-header">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="admin-conv-avatar">
                        {selectedStudent.profileImage ? (
                          <img
                            src={getImageUrl(selectedStudent.profileImage)}
                            alt=""
                            className="admin-avatar-img"
                            onError={(e) => {
                              e.currentTarget.style.display = 'none';
                              if (e.currentTarget.nextElementSibling) {
                                e.currentTarget.nextElementSibling.style.display = 'flex';
                              }
                            }}
                          />
                        ) : null}
                        <span
                          className="admin-avatar-fallback"
                          style={{ display: selectedStudent.profileImage ? 'none' : 'flex' }}
                        >
                          {(selectedStudent.name || 'S')
                            .split(' ')
                            .map(n => n[0])
                            .slice(0, 2)
                            .join('')
                            .toUpperCase()}
                        </span>
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <h2 className="admin-conv-name truncate">{selectedStudent.name}</h2>
                          <span className="admin-conv-id-badge">{selectedStudent.studentId}</span>
                          <span className="admin-conv-grade-badge">{selectedStudent.grade}</span>
                        </div>
                        <div className="admin-conv-details">
                          <span>Email: {selectedStudent.email || 'N/A'}</span>
                          {selectedStudent.enrolledSubjects?.length > 0 && (
                            <>
                              <span>•</span>
                              <span>Enrolled: {selectedStudent.enrolledSubjects.join(', ')}</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Messages Flow */}
                  <div className="admin-messages-flow">
                    {loadingMessages ? (
                      <div className="admin-chat-loading-box">
                        <div className="admin-chat-spinner"></div>
                        <p>Loading conversation...</p>
                      </div>
                    ) : messages.length === 0 ? (
                      <div className="admin-conv-empty-state">
                        <div className="w-12 h-12 rounded-2xl bg-sky-50 text-sky-600 flex items-center justify-center mx-auto mb-2">
                          <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                          </svg>
                        </div>
                        <h3 className="font-bold text-slate-800">
                          Direct Chat with {selectedStudent.name}
                        </h3>
                        <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
                          No messages yet between you and this student. Send an introductory note, feedback, or reply to their questions.
                        </p>
                      </div>
                    ) : (
                      <>
                        {messages.map((msg, index) => {
                          const isMe = msg.senderId === currentUser.id || (currentUser.type === 'admin' && msg.senderRole === 'admin');
                          const showDateDivider =
                            index === 0 ||
                            formatMessageDate(msg.createdAt) !== formatMessageDate(messages[index - 1]?.createdAt);

                          return (
                            <React.Fragment key={msg._id || index}>
                              {showDateDivider && (
                                <div className="admin-chat-date-sep">
                                  <span>{formatMessageDate(msg.createdAt)}</span>
                                </div>
                              )}

                              <div className={`admin-msg-row ${isMe ? 'my-row' : 'student-row'}`}>
                                {!isMe && (
                                  <div className="admin-msg-avatar" title={msg.senderName}>
                                    {(msg.senderName || selectedStudent.name || 'S')[0]}
                                  </div>
                                )}

                                <div className="admin-msg-bubble-wrap">
                                  <span className="admin-msg-author">
                                    {isMe
                                      ? `${currentUser.name} (${currentUser.role || 'Admin'})`
                                      : msg.senderRole === 'student'
                                        ? `${msg.senderName || selectedStudent.name} (Student)`
                                        : `${msg.senderName} (${msg.senderRole || 'Teacher'})`}
                                  </span>

                                  <div className="admin-msg-bubble">
                                    {/* Attachment: Image */}
                                    {msg.fileUrl && (msg.fileType === 'image' || (!msg.fileType && msg.fileUrl.match(/\.(jpg|jpeg|png|gif|webp)$/i))) && (
                                      <div className="admin-chat-img-wrap">
                                        <img
                                          src={getImageUrl(msg.fileUrl)}
                                          alt={msg.fileName || 'Attachment'}
                                          className="admin-chat-img"
                                          onClick={() => window.open(getImageUrl(msg.fileUrl), '_blank')}
                                          title="Click to view full image"
                                        />
                                      </div>
                                    )}

                                    {/* Attachment: PDF */}
                                    {msg.fileUrl && (msg.fileType === 'pdf' || (!msg.fileType && msg.fileUrl.match(/\.pdf$/i))) && (
                                      <a
                                        href={getImageUrl(msg.fileUrl)}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="admin-chat-pdf-card"
                                        title="Click to view / download PDF"
                                      >
                                        <div className="admin-pdf-icon-wrap">
                                          <svg className="w-5 h-5 text-red-500" viewBox="0 0 24 24" fill="currentColor">
                                            <path d="M14 2H6c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z"/>
                                          </svg>
                                        </div>
                                        <div className="admin-pdf-info">
                                          <span className="admin-pdf-name truncate">{msg.fileName || 'Document.pdf'}</span>
                                          <span className="admin-pdf-size">
                                            {msg.fileSize ? formatFileSize(msg.fileSize) : 'PDF Document'} • View / Download
                                          </span>
                                        </div>
                                        <div className="admin-pdf-download-btn">
                                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                                          </svg>
                                        </div>
                                      </a>
                                    )}

                                    {msg.message && <p className="admin-msg-text">{msg.message}</p>}
                                    <div className="admin-msg-meta">
                                      <span>{formatMessageTime(msg.createdAt)}</span>
                                      {isMe && (
                                        <span title={msg.read ? 'Seen by student' : 'Delivered'}>
                                          {msg.read ? '✓✓ Seen' : '✓ Sent'}
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              </div>
                            </React.Fragment>
                          );
                        })}
                        <div ref={messagesEndRef} />
                      </>
                    )}
                  </div>

                  {/* Input Box */}
                  <form onSubmit={handleSendMessage} className="admin-chat-footer">
                    {/* File Staging Preview Bar */}
                    {selectedFile && (
                      <div className="admin-attachment-preview-bar">
                        {filePreview ? (
                          <img src={filePreview} alt="Preview" className="admin-preview-thumb" />
                        ) : (
                          <div className="admin-preview-pdf-badge">
                            <svg className="w-5 h-5 mb-0.5" viewBox="0 0 24 24" fill="currentColor">
                              <path d="M14 2H6c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z"/>
                            </svg>
                            PDF
                          </div>
                        )}
                        <div className="admin-preview-details">
                          <div className="admin-preview-filename truncate">{selectedFile.name}</div>
                          <div className="admin-preview-meta">
                            {formatFileSize(selectedFile.size)} • Ready to send
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={handleRemoveSelectedFile}
                          className="admin-preview-remove-btn"
                          title="Remove attachment"
                        >
                          ✕
                        </button>
                      </div>
                    )}

                    <div className="admin-chat-input-box">
                      <input
                        type="file"
                        ref={fileInputRef}
                        accept="image/*,.pdf,application/pdf"
                        onChange={handleFileSelect}
                        style={{ display: 'none' }}
                      />

                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="admin-chat-attach-btn"
                        title="Attach Image or PDF"
                      >
                        <svg width="17" height="17" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
                        </svg>
                      </button>

                      <textarea
                        rows="1"
                        placeholder={`Reply to ${selectedStudent.name}... (Press Enter to send)`}
                        value={messageText}
                        onChange={(e) => setMessageText(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && !e.shiftKey) {
                            e.preventDefault();
                            handleSendMessage();
                          }
                        }}
                        className="admin-chat-textarea"
                      />
                      <button
                        type="submit"
                        disabled={(!messageText.trim() && !selectedFile) || sending || uploadingFile}
                        className="admin-chat-send-btn"
                        title="Send Message"
                      >
                        {sending || uploadingFile ? (
                          <div className="admin-btn-spinner"></div>
                        ) : (
                          <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                          </svg>
                        )}
                      </button>
                    </div>
                  </form>
                </>
              ) : (
                <div className="admin-no-student-selected">
                  <div className="w-16 h-16 rounded-3xl bg-slate-100 flex items-center justify-center text-slate-400 mb-3 shadow-inner">
                    <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
                    </svg>
                  </div>
                  <h3 className="text-lg font-bold text-slate-800">Select a Student</h3>
                  <p className="text-xs text-slate-500 max-w-xs mt-1">
                    Choose a student from the directory to review their inquiries and reply.
                  </p>
                </div>
              )}
            </main>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminChatPage;
