import { useEffect, useState } from 'react';

export default function VersionFooter() {
  const [info, setInfo] = useState(null);

  useEffect(() => {
    const base = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');
    fetch(`${base}/api/info`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && setInfo(d))
      .catch(() => {});
  }, []);

  return (
    <footer
      style={{
        textAlign: 'center',
        padding: '16px 12px 24px',
        fontSize: '0.78rem',
        opacity: 0.65,
      }}
    >
      Sổ Chi Tiêu · {info?.version || 'v2'}
      {info?.pod ? ` · instance: ${info.pod}` : ''}
    </footer>
  );
}