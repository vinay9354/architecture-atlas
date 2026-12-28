/** Runs in the page: finds diagram text that is hard to read against the shape behind it. */
export function unreadableDiagramText(): string[] {
  const canvas = document.createElement('canvas').getContext('2d', {willReadFrequently: true})!;
  const cache = new Map<string, number[]>();
  const rgba = (color: string): number[] => {
    if (!cache.has(color)) {
      canvas.clearRect(0, 0, 1, 1);
      canvas.fillStyle = color;
      canvas.fillRect(0, 0, 1, 1);
      cache.set(color, [...canvas.getImageData(0, 0, 1, 1).data]);
    }
    return cache.get(color)!;
  };
  const luminance = (color: number[]) =>
    [0.2126, 0.7152, 0.0722].reduce((sum, weight, i) => {
      const c = color[i]! / 255;
      return sum + weight * (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
    }, 0);
  const page = rgba(getComputedStyle(document.documentElement).backgroundColor);
  const found = new Set<string>();

  for (const svg of document.querySelectorAll('.atlas-diagram svg')) {
    const shapes: {box: DOMRect; color: number[]}[] = [];
    for (const node of svg.querySelectorAll<SVGElement>('rect, path, polygon, circle, ellipse, text')) {
      if (node.closest('defs, marker')) continue;
      const style = getComputedStyle(node);
      if (node.tagName !== 'text') {
        const color = rgba(style.fill === 'none' ? 'transparent' : style.fill);
        if (color[3]! > 200 && Number(style.fillOpacity) > 0.8) shapes.push({box: node.getBoundingClientRect(), color});
        continue;
      }
      const box = node.getBoundingClientRect();
      if (!node.textContent?.trim() || box.width === 0) continue;
      const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
      const behind = shapes
        .filter((s) => s.box.left <= x && x <= s.box.right && s.box.top <= y && y <= s.box.bottom)
        .at(-1);
      const [a, b] = [luminance(rgba(style.fill)), luminance(behind?.color ?? page)];
      const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      if (ratio < 4.5)
        found.add(
          `${svg.getAttribute('aria-roledescription')} "${node.textContent.trim().slice(0, 40)}" ${ratio.toFixed(1)}`,
        );
    }
  }
  return [...found];
}
