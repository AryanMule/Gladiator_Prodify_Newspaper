import { useEffect, useState } from 'react'
import slideDesk from '../components/login-slide-desk.jpg'
import slideReview from '../components/engineering-cover.webp'
import slidePlanning from '../components/planning-cover.webp'

const slides = [
  {
    src: slideDesk,
    alt: 'Developer reviewing code on a laptop under a warm desk lamp',
    line1: 'Work insights,',
    line2: 'at a glance.',
  },
  {
    src: slideReview,
    alt: 'Two engineers collaborating over a pull request review',
    line1: 'Engineering flow,',
    line2: 'clearly reported.',
  },
  {
    src: slidePlanning,
    alt: 'Product and delivery teammates reviewing a sprint roadmap',
    line1: 'Sprint delivery,',
    line2: 'always in focus.',
  },
]

const SLIDE_INTERVAL_MS = 4500

export default function LoginPage({ onLogin, error, loading }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [activeSlide, setActiveSlide] = useState(0)

  useEffect(() => {
    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (prefersReduced) return undefined
    const timer = window.setInterval(() => {
      setActiveSlide(current => (current + 1) % slides.length)
    }, SLIDE_INTERVAL_MS)
    return () => window.clearInterval(timer)
  }, [activeSlide])

  async function submit(event) {
    event.preventDefault()
    await onLogin(username.trim(), password)
  }

  return <main className="login-split">
    <section className="login-visual" aria-label="Prodify highlights">
      <div className="login-slides">
        {slides.map((slide, index) => (
          <img
            key={slide.src}
            src={slide.src}
            alt={index === activeSlide ? slide.alt : ''}
            aria-hidden={index !== activeSlide}
            className={`login-slide-img${index === activeSlide ? ' is-active' : ''}`}
          />
        ))}
      </div>

      <div className="login-visual-scrim" aria-hidden="true" />
      <span className="login-brand-mark">PRODIFY</span>

      <div className="login-visual-bottom">
        <div className="login-caption-wrap">
          {slides.map((slide, index) => (
            <h1
              key={slide.line1}
              aria-hidden={index !== activeSlide}
              className={`login-visual-caption${index === activeSlide ? ' is-active' : ''}`}
            >
              {slide.line1}<br />{slide.line2}
            </h1>
          ))}
        </div>

        <div className="login-indicators" role="tablist" aria-label="Slide navigation">
          {slides.map((slide, index) => (
            <button
              key={slide.line1}
              type="button"
              role="tab"
              aria-selected={index === activeSlide}
              aria-label={`Show slide ${index + 1}: ${slide.line1} ${slide.line2}`}
              className={`login-indicator-bar${index === activeSlide ? ' is-active' : ''}`}
              onClick={() => setActiveSlide(index)}
            />
          ))}
        </div>
      </div>
    </section>

    <section className="login-panel">
      <form className="login-form" onSubmit={submit}>
        <p className="login-eyebrow">Subscriber access</p>
        <h2 className="login-heading">Sign in to your edition</h2>
        <p className="login-subtitle">Use your assigned account to sign in.</p>

        <label className="login-label" htmlFor="username">User ID</label>
        <input
          id="username"
          autoComplete="username"
          autoFocus
          required
          value={username}
          onChange={event => setUsername(event.target.value)}
          placeholder="Enter user ID"
          className="form-input login-input"
        />

        <label className="login-label" htmlFor="password">Password</label>
        <div className="login-password-wrap">
          <input
            id="password"
            autoComplete="current-password"
            required
            type={show ? 'text' : 'password'}
            value={password}
            onChange={event => setPassword(event.target.value)}
            placeholder="Enter password"
            className="form-input login-input pr-16"
          />
          <button type="button" onClick={() => setShow(!show)} className="login-show-btn">
            {show ? 'Hide' : 'Show'}
          </button>
        </div>

        {error && <p role="alert" className="error-box">{error}</p>}

        <button disabled={loading} className="login-submit">
          {loading ? 'Signing in…' : 'Open edition →'}
        </button>

        <div className="login-signature">
          <span>The Engineering Weekly</span>
        </div>
      </form>
    </section>
  </main>
}
