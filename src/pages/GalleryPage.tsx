import React, { useState, useMemo, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  Add01Icon,
  Cancel01Icon,
  Rocket01Icon,
  Search01Icon,
} from '@hugeicons/core-free-icons';
import { useApp } from '../context/AppContext';
import { ProjectCard } from '../components/ProjectCard';
import { ProjectDetailModal } from '../components/ProjectDetailModal';
import { CustomSelect } from '../components/CustomSelect';
import { GoogleToolLogo } from '../components/GoogleToolLogo';
import type { Project, CommunityName, GoogleTool } from '../types';
import { COMMUNITY_THEMES } from '../utils/theme';
import { getVotesCountForProject } from '../services/appState';

const ALL_COMMUNITIES: CommunityName[] = [
  'Web Development',
  'Game Development',
  'Research',
  'Product Management',
  'Mobile App Development',
  'Data Science / Machine Learning',
  'Design',
  'Quantum Computing',
  'Cybersecurity',
  'Quantitative Finance',
  'Cloud Computing',
];

const ALL_TOOLS: GoogleTool[] = [
  'Google AI Studio',
  'Gemini',
  'Antigravity',
  'Colab',
  'Looker Studio',
  'Firebase',
  'BigQuery',
  'Cloud Run',
  'Google Docs',
  'Forms',
  'Sheets',
  'Android',
  'Other',
];

type SortMode = 'newest' | 'votes';

export const GalleryPage: React.FC = () => {
  const { projects, votes } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();
  const [query, setQuery] = useState('');
  const [community, setCommunity] = useState<string>(searchParams.get('community') || 'ALL');
  const [tool, setTool] = useState<string>('ALL');
  const [sort, setSort] = useState<SortMode>('newest');
  const [modal, setModal] = useState<Project | null>(null);

  useEffect(() => {
    const c = searchParams.get('community');
    if (c) setCommunity(c);
    const pId = searchParams.get('project');
    if (pId) {
      const found = projects.find((p) => p.id === pId);
      if (found) setModal(found);
    }
  }, [searchParams, projects]);

  const filtered = useMemo(() => {
    return projects
      .filter((p) => {
        const q = query.toLowerCase().trim();
        const matchesQuery =
          !q ||
          p.title.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.builderName.toLowerCase().includes(q);
        const matchesCommunity = community === 'ALL' || p.community === community;
        const matchesTool = tool === 'ALL' || p.googleTools.includes(tool as GoogleTool);
        return matchesQuery && matchesCommunity && matchesTool;
      })
      .sort((a, b) => {
        if (sort === 'votes') {
          const vA = getVotesCountForProject(a.id, votes);
          const vB = getVotesCountForProject(b.id, votes);
          if (vB !== vA) return vB - vA;
        }
        return b.createdAt - a.createdAt;
      });
  }, [projects, votes, query, community, tool, sort]);

  const handleSelectCommunity = (commName: string) => {
    setCommunity(commName);
    if (commName === 'ALL') {
      const newParams = new URLSearchParams(searchParams);
      newParams.delete('community');
      setSearchParams(newParams);
    } else {
      setSearchParams({ community: commName });
    }
  };

  const handleResetFilters = () => {
    setQuery('');
    setCommunity('ALL');
    setTool('ALL');
    setSearchParams({});
  };

  return (
    <div className="bg-surface min-h-screen py-8 sm:py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 pb-6 mb-8 border-b-2 border-ink">
          <div>
            <p className="font-mono text-xs font-bold uppercase tracking-wider text-link">
              GDG on Campus OAU
            </p>
            <h1 className="text-3xl sm:text-5xl font-bold text-ink tracking-tight mt-1">
              Project Showcase
            </h1>
            <p className="text-sm sm:text-base text-ink-muted mt-2 max-w-2xl font-medium">
              Explore and vote for software, AI prototypes, and apps built by students across
              Obafemi Awolowo University.
            </p>
          </div>

          <Link
            to="/submit"
            className="inline-flex items-center gap-2 px-5 py-3 text-sm font-bold bg-gdg-green hover:bg-gdg-green-hover text-white border-2 border-ink shadow-gdg-sm active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all shrink-0 self-start md:self-auto"
          >
            <HugeiconsIcon icon={Add01Icon} size={17} strokeWidth={2.5} />
            <span>Submit Your Build</span>
          </Link>
        </div>

        {/* Filter Toolbar */}
        <div className="flex flex-col sm:flex-row gap-3 mb-6">
          <div className="relative flex-1">
            <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-muted">
              <HugeiconsIcon icon={Search01Icon} size={18} strokeWidth={2.25} />
            </span>
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by project title, description, or builder..."
              className="w-full pl-10 pr-9 py-2.5 bg-white border-2 border-ink shadow-gdg-sm text-sm font-medium text-ink placeholder:text-ink-muted/70 focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink cursor-pointer"
              >
                <HugeiconsIcon icon={Cancel01Icon} size={16} strokeWidth={2.5} />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <CustomSelect
              value={tool}
              onChange={setTool}
              ariaLabel="Filter by Google Tool"
              className="w-full sm:w-52"
              options={[
                { value: 'ALL', label: `All Google Tools (${ALL_TOOLS.length})` },
                ...ALL_TOOLS.map((t) => ({
                  value: t,
                  label: t,
                  icon: <GoogleToolLogo tool={t} className="w-4 h-4" />,
                })),
              ]}
            />

            <CustomSelect
              value={sort}
              onChange={(val) => setSort(val as SortMode)}
              ariaLabel="Sort projects"
              className="w-full sm:w-44"
              options={[
                { value: 'newest', label: 'Sort: Newest' },
                { value: 'votes', label: 'Sort: Most Voted' },
              ]}
            />

            {(query || community !== 'ALL' || tool !== 'ALL') && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="text-xs font-bold text-white bg-gdg-red hover:bg-gdg-red-hover px-4 py-2.5 border-2 border-ink shadow-gdg-sm whitespace-nowrap cursor-pointer"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        {/* Community Track Filter Chips */}
        <div className="flex flex-wrap items-center gap-2 mb-8">
          <button
            type="button"
            onClick={() => handleSelectCommunity('ALL')}
            className={`px-3.5 py-1.5 text-xs font-bold border-2 border-ink transition-all cursor-pointer inline-flex items-center gap-1.5 ${
              community === 'ALL'
                ? 'bg-ink text-white shadow-gdg-sm'
                : 'bg-white text-ink hover:bg-pastel-yellow'
            }`}
          >
            <span>All Tracks</span>
            <span className="font-mono text-[11px] opacity-80">({projects.length})</span>
          </button>

          {ALL_COMMUNITIES.map((c) => {
            const count = projects.filter((p) => p.community === c).length;
            const active = community === c;
            const theme = COMMUNITY_THEMES[c] || COMMUNITY_THEMES['Web Development'];

            return (
              <button
                key={c}
                type="button"
                onClick={() => handleSelectCommunity(c)}
                className={`px-3 py-1.5 text-xs font-bold border-2 border-ink transition-all cursor-pointer inline-flex items-center gap-1.5 ${
                  active
                    ? 'bg-pastel-yellow text-ink shadow-gdg-sm'
                    : 'bg-white text-ink hover:bg-pastel-blue'
                }`}
              >
                <span
                  className="w-2 h-2 rounded-full border border-ink shrink-0"
                  style={{ backgroundColor: theme.color }}
                />
                <span>{c}</span>
                <span className="font-mono text-[11px] text-ink-muted">{count}</span>
              </button>
            );
          })}
        </div>

        {/* Results Counter */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-ink-muted mb-6">
          <span className="bg-white text-ink border-2 border-ink px-3 py-1">
            Showing {filtered.length} {filtered.length === 1 ? 'project' : 'projects'}
            {community !== 'ALL' ? ` in ${community}` : ''}
          </span>
          <span className="font-mono">
            {sort === 'votes' ? 'Ranked by community votes' : 'Sorted by newest submission'}
          </span>
        </div>

        {/* Projects Grid */}
        {filtered.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((p) => (
              <ProjectCard key={p.id} project={p} onOpenDetails={(project) => setModal(project)} />
            ))}
          </div>
        ) : projects.length === 0 ? (
          <div className="bg-white border-2 border-ink shadow-gdg p-10 sm:p-14 text-center max-w-xl mx-auto">
            <div className="w-14 h-14 bg-pastel-green border-2 border-ink flex items-center justify-center mx-auto mb-4 text-ink">
              <HugeiconsIcon icon={Rocket01Icon} size={26} strokeWidth={2.25} />
            </div>
            <h3 className="text-xl font-bold text-ink mb-2">Submissions are open</h3>
            <p className="text-sm text-ink-muted max-w-md mx-auto mb-6 leading-relaxed font-medium">
              Be the first builder across our 11 GDG on Campus OAU communities to submit a project.
            </p>
            <Link
              to="/submit"
              className="inline-flex items-center gap-2 px-6 py-3 bg-gdg-green hover:bg-gdg-green-hover text-white text-sm font-bold border-2 border-ink shadow-gdg-sm"
            >
              <HugeiconsIcon icon={Add01Icon} size={17} strokeWidth={2.5} />
              <span>Submit First Project</span>
            </Link>
          </div>
        ) : (
          <div className="bg-white border-2 border-ink shadow-gdg p-10 sm:p-14 text-center max-w-xl mx-auto">
            <div className="w-14 h-14 bg-pastel-yellow border-2 border-ink flex items-center justify-center mx-auto mb-4 text-ink">
              <HugeiconsIcon icon={Search01Icon} size={24} strokeWidth={2.25} />
            </div>
            <h3 className="text-lg font-bold text-ink mb-1.5">No builds found</h3>
            <p className="text-sm text-ink-muted max-w-md mx-auto mb-5 leading-relaxed font-medium">
              No projects match your current search or filters.
            </p>
            <button
              type="button"
              onClick={handleResetFilters}
              className="px-6 py-2.5 bg-gdg-blue hover:bg-gdg-blue-hover text-white text-sm font-bold border-2 border-ink shadow-gdg-sm cursor-pointer"
            >
              Reset All Filters
            </button>
          </div>
        )}
      </div>

      {modal && <ProjectDetailModal project={modal} onClose={() => setModal(null)} />}
    </div>
  );
};
