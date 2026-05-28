import { Clock, Mail, MapPin, MessageCircle, Phone, Send } from 'lucide-react'
import { useState } from 'react'

function ContactPage() {
  const [formState, setFormState] = useState({
    name: '',
    email: '',
    phone: '',
    message: '',
  })
  const [statusMessage, setStatusMessage] = useState('')

  function handleChange(fieldName, value) {
    setFormState((current) => ({
      ...current,
      [fieldName]: value,
    }))
  }

  function handleSubmit(event) {
    event.preventDefault()
    const subject = encodeURIComponent(`Stay enquiry from ${formState.name || 'guest'}`)
    const body = encodeURIComponent(
      [
        `Name: ${formState.name}`,
        `Email: ${formState.email}`,
        `Phone: ${formState.phone || 'Not shared'}`,
        '',
        formState.message,
      ].join('\n'),
    )

    window.location.href = `mailto:staydesk@hmsstay.com?subject=${subject}&body=${body}`
    setStatusMessage('Opening your mail app with the enquiry details.')
  }

  return (
    <section className="info-page contact-page">
      <div className="info-hero contact-hero">
        <div className="container info-hero-grid">
          <div>
            <p className="eyebrow-text">Contact HMS Stay</p>
            <h1>Need help choosing, changing, or managing a stay?</h1>
            <p>
              Reach the stay desk for room guidance, arrival questions, booking support, and guest
              preferences before check-in.
            </p>
          </div>

          <div className="contact-card">
            <h2>Stay desk</h2>
            <div className="contact-methods">
              <a href="tel:+911234567890">
                <Phone size={17} />
                +91 12345 67890
              </a>
              <a href="mailto:staydesk@hmsstay.com">
                <Mail size={17} />
                staydesk@hmsstay.com
              </a>
              <span>
                <Clock size={17} />
                8:00 AM to 10:00 PM
              </span>
              <span>
                <MapPin size={17} />
                Hotel reception and online desk
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="container contact-layout">
        <section className="contact-form-panel">
          <div>
            <p className="eyebrow-text">Send Enquiry</p>
            <h2>Tell us what you need.</h2>
          </div>

          <form className="contact-form" onSubmit={handleSubmit}>
            <label>
              Name
              <input
                type="text"
                value={formState.name}
                onChange={(event) => handleChange('name', event.target.value)}
                placeholder="Your name"
                required
              />
            </label>
            <label>
              Email
              <input
                type="email"
                value={formState.email}
                onChange={(event) => handleChange('email', event.target.value)}
                placeholder="you@example.com"
                required
              />
            </label>
            <label>
              Phone
              <input
                type="tel"
                value={formState.phone}
                onChange={(event) => handleChange('phone', event.target.value)}
                placeholder="Optional"
              />
            </label>
            <label>
              Message
              <textarea
                value={formState.message}
                onChange={(event) => handleChange('message', event.target.value)}
                placeholder="Room preference, dates, guest count, or support request"
                required
              />
            </label>
            <button type="submit" className="button button-primary">
              <Send size={16} />
              Send enquiry
            </button>
            {statusMessage ? <p className="success-text compact">{statusMessage}</p> : null}
          </form>
        </section>

        <aside className="contact-support-panel">
          <MessageCircle size={20} />
          <h2>Quick support notes</h2>
          <p className="muted-text">
            For active bookings, include your booking code and check-in date. For new stays, share
            your dates, guest count, and preferred room style.
          </p>
        </aside>
      </div>
    </section>
  )
}

export default ContactPage
