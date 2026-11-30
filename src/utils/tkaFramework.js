// Kerangka Asesmen Resmi Tes Kemampuan Akademik (TKA) Jenjang SD & SMP

export const detectJenjangFromContext = (subjectObj, schoolObj) => {
    const clsStr = String(subjectObj?.class || '').toUpperCase().trim();
    const schoolStr = String(schoolObj?.name || '').toUpperCase().trim();

    if (
        schoolStr.includes('SMP') ||
        schoolStr.includes('MTS') ||
        /\b(7|8|9|VII|VIII|IX)\b/.test(clsStr) ||
        /[789]/.test(clsStr)
    ) {
        return 'SMP';
    }
    return 'SD';
};

export const detectTkaDomain = (subjectName = '') => {
    const low = String(subjectName || '').toLowerCase().trim();
    if (low.includes('matematika') || low.includes('mtk') || low.includes('numerasi')) {
        return 'matematika';
    }
    if (
        low.includes('bahasa indonesia') ||
        low.includes('b. indonesia') ||
        low.includes('b.indonesia') ||
        low.includes('bindo') ||
        low.includes('literasi')
    ) {
        return 'bahasa_indonesia';
    }
    return 'umum';
};

export const getTkaFrameworkInfo = (jenjang = 'SD', subjectName = '') => {
    const domain = detectTkaDomain(subjectName);
    const level = jenjang === 'SMP' ? 'SMP' : 'SD';

    if (domain === 'matematika' && level === 'SD') {
        return {
            badge: 'Standar TKA Matematika SD/MI',
            title: 'Kompetensi Numerasi & Matematika Kontekstual TKA SD',
            summary:
                'Pengetahuan matematika diukur melalui permasalahan dalam konteks matematika dan permasalahan dalam konteks keseharian yang meliputi kejadian atau situasi di lingkup personal, keluarga, atau lingkungan sekitar.',
            pillars: [
                'Konteks Matematika Murni & Representasi Bilangan/Geometri/Data',
                'Konteks Keseharian Lingkup Personal & Keluarga',
                'Konteks Keseharian Lingkungan Sekitar (Sekolah/Masyarakat)'
            ]
        };
    }

    if (domain === 'matematika' && level === 'SMP') {
        return {
            badge: 'Standar TKA Matematika SMP/MTs',
            title: 'Matriks Level Kognitif & Proses Berpikir Matematika TKA SMP',
            summary:
                'Mengukur kemampuan matematika secara berjenjang pada Level 1 (Pengetahuan & Pemahaman), Level 2 (Aplikasi), dan Level 3 (Penalaran) beserta proses berpikir terstandar.',
            pillars: [
                'Level 1 (Knowing & Understanding): Menghitung, Memahami informasi (grafik/tabel/diagram/infografis), Mengelompokkan, Mengidentifikasi',
                'Level 2 (Applying): Memodelkan ke kalimat matematika, Mengaplikasikan strategi/operasi rutin, Menginterpretasikan makna situasi/representasi',
                'Level 3 (Reasoning): Menganalisis hubungan konsep, Memecahkan masalah non-rutin, Mengevaluasi strategi/solusi, Menyimpulkan valid, Melakukan generalisasi'
            ]
        };
    }

    if (domain === 'bahasa_indonesia') {
        return {
            badge: `Standar TKA Bahasa Indonesia ${level === 'SMP' ? 'SMP/MTs' : 'SD/MI'}`,
            title: `Kompetensi Keterampilan Membaca & Literasi Teks TKA ${level}`,
            summary:
                'Mengukur 5 aspek keterampilan membaca yang dikelompokkan ke dalam 3 kompetensi utama berbasis stimulus teks informasi maupun teks fiksi/sastra.',
            pillars: [
                'Pemahaman Tekstual (LOTS / Level 1): Mengidentifikasi, mengelompokkan, menyusun ulang, membuat ikhtisar, & menyajikan kembali informasi tersurat/eksplisit',
                'Pemahaman Inferensial (MOTS / Level 2): Mengidentifikasi & menarik kesimpulan berdasarkan informasi tersirat dalam teks',
                'Evaluasi & Apresiasi (HOTS / Level 3): Menilai gagasan/fakta/opini, menanggapi isi teks secara emosional & estetis, merefleksi diri dengan tokoh/kejadian, serta menanggapi bahasa penulis'
            ]
        };
    }

    return {
        badge: `Standar Asesmen TKA ${level}`,
        title: `Kerangka Kognitif Tes Kemampuan Akademik (${level})`,
        summary:
            'Butir soal disusun berbasis stimulus kontekstual (wacana/data/kasus nyata) yang selaras dengan Capaian Pembelajaran dan Tujuan Pembelajaran.',
        pillars: [
            'Level 1 — Pemahaman Konsep & Informasi Eksplisit (LOTS)',
            'Level 2 — Aplikasi Konsep pada Konteks Keseharian (MOTS)',
            'Level 3 — Penalaran, Analisis, & Evaluasi Kritis (HOTS)'
        ]
    };
};

export const getStimulusMaxChars = (jenjang = 'SD') => (jenjang === 'SMP' ? 200 : 150);

export const clampStimulusWacanaLength = (text = '', jenjang = 'SD', stimulusType = 'text') => {
    const raw = String(text || '').trim();
    if (!raw) return '';
    if (String(stimulusType || 'text').toLowerCase() === 'table') return raw;

    const maxChars = getStimulusMaxChars(jenjang);
    const compact = raw.replace(/\s+/g, ' ').trim();
    if (compact.length <= maxChars) return compact;

    const slice = compact.slice(0, maxChars);
    // Utamakan potong di akhir kalimat utuh jika masih proporsional
    const lastSentenceEnd = Math.max(slice.lastIndexOf('. '), slice.lastIndexOf('! '), slice.lastIndexOf('? '));
    if (lastSentenceEnd >= Math.floor(maxChars * 0.55)) {
        return slice.slice(0, lastSentenceEnd + 1).trim();
    }
    if (slice.endsWith('.') || slice.endsWith('!') || slice.endsWith('?')) {
        return slice.trim();
    }
    // Jika satu kalimat terlalu panjang, potong rapi di batas kata sebelum batas maksimum lalu beri titik
    const cutLimit = compact.slice(0, maxChars - 1);
    const lastSpace = cutLimit.lastIndexOf(' ');
    const safeWords = (lastSpace > Math.floor(maxChars * 0.5) ? cutLimit.slice(0, lastSpace) : cutLimit)
        .replace(/[,;:\-\s]+$/, '')
        .trim();
    return `${safeWords}.`;
};

export const buildTkaSystemInstruction = ({ jenjang = 'SD', subjectName = '', classLabel = '' }) => {
    const domain = detectTkaDomain(subjectName);
    const level = jenjang === 'SMP' ? 'SMP' : 'SD';
    const maxStimChars = getStimulusMaxChars(level);
    const targetIdealRange = level === 'SMP' ? '110–185 karakter (WAJIB DI BAWAH 200 karakter)' : '85–135 karakter (WAJIB DI BAWAH 150 karakter)';

    const sharedStimulusConstraint = `
KETENTUAN BAKU STIMULUS WACANA E-QUEST TKA (${level}):
- BATAS KUOTA SOAL PER STIMULUS: 1 (satu) stimulus MAKSIMAL hanya boleh digunakan untuk 3 (tiga) butir soal (boleh 1, 2, atau maksimal 3 soal untuk 1 judul/isi stimulus yang sama). DILARANG menggunakan 1 stimulus yang sama untuk lebih dari 3 soal! Jika jumlah soal lebih dari 3, WAJIB buat beberapa stimulus berbeda.
- BATAS PANJANG TEKS WACANA STIMULUS (stimulusType = "text"): Panjang "stimulusContent" untuk jenjang ${level} MAKSIMAL ${maxStimChars} karakter (termasuk spasi dan tanda baca), dan SANGAT DIUTAMAKAN berada di kisaran ${targetIdealRange}. Buat wacana yang ringkas, padat, utuh, dan langsung ke inti konteks tanpa kalimat bertele-tele.`;

    if (domain === 'matematika' && level === 'SD') {
        return `STANDAR KOMPETENSI KHUSUS TKA MATEMATIKA JENJANG SD (${classLabel || 'SD'}):
- Pengetahuan matematika WAJIB diukur melalui:
  1) Permasalahan dalam konteks matematika, DAN
  2) Permasalahan dalam konteks keseharian yang meliputi kejadian atau situasi nyata di lingkup PERSONAL, KELUARGA, atau LINGKUNGAN SEKITAR (sekolah, pasar, taman, kegiatan sehari-hari anak).
- Sertakan stimulus cerita kontekstual singkat atau tabel data sederhana pada sebagian soal (isi field "stimulusTitle", "stimulusType", dan "stimulusContent") agar mencerminkan soal TKA SD yang autentik.
- Isi field "tkaCompetency" pada setiap soal dengan konteks & levelnya (contoh: "Konteks Personal - Aplikasi", "Konteks Keluarga - Penalaran", "Konteks Lingkungan Sekitar - Pemahaman", atau "Konteks Matematika").
${sharedStimulusConstraint}`;
    }

    if (domain === 'matematika' && level === 'SMP') {
        return `STANDAR KOMPETENSI KHUSUS TKA MATEMATIKA JENJANG SMP (${classLabel || 'SMP'}):
Setiap butir soal WAJIB memetakan Level Kognitif dan Proses Berpikir resmi TKA Matematika SMP berikut:

1. LEVEL 1 — PENGETAHUAN DAN PEMAHAMAN (Knowing and Understanding) [Setara LOTS]:
   - Menghitung: Melakukan perhitungan berdasarkan prosedur yang mencakup operasi hitung aritmatika (+, -, ×, ÷, atau kombinasinya), operasi aljabar, atau operasi matematika lainnya.
   - Memahami informasi: Memahami informasi dari grafik fungsi, tabel, diagram, infografis, atau bentuk visual lainnya.
   - Mengelompokkan: Mengelompokkan objek berdasarkan fakta, konsep, dan prinsip matematika dalam cakupan sub-elemen.
   - Mengidentifikasi: Melakukan identifikasi terhadap objek menggunakan konsep, fakta, dan prinsip matematika dalam cakupan sub-elemen.

2. LEVEL 2 — APLIKASI (Applying) [Setara MOTS]:
   - Memodelkan: Memodelkan permasalahan kontekstual terkait cakupan sub-elemen ke dalam kalimat matematika.
   - Mengaplikasikan: Mengaplikasikan strategi dan operasi matematika (operasi hitung, operasi aljabar, atau operasi lainnya) untuk menyelesaikan permasalahan yang melibatkan konsep dan prosedur matematis yang familiar dan rutin.
   - Menginterpretasikan: Memahami dan menjelaskan makna dari berbagai situasi, kejadian, pernyataan, representasi, atau masalah matematika.

3. LEVEL 3 — PENALARAN (Reasoning) [Setara HOTS]:
   - Menganalisis: Menentukan, menjelaskan, dan menggunakan hubungan beberapa konsep, fakta, prinsip, atau prosedur matematika dalam cakupan sub-elemen.
   - Memecahkan masalah: Mengaitkan beberapa konsep, fakta, prinsip, prosedur, dan representasi matematika dalam cakupan sub-elemen untuk menyelesaikan permasalahan dalam situasi baru atau konteks yang tidak rutin.
   - Mengevaluasi: Mengevaluasi alternatif strategi dan solusi dari suatu pemecahan masalah.
   - Menyimpulkan: Menarik kesimpulan yang valid dari informasi, data, atau bukti yang diberikan menggunakan konsep, fakta, prinsip, dan prosedur matematika dalam cakupan sub-elemen.
   - Melakukan generalisasi: Menyusun pernyataan matematis yang menggambarkan hubungan yang lebih umum terkait konsep, fakta, prinsip, dan prosedur dalam cakupan sub-elemen.

- Sertakan stimulus berupa tabel data atau wacana konteks singkat pada soal yang relevan ("stimulusTitle", "stimulusType": "text"|"table", "stimulusContent").
- Isi field "tkaCompetency" dengan format "Level X - [Proses Berpikir]" (contoh: "Level 2 Aplikasi - Memodelkan" atau "Level 3 Penalaran - Memecahkan masalah").
${sharedStimulusConstraint}`;
    }

    if (domain === 'bahasa_indonesia') {
        return `STANDAR KOMPETENSI KHUSUS TKA BAHASA INDONESIA JENJANG ${level} (${classLabel || level}):
Aspek keterampilan membaca yang WAJIB diukur melalui teks/wacana stimulus adalah:
1. Mengidentifikasi informasi tersurat dalam teks;
2. Menyusun ulang, mengelompokkan, membuat ikhtisar, dan menyajikan kembali informasi tersurat dalam teks;
3. Mengidentifikasi dan menyimpulkan informasi tersirat dalam teks;
4. Menilai gagasan, fakta, atau opini dalam teks; dan
5. Menanggapi isi teks, merefleksi diri dengan tokoh atau kejadian, dan menanggapi bahasa penulis dalam teks.

Kelima aspek tersebut dikelompokkan ke dalam TIGA KOMPETENSI UTAMA TKA:
- Pemahaman Tekstual [Setara LOTS]: Kemampuan memahami informasi yang dikemukakan secara eksplisit, mengelompokkan, menyusun ulang, dan menyajikan kembali informasi secara eksplisit dari teks.
- Pemahaman Inferensial [Setara MOTS]: Kemampuan menarik kesimpulan berdasarkan informasi yang tersirat dalam teks.
- Evaluasi dan Apresiasi [Setara HOTS]: Kemampuan membuat penilaian terhadap ide, menanggapi teks secara emosional dan estetis dengan mempertimbangkan dampaknya terhadap perasaan, imajinasi, serta penggunaan bahasa oleh penulis.

ATURAN WAJIB BAHASA INDONESIA TKA:
- Setiap kelompok 1–3 soal WAJIB dilengkapi kutipan teks/wacana padat bermutu sesuai tingkat baca jenjang ${level} pada field "stimulusTitle", "stimulusType": "text", dan "stimulusContent".
- Isi field "tkaCompetency" dengan format "[Kompetensi] - [Aspek Membaca]" (contoh: "Pemahaman Inferensial - Menyimpulkan informasi tersirat" atau "Evaluasi dan Apresiasi - Menilai fakta atau opini").
${sharedStimulusConstraint}`;
    }

    return `STANDAR ASESMEN TERSTANDAR TKA JENJANG ${level} (${subjectName || 'Mata Pelajaran'}):
- Susun soal berstandar Tes Kemampuan Akademik (TKA) sesuai tingkat perkembangan kognitif jenjang ${level}.
- Gunakan konteks situasi nyata/ilmiah/keseharian dan sertakan stimulus teks ringkas atau tabel data ("stimulusTitle", "stimulusType": "text"|"table", "stimulusContent") bila mendukung penalaran siswa.
- Petakan secara proporsional pada Level 1 Pemahaman (LOTS), Level 2 Aplikasi (MOTS), dan Level 3 Penalaran/Evaluasi (HOTS), serta isi field "tkaCompetency" sesuai kompetensi yang diukur.
${sharedStimulusConstraint}`;
};
