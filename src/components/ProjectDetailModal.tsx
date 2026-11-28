import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  Cancel01Icon,
  LinkSquare02Icon,
  Share08Icon,
  SquareLock02Icon,
  ThumbsUpIcon,
  Tick01Icon,
  UserIcon,
} from '@hugeicons/core-free-icons';
import type { Project } from '../types';
import { useApp } from '../context/AppContext';
import { GithubIcon } from './GithubIcon';
import { getVotesCountForProject } from '../services/appState';
import { COMMUNITY_THEMES } from '../utils/theme';
import { GoogleToolLogo } from './GoogleToolLogo';

interface ProjectDetailModalProps {
  project: Project | null;
  onClose: () => void;
}

export const ProjectDetailModal: React.FC<ProjectDetailModalProps> = ({ project, onClose }) => {
  const { user, isAdmin, votes, votingClosed, castVote } = useApp();
  const [copied, setCopied] = useState(false);

  if (!project) return null;

  const totalVotes = getVotesCountForProject(project.id, votes);
  const hasVoted = Boolean(
    user &&
      votes.some(
        (v) =>
          v.projectId === project.id &&
          (v.voterUid === user.uid || v.voterEmail.toLowerCase() === user.email.toLowerCase()),
      ),
  );
  const isOwn = Boolean(
    user &&
      (project.submitterUid === user.uid ||
        project.submitterEmail.toLowerCase() === user.email.toLowerCase()),
  );

  const theme = COMMUNITY_THEMES[project.community] || COMMUNITY_THEMES['Web Development'];

  const handleVote = () => {
    castVote(project.id);
  };

  const handleShare = () => {
    navigator.clipboard
      .writeText(`${window.location.origin}/gallery?project=${project.id}`)
      .then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      });
  };

  return (
    <AnimatePresence>
      <div
        className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-ink/70"
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 16 }}
          transition={{ duration: 0.18 }}
          onClick={(e) => e.stopPropagation()}
          className="bg-white w-full sm:max-w-2xl max-h-[92vh] overflow-y-auto border-2 border-ink shadow-gdg-lg"
        >
          {/* Header image */}
          <div className="relative aspect-video overflow-hidden bg-surface border-b-2 border-ink">
            <img
              src={project.screenshotUrl}
              alt={project.title}
              className="w-full h-full object-cover"
              onError={(e) => {
                (e.target as HTMLImageElement).src =
                  'https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=1200&q=80';
              }}
            />
            <button
              type="button"
              onClick={onClose}
              aria-label="Close project details"
              className="absolute top-3 right-3 w-9 h-9 inline-flex items-center justify-center bg-white hover:bg-pastel-yellow text-ink border-2 border-ink shadow-gdg-sm transition-colors cursor-pointer"
            >
              <HugeiconsIcon icon={Cancel01Icon} size={18} strokeWidth={2.5} />
            </button>
          </div>

          {/* Modal details */}
          <div className="p-6 sm:p-8 space-y-6">
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-3">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold bg-chip text-ink px-3 py-1 border-2 border-ink">
                  <span
                    className="w-2 h-2 rounded-full border border-ink"
                    style={{ backgroundColor: theme.color }}
                  />
                  <span>{project.community}</span>
                </span>

                {project.demoUrl && (
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold bg-pastel-green text-ink border-2 border-ink px-3 py-1">
                    <span className="w-2 h-2 rounded-full bg-gdg-green border border-ink" />
                    <span>Live Demo</span>
                  </span>
                )}
              </div>

              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-ink">
                {project.title}
              </h2>

              <div className="flex flex-wrap items-center gap-4 mt-2 text-xs text-ink-muted font-bold">
                <span className="inline-flex items-center gap-1.5">
                  <HugeiconsIcon icon={UserIcon} size={14} strokeWidth={2.25} />
                  <span>{project.builderName}</span>
                </span>
                <span>
                  {new Date(project.createdAt).toLocaleDateString('en-NG', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })}
                </span>
              </div>
            </div>

            {/* Voting & Share */}
            <div className="flex flex-wrap items-center gap-3 pb-6 border-b-2 border-ink/10">
              <button
                type="button"
                onClick={handleVote}
                disabled={isOwn || hasVoted || (votingClosed && !isAdmin)}
                className={`inline-flex items-center gap-2 px-5 py-2.5 text-xs sm:text-sm font-bold border-2 border-ink transition-all cursor-pointer ${
                  hasVoted
                    ? 'bg-pastel-green text-ink'
                    : isOwn || (votingClosed && !isAdmin)
                    ? 'bg-surface text-ink-muted cursor-not-allowed opacity-60'
                    : 'bg-gdg-green hover:bg-gdg-green-hover text-white shadow-gdg-sm active:translate-x-[2px] active:translate-y-[2px] active:shadow-none'
                }`}
              >
                {hasVoted ? (
                  <>
                    <HugeiconsIcon icon={Tick01Icon} size={16} strokeWidth={2.5} />
                    <span>You Voted for This Project</span>
                  </>
                ) : votingClosed && !isAdmin ? (
                  <>
                    <HugeiconsIcon icon={SquareLock02Icon} size={16} strokeWidth={2.25} />
                    <span>Voting is Closed</span>
                  </>
                ) : (
                  <>
                    <HugeiconsIcon icon={ThumbsUpIcon} size={16} strokeWidth={2.25} />
                    <span>Vote for This Project</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleShare}
                className="inline-flex items-center gap-1.5 bg-white hover:bg-pastel-yellow border-2 border-ink text-ink px-4 py-2.5 text-xs sm:text-sm font-bold shadow-gdg-sm active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all cursor-pointer"
              >
                <HugeiconsIcon icon={Share08Icon} size={15} strokeWidth={2.25} />
                <span>{copied ? 'Link Copied' : 'Share'}</span>
              </button>

              {(isAdmin || votingClosed) && (
                <div className="ml-auto font-mono text-xs font-bold text-ink bg-pastel-yellow border-2 border-ink px-3 py-1.5">
                  {totalVotes} votes
                </div>
              )}
            </div>

            {/* Description */}
            <div>
              <h4 className="font-mono text-xs font-bold uppercase tracking-wider text-ink-muted mb-2">
                About the Project
              </h4>
              <p className="text-ink text-sm sm:text-base leading-relaxed whitespace-pre-wrap">
                {project.description}
              </p>
            </div>

            {/* Links */}
            <div>
              <h4 className="font-mono text-xs font-bold uppercase tracking-wider text-ink-muted mb-2.5">
                Project Links
              </h4>
              <div className="flex flex-wrap gap-3">
                <a
                  href={project.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 bg-ink hover:bg-ink-black text-white text-xs sm:text-sm font-bold px-5 py-2.5 border-2 border-ink shadow-gdg-sm transition-all"
                >
                  <GithubIcon className="w-4 h-4" />
                  <span>View Repository</span>
                  <HugeiconsIcon icon={LinkSquare02Icon} size={14} strokeWidth={2.25} />
                </a>

                {project.demoUrl && (
                  <a
                    href={project.demoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 bg-gdg-blue hover:bg-gdg-blue-hover text-white text-xs sm:text-sm font-bold px-5 py-2.5 border-2 border-ink shadow-gdg-sm transition-all"
                  >
                    <span>Open Live Demo</span>
                    <HugeiconsIcon icon={LinkSquare02Icon} size={14} strokeWidth={2.25} />
                  </a>
                )}
              </div>
            </div>

            {/* Google Tools with real logos */}
            <div>
              <h4 className="font-mono text-xs font-bold uppercase tracking-wider text-ink-muted mb-2.5">
                Google Tools Used
              </h4>
              <div className="flex flex-wrap gap-2">
                {project.googleTools.map((tool) => (
                  <span
                    key={tool}
                    className="inline-flex items-center gap-2 text-xs font-bold bg-white text-ink px-3 py-1.5 border-2 border-ink whitespace-nowrap"
                  >
                    <GoogleToolLogo tool={tool} className="w-4 h-4" />
                    <span>{tool}</span>
                  </span>
                ))}
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
