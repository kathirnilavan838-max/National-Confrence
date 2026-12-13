import { ArrowRight, FileUp, MailCheck } from 'lucide-react';
import { useState } from 'react';
import { HERO_IMAGE_PATH } from '../data/conferenceData';

interface HeroSectionProps {
  onSelectRegister: () => void;
  onSelectPaperUpload: () => void;
}

export function HeroSection({
  onSelectRegister,
  onSelectPaperUpload,
}: HeroSectionProps) {
  const [imageError, setImageError] = useState(false);

  return (
    <section id="top" className="pt-8 pb-12 sm:pt-12 sm:pb-14 border-b border-stone-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-between py-1">
            <div>
              <p className="text-sm font-medium text-stone-600 mb-4 flex flex-wrap items-center gap-x-2.5 gap-y-1">
                <span className="inline-block w-2.5 h-2.5 bg-blue-700 rounded-xs" aria-hidden="true" />
                <span className="text-stone-900 font-semibold">Official Registration &amp; Paper Portal</span>
                <span aria-hidden="true">·</span>
                <span>March 18–20, 2027</span>
              </p>

              <h1
                className="font-display font-bold tracking-tight text-stone-950 leading-[1.06] max-w-xl"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.5rem)' }}
              >
                <span className="text-blue-700">National</span>{' '}
                <span className="text-rose-600">Conference</span>{' '}
                <span className="text-emerald-700">2027</span>{' '}
                Registration
                <span className="mt-2.5 block text-lg sm:text-xl font-semibold tracking-normal text-amber-700 leading-snug">
                  St. Joseph’s College (Autonomous), Tiruchirappalli
                </span>
              </h1>

              <p className="mt-5 text-base sm:text-lg text-stone-600 leading-relaxed max-w-xl">
                Enter your delegate registration details and upload your paper presentation manuscript. Once submitted, your confirmation message is sent automatically to your registered email.
              </p>
            </div>

            <div className="mt-7 pt-6 border-t border-stone-200/80 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={onSelectRegister}
                className="inline-flex items-center gap-2 px-6 py-3.5 text-sm sm:text-base font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:ring-offset-2"
              >
                <span>Start Registration</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={onSelectPaperUpload}
                className="inline-flex items-center gap-2 px-5 py-3.5 text-sm sm:text-base font-semibold text-stone-900 bg-white border border-stone-300 rounded-lg hover:bg-stone-50 hover:border-stone-400 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <FileUp className="w-4 h-4 text-emerald-700" />
                <span>Upload Paper Presentation</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-6 flex flex-col">
            <div className="relative w-full h-full min-h-[250px] lg:min-h-[340px] rounded-2xl overflow-hidden border border-stone-200 bg-stone-900">
              {!imageError ? (
                <img
                  src={HERO_IMAGE_PATH}
                  alt="National Conference main auditorium stage with vibrant colourful acoustic panels"
                  referrerPolicy="no-referrer"
                  onError={() => setImageError(true)}
                  className="w-full h-full lg:h-full object-cover object-center"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-8 bg-gradient-to-br from-blue-900 via-stone-900 to-rose-900 text-white text-center">
                  <MailCheck className="w-10 h-10 mb-3 text-amber-400" />
                  <p className="font-display text-2xl font-bold">National Conference 2027</p>
                  <p className="text-sm text-stone-300 mt-1">Delegate Registration &amp; Paper Portal</p>
                </div>
              )}

              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent p-5">
                <p className="text-xs sm:text-sm font-medium text-white/95">
                  National Convention Center · Registration Details · Paper Submission · Instant Confirmation
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-8 grid grid-cols-2 lg:grid-cols-4 border border-stone-200 rounded-xl bg-white divide-y lg:divide-y-0 lg:divide-x divide-stone-200 overflow-hidden">
          <div className="p-4 sm:p-5 border-t-4 border-t-blue-700">
            <p className="text-xs font-medium text-stone-500">Step 01</p>
            <p className="mt-1 font-display text-lg font-bold text-stone-950">
              Registration Details
            </p>
            <p className="mt-0.5 text-xs text-stone-600">Enter delegate contact info</p>
          </div>

          <div className="p-4 sm:p-5 border-t-4 border-t-emerald-600">
            <p className="text-xs font-medium text-stone-500">Step 02</p>
            <p className="mt-1 font-display text-lg font-bold text-stone-950">
              Paper Presentation
            </p>
            <p className="mt-0.5 text-xs text-stone-600">Upload PDF, DOCX, or PPTX</p>
          </div>

          <div className="p-4 sm:p-5 border-t-4 border-t-rose-600">
            <p className="text-xs font-medium text-stone-500">Step 03</p>
            <p className="mt-1 font-display text-lg font-bold text-stone-950">
              Auto Email Confirmation
            </p>
            <p className="mt-0.5 text-xs text-stone-600">Sent automatically on submit</p>
          </div>

          <div className="p-4 sm:p-5 border-t-4 border-t-amber-500">
            <p className="text-xs font-medium text-stone-500">Step 04</p>
            <p className="mt-1 font-display text-lg font-bold text-stone-950">
              Digital Delegate Badge
            </p>
            <p className="mt-0.5 text-xs text-stone-600">Instant pass &amp; code issued</p>
          </div>
        </div>
      </div>
    </section>
  );
}
