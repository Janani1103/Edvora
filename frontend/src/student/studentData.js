export const STUDENT_COURSES = [
  { id: 'maths', name: 'Maths', teacher: 'Mr. Perera', modulesDone: 4, modulesTotal: 6, lessonsDone: 18, lessonsTotal: 26, avgScore: 78, progress: 70, schedule: 'Mon / Wed / Fri', attendance: 92 },
  { id: 'science', name: 'Science', teacher: 'Ms. Silva', modulesDone: 2, modulesTotal: 5, lessonsDone: 10, lessonsTotal: 22, avgScore: 65, progress: 45, schedule: 'Tue / Thu', attendance: 88 },
  { id: 'english', name: 'English', teacher: 'Mrs. Kumari', modulesDone: 4, modulesTotal: 5, lessonsDone: 20, lessonsTotal: 24, avgScore: 82, progress: 80, schedule: 'Mon / Thu', attendance: 96 },
  { id: 'ict', name: 'ICT', teacher: 'Mr. Bandara', modulesDone: 1, modulesTotal: 4, lessonsDone: 6, lessonsTotal: 20, avgScore: 58, progress: 30, schedule: 'Fri', attendance: 90 },
];

export const STUDENT_UPCOMING_CLASSES = [
  { id: 'uc1', when: 'Today 10:00', subject: 'Maths', teacher: 'Mr. Perera', mode: 'Online', location: 'Zoom' },
  { id: 'uc2', when: 'Today 13:00', subject: 'Science', teacher: 'Ms. Silva', mode: 'Physical', location: 'Room 5' },
  { id: 'uc3', when: 'Tomorrow 08:00', subject: 'English', teacher: 'Mrs. Kumari', mode: 'Physical', location: 'Room 2' },
];

export const STUDENT_ASSIGNMENTS = [
  { id: 'hw3', title: 'HW-3 · Quadratic Equations', subject: 'Maths', due: 'Today 23:59', status: 'Not started', urgency: 'red', marks: '—/20' },
  { id: 'hw2', title: 'HW-2 · Essay Writing', subject: 'English', due: 'Tomorrow', status: 'Draft saved', urgency: 'yellow', marks: '—/20' },
  { id: 'q1', title: 'Quiz · Binary Numbers', subject: 'ICT', due: 'Fri', status: 'Not started', urgency: 'green', marks: '—/10' },
];

export const STUDENT_FEES = [
  { term: 'T1', amount: 5000, dueDate: '10 Jan', paid: 5000, status: 'Paid', receipt: '#P-001', method: 'Card', date: '10 Jan', overdueDays: 0 },
  { term: 'T2', amount: 5000, dueDate: '10 Apr', paid: 5000, status: 'Paid', receipt: '#P-002', method: 'Card', date: '10 Apr', overdueDays: 0 },
  { term: 'T3', amount: 5000, dueDate: '10 Jul', paid: 0, status: 'Due', receipt: '—', method: '—', date: '—', overdueDays: 15 },
];
