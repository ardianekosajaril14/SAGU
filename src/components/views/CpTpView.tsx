import React, { useMemo, useState } from 'react';
import { FileSpreadsheet, Plus, Sparkles, Trash2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useSaguData } from '../../context/SaguDataContext';
import { requestAiGeneration } from '../../lib/aiService';
import type { PrintableDocumentPayload } from '../../lib/exportUtils';
import { DocumentPreviewModal } from '../common/DocumentPreviewModal';

export const CpTpView: React.FC = () => {
  const { profile } = useAuth();
  const {
    learningOutcomes,
    learningObjectives,
    createRecord,
    deleteRecord,
  } = useSaguData();

  const [filterPhase, setFilterPhase] = useState('ALL');
  const [filterSemester, setFilterSemester] = useState('ALL');
  const [cpForm, setCpForm] = useState({
    subjectName: profile?.subjectsTaught || 'Ilmu Pengetahuan Alam',
    phase: 'D',
    gradeLevel: 'VII',
    semester: profile?.activeSemester || 'Ganjil',
    element: '',
    description: '',
    curriculum: profile?.activeCurriculum || 'Kurikulum Merdeka',
  });

  const [tpForm, setTpForm] = useState({
    outcomeId: '',
    subjectName: profile?.subjectsTaught || 'Ilmu Pengetahuan Alam',
    phase: 'D',
    gradeLevel: 'VII',
    semester: profile?.activeSemester || 'Ganjil',
    code: 'TP-1',
    description: '',
    coreMaterial: '',
    hoursAllocation: 4,
  });

  const [aiTopic, setAiTopic] = useState('');
  const [aiBusy, setAiBusy] = useState(false);
  const [aiNotice, setAiNotice] = useState<string | null>(null);
  const [previewPayload, setPreviewPayload] = useState<PrintableDocumentPayload | null>(null);

  const filteredCps = useMemo(
    () =>
      learningOutcomes.filter(
        (cp) =>
          (filterPhase === 'ALL' || cp.phase === filterPhase) &&
          (filterSemester === 'ALL' || cp.semester === filterSemester),
      ),
    [learningOutcomes, filterPhase, filterSemester],
  );

  const filteredTps = useMemo(
    () =>
      learningObjectives.filter(
        (tp) =>
          (filterPhase === 'ALL' || tp.phase === filterPhase) &&
          (filterSemester === 'ALL' || tp.semester === filterSemester),
      ),
    [learningObjectives, filterPhase, filterSemester],
  );

  const saveCp = async (e: React.FormEvent) => {
    e.preventDefault();
    await createRecord('learningOutcomes', 'cp', cpForm, {
      docType: 'CP',
      title: `CP ${cpForm.subjectName} (${cpForm.element})`,
      module: 'CP dan TP',
    });
    setCpForm((f) => ({ ...f, element: '', description: '' }));
  };

  const saveTp = async (e: React.FormEvent) => {
    e.preventDefault();
    await createRecord('learningObjectives', 'tp', tpForm, {
      docType: 'TP',
      title: `${tpForm.code} - ${tpForm.subjectName}`,
      module: 'CP dan TP',
    });
    setTpForm((f) => ({ ...f, code: `TP-${learningObjectives.length + 2}`, description: '', coreMaterial: '' }));
  };

  const generateWithAi = async () => {
    setAiBusy(true);
    setAiNotice(null);
    const res = await requestAiGeneration<{
      element: string;
      cpDescription: string;
      objectives: Array<{
        code: string;
        description: string;
        coreMaterial: string;
        hoursAllocation: number;
      }>;
    }>({
      taskType: 'cp_tp',
      params: {
        educationLevel: profile?.educationLevel || 'SMP',
        gradeLevel: cpForm.gradeLevel,
        phase: cpForm.phase,
        subjectName: cpForm.subjectName,
        curriculum: cpForm.curriculum,
        semester: cpForm.semester,
        topic: aiTopic || cpForm.element || cpForm.subjectName,
      },
    });
    setAiBusy(false);

    if (!res.ok) {
      setAiNotice(res.error);
      return;
    }

    const cpCreated = await createRecord(
      'learningOutcomes',
      'cp',
      {
        subjectName: cpForm.subjectName,
        phase: cpForm.phase,
        gradeLevel: cpForm.gradeLevel,
        semester: cpForm.semester,
        element: res.data.element,
        description: res.data.cpDescription,
        curriculum: cpForm.curriculum,
      },
      { docType: 'CP (AI)', title: `CP ${cpForm.subjectName} - ${res.data.element}`, module: 'CP dan TP' },
    );

    for (const obj of res.data.objectives || []) {
      await createRecord('learningObjectives', 'tp', {
        outcomeId: cpCreated.id,
        subjectName: cpForm.subjectName,
        phase: cpForm.phase,
        gradeLevel: cpForm.gradeLevel,
        semester: cpForm.semester,
        code: obj.code,
        description: obj.description,
        coreMaterial: obj.coreMaterial,
        hoursAllocation: obj.hoursAllocation || 4,
      });
    }
    setAiNotice(`Berhasil menyusun 1 CP dan ${res.data.objectives?.length || 0} TP menggunakan AI.`);
  };

  const openExport = () => {
    setPreviewPayload({
      title: 'Bank Capaian Pembelajaran (CP) & Tujuan Pembelajaran (TP)',
      metaLines: [`Mata Pelajaran: ${cpForm.subjectName}`, `Kurikulum: ${cpForm.curriculum}`],
      excelSheetName: 'CP_dan_TP',
      sections: [
        {
          heading: 'Daftar Capaian Pembelajaran (CP)',
          table: {
            headers: ['No', 'Fase', 'Mapel', 'Elemen', 'Deskripsi CP'],
            rows: filteredCps.map((c, i) => [i + 1, c.phase, c.subjectName, c.element, c.description]),
          },
        },
        {
          heading: 'Daftar Tujuan Pembelajaran (TP)',
          table: {
            headers: ['Kode', 'Mapel', 'Semester', 'Materi Pokok', 'JP', 'Deskripsi TP'],
            rows: filteredTps.map((t) => [
              t.code,
              t.subjectName,
              t.semester || '-',
              t.coreMaterial || '-',
              t.hoursAllocation || 0,
              t.description,
            ]),
          },
        },
      ],
    });
  };

  return (
    <div className="space-y-6">
      {/* AI Generator & Filter Bar */}
      <section className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Bank CP dan TP Terintegrasi
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Data CP dan TP di sini otomatis tersedia untuk menyusun ATP, Prota, Promes, Silabus, dan Modul Ajar.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={filterPhase}
              onChange={(e) => setFilterPhase(e.target.value)}
              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 text-xs"
            >
              <option value="ALL">Semua Fase</option>
              <option value="A">Fase A</option>
              <option value="B">Fase B</option>
              <option value="C">Fase C</option>
              <option value="D">Fase D</option>
              <option value="E">Fase E</option>
              <option value="F">Fase F</option>
            </select>
            <select
              value={filterSemester}
              onChange={(e) => setFilterSemester(e.target.value)}
              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 text-xs"
            >
              <option value="ALL">Semua Semester</option>
              <option value="Ganjil">Ganjil</option>
              <option value="Genap">Genap</option>
            </select>
            <button
              type="button"
              onClick={openExport}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F294A] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#173A67]"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              Pratinjau &amp; Ekspor
            </button>
          </div>
        </div>

        {/* AI Generator Bar */}
        <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={aiTopic}
            onChange={(e) => setAiTopic(e.target.value)}
            placeholder="Topik / referensi untuk Generator TP berbantuan AI (mis. Perubahan Energi & Kalor)..."
            className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs"
          />
          <button
            type="button"
            disabled={aiBusy}
            onClick={generateWithAi}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-amber-400 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-300 disabled:opacity-60 whitespace-nowrap"
          >
            <Sparkles className="w-4 h-4" />
            {aiBusy ? 'Menyusun CP & TP...' : 'Generate CP & TP dengan AI'}
          </button>
        </div>

        {aiNotice && (
          <div className="mt-3 rounded-lg bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 px-3 py-2 text-xs text-sky-900 dark:text-sky-200">
            {aiNotice}
          </div>
        )}
      </section>

      {/* Two-Column Input Forms */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form
          onSubmit={saveCp}
          className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3"
        >
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Input Capaian Pembelajaran (CP)
          </h3>
          <div className="grid grid-cols-2 gap-2.5">
            <input
              type="text"
              required
              value={cpForm.subjectName}
              onChange={(e) => setCpForm((f) => ({ ...f, subjectName: e.target.value }))}
              placeholder="Mata Pelajaran"
              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
            />
            <select
              value={cpForm.phase}
              onChange={(e) => setCpForm((f) => ({ ...f, phase: e.target.value }))}
              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
            >
              <option value="A">Fase A</option>
              <option value="B">Fase B</option>
              <option value="C">Fase C</option>
              <option value="D">Fase D</option>
              <option value="E">Fase E</option>
              <option value="F">Fase F</option>
            </select>
          </div>
          <input
            type="text"
            required
            value={cpForm.element}
            onChange={(e) => setCpForm((f) => ({ ...f, element: e.target.value }))}
            placeholder="Elemen CP (mis. Pemahaman Sains / Bilangan)"
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
          />
          <textarea
            required
            rows={3}
            value={cpForm.description}
            onChange={(e) => setCpForm((f) => ({ ...f, description: e.target.value }))}
            placeholder="Uraian lengkap Capaian Pembelajaran..."
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F294A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#173A67]"
          >
            <Plus className="w-3.5 h-3.5" />
            Simpan CP
          </button>
        </form>

        <form
          onSubmit={saveTp}
          className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3"
        >
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Input Tujuan Pembelajaran (TP)
          </h3>
          <div className="grid grid-cols-3 gap-2">
            <input
              type="text"
              required
              value={tpForm.code}
              onChange={(e) => setTpForm((f) => ({ ...f, code: e.target.value }))}
              placeholder="Kode TP"
              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
            />
            <select
              value={tpForm.semester}
              onChange={(e) => setTpForm((f) => ({ ...f, semester: e.target.value }))}
              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
            >
              <option value="Ganjil">Ganjil</option>
              <option value="Genap">Genap</option>
            </select>
            <input
              type="number"
              min={1}
              value={tpForm.hoursAllocation}
              onChange={(e) => setTpForm((f) => ({ ...f, hoursAllocation: Number(e.target.value) || 2 }))}
              placeholder="JP"
              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
            />
          </div>
          <select
            value={tpForm.outcomeId}
            onChange={(e) => setTpForm((f) => ({ ...f, outcomeId: e.target.value }))}
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
          >
            <option value="">-- Hubungkan ke CP (Opsional) --</option>
            {learningOutcomes.map((cp) => (
              <option key={cp.id} value={cp.id}>
                {cp.subjectName} — {cp.element}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={tpForm.coreMaterial}
            onChange={(e) => setTpForm((f) => ({ ...f, coreMaterial: e.target.value }))}
            placeholder="Materi Pokok"
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
          />
          <textarea
            required
            rows={2}
            value={tpForm.description}
            onChange={(e) => setTpForm((f) => ({ ...f, description: e.target.value }))}
            placeholder="Rumusan Tujuan Pembelajaran..."
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F294A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#173A67]"
          >
            <Plus className="w-3.5 h-3.5" />
            Simpan TP
          </button>
        </form>
      </div>

      {/* Lists */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
          <h3 className="text-sm font-bold mb-3">Daftar CP ({filteredCps.length})</h3>
          <div className="space-y-3">
            {filteredCps.length === 0 ? (
              <p className="text-xs text-slate-500">Belum ada CP tersimpan.</p>
            ) : (
              filteredCps.map((cp) => (
                <div key={cp.id} className="rounded-lg border border-slate-200 dark:border-slate-800 p-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="text-xs font-bold text-[#0F294A] dark:text-sky-400">
                      {cp.subjectName} · Fase {cp.phase} · {cp.element}
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteRecord('learningOutcomes', cp.id)}
                      className="text-rose-500 hover:text-rose-700"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {cp.description}
                  </p>
                </div>
              ))
            )}
          </div>
        </section>

        <section className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
          <h3 className="text-sm font-bold mb-3">Daftar TP ({filteredTps.length})</h3>
          <div className="space-y-2.5">
            {filteredTps.length === 0 ? (
              <p className="text-xs text-slate-500">Belum ada TP tersimpan.</p>
            ) : (
              filteredTps.map((tp) => (
                <div key={tp.id} className="rounded-lg border border-slate-200 dark:border-slate-800 p-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="text-xs font-bold text-slate-900 dark:text-white">
                      {tp.code} — {tp.coreMaterial || tp.subjectName} ({tp.hoursAllocation || 2} JP · {tp.semester || 'Ganjil'})
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteRecord('learningObjectives', tp.id)}
                      className="text-rose-500 hover:text-rose-700"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{tp.description}</p>
                </div>
              ))
            )}
          </div>
        </section>
      </div>

      {previewPayload && (
        <DocumentPreviewModal
          isOpen={true}
          onClose={() => setPreviewPayload(null)}
          payload={previewPayload}
          profile={profile}
        />
      )}
    </div>
  );
};
