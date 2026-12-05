import React, { useEffect, useState, useRef } from 'react';
import { motion, AnimatePresence, useMotionValue, useSpring, useTransform, useMotionTemplate } from 'framer-motion';
import {
  Brain, ShieldCheck, Sparkles, LayoutDashboard, Zap,
  Target, BookOpen, MonitorPlay, ChevronRight, ArrowRight,
  ClipboardList, CheckCircle, UploadCloud, BarChart3, Clock,
  LockKeyhole, FileCheck2, Table, Image as ImageIcon,
  Check, GraduationCap, Smartphone, Laptop,
  Menu, X, Home, CheckSquare, LogIn,
  Layers, FileText, Sparkle, Award, School, Building,
  QrCode, Timer, Printer, BrainCircuit, FileSpreadsheet
} from 'lucide-react';
import PwaInstallPrompt from '../components/PwaInstallPrompt';
import { APP_VERSION, APP_VERSION_LABEL } from '../utils/examEngine';

const LOGO = "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEhkZZ6nl3Pq7mFou917u9D1yJnyd4AmsDSQI4VyCjaktVQOk6Yj0teuLBiiyBeiyyKhhbBRC5SJW9Ml6QZZ5vlH-ZlR1lrrKO6auMpiFZrs_DC-VINjninMxAh57pj7yVza53Z2qgyUKiGw8RWviLJ8_Cvl_DamdXJG_OVk_CYc8iwVa4BReULUElQxinWK/s16000/logo%20e-quest.png";

// --- ANIMATION VARIANTS ---
const fadeInUp = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.45, ease: "easeOut" } }
};

const staggerContainer = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.08 }
  }
};

// --- DATA FEATURES LENGKAP E-QUEST (TERUPDATE v3.5 PRO TKA) ---
const features = [
  {
    icon: <BrainCircuit size={24} className="text-indigo-600" />,
    badge: "e-Quest AI Studio",
    title: "Generator AI Berbasis CP, TP & Standar TKA",
    desc: "Rancang paket soal otomatis berdasarkan Capaian Pembelajaran (CP) dan multi Tujuan Pembelajaran (TP) jenjang SD & SMP, lengkap dengan ekstraksi naskah Word/PDF, Kisi-kisi (tanpa bocor kunci), dan Kartu Soal TKA.",
    accent: "from-indigo-500/10 to-indigo-500/0"
  },
  {
    icon: <QrCode size={24} className="text-purple-600" />,
    badge: "QR Auto-Login",
    title: "Login Scan QR & Kartu Peserta Kolektif / ZIP",
    desc: "Siswa cukup mengarahkan kamera ke QR Kartu Peserta untuk login otomatis tanpa salah ketik NISN. Panitia dapat mencetak kartu seragam secara kolektif atau mengunduh bundel PDF per kelas dalam satu file .ZIP.",
    accent: "from-purple-500/10 to-purple-500/0"
  },
  {
    icon: <Timer size={24} className="text-rose-600" />,
    badge: "Pusat Kendali LIVE",
    title: "Kuota Tipe Soal, Timer Mundur & Auto-100 Poin",
    desc: "Pisahkan Bank Soal Semester Ganjil & Genap secara ketat, pilih tipe soal yang diujikan sesuai stok database, atur timer hitung mundur, dan seimbangkan bobot poin otomatis tepat mencapai skor maksimal 100.",
    accent: "from-rose-500/10 to-rose-500/0"
  },
  {
    icon: <BookOpen size={24} className="text-amber-600" />,
    badge: "TKA Stimulus",
    title: "Bank Soal Berbasis Stimulus Terpadu",
    desc: "Tautkan satu wacana literasi panjang, tabel data eksperimen sains, atau infografis visual ke banyak butir soal sekaligus—baik dibuat di editor maupun diimpor massal melalui template Excel berstimulus.",
    accent: "from-amber-500/10 to-amber-500/0"
  },
  {
    icon: <BarChart3 size={24} className="text-fuchsia-600" />,
    badge: "Analitik Kolektif",
    title: "Dashboard Analisis Kolektif & Ekspor Rapi",
    desc: "Pantau rata-rata kelas, sebaran predikat nilai, ketuntasan tiap tipe soal, serta rincian benar/salah per butir. Unduh laporan analisis individu maupun kolektif dalam PDF & Excel 3-Sheet rapi tanpa teks keluar kertas.",
    accent: "from-fuchsia-500/10 to-fuchsia-500/0"
  },
  {
    icon: <Printer size={24} className="text-emerald-600" />,
    badge: "Cetak F4 & Multi-Sekolah",
    title: "Administrasi Baku F4 & Isolasi Lintas Sekolah",
    desc: "Database, logo kop, guru, dan bank soal terpisah aman antar sekolah. Cetak Daftar Hadir Peserta, Daftar Hadir Pengawas (Nama & NIP), serta Berita Acara otomatis ukuran kertas F4 dengan header berulang di tiap halaman.",
    accent: "from-emerald-500/10 to-emerald-500/0"
  },
];

const steps = [
  {
    icon: <LayoutDashboard size={22} />,
    step: "01",
    title: "Siapkan Sekolah & Kartu QR",
    desc: "Atur profil sekolah, kelas, mapel Semester Ganjil/Genap, data guru ber-NIP, lalu cetak Kartu Peserta ber-QR Code."
  },
  {
    icon: <BrainCircuit size={22} />,
    step: "02",
    title: "Susun Soal & Stimulus AI",
    desc: "Gunakan e-Quest AI Studio berbasis CP & TP atau impor dokumen Word/PDF/Excel lengkap dengan stimulus, kisi-kisi, dan kartu soal."
  },
  {
    icon: <Zap size={22} />,
    step: "03",
    title: "Aktifkan Pusat Ujian LIVE",
    desc: "Tentukan durasi waktu mundur, pilih kuota tipe soal, klik penyeimbang Pas 100 Poin, dan pantau aktivitas peserta secara langsung."
  },
  {
    icon: <FileCheck2 size={22} />,
    step: "04",
    title: "Analisis & Cetak F4 Resmi",
    desc: "Lihat dashboard analisis kolektif detik itu juga, unduh rekap PDF/Excel rapi, dan cetak berkas pengawas ukuran F4 siap tanda tangan."
  },
];

const questionFormats = [
  {
    id: 1,
    name: "Pilihan Ganda",
    desc: "Satu jawaban paling tepat dengan pengacakan urutan opsi otomatis di layar masing-masing peserta.",
    tag: "Standar Dasar",
    points: "Koreksi Instan"
  },
  {
    id: 2,
    name: "Pilihan Ganda Kompleks",
    desc: "Multi-jawaban benar dengan sistem poin proporsional yang adil—menghargai ketelitian tanpa langsung menggugurkan poin.",
    tag: "TKA Inti",
    points: "Skor Proporsional"
  },
  {
    id: 3,
    name: "Benar / Salah Multi-Pernyataan",
    desc: "Tabel pernyataan terstruktur di mana peserta menganalisis kebenaran setiap baris pernyataan berbasis stimulus.",
    tag: "Analitis",
    points: "Per Pernyataan"
  },
  {
    id: 4,
    name: "Menjodohkan Interaktif",
    desc: "Memasangkan premis lajur kiri dengan pasangan jawaban kanan yang diacak otomatis saat ujian berlangsung.",
    tag: "Interaktif",
    points: "Acak Otomatis"
  },
  {
    id: 5,
    name: "Isian Singkat",
    desc: "Mengukur ketepatan jawaban numerik atau istilah kunci dengan pencocokan cerdas tanpa terpengaruh huruf besar/kecil.",
    tag: "Presisi",
    points: "Otomatis"
  },
  {
    id: 6,
    name: "Uraian / Esai Penalaran",
    desc: "Menguji argumen dan penalaran mendalam siswa, dilengkapi panduan rubrik skor untuk verifikasi cepat oleh guru.",
    tag: "HOTS Mendalam",
    points: "Rubrik Fleksibel"
  }
];

const whyChooseReasons = [
  {
    icon: <School size={22} className="text-indigo-600" />,
    title: "Isolasi Penuh Antar Sekolah (Multi-Tenant)",
    desc: "Satu ekosistem dapat melayani banyak sekolah tanpa tumpang tindih data. Bank soal, akun guru, rombel, hingga logo kop surat terisolasi ketat sesuai satuan pendidikan masing-masing."
  },
  {
    icon: <MonitorPlay size={22} className="text-purple-600" />,
    title: "Responsif di HP, Laptop & Papan Interaktif Digital (PID)",
    desc: "Tampilan beradaptasi mulus dan mendukung rotasi otomatis vertikal maupun lanskap—nyaman diakses lewat HP siswa, Chromebook, hingga layar besar PID (Smartboard) di depan kelas."
  },
  {
    icon: <FileSpreadsheet size={22} className="text-emerald-600" />,
    title: "Hemat hingga 90% Waktu Administrasi Guru",
    desc: "Mulai dari Kisi-kisi tanpa kunci jawaban, Kartu Soal TKA, Kartu Login QR (.ZIP), Analisis Butir Kolektif, hingga Berita Acara & Daftar Hadir F4 siap cetak otomatis tanpa edit ulang."
  }
];

// DATA LOGO BERJALAN (INFINITE MARQUEE)
const ecosystemLogos = [
  { name: "Standar Nasional TKA", role: "Literasi & Numerasi SD - SMP", icon: <GraduationCap size={18} className="text-indigo-600" /> },
  { name: "Multi-Satuan Pendidikan", role: "Isolasi Data Lintas Sekolah", icon: <Building size={18} className="text-blue-600" /> },
  { name: "e-Quest AI Studio", role: "Generator CP, TP & Kartu Soal", icon: <BrainCircuit size={18} className="text-purple-600" /> },
  { name: "QR Code Auto-Login", role: "Masuk Ujian Sekali Scan", icon: <QrCode size={18} className="text-indigo-600" /> },
  { name: "PID & Smartboard Ready", role: "Responsif & Rotasi Otomatis", icon: <MonitorPlay size={18} className="text-amber-600" /> },
  { name: "Google Cloud Firestore", role: "Sinkronisasi Real-Time", icon: <UploadCloud size={18} className="text-cyan-600" /> },
  { name: "PWA Lintas Perangkat", role: "HP, Tablet, Laptop & PID", icon: <Smartphone size={18} className="text-emerald-600" /> },
  { name: "Cetak Otomatis F4", role: "Berita Acara & Daftar Hadir", icon: <Printer size={18} className="text-rose-600" /> },
  { name: "Dashboard Kolektif", role: "Analisis Daya Serap & Butir", icon: <BarChart3 size={18} className="text-fuchsia-600" /> },
];

const catchyHeadlines = [
  "Melangkah Lebih Jauh Menuju Era Asesmen Digital.",
  "Rethinking the Way We Assess Education.",
  "Ketika Teknologi dan Pendidikan Bertemu dalam Satu Inovasi.",
  "Transformasi Asesmen Pendidikan dalam Satu Ekosistem Digital.",
  "Smarter Exams. Smarter Evaluation. Smarter Education."
];

const previewQuizOptions = [
  {
    id: 0,
    letter: 'A',
    text: 'Hormon auksin bekerja optimal memanjangkan sel di kondisi gelap',
    isCorrect: true
  },
  {
    id: 1,
    letter: 'B',
    text: 'Cahaya matahari diperlukan untuk pembentukan klorofil daun',
    isCorrect: true
  },
  {
    id: 2,
    letter: 'C',
    text: 'Intensitas cahaya terang mempercepat peristiwa etiolasi batang',
    isCorrect: false
  },
  {
    id: 3,
    letter: 'D',
    text: 'Cahaya tidak berpengaruh terhadap kualitas warna daun kecambah',
    isCorrect: false
  }
];

export default function Landing({ onEnterApp }) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [wordIndex, setWordIndex] = useState(0);

  // State Interaktif Pratinjau Ujian di Bawah Hero
  const [selectedPreviewOpts, setSelectedPreviewOpts] = useState([0, 1]);
  const [previewSeconds, setPreviewSeconds] = useState(58 * 60 + 24); // 00:58:24
  const [isNearPreview, setIsNearPreview] = useState(false);

  const previewCardRef = useRef(null);
  const tiltXRaw = useMotionValue(0);
  const tiltYRaw = useMotionValue(0);
  const glowXRaw = useMotionValue(50);
  const glowYRaw = useMotionValue(50);
  const proximityRaw = useMotionValue(0);

  const smoothTiltX = useSpring(tiltXRaw, { stiffness: 170, damping: 22, mass: 0.6 });
  const smoothTiltY = useSpring(tiltYRaw, { stiffness: 170, damping: 22, mass: 0.6 });
  const smoothGlowX = useSpring(glowXRaw, { stiffness: 200, damping: 26 });
  const smoothGlowY = useSpring(glowYRaw, { stiffness: 200, damping: 26 });
  const smoothProximity = useSpring(proximityRaw, { stiffness: 140, damping: 20 });

  const cardScale = useTransform(smoothProximity, [0, 1], [1, 1.016]);
  const auraOpacity = useTransform(smoothProximity, [0, 1], [0.55, 1]);
  const auraScale = useTransform(smoothProximity, [0, 1], [0.98, 1.04]);
  const badgeTopX = useTransform(smoothTiltY, [-7, 7], [-14, 14]);
  const badgeTopY = useTransform(smoothTiltX, [-7, 7], [12, -12]);
  const badgeBottomX = useTransform(smoothTiltY, [-7, 7], [14, -14]);
  const badgeBottomY = useTransform(smoothTiltX, [-7, 7], [-12, 12]);

  const spotlightBg = useMotionTemplate`radial-gradient(560px circle at ${smoothGlowX}% ${smoothGlowY}%, rgba(99, 102, 241, 0.13), rgba(168, 85, 247, 0.06) 42%, transparent 75%)`;
  const borderGlowBg = useMotionTemplate`radial-gradient(420px circle at ${smoothGlowX}% ${smoothGlowY}%, rgba(99, 102, 241, 0.55), rgba(217, 70, 239, 0.35) 45%, rgba(226, 232, 240, 0.8) 80%)`;

  // Sensor Kedekatan Mouse (aktif saat mouse mendekati radius ~260px dari kartu pratinjau)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const finePointer = window.matchMedia && window.matchMedia('(pointer: fine)').matches;
    if (!finePointer) return;

    let rafId = null;
    const PROXIMITY_THRESHOLD = 260;

    const handleGlobalMouseMove = (e) => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        const el = previewCardRef.current;
        if (!el) return;
        const rect = el.getBoundingClientRect();
        if (rect.bottom < -320 || rect.top > window.innerHeight + 320) {
          proximityRaw.set(0);
          tiltXRaw.set(0);
          tiltYRaw.set(0);
          setIsNearPreview((prev) => (prev ? false : prev));
          return;
        }

        const dx = Math.max(rect.left - e.clientX, 0, e.clientX - rect.right);
        const dy = Math.max(rect.top - e.clientY, 0, e.clientY - rect.bottom);
        const dist = Math.hypot(dx, dy);

        if (dist < PROXIMITY_THRESHOLD) {
          const factor = 1 - dist / PROXIMITY_THRESHOLD; // 0..1 semakin dekat semakin kuat
          const centerX = rect.left + rect.width / 2;
          const centerY = rect.top + rect.height / 2;
          const normX = Math.max(-1.25, Math.min(1.25, (e.clientX - centerX) / (rect.width / 2)));
          const normY = Math.max(-1.25, Math.min(1.25, (e.clientY - centerY) / (rect.height / 2)));

          tiltXRaw.set(-normY * 5.5 * factor);
          tiltYRaw.set(normX * 6.5 * factor);
          glowXRaw.set(Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100)));
          glowYRaw.set(Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100)));
          proximityRaw.set(factor);
          setIsNearPreview((prev) => (prev ? prev : factor > 0.15));
        } else {
          tiltXRaw.set(0);
          tiltYRaw.set(0);
          proximityRaw.set(0);
          setIsNearPreview((prev) => (prev ? false : prev));
        }
      });
    };

    const handleMouseLeaveWindow = () => {
      tiltXRaw.set(0);
      tiltYRaw.set(0);
      proximityRaw.set(0);
      setIsNearPreview(false);
    };

    window.addEventListener('mousemove', handleGlobalMouseMove, { passive: true });
    document.addEventListener('mouseleave', handleMouseLeaveWindow);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('mousemove', handleGlobalMouseMove);
      document.removeEventListener('mouseleave', handleMouseLeaveWindow);
    };
  }, [tiltXRaw, tiltYRaw, glowXRaw, glowYRaw, proximityRaw]);

  // Timer Hitung Mundur Live pada Kartu Pratinjau
  useEffect(() => {
    const countdown = setInterval(() => {
      setPreviewSeconds((prev) => (prev > 45 * 60 ? prev - 1 : 58 * 60 + 24));
    }, 1000);
    return () => clearInterval(countdown);
  }, []);

  const togglePreviewOption = (optId) => {
    setSelectedPreviewOpts((prev) =>
      prev.includes(optId) ? prev.filter((id) => id !== optId) : [...prev, optId]
    );
  };

  // Hitung simulasi poin proporsional PG Kompleks (Maks 4 Poin)
  const previewCorrectPicked = selectedPreviewOpts.filter((id) => id === 0 || id === 1).length;
  const previewWrongPicked = selectedPreviewOpts.filter((id) => id === 2 || id === 3).length;
  const previewEarnedPoints = Math.max(0, previewCorrectPicked * 2 - previewWrongPicked);
  const formattedPreviewTimer = `00:${String(Math.floor(previewSeconds / 60)).padStart(2, '0')}:${String(previewSeconds % 60).padStart(2, '0')}`;

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 15);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Animasi Teks Bergantian di Hero (tepat di bawah badge versi)
  useEffect(() => {
    const timer = setInterval(() => {
      setWordIndex((prev) => (prev + 1) % catchyHeadlines.length);
    }, 3200);
    return () => clearInterval(timer);
  }, []);

  const scrollToSection = (id) => {
    setMobileMenuOpen(false);
    if (id === 'hero') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const el = document.getElementById(id);
    if (el) {
      const navOffset = 76;
      const elPos = el.getBoundingClientRect().top + window.pageYOffset - navOffset;
      window.scrollTo({ top: elPos, behavior: 'smooth' });
    }
  };

  return (
    <div className="min-h-[100dvh] bg-[#fafafa] text-slate-900 font-sans overflow-x-hidden selection:bg-indigo-100 selection:text-indigo-900 antialiased">

      {/* BACKGROUND DECOR - Ambient Glow */}
      <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-[18%] left-1/2 -translate-x-1/2 w-[850px] h-[520px] rounded-full bg-gradient-to-b from-indigo-200/35 via-purple-100/20 to-transparent blur-[120px]" />
        <div className="absolute top-[38%] -right-[12%] w-[520px] h-[520px] rounded-full bg-gradient-to-br from-fuchsia-200/25 via-pink-100/15 to-transparent blur-[120px]" />
        <div className="absolute bottom-[8%] -left-[10%] w-[520px] h-[520px] rounded-full bg-gradient-to-tr from-blue-200/25 via-indigo-100/20 to-transparent blur-[120px]" />
        <div className="absolute inset-0 bg-[radial-gradient(#e2e8f0_1px,transparent_1px)] [background-size:28px_28px] opacity-55" />
      </div>

      {/* NAVBAR (Glassmorphism & Multi-Screen Ready termasuk PID) */}
      <header className={`fixed top-0 left-0 w-full z-50 transition-all duration-300 ${scrolled ? 'bg-white/85 backdrop-blur-2xl border-b border-slate-200/80 shadow-[0_2px_16px_rgba(15,23,42,0.04)] py-2.5' : 'bg-transparent py-3.5 sm:py-4'}`}>
        <div className="max-w-7xl 2xl:max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 flex justify-between items-center">

          {/* Logo & Brand */}
          <div className="flex items-center gap-3 cursor-pointer select-none group" onClick={() => scrollToSection('hero')}>
            <div className="w-9 h-9 sm:w-10 sm:h-10 bg-white rounded-2xl shadow-sm border border-slate-200/80 flex items-center justify-center p-1.5 group-hover:scale-105 transition-transform">
              <img src={LOGO} alt="e-Quest Logo" className="w-full h-full object-contain" />
            </div>
            <div className="flex flex-col">
              <div className="font-display font-extrabold text-base sm:text-lg lg:text-xl tracking-tight text-slate-900 leading-none">
                e-<span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 via-purple-600 to-fuchsia-600">Quest</span> <span className="text-indigo-600 font-black">MfyTech</span>
              </div>
              <span className="text-[10px] sm:text-[11px] font-bold text-slate-500 tracking-wider uppercase mt-0.5">Smart CBT & TKA Platform</span>
            </div>
          </div>

          {/* Desktop / Tablet Landscape / PID Navigation Links */}
          <nav className="hidden lg:flex items-center gap-1 bg-white/75 backdrop-blur-md px-3 py-1.5 rounded-full border border-slate-200/80 shadow-xs text-[13px] font-semibold text-slate-600">
            <button onClick={() => scrollToSection('hero')} className="px-3.5 py-1.5 rounded-full hover:text-indigo-600 hover:bg-indigo-50/70 transition-all cursor-pointer">Beranda</button>
            <button onClick={() => scrollToSection('features')} className="px-3.5 py-1.5 rounded-full hover:text-indigo-600 hover:bg-indigo-50/70 transition-all cursor-pointer">Fitur Baru</button>
            <button onClick={() => scrollToSection('stimulus')} className="px-3.5 py-1.5 rounded-full hover:text-indigo-600 hover:bg-indigo-50/70 transition-all cursor-pointer">Standar TKA</button>
            <button onClick={() => scrollToSection('why-equest')} className="px-3.5 py-1.5 rounded-full hover:text-indigo-600 hover:bg-indigo-50/70 transition-all cursor-pointer">Keunggulan</button>
            <button onClick={() => scrollToSection('formats')} className="px-3.5 py-1.5 rounded-full hover:text-indigo-600 hover:bg-indigo-50/70 transition-all cursor-pointer">Tipe Soal</button>
            <button onClick={() => scrollToSection('workflow')} className="px-3.5 py-1.5 rounded-full hover:text-indigo-600 hover:bg-indigo-50/70 transition-all cursor-pointer">Alur Kerja</button>
          </nav>

          {/* Action Navigation */}
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              onClick={() => onEnterApp('student')}
              className="hidden sm:inline-flex bg-slate-900 hover:bg-slate-800 text-white px-5 py-2.5 rounded-xl font-bold text-xs sm:text-sm shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all items-center gap-2 cursor-pointer active:scale-95"
            >
              <LogIn size={15} />
              <span>Masuk Portal</span>
              <ArrowRight size={14} className="text-indigo-300" />
            </button>

            {/* Mobile / Compact Tablet Hamburger Toggle Button */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2.5 rounded-xl bg-white border border-slate-200/90 text-slate-700 hover:text-indigo-600 active:scale-95 transition-all shadow-2xs lg:hidden flex items-center justify-center cursor-pointer"
              aria-label="Buka Menu Navigasi"
            >
              {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
      </header>

      {/* MOBILE / TABLET DRAWER */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileMenuOpen(false)}
              className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-40 lg:hidden"
            />

            <motion.div
              initial={{ y: -16, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: -16, opacity: 0 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              className="fixed top-[66px] inset-x-3 sm:inset-x-6 max-w-md sm:ml-auto z-50 bg-white/95 backdrop-blur-2xl rounded-3xl border border-slate-200/90 shadow-2xl p-5 space-y-4 lg:hidden max-h-[82dvh] overflow-y-auto"
            >
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2.5">
                  <img src={LOGO} alt="Logo" className="w-7 h-7 object-contain" />
                  <div>
                    <span className="font-display font-extrabold text-sm text-slate-900 block">e-Quest MfyTech</span>
                    <span className="text-[11px] text-slate-500 font-medium">Smart CBT &amp; TKA Platform {APP_VERSION}</span>
                  </div>
                </div>
                <button onClick={() => setMobileMenuOpen(false)} className="p-1.5 rounded-full text-slate-400 hover:text-slate-600 cursor-pointer"><X size={18} /></button>
              </div>

              <div className="space-y-1">
                <button onClick={() => scrollToSection('hero')} className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-left text-sm font-semibold text-slate-700 hover:bg-slate-50 hover:text-indigo-600 transition-colors cursor-pointer">
                  <Home size={17} className="text-indigo-600" /> Beranda Utama
                </button>
                <button onClick={() => scrollToSection('features')} className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-left text-sm font-semibold text-slate-700 hover:bg-slate-50 hover:text-indigo-600 transition-colors cursor-pointer">
                  <Sparkles size={17} className="text-fuchsia-600" /> Fitur Ekosistem Terbaru
                </button>
                <button onClick={() => scrollToSection('stimulus')} className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-left text-sm font-semibold text-slate-700 hover:bg-slate-50 hover:text-indigo-600 transition-colors cursor-pointer">
                  <BookOpen size={17} className="text-amber-600" /> Standar TKA & Stimulus
                </button>
                <button onClick={() => scrollToSection('why-equest')} className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-left text-sm font-semibold text-slate-700 hover:bg-slate-50 hover:text-indigo-600 transition-colors cursor-pointer">
                  <Award size={17} className="text-purple-600" /> Mengapa Memilih e-Quest
                </button>
                <button onClick={() => scrollToSection('formats')} className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-left text-sm font-semibold text-slate-700 hover:bg-slate-50 hover:text-indigo-600 transition-colors cursor-pointer">
                  <CheckSquare size={17} className="text-emerald-600" /> 6 Tipe Soal & Bobot Poin
                </button>
                <button onClick={() => scrollToSection('workflow')} className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-left text-sm font-semibold text-slate-700 hover:bg-slate-50 hover:text-indigo-600 transition-colors cursor-pointer">
                  <Clock size={17} className="text-cyan-600" /> 4 Langkah Pelaksanaan
                </button>
              </div>

              <div className="space-y-2 pt-2 border-t border-slate-100">
                <button
                  onClick={() => { setMobileMenuOpen(false); onEnterApp('student'); }}
                  className="w-full py-3.5 px-4 rounded-xl bg-slate-900 text-white font-bold text-sm shadow-md flex items-center justify-between cursor-pointer active:scale-95"
                >
                  <span className="flex items-center gap-2.5">
                    <LogIn size={17} className="text-indigo-400" />
                    <span>Masuk ke Portal e-Quest</span>
                  </span>
                  <ArrowRight size={16} />
                </button>
                <p className="text-[11px] text-center text-slate-500 font-medium">
                  Mendukung Login Scan QR Siswa & Panel Edukator / Sekolah
                </p>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* HERO SECTION DENGAN BACKGROUND KOTAK-KOTAK (GRID), TIPOGRAFI PROPORSIONAL & SKALA LAYAR BESAR / PID */}
      <section id="hero" className="relative z-10 pt-28 pb-16 sm:pt-36 sm:pb-20 lg:pt-40 lg:pb-24 px-4 sm:px-6 lg:px-10 overflow-hidden">
        {/* BACKGROUND GARIS KOTAK-KOTAK (GRID PATTERN) */}
        <div className="absolute inset-0 z-0 pointer-events-none">
          <div className="absolute inset-0 bg-[linear-gradient(to_right,#cbd5e142_1px,transparent_1px),linear-gradient(to_bottom,#cbd5e142_1px,transparent_1px)] bg-[size:36px_36px] [mask-image:radial-gradient(ellipse_85%_65%_at_50%_35%,#000_65%,transparent_100%)]" />
        </div>

        <div className="max-w-5xl 2xl:max-w-6xl mx-auto text-center relative z-10">

          {/* 1. BADGE VERSI DI ATAS & ANIMASI KALIMAT BERGANTI TEPAT DI BAWAHNYA */}
          <div className="flex flex-col items-center justify-center gap-2.5 mb-6 sm:mb-7">
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/95 backdrop-blur-md border border-indigo-200/80 shadow-[0_2px_14px_rgba(79,70,229,0.08)]"
            >
              <Sparkles size={14} className="text-indigo-600 animate-pulse shrink-0" />
              <span className="text-[11px] sm:text-xs font-extrabold tracking-wider uppercase bg-clip-text text-transparent bg-gradient-to-r from-indigo-700 via-purple-700 to-indigo-900">
                e-Quest versi
              </span>
              <span className="text-[10px] sm:text-[11px] font-extrabold text-white bg-gradient-to-r from-indigo-600 to-purple-600 px-2.5 py-0.5 rounded-full shadow-2xs">
                {APP_VERSION_LABEL}
              </span>
            </motion.div>

            {/* ANIMASI KALIMAT BERGANTIAN TEPAT DI BAWAH BADGE VERSI */}
            <div className="min-h-[34px] sm:min-h-[36px] flex items-center justify-center px-2">
              <AnimatePresence mode="wait">
                <motion.div
                  key={wordIndex}
                  initial={{ opacity: 0, y: 6, filter: "blur(3px)" }}
                  animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  exit={{ opacity: 0, y: -6, filter: "blur(3px)" }}
                  transition={{ duration: 0.35, ease: "easeOut" }}
                  className="text-xs sm:text-[13px] lg:text-sm font-semibold text-indigo-800 tracking-tight inline-flex items-center gap-2 px-4 py-1 rounded-full bg-indigo-50/90 border border-indigo-200/80 shadow-2xs"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-indigo-600 animate-ping shrink-0" />
                  <span>{catchyHeadlines[wordIndex]}</span>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>

          {/* 2. HEADLINE RESMI DENGAN TIPOGRAFI DISPLAY MODERN */}
          <div className="mb-5 sm:mb-6">
            <motion.h1
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
              className="font-display text-3xl xs:text-4xl sm:text-5xl lg:text-6xl 2xl:text-[4.25rem] font-extrabold text-slate-900 tracking-[-0.025em] leading-[1.16] sm:leading-[1.1] max-w-4xl 2xl:max-w-5xl mx-auto"
            >
              <motion.span
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.05 }}
                className="inline-block"
              >
                Wujudkan Asesmen Cerdas
              </motion.span>{' '}
              <br className="hidden sm:inline" />
              <motion.span
                initial={{ opacity: 0, scale: 0.97, filter: "blur(6px)" }}
                animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
                transition={{ duration: 0.6, delay: 0.15, ease: "easeOut" }}
                className="inline-block text-transparent bg-clip-text bg-[linear-gradient(90deg,#4f46e5,#7c3aed,#ec4899,#4f46e5)] bg-[length:200%_auto] animate-gradient-x pb-1"
              >
                untuk Pendidikan yang Lebih Berkualitas.
              </motion.span>
            </motion.h1>
          </div>

          {/* 3. DESKRIPSI RESMI DENGAN KETERBACAAN OPTIMAL */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="text-sm sm:text-base lg:text-[1.0625rem] text-slate-600 max-w-3xl mx-auto leading-[1.75] mb-8 sm:mb-9 font-normal px-2 space-y-3"
          >
            <p>
              Masa depan evaluasi pendidikan dimulai dari sini. <strong className="text-slate-900 font-bold">e-Quest</strong> menghadirkan ekosistem ujian digital terintegrasi yang memadukan kecerdasan buatan (AI) dan teknologi <span className="font-semibold text-slate-800">Computer Based Test (CBT)</span> untuk menciptakan, mengelola, dan mengevaluasi asesmen secara lebih efektif, efisien, dan inovatif.
            </p>
            <p className="text-slate-500 text-[13px] sm:text-[15px] lg:text-base leading-relaxed">
              Dari penyusunan soal berbasis AI hingga analisis hasil ujian, seluruh proses terhubung dalam satu platform untuk menghadirkan pengalaman asesmen yang lebih cerdas dan bermakna.
            </p>
          </motion.div>

          {/* 4. CTA UTAMA */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="flex flex-col sm:flex-row flex-wrap items-center justify-center gap-3 sm:gap-4 max-w-md sm:max-w-none mx-auto mb-5"
          >
            <button
              onClick={() => onEnterApp('student')}
              className="w-full sm:w-auto px-7 py-3.5 sm:px-8 sm:py-4 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm sm:text-[15px] shadow-md shadow-slate-900/15 hover:shadow-xl hover:-translate-y-0.5 transition-all flex items-center justify-center gap-2.5 cursor-pointer active:scale-95"
            >
              <LogIn size={18} className="text-indigo-400" />
              <span>Mulai Sekarang</span>
              <ArrowRight size={16} />
            </button>

            <button
              onClick={() => scrollToSection('features')}
              className="w-full sm:w-auto px-6 py-3.5 sm:px-7 sm:py-4 rounded-2xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200/90 hover:border-indigo-300 font-bold text-sm sm:text-[15px] shadow-2xs hover:shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-95"
            >
              <Sparkles size={17} className="text-fuchsia-600" />
              <span>Jelajahi Fitur</span>
            </button>

            <PwaInstallPrompt variant="hero-cta" />
          </motion.div>

          {/* 5. TAGLINE PENDUKUNG */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.25 }}
            className="inline-flex flex-wrap items-center justify-center gap-2 text-xs sm:text-sm font-semibold text-slate-600 mb-9 sm:mb-11 px-4 py-1.5 rounded-full bg-white/80 border border-slate-200/80 shadow-2xs"
          >
            <Sparkles size={14} className="text-indigo-600 shrink-0" />
            <span className="font-bold text-slate-800">Smarter Assessment.</span>
            <span className="text-slate-300">•</span>
            <span className="font-bold text-indigo-700">Better Education.</span>
            <span className="text-slate-300">•</span>
            <span className="font-bold text-purple-700">Brighter Future.</span>
          </motion.div>

          {/* 6. TIGA KEUNGGULAN SINGKAT (3 PILAR UTAMA DI BAWAH HERO) */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="grid grid-cols-1 md:grid-cols-3 gap-4 max-w-4xl 2xl:max-w-5xl mx-auto mb-12 sm:mb-16 text-left"
          >
            <div className="bg-white/90 backdrop-blur-md border border-slate-200/90 rounded-2xl p-4 sm:p-5 shadow-2xs hover:shadow-md hover:border-purple-300 transition-all flex items-start gap-3.5 group">
              <div className="w-11 h-11 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform shadow-2xs">
                <Brain size={21} />
              </div>
              <div>
                <h3 className="font-display text-sm sm:text-base font-bold text-slate-900 flex items-center gap-2">
                  <span>AI-Powered</span>
                  <span className="text-[10px] font-sans font-extrabold text-purple-700 bg-purple-50 px-2 py-0.5 rounded-md border border-purple-200/70">Cerdas</span>
                </h3>
                <p className="text-xs sm:text-[13px] text-slate-600 mt-1 leading-relaxed">
                  Pembuatan soal lebih cerdas dengan dukungan AI.
                </p>
              </div>
            </div>

            <div className="bg-white/90 backdrop-blur-md border border-slate-200/90 rounded-2xl p-4 sm:p-5 shadow-2xs hover:shadow-md hover:border-indigo-300 transition-all flex items-start gap-3.5 group">
              <div className="w-11 h-11 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform shadow-2xs">
                <MonitorPlay size={21} />
              </div>
              <div>
                <h3 className="font-display text-sm sm:text-base font-bold text-slate-900 flex items-center gap-2">
                  <span>Seamless Examination</span>
                  <span className="text-[10px] font-sans font-extrabold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-md border border-indigo-200/70">Praktis</span>
                </h3>
                <p className="text-xs sm:text-[13px] text-slate-600 mt-1 leading-relaxed">
                  Pengalaman ujian digital yang praktis dan interaktif.
                </p>
              </div>
            </div>

            <div className="bg-white/90 backdrop-blur-md border border-slate-200/90 rounded-2xl p-4 sm:p-5 shadow-2xs hover:shadow-md hover:border-emerald-300 transition-all flex items-start gap-3.5 group">
              <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform shadow-2xs">
                <CheckCircle size={21} />
              </div>
              <div>
                <h3 className="font-display text-sm sm:text-base font-bold text-slate-900 flex items-center gap-2">
                  <span>Automated Evaluation</span>
                  <span className="text-[10px] font-sans font-extrabold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200/70">Efisien</span>
                </h3>
                <p className="text-xs sm:text-[13px] text-slate-600 mt-1 leading-relaxed">
                  Penilaian dan evaluasi hasil ujian lebih efisien.
                </p>
              </div>
            </div>
          </motion.div>

          {/* INTERACTIVE APP PREVIEW CARD (MOCKUP REALISTIS v3.5 - ANIMASI & RESPONSIF SAAT MOUSE MENDEKATI) */}
          <motion.div
            initial={{ opacity: 0, y: 32 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="relative mx-auto max-w-4xl 2xl:max-w-5xl [perspective:1400px]"
          >
            {/* Dynamic Ambient Backlight Glow (Merespons Kedekatan Mouse) */}
            <motion.div
              style={{ opacity: auraOpacity, scale: auraScale }}
              className="pointer-events-none absolute -inset-2 sm:-inset-3.5 bg-gradient-to-r from-indigo-500/30 via-purple-500/25 to-fuchsia-500/30 rounded-[2.2rem] blur-2xl transition-colors duration-500"
            />

            {/* 3D Tilt & Cursor-Tracking Border Shell */}
            <motion.div
              ref={previewCardRef}
              style={{
                rotateX: smoothTiltX,
                rotateY: smoothTiltY,
                scale: cardScale,
                transformStyle: 'preserve-3d'
              }}
              className="relative rounded-[1.6rem] sm:rounded-[1.85rem] p-[1.5px] shadow-2xl shadow-indigo-950/12 will-change-transform"
            >
              {/* Animated Reactive Border Layer */}
              <motion.div
                style={{ background: borderGlowBg }}
                className="pointer-events-none absolute inset-0 rounded-[1.6rem] sm:rounded-[1.85rem] opacity-90"
              />

              {/* Browser / PID Interactive Window Mockup */}
              <div className="relative bg-white rounded-[calc(1.6rem-1.5px)] sm:rounded-[calc(1.85rem-1.5px)] overflow-hidden text-left">

                {/* Cursor Spotlight Layer */}
                <motion.div
                  style={{ background: spotlightBg }}
                  className="pointer-events-none absolute inset-0 z-0 transition-opacity duration-300"
                />

                {/* Window Header Bar */}
                <div className="relative z-10 bg-slate-50/95 backdrop-blur-md border-b border-slate-200/80 px-3.5 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className={`w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-rose-400 transition-transform duration-300 ${isNearPreview ? 'scale-110' : ''}`} />
                      <span className={`w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-amber-400 transition-transform duration-300 delay-75 ${isNearPreview ? 'scale-110' : ''}`} />
                      <span className={`w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-emerald-400 transition-transform duration-300 delay-150 ${isNearPreview ? 'scale-110' : ''}`} />
                    </div>
                    <span className="ml-1 sm:ml-2 text-[10px] sm:text-[11px] font-bold text-slate-600 font-mono truncate">
                      e-quest.app • HP, Laptop &amp; Papan Interaktif Digital (PID) Ready
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 sm:gap-2 ml-auto sm:ml-0">
                    <span className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] sm:text-[11px] font-bold border border-emerald-200 shadow-2xs">
                      <span className="relative flex h-2 w-2">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                      </span>
                      Semester Aktif • Live
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-[10px] sm:text-[11px] font-extrabold border border-indigo-200 inline-flex items-center gap-1 font-mono tabular-nums shadow-2xs">
                      <Timer size={12} className="text-indigo-600 animate-pulse" />
                      {formattedPreviewTimer}
                    </span>
                  </div>
                </div>

                {/* Realistic CBT Interface Preview */}
                <div className="relative z-10 p-4 sm:p-7 lg:p-8 bg-gradient-to-b from-[#fcfcfd]/95 to-white/95">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 mb-4 sm:mb-5 border-b border-slate-100">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <span className="text-[10px] sm:text-[11px] font-extrabold text-indigo-600 uppercase tracking-wider">Asesmen Terstandar TKA</span>
                        <span className="text-[10px] font-bold bg-purple-50 text-purple-700 border border-purple-200 px-2.5 py-0.5 rounded-full">
                          Pilihan Ganda Kompleks
                        </span>
                      </div>
                      <h3 className="font-display text-base sm:text-xl font-extrabold text-slate-900">
                        Literasi &amp; Numerasi Kontekstual Terpadu
                      </h3>
                    </div>
                    <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center gap-2 bg-slate-50/90 sm:bg-transparent px-3 py-2 sm:p-0 rounded-xl border border-slate-200/70 sm:border-0">
                      <div className="flex items-baseline gap-1.5">
                        <span className="text-[11px] sm:text-xs font-bold text-slate-400">Butir Soal</span>
                        <span className="font-display text-base sm:text-xl font-black text-slate-900 tabular-nums">
                          04 <span className="text-xs font-sans font-semibold text-slate-400">/ 25 • Target 100 Poin</span>
                        </span>
                      </div>
                      {/* Progress Bar Mini Animasi */}
                      <div className="w-24 sm:w-36 h-1.5 bg-slate-200/80 rounded-full overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          whileInView={{ width: '36%' }}
                          viewport={{ once: true }}
                          transition={{ duration: 0.9, ease: 'easeOut' }}
                          className="h-full rounded-full bg-gradient-to-r from-indigo-600 via-purple-600 to-fuchsia-500"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Stimulus Preview Box */}
                  <motion.div
                    whileHover={{ y: -2 }}
                    transition={{ type: 'spring', stiffness: 300, damping: 24 }}
                    className="bg-gradient-to-r from-amber-50/90 via-amber-50/50 to-indigo-50/70 p-3.5 sm:p-5 rounded-2xl border border-amber-200/80 hover:border-amber-300 hover:shadow-sm transition-all mb-4 sm:mb-5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-lg bg-amber-100/80 text-amber-700 flex items-center justify-center shrink-0">
                          <BookOpen size={14} />
                        </div>
                        <span className="text-[11px] sm:text-xs font-extrabold text-amber-900 uppercase tracking-wide">
                          Stimulus Wacana &amp; Data Pengamatan (TKA Ready)
                        </span>
                      </div>
                      <span className="text-[10px] font-bold text-amber-800/80 bg-white/80 px-2.5 py-0.5 rounded-full border border-amber-200/70">
                        Terhubung ke Soal No. 4 - 6
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-slate-700 leading-relaxed font-medium">
                      &ldquo;Hasil pengamatan pertumbuhan kecambah kacang hijau selama 5 hari menunjukkan rata-rata pertambahan tinggi di ruang gelap mencapai 10,4 cm (batang pucat), sedangkan di tempat terang 4,8 cm dengan daun hijau segar...&rdquo;
                    </p>
                  </motion.div>

                  {/* Question & Interactive Options Preview */}
                  <div className="space-y-3.5 mb-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs sm:text-[15px] font-bold text-slate-800 leading-snug">
                        Berdasarkan data stimulus di atas, pilihlah <span className="text-indigo-600 underline decoration-indigo-300 underline-offset-2">dua simpulan ilmiah</span> yang tepat mengenai pengaruh cahaya terhadap pertumbuhan tanaman!
                      </p>
                      <span className="text-[10px] font-bold text-indigo-600 bg-indigo-50/80 px-2 py-0.5 rounded-md border border-indigo-100 shrink-0">
                        Klik opsi untuk simulasi
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs sm:text-sm">
                      {previewQuizOptions.map((opt) => {
                        const isSelected = selectedPreviewOpts.includes(opt.id);
                        return (
                          <motion.button
                            key={opt.id}
                            type="button"
                            onClick={() => togglePreviewOption(opt.id)}
                            whileHover={{ y: -2.5, scale: 1.01 }}
                            whileTap={{ scale: 0.985 }}
                            transition={{ type: 'spring', stiffness: 360, damping: 24 }}
                            className={`w-full text-left p-3 sm:p-3.5 rounded-xl border transition-colors flex items-center gap-3 cursor-pointer group ${
                              isSelected
                                ? 'border-indigo-500 bg-indigo-50/90 text-indigo-950 font-semibold shadow-xs ring-2 ring-indigo-500/10'
                                : 'border-slate-200/90 bg-white hover:border-indigo-300 hover:bg-indigo-50/30 text-slate-700 font-medium'
                            }`}
                          >
                            <motion.span
                              layout
                              className={`w-6 h-6 sm:w-7 sm:h-7 rounded-lg font-bold flex items-center justify-center text-xs shrink-0 transition-colors ${
                                isSelected
                                  ? 'bg-indigo-600 text-white shadow-2xs'
                                  : 'bg-slate-100 text-slate-600 group-hover:bg-indigo-100 group-hover:text-indigo-700'
                              }`}
                            >
                              {isSelected ? <Check size={14} strokeWidth={3} /> : opt.letter}
                            </motion.span>
                            <span className="leading-snug flex-1">{opt.text}</span>
                          </motion.button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Bottom Bar Preview */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3.5 border-t border-slate-100 text-xs">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-1 rounded-lg bg-purple-50 text-purple-700 font-bold border border-purple-200">
                        Level: HOTS (Penalaran)
                      </span>
                      <span className="px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 font-bold border border-indigo-200 tabular-nums">
                        Bobot Tipe: 4 Poin (Proporsional • Simulasi: {previewEarnedPoints}/4 Poin)
                      </span>
                    </div>
                    <motion.button
                      type="button"
                      whileHover={{ scale: 1.03, x: 2 }}
                      whileTap={{ scale: 0.97 }}
                      onClick={() => onEnterApp('student')}
                      className="w-full sm:w-auto px-4 py-2.5 sm:py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white font-bold text-xs sm:text-[13px] flex items-center justify-center gap-1.5 cursor-pointer transition-all shadow-sm shadow-indigo-600/20 group"
                    >
                      <span>Coba Portal Ujian</span>
                      <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
                    </motion.button>
                  </div>

                </div>
              </div>
            </motion.div>

            {/* Floating Metric Badges (Parallax 3D di Desktop/Tablet & Grid Responsif di Mobile) */}
            <motion.div
              style={{ x: badgeTopX, y: badgeTopY }}
              className="hidden md:block absolute -top-5 -right-3 lg:-right-6 z-20"
            >
              <motion.div
                animate={{ y: [0, -6, 0] }}
                transition={{ duration: 4.2, repeat: Infinity, ease: 'easeInOut' }}
                whileHover={{ scale: 1.05, y: -2 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => onEnterApp('student')}
                className="bg-white/95 backdrop-blur-xl border border-indigo-200/80 hover:border-indigo-400 rounded-2xl p-3.5 shadow-xl shadow-indigo-950/10 flex items-center gap-3 cursor-pointer transition-colors"
              >
                <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                  <QrCode size={19} />
                </div>
                <div className="text-left">
                  <p className="text-xs font-extrabold text-slate-900">Login Scan QR Instan</p>
                  <p className="text-[11px] text-slate-500 font-medium">Tanpa ketik NISN &amp; sandi manual</p>
                </div>
              </motion.div>
            </motion.div>

            <motion.div
              style={{ x: badgeBottomX, y: badgeBottomY }}
              className="hidden md:block absolute -bottom-5 -left-3 lg:-left-6 z-20"
            >
              <motion.div
                animate={{ y: [0, 6, 0] }}
                transition={{ duration: 4.6, repeat: Infinity, ease: 'easeInOut', delay: 0.4 }}
                whileHover={{ scale: 1.05, y: -2 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => onEnterApp('admin')}
                className="bg-white/95 backdrop-blur-xl border border-purple-200/80 hover:border-purple-400 rounded-2xl p-3.5 shadow-xl shadow-indigo-950/10 flex items-center gap-3 cursor-pointer transition-colors"
              >
                <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
                  <BrainCircuit size={19} />
                </div>
                <div className="text-left">
                  <p className="text-xs font-extrabold text-slate-900">e-Quest AI Studio TKA</p>
                  <p className="text-[11px] text-slate-500 font-medium">Otomatis CP, TP, Kisi-kisi &amp; Kartu Soal</p>
                </div>
              </motion.div>
            </motion.div>

            {/* Tampilan Badge Responsif Khusus Layar Kecil / Smartphone */}
            <div className="grid grid-cols-1 xs:grid-cols-2 gap-3 mt-4 md:hidden text-left">
              <motion.div
                whileTap={{ scale: 0.98 }}
                onClick={() => onEnterApp('student')}
                className="bg-white/95 backdrop-blur-xl border border-indigo-200/80 rounded-2xl p-3 shadow-sm flex items-center gap-3 cursor-pointer"
              >
                <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                  <QrCode size={18} />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-slate-900 truncate">Login Scan QR Instan</p>
                  <p className="text-[11px] text-slate-500 font-medium truncate">Tanpa ketik NISN &amp; sandi manual</p>
                </div>
              </motion.div>

              <motion.div
                whileTap={{ scale: 0.98 }}
                onClick={() => onEnterApp('admin')}
                className="bg-white/95 backdrop-blur-xl border border-purple-200/80 rounded-2xl p-3 shadow-sm flex items-center gap-3 cursor-pointer"
              >
                <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
                  <BrainCircuit size={18} />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-slate-900 truncate">e-Quest AI Studio TKA</p>
                  <p className="text-[11px] text-slate-500 font-medium truncate">Otomatis CP, TP, Kisi-kisi &amp; Kartu Soal</p>
                </div>
              </motion.div>
            </div>

          </motion.div>

        </div>
      </section>

      {/* INFINITE LOGO MARQUEE */}
      <section className="relative z-10 py-8 sm:py-11 overflow-hidden border-y border-slate-200/70 bg-white/70 backdrop-blur-sm mb-16 sm:mb-24">
        <div className="max-w-7xl mx-auto px-4 mb-4 text-center">
          <p className="text-[11px] sm:text-xs font-extrabold uppercase tracking-[0.2em] text-slate-400">
            Terintegrasi dengan Standar Kurikulum, AI Modern & Perangkat Kelas Interaktif
          </p>
        </div>

        <div className="relative w-full overflow-hidden">
          <div className="pointer-events-none absolute inset-y-0 left-0 w-16 sm:w-28 bg-gradient-to-r from-[#fafafa] to-transparent z-10" />
          <div className="pointer-events-none absolute inset-y-0 right-0 w-16 sm:w-28 bg-gradient-to-l from-[#fafafa] to-transparent z-10" />

          <div className="animate-marquee flex items-center gap-3.5 sm:gap-4 py-1">
            {[...ecosystemLogos, ...ecosystemLogos].map((item, idx) => (
              <div
                key={idx}
                className="flex items-center gap-3 px-4 py-2.5 rounded-2xl bg-white border border-slate-200/90 shadow-2xs hover:border-indigo-300 hover:shadow-xs transition-all whitespace-nowrap group cursor-default"
              >
                <div className="w-9 h-9 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                  {item.icon}
                </div>
                <div className="text-left">
                  <p className="text-xs sm:text-[13px] font-bold text-slate-800 leading-tight">{item.name}</p>
                  <p className="text-[11px] font-medium text-slate-500 leading-tight mt-0.5">{item.role}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* METRICS & CORE CAPABILITIES (BENTO 4 KARTU) */}
      <section className="relative z-10 px-4 sm:px-6 lg:px-10 max-w-7xl 2xl:max-w-[1440px] mx-auto mb-20 sm:mb-28">
        <div className="text-center mb-10 sm:mb-12">
          <span className="text-[11px] sm:text-xs font-extrabold uppercase tracking-[0.14em] text-indigo-700 bg-indigo-50 border border-indigo-200/80 px-3.5 py-1 rounded-full inline-block">
            Kapabilitas Inti {APP_VERSION}
          </span>
          <h2 className="font-display text-2xl sm:text-3xl md:text-4xl font-extrabold text-slate-900 tracking-[-0.02em] mt-3">
            Dirancang Presisi untuk Kebutuhan Sekolah Nyata
          </h2>
          <p className="text-sm sm:text-base text-slate-600 max-w-2xl mx-auto mt-2.5 leading-relaxed">
            Setiap fitur dibangun dari pengalaman langsung pelaksanaan ujian di sekolah—mulai dari kemudahan login peserta hingga kerapian berkas cetak pengawas.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[
            {
              badge: "Auto-Balance",
              val: "Pas 100",
              title: "Diferensiasi Poin per Tipe Soal",
              desc: "Atur kuota soal dari stok database per tipe dan seimbangkan bobot otomatis agar skor maksimal tepat 100 poin.",
              icon: <Target size={19} className="text-indigo-600" />,
              badgeColor: "bg-indigo-50 text-indigo-700 border-indigo-200"
            },
            {
              badge: "AI Studio TKA",
              val: "CP & TP",
              title: "Soal, Kisi-kisi & Kartu Soal",
              desc: "Susun butir soal kontekstual SD & SMP berbasis Tujuan Pembelajaran sekaligus cetak Kisi-kisi dan Kartu Soal resmi.",
              icon: <BrainCircuit size={19} className="text-purple-600" />,
              badgeColor: "bg-purple-50 text-purple-700 border-purple-200"
            },
            {
              badge: "Scan & Go",
              val: "1 Detik",
              title: "QR Login & Bundel Kartu .ZIP",
              desc: "Peserta masuk ruang ujian lewat scan kamera QR. Unduh kartu login kolektif atau bundel PDF per siswa dalam .ZIP.",
              icon: <QrCode size={19} className="text-blue-600" />,
              badgeColor: "bg-blue-50 text-blue-700 border-blue-200"
            },
            {
              badge: "Siap Cetak",
              val: "Kertas F4",
              title: "Analisis Kolektif & Berkas Baku",
              desc: "Dashboard analisis kolektif instan, ekspor PDF/Excel anti terpotong, dan cetak administrasi ukuran F4 otomatis.",
              icon: <Printer size={19} className="text-emerald-600" />,
              badgeColor: "bg-emerald-50 text-emerald-700 border-emerald-200"
            }
          ].map((stat, i) => (
            <div
              key={i}
              className="bg-white/95 backdrop-blur-xl rounded-3xl border border-slate-200/90 p-6 shadow-[0_4px_20px_rgba(15,23,42,0.03)] hover:shadow-[0_14px_34px_rgba(79,70,229,0.08)] hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <span className={`text-[10px] sm:text-[11px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${stat.badgeColor}`}>
                    {stat.badge}
                  </span>
                  <div className="w-9 h-9 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-center">
                    {stat.icon}
                  </div>
                </div>
                <div className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight mb-2">
                  {stat.val}
                </div>
                <h3 className="font-display text-base sm:text-lg font-bold text-slate-900 mb-1.5">{stat.title}</h3>
                <p className="text-slate-600 text-xs sm:text-sm leading-relaxed">{stat.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* BENTO GRID: 6 KEUNGGULAN EKOSISTEM (DENGAN BACKGROUND GRID KOTAK PEMISAH SECTION) */}
      <section id="features" className="relative z-10 py-18 sm:py-24 px-4 sm:px-6 lg:px-10 max-w-7xl 2xl:max-w-[1440px] mx-auto overflow-hidden">
        {/* Background Grid Kotak-kotak Halus */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#cbd5e150_1px,transparent_1px),linear-gradient(to_bottom,#cbd5e150_1px,transparent_1px)] bg-[size:32px_32px] [mask-image:radial-gradient(ellipse_70%_60%_at_50%_50%,#000_70%,transparent_100%)] pointer-events-none -z-10" />

        <div className="text-center mb-12 sm:mb-16">
          <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-indigo-50 border border-indigo-200/80 text-[11px] sm:text-xs font-extrabold text-indigo-700 uppercase tracking-[0.14em] mb-3">
            <Sparkle size={13} />
            <span>Inovasi Terlengkap</span>
          </div>
          <h2 className="font-display text-2xl sm:text-4xl lg:text-[2.75rem] font-extrabold text-slate-900 tracking-[-0.02em] leading-[1.15] mb-3.5">
            Semua Kebutuhan Asesmen dalam Satu Ekosistem
          </h2>
          <p className="text-slate-600 max-w-2xl mx-auto text-sm sm:text-base lg:text-lg leading-relaxed">
            Bukan sekadar aplikasi ujian biasa. e-Quest mengotomatisasi seluruh rangkaian kerja pendidik—mulai dari perancangan soal berstandar TKA hingga pelaporan hasil ujian resmi sekolah.
          </p>
        </div>

        <motion.div
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-50px" }}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6"
        >
          {features.map((f, i) => (
            <motion.div
              key={i}
              variants={fadeInUp}
              className="group bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-7 shadow-[0_2px_14px_rgba(15,23,42,0.03)] hover:shadow-[0_14px_34px_rgba(79,70,229,0.08)] hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between relative overflow-hidden"
            >
              <div className={`absolute top-0 right-0 w-40 h-40 bg-gradient-to-bl ${f.accent} rounded-full blur-2xl opacity-0 group-hover:opacity-100 transition-opacity`} />

              <div className="relative z-10">
                <div className="flex items-center justify-between mb-5">
                  <div className="w-12 h-12 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center justify-center group-hover:scale-105 group-hover:bg-white transition-all shadow-xs">
                    {f.icon}
                  </div>
                  <span className="text-[10px] sm:text-[11px] font-extrabold uppercase tracking-wider bg-slate-100 text-slate-700 px-3 py-1 rounded-full border border-slate-200/80">
                    {f.badge}
                  </span>
                </div>

                <h3 className="font-display text-lg sm:text-xl font-bold text-slate-900 mb-2.5 group-hover:text-indigo-600 transition-colors leading-snug">
                  {f.title}
                </h3>
                <p className="text-slate-600 leading-relaxed text-xs sm:text-sm">
                  {f.desc}
                </p>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-slate-400 group-hover:text-indigo-600 transition-colors">
                <span>e-Quest {APP_VERSION} Ready</span>
                <ChevronRight size={16} className="group-hover:translate-x-1 transition-transform" />
              </div>
            </motion.div>
          ))}
        </motion.div>
      </section>

      {/* HIGHLIGHT DARK SECTION: STANDAR KOMPETENSI TKA SD & SMP + STIMULUS MULTI-FORMAT */}
      <section id="stimulus" className="relative z-10 py-12 sm:py-20 px-4 sm:px-6 lg:px-10 max-w-7xl 2xl:max-w-[1440px] mx-auto">
        <div className="bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 rounded-[2.5rem] p-7 sm:p-12 lg:p-14 text-white shadow-2xl relative overflow-hidden">

          <div className="absolute -right-20 -top-20 w-80 h-80 bg-indigo-500/20 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -left-20 -bottom-20 w-80 h-80 bg-fuchsia-500/20 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-[11px] sm:text-xs font-bold text-indigo-300 uppercase tracking-[0.14em] mb-4">
              <BookOpen size={14} /> Terobosan e-Quest Berstandar TKA (SD & SMP)
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end mb-9">
              <div className="lg:col-span-8">
                <h2 className="font-display text-2xl sm:text-4xl lg:text-[2.75rem] font-extrabold tracking-[-0.02em] leading-[1.15] mb-4">
                  Selaras Kerangka Kompetensi TKA & Berbasis Stimulus Kontekstual
                </h2>
                <p className="text-indigo-100/90 text-sm sm:text-base lg:text-lg leading-relaxed">
                  Tes Kemampuan Akademik (TKA) mengukur kedalaman pemahaman dan daya nalar, bukan sekadar hafalan. <strong className="text-white font-bold">e-Quest AI Studio</strong> telah ditanamkan kerangka kompetensi resmi Literasi Membaca (<span className="text-indigo-200">Pemahaman Tekstual, Inferensial, Evaluasi & Apresiasi</span>) serta Numerasi Matematika kontekstual untuk jenjang SD maupun SMP.
                </p>
              </div>
              <div className="lg:col-span-4 flex lg:justify-end">
                <button
                  onClick={() => onEnterApp('admin')}
                  className="w-full sm:w-auto px-6 py-3.5 rounded-2xl bg-white text-indigo-900 hover:bg-indigo-50 font-bold text-sm shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <BrainCircuit size={18} className="text-indigo-600" />
                  <span>Coba AI Studio TKA</span>
                  <ArrowRight size={15} />
                </button>
              </div>
            </div>

            {/* 3 Stimulus Type Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
              <div className="bg-white/10 backdrop-blur-md rounded-2xl p-5 sm:p-6 border border-white/10 flex flex-col gap-3 hover:bg-white/15 transition-colors">
                <div className="w-11 h-11 rounded-xl bg-blue-500/20 text-blue-300 flex items-center justify-center">
                  <BookOpen size={21} />
                </div>
                <h3 className="font-display font-bold text-base sm:text-lg text-white">Wacana Literasi & Studi Kasus</h3>
                <p className="text-xs sm:text-sm text-indigo-100/80 leading-relaxed">
                  Teks informasi, fiksi kontekstual, maupun permasalahan keseharian di lingkup personal, keluarga, dan lingkungan sekitar.
                </p>
              </div>

              <div className="bg-white/10 backdrop-blur-md rounded-2xl p-5 sm:p-6 border border-white/10 flex flex-col gap-3 hover:bg-white/15 transition-colors">
                <div className="w-11 h-11 rounded-xl bg-emerald-500/20 text-emerald-300 flex items-center justify-center">
                  <Table size={21} />
                </div>
                <h3 className="font-display font-bold text-base sm:text-lg text-white">Tabel Data & Statistik</h3>
                <p className="text-xs sm:text-sm text-indigo-100/80 leading-relaxed">
                  Tabel hasil pengamatan eksperimen, jadwal, atau matriks numerik yang tampil tajam di layar HP maupun Papan Interaktif Digital (PID).
                </p>
              </div>

              <div className="bg-white/10 backdrop-blur-md rounded-2xl p-5 sm:p-6 border border-white/10 flex flex-col gap-3 hover:bg-white/15 transition-colors">
                <div className="w-11 h-11 rounded-xl bg-purple-500/20 text-purple-300 flex items-center justify-center">
                  <ImageIcon size={21} />
                </div>
                <h3 className="font-display font-bold text-base sm:text-lg text-white">Infografis, Kisi-kisi & Kartu Soal</h3>
                <p className="text-xs sm:text-sm text-indigo-100/80 leading-relaxed">
                  Setiap paket soal otomatis menghasilkan dokumen Kisi-kisi (aman tanpa kunci jawaban) dan Kartu Soal lengkap siap cetak F4.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION BARU PENARIK MINAT: MENGAPA SEKOLAH & GURU MEMILIH E-QUEST + MULTI-DEVICE & PID READY */}
      <section id="why-equest" className="relative z-10 py-16 sm:py-24 px-4 sm:px-6 lg:px-10 max-w-7xl 2xl:max-w-[1440px] mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          <div className="lg:col-span-5 space-y-5">
            <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-purple-50 border border-purple-200/80 text-[11px] sm:text-xs font-extrabold text-purple-700 uppercase tracking-[0.14em]">
              <Award size={14} />
              <span>Mengapa Memilih e-Quest?</span>
            </div>
            <h2 className="font-display text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-[-0.02em] leading-[1.15]">
              Solusi Modern yang Membuat Sekolah & Guru Jatuh Hati Sejak Hari Pertama
            </h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              Banyak sekolah kesulitan dengan aplikasi ujian yang rumit diatur, tercampur antar kelas/semester, atau berantakan saat hasil analisis diunduh. <strong className="text-slate-900">e-Quest</strong> memangkas semua hambatan tersebut dalam satu platform yang ringan dan elegan.
            </p>

            {/* Device Compatibility Strip (HP, Tablet, Laptop, PID) */}
            <div className="bg-white rounded-2xl border border-slate-200/90 p-4 sm:p-5 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold uppercase tracking-wider text-indigo-700">Kompatibilitas Multi-Layar & Rotasi Otomatis</span>
                <span className="text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full">Auto-Rotate</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center">
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/70">
                  <Smartphone size={18} className="mx-auto text-indigo-600 mb-1" />
                  <p className="text-[11px] font-bold text-slate-800">Smartphone</p>
                  <p className="text-[10px] text-slate-500">Android & iOS</p>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/70">
                  <Layers size={18} className="mx-auto text-purple-600 mb-1" />
                  <p className="text-[11px] font-bold text-slate-800">Tablet / iPad</p>
                  <p className="text-[10px] text-slate-500">Potret & Lanskap</p>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/70">
                  <Laptop size={18} className="mx-auto text-blue-600 mb-1" />
                  <p className="text-[11px] font-bold text-slate-800">Lab Komputer</p>
                  <p className="text-[10px] text-slate-500">Laptop & Chromebook</p>
                </div>
                <div className="p-2.5 rounded-xl bg-indigo-50/70 border border-indigo-200">
                  <MonitorPlay size={18} className="mx-auto text-indigo-700 mb-1" />
                  <p className="text-[11px] font-extrabold text-indigo-900">Layar PID</p>
                  <p className="text-[10px] text-indigo-700 font-medium">Smartboard Kelas</p>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 space-y-4">
            {whyChooseReasons.map((item, idx) => (
              <div
                key={idx}
                className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-7 shadow-xs hover:shadow-md hover:border-indigo-300 transition-all flex flex-col sm:flex-row items-start gap-4"
              >
                <div className="w-12 h-12 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center justify-center shrink-0">
                  {item.icon}
                </div>
                <div>
                  <h3 className="font-display text-base sm:text-lg font-bold text-slate-900 mb-1.5">
                    {item.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* QUESTION FORMATS (6 BENTUK SOAL + DIFERENSIASI POIN & BACKGROUND GRID KOTAK) */}
      <section id="formats" className="relative z-10 py-18 sm:py-24 px-4 sm:px-6 lg:px-10 max-w-7xl 2xl:max-w-[1440px] mx-auto overflow-hidden">
        {/* Background Grid Kotak-kotak Halus */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#cbd5e150_1px,transparent_1px),linear-gradient(to_bottom,#cbd5e150_1px,transparent_1px)] bg-[size:32px_32px] [mask-image:radial-gradient(ellipse_70%_60%_at_50%_50%,#000_70%,transparent_100%)] pointer-events-none -z-10" />

        <div className="flex flex-col md:flex-row items-start md:items-end justify-between gap-6 mb-12">
          <div className="max-w-2xl">
            <span className="text-[11px] sm:text-xs font-extrabold text-indigo-700 uppercase tracking-[0.14em] bg-indigo-50 border border-indigo-200/80 px-3.5 py-1 rounded-full mb-3 inline-block">
              6 Tipe Soal & Bobot Fleksibel
            </span>
            <h2 className="font-display text-2xl sm:text-4xl lg:text-[2.75rem] font-extrabold text-slate-900 tracking-[-0.02em] leading-[1.15] mb-3">
              Variasi Bentuk Soal Komprehensif dengan Penilaian Adil
            </h2>
            <p className="text-slate-600 text-sm sm:text-base leading-relaxed">
              Setiap bentuk soal dapat diatur kuota tampil dan bobot poinnya secara berbeda. Jawaban peserta diacak otomatis, sementara ketelitian pada soal kompleks tetap dihargai secara proporsional.
            </p>
          </div>
          <button
            onClick={() => onEnterApp('admin')}
            className="px-5 py-3 rounded-xl bg-indigo-600 text-white font-bold text-xs sm:text-sm hover:bg-indigo-700 shadow-sm transition-colors cursor-pointer shrink-0 flex items-center gap-2"
          >
            <span>Kelola Bank Soal</span>
            <ArrowRight size={15} />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {questionFormats.map((qf, i) => (
            <div
              key={i}
              className="bg-white border border-slate-200/90 rounded-3xl p-6 shadow-xs hover:shadow-md hover:border-indigo-300 transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center font-display font-extrabold text-sm border border-indigo-100">
                    0{qf.id}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider bg-indigo-50 text-indigo-700 px-2.5 py-0.5 rounded-full border border-indigo-200/70">
                      {qf.points}
                    </span>
                    <span className="text-[10px] font-bold uppercase tracking-wider bg-slate-100 text-slate-600 px-2.5 py-0.5 rounded-full">
                      {qf.tag}
                    </span>
                  </div>
                </div>
                <h3 className="font-display font-bold text-base sm:text-lg text-slate-900 mb-2">{qf.name}</h3>
                <p className="text-slate-600 text-xs sm:text-sm leading-relaxed">{qf.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* WORKFLOW / 4 LANGKAH PRAKTIS */}
      <section id="workflow" className="relative z-10 py-16 sm:py-24 px-4 sm:px-6 lg:px-10 max-w-6xl mx-auto">
        <div className="text-center mb-14 sm:mb-16">
          <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-fuchsia-50 border border-fuchsia-200/80 text-[11px] sm:text-xs font-extrabold text-fuchsia-700 uppercase tracking-[0.14em] mb-3">
            <Zap size={13} />
            <span>Alur Pelaksanaan</span>
          </div>
          <h2 className="font-display text-2xl sm:text-4xl lg:text-[2.75rem] font-extrabold text-slate-900 tracking-[-0.02em] leading-[1.15] mb-3">
            Siap Ujian Hanya dalam 4 Langkah Praktis
          </h2>
          <p className="text-slate-600 text-sm sm:text-base max-w-xl mx-auto leading-relaxed">
            Tanpa instalasi server yang rumit. Dari penyiapan kartu peserta ber-QR hingga pencetakan berita acara F4, semuanya mengalir rapi.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {steps.map((step, i) => (
            <div key={i} className="flex flex-col items-center text-center bg-white p-6 sm:p-7 rounded-3xl border border-slate-200/90 shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all">
              <div className="w-14 h-14 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 font-display font-black text-xl mb-4">
                {step.step}
              </div>
              <h3 className="font-display text-base sm:text-lg font-bold text-slate-900 mb-2">{step.title}</h3>
              <p className="text-slate-600 text-xs sm:text-sm leading-relaxed">{step.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA BANNER PENUTUP */}
      <section className="relative z-10 py-12 sm:py-20 px-4 sm:px-6 lg:px-10">
        <div className="max-w-5xl 2xl:max-w-6xl mx-auto bg-gradient-to-br from-indigo-600 via-purple-600 to-indigo-800 rounded-[2.5rem] p-8 sm:p-14 text-center text-white shadow-2xl shadow-indigo-600/20 relative overflow-hidden">
          <div className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-white/10 blur-2xl pointer-events-none" />
          <div className="absolute -bottom-24 -left-24 w-72 h-72 rounded-full bg-fuchsia-400/20 blur-2xl pointer-events-none" />

          <div className="relative z-10">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-white/15 border border-white/25 text-[11px] sm:text-xs font-extrabold uppercase tracking-wider text-indigo-100 mb-4">
              <Sparkles size={13} /> Siap Digunakan Sekolah Anda
            </span>
            <h2 className="font-display text-2xl sm:text-4xl lg:text-5xl font-extrabold tracking-[-0.02em] leading-[1.15] mb-4">
              Hadirkan Standar Baru Asesmen Digital di Sekolah Anda Sekarang
            </h2>
            <p className="text-sm sm:text-base lg:text-lg text-indigo-100 font-normal mb-8 max-w-2xl mx-auto leading-relaxed">
              Hemat waktu kerja guru, permudah akses siswa dengan QR Code, dan sajikan evaluasi berstandar TKA yang akurat di HP, laptop, hingga Papan Interaktif Digital (PID).
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5">
              <button
                onClick={() => onEnterApp('student')}
                className="w-full sm:w-auto bg-white text-indigo-700 hover:bg-slate-50 px-8 py-4 rounded-2xl font-bold text-sm sm:text-base shadow-xl hover:shadow-2xl hover:scale-[1.02] transition-all flex items-center justify-center gap-2.5 cursor-pointer active:scale-95"
              >
                <LogIn size={18} />
                <span>Masuk ke Portal e-Quest</span>
                <ArrowRight size={18} />
              </button>

              <button
                onClick={() => onEnterApp('admin')}
                className="w-full sm:w-auto bg-white/15 hover:bg-white/25 text-white border border-white/30 px-7 py-4 rounded-2xl font-bold text-sm sm:text-base transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-95"
              >
                <School size={18} />
                <span>Portal Guru & Sekolah</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="relative z-10 bg-white border-t border-slate-200/80 py-8 sm:py-10 px-4 sm:px-6 lg:px-10">
        <div className="max-w-7xl 2xl:max-w-[1440px] mx-auto flex flex-col md:flex-row justify-between items-center gap-4 text-center md:text-left">
          <div className="flex items-center gap-2.5">
            <img src={LOGO} alt="e-Quest Logo" className="w-7 h-7 object-contain" />
            <div className="font-display font-bold text-slate-800 text-sm sm:text-base">
              e-Quest <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-purple-600 font-extrabold">MfyTech</span>
              <span className="font-sans text-slate-400 font-medium text-xs ml-1.5 hidden sm:inline">• Smart CBT &amp; TKA Platform {APP_VERSION}</span>
            </div>
          </div>
          <p className="text-xs sm:text-[13px] font-medium text-slate-500">
            &copy; {new Date().getFullYear()} e-Quest MfyTech. Dikembangkan oleh Mas Alfy (MfyTech).
          </p>
          <div className="flex items-center gap-5 text-xs sm:text-[13px] font-semibold text-slate-600">
            <button onClick={() => scrollToSection('hero')} className="hover:text-indigo-600 transition-colors cursor-pointer">Beranda</button>
            <button onClick={() => scrollToSection('features')} className="hover:text-indigo-600 transition-colors cursor-pointer">Fitur</button>
            <button onClick={() => scrollToSection('why-equest')} className="hover:text-indigo-600 transition-colors cursor-pointer">Keunggulan</button>
            <button onClick={() => onEnterApp('student')} className="text-indigo-600 hover:text-indigo-700 transition-colors cursor-pointer font-bold flex items-center gap-1">
              <span>Masuk Portal</span>
              <ArrowRight size={13} />
            </button>
          </div>
        </div>
      </footer>

    </div>
  );
}
