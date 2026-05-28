function StatusCard({ title, status, description, icon }) {
  const normalizedStatus = String(status || '').toLowerCase()
  const badgeClassName =
    normalizedStatus === 'ok'
      ? 'badge badge--ok'
      : normalizedStatus === 'pending'
        ? 'badge badge--pending'
        : 'badge badge--error'

  return (
    <article className="status-card">
      <div className="status-card__header">
        <div className="status-card__title-wrap">
          <span className="status-card__icon">{icon}</span>
          <h3>{title}</h3>
        </div>
        <span className={badgeClassName}>{status}</span>
      </div>
      <p className="status-card__description">{description}</p>
    </article>
  )
}

export default StatusCard
