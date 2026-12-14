// A briefing's picture, from the vault's resources/briefings/img/<date>/<file> on main. The daily
// routine names each file by a hash of its content and never changes it (see
// src/utils/rehype-feed-images.mjs), so a picture found is cached for good. A picture not found is
// tagged with the feed's cache tag, so the vault's next push clears that answer.
import type { APIRoute } from 'astro';
import { getSecret } from 'astro:env/server';
import { addCacheTag } from '@vercel/functions';

export const prerender = false;

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const FILE = /^[a-z0-9][a-z0-9-]*\.webp$/;

export const GET: APIRoute = async ({ params }) => {
  const { date = '', file = '' } = params;
  if (!DAY.test(date) || !FILE.test(file)) {
    return new Response('Not found', { status: 404 });
  }
  const repo = getSecret('VAULT_REPO') || 'blueif16/brain';
  const res = await fetch(
    `https://api.github.com/repos/${repo}/contents/resources/briefings/img/${date}/${file}?ref=main`,
    {
      headers: {
        Accept: 'application/vnd.github.raw+json',
        Authorization: `Bearer ${getSecret('VAULT_TOKEN') || ''}`,
        'User-Agent': 'astro-feed-images',
        'X-GitHub-Api-Version': '2022-11-28',
      },
    },
  );
  if (res.status === 404) {
    await addCacheTag('feed');
    return new Response('Not found', { status: 404 });
  }
  if (!res.ok) {
    // Thrown, not returned, so the failure isn't cached as if it were the picture.
    throw new Error(`GitHub API error (${res.status}) reading picture ${date}/${file}`);
  }
  return new Response(await res.arrayBuffer(), {
    headers: {
      'Content-Type': 'image/webp',
      'Cache-Control': 'public, max-age=31536000, immutable',
    },
  });
};
