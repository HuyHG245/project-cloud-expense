import { Link } from 'react-router-dom';
import { useLang } from '../context/LanguageContext.jsx';

export default function NotFound() {
  const { t } = useLang();

  return (
    <div className="state empty">
      <h1>{t('nf_title')}</h1>
      <p>{t('nf_desc')}</p>
      <Link className="btn btn-primary" to="/dashboard">{t('nf_back')}</Link>
    </div>
  );
}