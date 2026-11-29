import React, { useState } from 'react';
import {
    QrCode, Printer, Download, FolderArchive, Search, Filter,
    School, Users, FileText, Loader2, Eye, X, CheckCircle
} from 'lucide-react';
import { StudentQrImage } from './QrScannerModal';
import {
    downloadSingleStudentCardPdf,
    downloadStudentCardsZip
} from '../utils/qrAndExportService';

export default function StudentCardsManager({
    classesList = [],
    studentsList = [],
    schoolData,
    activeAcademicYear,
    activeSemester,
    onOpenPrintCollective,
    onNavigateSchoolSettings,
    canEditSchoolLogo = false,
    showToast
}) {
    const [selectedClass, setSelectedClass] = useState('ALL');
    const [searchQuery, setSearchQuery] = useState('');
    const [activityName, setActivityName] = useState('KARTU PESERTA UJIAN CBT');
    const [downloadingId, setDownloadingId] = useState(null);
    const [zipProgress, setZipProgress] = useState(null); // { current, total, name }
    const [previewStudentQr, setPreviewStudentQr] = useState(null);

    const filteredStudents = studentsList.filter((st) => {
        const matchClass = selectedClass === 'ALL' || st.class === selectedClass;
        if (!matchClass) return false;
        if (!searchQuery.trim()) return true;
        const q = searchQuery.toLowerCase().trim();
        return (
            String(st.name || '').toLowerCase().includes(q) ||
            String(st.nisn || st.nis || '').toLowerCase().includes(q) ||
            String(st.class || '').toLowerCase().includes(q)
        );
    });

    const handleDownloadSinglePdf = async (student) => {
        setDownloadingId(student.id);
        try {
            await downloadSingleStudentCardPdf(student, schoolData, activityName);
            showToast(`Kartu PDF "${student.name}" berhasil diunduh!`, 'success');
        } catch (err) {
            showToast('Gagal membuat PDF kartu: ' + (err?.message || 'Coba lagi'), 'error');
        } finally {
            setDownloadingId(null);
        }
    };

    const handleDownloadZip = async () => {
        if (filteredStudents.length === 0) {
            showToast('Tidak ada peserta pada kelas/filter yang dipilih!', 'error');
            return;
        }
        setZipProgress({ current: 0, total: filteredStudents.length, name: 'Menyiapkan berkas...' });
        try {
            const classLabel = selectedClass === 'ALL' ? 'Semua_Kelas' : selectedClass;
            await downloadStudentCardsZip({
                students: filteredStudents,
                schoolData,
                activityName,
                classLabel,
                onProgress: (current, total, name) => {
                    setZipProgress({ current, total, name });
                }
            });
            showToast(`Berhasil mengunduh ZIP berisi ${filteredStudents.length} kartu peserta PDF!`, 'success');
        } catch (err) {
            showToast('Gagal mengemas berkas ZIP: ' + (err?.message || 'Coba lagi'), 'error');
        } finally {
            setZipProgress(null);
        }
    };

    return (
        <div className="bg-white rounded-2xl sm:rounded-3xl shadow-sm border border-slate-100 p-4 sm:p-8 animate-fade-in space-y-6 max-w-6xl mx-auto">
            {/* Header */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-slate-100 pb-5">
                <div className="flex items-start gap-3.5">
                    <div className="w-12 h-12 rounded-2xl bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center shrink-0 shadow-2xs">
                        <QrCode size={24} />
                    </div>
                    <div>
                        <div className="flex flex-wrap items-center gap-2">
                            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
                                Cetak Kartu Peserta & QR Login
                            </h2>
                            <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold">
                                QR Auto-Login Aktif
                            </span>
                        </div>
                        <p className="text-xs sm:text-sm text-slate-500 font-medium mt-0.5">
                            Cetak kartu peserta secara <strong>kolektif</strong>, unduh masing-masing kartu dalam bundel <strong>.ZIP</strong> per nama & kelas, atau unduh <strong>.PDF</strong> perorangan.
                        </p>
                    </div>
                </div>

                {canEditSchoolLogo && (
                    <button
                        type="button"
                        onClick={onNavigateSchoolSettings}
                        className="px-3.5 py-2 rounded-xl bg-slate-50 hover:bg-indigo-50 text-indigo-700 border border-slate-200 text-xs font-bold flex items-center gap-2 transition-colors cursor-pointer shrink-0"
                    >
                        {schoolData?.schoolLogo ? (
                            <img src={schoolData.schoolLogo} alt="Logo" className="w-4 h-4 object-contain" />
                        ) : (
                            <School size={15} />
                        )}
                        <span>Atur Kop / Logo Sekolah</span>
                    </button>
                )}
            </div>

            {/* Filter Kelas, Judul Kartu, & Tombol Aksi Kolektif / ZIP */}
            <div className="bg-slate-50 p-4 sm:p-6 rounded-2xl border border-slate-200/90 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                        <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5 ml-1">
                            Pilih Kelas Peserta
                        </label>
                        <div className="relative">
                            <Filter size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                            <select
                                value={selectedClass}
                                onChange={(e) => setSelectedClass(e.target.value)}
                                className="w-full pl-9 pr-4 py-2.5 bg-white border border-slate-200 focus:border-indigo-500 rounded-xl text-sm font-bold text-slate-800 outline-none shadow-2xs cursor-pointer"
                            >
                                <option value="ALL">Semua Kelas ({studentsList.length} Peserta)</option>
                                {classesList.map((c) => {
                                    const cnt = studentsList.filter((s) => s.class === c.name).length;
                                    return (
                                        <option key={c.id} value={c.name}>
                                            {c.name} ({cnt} Peserta)
                                        </option>
                                    );
                                })}
                            </select>
                        </div>
                    </div>

                    <div>
                        <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5 ml-1">
                            Judul Kegiatan pada Kartu
                        </label>
                        <input
                            type="text"
                            value={activityName}
                            onChange={(e) => setActivityName(e.target.value)}
                            placeholder="KARTU PESERTA UJIAN CBT"
                            className="w-full px-3.5 py-2.5 bg-white border border-slate-200 focus:border-indigo-500 rounded-xl text-sm font-semibold text-slate-800 outline-none shadow-2xs"
                        />
                    </div>

                    <div>
                        <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5 ml-1">
                            Cari Nama / NISN Peserta
                        </label>
                        <div className="relative">
                            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Ketik nama atau NISN..."
                                className="w-full pl-9 pr-4 py-2.5 bg-white border border-slate-200 focus:border-indigo-500 rounded-xl text-sm font-medium text-slate-800 outline-none shadow-2xs"
                            />
                        </div>
                    </div>
                </div>

                {/* Baris Aksi Kolektif & Unduh ZIP */}
                <div className="pt-4 border-t border-slate-200/80 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-xs font-semibold text-slate-600">
                        <Users size={16} className="text-indigo-600 shrink-0" />
                        <span>
                            Menampilkan <strong className="text-slate-900">{filteredStudents.length}</strong> peserta
                            {selectedClass !== 'ALL' ? <> di kelas <strong className="text-indigo-700">{selectedClass}</strong></> : ''}
                            {' '}• TP {activeAcademicYear} ({activeSemester})
                        </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                        <button
                            type="button"
                            disabled={filteredStudents.length === 0 || Boolean(zipProgress)}
                            onClick={() => onOpenPrintCollective(filteredStudents, selectedClass === 'ALL' ? 'Semua Kelas' : selectedClass, activityName)}
                            className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-bold text-xs sm:text-sm shadow-sm flex items-center justify-center gap-2 transition-all cursor-pointer"
                        >
                            <Printer size={16} />
                            <span>Cetak Kolektif ({filteredStudents.length} Kartu)</span>
                        </button>

                        <button
                            type="button"
                            disabled={filteredStudents.length === 0 || Boolean(zipProgress)}
                            onClick={handleDownloadZip}
                            className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-xs sm:text-sm shadow-sm flex items-center justify-center gap-2 transition-all cursor-pointer"
                            title="Unduh seluruh kartu masing-masing peserta terpisah per file PDF di dalam folder Kelas (.zip)"
                        >
                            {zipProgress ? <Loader2 size={16} className="animate-spin" /> : <FolderArchive size={16} />}
                            <span>
                                {zipProgress
                                    ? `Mengemas ZIP (${zipProgress.current}/${zipProgress.total})...`
                                    : 'Unduh Masing-Masing Kartu (.ZIP)'}
                            </span>
                        </button>
                    </div>
                </div>

                {zipProgress && (
                    <div className="bg-white p-3.5 rounded-xl border border-emerald-200 space-y-2 animate-fade-in">
                        <div className="flex justify-between text-xs font-bold text-emerald-700">
                            <span>Membuat PDF Kartu: {zipProgress.name}</span>
                            <span>{Math.round((zipProgress.current / Math.max(zipProgress.total, 1)) * 100)}%</span>
                        </div>
                        <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                            <div
                                className="h-full bg-emerald-500 rounded-full transition-all duration-200"
                                style={{ width: `${Math.round((zipProgress.current / Math.max(zipProgress.total, 1)) * 100)}%` }}
                            />
                        </div>
                    </div>
                )}
            </div>

            {/* Daftar Peserta Perorangan (Unduh PDF Langsung & Cetak Perorangan) */}
            {filteredStudents.length === 0 ? (
                <div className="text-center py-14 bg-slate-50 rounded-2xl border-2 border-dashed border-slate-200">
                    <Users size={42} className="mx-auto text-slate-300 mb-2.5" />
                    <p className="font-bold text-slate-600 text-base">Belum Ada Peserta pada Filter Ini</p>
                    <p className="text-xs text-slate-400 mt-1">Pilih kelas lain atau tambahkan data murid terlebih dahulu di menu Data Murid.</p>
                </div>
            ) : (
                <div className="overflow-x-auto rounded-2xl border border-slate-200 shadow-2xs bg-white">
                    <table className="w-full text-left">
                        <thead className="bg-slate-50 border-b border-slate-200 text-[10px] uppercase font-extrabold text-slate-500 tracking-wider">
                            <tr>
                                <th className="p-3.5 w-12 text-center">No</th>
                                <th className="p-3.5 w-20 text-center">QR Login</th>
                                <th className="p-3.5">Nama Peserta</th>
                                <th className="p-3.5">Kelas</th>
                                <th className="p-3.5">NISN & Sandi</th>
                                <th className="p-3.5 text-right">Unduh Kartu Perorangan</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {filteredStudents.map((st, idx) => (
                                <tr key={st.id} className="hover:bg-slate-50/80 transition-colors">
                                    <td className="p-3.5 text-center font-bold text-slate-400 text-xs">{idx + 1}</td>
                                    <td className="p-3.5 text-center">
                                        <button
                                            type="button"
                                            onClick={() => setPreviewStudentQr(st)}
                                            className="inline-flex p-1 bg-white border border-slate-200 rounded-xl hover:border-indigo-400 transition-all cursor-pointer shadow-2xs group"
                                            title="Klik untuk memperbesar QR Code Siswa"
                                        >
                                            <StudentQrImage student={st} schoolId={schoolData?.id || ''} className="w-11 h-11" />
                                        </button>
                                    </td>
                                    <td className="p-3.5">
                                        <p className="font-extrabold text-slate-900 text-sm">{st.name}</p>
                                        <button
                                            type="button"
                                            onClick={() => setPreviewStudentQr(st)}
                                            className="text-[10px] font-bold text-indigo-600 hover:underline inline-flex items-center gap-1 mt-0.5 cursor-pointer"
                                        >
                                            <Eye size={11} /> Pratinjau Kartu & QR
                                        </button>
                                    </td>
                                    <td className="p-3.5">
                                        <span className="px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 text-slate-700 font-bold text-xs uppercase">
                                            {st.class}
                                        </span>
                                    </td>
                                    <td className="p-3.5">
                                        <div className="font-mono text-xs font-bold text-indigo-700">NISN: {st.nisn || st.nis}</div>
                                        <div className="font-mono text-[11px] text-slate-500">Sandi: <strong className="text-slate-700">{st.password}</strong></div>
                                    </td>
                                    <td className="p-3.5">
                                        <div className="flex flex-wrap items-center justify-end gap-2">
                                            <button
                                                type="button"
                                                disabled={downloadingId === st.id}
                                                onClick={() => handleDownloadSinglePdf(st)}
                                                className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white font-bold text-xs flex items-center gap-1.5 shadow-2xs transition-all cursor-pointer"
                                                title={`Unduh Kartu Peserta ${st.name} dalam bentuk PDF`}
                                            >
                                                {downloadingId === st.id ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
                                                <span>Unduh Kartu PDF</span>
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {/* Modal Pratinjau Kartu & QR Code Perorangan */}
            {previewStudentQr && (
                <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-[9999] flex items-center justify-center p-4 animate-fade-in">
                    <div className="bg-white rounded-3xl shadow-2xl max-w-lg w-full p-6 border border-slate-100">
                        <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
                            <h3 className="font-extrabold text-base text-slate-900 flex items-center gap-2">
                                <QrCode size={18} className="text-indigo-600" />
                                Pratinjau Kartu Peserta & QR Login
                            </h3>
                            <button
                                type="button"
                                onClick={() => setPreviewStudentQr(null)}
                                className="p-1.5 rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        {/* Desain identik dengan PDF Kartu Peserta */}
                        <div className="border-2 border-slate-900 p-1 rounded-md bg-white">
                            <div className="border border-slate-400 p-3.5 rounded-xs space-y-2.5">
                                <div className="flex items-center gap-2.5 border-b border-slate-800 pb-2">
                                    {schoolData?.schoolLogo && (
                                        <img src={schoolData.schoolLogo} alt="Logo" className="w-10 h-10 object-contain shrink-0" />
                                    )}
                                    <div className="text-center flex-1">
                                        <p className="text-[9px] font-bold uppercase text-slate-700 leading-tight">
                                            {schoolData?.dinasPendidikan || 'DINAS PENDIDIKAN DAN KEBUDAYAAN'}
                                        </p>
                                        <p className="font-black text-xs uppercase text-slate-900 leading-tight mt-0.5">{schoolData?.name}</p>
                                        <p className="text-[9px] text-slate-600 font-medium">
                                            Tahun Pelajaran {schoolData?.academicYear || activeAcademicYear} • Semester {schoolData?.semester || activeSemester}
                                        </p>
                                    </div>
                                </div>

                                <div className="bg-slate-800 text-white text-center py-1 px-2 rounded text-[10px] font-extrabold uppercase tracking-wide">
                                    {activityName || 'KARTU PESERTA UJIAN CBT'}
                                </div>

                                <div className="flex items-center justify-between gap-3 pt-1">
                                    <div className="space-y-1.5 text-xs flex-1">
                                        <div className="flex items-center gap-1.5">
                                            <span className="w-24 text-[10px] font-bold text-slate-500">Nama Peserta</span>
                                            <span className="font-bold text-slate-900">: {previewStudentQr.name}</span>
                                        </div>
                                        <div className="flex items-center gap-1.5">
                                            <span className="w-24 text-[10px] font-bold text-slate-500">Kelas</span>
                                            <span className="font-bold text-slate-900">: {previewStudentQr.class}</span>
                                        </div>
                                        <div className="flex items-center gap-1.5">
                                            <span className="w-24 text-[10px] font-bold text-slate-500">Username / NISN</span>
                                            <span>: <code className="px-2 py-0.5 rounded bg-slate-100 border border-slate-300 font-mono font-black text-blue-800 text-xs">{previewStudentQr.nisn || previewStudentQr.nis}</code></span>
                                        </div>
                                        <div className="flex items-center gap-1.5">
                                            <span className="w-24 text-[10px] font-bold text-slate-500">Kata Sandi</span>
                                            <span>: <code className="px-2 py-0.5 rounded bg-slate-100 border border-slate-300 font-mono font-black text-blue-800 text-xs">{previewStudentQr.password}</code></span>
                                        </div>
                                    </div>
                                    <div className="p-2 bg-white rounded-xl border border-indigo-200 shadow-2xs text-center shrink-0">
                                        <StudentQrImage student={previewStudentQr} schoolId={schoolData?.id || ''} className="w-24 h-24 mx-auto" />
                                        <span className="text-[9px] font-extrabold text-indigo-700 uppercase block mt-1">SCAN QR LOGIN</span>
                                        <span className="text-[8px] text-slate-400 block leading-none mt-0.5">Portal Siswa e-Quest</span>
                                    </div>
                                </div>

                                <p className="text-[9px] italic text-slate-500 text-center border-t border-slate-200 pt-1.5">
                                    Gunakan NISN & Kata Sandi atau Scan QR Code di atas pada halaman Portal Siswa untuk mulai ujian.
                                </p>
                            </div>
                        </div>

                        <div className="mt-5">
                            <button
                                type="button"
                                onClick={() => handleDownloadSinglePdf(previewStudentQr)}
                                className="w-full py-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-sm cursor-pointer"
                            >
                                <Download size={15} /> Unduh Kartu Peserta Ini (.PDF)
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
