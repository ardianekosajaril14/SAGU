import React from 'react';
import { Award, BookOpen, Building2, Calendar, IdCard, Sparkles, Trophy, User } from 'lucide-react';

const DEVELOPER_IMAGE_PATH =
  '/assets/aistudio/199103252022211018-kartu-asn-virtual-portrait-depan_918b9af5.png';

const ACHIEVEMENTS = [
  'Pengajar Praktik CGP Angkatan 8',
  'Juara 3 Guru Berprestasi Jenjang SD Tingkat Kabupaten',
  'Juara 1 Apresiasi GTK Kategori Guru Transformatif SD Tahun 2026',
];

const WORKS = [
  'Penulis Buku Ber-ISBN',
  'Jurnal Terindeks Google Scholar, SINTA 3, SINTA 6, dan Internasional',
  'HaKI Naskah Drama, Lagu Papua, dan Metode Pembelajaran',
];

export const DeveloperProfileView: React.FC = () => {
  return (
    <div className="space-y-6">
      {/* Header Identity Card */}
      <section className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="bg-[#0F294A] px-6 py-5 text-white">
          <div className="text-xs font-medium text-amber-300 tracking-wide">
            Pengembang Aplikasi SAGU
          </div>
          <h2 className="text-lg sm:text-xl font-extrabold mt-1">
            Ardian Eko Sajaril, S. Pd., M. Pd., Gr
          </h2>
          <p className="text-xs text-sky-200 mt-1">
            SD Negeri 14 Kabupaten Sorong · NIP 199103252022211018
          </p>
        </div>

        <div className="p-6 grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
          {/* Portrait ASN Virtual Card */}
          <div className="md:col-span-4 flex justify-center">
            <div className="w-full max-w-[260px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-2 shadow-sm">
              <img
                src={DEVELOPER_IMAGE_PATH}
                alt="Kartu ASN Virtual - Ardian Eko Sajaril, S. Pd., M. Pd., Gr"
                className="w-full h-auto rounded-lg object-contain"
              />
            </div>
          </div>

          {/* Biodata & Profile Details */}
          <div className="md:col-span-8 space-y-5">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-3 flex items-center gap-2">
                <User className="w-4 h-4 text-[#0F294A] dark:text-sky-400" />
                Identitas Pengembang
              </h3>

              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3.5">
                  <dt className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1 flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                    Nama Lengkap
                  </dt>
                  <dd className="font-bold text-slate-900 dark:text-white">
                    Ardian Eko Sajaril, S. Pd., M. Pd., Gr
                  </dd>
                </div>

                <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3.5">
                  <dt className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1 flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                    Tempat &amp; Tanggal Lahir
                  </dt>
                  <dd className="font-bold text-slate-900 dark:text-white">
                    Sorong, 25 Maret 1991
                  </dd>
                </div>

                <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3.5">
                  <dt className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1 flex items-center gap-1.5">
                    <IdCard className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                    NIP
                  </dt>
                  <dd className="font-bold font-mono-num text-slate-900 dark:text-white">
                    199103252022211018
                  </dd>
                </div>

                <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3.5">
                  <dt className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1 flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                    Instansi
                  </dt>
                  <dd className="font-bold text-slate-900 dark:text-white">
                    SD Negeri 14 Kabupaten Sorong
                  </dd>
                </div>
              </dl>
            </div>

            {/* Achievements & Works Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Prestasi */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-4 space-y-3">
                <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-2.5">
                  <Trophy className="w-4 h-4 text-amber-500" />
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white">Prestasi</h4>
                </div>
                <ul className="space-y-2.5 text-xs text-slate-700 dark:text-slate-300">
                  {ACHIEVEMENTS.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2.5">
                      <Award className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                      <span className="leading-relaxed font-medium">{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Karya */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-4 space-y-3">
                <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-2.5">
                  <BookOpen className="w-4 h-4 text-[#0F294A] dark:text-sky-400" />
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white">Karya &amp; HaKI</h4>
                </div>
                <ul className="space-y-2.5 text-xs text-slate-700 dark:text-slate-300">
                  {WORKS.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2.5">
                      <Sparkles className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0 mt-0.5" />
                      <span className="leading-relaxed font-medium">{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
