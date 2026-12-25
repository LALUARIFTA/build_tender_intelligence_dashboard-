// Inline SVG fallback avatars so images NEVER show broken icons
export function makeAvatarSvg(initials, bg) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80" viewBox="0 0 80 80"><rect width="80" height="80" rx="40" fill="${bg}"/><text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" fill="#ffffff" font-family="Inter,sans-serif" font-size="28" font-weight="600">${initials}</text></svg>`;
  return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
}
const fallbackAvatars = {
  f1: makeAvatarSvg('EV', '#4F46E5'),
  m1: makeAvatarSvg('MR', '#312E81'),
  f2: makeAvatarSvg('CC', '#D97706'),
  m2: makeAvatarSvg('DB', '#0F172A'),
};

export function bindAvatarFallbacks() {
  document.addEventListener('error', ({ target }) => {
    if (!(target instanceof HTMLImageElement) || !target.dataset.avatarFallback) return;
    const key = target.dataset.avatarFallback;
    delete target.dataset.avatarFallback;
    target.src = fallbackAvatars[key] ?? fallbackAvatars.f1;
  }, true);
}
