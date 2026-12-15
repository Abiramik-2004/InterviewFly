
import { useState } from 'react'
import type { FormEvent } from 'react'
import { PERSONAS } from '../lib/personas'
import Photo from './Photo'

type Props = {
  loading: boolean
  error: string
  onLogin: (
    email: string,
    password: string
  ) => Promise<boolean>
  onSignup: (
    email: string,
    password: string
  ) => Promise<boolean>
  onClearError: () => void
}

type Mode = 'login' | 'signup'

const FEATURES = [
  'Voice questions read aloud by an AI interviewer',
  'Instant scores and clear, simple feedback',
  'See which topics to work on next',
]

/* =========================
   PASSWORD STRENGTH
========================= */

function strength(password: string) {
  let score = 0

  if (password.length < 8) {
    return {
      score: 0,
      label: 'Too short',
    }
  }

  if (password.length >= 8) score++
  if (password.length >= 12) score++

  if (
    /[a-z]/.test(password) &&
    /[A-Z]/.test(password)
  ) {
    score++
  }

  if (
    /\d/.test(password) &&
    /[^A-Za-z0-9]/.test(password)
  ) {
    score++
  }

  return {
    score,
    label: [
      'Too short',
      'Weak',
      'Okay',
      'Good',
      'Strong',
    ][score],
  }
}

/* =========================
   INPUT STYLE
========================= */

const inputClass = `
  w-full
  rounded-xl
  border border-white/10
  bg-white/[0.04]
  px-4 py-2.5
  text-sm text-white
  placeholder:text-slate-500
  outline-none
  transition-all duration-200
  focus:border-green-400/60
  focus:ring-2
  focus:ring-green-400/10
  disabled:opacity-50
`

/* =========================
   AUTH COMPONENT
========================= */

export default function Auth({
  loading,
  error,
  onLogin,
  onSignup,
  onClearError,
}: Props) {
  const [mode, setMode] =
    useState<Mode>('login')

  const [email, setEmail] =
    useState('')

  const [password, setPassword] =
    useState('')

  const [confirmPassword, setConfirmPassword] =
    useState('')

  const [showPassword, setShowPassword] =
    useState(false)

  const [localError, setLocalError] =
    useState('')

  const isSignup = mode === 'signup'

  const displayError = localError || error

  const persona = PERSONAS.Behavioral

  const meter = strength(password)

  const meterColor = [
    'bg-red-400',
    'bg-red-400',
    'bg-yellow-400',
    'bg-emerald-400',
    'bg-green-400',
  ][meter.score]

  /* =========================
     CLEAR ERRORS
  ========================= */

  function clearErrors() {
    setLocalError('')
    onClearError()
  }

  /* =========================
     SWITCH AUTH MODE
  ========================= */

  function changeMode(nextMode: Mode) {
    if (loading || nextMode === mode) return

    setMode(nextMode)
    setPassword('')
    setConfirmPassword('')
    setShowPassword(false)

    clearErrors()
  }

  /* =========================
     HANDLE FORM SUBMISSION
  ========================= */

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault()

    if (loading) return

    clearErrors()

    if (!email.trim() || !password) {
      setLocalError(
        'Please fill in all required fields.'
      )
      return
    }

    if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
        email.trim()
      )
    ) {
      setLocalError(
        'Please enter a valid email address.'
      )
      return
    }

    if (isSignup) {
      if (password.length < 8) {
        setLocalError(
          'Password must contain at least 8 characters.'
        )
        return
      }

      if (password.length > 128) {
        setLocalError(
          'Password cannot exceed 128 characters.'
        )
        return
      }

      if (password !== confirmPassword) {
        setLocalError(
          'Passwords do not match.'
        )
        return
      }

      await onSignup(
        email.trim(),
        password
      )
    } else {
      await onLogin(
        email.trim(),
        password
      )
    }
  }

  return (
    <div
      className="
        app-bg
        relative
        h-dvh
        !min-h-0
        overflow-x-hidden
        overflow-y-auto
        text-white
      "
    >

      {/* Application background */}

      <div className="grid-overlay" />

      {/* Background green glow */}

      <div
        aria-hidden="true"
        className="
          pointer-events-none
          fixed
          top-0 left-1/2
          -translate-x-1/2
          w-[600px] h-[400px]
          rounded-full
          bg-green-500/[0.06]
          blur-[140px]
        "
      />

      {/* =========================
          MAIN PAGE CONTAINER
      ========================= */}

      <main
        className="
          relative z-10
          mx-auto
          flex
          min-h-full
          max-w-7xl
          flex-col
          px-5 py-3
          sm:px-8
          lg:px-12
        "
      >

        {/* =========================
            TOP CENTERED BRANDING
        ========================= */}

        <header
          className="
            flex shrink-0
            flex-col
            items-center
            justify-center
            text-center
            mb-3
          "
        >

          {/* Butterfly logo */}

          <div
            className="
              mb-1.5
              flex items-center
              justify-center
              h-11 w-11
              rounded-xl
              border border-green-400/20
              bg-green-400/10
              shadow-[0_0_35px_rgba(74,222,128,0.12)]
            "
          >
            <svg
              viewBox="0 0 600 530"
              fill="currentColor"
              className="h-7 w-7 text-green-400"
              aria-hidden="true"
            >
              <path d="M135.72 44.03C202.216 93.951 273.74 195.17 300 249.49c26.262-54.316 97.782-155.54 164.28-205.46C512.26 8.009 590-19.862 590 68.825c0 17.712-10.155 148.79-16.111 170.07-20.703 73.984-96.144 92.854-163.25 81.433 117.3 19.964 147.14 86.092 82.697 152.22-122.39 125.59-175.91-31.511-189.63-71.766-2.514-7.38-3.69-10.832-3.708-7.896-.017-2.936-1.194.517-3.708 7.896-13.714 40.255-67.233 197.36-189.63 71.766-64.444-66.128-34.605-132.26 82.697-152.22-67.108 11.421-142.55-7.449-163.25-81.433C20.155 217.615 10 86.537 10 68.825 10-19.862 87.742 8.009 135.72 44.03z" />
            </svg>
          </div>

          <h1
            className="
              text-3xl
              font-bold
              tracking-tight
              text-gradient
            "
          >
            InterviewFly
          </h1>

          <p className="mt-1 text-xs text-slate-400">
            Prepare. Practice. Perform.
          </p>

        </header>

        {/* =========================
            TWO COLUMN LAYOUT
        ========================= */}

        <div
          className="
            grid
            w-full
            flex-1
            items-center
            gap-6
            lg:grid-cols-[1.15fr_0.85fr]
            lg:gap-12
            xl:gap-16
          "
        >

          {/* =========================
              LEFT SIDE WELCOME PANEL
          ========================= */}

          <aside
            className="
              hidden
              lg:flex
              lg:flex-col
              justify-center
              w-full
              min-w-0
            "
          >

            {/* AI practice badge */}

            <div>
              <span
                className="
                  inline-flex
                  items-center
                  gap-2
                  rounded-full
                  border border-white/10
                  bg-white/5
                  px-3 py-1
                  text-xs text-slate-300
                "
              >
                <span
                  className="
                    h-2 w-2
                    rounded-full
                    bg-emerald-400
                    shadow-[0_0_10px_rgb(52_211_153)]
                  "
                />

                AI mock interview practice

              </span>
            </div>

            {/* Original heading */}

            <h2
              className="
                mt-4
                text-[clamp(1.9rem,5.5vh,3.5rem)]
                font-semibold
                tracking-tight
                leading-[1.12]
                bg-linear-to-b
                from-white
                to-white/55
                bg-clip-text
                text-transparent
              "
            >
              Practice interviews
              <br />
              that feel real
            </h2>

            {/* Original description */}

            <p
              className="
                mt-3
                max-w-xl
                text-sm xl:text-base
                leading-relaxed
                text-slate-400
              "
            >
              Answer out loud, get graded instantly,
              and walk into the real interview prepared.
            </p>

            {/* Original feature list */}

            <ul className="mt-4 space-y-2">

              {FEATURES.map((feature) => (
                <li
                  key={feature}
                  className="
                    flex items-center
                    gap-3
                    text-sm
                    text-slate-300
                  "
                >

                  <span
                    className="
                      grid
                      h-6 w-6
                      shrink-0
                      place-items-center
                      rounded-full
                      bg-emerald-400/15
                      text-xs
                      text-emerald-300
                      ring-1
                      ring-emerald-300/30
                    "
                  >
                    ✓
                  </span>

                  {feature}

                </li>
              ))}

            </ul>

            {/* =========================
                AI INTERVIEWER CARD
            ========================= */}

            <div
              className="
                relative
                mt-5
                h-[clamp(100px,23vh,230px)]
                w-full
                overflow-hidden
                rounded-3xl
                border border-white/10
                shadow-xl
              "
            >

              <Photo
                name={persona.photo}
                alt={`${persona.role}, your AI interviewer`}
                className="
                  absolute inset-0
                  h-full w-full
                "
              />

              <div
                className="
                  absolute inset-0
                  bg-linear-to-t
                  from-black/75
                  via-black/10
                  to-black/20
                "
              />

              <div
                className="
                  glass
                  absolute
                  bottom-3
                  left-3 right-3
                  rounded-2xl
                  p-3
                "
              >

                <p
                  className="
                    text-[11px]
                    uppercase
                    tracking-wider
                    text-emerald-300
                  "
                >
                  AI interviewer
                </p>

                <p className="mt-0.5 text-sm font-semibold text-white">
                  {persona.role}
                </p>

              </div>

            </div>

          </aside>

          {/* =========================
              RIGHT SIDE AUTH FORM
          ========================= */}

          <section
            className="
              mx-auto
              w-full
              max-w-md
              min-w-0
            "
          >

            <div
              className="
                glass-strong
                !rounded-3xl
                border border-white/10
                p-5 sm:p-6
                shadow-2xl
                backdrop-blur-xl
              "
            >

              {/* Login and signup tabs */}

              <div
                className="
                  mb-4
                  flex items-center
                  gap-1 p-1
                  rounded-full
                  border border-white/5
                  bg-black/20
                "
              >

                <button
                  type="button"
                  disabled={loading}
                  onClick={() =>
                    changeMode('login')
                  }
                  aria-pressed={!isSignup}
                  className={`
                    flex-1
                    rounded-full
                    py-2
                    text-sm
                    font-medium
                    transition-all
                    duration-200
                    ${
                      !isSignup
                        ? 'pill-active'
                        : 'text-slate-400 hover:text-white'
                    }
                  `}
                >
                  Sign in
                </button>

                <button
                  type="button"
                  disabled={loading}
                  onClick={() =>
                    changeMode('signup')
                  }
                  aria-pressed={isSignup}
                  className={`
                    flex-1
                    rounded-full
                    py-2
                    text-sm
                    font-medium
                    transition-all
                    duration-200
                    ${
                      isSignup
                        ? 'pill-active'
                        : 'text-slate-400 hover:text-white'
                    }
                  `}
                >
                  Sign up
                </button>

              </div>

              {/* Form heading */}

              <div className="mb-4">

                <h2
                  className="
                    text-2xl
                    font-semibold
                    tracking-tight
                  "
                >
                  {isSignup
                    ? 'Create your account'
                    : 'Welcome back'}
                </h2>

                <p className="mt-1 text-xs sm:text-sm text-slate-400">
                  {isSignup
                    ? 'Start your interview preparation journey.'
                    : 'Continue your interview preparation.'}
                </p>

              </div>

              {/* Error message */}

              {displayError && (
                <div
                  role="alert"
                  className="
                    mb-3
                    rounded-xl
                    border border-red-400/20
                    bg-red-500/10
                    px-3 py-2
                    text-xs text-red-300
                  "
                >
                  {displayError}
                </div>
              )}

              {/* =========================
                  AUTHENTICATION FORM
              ========================= */}

              <form
                onSubmit={handleSubmit}
                className="space-y-3"
                noValidate
              >

                {/* Email address */}

                <div className="space-y-1.5">

                  <label
                    htmlFor="auth-email"
                    className="
                      block
                      text-sm
                      font-medium
                      text-slate-300
                    "
                  >
                    Email address
                  </label>

                  <input
                    id="auth-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    value={email}
                    disabled={loading}
                    required
                    maxLength={254}
                    onChange={(event) => {
                      setEmail(event.target.value)
                      clearErrors()
                    }}
                    className={inputClass}
                  />

                </div>

                {/* Password */}

                <div className="space-y-1.5">

                  <label
                    htmlFor="auth-password"
                    className="
                      block
                      text-sm
                      font-medium
                      text-slate-300
                    "
                  >
                    Password
                  </label>

                  <div className="relative">

                    <input
                      id="auth-password"
                      name="password"
                      type={
                        showPassword
                          ? 'text'
                          : 'password'
                      }
                      autoComplete={
                        isSignup
                          ? 'new-password'
                          : 'current-password'
                      }
                      placeholder={
                        isSignup
                          ? 'At least 8 characters'
                          : 'Enter your password'
                      }
                      value={password}
                      disabled={loading}
                      required
                      maxLength={128}
                      onChange={(event) => {
                        setPassword(event.target.value)
                        clearErrors()
                      }}
                      className={`${inputClass} pr-14`}
                    />

                    {/* Show and hide password */}

                    <button
                      type="button"
                      disabled={loading}
                      aria-label={
                        showPassword
                          ? 'Hide password'
                          : 'Show password'
                      }
                      onClick={() =>
                        setShowPassword(
                          !showPassword
                        )
                      }
                      className="
                        absolute
                        right-4 top-1/2
                        -translate-y-1/2
                        text-slate-400
                        hover:text-green-400
                        transition-colors
                      "
                    >

                      <svg
                        width="18"
                        height="18"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.7"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />

                        <circle
                          cx="12"
                          cy="12"
                          r="3"
                        />

                        {showPassword && (
                          <path d="M3 3l18 18" />
                        )}
                      </svg>

                    </button>

                  </div>

                  {/* Password strength meter */}

                  {isSignup && password && (
                    <div
                      className="
                        mt-1
                        flex items-center
                        gap-3
                      "
                      aria-live="polite"
                    >

                      <div className="flex flex-1 gap-1">

                        {[1, 2, 3, 4].map((i) => (
                          <span
                            key={i}
                            className={`
                              h-1
                              flex-1
                              rounded-full
                              transition-colors
                              ${
                                i <= meter.score
                                  ? meterColor
                                  : 'bg-white/10'
                              }
                            `}
                          />
                        ))}

                      </div>

                      <span className="text-[11px] text-slate-400">
                        {meter.label}
                      </span>

                    </div>
                  )}

                  {isSignup && !password && (
                    <p className="text-[11px] text-slate-500">
                      Use at least 8 characters.
                    </p>
                  )}

                </div>

                {/* Confirm password */}

                {isSignup && (
                  <div className="space-y-1.5">

                    <label
                      htmlFor="auth-confirm-password"
                      className="
                        block
                        text-sm
                        font-medium
                        text-slate-300
                      "
                    >
                      Confirm password
                    </label>

                    <input
                      id="auth-confirm-password"
                      name="confirmPassword"
                      type={
                        showPassword
                          ? 'text'
                          : 'password'
                      }
                      autoComplete="new-password"
                      placeholder="Confirm your password"
                      value={confirmPassword}
                      disabled={loading}
                      required
                      maxLength={128}
                      onChange={(event) => {
                        setConfirmPassword(
                          event.target.value
                        )
                        clearErrors()
                      }}
                      className={inputClass}
                    />

                  </div>
                )}

                {/* Submit button */}

                <button
                  type="submit"
                  disabled={loading}
                  className="
                    flex w-full
                    items-center
                    justify-center
                    gap-2
                    rounded-xl
                    bg-linear-to-r
                    from-green-400
                    to-emerald-500
                    px-4 py-2.5
                    text-sm
                    font-semibold
                    text-slate-950
                    shadow-[0_4px_25px_rgba(74,222,128,0.15)]
                    hover:brightness-110
                    active:scale-[0.98]
                    disabled:opacity-50
                    disabled:cursor-not-allowed
                    transition-all
                    duration-200
                  "
                >

                  {loading && (
                    <span
                      aria-hidden="true"
                      className="
                        h-4 w-4
                        animate-spin
                        rounded-full
                        border-2
                        border-slate-950/30
                        border-t-slate-950
                      "
                    />
                  )}

                  {loading
                    ? isSignup
                      ? 'Creating account...'
                      : 'Signing in...'
                    : isSignup
                      ? 'Create account'
                      : 'Sign in'}

                </button>

              </form>

              {/* Switch authentication mode */}

              <p
                className="
                  mt-3
                  text-center
                  text-xs sm:text-sm
                  text-slate-400
                "
              >

                {isSignup
                  ? 'Already have an account?'
                  : "Don't have an account?"}

                {' '}

                <button
                  type="button"
                  disabled={loading}
                  onClick={() =>
                    changeMode(
                      isSignup
                        ? 'login'
                        : 'signup'
                    )
                  }
                  className="
                    font-medium
                    text-green-400
                    hover:text-green-300
                    transition-colors
                    disabled:opacity-50
                  "
                >
                  {isSignup
                    ? 'Sign in'
                    : 'Sign up'}
                </button>

              </p>

              {/* Security information */}

              <div
                className="
                  mt-3 pt-3
                  flex items-center
                  justify-center
                  gap-2
                  border-t
                  border-white/10
                  text-[11px]
                  text-slate-500
                "
              >

                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="text-green-400"
                  aria-hidden="true"
                >
                  <path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11z" />
                  <path d="m9 12 2 2 4-4" />
                </svg>

                Secure authentication

              </div>

            </div>

            {/* Feature chips */}

            <div
              className="
                mt-3
                flex flex-wrap
                justify-center
                gap-1.5
              "
            >

              {[
                'AI interviews',
                'Coding practice',
                'Voice assistance',
              ].map((feature) => (
                <span
                  key={feature}
                  className="
                    rounded-full
                    border border-white/10
                    bg-white/[0.03]
                    px-2.5 py-1
                    text-[10px]
                    text-slate-400
                  "
                >
                  {feature}
                </span>
              ))}

            </div>

          </section>

        </div>

        {/* =========================
            CENTERED FOOTER
        ========================= */}

        <footer
          className="
            mt-3
            shrink-0
            text-center
            text-[11px]
            text-slate-500
          "
        >
          © {new Date().getFullYear()} InterviewFly.
          All rights reserved.
        </footer>

      </main>

    </div>
  )
}
