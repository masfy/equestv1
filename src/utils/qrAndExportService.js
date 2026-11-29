import QRCode from 'qrcode';
import { analyzeStudentResult } from './examEngine.js';

const qrDataUrlCache = new Map();

const safeSlug = (str, fallback = 'Data') =>
    String(str || fallback)
        .trim()
        .replace(/[\\/:*?"<>|]+/g, '')
        .replace(/\s+/g, '_')
        .slice(0, 60) || fallback;

const toBase64Url = (str) => {
    const utf8Bytes = new TextEncoder().encode(str);
    let binary = '';
    utf8Bytes.forEach((b) => { binary += String.fromCharCode(b); });
    return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

const fromBase64Url = (b64url) => {
    let b64 = String(b64url || '').replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4 !== 0) b64 += '=';
    const binary = atob(b64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return new TextDecoder().decode(bytes);
};

export const buildStudentQrLoginPayload = (student, schoolId = '') => {
    const nisn = String(student?.nisn || student?.nis || '').trim();
    const pass = String(student?.password || '').trim();
    const tokenObj = {
        v: 1,
        n: nisn,
        p: pass,
        s: String(student?.schoolId || schoolId || '')
    };
    const encoded = toBase64Url(JSON.stringify(tokenObj));
    const origin = typeof window !== 'undefined' && window.location?.origin
        ? window.location.origin
        : 'https://equest.app';
    return `${origin}/?eq_qr=${encoded}`;
};

export const decodeStudentQrLoginPayload = (rawScanned) => {
    if (!rawScanned || typeof rawScanned !== 'string') return null;
    const trimmed = rawScanned.trim();
    if (!trimmed) return null;

    let tokenParam = '';
    if (trimmed.includes('eq_qr=')) {
        try {
            const url = new URL(trimmed);
            tokenParam = url.searchParams.get('eq_qr') || '';
        } catch (_) {
            const match = trimmed.match(/eq_qr=([A-Za-z0-9\-_]+)/);
            tokenParam = match ? match[1] : '';
        }
    } else if (trimmed.startsWith('EQQR:')) {
        tokenParam = trimmed.slice(5);
    } else if (/^[A-Za-z0-9\-_]{12,}$/.test(trimmed)) {
        tokenParam = trimmed;
    }

    if (tokenParam) {
        try {
            const parsed = JSON.parse(fromBase64Url(tokenParam));
            if (parsed && parsed.n) {
                return {
                    nisn: String(parsed.n).trim(),
                    password: String(parsed.p ?? '').trim(),
                    schoolId: String(parsed.s ?? '').trim()
                };
            }
        } catch (_) {
            // lanjut coba JSON langsung
        }
    }

    try {
        const direct = JSON.parse(trimmed);
        if (direct && (direct.nisn || direct.n)) {
            return {
                nisn: String(direct.nisn || direct.n).trim(),
                password: String(direct.password || direct.p || '').trim(),
                schoolId: String(direct.schoolId || direct.s || '').trim()
            };
        }
    } catch (_) {
        return null;
    }

    return null;
};

export const generateStudentQrDataUrl = async (student, schoolId = '') => {
    const payload = buildStudentQrLoginPayload(student, schoolId);
    if (qrDataUrlCache.has(payload)) {
        return qrDataUrlCache.get(payload);
    }
    const dataUrl = await QRCode.toDataURL(payload, {
        width: 300,
        margin: 1,
        errorCorrectionLevel: 'M',
        color: {
            dark: '#0f172a',
            light: '#ffffff'
        }
    });
    qrDataUrlCache.set(payload, dataUrl);
    return dataUrl;
};

/**
 * Merender 1 Kartu Peserta ke instance dokumen jsPDF (ukuran A6 Landscape: 148 x 105 mm).
 */
const drawStudentCardOnPdf = async (doc, student, schoolData, activityName) => {
    const pageW = 148;
    const pageH = 105;

    // Bingkai luar ganda
    doc.setDrawColor(15, 23, 42);
    doc.setLineWidth(0.8);
    doc.rect(5, 5, pageW - 10, pageH - 10);
    doc.setLineWidth(0.25);
    doc.rect(6.5, 6.5, pageW - 13, pageH - 13);

    // Header Sekolah
    const logoData = schoolData?.schoolLogo || '';
    let hasLogo = false;
    if (logoData && logoData.startsWith('data:image/')) {
        try {
            const fmt = logoData.includes('image/jpeg') || logoData.includes('image/jpg') ? 'JPEG' : 'PNG';
            doc.addImage(logoData, fmt, 10, 9.5, 14, 14);
            hasLogo = true;
        } catch (_) {
            hasLogo = false;
        }
    }

    const headerCenterX = hasLogo ? (pageW + 14) / 2 : pageW / 2;
    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    const dinasText = String(schoolData?.dinasPendidikan || 'DINAS PENDIDIKAN DAN KEBUDAYAAN').toUpperCase();
    doc.text(dinasText, headerCenterX, 13, { align: 'center', maxWidth: hasLogo ? 105 : 124 });

    doc.setFontSize(11);
    const schoolName = String(schoolData?.name || 'SATUAN PENDIDIKAN').toUpperCase();
    doc.text(schoolName, headerCenterX, 18.2, { align: 'center', maxWidth: hasLogo ? 105 : 124 });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    const tpLine = `Tahun Pelajaran ${schoolData?.academicYear || '2026/2027'} • Semester ${schoolData?.semester || 'Ganjil'}`;
    doc.text(tpLine, headerCenterX, 22.8, { align: 'center' });

    doc.setLineWidth(0.5);
    doc.line(9, 25.5, pageW - 9, 25.5);

    // Pita Judul Kartu
    doc.setFillColor(30, 41, 59);
    doc.roundedRect(9, 28, pageW - 18, 8, 1.5, 1.5, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.text(String(activityName || 'KARTU PESERTA UJIAN CBT').toUpperCase(), pageW / 2, 33.2, { align: 'center', maxWidth: pageW - 24 });

    // Area Informasi Kiri
    doc.setTextColor(15, 23, 42);
    const leftX = 11;
    const valX = 43;
    let curY = 44;

    const drawRow = (label, value, isMono = false) => {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8.5);
        doc.setTextColor(71, 85, 105);
        doc.text(label, leftX, curY);
        doc.text(':', valX - 3, curY);

        if (isMono) {
            doc.setFillColor(241, 245, 249);
            doc.setDrawColor(203, 213, 225);
            doc.roundedRect(valX, curY - 4.3, 52, 6.2, 1, 1, 'FD');
            doc.setFont('courier', 'bold');
            doc.setFontSize(9.5);
            doc.setTextColor(30, 64, 175);
            doc.text(String(value || '-'), valX + 2.5, curY);
        } else {
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(9);
            doc.setTextColor(15, 23, 42);
            const lines = doc.splitTextToSize(String(value || '-'), 54);
            doc.text(lines[0] || '-', valX, curY);
        }
        curY += 10;
    };

    drawRow('Nama Peserta', student?.name || '-');
    drawRow('Kelas', student?.class || '-');
    drawRow('Username / NISN', student?.nisn || student?.nis || '-', true);
    drawRow('Kata Sandi', student?.password || '-', true);

    // Kotak QR Code Kanan
    const qrUrl = await generateStudentQrDataUrl(student, schoolData?.id || '');
    const qrBoxX = 101;
    const qrBoxY = 39;
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(199, 210, 254);
    doc.setLineWidth(0.4);
    doc.roundedRect(qrBoxX, qrBoxY, 36, 44, 2, 2, 'FD');
    doc.addImage(qrUrl, 'PNG', qrBoxX + 3, qrBoxY + 2.5, 30, 30);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.5);
    doc.setTextColor(67, 56, 202);
    doc.text('SCAN QR LOGIN', qrBoxX + 18, qrBoxY + 36.5, { align: 'center' });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(5.8);
    doc.setTextColor(100, 116, 139);
    doc.text('Portal Siswa e-Quest', qrBoxX + 18, qrBoxY + 40.2, { align: 'center' });

    // Footer Kartu
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.3);
    doc.line(9, 89, pageW - 9, 89);
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(6.8);
    doc.setTextColor(100, 116, 139);
    doc.text('Gunakan NISN & Kata Sandi atau Scan QR Code di atas pada halaman Portal Siswa untuk mulai ujian.', pageW / 2, 94, { align: 'center' });
};

export const generateSingleStudentCardPdfBytes = async (student, schoolData, activityName) => {
    const { jsPDF } = await import('jspdf');
    const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a6' });
    await drawStudentCardOnPdf(doc, student, schoolData, activityName);
    return doc.output('arraybuffer');
};

export const downloadSingleStudentCardPdf = async (student, schoolData, activityName) => {
    const { jsPDF } = await import('jspdf');
    const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a6' });
    await drawStudentCardOnPdf(doc, student, schoolData, activityName);
    const cls = safeSlug(student?.class, 'Kelas');
    const name = safeSlug(student?.name, 'Siswa');
    const nisn = safeSlug(student?.nisn || student?.nis, '');
    doc.save(`Kartu_Peserta_${cls}_${name}${nisn ? '_' + nisn : ''}.pdf`);
};

export const downloadStudentCardsZip = async ({
    students,
    schoolData,
    activityName,
    classLabel = 'Semua_Kelas',
    onProgress
}) => {
    const JSZipModule = await import('jszip');
    const JSZip = JSZipModule.default || JSZipModule;
    const zip = new JSZip();

    const total = students.length;
    const usedNames = new Set();

    for (let i = 0; i < total; i++) {
        const st = students[i];
        if (onProgress) {
            onProgress(i + 1, total, st.name);
        }
        const pdfBytes = await generateSingleStudentCardPdfBytes(st, schoolData, activityName);
        const folderName = safeSlug(st.class || 'Tanpa_Kelas', 'Kelas');
        const baseName = `${safeSlug(st.name, 'Peserta')}_${safeSlug(st.nisn || st.nis || st.id, 'NISN')}`;
        let relPath = `${folderName}/Kartu_Peserta_${folderName}_${baseName}.pdf`;
        if (usedNames.has(relPath)) {
            relPath = `${folderName}/Kartu_Peserta_${folderName}_${baseName}_${i + 1}.pdf`;
        }
        usedNames.add(relPath);
        zip.file(relPath, pdfBytes);
    }

    const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Kartu_Peserta_${safeSlug(classLabel, 'Kelas')}_${safeSlug(schoolData?.name, 'Sekolah')}.zip`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
};

export const downloadSingleStudentAnalysisPdf = async ({
    result,
    subjectQuestions,
    schoolData,
    studentNisn = '-'
}) => {
    const { jsPDF } = await import('jspdf');
    const analysis = analyzeStudentResult(result, subjectQuestions);
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const pageW = 210;
    const pageH = 297;
    const margin = 14;
    let y = 16;

    // Header Laporan
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(15, 23, 42);
    doc.text(String(schoolData?.name || 'SATUAN PENDIDIKAN').toUpperCase(), pageW / 2, y, { align: 'center' });
    y += 6;
    doc.setFontSize(10.5);
    doc.text('LAPORAN ANALISIS JAWABAN UJIAN SISWA (PERORANGAN)', pageW / 2, y, { align: 'center' });
    y += 5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(71, 85, 105);
    doc.text(`Tahun Pelajaran ${result?.academicYear || schoolData?.academicYear || '2026/2027'} • Semester ${result?.semester || schoolData?.semester || 'Ganjil'}`, pageW / 2, y, { align: 'center' });
    y += 4;
    doc.setDrawColor(30, 41, 59);
    doc.setLineWidth(0.5);
    doc.line(margin, y, pageW - margin, y);
    y += 6;

    // Kotak Biodata & Ringkasan Skor
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(203, 213, 225);
    doc.roundedRect(margin, y, pageW - margin * 2, 26, 2, 2, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(30, 41, 59);
    doc.text(`Nama Peserta : ${result?.studentName || '-'}`, margin + 4, y + 6.5);
    doc.text(`NISN : ${studentNisn || '-'}`, margin + 4, y + 12.5);
    doc.text(`Kelas : ${result?.class || '-'}`, margin + 4, y + 18.5);
    doc.text(`Mata Pelajaran : ${result?.subject || '-'}`, margin + 4, y + 24);

    doc.text(`Total Butir Soal : ${analysis.totalQuestions} Soal`, 115, y + 6.5);
    doc.setTextColor(5, 150, 105);
    doc.text(`Jawaban Benar : ${analysis.correctCount} Soal${analysis.partialCount > 0 ? ` (+${analysis.partialCount} Sebagian)` : ''}`, 115, y + 12.5);
    doc.setTextColor(225, 29, 72);
    doc.text(`Jawaban Salah : ${analysis.wrongCount} Soal`, 115, y + 18.5);
    doc.setTextColor(67, 56, 202);
    doc.setFontSize(10);
    doc.text(`NILAI AKHIR : ${analysis.finalScore.toFixed(1)}  (${analysis.earnedTotal}/${analysis.totalWeight} Poin)`, 115, y + 24.2);

    y += 33;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(15, 23, 42);
    doc.text('RINCIAN JAWABAN SETIAP SOAL:', margin, y);
    y += 5;

    for (const item of analysis.items) {
        const qLines = doc.splitTextToSize(`Soal #${item.number} [${item.type.toUpperCase()}]: ${item.displayPrompt || ''}`, pageW - margin * 2 - 8);
        const ansLines = doc.splitTextToSize(`Jawaban Siswa: ${item.studentAnswerDisplay}`, pageW - margin * 2 - 8);
        const keyLines = doc.splitTextToSize(`Kunci Jawaban: ${item.correctKeyDisplay}`, pageW - margin * 2 - 8);

        const blockH = 12 + (qLines.length + ansLines.length + keyLines.length) * 4.1;
        if (y + blockH > pageH - 16) {
            doc.addPage();
            y = 16;
        }

        doc.setDrawColor(226, 232, 240);
        doc.setFillColor(255, 255, 255);
        doc.roundedRect(margin, y, pageW - margin * 2, blockH, 1.5, 1.5, 'FD');

        // Status Badge
        const statusText = item.status === 'correct'
            ? 'BENAR'
            : item.status === 'partial'
                ? 'BENAR SEBAGIAN'
                : item.status === 'unanswered'
                    ? 'TIDAK DIJAWAB (SALAH)'
                    : 'SALAH';
        if (item.status === 'correct') doc.setTextColor(5, 150, 105);
        else if (item.status === 'partial') doc.setTextColor(217, 119, 6);
        else doc.setTextColor(225, 29, 72);

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8);
        doc.text(`${statusText} • Poin: ${item.earned} / ${item.weight}`, pageW - margin - 4, y + 5.5, { align: 'right' });

        let innerY = y + 5.5;
        doc.setTextColor(15, 23, 42);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8.3);
        doc.text(qLines, margin + 4, innerY);
        innerY += qLines.length * 4.1 + 1.2;

        doc.setFont('helvetica', 'normal');
        doc.setTextColor(51, 65, 85);
        doc.text(ansLines, margin + 4, innerY);
        innerY += ansLines.length * 4.1 + 1;

        doc.setTextColor(5, 150, 105);
        doc.text(keyLines, margin + 4, innerY);

        y += blockH + 3.5;
    }

    doc.save(`Analisis_Jawaban_${safeSlug(result?.class, 'Kelas')}_${safeSlug(result?.studentName, 'Siswa')}_${safeSlug(result?.subject, 'Mapel')}.pdf`);
};

export const downloadSingleStudentAnalysisExcel = async ({
    result,
    subjectQuestions,
    schoolData,
    studentNisn = '-',
    loadSheetJS
}) => {
    const XLSX = await loadSheetJS();
    const analysis = analyzeStudentResult(result, subjectQuestions);

    const rows = [
        ['LAPORAN ANALISIS JAWABAN UJIAN SISWA (PERORANGAN)'],
        ['Satuan Pendidikan', schoolData?.name || '-'],
        ['Nama Peserta', result?.studentName || '-'],
        ['NISN', studentNisn || '-'],
        ['Kelas', result?.class || '-'],
        ['Mata Pelajaran', result?.subject || '-'],
        ['Jumlah Soal', analysis.totalQuestions],
        ['Jumlah Benar', analysis.correctCount],
        ['Jumlah Benar Sebagian', analysis.partialCount],
        ['Jumlah Salah / Kosong', analysis.wrongCount],
        ['Total Poin', `${analysis.earnedTotal} / ${analysis.totalWeight}`],
        ['Nilai Akhir', Number(analysis.finalScore).toFixed(1)],
        [],
        ['No Soal', 'Tipe Soal', 'Level Kognitif', 'Indikator', 'Pertanyaan', 'Jawaban Siswa', 'Kunci Jawaban', 'Status', 'Poin Didapat', 'Bobot Maks']
    ];

    analysis.items.forEach((it) => {
        const stLabel = it.status === 'correct'
            ? 'BENAR'
            : it.status === 'partial'
                ? 'SEBAGIAN'
                : 'SALAH';
        rows.push([
            it.number,
            it.type.toUpperCase(),
            it.question?.difficulty || 'MOTS',
            it.question?.indicator || '-',
            it.displayPrompt || '',
            it.studentAnswerDisplay,
            it.correctKeyDisplay,
            stLabel,
            it.earned,
            it.weight
        ]);
    });

    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet(rows);
    XLSX.utils.book_append_sheet(wb, ws, 'Analisis Siswa');
    XLSX.writeFile(wb, `Analisis_Siswa_${safeSlug(result?.class, 'Kelas')}_${safeSlug(result?.studentName, 'Siswa')}.xlsx`);
};

export const downloadCollectiveAnalysisExcel = async ({
    resultsList,
    getQuestionsForSubjectName,
    schoolData,
    studentsList = [],
    filterClassLabel = 'Semua_Kelas',
    filterSubjectLabel = 'Semua_Mapel',
    loadSheetJS
}) => {
    const XLSX = await loadSheetJS();
    const sorted = [...resultsList].sort((a, b) => Number(b.score || 0) - Number(a.score || 0));

    const summaryRows = [
        ['REKAPITULASI & ANALISIS JAWABAN KOLEKTIF PESERTA UJIAN'],
        ['Satuan Pendidikan', schoolData?.name || '-'],
        ['Filter Kelas', filterClassLabel || 'Seluruh Kelas'],
        ['Filter Mata Pelajaran', filterSubjectLabel || 'Seluruh Mata Pelajaran'],
        ['Tahun Pelajaran', `${schoolData?.academicYear || '2026/2027'} - Semester ${schoolData?.semester || 'Ganjil'}`],
        [],
        ['Rank', 'NISN', 'Nama Peserta', 'Kelas', 'Mata Pelajaran', 'Jumlah Soal', 'Jumlah Benar', 'Benar Sebagian', 'Jumlah Salah', 'Poin Diperoleh', 'Total Bobot', 'Nilai Akhir', 'Status']
    ];

    let maxQCount = 0;
    const analyzedRecords = sorted.map((res, idx) => {
        const stObj = studentsList.find(st => st.id === res.studentId || st.name === res.studentName);
        const nisn = res.nisn || res.nis || stObj?.nisn || stObj?.nis || '-';
        const subjQs = getQuestionsForSubjectName(res.subject, res.class);
        const analysis = analyzeStudentResult(res, subjQs);
        if (analysis.items.length > maxQCount) maxQCount = analysis.items.length;

        summaryRows.push([
            idx + 1,
            nisn,
            res.studentName,
            res.class,
            res.subject,
            analysis.totalQuestions,
            analysis.correctCount,
            analysis.partialCount,
            analysis.wrongCount,
            analysis.earnedTotal,
            analysis.totalWeight,
            Number(analysis.finalScore).toFixed(1),
            Number(analysis.finalScore) >= 75 ? 'LULUS' : 'REMEDIAL'
        ]);

        return { res, nisn, analysis };
    });

    const matrixHeader = ['No', 'NISN', 'Nama Peserta', 'Kelas', 'Mata Pelajaran', 'Benar', 'Sebagian', 'Salah', 'Nilai Akhir'];
    for (let qIdx = 1; qIdx <= maxQCount; qIdx++) {
        matrixHeader.push(`Soal ${qIdx} (Status & Jawaban)`);
        matrixHeader.push(`Poin S${qIdx}`);
    }

    const matrixRows = [
        ['RINCIAN JAWABAN PER BUTIR SOAL (KOLEKTIF)'],
        [],
        matrixHeader
    ];

    analyzedRecords.forEach(({ res, nisn, analysis }, idx) => {
        const row = [
            idx + 1,
            nisn,
            res.studentName,
            res.class,
            res.subject,
            analysis.correctCount,
            analysis.partialCount,
            analysis.wrongCount,
            Number(analysis.finalScore).toFixed(1)
        ];
        for (let qIdx = 0; qIdx < maxQCount; qIdx++) {
            const it = analysis.items[qIdx];
            if (it) {
                const badge = it.status === 'correct' ? '✓ BENAR' : it.status === 'partial' ? '◐ SEBAGIAN' : '✕ SALAH';
                row.push(`[${badge}] ${it.studentAnswerDisplay.replace(/\n/g, ' ; ')}`);
                row.push(it.earned);
            } else {
                row.push('-');
                row.push('');
            }
        }
        matrixRows.push(row);
    });

    const wb = XLSX.utils.book_new();
    const wsSummary = XLSX.utils.aoa_to_sheet(summaryRows);
    const wsMatrix = XLSX.utils.aoa_to_sheet(matrixRows);
    XLSX.utils.book_append_sheet(wb, wsSummary, 'Rekap Benar Salah');
    XLSX.utils.book_append_sheet(wb, wsMatrix, 'Rincian Tiap Soal');
    XLSX.writeFile(wb, `Analisis_Kolektif_${safeSlug(filterClassLabel, 'Semua_Kelas')}_${safeSlug(filterSubjectLabel, 'Semua_Mapel')}.xlsx`);
};

export const downloadCollectiveAnalysisPdf = async ({
    resultsList,
    getQuestionsForSubjectName,
    schoolData,
    studentsList = [],
    filterClassLabel = 'Seluruh Kelas',
    filterSubjectLabel = 'Seluruh Mata Pelajaran'
}) => {
    const { jsPDF } = await import('jspdf');
    const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
    const pageW = 297;
    const pageH = 210;
    const margin = 12;
    let y = 15;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(15, 23, 42);
    doc.text(String(schoolData?.name || 'SATUAN PENDIDIKAN').toUpperCase(), pageW / 2, y, { align: 'center' });
    y += 6;
    doc.setFontSize(10.5);
    doc.text('REKAPITULASI ANALISIS JAWABAN KOLEKTIF PESERTA UJIAN', pageW / 2, y, { align: 'center' });
    y += 5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(71, 85, 105);
    doc.text(`Kelas: ${filterClassLabel || 'Seluruh Kelas'} • Mata Pelajaran: ${filterSubjectLabel || 'Seluruh Mata Pelajaran'} • TP ${schoolData?.academicYear || '2026/2027'} (${schoolData?.semester || 'Ganjil'})`, pageW / 2, y, { align: 'center' });
    y += 6;

    const cols = [
        { title: 'No', w: 10 },
        { title: 'NISN', w: 28 },
        { title: 'Nama Peserta', w: 58 },
        { title: 'Kelas', w: 24 },
        { title: 'Mata Pelajaran', w: 45 },
        { title: 'Jml Soal', w: 18 },
        { title: 'Benar', w: 18 },
        { title: 'Sebagian', w: 20 },
        { title: 'Salah', w: 18 },
        { title: 'Nilai', w: 18 },
        { title: 'Status', w: 16 }
    ];

    const drawTableHeader = () => {
        doc.setFillColor(30, 41, 59);
        doc.rect(margin, y, pageW - margin * 2, 8, 'F');
        doc.setTextColor(255, 255, 255);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8);
        let curX = margin + 2;
        cols.forEach((c) => {
            doc.text(c.title, curX, y + 5.3);
            curX += c.w;
        });
        y += 8;
    };

    drawTableHeader();

    const sorted = [...resultsList].sort((a, b) => Number(b.score || 0) - Number(a.score || 0));
    sorted.forEach((res, idx) => {
        if (y + 7.5 > pageH - 14) {
            doc.addPage();
            y = 15;
            drawTableHeader();
        }
        const stObj = studentsList.find(st => st.id === res.studentId || st.name === res.studentName);
        const nisn = res.nisn || res.nis || stObj?.nisn || stObj?.nis || '-';
        const subjQs = getQuestionsForSubjectName(res.subject, res.class);
        const an = analyzeStudentResult(res, subjQs);

        if (idx % 2 === 1) {
            doc.setFillColor(248, 250, 252);
            doc.rect(margin, y, pageW - margin * 2, 7.2, 'F');
        }
        doc.setDrawColor(226, 232, 240);
        doc.line(margin, y + 7.2, pageW - margin, y + 7.2);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8);
        doc.setTextColor(30, 41, 59);

        const values = [
            String(idx + 1),
            String(nisn),
            String(res.studentName || '-').slice(0, 30),
            String(res.class || '-'),
            String(res.subject || '-').slice(0, 24),
            String(an.totalQuestions),
            String(an.correctCount),
            String(an.partialCount),
            String(an.wrongCount),
            Number(an.finalScore).toFixed(1),
            Number(an.finalScore) >= 75 ? 'LULUS' : 'REMEDIAL'
        ];

        let curX = margin + 2;
        values.forEach((v, cIdx) => {
            if (cIdx === 6) doc.setTextColor(5, 150, 105);
            else if (cIdx === 8) doc.setTextColor(225, 29, 72);
            else if (cIdx === 9) { doc.setFont('helvetica', 'bold'); doc.setTextColor(67, 56, 202); }
            else { doc.setFont('helvetica', 'normal'); doc.setTextColor(30, 41, 59); }
            doc.text(v, curX, y + 5);
            curX += cols[cIdx].w;
        });

        y += 7.2;
    });

    doc.save(`Rekap_Analisis_Kolektif_${safeSlug(filterClassLabel, 'Semua_Kelas')}_${safeSlug(filterSubjectLabel, 'Semua_Mapel')}.pdf`);
};
