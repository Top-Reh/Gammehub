import { Link } from 'react-router-dom';
import { profilePath } from '../paths';

// Links a name or avatar to that person's profile. Old sample content has names
// but no real account behind them (no `author`), so those stay plain text.
export default function UserLink({ username, author, className = '', children, ...rest }) {
  if (!author || !username) {
    return <span className={className}>{children}</span>;
  }
  return (
    <Link to={profilePath(username)} className={`hover:text-brand ${className}`} {...rest}>
      {children}
    </Link>
  );
}
