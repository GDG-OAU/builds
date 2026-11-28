import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  AlertCircleIcon,
  CheckmarkCircle02Icon,
  ImageAdd01Icon,
  Link01Icon,
  Loading03Icon,
  Rocket01Icon,
} from '@hugeicons/core-free-icons';
import { useApp } from '../context/AppContext';
import type { CommunityName, GoogleTool } from '../types';
import { storage as fbStorage, isFirebaseConfigured } from '../services/firebase';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { GithubIcon } from '../components/GithubIcon';
import { COMMUNITY_THEMES } from '../utils/theme';
import { GoogleToolLogo } from '../components/GoogleToolLogo';
import { CustomSelect } from '../components/CustomSelect';

const COMMUNITIES: CommunityName[] = [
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

const GOOGLE_TOOLS: GoogleTool[] = [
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

const compressImage = (file: File, maxWidth = 1200, quality = 0.82): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;
        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL('image/jpeg', quality));
        } else {
          resolve(e.target?.result as string);
        }
      };
      img.onerror = () => resolve(e.target?.result as string);
      img.src = e.target?.result as string;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};

export const SubmitPage: React.FC = () => {
  const { user, signInWithGoogle, submitProject } = useApp();
  const navigate = useNavigate();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [githubUrl, setGithubUrl] = useState('');
  const [demoUrl, setDemoUrl] = useState('');
  const [community, setCommunity] = useState<CommunityName>('Web Development');
  const [selectedTools, setSelectedTools] = useState<GoogleTool[]>([]);

  const [screenshotMode, setScreenshotMode] = useState<'upload' | 'url'>('upload');
  const [screenshotUrl, setScreenshotUrl] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [filePreview, setFilePreview] = useState<string>('');
  const [uploading, setUploading] = useState(false);

  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const toggleTool = (tool: GoogleTool) => {
    if (selectedTools.includes(tool)) {
      setSelectedTools(selectedTools.filter((t) => t !== tool));
    } else {
      setSelectedTools([...selectedTools, tool]);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setSelectedFile(file);
      try {
        const compressed = await compressImage(file, 1200, 0.82);
        setFilePreview(compressed);
      } catch {
        const reader = new FileReader();
        reader.onloadend = () => {
          setFilePreview(reader.result as string);
        };
        reader.readAsDataURL(file);
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!user) {
      setErrorMsg('Please sign in with Google first.');
      return;
    }

    if (!title.trim()) {
      setErrorMsg('Project title is required.');
      return;
    }

    if (!description.trim()) {
      setErrorMsg('One-line project description is required.');
      return;
    }

    const cleanGithub = githubUrl.trim().toLowerCase();
    if (
      !cleanGithub.startsWith('https://github.com/') &&
      !cleanGithub.startsWith('http://github.com/')
    ) {
      setErrorMsg('Please enter a valid GitHub repository URL starting with https://github.com/...');
      return;
    }

    let finalScreenshot = screenshotUrl.trim();

    if (screenshotMode === 'upload') {
      if (!selectedFile && !filePreview) {
        setErrorMsg('Please select a project screenshot image.');
        return;
      }

      setUploading(true);
      try {
        const cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
        const uploadPreset = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET;

        if (cloudName && uploadPreset && selectedFile) {
          const formData = new FormData();
          formData.append('file', selectedFile);
          formData.append('upload_preset', uploadPreset);

          const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
            method: 'POST',
            body: formData,
          });

          const data = await res.json();
          if (data.secure_url) {
            finalScreenshot = data.secure_url;
          } else {
            finalScreenshot = filePreview;
          }
        } else if (isFirebaseConfigured && fbStorage && selectedFile) {
          const fileRef = ref(fbStorage, `screenshots/${Date.now()}_${selectedFile.name}`);
          const snapshot = await uploadBytes(fileRef, selectedFile);
          finalScreenshot = await getDownloadURL(snapshot.ref);
        } else {
          finalScreenshot = filePreview;
        }
      } catch {
        finalScreenshot = filePreview;
      } finally {
        setUploading(false);
      }
    } else if (!finalScreenshot) {
      setErrorMsg('Please enter an image URL for the screenshot.');
      return;
    }

    if (selectedTools.length === 0) {
      setErrorMsg('Please select at least one Google tool used in this project.');
      return;
    }

    const res = submitProject({
      title: title.trim(),
      description: description.trim(),
      githubUrl: githubUrl.trim(),
      demoUrl: demoUrl.trim() || undefined,
      community,
      googleTools: selectedTools,
      screenshotUrl: finalScreenshot,
      builderName: user.displayName || user.email.split('@')[0],
    });

    if (!res.success) {
      setErrorMsg(res.error || 'Failed to submit project.');
    } else {
      setSuccessMsg('Project submitted! Taking you to the gallery...');
      setTimeout(() => {
        navigate('/gallery');
      }, 1400);
    }
  };

  if (!user) {
    return (
      <div className="bg-surface min-h-[75vh] flex items-center justify-center px-4 py-14">
        <div className="w-full max-w-md bg-white border-2 border-ink shadow-gdg-green p-8 sm:p-10 text-center space-y-6">
          <div className="w-14 h-14 bg-pastel-green border-2 border-ink shadow-gdg-sm text-ink flex items-center justify-center mx-auto">
            <HugeiconsIcon icon={Rocket01Icon} size={28} strokeWidth={2.25} />
          </div>
          <div>
            <span className="inline-block font-mono text-xs font-bold uppercase tracking-wider text-ink bg-pastel-yellow px-3 py-1 border-2 border-ink">
              Builder Jam 2026
            </span>
            <h1 className="text-2xl sm:text-3xl font-bold text-ink tracking-tight mt-3">
              Sign in to submit
            </h1>
            <p className="text-sm text-ink-muted mt-2 leading-relaxed font-medium">
              Submissions link to your builder profile and count toward your community track rank.
            </p>
          </div>
          <button
            type="button"
            onClick={signInWithGoogle}
            className="w-full inline-flex items-center justify-center gap-3 bg-white hover:bg-pastel-blue text-ink px-6 py-3.5 text-sm font-bold border-2 border-ink shadow-gdg-sm active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all cursor-pointer"
          >
            <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z" />
              <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.33 24 12 24z" />
              <path fill="#FBBC04" d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 9.99 0 12s.45 3.82 1.25 5.42l4.03-3.15z" />
              <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.93 6.72-4.93z" />
            </svg>
            <span>Continue with Google</span>
          </button>
        </div>
      </div>
    );
  }

  const selectedCommunityTheme = COMMUNITY_THEMES[community];

  return (
    <div className="bg-surface min-h-screen py-10 sm:py-14">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white border-2 border-ink shadow-gdg p-6 sm:p-10 space-y-7">
          <div className="border-b-2 border-ink/10 pb-5">
            <span className="inline-block font-mono text-xs font-bold uppercase tracking-wider bg-pastel-green border-2 border-ink px-3 py-1 text-ink mb-2">
              GDG on Campus OAU
            </span>
            <h1 className="text-3xl font-bold text-ink tracking-tight">Submit Your Project</h1>
            <p className="text-xs sm:text-sm text-ink-muted mt-1">
              Submitting as <span className="font-bold text-ink">{user.displayName}</span> (
              {user.email})
            </p>
          </div>

          {errorMsg && (
            <div className="bg-pastel-pink border-2 border-ink text-ink px-4 py-3 text-xs sm:text-sm flex items-start gap-2.5 font-bold">
              <HugeiconsIcon
                icon={AlertCircleIcon}
                size={18}
                strokeWidth={2.25}
                className="text-gdg-red shrink-0 mt-0.5"
              />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="bg-pastel-green border-2 border-ink text-ink px-4 py-3 text-xs sm:text-sm flex items-center gap-2.5 font-bold">
              <HugeiconsIcon
                icon={CheckmarkCircle02Icon}
                size={18}
                strokeWidth={2.25}
                className="text-gdg-green-hover shrink-0"
              />
              <span>{successMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block font-mono text-xs font-bold uppercase tracking-wider text-ink mb-1.5">
                Project Title <span className="text-gdg-red">*</span>
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. CampusPulse OAU or SmartStudy AI"
                className="w-full px-4 py-3 bg-white border-2 border-ink shadow-gdg-sm text-sm font-medium text-ink focus:outline-none focus:bg-pastel-yellow/25"
              />
            </div>

            <div>
              <label className="block font-mono text-xs font-bold uppercase tracking-wider text-ink mb-1.5">
                One-Line Description <span className="text-gdg-red">*</span>
              </label>
              <textarea
                required
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Explain what it does and the problem it solves..."
                className="w-full px-4 py-3 bg-white border-2 border-ink shadow-gdg-sm text-sm font-medium text-ink focus:outline-none focus:bg-pastel-yellow/25 resize-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="font-mono text-xs font-bold uppercase tracking-wider text-ink mb-1.5 flex items-center gap-1.5">
                  <GithubIcon className="w-4 h-4 text-ink" />
                  <span>GitHub Repository</span>
                  <span className="text-gdg-red">*</span>
                </label>
                <input
                  type="url"
                  required
                  value={githubUrl}
                  onChange={(e) => setGithubUrl(e.target.value)}
                  placeholder="https://github.com/username/project"
                  className="w-full px-4 py-3 bg-white border-2 border-ink shadow-gdg-sm text-sm font-medium text-ink focus:outline-none focus:bg-pastel-yellow/25"
                />
                <p className="text-[11px] text-ink-muted mt-1">
                  Must be a valid github.com repository URL
                </p>
              </div>

              <div>
                <label className="font-mono text-xs font-bold uppercase tracking-wider text-ink mb-1.5 flex items-center gap-1.5">
                  <HugeiconsIcon icon={Link01Icon} size={15} strokeWidth={2.25} className="text-link" />
                  <span>Live Demo Link (Optional)</span>
                </label>
                <input
                  type="url"
                  value={demoUrl}
                  onChange={(e) => setDemoUrl(e.target.value)}
                  placeholder="https://your-demo.web.app"
                  className="w-full px-4 py-3 bg-white border-2 border-ink shadow-gdg-sm text-sm font-medium text-ink focus:outline-none focus:bg-pastel-yellow/25"
                />
                <p className="text-[11px] text-gdg-green-hover font-bold mt-1">
                  Adds 50% to your completeness score.
                </p>
              </div>
            </div>

            <div>
              <label className="block font-mono text-xs font-bold uppercase tracking-wider text-ink mb-1.5">
                Community Track <span className="text-gdg-red">*</span>
              </label>
              <CustomSelect
                value={community}
                onChange={(val) => setCommunity(val as CommunityName)}
                ariaLabel="Select Community Track"
                options={COMMUNITIES.map((c) => {
                  const t = COMMUNITY_THEMES[c] || COMMUNITY_THEMES['Web Development'];
                  return {
                    value: c,
                    label: c,
                    icon: (
                      <span
                        className="w-2.5 h-2.5 rounded-full border border-ink shrink-0"
                        style={{ backgroundColor: t.color }}
                      />
                    ),
                  };
                })}
              />
              <div className="mt-2.5">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold bg-chip border-2 border-ink px-3 py-1 text-ink">
                  <span
                    className="w-2 h-2 rounded-full border border-ink"
                    style={{ backgroundColor: selectedCommunityTheme.color }}
                  />
                  <span>Representing {community}</span>
                </span>
              </div>
            </div>

            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <label className="font-mono text-xs font-bold uppercase tracking-wider text-ink">
                  Google Tools Used <span className="text-gdg-red">*</span>
                </label>
                <span className="text-xs font-bold text-ink-muted">
                  {selectedTools.length} selected{' '}
                  {selectedTools.length >= 2 ? '· 2+ boosts score' : '· pick at least 1'}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {GOOGLE_TOOLS.map((tool) => {
                  const active = selectedTools.includes(tool);
                  return (
                    <button
                      type="button"
                      key={tool}
                      onClick={() => toggleTool(tool)}
                      className={`flex items-center justify-between px-3 py-2.5 text-xs font-bold border-2 border-ink transition-all text-left cursor-pointer ${
                        active
                          ? 'bg-pastel-yellow text-ink shadow-gdg-sm'
                          : 'bg-white text-ink hover:bg-surface'
                      }`}
                    >
                      <span className="flex items-center gap-2 truncate">
                        <GoogleToolLogo tool={tool} className="w-4 h-4" />
                        <span className="truncate">{tool}</span>
                      </span>
                      {active && (
                        <HugeiconsIcon
                          icon={CheckmarkCircle02Icon}
                          size={15}
                          strokeWidth={2.5}
                          className="text-gdg-green-hover shrink-0 ml-1"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block font-mono text-xs font-bold uppercase tracking-wider text-ink mb-2">
                Project Screenshot <span className="text-gdg-red">*</span>
              </label>
              <div className="flex gap-2 mb-3">
                <button
                  type="button"
                  onClick={() => setScreenshotMode('upload')}
                  className={`px-4 py-2 text-xs font-bold border-2 border-ink transition-all cursor-pointer ${
                    screenshotMode === 'upload'
                      ? 'bg-ink text-white shadow-gdg-sm'
                      : 'bg-white text-ink hover:bg-pastel-yellow'
                  }`}
                >
                  Upload Image File
                </button>
                <button
                  type="button"
                  onClick={() => setScreenshotMode('url')}
                  className={`px-4 py-2 text-xs font-bold border-2 border-ink transition-all cursor-pointer ${
                    screenshotMode === 'url'
                      ? 'bg-ink text-white shadow-gdg-sm'
                      : 'bg-white text-ink hover:bg-pastel-yellow'
                  }`}
                >
                  Paste Image Link
                </button>
              </div>

              {screenshotMode === 'upload' ? (
                <div className="border-2 border-dashed border-ink bg-surface p-6 text-center">
                  {filePreview ? (
                    <div className="space-y-3">
                      <img
                        src={filePreview}
                        alt="Preview"
                        className="max-h-52 mx-auto object-contain border-2 border-ink"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedFile(null);
                          setFilePreview('');
                        }}
                        className="text-xs text-gdg-red font-bold underline cursor-pointer"
                      >
                        Remove and choose another image
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <div className="w-11 h-11 bg-white border-2 border-ink shadow-gdg-sm flex items-center justify-center mx-auto">
                        <HugeiconsIcon icon={ImageAdd01Icon} size={22} strokeWidth={2.25} />
                      </div>
                      <label className="cursor-pointer block">
                        <span className="text-sm font-bold text-link underline">
                          Choose an image from your device
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={handleFileChange}
                        />
                      </label>
                      <p className="text-xs text-ink-muted font-medium">
                        PNG, JPG, or WebP up to 5 MB
                      </p>
                    </div>
                  )}
                </div>
              ) : (
                <div>
                  <input
                    type="url"
                    value={screenshotUrl}
                    onChange={(e) => setScreenshotUrl(e.target.value)}
                    placeholder="https://example.com/screenshot.png"
                    className="w-full px-4 py-3 bg-white border-2 border-ink shadow-gdg-sm text-sm font-medium text-ink focus:outline-none"
                  />
                  {screenshotUrl && (
                    <div className="mt-3">
                      <p className="text-xs text-ink-muted font-bold mb-1">Image Preview:</p>
                      <img
                        src={screenshotUrl}
                        alt="Preview"
                        className="max-h-48 border-2 border-ink object-cover"
                        onError={() => setErrorMsg('Unable to load image from the provided URL.')}
                      />
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="pt-4 border-t-2 border-ink/10 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => navigate('/gallery')}
                className="px-5 py-3 bg-surface hover:bg-pastel-yellow text-ink text-xs sm:text-sm font-bold border-2 border-ink transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={uploading}
                className="inline-flex items-center gap-2 bg-gdg-green hover:bg-gdg-green-hover text-white px-7 py-3 text-xs sm:text-sm font-bold border-2 border-ink shadow-gdg-sm active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all disabled:opacity-50 cursor-pointer"
              >
                {uploading && (
                  <HugeiconsIcon
                    icon={Loading03Icon}
                    size={16}
                    strokeWidth={2.5}
                    className="animate-spin"
                  />
                )}
                <span>{uploading ? 'Publishing...' : 'Publish Submission'}</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
