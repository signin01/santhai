import { TLink } from '../components/Nav.jsx';
import { usePageTitle } from '../lib/title.js';

export default function NotFound() {
  usePageTitle('Page not found');
  return (
    <div className="page wrap notfound">
      <p className="nf-big display" aria-hidden="true">
        404
      </p>
      <h1>This stall is closed</h1>
      <p className="muted">The page you were looking for is not here. Let us take you back to the market.</p>
      <div className="done-actions">
        <TLink to="/" className="btn btn-dark btn-lg">
          Go home
        </TLink>
        <TLink to="/shop" className="btn btn-ghost btn-lg">
          Browse the shop
        </TLink>
      </div>
    </div>
  );
}
