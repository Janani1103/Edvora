import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useStudent } from '../../context/StudentContext';
import API_CONFIG from '../../config/api';
import { getImageUrl } from '../../utils/imageUtils';
import './StudentChatPage.css';

export default function StudentChatPage() {
  const { studentUser } = useStudent();
  const [teachers, setTeachers] = useState([]);
  const [selectedTeacher, setSelectedTeacher] = useState(null);
  const [messages, setMessages] = useState([]);
  const [messageText, setMessageText] = useState('');
  const [loadingTeachers, setLoadingTeachers] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sending, setSending] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterTab, setFilterTab] = useState('all'); // 'all' | 'my' | 'unread'
  const [selectedFile, setSelectedFile] = useState(null);
  const [filePreview, setFilePreview] = useState(null);
  const [uploadingFile, setUploadingFile] = useState(false);
  const fileInputRef = useRef(null);
  const messagesEndRef = useRef(null);
  const pollTimerRef = useRef(null);

  // Resolved current student details
  const currentStudent = useMemo(() => {
    if (studentUser && studentUser._id) return studentUser;
    try {
      const saved = localStorage.getItem('studentUser') || localStorage.getItem('student');
      if (saved) return JSON.parse(saved);
    } catch (_) {}
    return {
      _id: '6ab3690547251b20ca4f9179', // Fallback to Shenal Perera demo
      name: 'Shenal Perera',
      studentId: 'ID0001',
      role: 'student'
    };
  }, [studentUser]);

  // Fetch teachers list
  const fetchTeachers = async (silent = false) => {
    if (!silent) setLoadingTeachers(true);
    try {
      const studentIdParam = currentStudent?._id || currentStudent?.studentId || '';
      const res = await fetch(`${API_CONFIG.API_URL}/chat/teachers?studentId=${encodeURIComponent(studentIdParam)}`);
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        setTeachers(data.data);
        // If no teacher selected yet, default to first "My Teacher" or first in list
        if (!selectedTeacher && data.data.length > 0) {
          const defaultT = data.data.find(t => t.isMyTeacher) || data.data[0];
          setSelectedTeacher(defaultT);
        }
      }
    } catch (err) {
      console.error('Failed to fetch teachers:', err);
    } finally {
      if (!silent) setLoadingTeachers(false);
    }
  };

  // Fetch messages between student and selected teacher
  const fetchMessages = async (silent = false) => {
    if (!selectedTeacher || !currentStudent?._id) return;
    if (!silent) setLoadingMessages(true);
    try {
      const res = await fetch(
        `${API_CONFIG.API_URL}/chat/messages?user1=${currentStudent._id}&user2=${selectedTeacher._id}`
      );
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        setMessages(data.data);
      }

      // Mark messages as read
      await fetch(`${API_CONFIG.API_URL}/chat/read`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          recipientId: currentStudent._id,
          senderId: selectedTeacher._id
        })
      });

      // Update teacher unread counter in list
      setTeachers(prev =>
        prev.map(t => (t._id === selectedTeacher._id ? { ...t, unreadCount: 0 } : t))
      );
    } catch (err) {
      console.error('Failed to fetch messages:', err);
    } finally {
      if (!silent) setLoadingMessages(false);
    }
  };

  // Initial load
  useEffect(() => {
    fetchTeachers();
  }, [currentStudent?._id]);

  // Fetch messages when teacher changes
  useEffect(() => {
    if (selectedTeacher) {
      fetchMessages(false);
    }
  }, [selectedTeacher?._id]);

  // Setup live polling every 3.5 seconds
  useEffect(() => {
    if (pollTimerRef.current) clearInterval(pollTimerRef.current);
    if (!selectedTeacher?._id) return;

    pollTimerRef.current = setInterval(() => {
      fetchMessages(true);
      fetchTeachers(true);
    }, 3500);

    return () => {
      if (pollTimerRef.current) clearInterval(pollTimerRef.current);
    };
  }, [selectedTeacher?._id, currentStudent?._id]);

  // Scroll to bottom when messages update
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

  // Send message
  const handleSendMessage = async (e) => {
    if (e) e.preventDefault();
    const cleanText = messageText.trim();
    if ((!cleanText && !selectedFile) || !selectedTeacher || !currentStudent?._id || sending) return;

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

    const isRecipientAdmin = selectedTeacher.isAdmin || selectedTeacher.role === 'admin' || selectedTeacher.model === 'Admin';
    const tempMsg = {
      _id: `temp-${Date.now()}`,
      senderId: currentStudent._id,
      senderModel: 'Student',
      senderName: currentStudent.name || 'Student',
      senderRole: 'student',
      recipientId: selectedTeacher._id,
      recipientModel: isRecipientAdmin ? 'Admin' : 'Employee',
      recipientName: selectedTeacher.name,
      recipientRole: isRecipientAdmin ? 'admin' : 'teacher',
      subjectName: selectedTeacher.primarySubject || '',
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
          senderId: currentStudent._id,
          senderModel: 'Student',
          senderName: currentStudent.name || 'Student',
          senderRole: 'student',
          recipientId: selectedTeacher._id,
          recipientModel: isRecipientAdmin ? 'Admin' : 'Employee',
          recipientName: selectedTeacher.name,
          recipientRole: isRecipientAdmin ? 'admin' : 'teacher',
          subjectName: selectedTeacher.primarySubject || '',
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
        fetchTeachers(true);
      }
    } catch (err) {
      console.error('Error sending message:', err);
    } finally {
      setSending(false);
      setUploadingFile(false);
    }
  };

  // Filtered teachers list
  const filteredTeachers = useMemo(() => {
    return teachers.filter(t => {
      const matchesSearch =
        (t.name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (t.primarySubject || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (t.subjects || []).some(s => s.toLowerCase().includes(searchQuery.toLowerCase()));

      if (!matchesSearch) return false;

      if (filterTab === 'my') return t.isMyTeacher;
      if (filterTab === 'unread') return t.unreadCount > 0;
      return true;
    });
  }, [teachers, searchQuery, filterTab]);

  const quickPrompts = [
    'Hello Teacher, I have a question about the latest lesson.',
    'Could you please clarify question #3 on the exam paper?',
    'Will there be extra revision materials before the next test?',
    'Thank you for the guidance, Teacher!'
  ];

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
    <div className="student-chat-page-wrapper">
      {/* Page Header */}
      <div className="student-chat-page-header">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-300">
              Direct Mentorship
            </span>
            <span className="text-xs text-slate-400">• Real-Time Updates</span>
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Teacher Chat & Consultation
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Send messages directly to your subject instructors and academic teachers for learning support.
          </p>
        </div>
      </div>

      {/* Main Chat Interface */}
      <div className="student-chat-container">
        {/* Left Column: Teacher Directory & Recent Conversations */}
        <aside className="student-chat-sidebar">
          {/* Search Box */}
          <div className="student-chat-search-wrap">
            <div className="relative">
              <svg
                className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <input
                type="text"
                placeholder="Search teachers or subjects..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="student-chat-search-input"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-600"
                >
                  ✕
                </button>
              )}
            </div>

            {/* Filter Tabs */}
            <div className="student-chat-tabs">
              <button
                type="button"
                onClick={() => setFilterTab('all')}
                className={`student-chat-tab ${filterTab === 'all' ? 'active' : ''}`}
              >
                All Teachers ({teachers.length})
              </button>
              <button
                type="button"
                onClick={() => setFilterTab('my')}
                className={`student-chat-tab ${filterTab === 'my' ? 'active' : ''}`}
              >
                My Subjects
              </button>
              <button
                type="button"
                onClick={() => setFilterTab('unread')}
                className={`student-chat-tab ${filterTab === 'unread' ? 'active' : ''}`}
              >
                Unread
              </button>
            </div>
          </div>

          {/* Teacher Contact List */}
          <div className="student-chat-contact-list">
            {loadingTeachers ? (
              <div className="student-chat-loading-state">
                <div className="student-chat-spinner"></div>
                <p>Loading teacher directory...</p>
              </div>
            ) : filteredTeachers.length === 0 ? (
              <div className="student-chat-empty-state">
                <svg className="w-10 h-10 mx-auto text-slate-300 dark:text-slate-600 mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
                <p className="font-semibold text-slate-700 dark:text-slate-300">No teachers found</p>
                <p className="text-xs text-slate-400">Try adjusting your search query</p>
              </div>
            ) : (
              filteredTeachers.map((teacher) => {
                const isSelected = selectedTeacher?._id === teacher._id;
                const initials = (teacher.name || 'T')
                  .split(' ')
                  .map(n => n[0])
                  .slice(0, 2)
                  .join('')
                  .toUpperCase();

                return (
                  <button
                    key={teacher._id}
                    type="button"
                    onClick={() => setSelectedTeacher(teacher)}
                    className={`student-teacher-item ${isSelected ? 'selected' : ''}`}
                  >
                    <div className="relative shrink-0">
                      <div className="student-teacher-avatar">
                        {teacher.profileImage ? (
                          <img
                            src={getImageUrl(teacher.profileImage)}
                            alt=""
                            className="student-avatar-img"
                            onError={(e) => {
                              e.currentTarget.style.display = 'none';
                              if (e.currentTarget.nextElementSibling) {
                                e.currentTarget.nextElementSibling.style.display = 'flex';
                              }
                            }}
                          />
                        ) : null}
                        <span
                          className="student-avatar-fallback"
                          style={{ display: teacher.profileImage ? 'none' : 'flex' }}
                        >
                          {initials}
                        </span>
                      </div>
                      <span className="student-teacher-online-dot" title="Active"></span>
                    </div>

                    <div className="student-teacher-info">
                      <div className="flex items-center justify-between gap-1">
                        <span className="student-teacher-name truncate">{teacher.name}</span>
                        {teacher.lastMessage && (
                          <span className="student-teacher-time">
                            {formatMessageTime(teacher.lastMessage.createdAt)}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 mt-0.5">
                        <span className="student-subject-tag truncate">
                          {teacher.primarySubject}
                        </span>
                        {teacher.isAdmin ? (
                          <span className="student-admin-badge" style={{ backgroundColor: '#e0f2fe', color: '#0369a1', fontSize: '0.675rem', fontWeight: 700, padding: '0.1rem 0.45rem', borderRadius: '4px' }}>
                            Admin Support
                          </span>
                        ) : teacher.isMyTeacher ? (
                          <span className="student-enrolled-badge" title="Enrolled Subject Teacher">
                            My Teacher
                          </span>
                        ) : null}
                      </div>

                      <div className="flex items-center justify-between gap-2 mt-1">
                        <p className="student-last-message truncate">
                          {teacher.lastMessage ? (
                            teacher.lastMessage.message
                          ) : (
                            <span className="italic text-slate-400 dark:text-slate-500">Tap to start conversation</span>
                          )}
                        </p>
                        {teacher.unreadCount > 0 && (
                          <span className="student-unread-badge">
                            {teacher.unreadCount}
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
        <main className="student-chat-window">
          {selectedTeacher ? (
            <>
              {/* Chat Header */}
              <div className="student-chat-header">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="student-teacher-avatar-header">
                    {selectedTeacher.profileImage ? (
                      <img
                        src={getImageUrl(selectedTeacher.profileImage)}
                        alt=""
                        className="student-avatar-img"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                          if (e.currentTarget.nextElementSibling) {
                            e.currentTarget.nextElementSibling.style.display = 'flex';
                          }
                        }}
                      />
                    ) : null}
                    <span
                      className="student-avatar-fallback"
                      style={{ display: selectedTeacher.profileImage ? 'none' : 'flex' }}
                    >
                      {(selectedTeacher.name || 'T')
                        .split(' ')
                        .map(n => n[0])
                        .slice(0, 2)
                        .join('')
                        .toUpperCase()}
                    </span>
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h2 className="text-base font-bold text-slate-900 dark:text-white truncate">
                        {selectedTeacher.name}
                      </h2>
                      {selectedTeacher.isMyTeacher && (
                        <span className="px-2 py-0.5 text-[11px] font-semibold rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                          Enrolled Teacher
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      <span>{selectedTeacher.primarySubject}</span>
                      <span>•</span>
                      <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium">
                        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                        Available for Consultation
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-400 hidden sm:inline">
                    Subject: <strong>{selectedTeacher.primarySubject}</strong>
                  </span>
                </div>
              </div>

              {/* Chat Messages Stream */}
              <div className="student-messages-stream">
                {loadingMessages ? (
                  <div className="student-messages-loading">
                    <div className="student-chat-spinner"></div>
                    <p>Loading messages...</p>
                  </div>
                ) : messages.length === 0 ? (
                  <div className="student-chat-intro-banner">
                    <div className="w-14 h-14 rounded-2xl bg-sky-100 dark:bg-sky-950/50 text-sky-600 dark:text-sky-400 flex items-center justify-center mx-auto mb-3 shadow-sm">
                      <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                      </svg>
                    </div>
                    <h3 className="text-base font-bold text-slate-800 dark:text-slate-200">
                      Start your conversation with {selectedTeacher.name}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto mt-1">
                      You can ask questions regarding {selectedTeacher.primarySubject}, request exam explanations, or seek study assistance anytime.
                    </p>

                    <div className="student-quick-prompts-grid">
                      {quickPrompts.map((prompt, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setMessageText(prompt)}
                          className="student-prompt-chip"
                        >
                          "{prompt}"
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <>
                    {messages.map((msg, index) => {
                      const isMe = msg.senderRole === 'student' || msg.senderId === currentStudent?._id;
                      const showDateDivider =
                        index === 0 ||
                        formatMessageDate(msg.createdAt) !== formatMessageDate(messages[index - 1]?.createdAt);

                      return (
                        <React.Fragment key={msg._id || index}>
                          {showDateDivider && (
                            <div className="student-chat-date-divider">
                              <span>{formatMessageDate(msg.createdAt)}</span>
                            </div>
                          )}

                          <div className={`student-bubble-row ${isMe ? 'my-message' : 'their-message'}`}>
                            {!isMe && (
                              <div className="student-bubble-avatar" title={msg.senderName}>
                                {(msg.senderName || selectedTeacher.name || 'T')[0]}
                              </div>
                            )}

                            <div className="student-bubble-wrapper">
                              {!isMe && (
                                <span className="student-bubble-sender-name">
                                  {msg.senderName || selectedTeacher.name} {msg.senderRole === 'admin' ? '(Admin Support)' : ''}
                                </span>
                              )}

                              <div className="student-message-bubble">
                                {/* Attachment: Image */}
                                {msg.fileUrl && (msg.fileType === 'image' || (!msg.fileType && msg.fileUrl.match(/\.(jpg|jpeg|png|gif|webp)$/i))) && (
                                  <div className="student-chat-img-wrap">
                                    <img
                                      src={getImageUrl(msg.fileUrl)}
                                      alt={msg.fileName || 'Attachment'}
                                      className="student-chat-img"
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
                                    className="student-chat-pdf-card"
                                    title="Click to view / download PDF"
                                  >
                                    <div className="student-pdf-icon-wrap">
                                      <svg className="w-5 h-5 text-red-500" viewBox="0 0 24 24" fill="currentColor">
                                        <path d="M14 2H6c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z"/>
                                      </svg>
                                    </div>
                                    <div className="student-pdf-info">
                                      <span className="student-pdf-name truncate">{msg.fileName || 'Document.pdf'}</span>
                                      <span className="student-pdf-size">
                                        {msg.fileSize ? formatFileSize(msg.fileSize) : 'PDF Document'} • View / Download
                                      </span>
                                    </div>
                                    <div className="student-pdf-download-btn">
                                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                                      </svg>
                                    </div>
                                  </a>
                                )}

                                {msg.message && <p className="student-message-content">{msg.message}</p>}
                                <div className="student-bubble-meta">
                                  <span>{formatMessageTime(msg.createdAt)}</span>
                                  {isMe && (
                                    <span className="student-check-status" title={msg.read ? 'Seen' : 'Delivered'}>
                                      {msg.read ? (
                                        <svg className="w-3.5 h-3.5 text-sky-200" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7M5 18l4 4L19 12" />
                                        </svg>
                                      ) : (
                                        <svg className="w-3.5 h-3.5 text-sky-300/80" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
                                        </svg>
                                      )}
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

              {/* Chat Input Bar */}
              <form onSubmit={handleSendMessage} className="student-chat-input-bar">
                {/* File Staging Preview Bar */}
                {selectedFile && (
                  <div className="student-attachment-preview-bar">
                    {filePreview ? (
                      <img src={filePreview} alt="Preview" className="student-preview-thumb" />
                    ) : (
                      <div className="student-preview-pdf-badge">
                        <svg className="w-5 h-5 mb-0.5" viewBox="0 0 24 24" fill="currentColor">
                          <path d="M14 2H6c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z"/>
                        </svg>
                        PDF
                      </div>
                    )}
                    <div className="student-preview-details">
                      <div className="student-preview-filename truncate">{selectedFile.name}</div>
                      <div className="student-preview-meta">
                        {formatFileSize(selectedFile.size)} • Ready to send
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleRemoveSelectedFile}
                      className="student-preview-remove-btn"
                      title="Remove attachment"
                    >
                      ✕
                    </button>
                  </div>
                )}

                <div className="student-input-container">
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
                    className="student-chat-attach-btn"
                    title="Attach Image or PDF"
                  >
                    <svg width="17" height="17" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
                    </svg>
                  </button>

                  <textarea
                    rows="1"
                    placeholder={`Type your message to ${selectedTeacher.name}... (Press Enter to send)`}
                    value={messageText}
                    onChange={(e) => setMessageText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        handleSendMessage();
                      }
                    }}
                    className="student-chat-textarea"
                  />

                  <button
                    type="submit"
                    disabled={(!messageText.trim() && !selectedFile) || sending || uploadingFile}
                    className="student-chat-send-btn"
                    title="Send Message (Enter)"
                  >
                    {sending || uploadingFile ? (
                      <div className="student-btn-spinner"></div>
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
            <div className="student-no-teacher-selected">
              <div className="w-16 h-16 rounded-3xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400 mb-3 shadow-inner">
                <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
                </svg>
              </div>
              <h3 className="text-lg font-bold text-slate-800 dark:text-slate-200">Select a Teacher</h3>
              <p className="text-xs text-slate-500 max-w-xs mt-1">
                Choose a teacher from the left panel to begin discussing your studies, exams, or homework.
              </p>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
