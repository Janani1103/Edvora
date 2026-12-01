import React, { useState } from 'react';
import { ArrowRight, ArrowLeft, CheckCircle2 } from 'lucide-react';

const DEFAULT_TEACHERS = [
  { id: 't1', name: 'Mr. Perera', subject: 'Maths' },
  { id: 't2', name: 'Ms. Silva', subject: 'Science' },
  { id: 't3', name: 'Mrs. Kumari', subject: 'English' },
  { id: 't4', name: 'Mr. Bandara', subject: 'ICT' },
  { id: 't5', name: 'Mr. Jayasinghe', subject: 'Maths' },
];

const DEFAULT_SUBJECTS = ['Maths', 'Science', 'English', 'ICT', 'Sinhala', 'Tamil Literature'];
const CLASS_OPTIONS = ['6', '7', '8', '9', '10', '11', '12', '13'];
const STORAGE_KEY = 'edvora_teacher_allocations';

const getTeachersPool = () => {
  try {
    const raw = localStorage.getItem('edvora_teachers_list');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.map((t) => ({ id: t.id, name: t.name, subject: t.primaryAttr || '' }));
      }
    }
  } catch {
    // ignore
  }
  return DEFAULT_TEACHERS;
};

const getSubjectsPool = () => {
  try {
    const raw = localStorage.getItem('edvora_subjects');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.map((s) => s.name);
      }
    }
  } catch {
    // ignore
  }
  return DEFAULT_SUBJECTS;
};

export default function TeacherAllocationView() {
  const teachersPool = getTeachersPool();
  const subjectsPool = getSubjectsPool();

  const [selectedClass, setSelectedClass] = useState('10');
  const [selectedSubject, setSelectedSubject] = useState(subjectsPool[0] || 'Maths');
  const [allocations, setAllocations] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : { '10__Maths': ['t1'] };
    } catch {
      return { '10__Maths': ['t1'] };
    }
  });

  const [pickedAvailable, setPickedAvailable] = useState('');
  const [pickedAssigned, setPickedAssigned] = useState('');
  const [notice, setNotice] = useState('');

  const key = `${selectedClass}__${selectedSubject}`;
  const assignedIds = allocations[key] || [];
  const assignedTeachers = teachersPool.filter((t) => assignedIds.includes(t.id));
  const availableTeachers = teachersPool.filter((t) => !assignedIds.includes(t.id));

  const persist = (next) => {
    setAllocations(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const handleAssign = () => {
    const targetId = pickedAvailable || availableTeachers[0]?.id;
    if (!targetId) return;
    const nextIds = [...assignedIds, targetId];
    persist({ ...allocations, [key]: nextIds });
    setPickedAvailable('');
    const tName = teachersPool.find((t) => t.id === targetId)?.name;
    setNotice(`Assigned ${tName} to Grade ${selectedClass} · ${selectedSubject}.`);
  };

  const handleRemove = (idToRemove) => {
    const targetId = idToRemove || pickedAssigned || assignedTeachers[0]?.id;
    if (!targetId) return;
    const nextIds = assignedIds.filter((id) => id !== targetId);
    persist({ ...allocations, [key]: nextIds });
    setPickedAssigned('');
    const tName = teachersPool.find((t) => t.id === targetId)?.name;
    setNotice(`Removed ${tName} from Grade ${selectedClass} · ${selectedSubject}.`);
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-slate-900 tracking-tight">
          Class &amp; Batch › Teacher Allocation
        </h1>
        <p className="text-xs text-slate-500">
          Assign or remove teachers for each class grade and subject.
        </p>
      </div>

      {notice && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* Class & Subject Selectors */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-wrap items-center gap-4 text-xs">
        <div className="flex items-center gap-2">
          <label className="font-bold text-slate-700">Class:</label>
          <select
            value={selectedClass}
            onChange={(e) => {
              setSelectedClass(e.target.value);
              setPickedAvailable('');
              setPickedAssigned('');
            }}
            className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 font-semibold text-slate-800"
          >
            {CLASS_OPTIONS.map((c) => (
              <option key={c} value={c}>Grade {c}</option>
            ))}
          </select>
        </div>
        <div className="flex items-center gap-2">
          <label className="font-bold text-slate-700">Subject:</label>
          <select
            value={selectedSubject}
            onChange={(e) => {
              setSelectedSubject(e.target.value);
              setPickedAvailable('');
              setPickedAssigned('');
            }}
            className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 font-semibold text-slate-800"
          >
            {subjectsPool.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Dual Allocation Panels */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Available Teachers */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Available Teachers ({availableTeachers.length})
            </div>
            <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden text-xs">
              {availableTeachers.map((t) => (
                <label
                  key={t.id}
                  className={`p-3 flex items-center justify-between cursor-pointer hover:bg-slate-50 ${
                    pickedAvailable === t.id ? 'bg-indigo-50/70' : ''
                  }`}
                >
                  <span className="flex items-center gap-2.5 font-semibold text-slate-800">
                    <input
                      type="radio"
                      name="availTeacher"
                      checked={pickedAvailable === t.id}
                      onChange={() => setPickedAvailable(t.id)}
                    />
                    {t.name}
                  </span>
                  <span className="text-[11px] text-slate-400">{t.subject}</span>
                </label>
              ))}
              {availableTeachers.length === 0 && (
                <div className="p-4 text-center text-slate-400">All teachers assigned.</div>
              )}
            </div>
          </div>

          <button
            type="button"
            disabled={availableTeachers.length === 0}
            onClick={handleAssign}
            className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5"
          >
            Assign <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Assigned Teachers */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Assigned Teachers ({assignedTeachers.length})
            </div>
            <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden text-xs">
              {assignedTeachers.map((t) => (
                <div
                  key={t.id}
                  onClick={() => setPickedAssigned(t.id)}
                  className={`p-3 flex items-center justify-between cursor-pointer hover:bg-slate-50 ${
                    pickedAssigned === t.id ? 'bg-emerald-50/60' : ''
                  }`}
                >
                  <span className="flex items-center gap-2 font-semibold text-slate-900">
                    <span className="w-2 h-2 rounded-full bg-emerald-500" />
                    {t.name}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleRemove(t.id);
                    }}
                    className="px-2.5 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-md font-semibold inline-flex items-center gap-1 text-[11px]"
                  >
                    <ArrowLeft className="w-3 h-3" /> Remove
                  </button>
                </div>
              ))}
              {assignedTeachers.length === 0 && (
                <div className="p-4 text-center text-slate-400">
                  No teachers assigned to Grade {selectedClass} · {selectedSubject} yet.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
