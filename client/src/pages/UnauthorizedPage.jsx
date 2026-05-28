import { ShieldX } from 'lucide-react'
import { Link } from 'react-router-dom'

function UnauthorizedPage() {
  return (
    <main className="center-wrapper">
      <section className="panel auth-panel">
        <div className="auth-panel__icon auth-panel__icon--danger">
          <ShieldX size={20} />
        </div>
        <h1>Unauthorized</h1>
        <p>You do not have permission to access this dashboard.</p>
        <Link className="btn btn--primary btn--full" to="/">
          Go To Home
        </Link>
      </section>
    </main>
  )
}

export default UnauthorizedPage
