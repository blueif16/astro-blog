// Pictures in a briefing. The daily routine saves each one beside the briefing in the vault
// (resources/briefings/img/<day>/<name>-<hash>-<w>x<h>.webp, from the vault's
// resources/tools/briefing_images.py) and writes it on a line of its own:
//
//   ![描述](img/2026-12-14/name-1a2b3c4d-960x540.webp "图：BBC")
//
// Here that becomes a figure: the picture from /feed/img/… (src/pages/feed/img/[date]/[file].ts),
// with its size from the name so the page doesn't jump as it loads, and the title as the caption.
// The picture also carries its shape as --ratio (width / height); journal.css uses it to keep every
// picture small and centred in the text column whatever its shape (`.prose img.pic`).
// The first picture is near the top, so it loads at once; the rest wait until they are scrolled to.
// Other pictures, such as a blog post's, are left as they are.

const LOCAL = /^img\/(\d{4}-\d{2}-\d{2})\/([a-z0-9][a-z0-9-]*-(\d+)x(\d+)\.webp)$/;

const isLocal = (node) => node?.type === 'element' && node.tagName === 'img' && LOCAL.test(String(node.properties?.src ?? ''));
const blank = (node) => node.type === 'text' && !node.value.trim();

export function rehypeFeedImages() {
  return (tree) => {
    let first = true;

    const fix = (img) => {
      const [, day, file, width, height] = String(img.properties.src).match(LOCAL);
      const caption = img.properties.title;
      img.properties = {
        src: `/feed/img/${day}/${file}`,
        alt: img.properties.alt ?? '',
        width: Number(width),
        height: Number(height),
        className: ['pic'],
        style: `--ratio: ${(Number(width) / Number(height)).toFixed(4)}`,
        loading: first ? 'eager' : 'lazy',
        decoding: 'async',
        ...(first ? { fetchpriority: 'high' } : {}),
      };
      first = false;
      return caption;
    };

    const walk = (node) => {
      if (!node.children) return;
      node.children = node.children.map((child) => {
        // A paragraph holding only one of these pictures becomes a figure with its caption.
        if (child.type === 'element' && child.tagName === 'p') {
          const inside = child.children.filter((c) => !blank(c));
          if (inside.length === 1 && isLocal(inside[0])) {
            const img = inside[0];
            const caption = fix(img);
            return {
              type: 'element',
              tagName: 'figure',
              properties: { className: ['pic'] },
              children: caption
                ? [img, { type: 'element', tagName: 'figcaption', properties: {}, children: [{ type: 'text', value: caption }] }]
                : [img],
            };
          }
        }
        if (isLocal(child)) {
          fix(child);
          return child;
        }
        walk(child);
        return child;
      });
    };

    walk(tree);
  };
}
