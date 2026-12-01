import React, { useState } from 'react';
import { Plus, Edit, Trash2, CheckCircle2, X } from 'lucide-react';

const INITIAL_YEARS = [];

const STORAGE_KEY = 'edvora_academic_years';

const formatDateLabel = (iso) => {
  if (!iso) return '—';
  const d = new Date(iso + 'T00:00:00');
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-US', { month: 'short', day: '2-digit' });
};

export default function AcademicYearsView() {
  const [years, setYears] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({ year: '', start: '', end: '' });
  const [notice, setNotice] = useState('');

  const persist = (next) => {
    setYears(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  };

  const openAdd = () => {
    setEditingId(null);
    setForm({ year: '2027', start: '2027-01-01', end: '2027-12-31' });
    setModalOpen(true);
  };

  const openEdit = (item) => {
    setEditingId(item.id);
    setForm({ year: item.year, start: item.start, end: item.end });
    setModalOpen(true);
  };

  const handleSave = (e) => {
    e.preventDefault();
    if (!form.year.trim() || !form.start || !form.end) return;

    if (editingId) {
      const next = years.map((y) =>
        y.id === editingId ? { ...y, year: form.year.trim(), start: form.start, end: form.end } : y
      );
      persist(next);
      setNotice(`Academic year ${form.year.trim()} updated.`);
    } else {
      const newEntry = {
        id: `${Date.now()}`,
        year: form.year.trim(),
        start: form.start,
        end: form.end,
        status: 'Archived',
      };
      persist([newEntry, ...years]);
      setNotice(`Academic year ${form.year.trim()} added.`);
    }
    setModalOpen(false);
  };

  const handleSetActive = (id) => {
    const next = years.map((y) => ({
      ...y,
      status: y.id === id ? 'Active' : 'Archived',
    }));
    persist(next);
    const activeYear = next.find((y) => y.id === id)?.year;
    setNotice(`Academic year ${activeYear} is now Active.`);
  };

  const handleDelete = (id) => {
    const target = years.find((y) => y.id === id);
    const next = years.filter((y) => y.id !== id);
    persist(next);
    if (target) setNotice(`Academic year ${target.year} removed.`);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            Institute Overview › Academic Years
          </h1>
          <p className="text-xs text-slate-500">
            Configure academic calendars, start/end dates, and the active institute year
          </p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm w-fit"
        >
          <Plus className="w-3.5 h-3.5" /> Add Year
        </button>
      </div>

      {notice && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold uppercase tracking-wider">
              <tr>
                <th className="p-3.5">Year</th>
                <th className="p-3.5">Start</th>
                <th className="p-3.5">End</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {years.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-slate-400">
                    No academic years defined yet. Click &quot;Add Year&quot; to configure your first session.
                  </td>
                </tr>
              ) : years.map((item) => {
                const isActive = item.status === 'Active';
                return (
                  <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="p-3.5 font-bold text-slate-900">{item.year}</td>
                    <td className="p-3.5">{formatDateLabel(item.start)}</td>
                    <td className="p-3.5">{formatDateLabel(item.end)}</td>
                    <td className="p-3.5">
                      {isActive ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-semibold text-[11px]">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" /> Active
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 font-semibold text-[11px]">
                          Archived
                        </span>
                      )}
                    </td>
                    <td className="p-3.5 text-right">
                      <div className="inline-flex items-center justify-end gap-2">
                        {!isActive && (
                          <button
                            type="button"
                            onClick={() => handleSetActive(item.id)}
                            className="px-2.5 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-md text-[11px] font-semibold"
                          >
                            Set Active
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => openEdit(item)}
                          className="p-1.5 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded"
                          title="Edit"
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(item.id)}
                          className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded"
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSave}
            className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 text-xs shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">
                {editingId ? 'Edit Academic Year' : 'Add Academic Year'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 rounded"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Year</label>
              <input
                type="text"
                required
                value={form.year}
                onChange={(e) => setForm((p) => ({ ...p, year: e.target.value }))}
                placeholder="e.g. 2027"
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Start Date</label>
                <input
                  type="date"
                  required
                  value={form.start}
                  onChange={(e) => setForm((p) => ({ ...p, start: e.target.value }))}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">End Date</label>
                <input
                  type="date"
                  required
                  value={form.end}
                  onChange={(e) => setForm((p) => ({ ...p, end: e.target.value }))}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-3.5 py-2 border border-slate-200 rounded-lg font-semibold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-semibold"
              >
                {editingId ? 'Save Changes' : 'Add Year'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
