import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  Add01Icon,
  ArrowUpRight01Icon,
  LinkSquare02Icon,
  Rocket01Icon,
  UserGroupIcon,
} from '@hugeicons/core-free-icons';
import { useApp } from '../context/AppContext';
import type { CommunityName } from '../types';
import { COMMUNITY_THEMES, TOOL_THEMES } from '../utils/theme';
import { GoogleToolLogo } from '../components/GoogleToolLogo';
import archesMotif from '../assets/arches.svg';
import starMotif from '../assets/star.svg';
import slashesMotif from '../assets/slashes-outline.svg';
import globeMotif from '../assets/globe.svg';

const COMMUNITY_PILLS: Array<{ name: CommunityName; label: string }> = [
  { name: 'Web Development', label: 'Web Development' },
  { name: 'Data Science / Machine Learning', label: 'Data Science & ML' },
  { name: 'Mobile App Development', label: 'Mobile App Dev' },
  { name: 'Cybersecurity', label: 'Cybersecurity' },
  { name: 'Quantitative Finance', label: 'Quantitative Finance' },
  { name: 'Game Development', label: 'Game Development' },
  { name: 'Cloud Computing', label: 'Cloud Computing' },
  { name: 'Design', label: 'Design' },
  { name: 'Research', label: 'Research' },
  { name: 'Product Management', label: 'Product Management' },
  { name: 'Quantum Computing', label: 'Quantum Computing' },
];

export const LandingPage: React.FC = () => {
  const { projects, communities } = useApp();
  const navigate = useNavigate();

  return (
    <div className="bg-white text-ink">
      {/* Hero Section on official GDGOAU pastel yellow */}
      <section className="relative bg-pastel-yellow border-b-2 border-ink overflow-hidden py-12 sm:py-20 lg:py-24">
        {/* Official GDGOAU motifs placed sparingly */}
        <img
          src={starMotif}
          alt=""
          aria-hidden="true"
          className="hidden sm:block pointer-events-none select-none w-12 h-12 absolute top-10 right-12 opacity-85"
        />
        <img
          src={slashesMotif}
          alt=""
          aria-hidden="true"
          className="hidden md:block pointer-events-none select-none w-16 h-auto absolute bottom-10 left-10 opacity-85"
        />

        <div className="relative max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-6">
          <div className="inline-flex items-center gap-2 bg-white border-2 border-ink shadow-gdg-sm px-3 py-1.5 font-mono text-[11px] sm:text-xs font-bold uppercase tracking-wider text-ink whitespace-nowrap">
            <span>GDG on Campus OAU</span>
            <span className="w-1.5 h-1.5 rounded-full bg-gdg-green shrink-0" aria-hidden="true" />
            <span>Builder Jam 2026</span>
          </div>

          <h1 className="text-4xl sm:text-6xl lg:text-7xl font-bold tracking-tight text-ink leading-[1.02]">
            <span className="inline-flex items-center justify-center gap-3 flex-wrap">
              <img
                src={archesMotif}
                alt=""
                aria-hidden="true"
                className="hidden sm:inline-block w-11 h-auto"
              />
              <span>
                Builder Jam <span className="text-link">Gallery</span>
              </span>
            </span>
          </h1>

          <p className="text-sm sm:text-xl font-medium text-ink/85 max-w-2xl mx-auto leading-relaxed">
            Eleven communities at Obafemi Awolowo University shipping real software with Google
            tools. Browse student builds, inspect repositories, and vote for your favourites.
          </p>

          {/* Primary Actions */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5 pt-2">
            <Link
              to="/gallery"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-ink hover:bg-ink-black text-white px-7 py-3.5 text-sm sm:text-base font-bold border-2 border-ink shadow-gdg-blue active:translate-x-[3px] active:translate-y-[3px] active:shadow-none transition-all"
            >
              <span>Explore Projects</span>
              <HugeiconsIcon icon={ArrowUpRight01Icon} size={18} strokeWidth={2.5} />
            </Link>

            <Link
              to="/submit"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-gdg-green hover:bg-gdg-green-hover text-white px-7 py-3.5 text-sm sm:text-base font-bold border-2 border-ink shadow-gdg active:translate-x-[3px] active:translate-y-[3px] active:shadow-none transition-all"
            >
              <HugeiconsIcon icon={Add01Icon} size={18} strokeWidth={2.5} />
              <span>Submit Build</span>
            </Link>

            <Link
              to="/leaderboard"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-white hover:bg-pastel-blue text-ink px-7 py-3.5 text-sm sm:text-base font-bold border-2 border-ink shadow-gdg active:translate-x-[3px] active:translate-y-[3px] active:shadow-none transition-all"
            >
              <span>Leaderboards</span>
            </Link>
          </div>

          {/* Crisp Community Quick-Jump Pills */}
          <div className="pt-6 max-w-4xl mx-auto flex flex-wrap items-center justify-center gap-2">
            {COMMUNITY_PILLS.map((pill) => {
              const theme = COMMUNITY_THEMES[pill.name];
              return (
                <button
                  key={pill.name}
                  type="button"
                  onClick={() => navigate(`/gallery?community=${encodeURIComponent(pill.name)}`)}
                  className="inline-flex items-center gap-2 bg-white hover:bg-pastel-blue text-ink px-3.5 py-1.5 text-xs sm:text-sm font-bold border-2 border-ink shadow-gdg-sm active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all cursor-pointer whitespace-nowrap"
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full border border-ink shrink-0"
                    style={{ backgroundColor: theme.color }}
                  />
                  <span>{pill.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Google Tools Strip with Real Official Logos */}
      <section className="bg-white border-b-2 border-ink py-14 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <p className="font-mono text-xs font-bold uppercase tracking-wider text-link">
                Google Developer Technologies
              </p>
              <h2 className="text-2xl sm:text-4xl font-bold text-ink tracking-tight mt-1">
                Built with real Google tools
              </h2>
            </div>
            <img
              src={globeMotif}
              alt=""
              aria-hidden="true"
              className="hidden sm:block w-10 h-10 opacity-85"
            />
          </div>

          <div className="flex flex-wrap gap-2.5 sm:gap-3">
            {Object.entries(TOOL_THEMES).map(([name, theme]) => (
              <div
                key={name}
                className="inline-flex items-center gap-2.5 bg-white text-ink px-3.5 sm:px-4 py-2 border-2 border-ink shadow-gdg-sm text-xs sm:text-sm font-bold whitespace-nowrap"
              >
                <GoogleToolLogo tool={name} className="w-4 h-4 sm:w-5 sm:h-5" />
                <span>{theme.label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 11 Official GDG on Campus OAU Tracks on Pastel Blue */}
      <section className="bg-pastel-blue border-b-2 border-ink py-16 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-10 space-y-2">
            <div className="inline-flex items-center gap-1.5 bg-white border-2 border-ink shadow-gdg-sm px-3 py-1 font-mono text-xs font-bold uppercase tracking-wider text-ink">
              <HugeiconsIcon icon={UserGroupIcon} size={14} strokeWidth={2.25} />
              <span>11 Community Tracks</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-bold text-ink tracking-tight">
              Explore by community track
            </h2>
            <p className="text-sm sm:text-base text-ink/80 font-medium">
              See what each track is building, inspect repositories, or join a community on campus.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {communities.map((comm) => {
              const theme = COMMUNITY_THEMES[comm.name] || COMMUNITY_THEMES['Web Development'];
              const count = projects.filter((p) => p.community === comm.name).length;

              return (
                <div
                  key={comm.name}
                  className="bg-white border-2 border-ink shadow-gdg p-6 flex flex-col justify-between transition-transform duration-150 hover:-translate-y-1"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-3.5">
                      <span className="inline-flex items-center gap-2 bg-chip border-2 border-ink px-3 py-1 text-xs font-bold text-ink">
                        <span
                          className="w-2.5 h-2.5 rounded-full border border-ink shrink-0"
                          style={{ backgroundColor: theme.color }}
                        />
                        <span>{comm.name}</span>
                      </span>
                      <span className="font-mono text-xs font-bold text-ink bg-pastel-yellow border-2 border-ink px-2.5 py-0.5 shrink-0 whitespace-nowrap">
                        {count} {count === 1 ? 'build' : 'builds'}
                      </span>
                    </div>

                    <p className="text-sm text-ink-muted leading-relaxed font-medium mb-6">
                      {comm.description}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-4 border-t-2 border-ink/10 text-xs sm:text-sm font-bold">
                    {comm.joinUrl ? (
                      <a
                        href={comm.joinUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-ink-muted hover:text-ink transition-colors whitespace-nowrap"
                      >
                        <span>Join track</span>
                        <HugeiconsIcon icon={LinkSquare02Icon} size={14} strokeWidth={2.25} />
                      </a>
                    ) : (
                      <span />
                    )}

                    <button
                      type="button"
                      onClick={() => navigate(`/gallery?community=${encodeURIComponent(comm.name)}`)}
                      className="inline-flex items-center gap-1 text-link hover:underline cursor-pointer whitespace-nowrap"
                    >
                      <span>View builds</span>
                      <HugeiconsIcon icon={ArrowUpRight01Icon} size={15} strokeWidth={2.5} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Clean Closing CTA Banner */}
      <section className="bg-white py-14 sm:py-20">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-ink text-white border-2 border-ink shadow-gdg-yellow p-7 sm:p-12 text-center space-y-5">
            <div className="inline-flex items-center gap-2 bg-gdg-yellow text-ink px-3.5 py-1 border-2 border-ink font-mono text-xs font-bold uppercase tracking-wider">
              <HugeiconsIcon icon={Rocket01Icon} size={15} strokeWidth={2.25} />
              <span>Builder Jam Cup</span>
            </div>

            <h2 className="text-2xl sm:text-4xl font-bold tracking-tight">
              Ready to submit your build?
            </h2>

            <p className="text-sm sm:text-base text-white/80 max-w-xl mx-auto leading-relaxed font-medium">
              Add your GitHub repository, live demo link, and project screenshot so the OAU
              community can try what you built.
            </p>

            <div className="pt-2 flex flex-col sm:flex-row justify-center gap-3.5">
              <Link
                to="/submit"
                className="inline-flex items-center justify-center gap-2 bg-gdg-green hover:bg-gdg-green-hover text-white font-bold px-7 py-3.5 text-sm sm:text-base border-2 border-white transition-colors"
              >
                <HugeiconsIcon icon={Add01Icon} size={18} strokeWidth={2.5} />
                <span>Submit Project</span>
              </Link>
              <Link
                to="/leaderboard"
                className="inline-flex items-center justify-center gap-2 bg-gdg-yellow hover:bg-gdg-yellow-hover text-ink font-bold px-7 py-3.5 text-sm sm:text-base border-2 border-white transition-colors"
              >
                <span>View Standings</span>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
