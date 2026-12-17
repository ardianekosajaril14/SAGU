import express from 'express';
import http from 'http';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY' || apiKey.trim() === '') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  app.use(express.json({ limit: '2mb' }));

  // Health & AI availability check (never returns secrets)
  app.get('/api/ai/status', (_req, res) => {
    const ai = getAiClient();
    res.json({ available: ai !== null });
  });

  // Unified Server-Side Gemini Interactions API route for SAGU AI Assistant
  app.post('/api/ai/generate', async (req, res) => {
    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        code: 'AI_NOT_CONFIGURED',
        error: 'Layanan AI belum dikonfigurasi. Silakan gunakan Mode Manual atau konfigurasi GEMINI_API_KEY di panel Secrets.',
      });
      return;
    }

    const { taskType, params, prompt } = req.body ?? {};
    if (!taskType || typeof taskType !== 'string') {
      res.status(400).json({ error: 'Parameter taskType wajib diisi.' });
      return;
    }

    const safeParams = typeof params === 'object' && params !== null ? params : {};
    const customPrompt = typeof prompt === 'string' ? prompt.slice(0, 4000) : '';

    const systemInstruction = [
      'Anda adalah Asisten Administrasi Guru Profesional untuk sistem SAGU (Sistem Administrasi Guru) di Indonesia.',
      'Gunakan bahasa Indonesia yang baku, formal, mendidik, objektif, dan sesuai standar Kurikulum Merdeka maupun Kurikulum 2013/Nasional.',
      'Jangan pernah mengarang data fiktif peserta didik. Gunakan hanya konteks kurikulum, materi, kelas, dan parameter yang diberikan guru.',
      'Jika diminta menghasilkan format JSON, patuhi skema dengan tepat dan jelas.',
    ].join(' ');

    try {
      if (taskType === 'cp_tp') {
        const input = `Buat 1 Capaian Pembelajaran (CP) dan 4 Tujuan Pembelajaran (TP) yang terstruktur.
Konteks:
- Jenjang: ${safeParams.educationLevel || 'SMP'}
- Kelas: ${safeParams.gradeLevel || 'VII'}
- Fase: ${safeParams.phase || 'D'}
- Mata Pelajaran: ${safeParams.subjectName || 'Ilmu Pengetahuan Alam'}
- Kurikulum: ${safeParams.curriculum || 'Kurikulum Merdeka'}
- Topik/Referensi: ${safeParams.topic || customPrompt || 'Energi dan Perubahannya'}
- Semester: ${safeParams.semester || 'Ganjil'}`;

        const interaction = await ai.interactions.create({
          model: 'gemini-4-hydrogen',
          input,
          system_instruction: systemInstruction,
          store: false,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                element: { type: 'string' },
                cpDescription: { type: 'string' },
                objectives: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      code: { type: 'string' },
                      description: { type: 'string' },
                      coreMaterial: { type: 'string' },
                      hoursAllocation: { type: 'number' },
                    },
                    required: ['code', 'description', 'coreMaterial', 'hoursAllocation'],
                  },
                },
              },
              required: ['element', 'cpDescription', 'objectives'],
            },
          },
        });

        const parsed = JSON.parse(interaction.output_text || '{}');
        res.json({ result: parsed });
        return;
      }

      if (taskType === 'modul_ajar') {
        const input = `Susun perangkat ${safeParams.formatType || 'Modul Ajar'} yang lengkap dan siap pakai.
Konteks:
- Jenjang/Kelas/Fase: ${safeParams.educationLevel || 'SMP'} / Kelas ${safeParams.gradeLevel || 'VII'} / Fase ${safeParams.phase || 'D'}
- Mata Pelajaran: ${safeParams.subjectName || 'IPA'}
- Topik/Materi: ${safeParams.topic || customPrompt || 'Perubahan Energi'}
- Tujuan Pembelajaran: ${safeParams.learningObjectivesText || 'Peserta didik mampu memahami dan mengidentifikasi perubahan bentuk energi.'}
- Model Pembelajaran: ${safeParams.learningModel || 'Problem Based Learning (PBL)'}
- Alokasi Waktu: ${safeParams.duration || '2 x 40 Menit'}`;

        const interaction = await ai.interactions.create({
          model: 'gemini-4-hydrogen',
          input,
          system_instruction: systemInstruction,
          store: false,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                title: { type: 'string' },
                initialCompetency: { type: 'string' },
                profileDimensions: { type: 'string' },
                facilities: { type: 'string' },
                meaningfulUnderstanding: { type: 'string' },
                triggerQuestions: { type: 'string' },
                introActivity: { type: 'string' },
                coreActivity: { type: 'string' },
                closingActivity: { type: 'string' },
                diagnosticAssessment: { type: 'string' },
                formativeAssessment: { type: 'string' },
                summativeAssessment: { type: 'string' },
                enrichment: { type: 'string' },
                remedial: { type: 'string' },
                teacherReflection: { type: 'string' },
                studentReflection: { type: 'string' },
                materialsAttachment: { type: 'string' },
                assessmentInstrument: { type: 'string' },
              },
              required: [
                'title', 'initialCompetency', 'profileDimensions', 'facilities',
                'meaningfulUnderstanding', 'triggerQuestions', 'introActivity', 'coreActivity',
                'closingActivity', 'diagnosticAssessment', 'formativeAssessment', 'summativeAssessment',
                'enrichment', 'remedial', 'teacherReflection', 'studentReflection'
              ],
            },
          },
        });

        const parsed = JSON.parse(interaction.output_text || '{}');
        res.json({ result: parsed });
        return;
      }

      if (taskType === 'lkpd') {
        const input = `Susun LKPD (Lembar Kerja Peserta Didik) yang menarik, sistematis, dan ramah anak.
Konteks:
- Mata Pelajaran: ${safeParams.subjectName || 'IPA'}
- Kelas: ${safeParams.gradeLevel || 'VII'}
- Judul/Materi: ${safeParams.topic || customPrompt || 'Eksperimen Perubahan Energi'}
- Tujuan Kegiatan: ${safeParams.activityGoal || 'Mengamati perubahan bentuk energi di lingkungan sekitar.'}`;

        const interaction = await ai.interactions.create({
          model: 'gemini-4-hydrogen',
          input,
          system_instruction: systemInstruction,
          store: false,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                title: { type: 'string' },
                activityGoal: { type: 'string' },
                instructions: { type: 'string' },
                briefMaterial: { type: 'string' },
                observationHeaders: { type: 'array', items: { type: 'string' } },
                questions: { type: 'array', items: { type: 'string' } },
                individualActivity: { type: 'string' },
                groupActivity: { type: 'string' },
                reflectionPrompt: { type: 'string' },
              },
              required: ['title', 'activityGoal', 'instructions', 'briefMaterial', 'observationHeaders', 'questions', 'individualActivity', 'groupActivity', 'reflectionPrompt'],
            },
          },
        });

        const parsed = JSON.parse(interaction.output_text || '{}');
        res.json({ result: parsed });
        return;
      }

      if (taskType === 'soal') {
        const count = Math.min(Math.max(Number(safeParams.count) || 5, 1), 15);
        const input = `Buat ${count} butir soal beserta kisi-kisi, kunci jawaban, dan rubrik penilaian.
Konteks:
- Mata Pelajaran: ${safeParams.subjectName || 'Matematika'}
- Kelas: ${safeParams.gradeLevel || 'VII'}
- Kategori: ${safeParams.category || 'harian'}
- Bentuk Soal: ${safeParams.questionType || 'PG'}
- Tingkat Kesulitan: ${safeParams.difficulty || 'Sedang'}
- Materi/TP: ${safeParams.topic || customPrompt || 'Bilangan Bulat dan Pecahan'}`;

        const interaction = await ai.interactions.create({
          model: 'gemini-4-hydrogen',
          input,
          system_instruction: systemInstruction,
          store: false,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  questionType: { type: 'string' },
                  cognitiveLevel: { type: 'string' },
                  difficulty: { type: 'string' },
                  indicator: { type: 'string' },
                  questionText: { type: 'string' },
                  options: { type: 'array', items: { type: 'string' } },
                  correctAnswer: { type: 'string' },
                  scoreWeight: { type: 'number' },
                  rubric: { type: 'string' },
                },
                required: ['questionType', 'cognitiveLevel', 'difficulty', 'indicator', 'questionText', 'options', 'correctAnswer', 'scoreWeight', 'rubric'],
              },
            },
          },
        });

        const parsed = JSON.parse(interaction.output_text || '[]');
        res.json({ result: parsed });
        return;
      }

      // General SAGU Assistant / Silabus / Prota / Promes / Deskripsi Rapor / Refleksi / Remedial
      const assistantPrompt = `Tugas: ${safeParams.documentType || taskType}
Parameter Guru:
- Jenjang: ${safeParams.educationLevel || '-'}
- Kelas / Fase: ${safeParams.gradeLevel || '-'} / ${safeParams.phase || '-'}
- Mata Pelajaran: ${safeParams.subjectName || '-'}
- Kurikulum: ${safeParams.curriculum || 'Kurikulum Merdeka'}
- Materi Pokok: ${safeParams.topic || '-'}
- Tujuan Pembelajaran: ${safeParams.learningObjective || '-'}
- Model Pembelajaran: ${safeParams.learningModel || '-'}
- Tingkat Kesulitan: ${safeParams.difficulty || '-'}

Instruksi Tambahan Guru:
${customPrompt || 'Susun dokumen administrasi pembelajaran secara lengkap, rapi, terstruktur, dan siap disunting guru.'}`;

      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        input: assistantPrompt,
        system_instruction: systemInstruction,
        store: false,
      });

      res.json({ result: { text: interaction.output_text || '' } });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Gagal menghubungi layanan AI.';
      console.error('Gemini API Error:', message);
      res.status(502).json({
        code: 'AI_UPSTREAM_ERROR',
        error: `Terjadi kendala saat memproses permintaan AI: ${message}`,
      });
    }
  });

  // Serve Vite in development or static dist/ in production
  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(path.resolve(__dirname, 'dist'));
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const hmrDisabled = process.env.DISABLE_HMR === 'true';
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: hmrDisabled ? false : true,
        ws: hmrDisabled ? false : { server: httpServer },
      },
      appType: 'spa',
    });
    if (hmrDisabled) {
      app.use('/@vite/client', (req, res, next) => {
        delete req.headers['if-none-match'];
        delete req.headers['if-modified-since'];
        const origEnd = res.end.bind(res);
        const chunks: Buffer[] = [];
        res.write = ((chunk: unknown) => {
          if (chunk) {
            chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)));
          }
          return true;
        }) as typeof res.write;
        res.end = ((chunk?: unknown, encodingOrCb?: unknown, cb?: unknown) => {
          if (chunk && typeof chunk !== 'function') {
            chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)));
          }
          let body = Buffer.concat(chunks).toString('utf8');
          if (body.includes('transport.connect(createHMRHandler(handleMessage));')) {
            body = body.replace(
              'transport.connect(createHMRHandler(handleMessage));',
              '/* HMR disabled */',
            );
          }
          body = body
            .replace(
              'else throw new SendBeforeConnectError("send was called before connect");',
              'else return;',
            )
            .replace(
              'else throw new SendBeforeConnectError("invoke was called before connect");',
              'else return;',
            );
          res.removeHeader('Content-Length');
          res.removeHeader('ETag');
          res.setHeader('Cache-Control', 'no-store');
          const callback =
            typeof chunk === 'function'
              ? chunk
              : typeof encodingOrCb === 'function'
                ? encodingOrCb
                : typeof cb === 'function'
                  ? cb
                  : undefined;
          return origEnd(body, 'utf8', callback as (() => void) | undefined);
        }) as typeof res.end;
        next();
      });
    }
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`SAGU server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
