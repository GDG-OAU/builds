import React from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  LinkSquare02Icon,
  SquareLock02Icon,
  ThumbsUpIcon,
  Tick01Icon,
} from '@hugeicons/core-free-icons';
import type { Project } from '../types';
import { useApp } from '../context/AppContext';
import { getVotesCountForProject } from '../services/appState';
import { COMMUNITY_THEMES } from '../utils/theme';
import { GithubIcon } from './GithubIcon';
import { GoogleToolLogo } from './GoogleToolLogo';

interface ProjectCardProps {
  project: Project;
  onOpenDetails: (project: Project) => void;
}

export const ProjectCard: React.FC<ProjectCardProps> = ({ project, onOpenDetails }) => {
  const { user, isAdmin, votes, votingClosed, castVote } = useApp();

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

  const handleVote = (e: React.MouseEvent) => {
    e.stopPropagation();
    castVote(project.id);
  };

  return (
    <article
      onClick={() => onOpenDetails(project)}
      className="group bg-white border-2 border-ink shadow-gdg-sm hover:shadow-gdg hover:-translate-y-0.5 cursor-pointer flex flex-col h-full overflow-hidden transition-all duration-150"
    >
      {/* Thumbnail Frame */}
      <div className="relative aspect-[16/10] overflow-hidden bg-surface border-b-2 border-ink">
        <img
          src={project.screenshotUrl}
          alt={project.title}
          loading="lazy"
          className="w-full h-full object-cover"
          onError={(e) => {
            (e.target as HTMLImageElement).src =
              'https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=1200&q=80';
          }}
        />

        {project.demoUrl && (
          <div className="absolute top-2.5 right-2.5">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold bg-pastel-green text-ink px-2.5 py-1 border-2 border-ink shadow-gdg-sm">
              <span className="w-2 h-2 rounded-full bg-gdg-green border border-ink" />
              <span>LIVE DEMO</span>
              <HugeiconsIcon icon={LinkSquare02Icon} size={12} strokeWidth={2.5} />
            </span>
          </div>
        )}
      </div>

      {/* Card Body */}
      <div className="flex flex-col flex-1 p-5">
        <div className="flex items-center justify-between gap-2 mb-3">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold bg-chip text-ink px-2.5 py-0.5 border-2 border-ink">
            <span
              className="w-2 h-2 rounded-full border border-ink shrink-0"
              style={{ backgroundColor: theme.color }}
            />
            <span className="truncate max-w-[190px]">{project.community}</span>
          </span>

          {project.githubUrl && (
            <a
              href={project.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="text-ink-muted hover:text-ink p-1 border-2 border-transparent hover:border-ink hover:bg-pastel-yellow transition-colors"
              title="View GitHub Repository"
              aria-label="View GitHub Repository"
            >
              <GithubIcon className="w-4 h-4" />
            </a>
          )}
        </div>

        <h3 className="font-bold text-lg text-ink group-hover:text-link transition-colors line-clamp-1 mb-1.5">
          {project.title}
        </h3>

        <p className="text-ink-muted text-sm line-clamp-2 leading-relaxed mb-4 flex-1">
          {project.description}
        </p>

        {/* Google Tool Chips with real logos */}
        <div className="flex flex-wrap gap-1.5 mb-5">
          {project.googleTools.slice(0, 3).map((tool) => (
            <span
              key={tool}
              className="inline-flex items-center gap-1.5 text-[11px] font-bold bg-white text-ink px-2.5 py-1 border border-ink whitespace-nowrap"
            >
              <GoogleToolLogo tool={tool} className="w-3.5 h-3.5" />
              <span>{tool}</span>
            </span>
          ))}
          {project.googleTools.length > 3 && (
            <span className="text-[11px] font-bold text-ink-muted self-center px-1">
              +{project.googleTools.length - 3} more
            </span>
          )}
        </div>

        {/* Footer: Builder + Vote */}
        <div className="flex items-center justify-between pt-3.5 border-t-2 border-ink/10 mt-auto gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div
              className="w-7 h-7 rounded-full text-white font-bold text-xs flex items-center justify-center shrink-0 border-2 border-ink"
              style={{ backgroundColor: theme.color }}
            >
              {project.builderName.charAt(0).toUpperCase()}
            </div>
            <span className="text-xs font-bold text-ink truncate">{project.builderName}</span>
          </div>

          <button
            type="button"
            onClick={handleVote}
            disabled={isOwn || hasVoted || (votingClosed && !isAdmin)}
            title={
              hasVoted
                ? 'You already voted for this project'
                : isOwn
                ? 'You cannot vote for your own project'
                : votingClosed
                ? 'Voting is closed'
                : 'Vote for this build'
            }
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold border-2 border-ink transition-all cursor-pointer ${
              hasVoted
                ? 'bg-gdg-green text-white'
                : isOwn || (votingClosed && !isAdmin)
                ? 'bg-surface text-ink-muted cursor-not-allowed opacity-60'
                : 'bg-pastel-yellow hover:bg-gdg-yellow text-ink shadow-gdg-sm active:translate-x-[2px] active:translate-y-[2px] active:shadow-none'
            }`}
          >
            {hasVoted ? (
              <HugeiconsIcon icon={Tick01Icon} size={14} strokeWidth={2.5} />
            ) : votingClosed && !isAdmin ? (
              <HugeiconsIcon icon={SquareLock02Icon} size={14} strokeWidth={2.25} />
            ) : (
              <HugeiconsIcon icon={ThumbsUpIcon} size={14} strokeWidth={2.25} />
            )}
            <span>
              {hasVoted
                ? 'Voted'
                : votingClosed && !isAdmin
                ? 'Closed'
                : isOwn
                ? 'Yours'
                : 'Vote'}
            </span>
            {(isAdmin || votingClosed) && (
              <span className="font-mono text-[11px] pl-1 border-l border-current/30">
                {totalVotes}
              </span>
            )}
          </button>
        </div>
      </div>
    </article>
  );
};
