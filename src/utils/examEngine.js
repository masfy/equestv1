// Mesin Normalisasi, Pengacakan Aman (origIdx), Penilaian Proporsional, & Analisis Butir Soal CBT

const round2 = (num) => Math.round((Number(num) || 0) * 100) / 100;

export const normalizeQuestionType = (rawType) => {
    const t = String(rawType || 'single').toLowerCase().trim();
    if (t.includes('multi') || t.includes('kompleks') || t.includes('mcma')) return 'multiple';
    if (t.includes('bool') || t.includes('salah') || t.includes('benar')) return 'boolean';
    if (t.includes('match') || t.includes('jodoh')) return 'matching';
    if (t.includes('short') || t.includes('isian')) return 'short';
    if (t.includes('essay') || t.includes('uraian')) return 'essay';
    return 'single';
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

    // Soal format lama (options kosong atau ["Benar", "Salah"]) -> jadikan teks soal sebagai Pernyataan #1 di dalam tabel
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
 * sehingga jawaban siswa yang tersimpan 100% sinkron dengan kunci & analisis guru.
 */
export const prepareShuffledExamQuestions = (questionsList = []) => {
    const prepared = questionsList.map((q) => {
        const qType = normalizeQuestionType(q.type);

        if (qType === 'single' || qType === 'multiple') {
            const displayOptions = (Array.isArray(q.options) ? q.options : [])
                .map((text, idx) => ({ origIdx: idx, text: String(text ?? '').trim() }))
                .filter(o => o.text !== '');
            displayOptions.sort(() => Math.random() - 0.5);
            return {
                ...q,
                type: qType,
                displayOptions
            };
        }

        if (qType === 'boolean') {
            const { instructionText, statements } = extractBooleanStatements(q);
            const displayStatements = [...statements].sort(() => Math.random() - 0.5);
            return {
                ...q,
                type: qType,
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
                displayLeftItems,
                displayRightOptions
            };
        }

        return { ...q, type: qType };
    });

    return prepared.sort(() => Math.random() - 0.5);
};

/**
 * Mengevaluasi satu butir soal terhadap jawaban mentah siswa.
 * Dipakai bersama oleh saat siswa selesai ujian DAN pada menu Analisis Jawaban Guru.
 */
export const evaluateQuestionAnswer = (q, rawAns, manualOverrideScore = undefined) => {
    const qType = normalizeQuestionType(q?.type);
    const weight = Number(q?.weight) || 10;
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
                        isCorrect: isRight
                    };
                });

                studentAnswerDisplay = details
                    .map(d => `${d.label} (${d.isCorrect ? '✓ Benar' : '✕ Salah'})`)
                    .join('\n');

                if (tp === 0) {
                    earned = 0;
                    status = 'wrong';
                } else if (tp === corrSet.size && fp === 0) {
                    earned = weight;
                    status = 'correct';
                } else {
                    // Tetap memberikan poin apresiasi proporsional atas pilihan benar yang dipilih siswa
                    earned = round2((tp / (corrSet.size + fp)) * weight);
                    status = 'partial';
                }
            }
        }
    } else if (qType === 'boolean') {
        const { statements } = extractBooleanStatements(q);
        correctKeyDisplay = statements
            .map((st, idx) => `${idx + 1}. ${st.text} → ${st.expected === 'S' ? 'SALAH' : 'BENAR'}`)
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
                    .map(d => `${d.label} → ${d.studentChoice} (${d.isCorrect ? '✓' : '✕'})`)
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
        correctKeyDisplay = pairs.map((p, idx) => `${idx + 1}. ${p.left} ⟷ ${p.right}`).join('\n');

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
                    .map(d => `${d.label} ⟷ ${d.studentChoice} (${d.isCorrect ? '✓' : '✕'})`)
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
        // short / essay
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

    // Hormati skor verifikasi manual guru (khususnya pada soal Esai / koreksi manual)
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
            // Jika ada earnedScores untuk soal yang tidak dijawab, sertakan seluruh soal sesi tersebut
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

        const evalRes = evaluateQuestionAnswer(q, rawAns, manualScore);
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
