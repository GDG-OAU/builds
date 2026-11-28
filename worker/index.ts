interface Env {
  ASSETS: Fetcher;
  FIREBASE_PROJECT_ID?: string;
}

interface PageMeta {
  title: string;
  description: string;
  image: string;
  url: string;
}

const SITE_ORIGIN = 'https://build.gdgoau.com';

function escapeAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

async function fetchProjectMeta(
  projectId: string,
  firebaseProjectId: string,
): Promise<PageMeta | null> {
  if (!/^[a-zA-Z0-9_-]{2,128}$/.test(projectId)) return null;
  const endpoint = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(firebaseProjectId)}/databases/(default)/documents/projects/${encodeURIComponent(projectId)}`;

  try {
    const res = await fetch(endpoint, {
      cf: { cacheTtl: 120, cacheEverything: true },
    } as RequestInit);
    if (!res.ok) return null;

    const doc = (await res.json()) as {
      fields?: Record<string, { stringValue?: string }>;
    };
    const fields = doc.fields;
    if (!fields) return null;

    const title = fields.title?.stringValue?.trim();
    const builder = fields.builderName?.stringValue?.trim();
    const community = fields.community?.stringValue?.trim();
    const description = fields.description?.stringValue?.trim();
    const screenshot = fields.screenshotUrl?.stringValue?.trim();

    if (!title) return null;

    const validImage =
      screenshot && (screenshot.startsWith('https://') || screenshot.startsWith('http://'))
        ? screenshot
        : `${SITE_ORIGIN}/og-gallery.jpg`;

    return {
      title: `${title} · GDG on Campus OAU Builds`,
      description:
        [
          builder ? `Built by ${builder}` : '',
          community ? `(${community})` : '',
          description || '',
        ]
          .filter(Boolean)
          .join(' ')
          .slice(0, 180) || 'Student build showcased on GDG on Campus OAU Builder Jam Gallery.',
      image: validImage,
      url: `${SITE_ORIGIN}/gallery?project=${encodeURIComponent(projectId)}`,
    };
  } catch {
    return null;
  }
}

async function resolvePageMeta(url: URL, env: Env): Promise<PageMeta> {
  const path = url.pathname.replace(/\/+$/, '') || '/';
  const projectParam = url.searchParams.get('project');

  if (path === '/gallery' && projectParam && env.FIREBASE_PROJECT_ID) {
    const dynamicProject = await fetchProjectMeta(projectParam, env.FIREBASE_PROJECT_ID);
    if (dynamicProject) return dynamicProject;
  }

  if (path === '/leaderboard') {
    return {
      title: 'Live Standings · GDG on Campus OAU Builder Jam Cup',
      description:
        'See the top 1st, 2nd, and 3rd builders and live track standings across all 11 GDG on Campus OAU communities.',
      image: `${SITE_ORIGIN}/og-leaderboard.jpg`,
      url: `${SITE_ORIGIN}/leaderboard`,
    };
  }

  if (path === '/gallery') {
    return {
      title: 'Project Showcase · GDG on Campus OAU Builds',
      description:
        'Browse student builds, live demos, and GitHub repositories across 11 GDG on Campus OAU tracks.',
      image: `${SITE_ORIGIN}/og-gallery.jpg`,
      url: `${SITE_ORIGIN}/gallery`,
    };
  }

  if (path === '/submit') {
    return {
      title: 'Submit Your Build · GDG on Campus OAU',
      description:
        'Share your GitHub repo, live demo, and Google tools used in GDG on Campus OAU Builder Jam 2026.',
      image: `${SITE_ORIGIN}/og-home.jpg`,
      url: `${SITE_ORIGIN}/submit`,
    };
  }

  return {
    title: 'GDG on Campus OAU · Builder Jam Gallery',
    description:
      'Eleven communities at Obafemi Awolowo University shipping real software with Google tools. Explore projects, vote, and view live standings.',
    image: `${SITE_ORIGIN}/og-home.jpg`,
    url: `${SITE_ORIGIN}/`,
  };
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const assetResponse = await env.ASSETS.fetch(request);

    const contentType = assetResponse.headers.get('content-type') || '';
    if (!contentType.includes('text/html')) {
      return assetResponse;
    }

    const meta = await resolvePageMeta(url, env);
    const safeTitle = escapeAttr(meta.title);
    const safeDesc = escapeAttr(meta.description);
    const safeImage = escapeAttr(meta.image);
    const safeUrl = escapeAttr(meta.url);

    return new HTMLRewriter()
      .on('title', {
        element(el) {
          el.setInnerContent(meta.title);
        },
      })
      .on('meta[name="description"]', {
        element(el) {
          el.setAttribute('content', safeDesc);
        },
      })
      .on('link[rel="canonical"]', {
        element(el) {
          el.setAttribute('href', safeUrl);
        },
      })
      .on('meta[property="og:url"]', {
        element(el) {
          el.setAttribute('content', safeUrl);
        },
      })
      .on('meta[property="og:title"]', {
        element(el) {
          el.setAttribute('content', safeTitle);
        },
      })
      .on('meta[property="og:description"]', {
        element(el) {
          el.setAttribute('content', safeDesc);
        },
      })
      .on('meta[property="og:image"]', {
        element(el) {
          el.setAttribute('content', safeImage);
        },
      })
      .on('meta[name="twitter:title"]', {
        element(el) {
          el.setAttribute('content', safeTitle);
        },
      })
      .on('meta[name="twitter:description"]', {
        element(el) {
          el.setAttribute('content', safeDesc);
        },
      })
      .on('meta[name="twitter:image"]', {
        element(el) {
          el.setAttribute('content', safeImage);
        },
      })
      .transform(assetResponse);
  },
};
