// The last week of the feed as JSON (jsonfeed.org, version 1.1): one item for each highlight, the
// newest day first, made from the same briefings as the pages. Our Home page in Ensemble shows it.
import type { APIRoute } from 'astro';
import { getLiveCollection } from 'astro:content';
import { addCacheTag } from '@vercel/functions';
import { isoDay, stories } from '../utils/journal';

// Rendered and kept as the feed's pages are (see feed/index.astro).
export const prerender = false;

const DAYS = 7;

export const GET: APIRoute = async ({ site }) => {
  await addCacheTag('feed');

  const { entries, error } = await getLiveCollection('feed');
  if (error) throw error;

  const at = (path: string) => new URL(path, site).href;
  const days = entries
    .map((entry) => ({ body: entry.data.body, slug: isoDay(new Date(entry.data.date)) }))
    .sort((a, b) => b.slug.localeCompare(a.slug))
    // One page per day, as the day pages have it.
    .filter((d, i, all) => all.findIndex((o) => o.slug === d.slug) === i)
    .slice(0, DAYS);

  const feed = {
    version: 'https://jsonfeed.org/version/1.1',
    title: 'Daily briefing',
    language: 'zh-CN',
    home_page_url: at('/feed'),
    feed_url: at('/feed.json'),
    items: days.flatMap(({ body, slug }) => stories(body).map((story, i) => ({
      id: `${at(`/feed/${slug}`)}#${i + 1}`,
      // Its source; without one, the day it stands in.
      url: story.link ?? at(`/feed/${slug}`),
      title: story.title,
      content_text: story.text || story.title,
      ...(story.text ? { summary: story.text } : {}),
      ...(story.picture ? { image: at(`/feed/img/${story.picture}`) } : {}),
      date_published: `${slug}T00:00:00Z`,
    }))),
  };
  return new Response(JSON.stringify(feed), { headers: { 'Content-Type': 'application/feed+json; charset=utf-8' } });
};
