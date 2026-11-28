import React, { useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  Calendar03Icon,
  CheckmarkCircle02Icon,
  Delete02Icon,
  Download04Icon,
  Shield01Icon,
  SquareLock02Icon,
  SquareUnlock02Icon,
  UserGroupIcon,
} from '@hugeicons/core-free-icons';
import { useApp } from '../context/AppContext';
import { exportSubmissionsToCSV } from '../services/appState';
import type { CommunityName, Project } from '../types';
import { GithubIcon } from '../components/GithubIcon';
import { ConfirmModal } from '../components/ConfirmModal';
import { COMMUNITY_THEMES } from '../utils/theme';

export const AdminPage: React.FC = () => {
  const {
    user,
    isAdmin,
    projects,
    communities,
    votingClosed,
    toggleVotingClosed,
    removeProject,
    updateCommunity,
    showToast,
  } = useApp();

  const [communityInputs, setCommunityInputs] = useState<
    Record<string, { date: string; attendees: number }>
  >(() => {
    const map: Record<string, { date: string; attendees: number }> = {};
    communities.forEach((c) => {
      map[c.name] = { date: c.eventDate || '', attendees: c.attendeesCount || 0 };
    });
    return map;
  });

  const [savedCommunity, setSavedCommunity] = useState<string | null>(null);
  const [deleteConfirmProject, setDeleteConfirmProject] = useState<Project | null>(null);
  const [showVotingConfirm, setShowVotingConfirm] = useState(false);

  if (!isAdmin) {
    return (
      <div className="min-h-[70vh] bg-surface flex items-center justify-center px-4">
        <div className="w-full max-w-md bg-white border-2 border-ink shadow-gdg-red p-8 sm:p-10 text-center space-y-4">
          <div className="w-14 h-14 bg-pastel-pink border-2 border-ink flex items-center justify-center mx-auto text-gdg-red">
            <HugeiconsIcon icon={Shield01Icon} size={28} strokeWidth={2.25} />
          </div>
          <div className="space-y-1">
            <h2 className="text-2xl font-bold text-ink tracking-tight">Admin Access Only</h2>
            <p className="text-sm text-ink-muted leading-relaxed font-medium">
              This console is restricted to authorised organisers.
              {user && (
                <span className="block font-mono text-xs text-ink mt-2 font-bold">
                  Signed in as: {user.email}
                </span>
              )}
            </p>
          </div>
        </div>
      </div>
    );
  }

  const handleCommunitySave = (name: CommunityName) => {
    const input = communityInputs[name];
    if (input) {
      updateCommunity(name, input.date || undefined, Number(input.attendees) || undefined);
      setSavedCommunity(name);
      setTimeout(() => setSavedCommunity(null), 2500);
    }
  };

  return (
    <div className="bg-surface min-h-screen py-10 sm:py-14">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b-2 border-ink pb-7">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-pastel-pink border-2 border-ink text-ink font-mono text-xs font-bold uppercase tracking-wider mb-2">
              <HugeiconsIcon icon={Shield01Icon} size={14} strokeWidth={2.25} className="text-gdg-red" />
              <span>Organiser Console</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold text-ink tracking-tight">
              Admin Dashboard
            </h1>
            <p className="text-xs sm:text-sm text-ink-muted mt-1">
              Signed in as <span className="font-bold text-ink">{user?.email}</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => exportSubmissionsToCSV(projects)}
              className="inline-flex items-center gap-2 bg-gdg-blue hover:bg-gdg-blue-hover text-white px-5 py-2.5 text-xs sm:text-sm font-bold border-2 border-ink shadow-gdg-sm active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all cursor-pointer"
            >
              <HugeiconsIcon icon={Download04Icon} size={16} strokeWidth={2.5} />
              <span>Export CSV</span>
            </button>

            <button
              type="button"
              onClick={() => setShowVotingConfirm(true)}
              className={`inline-flex items-center gap-2 px-5 py-2.5 text-xs sm:text-sm font-bold border-2 border-ink shadow-gdg-sm active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all cursor-pointer ${
                votingClosed
                  ? 'bg-gdg-green hover:bg-gdg-green-hover text-white'
                  : 'bg-gdg-red hover:bg-gdg-red-hover text-white'
              }`}
            >
              {votingClosed ? (
                <>
                  <HugeiconsIcon icon={SquareUnlock02Icon} size={16} strokeWidth={2.5} />
                  <span>Re-open Public Voting</span>
                </>
              ) : (
                <>
                  <HugeiconsIcon icon={SquareLock02Icon} size={16} strokeWidth={2.5} />
                  <span>Close Voting</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Submissions Table */}
        <section className="bg-white border-2 border-ink shadow-gdg p-6 sm:p-8 space-y-6">
          <div>
            <h2 className="text-xl font-bold text-ink">Manage Submissions ({projects.length})</h2>
            <p className="text-xs text-ink-muted mt-0.5">
              Review submissions or remove invalid entries from the gallery and leaderboard.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-ink-muted">
              <thead className="bg-surface border-y-2 border-ink font-mono text-xs uppercase font-bold text-ink">
                <tr>
                  <th className="px-4 py-3">Project</th>
                  <th className="px-4 py-3">Builder</th>
                  <th className="px-4 py-3">Community Track</th>
                  <th className="px-4 py-3">Google Tools</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y-2 divide-ink/10 font-medium">
                {projects.map((p) => {
                  const theme = COMMUNITY_THEMES[p.community] || COMMUNITY_THEMES['Web Development'];
                  return (
                    <tr key={p.id} className="hover:bg-surface/60 transition-colors">
                      <td className="px-4 py-3">
                        <p className="font-bold text-ink">{p.title}</p>
                        <a
                          href={p.githubUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs text-ink-muted hover:text-link flex items-center gap-1 mt-0.5 font-mono"
                        >
                          <GithubIcon className="w-3.5 h-3.5" />
                          <span className="truncate max-w-xs">{p.githubUrl}</span>
                        </a>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <p className="text-ink font-bold">{p.builderName}</p>
                        <p className="text-xs text-ink-muted">{p.submitterEmail}</p>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5 text-xs px-2.5 py-0.5 bg-chip border border-ink font-bold text-ink">
                          <span
                            className="w-2 h-2 rounded-full border border-ink"
                            style={{ backgroundColor: theme.color }}
                          />
                          <span>{p.community}</span>
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1">
                          {p.googleTools.slice(0, 2).map((t) => (
                            <span
                              key={t}
                              className="text-[11px] px-2 py-0.5 bg-surface border border-ink font-bold text-ink"
                            >
                              {t}
                            </span>
                          ))}
                          {p.googleTools.length > 2 && (
                            <span className="text-[11px] text-ink-muted font-bold self-center">
                              +{p.googleTools.length - 2}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setDeleteConfirmProject(p)}
                          className="text-gdg-red hover:bg-pastel-pink p-2 border-2 border-transparent hover:border-ink transition-colors cursor-pointer"
                          title="Remove submission"
                          aria-label="Remove submission"
                        >
                          <HugeiconsIcon icon={Delete02Icon} size={16} strokeWidth={2.25} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* Community Track Settings */}
        <section className="bg-white border-2 border-ink shadow-gdg p-6 sm:p-8 space-y-6">
          <div>
            <h2 className="text-xl font-bold text-ink">
              Community Track Event Dates &amp; Attendees
            </h2>
            <p className="text-xs text-ink-muted mt-0.5">
              Enter event dates and attendance counts to activate track scores.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {communities.map((comm) => {
              const current = communityInputs[comm.name] || { date: '', attendees: 0 };
              const theme = COMMUNITY_THEMES[comm.name] || COMMUNITY_THEMES['Web Development'];
              return (
                <div
                  key={comm.name}
                  className="bg-surface border-2 border-ink shadow-gdg-sm p-5 space-y-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold bg-white border border-ink px-2.5 py-1 text-ink">
                      <span
                        className="w-2 h-2 rounded-full border border-ink"
                        style={{ backgroundColor: theme.color }}
                      />
                      <span>{comm.name}</span>
                    </span>
                    {savedCommunity === comm.name && (
                      <span className="text-xs text-gdg-green-hover font-bold inline-flex items-center gap-1">
                        <HugeiconsIcon icon={CheckmarkCircle02Icon} size={14} strokeWidth={2.5} />
                        <span>Saved</span>
                      </span>
                    )}
                  </div>

                  <div className="space-y-3">
                    <div>
                      <label className="font-mono text-[11px] font-bold uppercase tracking-wider text-ink-muted mb-1 flex items-center gap-1.5">
                        <HugeiconsIcon icon={Calendar03Icon} size={13} strokeWidth={2.25} className="text-link" />
                        <span>Event Date</span>
                      </label>
                      <input
                        type="date"
                        value={current.date}
                        onChange={(e) =>
                          setCommunityInputs({
                            ...communityInputs,
                            [comm.name]: { ...current, date: e.target.value },
                          })
                        }
                        className="w-full px-3 py-2 text-xs bg-white border-2 border-ink font-medium text-ink focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="font-mono text-[11px] font-bold uppercase tracking-wider text-ink-muted mb-1 flex items-center gap-1.5">
                        <HugeiconsIcon icon={UserGroupIcon} size={13} strokeWidth={2.25} className="text-gdg-green-hover" />
                        <span>Attendee Count</span>
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={current.attendees}
                        onChange={(e) =>
                          setCommunityInputs({
                            ...communityInputs,
                            [comm.name]: { ...current, attendees: parseInt(e.target.value, 10) || 0 },
                          })
                        }
                        placeholder="e.g. 100"
                        className="w-full px-3 py-2 text-xs bg-white border-2 border-ink font-medium text-ink focus:outline-none"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() => handleCommunitySave(comm.name)}
                      className="w-full py-2.5 bg-gdg-green hover:bg-gdg-green-hover text-white text-xs font-bold border-2 border-ink shadow-gdg-sm active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all cursor-pointer"
                    >
                      Save Track Settings
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      <ConfirmModal
        isOpen={Boolean(deleteConfirmProject)}
        title="Delete Project Submission"
        message={
          deleteConfirmProject
            ? `Are you sure you want to permanently delete "${deleteConfirmProject.title}" by ${deleteConfirmProject.builderName}? This will remove it from the gallery and recalculate leaderboard rankings.`
            : ''
        }
        confirmLabel="Delete Project"
        cancelLabel="Cancel"
        variant="danger"
        icon="delete"
        onConfirm={() => {
          if (deleteConfirmProject) {
            removeProject(deleteConfirmProject.id);
            showToast(`Deleted "${deleteConfirmProject.title}".`, 'info');
            setDeleteConfirmProject(null);
          }
        }}
        onCancel={() => setDeleteConfirmProject(null)}
      />

      <ConfirmModal
        isOpen={showVotingConfirm}
        title={votingClosed ? 'Re-open Public Voting' : 'Pause Live Voting'}
        message={
          votingClosed
            ? 'Are you sure you want to re-open public voting? Attendees will immediately be able to cast votes for projects across all tracks.'
            : 'Are you sure you want to pause public voting? Attendees will not be able to cast new votes until you re-open it.'
        }
        confirmLabel={votingClosed ? 'Re-open Voting' : 'Pause Voting'}
        cancelLabel="Cancel"
        variant={votingClosed ? 'primary' : 'warning'}
        icon="warning"
        onConfirm={() => {
          const nextState = !votingClosed;
          toggleVotingClosed(nextState);
          showToast(
            nextState ? 'Public voting has been paused.' : 'Public voting is now live!',
            nextState ? 'warning' : 'success',
          );
          setShowVotingConfirm(false);
        }}
        onCancel={() => setShowVotingConfirm(false)}
      />
    </div>
  );
};
