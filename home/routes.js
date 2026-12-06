// Hash routes: #/ , #/<branch> , #/<branch>/<child> , #/<branch>/page/<page>

export function parseRoute(hash) {
  const parts = String(hash || '')
    .replace(/^#/, '')
    .split('/')
    .filter(Boolean)
    .map((p) => {
      try { return decodeURIComponent(p).toLowerCase(); } catch { return p.toLowerCase(); }
    });
  const route = { branch: parts[0] || null, child: null, page: null };
  if (parts[1] === 'page') route.page = parts[2] || null;
  else route.child = parts[1] || null;
  return route;
}

export function formatRoute({ branch, child, page } = {}) {
  if (!branch) return '#/';
  const seg = (s) => encodeURIComponent(s);
  if (page) return `#/${seg(branch)}/page/${seg(page)}`;
  if (child) return `#/${seg(branch)}/${seg(child)}`;
  return `#/${seg(branch)}`;
}
