import React, { useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  Award01Icon,
  ChampionIcon,
  CheckmarkCircle02Icon,
  InformationCircleIcon,
  SquareLock02Icon,
  UserGroupIcon,
} from '@hugeicons/core-free-icons';
import { useApp } from '../context/AppContext';
import { calculateIndividualScores, calculateCommunityScores } from '../services/appState';
import { LEADERBOARD_CONFIG } from '../config/leaderboard.config';
import { COMMUNITY_THEMES } from '../utils/theme';

export const LeaderboardPage: React.FC = () => {
  const { projects, votes, communities, votingClosed, isAdmin } = useApp();
  const [tab, setTab] = useState<'individual' | 'community'>('individual');

  const individual = calculateIndividualScores(projects, votes);
  const community = calculateCommunityScores(communities, projects);

  return (
    <div className="bg-surface min-h-screen py-8 sm:py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-8 pb-6 border-b-2 border-ink">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-pastel-yellow border-2 border-ink shadow-gdg-sm text-ink font-mono text-xs font-bold uppercase tracking-wider mb-3">
              <HugeiconsIcon icon={ChampionIcon} size={15} strokeWidth={2.25} />
              <span>GDG on Campus OAU Cup</span>
            </div>
            <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-ink">
              Live Standings
            </h1>
            <p className="text-ink-muted text-sm sm:text-base mt-1 font-medium">
              Real-time rankings based on project completeness, submissions, and community votes.
            </p>
          </div>

          {/* Tab Selector */}
          <div className="inline-flex items-center bg-white border-2 border-ink shadow-gdg-sm p-1 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setTab('individual')}
              className={`inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                tab === 'individual'
                  ? 'bg-ink text-white'
                  : 'text-ink hover:bg-pastel-yellow'
              }`}
            >
              <HugeiconsIcon icon={Award01Icon} size={16} strokeWidth={2.25} />
              <span>Builders Cup</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('community')}
              className={`inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                tab === 'community'
                  ? 'bg-gdg-blue text-white'
                  : 'text-ink hover:bg-pastel-blue'
              }`}
            >
              <HugeiconsIcon icon={UserGroupIcon} size={16} strokeWidth={2.25} />
              <span>Community Tracks</span>
            </button>
          </div>
        </div>

        {/* Formula Explainer Banner */}
        <div className="bg-white border-2 border-ink shadow-gdg-sm p-4 sm:p-5 mb-8 flex items-start gap-3 text-xs sm:text-sm text-ink-muted leading-relaxed">
          <HugeiconsIcon
            icon={InformationCircleIcon}
            size={18}
            strokeWidth={2.25}
            className="text-link shrink-0 mt-0.5"
          />
          <div className="flex-1 space-y-1">
            {tab === 'individual' ? (
              <p>
                <strong className="text-ink">Scoring Formula:</strong>{' '}
                <span className="font-bold text-ink">
                  {LEADERBOARD_CONFIG.individual.completenessWeight * 100}% completeness
                </span>{' '}
                (demo link, 2+ Google tools, description) +{' '}
                <span className="font-bold text-ink">
                  {LEADERBOARD_CONFIG.individual.projectCountWeight * 100}% builds
                </span>{' '}
                (capped at {LEADERBOARD_CONFIG.individual.projectCap}) +{' '}
                <span className="font-bold text-ink">
                  {LEADERBOARD_CONFIG.individual.communityVotesWeight * 100}% community votes
                </span>{' '}
                (capped at {LEADERBOARD_CONFIG.individual.voteCap}).
              </p>
            ) : (
              <p>
                <strong className="text-ink">Track Cup Formula:</strong>{' '}
                <span className="font-bold text-ink">
                  {LEADERBOARD_CONFIG.community.submissionRateWeight * 100}% submission rate
                </span>{' '}
                (submissions divided by attendees within {LEADERBOARD_CONFIG.community.windowDays}{' '}
                days) +{' '}
                <span className="font-bold text-ink">
                  {LEADERBOARD_CONFIG.community.repeatBuildersWeight * 100}% repeat builders
                </span>
                .
              </p>
            )}
            {!votingClosed && !isAdmin && tab === 'individual' && (
              <p className="inline-flex items-center gap-1.5 text-xs text-ink font-semibold pt-1">
                <HugeiconsIcon icon={SquareLock02Icon} size={14} strokeWidth={2.25} />
                <span>
                  Public vote counts stay hidden during live voting and unlock when voting closes.
                </span>
              </p>
            )}
          </div>
        </div>

        {/* Top 3 Builders Podium */}
        {tab === 'individual' && individual.length >= 3 && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
            {individual.slice(0, 3).map((item, idx) => {
              const theme =
                COMMUNITY_THEMES[item.projects[0]?.community as keyof typeof COMMUNITY_THEMES] ||
                COMMUNITY_THEMES['Web Development'];
              const rankBg = [
                'bg-gdg-yellow text-ink',
                'bg-pastel-blue text-ink',
                'bg-pastel-pink text-ink',
              ];
              const shadowClass = ['shadow-gdg-yellow', 'shadow-gdg-blue', 'shadow-gdg-red'];

              return (
                <div
                  key={item.builderEmail}
                  className={`bg-white border-2 border-ink ${shadowClass[idx]} p-6 text-center`}
                >
                  <div className="flex items-center justify-between mb-3">
                    <span
                      className={`inline-flex items-center justify-center w-8 h-8 rounded-full border-2 border-ink text-xs font-bold ${rankBg[idx]}`}
                    >
                      {idx + 1}
                    </span>
                    <span className="font-mono text-xs font-bold text-ink-muted">
                      Rank #{idx + 1}
                    </span>
                  </div>

                  <h3 className="font-bold text-lg text-ink line-clamp-1 mb-1">
                    {item.builderName}
                  </h3>

                  <div className="inline-flex items-center gap-1.5 text-xs font-bold bg-chip text-ink border-2 border-ink px-3 py-0.5 my-2">
                    <span
                      className="w-2 h-2 rounded-full border border-ink"
                      style={{ backgroundColor: theme.color }}
                    />
                    <span>{item.projects[0]?.community || 'Independent'}</span>
                  </div>

                  <div className="pt-4 border-t-2 border-ink/10 grid grid-cols-3 gap-2 text-center text-xs mt-3">
                    <div className="bg-surface border border-ink p-2.5">
                      <span className="block font-mono font-bold text-ink text-sm">
                        {item.projectsCount}
                      </span>
                      <span className="text-[10px] uppercase font-bold text-ink-muted">Builds</span>
                    </div>
                    <div className="bg-surface border border-ink p-2.5">
                      <span className="block font-mono font-bold text-ink text-sm">
                        {item.completenessScore.toFixed(0)}%
                      </span>
                      <span className="text-[10px] uppercase font-bold text-ink-muted">
                        Complete
                      </span>
                    </div>
                    <div className="bg-pastel-yellow border border-ink p-2.5">
                      <span className="block font-mono font-bold text-ink text-sm">
                        {item.compositeScore.toFixed(1)}
                      </span>
                      <span className="text-[10px] uppercase font-bold text-ink-muted">Pts</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Standings Tables */}
        {tab === 'individual' ? (
          <div className="bg-white border-2 border-ink shadow-gdg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-ink-muted">
                <thead className="bg-pastel-yellow border-b-2 border-ink font-mono text-[11px] uppercase font-bold text-ink">
                  <tr>
                    <th className="px-5 py-4 w-16 text-center">Rank</th>
                    <th className="px-5 py-4">Builder</th>
                    <th className="px-5 py-4 text-center">Builds</th>
                    <th className="px-5 py-4 text-center">Completeness</th>
                    {(votingClosed || isAdmin) && (
                      <th className="px-5 py-4 text-center">Votes</th>
                    )}
                    <th className="px-5 py-4 text-right">Score</th>
                  </tr>
                </thead>
                <tbody className="divide-y-2 divide-ink/10 font-medium">
                  {individual.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-6 py-14 text-center text-ink-muted">
                        <div className="w-12 h-12 bg-pastel-yellow border-2 border-ink flex items-center justify-center mx-auto mb-3 text-ink">
                          <HugeiconsIcon icon={ChampionIcon} size={22} strokeWidth={2.25} />
                        </div>
                        <p className="font-bold text-ink text-sm">No builder rankings yet</p>
                        <p className="text-xs text-ink-muted mt-1">
                          Standings update automatically as projects are submitted.
                        </p>
                      </td>
                    </tr>
                  ) : (
                    individual.map((item, idx) => {
                      const theme =
                        COMMUNITY_THEMES[
                          item.projects[0]?.community as keyof typeof COMMUNITY_THEMES
                        ] || COMMUNITY_THEMES['Web Development'];
                      return (
                        <tr key={item.builderEmail} className="hover:bg-surface/60 transition-colors">
                          <td className="px-5 py-4 text-center font-bold">
                            {idx < 3 ? (
                              <span
                                className={`inline-flex items-center justify-center w-7 h-7 rounded-full border-2 border-ink text-xs font-bold ${
                                  idx === 0
                                    ? 'bg-gdg-yellow text-ink'
                                    : idx === 1
                                    ? 'bg-pastel-blue text-ink'
                                    : 'bg-pastel-pink text-ink'
                                }`}
                              >
                                {idx + 1}
                              </span>
                            ) : (
                              <span className="text-ink-muted text-xs font-mono font-bold">
                                #{idx + 1}
                              </span>
                            )}
                          </td>
                          <td className="px-5 py-4">
                            <p className="font-bold text-ink">{item.builderName}</p>
                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold mt-0.5 text-ink-muted">
                              <span
                                className="w-2 h-2 rounded-full border border-ink"
                                style={{ backgroundColor: theme.color }}
                              />
                              <span>{item.projects[0]?.community || 'Independent'}</span>
                            </span>
                          </td>
                          <td className="px-5 py-4 text-center font-mono font-bold text-ink">
                            {item.projectsCount}
                          </td>
                          <td className="px-5 py-4 text-center">
                            <div className="inline-flex items-center gap-2">
                              <div className="w-16 h-2 bg-surface border border-ink overflow-hidden hidden sm:block">
                                <div
                                  className="h-full bg-gdg-green"
                                  style={{ width: `${Math.min(100, item.completenessScore)}%` }}
                                />
                              </div>
                              <span className="font-mono text-xs font-bold text-ink">
                                {item.completenessScore.toFixed(0)}%
                              </span>
                            </div>
                          </td>
                          {(votingClosed || isAdmin) && (
                            <td className="px-5 py-4 text-center font-mono text-xs font-bold text-ink">
                              {item.totalVotes}
                            </td>
                          )}
                          <td className="px-5 py-4 text-right">
                            <span className="font-mono text-base font-bold text-ink">
                              {item.compositeScore.toFixed(1)}
                            </span>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="bg-white border-2 border-ink shadow-gdg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-ink-muted">
                <thead className="bg-pastel-blue border-b-2 border-ink font-mono text-[11px] uppercase font-bold text-ink">
                  <tr>
                    <th className="px-5 py-4 w-16 text-center">Rank</th>
                    <th className="px-5 py-4">Community Track</th>
                    <th className="px-5 py-4 text-center">Event Status</th>
                    <th className="px-5 py-4 text-center">Total Builds</th>
                    <th className="px-5 py-4 text-center">Repeat Builders</th>
                    <th className="px-5 py-4 text-right">Track Score</th>
                  </tr>
                </thead>
                <tbody className="divide-y-2 divide-ink/10 font-medium">
                  {community.map((comm, idx) => {
                    const isComingSoon = !comm.isLiveOrCompleted;
                    const theme =
                      COMMUNITY_THEMES[comm.name] || COMMUNITY_THEMES['Web Development'];
                    return (
                      <tr key={comm.name} className="hover:bg-surface/60 transition-colors">
                        <td className="px-5 py-4 text-center font-bold">
                          {isComingSoon ? (
                            <span className="text-ink-muted text-xs font-mono">...</span>
                          ) : idx === 0 ? (
                            <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-gdg-yellow text-ink border-2 border-ink text-xs font-bold">
                              1
                            </span>
                          ) : (
                            <span className="text-ink-muted text-xs font-mono font-bold">
                              #{idx + 1}
                            </span>
                          )}
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-2">
                            <span
                              className="w-2.5 h-2.5 rounded-full border border-ink shrink-0"
                              style={{ backgroundColor: theme.color }}
                            />
                            <p className="font-bold text-ink">{comm.name}</p>
                          </div>
                        </td>
                        <td className="px-5 py-4 text-center">
                          {isComingSoon ? (
                            <span className="inline-flex items-center px-2.5 py-0.5 bg-surface border border-ink text-ink-muted text-xs font-bold">
                              Coming Soon
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-pastel-green border border-ink text-ink text-xs font-bold">
                              <HugeiconsIcon
                                icon={CheckmarkCircle02Icon}
                                size={14}
                                strokeWidth={2.25}
                                className="text-gdg-green-hover"
                              />
                              <span>Event Held</span>
                            </span>
                          )}
                        </td>
                        <td className="px-5 py-4 text-center font-mono font-bold text-ink">
                          {comm.submissionsCount}
                        </td>
                        <td className="px-5 py-4 text-center font-mono text-xs font-bold text-ink">
                          {(comm.repeatBuilderRate * 100).toFixed(0)}%
                        </td>
                        <td className="px-5 py-4 text-right">
                          {isComingSoon ? (
                            <span className="font-mono text-xs font-bold text-ink-muted uppercase">
                              Pending
                            </span>
                          ) : (
                            <span className="font-mono text-base font-bold text-ink">
                              {comm.compositeScore.toFixed(1)}
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
