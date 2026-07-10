// Applies the persisted theme to <html> before first paint so every route —
// including the auth pages that have no Topbar — renders in the right theme
// with no flash. Topbar keeps ownership of the toggle; this only reads.
export default function ThemeScript() {
  const js = `(function(){try{var t=localStorage.getItem('theme')||'light';document.documentElement.setAttribute('data-theme',t);}catch(e){}})();`;
  return <script dangerouslySetInnerHTML={{ __html: js }} />;
}
