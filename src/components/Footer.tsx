import React from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { Globe02Icon } from '@hugeicons/core-free-icons';
import { GithubIcon } from './GithubIcon';
import gdgMark from '../assets/gdg-mark.png';

function GeometricFooterBorder() {
  return (
    <div className="w-full overflow-hidden leading-none select-none" aria-hidden="true">
      <svg
        viewBox="0 0 1200 96"
        preserveAspectRatio="none"
        className="w-full h-11 sm:h-14 md:h-16 block"
        xmlns="http://www.w3.org/2000/svg"
      >
        <polygon points="0,82 44,24 88,82" fill="#EA4335" stroke="#202124" strokeWidth="4" strokeLinejoin="round" />
        <polygon points="88,82 132,24 176,82" fill="#EA4335" stroke="#202124" strokeWidth="4" strokeLinejoin="round" />
        <path
          d="M190,82 V52 H232 V24 H304 V52 H346 V24 H418 V52 H458 V82 Z"
          fill="#FBBC04"
          stroke="#202124"
          strokeWidth="4"
          strokeLinejoin="round"
        />
        <polygon points="480,82 512,18 576,18 544,82" fill="#4285F4" stroke="#202124" strokeWidth="4" strokeLinejoin="round" />
        <polygon points="584,82 616,18 680,18 648,82" fill="#4285F4" stroke="#202124" strokeWidth="4" strokeLinejoin="round" />
        <path
          d="M700,82 V52 H742 V24 H816 V52 H858 V24 H932 V52 H972 V82 Z"
          fill="#34A853"
          stroke="#202124"
          strokeWidth="4"
          strokeLinejoin="round"
        />
        <polygon points="992,82 1044,20 1096,82" fill="#FF7DAF" stroke="#202124" strokeWidth="4" strokeLinejoin="round" />
        <polygon points="1096,82 1148,20 1200,82" fill="#FF7DAF" stroke="#202124" strokeWidth="4" strokeLinejoin="round" />
        <rect x="0" y="78" width="1200" height="18" fill="#4285F4" />
      </svg>
    </div>
  );
}

export const Footer: React.FC = () => {
  return (
    <footer className="border-t-2 border-ink bg-white pt-7">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-6 flex flex-col sm:flex-row items-end sm:items-center justify-between gap-4">
        {/* GDG on Campus OAU Brand (aligned right on mobile, left on desktop) */}
        <div className="flex items-center gap-2.5 self-end sm:self-auto text-right sm:text-left">
          <img
            src={gdgMark}
            alt="Google Developer Group logo"
            width={40}
            height={24}
            className="w-9 h-auto shrink-0"
          />
          <div className="leading-tight">
            <div className="text-sm font-bold text-ink whitespace-nowrap">
              Google Developer Group
            </div>
            <div className="text-xs font-medium text-link whitespace-nowrap">on Campus OAU</div>
          </div>
        </div>

        {/* Hang Out Style Social Pill Bar (single straight row on mobile) */}
        <div className="w-full sm:w-auto flex justify-center sm:justify-end">
          <div className="inline-flex flex-nowrap items-center justify-center gap-x-2.5 sm:gap-x-4 bg-white border-2 border-ink shadow-gdg-sm px-3.5 sm:px-5 py-2 sm:py-2.5 text-[11px] sm:text-sm font-bold text-ink whitespace-nowrap max-w-full">
            <a
              href="https://gdgoau.com"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 hover:text-link transition-colors"
            >
              <HugeiconsIcon icon={Globe02Icon} size={15} strokeWidth={2.25} className="shrink-0" />
              <span>gdgoau.com</span>
            </a>

            <span className="inline-block w-1 h-1 sm:w-1.5 sm:h-1.5 rounded-full bg-ink/30 shrink-0" />

            <a
              href="https://github.com/GDG-OAU"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 hover:text-link transition-colors"
            >
              <GithubIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
              <span>GDG-OAU</span>
            </a>

            <span className="inline-block w-1 h-1 sm:w-1.5 sm:h-1.5 rounded-full bg-ink/30 shrink-0" />

            <span className="text-ink-muted font-medium">OAU, Ile-Ife</span>
          </div>
        </div>
      </div>

      <GeometricFooterBorder />
    </footer>
  );
};
