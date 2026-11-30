// Mesin Normalisasi, Pengacakan Aman (origIdx), Bobot Poin Tipe Soal, Penilaian Proporsional, & Analisis Kolektif CBT

const round2 = (num) => Math.round((Number(num) || 0) * 100) / 100;

export const DEFAULT_TYPE_WEIGHTS = {
    single: 2,     // Pilihan Ganda
    multiple: 4,   // Pilihan Ganda Kompleks
    boolean: 3,    // Benar / Salah
    matching: 4,   // Menjodohkan
    short: 3,      // Isian Singkat
    essay: 6       // Uraian / Esai
};

export const QUESTION_TYPE_META = [
    { id: 'single', label: 'Pilihan Ganda', shortLabel: 'PG', defaultWeight: 2 },
    { id: 'multiple', label: 'Pilihan Ganda Kompleks', shortLabel: 'PG Kompleks', defaultWeight: 4 },
    { id: 'boolean', label: 'Benar / Salah', shortLabel: 'Benar/Salah', defaultWeight: 3 },
    { id: 'matching', label: 'Menjodohkan', shortLabel: 'Menjodohkan', defaultWeight: 4 },
    { id: 'short', label: 'Isian Singkat', shortLabel: 'Isian Singkat', defaultWeight: 3 },
    { id: 'essay', label: 'Uraian / Esai', shortLabel: 'Uraian', defaultWeight: 6 }
];

export const ALL_QUESTION_TYPE_IDS = QUESTION_TYPE_META.map(m => m.id);

export const normalizeQuestionType = (rawType) => {
    const t = String(rawType || 'single').toLowerCase().trim();
    if (t.includes('multi') || t.includes('kompleks') || t.includes('mcma')) return 'multiple';
    if (t.includes('bool') || t.includes('salah') || t.includes('benar')) return 'boolean';
    if (t.includes('match') || t.includes('jodoh')) return 'matching';
    if (t.includes('short') || t.includes('isian')) return 'short';
    if (t.includes('essay') || t.includes('uraian')) return 'essay';
    return 'single';
};

export const getQuestionTypeLabel = (rawType, short = false) => {
    const qType = normalizeQuestionType(rawType);
    const found = QUESTION_TYPE_META.find(m => m.id === qType);
    if (!found) return qType.toUpperCase();
    return short ? found.shortLabel : found.label;
};

export const getDefaultWeightForType = (rawType, customTypeWeights = null) => {
    const qType = normalizeQuestionType(rawType);
    if (customTypeWeights && customTypeWeights[qType] !== undefined && Number(customTypeWeights[qType]) > 0) {
        return Number(customTypeWeights[qType]);
    }
    return DEFAULT_TYPE_WEIGHTS[qType] || 2;
};

export const normalizeSemesterValue = (rawSem, fallback = 'Ganjil') => {
    const s = String(rawSem || '').toLowerCase().trim();
    if (!s) return fallback;
    if (s === '2' || s.includes('genap') || s.includes('semester 2') || s.includes('sem 2') || s === 'ii') {
        return 'Genap';
    }
    if (s === '1' || s.includes('ganjil') || s.includes('gasal') || s.includes('semester 1') || s.includes('sem 1') || s === 'i') {
        return 'Ganjil';
    }
    return fallback;
};

export const formatSemesterLabel = (rawSem) => {
    const norm = normalizeSemesterValue(rawSem, 'Ganjil');
    return norm === 'Genap' ? 'Semester 2 (Genap)' : 'Semester 1 (Ganjil)';
};

export const formatExamCompletionDateTime = (resultObj) => {
    if (!resultObj || typeof resultObj !== 'object') {
        return { dateLabel: '-', timeLabel: '-', fullLabel: '-' };
    }

    const explicitDate = String(resultObj.submittedDate || '').trim();
    const explicitTime = String(resultObj.submittedAt || '').trim();

    if (explicitDate && explicitTime) {
        return {
            dateLabel: explicitDate,
            timeLabel: explicitTime,
            fullLabel: `${explicitDate}, ${explicitTime}`
        };
    }

    // Fallback pintar dari timestamp (submittedTimestamp atau id numerik berbasis Date.now())
    const rawTs = Number(resultObj.submittedTimestamp || resultObj.id);
    if (!isNaN(rawTs) && rawTs > 1577836800000 && rawTs < 4102444800000) {
        const dt = new Date(rawTs);
        const derivedDate = dt.toLocaleDateString('id-ID', {
            day: '2-digit',
            month: 'short',
            year: 'numeric'
        });
        const derivedTime = explicitTime || dt.toLocaleTimeString('id-ID', {
            hour: '2-digit',
            minute: '2-digit'
        }).replace(/\./g, ':');
        return {
            dateLabel: derivedDate,
            timeLabel: derivedTime,
            fullLabel: `${derivedDate}, ${derivedTime}`
        };
    }

    if (explicitTime) {
        return {
            dateLabel: '-',
            timeLabel: explicitTime,
            fullLabel: explicitTime
        };
    }

    return { dateLabel: '-', timeLabel: '-', fullLabel: '-' };
};

/**
 * Menghitung ringkasan total butir soal & total poin dari konfigurasi jumlah soal tiap tipe & bobot poin per tipe.
 */
export const calculateBlueprintPointsSummary = (
    typeCounts = {},
    typeWeights = DEFAULT_TYPE_WEIGHTS,
    allowedTypes = ALL_QUESTION_TYPE_IDS
) => {
    const activeSet = new Set(Array.isArray(allowedTypes) ? allowedTypes : ALL_QUESTION_TYPE_IDS);
    let totalQuestions = 0;
    let totalPoints = 0;
    const perType = {};

    QUESTION_TYPE_META.forEach((m) => {
        const isEnabled = activeSet.has(m.id);
        const count = isEnabled ? Math.max(0, parseInt(typeCounts?.[m.id], 10) || 0) : 0;
        const weight = Math.max(0, parseFloat(typeWeights?.[m.id]) || m.defaultWeight);
        const subtotal = round2(count * weight);
        perType[m.id] = { count, weight, subtotal, isEnabled };
        if (isEnabled && count > 0) {
            totalQuestions += count;
            totalPoints += subtotal;
        }
    });

    totalPoints = round2(totalPoints);
    const diffFrom100 = round2(100 - totalPoints);
    const isExact100 = totalQuestions > 0 && Math.abs(diffFrom100) <= 0.1;

    return {
        totalQuestions,
        totalPoints,
        diffFrom100,
        isExact100,
        perType
    };
};

/**
 * Menyesuaikan bobot poin tiap tipe soal secara otomatis & proporsional (membedakan poin antar tipe soal)
 * sehingga total poin seluruh soal yang dipilih menjadi PAS 100 Poin.
 */
export const computeAutoPointsTo100 = (
    typeCounts = {},
    allowedTypes = ALL_QUESTION_TYPE_IDS,
    currentWeights = DEFAULT_TYPE_WEIGHTS
) => {
    const activeSet = new Set(Array.isArray(allowedTypes) ? allowedTypes : ALL_QUESTION_TYPE_IDS);
    const nextWeights = { ...DEFAULT_TYPE_WEIGHTS, ...(currentWeights || {}) };

    const activeEntries = QUESTION_TYPE_META
        .filter((m) => activeSet.has(m.id) && (parseInt(typeCounts?.[m.id], 10) || 0) > 0)
        .map((m) => ({
            id: m.id,
            count: parseInt(typeCounts[m.id], 10),
            ratio: DEFAULT_TYPE_WEIGHTS[m.id] || 2
        }));

    if (activeEntries.length === 0) return nextWeights;

    const totalWeightedUnits = activeEntries.reduce((sum, e) => sum + e.count * e.ratio, 0);
    if (totalWeightedUnits <= 0) return nextWeights;

    const rawTargets = activeEntries.map((e) => ({
        ...e,
        ideal: (100 * e.ratio) / totalWeightedUnits
    }));

    // 1. Jika pembagian proporsional langsung menghasilkan kelipatan 0.25 bersih, pakai langsung
    const allCleanQuarter = rawTargets.every((t) => Math.abs(t.ideal * 4 - Math.round(t.ideal * 4)) < 1e-6);
    if (allCleanQuarter) {
        rawTargets.forEach((t) => { nextWeights[t.id] = round2(t.ideal); });
        return nextWeights;
    }

    // 2. Cari kombinasi angka bulat / setengah poin (kelipatan 0.5) terdekat yang menjaga urutan bobot tipe & jumlah tepat 100
    if (rawTargets.length <= 6) {
        const sortedByRatio = [...rawTargets].sort((a, b) => a.ratio - b.ratio);
        const candidatesPerSlot = sortedByRatio.map((t) => {
            const centerHalf = Math.max(1, Math.round(t.ideal * 2));
            const opts = [];
            for (let delta = -6; delta <= 6; delta++) {
                const halfVal = centerHalf + delta;
                if (halfVal >= 1) opts.push(halfVal / 2);
            }
            return opts;
        });

        let bestCombo = null;
        let bestLoss = Infinity;

        const dfs = (idx, chosen, runningSum) => {
            if (runningSum > 100.001) return;
            if (idx === sortedByRatio.length) {
                if (Math.abs(runningSum - 100) < 1e-6) {
                    // Penalti kecil bila dua tipe berbeda rasio mendapat poin sama, agar poin antar tipe tetap dibedakan
                    let loss = 0;
                    for (let i = 0; i < chosen.length; i++) {
                        const diff = chosen[i] - sortedByRatio[i].ideal;
                        loss += diff * diff;
                        if (i > 0 && sortedByRatio[i].ratio > sortedByRatio[i - 1].ratio && chosen[i] === chosen[i - 1]) {
                            loss += 1.5;
                        }
                    }
                    if (loss < bestLoss) {
                        bestLoss = loss;
                        bestCombo = [...chosen];
                    }
                }
                return;
            }

            const prevVal = idx > 0 ? chosen[idx - 1] : 0;
            const prevRatio = idx > 0 ? sortedByRatio[idx - 1].ratio : -1;
            const curSlot = sortedByRatio[idx];

            for (const w of candidatesPerSlot[idx]) {
                if (idx > 0 && curSlot.ratio >= prevRatio && w < prevVal) continue;
                chosen.push(w);
                dfs(idx + 1, chosen, runningSum + curSlot.count * w);
                chosen.pop();
            }
        };

        dfs(0, [], 0);

        if (bestCombo) {
            sortedByRatio.forEach((slot, idx) => {
                nextWeights[slot.id] = bestCombo[idx];
            });
            return nextWeights;
        }
    }

    // 3. Fallback desimal 2 angka di belakang koma (misal 3 soal x 33.33 = 99.99)
    rawTargets.forEach((t) => {
        nextWeights[t.id] = round2(t.ideal);
    });
    return nextWeights;
};

/**
 * Memilih soal ujian sesuai kuota jumlah soal per tipe (typeCounts) dan proporsi kognitif LOTS/MOTS/HOTS.
 */
export const selectExamQuestionsByBlueprint = (bankQuestions = [], blueprint = {}) => {
    const allowedTypes = Array.isArray(blueprint?.allowedTypes) && blueprint.allowedTypes.length > 0
        ? blueprint.allowedTypes
        : ALL_QUESTION_TYPE_IDS;
    const allowedSet = new Set(allowedTypes);
    const filteredBank = bankQuestions.filter((q) => allowedSet.has(normalizeQuestionType(q.type)));

    const pickWithCognitiveRatio = (pool, countNeeded, lotsPct = 20, motsPct = 50) => {
        if (pool.length <= countNeeded) {
            return [...pool].sort(() => Math.random() - 0.5);
        }
        const tLots = Math.round((Number(lotsPct) / 100) * countNeeded);
        const tMots = Math.round((Number(motsPct) / 100) * countNeeded);
        const tHots = Math.max(0, countNeeded - tLots - tMots);

        const qLots = pool.filter(q => q.difficulty === 'LOTS').sort(() => Math.random() - 0.5);
        const qMots = pool.filter(q => q.difficulty === 'MOTS').sort(() => Math.random() - 0.5);
        const qHots = pool.filter(q => q.difficulty === 'HOTS').sort(() => Math.random() - 0.5);

        let picked = [...qLots.slice(0, tLots), ...qMots.slice(0, tMots), ...qHots.slice(0, tHots)];
        if (picked.length < countNeeded) {
            const pickedIds = new Set(picked.map(q => q.id));
            const remaining = pool.filter(q => !pickedIds.has(q.id)).sort(() => Math.random() - 0.5);
            picked = [...picked, ...remaining.slice(0, countNeeded - picked.length)];
        }
        return picked.slice(0, countNeeded);
    };

    const typeCounts = blueprint?.typeCounts;
    const hasPerTypeQuotas = typeCounts && typeof typeCounts === 'object' &&
        allowedTypes.some((t) => (parseInt(typeCounts[t], 10) || 0) > 0);

    if (hasPerTypeQuotas) {
        const result = [];
        QUESTION_TYPE_META.forEach((m) => {
            if (!allowedSet.has(m.id)) return;
            const quota = Math.max(0, parseInt(typeCounts[m.id], 10) || 0);
            if (quota <= 0) return;
            const pool = filteredBank.filter((q) => normalizeQuestionType(q.type) === m.id);
            result.push(...pickWithCognitiveRatio(pool, quota, blueprint.lots ?? 20, blueprint.mots ?? 50));
        });
        return result;
    }

    const totalFallback = Math.max(1, parseInt(blueprint?.total, 10) || 25);
    return pickWithCognitiveRatio(filteredBank, totalFallback, blueprint?.lots ?? 20, blueprint?.mots ?? 50);
};

export const parseOptionIndexToken = (token, options = []) => {
    if (token === undefined || token === null) return -1;
    const raw = String(token).trim();
    if (!raw) return -1;

    const cleaned = raw.replace(/^opsi\s+/i, '').replace(/^pilihan\s+/i, '').replace(/[\.\)]$/, '').trim();
    if (/^\d+$/.test(cleaned)) {
        const idx = parseInt(cleaned, 10);
        return idx >= 0 ? idx : -1;
    }
    if (/^[a-zA-Z]$/.test(cleaned)) {
        const idx = cleaned.toUpperCase().charCodeAt(0) - 65;
        return idx >= 0 ? idx : -1;
    }
    if (Array.isArray(options) && options.length > 0) {
        const matchIdx = options.findIndex(o => String(o ?? '').trim().toLowerCase() === raw.toLowerCase());
        if (matchIdx >= 0) return matchIdx;
    }
    return -1;
};

export const normalizeSingleKeyIndex = (correct, options = []) => {
    const idx = parseOptionIndexToken(correct, options);
    return idx >= 0 ? idx : 0;
};

export const normalizeMultipleKeyIndices = (correct, options = []) => {
    if (correct === undefined || correct === null) return [0];
    const rawList = Array.isArray(correct)
        ? correct
        : String(correct).split(/[,;|/\s]+/).filter(Boolean);
    const indices = rawList
        .map(tok => parseOptionIndexToken(tok, options))
        .filter(idx => idx >= 0);
    const unique = Array.from(new Set(indices)).sort((a, b) => a - b);
    return unique.length > 0 ? unique : [0];
};

const parseBoolExpectedToken = (tok, fallback = 'B') => {
    if (tok === undefined || tok === null || String(tok).trim() === '') return fallback;
    const low = String(tok).trim().toLowerCase();
    if (low === 's' || low === '1' || low === 'salah' || low === 'false' || low === 'tidak') return 'S';
    if (low === 'b' || low === '0' || low === 'benar' || low === 'true' || low === 'ya') return 'B';
    return fallback;
};

const isBinaryPlaceholderOptions = (opts) => {
    if (!Array.isArray(opts)) return true;
    const nonEmpty = opts.map(o => String(o ?? '').trim()).filter(Boolean);
    if (nonEmpty.length === 0) return true;
    if (nonEmpty.length === 2) {
        const a = nonEmpty[0].toLowerCase();
        const b = nonEmpty[1].toLowerCase();
        if (
            (['benar', 'true', 'ya', 'b'].includes(a) && ['salah', 'false', 'tidak', 's'].includes(b)) ||
            (['salah', 'false', 'tidak', 's'].includes(a) && ['benar', 'true', 'ya', 'b'].includes(b))
        ) {
            return true;
        }
    }
    return false;
};

/**
 * Mengekstrak daftar pernyataan soal Benar/Salah secara konsisten,
 * baik untuk soal multi-pernyataan maupun soal lama 1 pernyataan agar pernyataan SELALU tampil di tabel.
 */
export const extractBooleanStatements = (q) => {
    const rawOpts = Array.isArray(q?.options) ? q.options.map(o => String(o ?? '').trim()).filter(Boolean) : [];
    const rawText = String(q?.text || '').trim();
    const rawCorr = String(q?.correct ?? 'B').trim();

    if (!isBinaryPlaceholderOptions(rawOpts)) {
        const corrTokens = rawCorr.split(/[,;|/\s]+/).filter(Boolean);
        const statements = rawOpts.map((stmtText, idx) => ({
            origIdx: idx,
            text: stmtText,
            expected: parseBoolExpectedToken(corrTokens[idx] ?? corrTokens[0], 'B')
        }));
        const isSameAsSingleStmt = statements.length === 1 && statements[0].text === rawText;
        const instructionText = (!rawText || isSameAsSingleStmt)
            ? 'Perhatikan pernyataan berikut dan tentukan Benar atau Salah!'
            : rawText;
        return { instructionText, statements };
    }

    const fallbackStmt = rawText || String(q?.indicator || 'Pernyataan soal').trim();
    const expected = parseBoolExpectedToken(rawCorr, 'B');
    return {
        instructionText: 'Perhatikan pernyataan berikut dan tentukan Benar atau Salah!',
        statements: [
            {
                origIdx: 0,
                text: fallbackStmt,
                expected
            }
        ]
    };
};

export const extractMatchingPairs = (q) => {
    const raw = String(q?.correct || '').trim();
    if (!raw) return [];
    return raw
        .split('\n')
        .map(l => l.trim())
        .filter(Boolean)
        .map((line, idx) => {
            const [left, ...rest] = line.split('|');
            return {
                origIdx: idx,
                left: (left || '').trim(),
                right: rest.join('|').trim()
            };
        })
        .filter(p => p.left && p.right);
};

/**
 * Mengacak urutan soal & urutan pilihan tampilan peserta TANPA mengubah origIdx asli,
 * sekaligus menetapkan bobot poin sesuai tipe soal yang dikonfigurasi pada sesi ujian.
 */
export const prepareShuffledExamQuestions = (questionsList = [], overrideTypeWeights = null) => {
    const prepared = questionsList.map((q) => {
        const qType = normalizeQuestionType(q.type);
        const resolvedWeight = (overrideTypeWeights && Number(overrideTypeWeights[qType]) > 0)
            ? Number(overrideTypeWeights[qType])
            : (Number(q.weight) > 0 ? Number(q.weight) : getDefaultWeightForType(qType));

        if (qType === 'single' || qType === 'multiple') {
            const displayOptions = (Array.isArray(q.options) ? q.options : [])
                .map((text, idx) => ({ origIdx: idx, text: String(text ?? '').trim() }))
                .filter(o => o.text !== '');
            displayOptions.sort(() => Math.random() - 0.5);
            return {
                ...q,
                type: qType,
                weight: resolvedWeight,
                displayOptions
            };
        }

        if (qType === 'boolean') {
            const { instructionText, statements } = extractBooleanStatements(q);
            const displayStatements = [...statements].sort(() => Math.random() - 0.5);
            return {
                ...q,
                type: qType,
                weight: resolvedWeight,
                booleanInstruction: instructionText,
                displayStatements
            };
        }

        if (qType === 'matching') {
            const pairs = extractMatchingPairs(q);
            const displayLeftItems = [...pairs].sort(() => Math.random() - 0.5);
            const displayRightOptions = Array.from(new Set(pairs.map(p => p.right))).sort(() => Math.random() - 0.5);
            return {
                ...q,
                type: qType,
                weight: resolvedWeight,
                displayLeftItems,
                displayRightOptions
            };
        }

        return { ...q, type: qType, weight: resolvedWeight };
    });

    return prepared.sort(() => Math.random() - 0.5);
};

/**
 * Mengevaluasi satu butir soal terhadap jawaban mentah siswa dengan bobot poin berbeda tiap tipe soal.
 */
export const evaluateQuestionAnswer = (q, rawAns, manualOverrideScore = undefined, overrideTypeWeights = null) => {
    const qType = normalizeQuestionType(q?.type);
    const weight = (overrideTypeWeights && Number(overrideTypeWeights[qType]) > 0)
        ? Number(overrideTypeWeights[qType])
        : (Number(q?.weight) > 0 ? Number(q.weight) : getDefaultWeightForType(qType));
    const opts = Array.isArray(q?.options) ? q.options : [];

    const isBlank =
        rawAns === undefined ||
        rawAns === null ||
        String(rawAns).trim() === '' ||
        String(rawAns).trim() === '{}';

    let earned = 0;
    let status = 'unanswered'; // 'correct' | 'partial' | 'wrong' | 'unanswered'
    let studentAnswerDisplay = 'Tidak dijawab';
    let correctKeyDisplay = '-';
    let details = [];

    if (qType === 'single') {
        const corrIdx = normalizeSingleKeyIndex(q.correct, opts);
        const corrLetter = String.fromCharCode(65 + corrIdx);
        correctKeyDisplay = opts[corrIdx] ? `${corrLetter}. ${opts[corrIdx]}` : corrLetter;

        if (!isBlank) {
            const ansIdx = parseOptionIndexToken(rawAns, opts);
            if (ansIdx >= 0) {
                const ansLetter = String.fromCharCode(65 + ansIdx);
                studentAnswerDisplay = opts[ansIdx] ? `${ansLetter}. ${opts[ansIdx]}` : ansLetter;
                if (ansIdx === corrIdx) {
                    earned = weight;
                    status = 'correct';
                } else {
                    earned = 0;
                    status = 'wrong';
                }
            } else {
                studentAnswerDisplay = String(rawAns);
                earned = 0;
                status = 'wrong';
            }
        }
    } else if (qType === 'multiple') {
        const corrIndices = normalizeMultipleKeyIndices(q.correct, opts);
        const corrSet = new Set(corrIndices);
        correctKeyDisplay = corrIndices
            .map(idx => `${String.fromCharCode(65 + idx)}. ${opts[idx] || ''}`.trim())
            .join('\n');

        if (!isBlank) {
            const studentIndices = Array.from(
                new Set(
                    String(rawAns)
                        .split(/[,;|/\s]+/)
                        .filter(Boolean)
                        .map(tok => parseOptionIndexToken(tok, opts))
                        .filter(idx => idx >= 0)
                )
            ).sort((a, b) => a - b);

            if (studentIndices.length > 0) {
                let tp = 0;
                let fp = 0;
                details = studentIndices.map(idx => {
                    const isRight = corrSet.has(idx);
                    if (isRight) tp++;
                    else fp++;
                    return {
                        label: `${String.fromCharCode(65 + idx)}. ${opts[idx] || ''}`.trim(),
                        studentChoice: 'Dipilih Siswa',
                        expectedChoice: isRight ? 'Termasuk Kunci' : 'Bukan Kunci',
                        isCorrect: isRight
                    };
                });

                studentAnswerDisplay = details
                    .map(d => `${d.label} (${d.isCorrect ? 'Benar' : 'Salah'})`)
                    .join('\n');

                if (tp === 0) {
                    earned = 0;
                    status = 'wrong';
                } else if (tp === corrSet.size && fp === 0) {
                    earned = weight;
                    status = 'correct';
                } else {
                    earned = round2((tp / (corrSet.size + fp)) * weight);
                    status = 'partial';
                }
            }
        }
    } else if (qType === 'boolean') {
        const { statements } = extractBooleanStatements(q);
        correctKeyDisplay = statements
            .map((st, idx) => `${idx + 1}. ${st.text} -> ${st.expected === 'S' ? 'SALAH' : 'BENAR'}`)
            .join('\n');

        if (!isBlank && statements.length > 0) {
            let parsedMap = null;
            if (typeof rawAns === 'object' && rawAns !== null) {
                parsedMap = rawAns;
            } else if (typeof rawAns === 'string' && rawAns.trim().startsWith('{')) {
                try { parsedMap = JSON.parse(rawAns); } catch (_) { parsedMap = null; }
            }

            let matched = 0;
            let answeredAny = false;

            details = statements.map((st, idx) => {
                let studentVal = null;
                if (parsedMap) {
                    const rawChoice = parsedMap[String(st.origIdx)] ?? parsedMap[st.text] ?? parsedMap[String(idx)];
                    if (rawChoice !== undefined && rawChoice !== null && String(rawChoice).trim() !== '') {
                        studentVal = parseBoolExpectedToken(rawChoice, 'B');
                    }
                } else if (statements.length === 1) {
                    studentVal = parseBoolExpectedToken(rawAns, 'B');
                } else {
                    const parts = String(rawAns).split(',');
                    if (parts[idx]) studentVal = parseBoolExpectedToken(parts[idx], 'B');
                }

                if (studentVal) answeredAny = true;
                const isRight = studentVal === st.expected;
                if (isRight) matched++;

                return {
                    label: `${idx + 1}. ${st.text}`,
                    studentChoice: studentVal === 'B' ? 'BENAR' : studentVal === 'S' ? 'SALAH' : 'Kosong',
                    expectedChoice: st.expected === 'S' ? 'SALAH' : 'BENAR',
                    isCorrect: isRight
                };
            });

            if (answeredAny) {
                studentAnswerDisplay = details
                    .map(d => `${d.label} -> ${d.studentChoice} (${d.isCorrect ? 'Benar' : 'Salah'})`)
                    .join('\n');

                if (matched === 0) {
                    earned = 0;
                    status = 'wrong';
                } else if (matched === statements.length) {
                    earned = weight;
                    status = 'correct';
                } else {
                    earned = round2((matched / statements.length) * weight);
                    status = 'partial';
                }
            }
        }
    } else if (qType === 'matching') {
        const pairs = extractMatchingPairs(q);
        correctKeyDisplay = pairs.map((p, idx) => `${idx + 1}. ${p.left} <-> ${p.right}`).join('\n');

        if (!isBlank && pairs.length > 0) {
            let studentPairs = {};
            try {
                studentPairs = typeof rawAns === 'string' ? JSON.parse(rawAns) : (rawAns || {});
            } catch (_) {
                studentPairs = {};
            }

            const answeredEntries = Object.values(studentPairs).filter(Boolean);
            if (answeredEntries.length > 0) {
                let matched = 0;
                details = pairs.map((p, idx) => {
                    const chosen = String(studentPairs[p.left] || '').trim();
                    const isRight = Boolean(chosen && chosen === p.right);
                    if (isRight) matched++;
                    return {
                        label: `${idx + 1}. ${p.left}`,
                        studentChoice: chosen || 'Kosong',
                        expectedChoice: p.right,
                        isCorrect: isRight
                    };
                });

                studentAnswerDisplay = details
                    .map(d => `${d.label} <-> ${d.studentChoice} (${d.isCorrect ? 'Benar' : 'Salah'})`)
                    .join('\n');

                if (matched === 0) {
                    earned = 0;
                    status = 'wrong';
                } else if (matched === pairs.length) {
                    earned = weight;
                    status = 'correct';
                } else {
                    earned = round2((matched / pairs.length) * weight);
                    status = 'partial';
                }
            }
        }
    } else {
        correctKeyDisplay = String(q?.correct || '-').trim();
        if (!isBlank) {
            const studentClean = String(rawAns).trim();
            studentAnswerDisplay = studentClean;
            const validKeys = String(q?.correct || '')
                .split(',')
                .map(k => k.toLowerCase().trim())
                .filter(Boolean);
            const fullKeyLower = String(q?.correct || '').toLowerCase().trim();
            if (
                studentClean.toLowerCase() === fullKeyLower ||
                validKeys.includes(studentClean.toLowerCase())
            ) {
                earned = weight;
                status = 'correct';
            } else {
                earned = 0;
                status = 'wrong';
            }
        }
    }

    if (manualOverrideScore !== undefined && manualOverrideScore !== null && !isNaN(Number(manualOverrideScore))) {
        const manualNum = round2(Number(manualOverrideScore));
        earned = Math.min(Math.max(0, manualNum), weight);
        if (!isBlank || earned > 0) {
            if (earned >= weight) status = 'correct';
            else if (earned > 0) status = 'partial';
            else status = isBlank ? 'unanswered' : 'wrong';
        }
    }

    return {
        questionId: q?.id,
        type: qType,
        typeLabel: getQuestionTypeLabel(qType),
        typeShortLabel: getQuestionTypeLabel(qType, true),
        weight,
        earned: round2(earned),
        status,
        isAnswered: !isBlank,
        studentAnswerDisplay,
        correctKeyDisplay,
        details
    };
};

/**
 * Menghitung ringkasan lengkap jumlah Benar, Sebagian, Salah, dan rincian tiap butir soal untuk 1 hasil ujian siswa.
 */
export const analyzeStudentResult = (resultObj, subjectQuestions = []) => {
    if (!resultObj) {
        return {
            totalQuestions: 0,
            correctCount: 0,
            partialCount: 0,
            wrongCount: 0,
            unansweredCount: 0,
            earnedTotal: 0,
            totalWeight: 0,
            finalScore: 0,
            items: []
        };
    }

    const qById = new Map((subjectQuestions || []).map(q => [String(q.id), q]));
    let targetQuestions = [];

    if (Array.isArray(resultObj.questionIds) && resultObj.questionIds.length > 0) {
        targetQuestions = resultObj.questionIds
            .map(id => qById.get(String(id)))
            .filter(Boolean);
    }

    if (targetQuestions.length === 0 && resultObj.rawAnswersMap && Object.keys(resultObj.rawAnswersMap).length > 0) {
        const answeredKeys = Object.keys(resultObj.rawAnswersMap);
        const matchedFromMap = answeredKeys.map(k => qById.get(String(k))).filter(Boolean);
        if (matchedFromMap.length > 0) {
            const allSessionKeys = Array.from(new Set([
                ...answeredKeys,
                ...Object.keys(resultObj.earnedScores || {})
            ]));
            targetQuestions = allSessionKeys.map(k => qById.get(String(k))).filter(Boolean);
        }
    }

    if (targetQuestions.length === 0) {
        targetQuestions = subjectQuestions || [];
    }

    const sessionTypeWeights = resultObj.typeWeights || null;

    let correctCount = 0;
    let partialCount = 0;
    let wrongCount = 0;
    let unansweredCount = 0;
    let earnedTotal = 0;
    let totalWeight = 0;

    const items = targetQuestions.map((q, idx) => {
        const rawAns = resultObj.rawAnswersMap?.[q.id] ?? resultObj.rawAnswersMap?.[String(q.id)];
        const manualScore = resultObj.verified
            ? (resultObj.earnedScores?.[q.id] ?? resultObj.earnedScores?.[String(q.id)])
            : undefined;

        const evalRes = evaluateQuestionAnswer(q, rawAns, manualScore, sessionTypeWeights);
        totalWeight += evalRes.weight;
        earnedTotal += evalRes.earned;

        if (evalRes.status === 'correct') correctCount++;
        else if (evalRes.status === 'partial') partialCount++;
        else if (evalRes.status === 'unanswered') {
            unansweredCount++;
            wrongCount++;
        } else {
            wrongCount++;
        }

        const boolData = evalRes.type === 'boolean' ? extractBooleanStatements(q) : null;

        return {
            number: idx + 1,
            question: q,
            displayPrompt: boolData ? boolData.instructionText : q.text,
            statements: boolData ? boolData.statements : [],
            ...evalRes
        };
    });

    earnedTotal = round2(earnedTotal);
    const computedScore = totalWeight > 0 ? round2((earnedTotal / totalWeight) * 100) : round2(resultObj.score || 0);

    return {
        totalQuestions: items.length,
        correctCount,
        partialCount,
        wrongCount,
        unansweredCount,
        earnedTotal,
        totalWeight,
        finalScore: resultObj.verified ? round2(resultObj.score ?? computedScore) : computedScore,
        items
    };
};

/**
 * Membangun data Dashboard Analisis Kolektif (KPI, distribusi nilai, performa per tipe soal, & analisis butir soal).
 */
export const buildCollectiveAnalysisSummary = (resultsList = [], getQuestionsForResultFn) => {
    if (!Array.isArray(resultsList) || resultsList.length === 0) {
        return {
            totalParticipants: 0,
            avgScore: 0,
            highestScore: 0,
            lowestScore: 0,
            passCount: 0,
            remedialCount: 0,
            passRate: 0,
            overallCorrect: 0,
            overallPartial: 0,
            overallWrong: 0,
            overallAccuracyPct: 0,
            scoreBands: { sangatBaik: 0, baik: 0, cukup: 0, perluBimbingan: 0 },
            typeBreakdown: [],
            itemStats: [],
            studentRecords: []
        };
    }

    const typeMap = new Map();
    QUESTION_TYPE_META.forEach((meta) => {
        typeMap.set(meta.id, {
            type: meta.id,
            label: meta.label,
            shortLabel: meta.shortLabel,
            attemptCount: 0,
            correctCount: 0,
            partialCount: 0,
            wrongCount: 0,
            earnedSum: 0,
            weightSum: 0,
            uniqueQuestionIds: new Set()
        });
    });

    const itemMap = new Map();

    let scoreSum = 0;
    let highestScore = -Infinity;
    let lowestScore = Infinity;
    let passCount = 0;
    let remedialCount = 0;
    let overallCorrect = 0;
    let overallPartial = 0;
    let overallWrong = 0;
    let totalEarnedAll = 0;
    let totalWeightAll = 0;

    const scoreBands = {
        sangatBaik: 0,      // 86 - 100
        baik: 0,            // 75 - 85.99
        cukup: 0,           // 60 - 74.99
        perluBimbingan: 0   // < 60
    };

    const studentRecords = resultsList.map((res) => {
        const subjQs = typeof getQuestionsForResultFn === 'function' ? (getQuestionsForResultFn(res) || []) : [];
        const analysis = analyzeStudentResult(res, subjQs);
        const sVal = Number(analysis.finalScore) || 0;

        scoreSum += sVal;
        if (sVal > highestScore) highestScore = sVal;
        if (sVal < lowestScore) lowestScore = sVal;

        if (sVal >= 75) passCount++;
        else remedialCount++;

        if (sVal >= 86) scoreBands.sangatBaik++;
        else if (sVal >= 75) scoreBands.baik++;
        else if (sVal >= 60) scoreBands.cukup++;
        else scoreBands.perluBimbingan++;

        overallCorrect += analysis.correctCount;
        overallPartial += analysis.partialCount;
        overallWrong += analysis.wrongCount;
        totalEarnedAll += analysis.earnedTotal;
        totalWeightAll += analysis.totalWeight;

        analysis.items.forEach((it) => {
            const tEntry = typeMap.get(it.type);
            if (tEntry) {
                tEntry.attemptCount++;
                tEntry.earnedSum += it.earned;
                tEntry.weightSum += it.weight;
                if (it.questionId !== undefined) tEntry.uniqueQuestionIds.add(String(it.questionId));
                if (it.status === 'correct') tEntry.correctCount++;
                else if (it.status === 'partial') tEntry.partialCount++;
                else tEntry.wrongCount++;
            }

            const qKey = `${res.subject || 'Mapel'}::${String(it.questionId ?? it.number)}`;
            if (!itemMap.has(qKey)) {
                itemMap.set(qKey, {
                    key: qKey,
                    questionId: it.questionId,
                    subject: res.subject || '-',
                    type: it.type,
                    typeLabel: it.typeShortLabel || getQuestionTypeLabel(it.type, true),
                    difficulty: it.question?.difficulty || 'MOTS',
                    semester: normalizeSemesterValue(it.question?.semester, res.semester || 'Ganjil'),
                    indicator: it.question?.indicator || it.question?.tujuanPembelajaran || '-',
                    promptText: it.displayPrompt || it.question?.text || '-',
                    weight: it.weight,
                    participantCount: 0,
                    correctCount: 0,
                    partialCount: 0,
                    wrongCount: 0,
                    earnedSum: 0,
                    maxSum: 0
                });
            }
            const qStat = itemMap.get(qKey);
            qStat.participantCount++;
            qStat.earnedSum += it.earned;
            qStat.maxSum += it.weight;
            if (it.status === 'correct') qStat.correctCount++;
            else if (it.status === 'partial') qStat.partialCount++;
            else qStat.wrongCount++;
        });

        return { result: res, analysis };
    });

    studentRecords.sort((a, b) => b.analysis.finalScore - a.analysis.finalScore);

    const totalParticipants = studentRecords.length;
    const avgScore = round2(scoreSum / totalParticipants);
    const passRate = round2((passCount / totalParticipants) * 100);
    const overallAccuracyPct = totalWeightAll > 0 ? round2((totalEarnedAll / totalWeightAll) * 100) : avgScore;

    const typeBreakdown = Array.from(typeMap.values())
        .filter(t => t.attemptCount > 0)
        .map(t => ({
            type: t.type,
            label: t.label,
            shortLabel: t.shortLabel,
            questionCount: t.uniqueQuestionIds.size,
            attemptCount: t.attemptCount,
            correctCount: t.correctCount,
            partialCount: t.partialCount,
            wrongCount: t.wrongCount,
            avgWeight: t.attemptCount > 0 ? round2(t.weightSum / t.attemptCount) : getDefaultWeightForType(t.type),
            accuracyPct: t.weightSum > 0 ? round2((t.earnedSum / t.weightSum) * 100) : 0
        }));

    const itemStats = Array.from(itemMap.values()).map((st, idx) => {
        const masteryPct = st.maxSum > 0 ? round2((st.earnedSum / st.maxSum) * 100) : 0;
        const difficultyCategory = masteryPct > 70 ? 'Mudah' : masteryPct >= 30 ? 'Sedang' : 'Sukar';
        return {
            ...st,
            number: idx + 1,
            earnedSum: round2(st.earnedSum),
            maxSum: round2(st.maxSum),
            masteryPct,
            difficultyCategory
        };
    });

    return {
        totalParticipants,
        avgScore,
        highestScore: highestScore === -Infinity ? 0 : round2(highestScore),
        lowestScore: lowestScore === Infinity ? 0 : round2(lowestScore),
        passCount,
        remedialCount,
        passRate,
        overallCorrect,
        overallPartial,
        overallWrong,
        overallAccuracyPct,
        scoreBands,
        typeBreakdown,
        itemStats,
        studentRecords
    };
};
