import QRCode from 'qrcode';
import {
    analyzeStudentResult,
    buildCollectiveAnalysisSummary,
    formatSemesterLabel,
    formatExamCompletionDateTime
} from './examEngine.js';

const qrDataUrlCache = new Map();

const safeSlug = (str, fallback = 'Data') =>
    String(str || fallback)
        .trim()
        .replace(/[\\/:*?"<>|]+/g, '')
        .replace(/\s+/g, '_')
        .slice(0, 60) || fallback;

/**
 * Membersihkan simbol non-Latin1 agar font standar jsPDF (Helvetica WinAnsi) tidak rusak
 * dan memotong kata super panjang tanpa spasi agar teks TIDAK PERNAH keluar dari kertas.
 */
export const cleanPdfText = (raw, fallback = '-') => {
    if (raw === undefined || raw === null) return fallback;
    let str = String(raw)
        .replace(/<[^>]*>/g, ' ')
        .replace(/&nbsp;/gi, ' ')
        .replace(/&amp;/gi, '&')
        .replace(/&lt;/gi, '<')
        .replace(/&gt;/gi, '>')
        .replace(/&quot;/gi, '"')
        .replace(/[✓✔]/g, '[Benar]')
        .replace(/[✕✖✗✘]/g, '[Salah]')
        .replace(/[◐◑]/g, '[Sebagian]')
        .replace(/[⟷↔]/g, '<->')
        .replace(/[→➔➜]/g, '->')
        .replace(/[•●▪]/g, '-')
        .replace(/[“”]/g, '"')
        .replace(/[‘’]/g, "'")
        .replace(/[–—]/g, '-')
        // Hilangkan karakter di luar Latin-1 yang tidak didukung font bawaan jsPDF
        .replace(/[^\x09\x0A\x0D\x20-\xFF]/g, '');

    // Pecah rangkaian karakter sangat panjang (>36 karakter tanpa spasi) supaya pembungkus baris selalu aman
    str = str
        .split('\n')
        .map((line) =>
            line
                .replace(/[ \t]+/g, ' ')
                .trim()
                .replace(/(\S{36})(?=\S)/g, '$1 ')
        )
        .join('\n')
        .trim();

    return str || fallback;
};

const wrapPdfLines = (doc, text, maxWidth, fontStyle = 'normal', fontSize = 8.2) => {
    doc.setFont('helvetica', fontStyle);
    doc.setFontSize(fontSize);
    const cleaned = cleanPdfText(text, '-');
    const paragraphs = cleaned.split('\n');
    const out = [];
    paragraphs.forEach((p) => {
        const lines = doc.splitTextToSize(p || '-', Math.max(12, maxWidth));
        if (Array.isArray(lines)) out.push(...lines);
        else if (lines) out.push(String(lines));
    });
    return out.length > 0 ? out : ['-'];
};

const addPageFooters = (doc, schoolName = 'e-Quest CBT') => {
    const totalPages = doc.getNumberOfPages();
    for (let p = 1; p <= totalPages; p++) {
        doc.setPage(p);
        const pw = doc.internal.pageSize.getWidth();
        const ph = doc.internal.pageSize.getHeight();
        doc.setDrawColor(226, 232, 240);
        doc.setLineWidth(0.25);
        doc.line(12, ph - 10, pw - 12, ph - 10);
        doc.setFont('helvetica', 'italic');
        doc.setFontSize(7);
        doc.setTextColor(100, 116, 139);
        doc.text(cleanPdfText(`${schoolName} - Laporan Resmi Sistem Asesmen Digital e-Quest`), 12, ph - 6.2, {
            maxWidth: pw - 65
        });
        doc.setFont('helvetica', 'bold');
        doc.text(`Hal. ${p} / ${totalPages}`, pw - 12, ph - 6.2, { align: 'right' });
    }
};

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

    doc.setDrawColor(15, 23, 42);
    doc.setLineWidth(0.8);
    doc.rect(5, 5, pageW - 10, pageH - 10);
    doc.setLineWidth(0.25);
    doc.rect(6.5, 6.5, pageW - 13, pageH - 13);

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
    const dinasText = cleanPdfText(schoolData?.dinasPendidikan || 'DINAS PENDIDIKAN DAN KEBUDAYAAN').toUpperCase();
    doc.text(dinasText, headerCenterX, 13, { align: 'center', maxWidth: hasLogo ? 105 : 124 });

    doc.setFontSize(11);
    const schoolName = cleanPdfText(schoolData?.name || 'SATUAN PENDIDIKAN').toUpperCase();
    doc.text(schoolName, headerCenterX, 18.2, { align: 'center', maxWidth: hasLogo ? 105 : 124 });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    const tpLine = cleanPdfText(`Tahun Pelajaran ${schoolData?.academicYear || '2026/2027'} - ${formatSemesterLabel(schoolData?.semester || 'Ganjil')}`);
    doc.text(tpLine, headerCenterX, 22.8, { align: 'center', maxWidth: hasLogo ? 105 : 124 });

    doc.setLineWidth(0.5);
    doc.line(9, 25.5, pageW - 9, 25.5);

    doc.setFillColor(30, 41, 59);
    doc.roundedRect(9, 28, pageW - 18, 8, 1.5, 1.5, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.text(cleanPdfText(activityName || 'KARTU PESERTA UJIAN CBT').toUpperCase(), pageW / 2, 33.2, { align: 'center', maxWidth: pageW - 24 });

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
            doc.setFontSize(9.2);
            doc.setTextColor(30, 64, 175);
            const monoLines = doc.splitTextToSize(cleanPdfText(value, '-'), 48);
            doc.text(monoLines[0] || '-', valX + 2.5, curY);
        } else {
            const lines = wrapPdfLines(doc, value, 53, 'bold', 8.8);
            doc.setTextColor(15, 23, 42);
            doc.text(lines[0] || '-', valX, curY);
        }
        curY += 10;
    };

    drawRow('Nama Peserta', student?.name || '-');
    drawRow('Kelas', student?.class || '-');
    drawRow('Username / NISN', student?.nisn || student?.nis || '-', true);
    drawRow('Kata Sandi', student?.password || '-', true);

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

    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.3);
    doc.line(9, 89, pageW - 9, 89);
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(6.8);
    doc.setTextColor(100, 116, 139);
    doc.text('Gunakan NISN & Kata Sandi atau Scan QR Code di atas pada halaman Portal Siswa untuk mulai ujian.', pageW / 2, 94, { align: 'center', maxWidth: pageW - 20 });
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

/**
 * Menggambar Kop Sekolah standar pada PDF A4 (Portrait maupun Landscape) tanpa teks keluar kertas.
 */
const drawPdfOfficialHeader = (doc, schoolData, reportTitle, subTitleLine, margin, pageW) => {
    const usableW = pageW - margin * 2;
    let y = 13;

    const logoData = schoolData?.schoolLogo || '';
    let hasLogo = false;
    if (logoData && logoData.startsWith('data:image/')) {
        try {
            const fmt = logoData.includes('image/jpeg') || logoData.includes('image/jpg') ? 'JPEG' : 'PNG';
            doc.addImage(logoData, fmt, margin, y - 3, 15, 15);
            hasLogo = true;
        } catch (_) {
            hasLogo = false;
        }
    }

    const textMaxW = hasLogo ? usableW - 34 : usableW - 8;
    const centerX = pageW / 2;

    doc.setTextColor(71, 85, 105);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.text(cleanPdfText(schoolData?.dinasPendidikan || 'DINAS PENDIDIKAN DAN KEBUDAYAAN').toUpperCase(), centerX, y, {
        align: 'center',
        maxWidth: textMaxW
    });
    y += 4.8;

    doc.setTextColor(15, 23, 42);
    doc.setFontSize(12);
    const scNameLines = wrapPdfLines(doc, String(schoolData?.name || 'SATUAN PENDIDIKAN').toUpperCase(), textMaxW, 'bold', 12);
    doc.text(scNameLines[0], centerX, y, { align: 'center' });
    y += 5;

    doc.setFontSize(9.5);
    doc.setTextColor(30, 41, 59);
    doc.text(cleanPdfText(reportTitle).toUpperCase(), centerX, y, { align: 'center', maxWidth: textMaxW });
    y += 4.3;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.8);
    doc.setTextColor(100, 116, 139);
    doc.text(cleanPdfText(subTitleLine), centerX, y, { align: 'center', maxWidth: usableW - 4 });
    y += 3.5;

    doc.setDrawColor(15, 23, 42);
    doc.setLineWidth(0.6);
    doc.line(margin, y, pageW - margin, y);
    doc.setLineWidth(0.2);
    doc.line(margin, y + 1, pageW - margin, y + 1);

    return y + 5.5;
};

/**
 * Unduh Analisis Jawaban Perorangan Siswa (A4 Portrait) - Anti Overflow & Multi-halaman Aman.
 */
export const downloadSingleStudentAnalysisPdf = async ({
    result,
    subjectQuestions,
    schoolData,
    studentNisn = '-'
}) => {
    const { jsPDF } = await import('jspdf');
    const analysis = analyzeStudentResult(result, subjectQuestions);
    // Ukuran Kertas F4 Portrait Otomatis (215 x 330 mm)
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: [215, 330] });
    const pageW = 215;
    const pageH = 330;
    const margin = 14;
    const bottomLimit = pageH - 16;
    const usableW = pageW - margin * 2; // 187 mm

    const semLabel = formatSemesterLabel(result?.semester || schoolData?.semester || 'Ganjil');
    const tpText = `Tahun Pelajaran ${result?.academicYear || schoolData?.academicYear || '2026/2027'} - ${semLabel}`;

    const renderPageHeader = () =>
        drawPdfOfficialHeader(
            doc,
            schoolData,
            'LAPORAN ANALISIS JAWABAN UJIAN SISWA (PERORANGAN)',
            tpText,
            margin,
            pageW
        );

    let y = renderPageHeader();

    // Hitung tinggi dinamis Kotak Biodata Kiri & Ringkasan Skor Kanan agar nama/mapel panjang tidak pernah menabrak kolom
    const colW = (usableW - 10) / 2; // 86 mm masing-masing kolom
    const completionDt = formatExamCompletionDateTime(result);
    const leftBioItems = [
        { k: 'Nama Peserta', v: result?.studentName || '-' },
        { k: 'NISN', v: studentNisn || '-' },
        { k: 'Kelas', v: result?.class || '-' },
        { k: 'Mata Pelajaran', v: result?.subject || '-' },
        { k: 'Waktu Selesai', v: completionDt.fullLabel }
    ];

    const preparedBio = leftBioItems.map((b) => ({
        label: b.k,
        lines: wrapPdfLines(doc, b.v, colW - 31, 'bold', 8.3)
    }));
    const leftHeight = preparedBio.reduce((acc, b) => acc + Math.max(1, b.lines.length) * 4.2 + 1.4, 5);
    const bioBoxH = Math.max(28, leftHeight + 2);

    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.35);
    doc.roundedRect(margin, y, usableW, bioBoxH, 2, 2, 'FD');

    // Garis pemisah tengah kotak biodata
    const midX = margin + colW + 4;
    doc.setDrawColor(226, 232, 240);
    doc.line(midX - 2, y + 3, midX - 2, y + bioBoxH - 3);

    let bioY = y + 5.8;
    preparedBio.forEach((b) => {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8);
        doc.setTextColor(100, 116, 139);
        doc.text(b.label, margin + 3.5, bioY);
        doc.text(':', margin + 29, bioY);

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8.3);
        doc.setTextColor(15, 23, 42);
        doc.text(b.lines, margin + 31.5, bioY);
        bioY += Math.max(1, b.lines.length) * 4.2 + 1.4;
    });

    // Kolom Kanan: Ringkasan Skor & Nilai Akhir (terkunci rapi di dalam batas kanan)
    const rightX = midX + 2;
    const rightMaxW = pageW - margin - rightX - 3;
    let rY = y + 5.8;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.2);
    doc.setTextColor(51, 65, 85);
    doc.text(cleanPdfText(`Jumlah Soal : ${analysis.totalQuestions} Butir`), rightX, rY, { maxWidth: rightMaxW });
    rY += 5.2;

    doc.setTextColor(5, 150, 105);
    const benarTxt = `Benar : ${analysis.correctCount} Soal${analysis.partialCount > 0 ? ` (+${analysis.partialCount} Sebagian)` : ''}`;
    doc.text(cleanPdfText(benarTxt), rightX, rY, { maxWidth: rightMaxW });
    rY += 5.2;

    doc.setTextColor(225, 29, 72);
    doc.text(cleanPdfText(`Salah / Kosong : ${analysis.wrongCount} Soal`), rightX, rY, { maxWidth: rightMaxW });
    rY += 5.8;

    // Pita Skor Akhir Rapi di dalam kotak
    const passStatus = analysis.finalScore >= 75 ? 'LULUS' : 'REMEDIAL';
    doc.setFillColor(238, 242, 255);
    doc.setDrawColor(199, 210, 254);
    doc.roundedRect(rightX, rY - 3.8, rightMaxW, 8.2, 1.5, 1.5, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(55, 48, 163);
    const scoreBannerTxt = `NILAI: ${analysis.finalScore.toFixed(1)} (${analysis.earnedTotal}/${analysis.totalWeight} Poin) - ${passStatus}`;
    const clampedScoreLines = wrapPdfLines(doc, scoreBannerTxt, rightMaxW - 4, 'bold', 8.3);
    doc.text(clampedScoreLines[0], rightX + 2, rY + 1.4);

    y += bioBoxH + 6;

    // Judul Seksi Rincian
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(15, 23, 42);
    doc.text('RINCIAN ANALISIS JAWABAN SETIAP BUTIR SOAL', margin, y);
    y += 4.5;

    const innerPad = 3.5;
    const textInnerW = usableW - innerPad * 2; // 175 mm tepat di dalam kotak

    const ensureSpace = (neededH) => {
        if (y + neededH > bottomLimit) {
            doc.addPage([215, 330], 'portrait');
            y = renderPageHeader();
            return true;
        }
        return false;
    };

    // Helper merender blok baris panjang yang aman berpindah halaman tanpa pernah keluar batas bawah kertas
    const renderSafeLinesBlock = (lines, fontStyle, fontSize, colorRgb, bgFillRgb = null, borderRgb = null, titleLabel = '') => {
        const lineH = 3.9;
        let idx = 0;
        let isFirstChunk = true;

        while (idx < lines.length) {
            const titleOffset = (isFirstChunk && titleLabel) ? 4.2 : 0;
            const minNeeded = titleOffset + lineH + 4;
            ensureSpace(minNeeded);

            const availH = bottomLimit - y - 2;
            const maxLinesFit = Math.max(1, Math.floor((availH - titleOffset - 3.5) / lineH));
            const chunk = lines.slice(idx, idx + maxLinesFit);
            const boxH = titleOffset + chunk.length * lineH + 3.2;

            if (bgFillRgb) {
                doc.setFillColor(...bgFillRgb);
                if (borderRgb) {
                    doc.setDrawColor(...borderRgb);
                    doc.setLineWidth(0.25);
                    doc.roundedRect(margin + 2.5, y, usableW - 5, boxH, 1.2, 1.2, 'FD');
                } else {
                    doc.roundedRect(margin + 2.5, y, usableW - 5, boxH, 1.2, 1.2, 'F');
                }
            }

            let curTextY = y + 3.6;
            if (isFirstChunk && titleLabel) {
                doc.setFont('helvetica', 'bold');
                doc.setFontSize(7.3);
                doc.setTextColor(71, 85, 105);
                doc.text(titleLabel, margin + 5, curTextY);
                curTextY += 4.1;
            }

            doc.setFont('helvetica', fontStyle);
            doc.setFontSize(fontSize);
            doc.setTextColor(...colorRgb);
            doc.text(chunk, margin + (bgFillRgb ? 5 : innerPad), curTextY);

            y += boxH + 1.6;
            idx += chunk.length;
            isFirstChunk = false;
        }
    };

    for (const item of analysis.items) {
        const promptLines = wrapPdfLines(doc, item.displayPrompt || '-', textInnerW, 'bold', 8.2);
        const ansLines = wrapPdfLines(doc, item.studentAnswerDisplay || 'Tidak dijawab', usableW - 10, 'normal', 7.9);
        const keyLines = wrapPdfLines(doc, item.correctKeyDisplay || '-', usableW - 10, 'normal', 7.9);

        // Pastikan minimal header + 2 baris soal muat di halaman ini
        ensureSpace(24);

        // Header Strip Kartu Soal (Kiri & Kanan terpisah rapi, tidak akan bertabrakan)
        const headerH = 7.2;
        if (item.status === 'correct') doc.setFillColor(236, 253, 245);
        else if (item.status === 'partial') doc.setFillColor(255, 251, 235);
        else doc.setFillColor(255, 241, 242);

        doc.setDrawColor(203, 213, 225);
        doc.setLineWidth(0.3);
        doc.roundedRect(margin, y, usableW, headerH, 1.5, 1.5, 'FD');

        const qMetaLeft = cleanPdfText(`Soal #${item.number}  |  ${item.typeLabel || item.type.toUpperCase()}  |  ${item.question?.difficulty || 'MOTS'}`);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8);
        doc.setTextColor(15, 23, 42);
        doc.text(qMetaLeft, margin + 3.5, y + 4.8, { maxWidth: 108 });

        const statusBadge = item.status === 'correct'
            ? 'BENAR'
            : item.status === 'partial'
                ? 'BENAR SEBAGIAN'
                : item.status === 'unanswered'
                    ? 'TIDAK DIJAWAB'
                    : 'SALAH';

        if (item.status === 'correct') doc.setTextColor(5, 150, 105);
        else if (item.status === 'partial') doc.setTextColor(180, 83, 9);
        else doc.setTextColor(225, 29, 72);

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7.8);
        doc.text(
            cleanPdfText(`${statusBadge}  |  Poin: ${item.earned} / ${item.weight}`),
            pageW - margin - 3.5,
            y + 4.8,
            { align: 'right', maxWidth: 68 }
        );

        y += headerH + 1.5;

        // Teks Pertanyaan
        renderSafeLinesBlock(promptLines, 'bold', 8.2, [15, 23, 42]);

        // Kotak Jawaban Siswa
        const ansBg = item.status === 'correct'
            ? [240, 253, 244]
            : item.status === 'partial'
                ? [254, 252, 232]
                : [255, 241, 242];
        const ansBorder = item.status === 'correct'
            ? [187, 247, 208]
            : item.status === 'partial'
                ? [253, 230, 138]
                : [254, 205, 211];
        renderSafeLinesBlock(ansLines, 'normal', 7.9, [30, 41, 59], ansBg, ansBorder, 'JAWABAN SISWA:');

        // Kotak Kunci Jawaban
        renderSafeLinesBlock(keyLines, 'normal', 7.9, [6, 95, 70], [248, 250, 252], [203, 213, 225], 'KUNCI JAWABAN:');

        // Garis pemisah antar soal
        doc.setDrawColor(226, 232, 240);
        doc.setLineWidth(0.25);
        doc.line(margin, y + 0.5, pageW - margin, y + 0.5);
        y += 3.5;
    }

    addPageFooters(doc, schoolData?.name || 'Satuan Pendidikan');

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

    const completionDt = formatExamCompletionDateTime(result);
    const rows = [
        ['LAPORAN ANALISIS JAWABAN UJIAN SISWA (PERORANGAN)'],
        ['Satuan Pendidikan', schoolData?.name || '-'],
        ['Tahun Pelajaran', `${result?.academicYear || schoolData?.academicYear || '2026/2027'} - ${formatSemesterLabel(result?.semester || schoolData?.semester || 'Ganjil')}`],
        ['Nama Peserta', result?.studentName || '-'],
        ['NISN', studentNisn || '-'],
        ['Kelas', result?.class || '-'],
        ['Mata Pelajaran', result?.subject || '-'],
        ['Tanggal & Waktu Selesai', completionDt.fullLabel],
        ['Jumlah Soal', analysis.totalQuestions],
        ['Jumlah Benar', analysis.correctCount],
        ['Jumlah Benar Sebagian', analysis.partialCount],
        ['Jumlah Salah / Kosong', analysis.wrongCount],
        ['Total Poin', `${analysis.earnedTotal} / ${analysis.totalWeight}`],
        ['Nilai Akhir', Number(analysis.finalScore).toFixed(1)],
        [],
        ['No Soal', 'Tipe Soal', 'Level Kognitif', 'Indikator / TP', 'Pertanyaan', 'Jawaban Siswa', 'Kunci Jawaban', 'Status', 'Poin Didapat', 'Bobot Maks']
    ];

    analysis.items.forEach((it) => {
        const stLabel = it.status === 'correct'
            ? 'BENAR'
            : it.status === 'partial'
                ? 'BENAR SEBAGIAN'
                : it.status === 'unanswered'
                    ? 'TIDAK DIJAWAB'
                    : 'SALAH';
        rows.push([
            it.number,
            it.typeLabel || it.type.toUpperCase(),
            it.question?.difficulty || 'MOTS',
            it.question?.indicator || it.question?.tujuanPembelajaran || '-',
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
    ws['!cols'] = [
        { wch: 9 },
        { wch: 22 },
        { wch: 14 },
        { wch: 30 },
        { wch: 44 },
        { wch: 36 },
        { wch: 36 },
        { wch: 16 },
        { wch: 13 },
        { wch: 12 }
    ];
    XLSX.utils.book_append_sheet(wb, ws, 'Analisis Siswa');
    XLSX.writeFile(wb, `Analisis_Siswa_${safeSlug(result?.class, 'Kelas')}_${safeSlug(result?.studentName, 'Siswa')}.xlsx`);
};

export const downloadCollectiveAnalysisExcel = async ({
    resultsList,
    getQuestionsForSubjectName,
    getQuestionsForResultItem,
    schoolData,
    studentsList = [],
    filterClassLabel = 'Semua_Kelas',
    filterSubjectLabel = 'Semua_Mapel',
    loadSheetJS
}) => {
    const XLSX = await loadSheetJS();
    const resolveQs = (res) => {
        if (typeof getQuestionsForResultItem === 'function') return getQuestionsForResultItem(res);
        if (typeof getQuestionsForSubjectName === 'function') return getQuestionsForSubjectName(res.subject, res.class);
        return [];
    };

    const collective = buildCollectiveAnalysisSummary(resultsList, resolveQs);

    const summaryRows = [
        ['REKAPITULASI & DASHBOARD ANALISIS KOLEKTIF PESERTA UJIAN'],
        ['Satuan Pendidikan', schoolData?.name || '-'],
        ['Filter Kelas', filterClassLabel || 'Seluruh Kelas'],
        ['Filter Mata Pelajaran', filterSubjectLabel || 'Seluruh Mata Pelajaran'],
        ['Tahun Pelajaran', `${schoolData?.academicYear || '2026/2027'} - ${formatSemesterLabel(schoolData?.semester || 'Ganjil')}`],
        ['Rata-rata Nilai Kolektif', collective.avgScore.toFixed(1)],
        ['Nilai Tertinggi / Terendah', `${collective.highestScore.toFixed(1)} / ${collective.lowestScore.toFixed(1)}`],
        ['Ketuntasan Kolektif (>=75)', `${collective.passCount} Lulus / ${collective.remedialCount} Remedial (${collective.passRate}%)`],
        [],
        ['Rank', 'NISN', 'Nama Peserta', 'Kelas', 'Mata Pelajaran', 'Tanggal & Waktu Selesai', 'Jumlah Soal', 'Jumlah Benar', 'Benar Sebagian', 'Jumlah Salah', 'Poin Diperoleh', 'Total Bobot', 'Nilai Akhir', 'Status']
    ];

    let maxQCount = 0;
    const analyzedRecords = collective.studentRecords.map(({ result: res, analysis }, idx) => {
        const stObj = studentsList.find(st => st.id === res.studentId || st.name === res.studentName);
        const nisn = res.nisn || res.nis || stObj?.nisn || stObj?.nis || '-';
        const dtInfo = formatExamCompletionDateTime(res);
        if (analysis.items.length > maxQCount) maxQCount = analysis.items.length;

        summaryRows.push([
            idx + 1,
            nisn,
            res.studentName,
            res.class,
            res.subject,
            dtInfo.fullLabel,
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

    const itemSheetRows = [
        ['ANALISIS BUTIR SOAL & DAYA SERAP KOLEKTIF'],
        ['Satuan Pendidikan', schoolData?.name || '-'],
        [],
        ['No', 'Mata Pelajaran', 'Tipe Soal', 'Level', 'Bobot Poin', 'Indikator / TP', 'Pertanyaan', 'Peserta Menjawab', 'Jml Benar', 'Benar Sebagian', 'Jml Salah', 'Daya Serap (%)', 'Kategori Kesukaran']
    ];

    collective.itemStats.forEach((it) => {
        itemSheetRows.push([
            it.number,
            it.subject,
            it.typeLabel,
            it.difficulty,
            it.weight,
            it.indicator,
            it.promptText,
            it.participantCount,
            it.correctCount,
            it.partialCount,
            it.wrongCount,
            `${it.masteryPct}%`,
            it.difficultyCategory
        ]);
    });

    const matrixHeader = ['No', 'NISN', 'Nama Peserta', 'Kelas', 'Mata Pelajaran', 'Tanggal & Waktu Selesai', 'Benar', 'Sebagian', 'Salah', 'Nilai Akhir'];
    for (let qIdx = 1; qIdx <= maxQCount; qIdx++) {
        matrixHeader.push(`Soal ${qIdx} (Status & Jawaban)`);
        matrixHeader.push(`Poin S${qIdx}`);
    }

    const matrixRows = [
        ['MATRIKS RINCIAN JAWABAN TIAP SOAL (KOLEKTIF)'],
        [],
        matrixHeader
    ];

    analyzedRecords.forEach(({ res, nisn, analysis }, idx) => {
        const dtInfo = formatExamCompletionDateTime(res);
        const row = [
            idx + 1,
            nisn,
            res.studentName,
            res.class,
            res.subject,
            dtInfo.fullLabel,
            analysis.correctCount,
            analysis.partialCount,
            analysis.wrongCount,
            Number(analysis.finalScore).toFixed(1)
        ];
        for (let qIdx = 0; qIdx < maxQCount; qIdx++) {
            const it = analysis.items[qIdx];
            if (it) {
                const badge = it.status === 'correct' ? 'BENAR' : it.status === 'partial' ? 'SEBAGIAN' : 'SALAH';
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
    wsSummary['!cols'] = [
        { wch: 7 }, { wch: 16 }, { wch: 28 }, { wch: 12 }, { wch: 24 }, { wch: 24 },
        { wch: 12 }, { wch: 13 }, { wch: 15 }, { wch: 13 }, { wch: 14 },
        { wch: 12 }, { wch: 12 }, { wch: 12 }
    ];

    const wsItems = XLSX.utils.aoa_to_sheet(itemSheetRows);
    wsItems['!cols'] = [
        { wch: 6 }, { wch: 22 }, { wch: 18 }, { wch: 10 }, { wch: 11 },
        { wch: 30 }, { wch: 45 }, { wch: 16 }, { wch: 11 }, { wch: 15 },
        { wch: 11 }, { wch: 15 }, { wch: 18 }
    ];

    const wsMatrix = XLSX.utils.aoa_to_sheet(matrixRows);

    XLSX.utils.book_append_sheet(wb, wsSummary, 'Rekap Kolektif');
    XLSX.utils.book_append_sheet(wb, wsItems, 'Analisis Butir Soal');
    XLSX.utils.book_append_sheet(wb, wsMatrix, 'Rincian Tiap Soal');
    XLSX.writeFile(wb, `Analisis_Kolektif_${safeSlug(filterClassLabel, 'Semua_Kelas')}_${safeSlug(filterSubjectLabel, 'Semua_Mapel')}.xlsx`);
};

/**
 * Unduh Laporan & Dashboard Analisis Kolektif PDF (A4 Landscape: 297 x 210 mm)
 * Lebar kolom terukur presisi (273 mm) & pembungkus teks multi-baris agar TIDAK ADA teks keluar kertas.
 */
export const downloadCollectiveAnalysisPdf = async ({
    resultsList,
    getQuestionsForSubjectName,
    getQuestionsForResultItem,
    schoolData,
    studentsList = [],
    filterClassLabel = 'Seluruh Kelas',
    filterSubjectLabel = 'Seluruh Mata Pelajaran'
}) => {
    const { jsPDF } = await import('jspdf');
    const resolveQs = (res) => {
        if (typeof getQuestionsForResultItem === 'function') return getQuestionsForResultItem(res);
        if (typeof getQuestionsForSubjectName === 'function') return getQuestionsForSubjectName(res.subject, res.class);
        return [];
    };

    const collective = buildCollectiveAnalysisSummary(resultsList, resolveQs);
    // Ukuran Kertas F4 Landscape Otomatis (330 x 215 mm)
    const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: [330, 215] });
    const pageW = 330;
    const pageH = 215;
    const margin = 12;
    const bottomLimit = pageH - 14;
    const usableW = pageW - margin * 2; // Tepat 306 mm

    const semLabel = formatSemesterLabel(schoolData?.semester || 'Ganjil');
    const filterInfo = `Kelas: ${filterClassLabel || 'Seluruh Kelas'}  |  Mata Pelajaran: ${filterSubjectLabel || 'Seluruh Mata Pelajaran'}  |  TP ${schoolData?.academicYear || '2026/2027'} (${semLabel})`;

    const renderLandscapeHeader = () =>
        drawPdfOfficialHeader(
            doc,
            schoolData,
            'LAPORAN REKAPITULASI & ANALISIS JAWABAN KOLEKTIF PESERTA UJIAN',
            filterInfo,
            margin,
            pageW
        );

    let y = renderLandscapeHeader();

    // 5 Kartu Statistik Kolektif (Lebar total tepat 273 mm: 5 kartu x 53 mm + 4 celah x 2 mm = 273 mm)
    const kpiGap = 2;
    const kpiW = (usableW - kpiGap * 4) / 5; // 53 mm
    const kpiH = 16.5;
    const kpiCards = [
        { title: 'TOTAL PESERTA', val: `${collective.totalParticipants} Siswa`, sub: 'Mengikuti Ujian', color: [15, 23, 42] },
        { title: 'RATA-RATA NILAI', val: collective.avgScore.toFixed(1), sub: `Daya Serap ${collective.overallAccuracyPct}%`, color: [67, 56, 202] },
        { title: 'TERTINGGI / TERENDAH', val: `${collective.highestScore.toFixed(0)} / ${collective.lowestScore.toFixed(0)}`, sub: 'Rentang Skor', color: [3, 105, 161] },
        { title: 'KETUNTASAN (>=75)', val: `${collective.passRate}%`, sub: `${collective.passCount} Lulus, ${collective.remedialCount} Remedial`, color: [5, 150, 105] },
        { title: 'TOTAL BUTIR DIANALISIS', val: `${collective.itemStats.length} Soal`, sub: `${collective.typeBreakdown.length} Variasi Tipe Soal`, color: [147, 51, 234] }
    ];

    kpiCards.forEach((k, idx) => {
        const kx = margin + idx * (kpiW + kpiGap);
        doc.setFillColor(248, 250, 252);
        doc.setDrawColor(203, 213, 225);
        doc.setLineWidth(0.3);
        doc.roundedRect(kx, y, kpiW, kpiH, 1.5, 1.5, 'FD');

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(6.5);
        doc.setTextColor(100, 116, 139);
        doc.text(k.title, kx + 3, y + 4.3, { maxWidth: kpiW - 6 });

        doc.setFontSize(10.5);
        doc.setTextColor(...k.color);
        doc.text(cleanPdfText(k.val), kx + 3, y + 10.2, { maxWidth: kpiW - 6 });

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(6.5);
        doc.setTextColor(71, 85, 105);
        doc.text(cleanPdfText(k.sub), kx + 3, y + 14.3, { maxWidth: kpiW - 6 });
    });

    y += kpiH + 5;

    // Helper merender Tabel Berbatas Presisi F4 Landscape (Jumlah lebar kolom === 306 mm)
    const renderBoundedTable = (sectionTitle, columns, rows) => {
        if (y + 22 > bottomLimit) {
            doc.addPage([330, 215], 'landscape');
            y = renderLandscapeHeader();
        }
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8.8);
        doc.setTextColor(15, 23, 42);
        doc.text(sectionTitle, margin, y);
        y += 3.5;

        const drawHeader = () => {
            doc.setFillColor(30, 41, 59);
            doc.setDrawColor(30, 41, 59);
            doc.setLineWidth(0.25);
            doc.rect(margin, y, usableW, 7.8, 'FD');
            doc.setTextColor(255, 255, 255);
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(7.4);

            let cx = margin;
            columns.forEach((col) => {
                if (col.align === 'center') {
                    doc.text(col.title, cx + col.w / 2, y + 5, { align: 'center', maxWidth: col.w - 2 });
                } else {
                    doc.text(col.title, cx + 2, y + 5, { maxWidth: col.w - 4 });
                }
                cx += col.w;
            });
            y += 7.8;
        };

        drawHeader();

        rows.forEach((rowCells, rIdx) => {
            const wrappedCells = rowCells.map((cellObj, cIdx) => {
                const col = columns[cIdx];
                const txt = typeof cellObj === 'object' && cellObj !== null ? cellObj.text : cellObj;
                const fStyle = (typeof cellObj === 'object' && cellObj?.bold) ? 'bold' : 'normal';
                const lines = wrapPdfLines(doc, txt, col.w - 3.6, fStyle, 7.4);
                return {
                    lines: lines.slice(0, 4),
                    bold: fStyle === 'bold',
                    color: (typeof cellObj === 'object' && cellObj?.color) ? cellObj.color : [30, 41, 59]
                };
            });

            const maxLines = Math.max(1, ...wrappedCells.map(c => c.lines.length));
            const rowH = Math.max(6.8, maxLines * 3.5 + 3);

            if (y + rowH > bottomLimit) {
                doc.addPage([330, 215], 'landscape');
                y = renderLandscapeHeader();
                drawHeader();
            }

            if (rIdx % 2 === 1) {
                doc.setFillColor(248, 250, 252);
                doc.rect(margin, y, usableW, rowH, 'F');
            }

            doc.setDrawColor(226, 232, 240);
            doc.setLineWidth(0.2);
            doc.rect(margin, y, usableW, rowH, 'S');

            let cx = margin;
            wrappedCells.forEach((cell, cIdx) => {
                const col = columns[cIdx];
                if (cIdx > 0) {
                    doc.line(cx, y, cx, y + rowH);
                }
                doc.setFont('helvetica', cell.bold ? 'bold' : 'normal');
                doc.setFontSize(7.4);
                doc.setTextColor(...cell.color);

                if (col.align === 'center') {
                    cell.lines.forEach((ln, li) => {
                        doc.text(ln, cx + col.w / 2, y + 4.3 + li * 3.5, { align: 'center' });
                    });
                } else {
                    doc.text(cell.lines, cx + 1.8, y + 4.3);
                }
                cx += col.w;
            });

            y += rowH;
        });

        y += 6;
    };

    // TABEL 1: Peringkat & Rekap Peserta (Total Lebar = 10+26+52+18+42+34+13+15+18+15+22+16+25 = 306 mm)
    const studentCols = [
        { title: 'Rank', w: 10, align: 'center' },
        { title: 'NISN', w: 26, align: 'center' },
        { title: 'Nama Peserta', w: 52, align: 'left' },
        { title: 'Kelas', w: 18, align: 'center' },
        { title: 'Mata Pelajaran', w: 42, align: 'left' },
        { title: 'Tgl & Waktu Selesai', w: 34, align: 'center' },
        { title: 'Soal', w: 13, align: 'center' },
        { title: 'Benar', w: 15, align: 'center' },
        { title: 'Sebagian', w: 18, align: 'center' },
        { title: 'Salah', w: 15, align: 'center' },
        { title: 'Poin', w: 22, align: 'center' },
        { title: 'Nilai', w: 16, align: 'center' },
        { title: 'Status', w: 25, align: 'center' }
    ];

    const studentRows = collective.studentRecords.map(({ result: res, analysis: an }, idx) => {
        const stObj = studentsList.find(st => st.id === res.studentId || st.name === res.studentName);
        const nisn = res.nisn || res.nis || stObj?.nisn || stObj?.nis || '-';
        const dtInfo = formatExamCompletionDateTime(res);
        const passed = an.finalScore >= 75;
        return [
            { text: String(idx + 1), bold: true },
            String(nisn),
            { text: res.studentName || '-', bold: true },
            res.class || '-',
            res.subject || '-',
            dtInfo.fullLabel,
            String(an.totalQuestions),
            { text: String(an.correctCount), bold: true, color: [5, 150, 105] },
            { text: String(an.partialCount), color: [180, 83, 9] },
            { text: String(an.wrongCount), bold: true, color: [225, 29, 72] },
            `${an.earnedTotal}/${an.totalWeight}`,
            { text: an.finalScore.toFixed(1), bold: true, color: [67, 56, 202] },
            { text: passed ? 'LULUS' : 'REMEDIAL', bold: true, color: passed ? [5, 150, 105] : [225, 29, 72] }
        ];
    });

    renderBoundedTable('1. DAFTAR PERINGKAT & REKAPITULASI ANALISIS JAWABAN PESERTA', studentCols, studentRows);

    // TABEL 2: Analisis Butir Soal Kolektif (Total Lebar = 12+40+32+16+114+17+20+17+20+18 = 306 mm)
    if (collective.itemStats.length > 0) {
        const itemCols = [
            { title: 'No', w: 12, align: 'center' },
            { title: 'Mapel', w: 40, align: 'left' },
            { title: 'Tipe & Level', w: 32, align: 'center' },
            { title: 'Bobot', w: 16, align: 'center' },
            { title: 'Ringkasan Pertanyaan / Indikator', w: 114, align: 'left' },
            { title: 'Benar', w: 17, align: 'center' },
            { title: 'Sebagian', w: 20, align: 'center' },
            { title: 'Salah', w: 17, align: 'center' },
            { title: 'Serap %', w: 20, align: 'center' },
            { title: 'Kategori', w: 18, align: 'center' }
        ];

        const itemRows = collective.itemStats.map((it) => {
            const catColor = it.difficultyCategory === 'Mudah'
                ? [5, 150, 105]
                : it.difficultyCategory === 'Sedang'
                    ? [180, 83, 9]
                    : [225, 29, 72];
            return [
                { text: String(it.number), bold: true },
                it.subject,
                `${it.typeLabel} (${it.difficulty})`,
                `${it.weight}`,
                it.promptText || it.indicator || '-',
                { text: String(it.correctCount), color: [5, 150, 105], bold: true },
                String(it.partialCount),
                { text: String(it.wrongCount), color: [225, 29, 72], bold: true },
                { text: `${it.masteryPct}%`, bold: true, color: [67, 56, 202] },
                { text: it.difficultyCategory.toUpperCase(), bold: true, color: catColor }
            ];
        });

        renderBoundedTable('2. ANALISIS BUTIR SOAL & TINGKAT DAYA SERAP KOLEKTIF', itemCols, itemRows);
    }

    addPageFooters(doc, schoolData?.name || 'Satuan Pendidikan');

    doc.save(`Rekap_Analisis_Kolektif_${safeSlug(filterClassLabel, 'Semua_Kelas')}_${safeSlug(filterSubjectLabel, 'Semua_Mapel')}.pdf`);
};
