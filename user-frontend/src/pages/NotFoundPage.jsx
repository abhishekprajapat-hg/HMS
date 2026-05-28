import { Link } from 'react-router-dom'

function NotFoundPage() {
  return (
    <section className="container section-block not-found-block">
      <h1>Page not found</h1>
      <p className="muted-text">The page you are trying to access does not exist.</p>
      <Link to="/" className="button button-primary">
        Go Home
      </Link>
    </section>
  )
}

export default NotFoundPage