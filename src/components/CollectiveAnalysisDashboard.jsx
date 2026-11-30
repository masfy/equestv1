import React, { useMemo, useState } from 'react';
import {
    Users,
    Award,
    TrendingUp,
    CheckCircle,
    AlertTriangle,
    Layers,
    BarChart2,
    CheckSquare,
    Download,
    FileSpreadsheet,
    Trash2,
    Target,
    ListChecks,
    Clock
} from 'lucide-react';
import {
    analyzeStudentResult,
    buildCollectiveAnalysisSummary,
    formatSemesterLabel,
    formatExamCompletionDateTime
} from '../utils/examEngine';

export function StudentAnswerDetailView({
    resultItem,
    verifyQuestions,
    studentNisn,
    onDownloadPdf,
    onDownloadExcel
}) {
    const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'correct' | 'partial' | 'wrong'
    const analysis = useMemo(
        () => analyzeStudentResult(resultItem, verifyQuestions),
        [resultItem, verifyQuestions]
    );

    const passed = analysis.finalScore >= 75;
    const masteryPct = analysis.totalWeight > 0
        ? Math.round((analysis.earnedTotal / analysis.totalWeight) * 100)
        : Math.round(analysis.finalScore);

    return (
        <div className="space-y-5">
            {/* Kartu Identitas & Ringkasan Hasil Siswa */}
            <div className="rounded-2xl border border-slate-200 bg-gradient-to-br from-slate-50 via-white to-indigo-50/40 p-4 sm:p-5 shadow-2xs space-y-4">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-200/80">
                    <div className="flex items-start gap-3.5 min-w-0">
                        <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white font-black text-lg flex items-center justify-center shrink-0 shadow-sm">
                            {String(resultItem?.studentName || 'S').charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                                <h4 className="font-extrabold text-base sm:text-lg text-slate-900 break-words">
                                    {resultItem?.studentName || '-'}
                                </h4>
                                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase border ${passed ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-rose-50 text-rose-700 border-rose-200'}`}>
                                    {passed ? 'LULUS' : 'REMEDIAL'}
                                </span>
                                {resultItem?.verified && (
                                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200 flex items-center gap-1">
                                        <CheckCircle size={11} /> Terverifikasi
                                    </span>
                                )}
                            </div>
                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600 font-medium mt-1">
                                <span className="font-mono font-bold text-indigo-700">NISN: {studentNisn}</span>
                                <span className="text-slate-300">•</span>
                                <span>Kelas: <strong className="text-slate-800">{resultItem?.class || '-'}</strong></span>
                                <span className="text-slate-300">•</span>
                                <span>Mapel: <strong className="text-slate-800">{resultItem?.subject || '-'}</strong></span>
                                <span className="text-slate-300">•</span>
                                <span className="text-purple-700 font-semibold">{formatSemesterLabel(resultItem?.semester || 'Ganjil')}</span>
                                <span className="text-slate-300">•</span>
                                <span className="inline-flex items-center gap-1 text-slate-700 font-semibold bg-slate-100 px-2 py-0.5 rounded-md border border-slate-200">
                                    <Clock size={11} className="text-indigo-600" />
                                    Selesai: {formatExamCompletionDateTime(resultItem).fullLabel}
                                </span>
                            </div>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                            type="button"
                            onClick={onDownloadPdf}
                            className="flex-1 sm:flex-none px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
                        >
                            <Download size={14} /> Unduh PDF Rapi
                        </button>
                        <button
                            type="button"
                            onClick={onDownloadExcel}
                            className="flex-1 sm:flex-none px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
                        >
                            <FileSpreadsheet size={14} /> Unduh Excel
                        </button>
                    </div>
                </div>

                {/* 4 Metrik Utama */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    <div className="p-3 rounded-xl bg-white border border-slate-200 text-center">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Total Soal</span>
                        <span className="text-xl font-black text-slate-800 mt-0.5 block">{analysis.totalQuestions}</span>
                        <span className="text-[10px] font-semibold text-slate-500">Butir Diujikan</span>
                    </div>
                    <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200 text-center">
                        <span className="text-[10px] font-bold text-emerald-700 uppercase tracking-wider block">Jawaban Benar</span>
                        <span className="text-xl font-black text-emerald-700 mt-0.5 block">{analysis.correctCount}</span>
                        <span className="text-[10px] font-bold text-amber-700">
                            {analysis.partialCount > 0 ? `+${analysis.partialCount} Benar Sebagian` : 'Penuh'}
                        </span>
                    </div>
                    <div className="p-3 rounded-xl bg-rose-50/70 border border-rose-200 text-center">
                        <span className="text-[10px] font-bold text-rose-700 uppercase tracking-wider block">Jawaban Salah</span>
                        <span className="text-xl font-black text-rose-700 mt-0.5 block">{analysis.wrongCount}</span>
                        <span className="text-[10px] font-semibold text-rose-600">
                            {analysis.unansweredCount > 0 ? `${analysis.unansweredCount} Tidak Dijawab` : 'Perlu Evaluasi'}
                        </span>
                    </div>
                    <div className="p-3 rounded-xl bg-indigo-600 text-white border border-indigo-700 text-center shadow-xs">
                        <span className="text-[10px] font-bold text-indigo-200 uppercase tracking-wider block">Nilai Akhir</span>
                        <span className="text-xl font-black text-white mt-0.5 block">{analysis.finalScore.toFixed(1)}</span>
                        <span className="text-[10px] font-semibold text-indigo-100">
                            {analysis.earnedTotal} / {analysis.totalWeight} Poin ({masteryPct}%)
                        </span>
                    </div>
                </div>
            </div>

            {/* Filter Cepat Status Butir Soal */}
            <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                <span className="text-xs font-bold text-slate-600 px-1">Filter Rincian Butir Soal:</span>
                <div className="flex flex-wrap gap-1.5">
                    {[
                        { id: 'all', label: `Semua (${analysis.totalQuestions})` },
                        { id: 'correct', label: `Benar (${analysis.correctCount})` },
                        { id: 'partial', label: `Sebagian (${analysis.partialCount})` },
                        { id: 'wrong', label: `Salah (${analysis.wrongCount})` }
                    ].map((tab) => (
                        <button
                            key={tab.id}
                            type="button"
                            onClick={() => setStatusFilter(tab.id)}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                                statusFilter === tab.id
                                    ? 'bg-indigo-600 text-white shadow-2xs'
                                    : 'bg-white text-slate-600 border border-slate-200 hover:border-indigo-300'
                            }`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>
            </div>

            {/* Daftar Rincian Tiap Soal (Input skor tetap di-mount agar form submit tidak kehilangan nilai) */}
            <div className="space-y-3.5">
                {analysis.items.map((item) => {
                    const matchesFilter =
                        statusFilter === 'all' ||
                        (statusFilter === 'correct' && item.status === 'correct') ||
                        (statusFilter === 'partial' && item.status === 'partial') ||
                        (statusFilter === 'wrong' && (item.status === 'wrong' || item.status === 'unanswered'));

                    const headerTone = item.status === 'correct'
                        ? 'bg-emerald-50/80 border-emerald-200'
                        : item.status === 'partial'
                            ? 'bg-amber-50/80 border-amber-200'
                            : 'bg-rose-50/80 border-rose-200';

                    const badgeTone = item.status === 'correct'
                        ? 'bg-emerald-600 text-white'
                        : item.status === 'partial'
                            ? 'bg-amber-500 text-white'
                            : 'bg-rose-600 text-white';

                    const badgeLabel = item.status === 'correct'
                        ? '✓ BENAR'
                        : item.status === 'partial'
                            ? '◐ BENAR SEBAGIAN'
                            : item.status === 'unanswered'
                                ? '✕ TIDAK DIJAWAB'
                                : '✕ SALAH';

                    const hasStructuredDetails = Array.isArray(item.details) && item.details.length > 0 &&
                        (item.type === 'boolean' || item.type === 'matching' || item.type === 'multiple');

                    return (
                        <div
                            key={item.questionId || item.number}
                            className={`${matchesFilter ? 'block' : 'hidden'} rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-2xs`}
                        >
                            {/* Strip Header Nomor, Tipe, Bobot & Status */}
                            <div className={`px-4 py-2.5 border-b flex flex-wrap items-center justify-between gap-2 ${headerTone}`}>
                                <div className="flex flex-wrap items-center gap-2">
                                    <span className="px-2.5 py-0.5 rounded-lg bg-slate-900 text-white font-black text-xs">
                                        Soal #{item.number}
                                    </span>
                                    <span className="px-2.5 py-0.5 rounded-lg bg-white border border-slate-200 text-indigo-700 font-extrabold text-[11px]">
                                        {item.typeLabel || item.type}
                                    </span>
                                    <span className="px-2 py-0.5 rounded-lg bg-white/80 border border-slate-200 text-slate-600 font-bold text-[10px] uppercase">
                                        {item.question?.difficulty || 'MOTS'} • Bobot {item.weight} Poin
                                    </span>
                                </div>
                                <span className={`px-2.5 py-1 rounded-lg text-[10px] font-extrabold tracking-wide ${badgeTone}`}>
                                    {badgeLabel} • {item.earned} / {item.weight} Poin
                                </span>
                            </div>

                            <div className="p-4 space-y-3.5">
                                {item.question?.indicator && (
                                    <p className="text-[11px] text-slate-500 italic bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-100 break-words">
                                        <strong className="not-italic text-slate-600">Indikator:</strong> {item.question.indicator}
                                    </p>
                                )}

                                <p className="font-semibold text-slate-800 text-sm leading-relaxed whitespace-pre-wrap break-words">
                                    {item.displayPrompt}
                                </p>

                                {/* Tabel Rincian Terstruktur untuk Benar/Salah, Menjodohkan, dan PG Kompleks */}
                                {hasStructuredDetails ? (
                                    <div className="space-y-2.5">
                                        <div className="overflow-x-auto rounded-xl border border-slate-200">
                                            <table className="w-full text-left text-xs border-collapse">
                                                <thead className="bg-slate-50 text-slate-600 font-extrabold text-[10px] uppercase border-b border-slate-200">
                                                    <tr>
                                                        <th className="p-2.5">Pernyataan / Pilihan</th>
                                                        <th className="p-2.5 w-32 text-center">Jawaban Siswa</th>
                                                        <th className="p-2.5 w-32 text-center">Kunci / Ketentuan</th>
                                                        <th className="p-2.5 w-20 text-center">Hasil</th>
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y divide-slate-100">
                                                    {item.details.map((d, dIdx) => (
                                                        <tr key={dIdx} className={d.isCorrect ? 'bg-emerald-50/30' : 'bg-rose-50/30'}>
                                                            <td className="p-2.5 font-medium text-slate-800 break-words">{d.label}</td>
                                                            <td className="p-2.5 text-center font-bold text-slate-800 break-words">{d.studentChoice || '-'}</td>
                                                            <td className="p-2.5 text-center font-semibold text-emerald-700 break-words">{d.expectedChoice || '-'}</td>
                                                            <td className="p-2.5 text-center">
                                                                <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-extrabold ${d.isCorrect ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                                                                    {d.isCorrect ? '✓ Benar' : '✕ Salah'}
                                                                </span>
                                                            </td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                        {item.type === 'multiple' && (
                                            <div className="bg-emerald-50/60 border border-emerald-200 rounded-xl p-2.5 text-xs">
                                                <span className="font-extrabold text-[10px] uppercase text-emerald-800 block mb-0.5">Kunci Lengkap PG Kompleks:</span>
                                                <p className="font-semibold text-emerald-950 whitespace-pre-wrap break-words">{item.correctKeyDisplay}</p>
                                            </div>
                                        )}
                                    </div>
                                ) : (
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                                        <div className={`p-3 rounded-xl border ${item.status === 'correct' ? 'bg-emerald-50/60 border-emerald-200' : item.status === 'partial' ? 'bg-amber-50/60 border-amber-200' : 'bg-rose-50/60 border-rose-200'}`}>
                                            <p className="font-extrabold uppercase tracking-wider text-[10px] text-slate-500 mb-1">Jawaban Siswa</p>
                                            <p className="text-slate-900 font-bold whitespace-pre-wrap break-words leading-relaxed">{item.studentAnswerDisplay}</p>
                                        </div>
                                        <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                                            <p className="font-extrabold uppercase tracking-wider text-[10px] text-emerald-700 mb-1">Kunci Jawaban Benar</p>
                                            <p className="text-slate-800 font-semibold whitespace-pre-wrap break-words leading-relaxed">{item.correctKeyDisplay}</p>
                                        </div>
                                    </div>
                                )}

                                {/* Koreksi / Verifikasi Poin Guru */}
                                <div className="flex items-center justify-between pt-2.5 border-t border-slate-100">
                                    <label className="text-[11px] font-bold text-slate-500">
                                        Verifikasi Poin Diperoleh <span className="text-slate-400">(Maks: {item.weight} Poin)</span>
                                    </label>
                                    <input
                                        type="number"
                                        step="0.01"
                                        name={`score_${item.questionId}`}
                                        defaultValue={item.earned}
                                        max={item.weight}
                                        min="0"
                                        className="w-24 p-2 border border-slate-300 rounded-xl outline-none focus:border-indigo-500 font-extrabold text-center text-indigo-700 text-sm bg-slate-50 focus:bg-white"
                                    />
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

export default function CollectiveAnalysisDashboard({
    resultsList = [],
    studentsList = [],
    getQuestionsForResultItem,
    onInspectStudent,
    onDownloadSinglePdf,
    onDownloadSingleExcel,
    onDeleteResult
}) {
    const [activeViewTab, setActiveViewTab] = useState('students'); // 'students' | 'items'
    const [itemCategoryFilter, setItemCategoryFilter] = useState('all'); // 'all' | 'Mudah' | 'Sedang' | 'Sukar'

    const collective = useMemo(
        () => buildCollectiveAnalysisSummary(resultsList, getQuestionsForResultItem),
        [resultsList, getQuestionsForResultItem]
    );

    const filteredItems = useMemo(() => {
        if (itemCategoryFilter === 'all') return collective.itemStats;
        return collective.itemStats.filter((it) => it.difficultyCategory === itemCategoryFilter);
    }, [collective.itemStats, itemCategoryFilter]);

    if (resultsList.length === 0) {
        return (
            <div className="p-12 text-center text-slate-400 bg-slate-50/70 rounded-2xl border-2 border-dashed border-slate-200">
                <BarChart2 size={44} className="mx-auto mb-3 text-slate-300" />
                <p className="text-base font-bold text-slate-600">Belum Ada Data Hasil Ujian</p>
                <p className="font-medium mt-1 text-xs text-slate-400">
                    Dashboard analisis kolektif akan tampil otomatis setelah peserta menyelesaikan sesi ujian.
                </p>
            </div>
        );
    }

    const totalForBand = Math.max(1, collective.totalParticipants);

    return (
        <div className="space-y-6">
            {/* 1. RINGKASAN EKSEKUTIF KOLEKTIF (5 KARTU KPI) */}
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/90 flex flex-col justify-between">
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">Total Peserta</span>
                        <div className="w-8 h-8 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center"><Users size={16} /></div>
                    </div>
                    <p className="text-2xl font-black text-slate-900">{collective.totalParticipants}</p>
                    <p className="text-[11px] font-semibold text-slate-500 mt-1">Siswa telah dinilai</p>
                </div>

                <div className="p-4 rounded-2xl bg-indigo-50/70 border border-indigo-200/90 flex flex-col justify-between">
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-indigo-700">Rata-rata Kolektif</span>
                        <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center"><TrendingUp size={16} /></div>
                    </div>
                    <p className="text-2xl font-black text-indigo-900">{collective.avgScore.toFixed(1)}</p>
                    <p className="text-[11px] font-bold text-indigo-700 mt-1">Daya Serap Poin: {collective.overallAccuracyPct}%</p>
                </div>

                <div className="p-4 rounded-2xl bg-sky-50/70 border border-sky-200/90 flex flex-col justify-between">
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-sky-700">Rentang Skor</span>
                        <div className="w-8 h-8 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center"><Award size={16} /></div>
                    </div>
                    <p className="text-2xl font-black text-sky-900">
                        {collective.highestScore.toFixed(0)} <span className="text-sm font-bold text-slate-400">/</span> {collective.lowestScore.toFixed(0)}
                    </p>
                    <p className="text-[11px] font-semibold text-sky-700 mt-1">Tertinggi / Terendah</p>
                </div>

                <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200/90 flex flex-col justify-between">
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-700">Ketuntasan (≥75)</span>
                        <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center"><CheckCircle size={16} /></div>
                    </div>
                    <p className="text-2xl font-black text-emerald-800">{collective.passRate}%</p>
                    <p className="text-[11px] font-bold text-emerald-700 mt-1">
                        {collective.passCount} Lulus • <span className="text-rose-600">{collective.remedialCount} Remedial</span>
                    </p>
                </div>

                <div className="col-span-2 lg:col-span-1 p-4 rounded-2xl bg-purple-50/70 border border-purple-200/90 flex flex-col justify-between">
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-purple-700">Total Jawaban</span>
                        <div className="w-8 h-8 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center"><Target size={16} /></div>
                    </div>
                    <div className="flex items-baseline gap-2">
                        <span className="text-base font-black text-emerald-700">✓ {collective.overallCorrect}</span>
                        {collective.overallPartial > 0 && <span className="text-xs font-extrabold text-amber-700">◐ {collective.overallPartial}</span>}
                        <span className="text-base font-black text-rose-600">✕ {collective.overallWrong}</span>
                    </div>
                    <p className="text-[11px] font-semibold text-purple-700 mt-1">{collective.itemStats.length} Butir Soal Dianalisis</p>
                </div>
            </div>

            {/* 2. GRAFIK DISTRIBUSI PREDIKAT & CAPAIAN PER TIPE SOAL */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
                {/* Sebaran Predikat Nilai */}
                <div className="p-5 rounded-2xl border border-slate-200 bg-white shadow-2xs space-y-4">
                    <div className="flex items-center justify-between">
                        <div>
                            <h4 className="font-extrabold text-sm text-slate-800">Distribusi Predikat Nilai Kolektif</h4>
                            <p className="text-[11px] text-slate-500 font-medium">Sebaran penguasaan peserta berdasarkan rentang skor</p>
                        </div>
                        <span className="text-[10px] font-extrabold uppercase px-2.5 py-1 rounded-full bg-slate-100 text-slate-600">
                            {collective.totalParticipants} Peserta
                        </span>
                    </div>

                    <div className="space-y-3">
                        {[
                            { label: 'Sangat Baik (86 – 100)', count: collective.scoreBands.sangatBaik, bar: 'bg-emerald-500', text: 'text-emerald-700' },
                            { label: 'Baik / Tuntas (75 – 85)', count: collective.scoreBands.baik, bar: 'bg-indigo-500', text: 'text-indigo-700' },
                            { label: 'Cukup (60 – 74)', count: collective.scoreBands.cukup, bar: 'bg-amber-500', text: 'text-amber-700' },
                            { label: 'Perlu Bimbingan (< 60)', count: collective.scoreBands.perluBimbingan, bar: 'bg-rose-500', text: 'text-rose-700' }
                        ].map((band) => {
                            const pct = Math.round((band.count / totalForBand) * 100);
                            return (
                                <div key={band.label} className="space-y-1">
                                    <div className="flex justify-between text-xs font-bold">
                                        <span className="text-slate-700">{band.label}</span>
                                        <span className={band.text}>{band.count} Siswa ({pct}%)</span>
                                    </div>
                                    <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                                        <div className={`h-full rounded-full transition-all duration-500 ${band.bar}`} style={{ width: `${pct}%` }} />
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* Performa Kolektif Berdasarkan Tipe Soal & Bobot Poin */}
                <div className="p-5 rounded-2xl border border-slate-200 bg-white shadow-2xs space-y-4">
                    <div className="flex items-center justify-between">
                        <div>
                            <h4 className="font-extrabold text-sm text-slate-800">Capaian Kolektif per Tipe Soal & Bobot Poin</h4>
                            <p className="text-[11px] text-slate-500 font-medium">Perbandingan daya serap dan diferensiasi poin tiap bentuk soal</p>
                        </div>
                        <Layers size={18} className="text-indigo-500 shrink-0" />
                    </div>

                    {collective.typeBreakdown.length === 0 ? (
                        <p className="text-xs text-slate-400 italic py-6 text-center">Rincian tipe soal belum tersedia untuk data ini.</p>
                    ) : (
                        <div className="space-y-3">
                            {collective.typeBreakdown.map((tb) => (
                                <div key={tb.type} className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1.5">
                                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                                        <div className="flex items-center gap-2">
                                            <span className="font-extrabold text-slate-800">{tb.label}</span>
                                            <span className="px-2 py-0.5 rounded-md bg-indigo-100 text-indigo-700 font-bold text-[10px]">
                                                Bobot {tb.avgWeight} Poin
                                            </span>
                                        </div>
                                        <span className="font-black text-indigo-700">{tb.accuracyPct}% Penguasaan</span>
                                    </div>
                                    <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                                        <div
                                            className={`h-full rounded-full ${tb.accuracyPct >= 75 ? 'bg-emerald-500' : tb.accuracyPct >= 50 ? 'bg-amber-500' : 'bg-rose-500'}`}
                                            style={{ width: `${Math.min(100, tb.accuracyPct)}%` }}
                                        />
                                    </div>
                                    <div className="flex flex-wrap justify-between text-[10px] font-semibold text-slate-500">
                                        <span>{tb.questionCount} Butir Soal ({tb.attemptCount} respons)</span>
                                        <span>
                                            <strong className="text-emerald-700">✓ {tb.correctCount}</strong>
                                            {tb.partialCount > 0 && <strong className="text-amber-700 ml-2">◐ {tb.partialCount}</strong>}
                                            <strong className="text-rose-600 ml-2">✕ {tb.wrongCount}</strong>
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {/* 3. SWITCHER TABEL: DAFTAR PESERTA vs ANALISIS BUTIR SOAL KOLEKTIF */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-3">
                <div className="flex flex-wrap gap-2">
                    <button
                        type="button"
                        onClick={() => setActiveViewTab('students')}
                        className={`px-4 py-2.5 rounded-xl text-xs font-extrabold flex items-center gap-2 transition-all cursor-pointer ${
                            activeViewTab === 'students'
                                ? 'bg-indigo-600 text-white shadow-sm'
                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                    >
                        <Users size={15} />
                        <span>Peringkat & Analisis Peserta ({collective.studentRecords.length})</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => setActiveViewTab('items')}
                        className={`px-4 py-2.5 rounded-xl text-xs font-extrabold flex items-center gap-2 transition-all cursor-pointer ${
                            activeViewTab === 'items'
                                ? 'bg-indigo-600 text-white shadow-sm'
                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                    >
                        <ListChecks size={15} />
                        <span>Analisis Butir Soal Kolektif ({collective.itemStats.length})</span>
                    </button>
                </div>

                {activeViewTab === 'items' && (
                    <div className="flex flex-wrap items-center gap-1.5">
                        {['all', 'Mudah', 'Sedang', 'Sukar'].map((cat) => (
                            <button
                                key={cat}
                                type="button"
                                onClick={() => setItemCategoryFilter(cat)}
                                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                                    itemCategoryFilter === cat
                                        ? 'bg-slate-800 text-white'
                                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                }`}
                            >
                                {cat === 'all' ? 'Semua Tingkat' : cat}
                            </button>
                        ))}
                    </div>
                )}
            </div>

            {/* TAB 1: TABEL PERINGKAT & ANALISIS PER SISWA */}
            {activeViewTab === 'students' && (
                <div className="overflow-x-auto rounded-2xl border border-slate-200 shadow-xs bg-white">
                    <table className="w-full text-left border-collapse">
                        <thead className="bg-slate-50 text-slate-500 text-[10px] uppercase font-extrabold tracking-wider border-b border-slate-200">
                            <tr>
                                <th className="p-3.5 w-14 text-center">Rank</th>
                                <th className="p-3.5">Peserta Didik</th>
                                <th className="p-3.5">Kelas & Mapel</th>
                                <th className="p-3.5">Waktu & Tgl Selesai</th>
                                <th className="p-3.5 text-center">Rincian Jawaban</th>
                                <th className="p-3.5 text-center">Skor & Poin</th>
                                <th className="p-3.5 text-center">Status</th>
                                <th className="p-3.5 text-center">Analisis & Unduh</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {collective.studentRecords.map(({ result: res, analysis: summary }, i) => {
                                const stObj = studentsList.find(st => st.id === res.studentId || st.name === res.studentName);
                                const studentNisn = res.nisn || res.nis || stObj?.nisn || stObj?.nis || '-';
                                const subjQs = getQuestionsForResultItem(res);
                                const isPassed = summary.finalScore >= 75;

                                return (
                                    <tr key={res.id || i} className="hover:bg-slate-50/80 transition-colors">
                                        <td className="p-3.5 text-center">
                                            <span className={`inline-flex items-center justify-center w-7 h-7 rounded-lg text-xs font-black ${
                                                i === 0 ? 'bg-amber-100 text-amber-800 border border-amber-200' :
                                                i === 1 ? 'bg-slate-200 text-slate-700' :
                                                i === 2 ? 'bg-orange-100 text-orange-800' :
                                                'bg-slate-50 text-slate-500'
                                            }`}>
                                                #{i + 1}
                                            </span>
                                        </td>
                                        <td className="p-3.5">
                                            <div className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
                                                <span>{res.studentName}</span>
                                                {res.verified && <CheckCircle size={13} className="text-emerald-500 shrink-0" title="Sudah Diverifikasi" />}
                                            </div>
                                            <span className="text-[11px] font-mono font-semibold text-indigo-600">NISN: {studentNisn}</span>
                                        </td>
                                        <td className="p-3.5">
                                            <span className="inline-block px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-bold text-[11px] border border-slate-200 mr-1.5">
                                                {res.class}
                                            </span>
                                            <span className="text-xs font-semibold text-slate-700">{res.subject}</span>
                                        </td>
                                        <td className="p-3.5 whitespace-nowrap">
                                            {(() => {
                                                const dtInfo = formatExamCompletionDateTime(res);
                                                return (
                                                    <div className="text-left">
                                                        <div className="text-xs font-bold text-slate-800">{dtInfo.dateLabel}</div>
                                                        <div className="text-[11px] font-semibold text-indigo-600 flex items-center gap-1 mt-0.5">
                                                            <Clock size={11} />
                                                            <span>{dtInfo.timeLabel}</span>
                                                        </div>
                                                    </div>
                                                );
                                            })()}
                                        </td>
                                        <td className="p-3.5 text-center">
                                            <div className="inline-flex flex-wrap items-center justify-center gap-1.5">
                                                <span className="px-2 py-0.5 rounded-md text-[11px] font-extrabold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                                    ✓ {summary.correctCount} Benar
                                                </span>
                                                {summary.partialCount > 0 && (
                                                    <span className="px-2 py-0.5 rounded-md text-[11px] font-extrabold bg-amber-50 text-amber-700 border border-amber-200">
                                                        ◐ {summary.partialCount} Sebagian
                                                    </span>
                                                )}
                                                <span className="px-2 py-0.5 rounded-md text-[11px] font-extrabold bg-rose-50 text-rose-700 border border-rose-200">
                                                    ✕ {summary.wrongCount} Salah
                                                </span>
                                            </div>
                                        </td>
                                        <td className="p-3.5 text-center">
                                            <span className={`font-black text-lg leading-none ${isPassed ? 'text-emerald-600' : 'text-rose-600'}`}>
                                                {summary.finalScore.toFixed(1)}
                                            </span>
                                            <span className="block text-[10px] text-slate-500 font-bold mt-0.5">
                                                {summary.earnedTotal} / {summary.totalWeight} Poin
                                            </span>
                                        </td>
                                        <td className="p-3.5 text-center">
                                            <span className={`px-2.5 py-1 rounded-lg text-[10px] font-extrabold tracking-wider uppercase border ${
                                                isPassed ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-rose-50 text-rose-700 border-rose-200'
                                            }`}>
                                                {isPassed ? 'LULUS' : 'REMEDIAL'}
                                            </span>
                                        </td>
                                        <td className="p-3.5 text-center">
                                            <div className="flex flex-wrap justify-center gap-1.5">
                                                <button
                                                    type="button"
                                                    onClick={() => onInspectStudent(res)}
                                                    className="px-3 py-1.5 text-xs font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-xl border border-indigo-200 transition-colors flex items-center gap-1 cursor-pointer"
                                                >
                                                    <CheckSquare size={13} /> Rincian
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => onDownloadSinglePdf(res, subjQs, studentNisn)}
                                                    className="p-1.5 text-xs font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-xl border border-rose-200 transition-colors cursor-pointer"
                                                    title="Unduh PDF Analisis Siswa"
                                                >
                                                    <Download size={14} />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => onDownloadSingleExcel(res, subjQs, studentNisn)}
                                                    className="p-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-xl border border-emerald-200 transition-colors cursor-pointer"
                                                    title="Unduh Excel Analisis Siswa"
                                                >
                                                    <FileSpreadsheet size={14} />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => onDeleteResult(res.id)}
                                                    className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer"
                                                    title="Hapus Hasil"
                                                >
                                                    <Trash2 size={15} />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            )}

            {/* TAB 2: TABEL ANALISIS BUTIR SOAL KOLEKTIF */}
            {activeViewTab === 'items' && (
                <div className="overflow-x-auto rounded-2xl border border-slate-200 shadow-xs bg-white">
                    <table className="w-full text-left border-collapse">
                        <thead className="bg-slate-50 text-slate-500 text-[10px] uppercase font-extrabold tracking-wider border-b border-slate-200">
                            <tr>
                                <th className="p-3.5 w-14 text-center">No</th>
                                <th className="p-3.5 w-40">Tipe & Bobot</th>
                                <th className="p-3.5">Butir Soal & Indikator</th>
                                <th className="p-3.5 w-44 text-center">Sebaran Jawaban Siswa</th>
                                <th className="p-3.5 w-44">Daya Serap Kolektif</th>
                                <th className="p-3.5 w-28 text-center">Tingkat Kesukaran</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {filteredItems.length === 0 ? (
                                <tr>
                                    <td colSpan="6" className="p-10 text-center text-xs font-semibold text-slate-400">
                                        Tidak ada butir soal pada kategori tingkat kesukaran ini.
                                    </td>
                                </tr>
                            ) : (
                                filteredItems.map((it) => {
                                    const catBadge = it.difficultyCategory === 'Mudah'
                                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                        : it.difficultyCategory === 'Sedang'
                                            ? 'bg-amber-50 text-amber-700 border-amber-200'
                                            : 'bg-rose-50 text-rose-700 border-rose-200';
                                    return (
                                        <tr key={it.key} className="hover:bg-slate-50/80 transition-colors align-top">
                                            <td className="p-3.5 text-center font-black text-slate-700 text-xs">
                                                #{it.number}
                                            </td>
                                            <td className="p-3.5 space-y-1">
                                                <span className="inline-block px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200 font-extrabold text-[10px]">
                                                    {it.typeLabel}
                                                </span>
                                                <div className="text-[11px] font-bold text-slate-600">
                                                    Bobot: <span className="text-indigo-700">{it.weight} Poin</span> • {it.difficulty}
                                                </div>
                                                <div className="text-[10px] font-semibold text-slate-400">{it.subject}</div>
                                            </td>
                                            <td className="p-3.5 max-w-md">
                                                <p className="text-xs font-semibold text-slate-800 line-clamp-2 break-words leading-relaxed">
                                                    {it.promptText}
                                                </p>
                                                {it.indicator && it.indicator !== '-' && (
                                                    <p className="text-[11px] text-slate-500 italic mt-1 line-clamp-1 break-words">
                                                        Indikator: {it.indicator}
                                                    </p>
                                                )}
                                            </td>
                                            <td className="p-3.5 text-center">
                                                <div className="inline-flex flex-wrap justify-center gap-1 text-[11px] font-extrabold">
                                                    <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">✓ {it.correctCount}</span>
                                                    {it.partialCount > 0 && (
                                                        <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200">◐ {it.partialCount}</span>
                                                    )}
                                                    <span className="px-2 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200">✕ {it.wrongCount}</span>
                                                </div>
                                                <span className="block text-[10px] font-semibold text-slate-400 mt-1">
                                                    dari {it.participantCount} peserta
                                                </span>
                                            </td>
                                            <td className="p-3.5">
                                                <div className="flex items-center justify-between text-xs font-extrabold mb-1">
                                                    <span className="text-slate-800">{it.masteryPct}%</span>
                                                    <span className="text-[10px] text-slate-400 font-semibold">{it.earnedSum}/{it.maxSum} Poin</span>
                                                </div>
                                                <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                                                    <div
                                                        className={`h-full rounded-full ${it.masteryPct > 70 ? 'bg-emerald-500' : it.masteryPct >= 30 ? 'bg-amber-500' : 'bg-rose-500'}`}
                                                        style={{ width: `${Math.min(100, it.masteryPct)}%` }}
                                                    />
                                                </div>
                                            </td>
                                            <td className="p-3.5 text-center">
                                                <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-extrabold uppercase border ${catBadge}`}>
                                                    {it.difficultyCategory === 'Sukar' && <AlertTriangle size={11} />}
                                                    {it.difficultyCategory}
                                                </span>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}
