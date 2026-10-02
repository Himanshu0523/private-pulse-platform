import RegisterForm from '@/features/auth/components/RegisterForm'
import { Link } from 'react-router-dom'

export default function RegisterPage() {
  return (
    <div className="w-full max-w-md mx-auto py-8 px-4">
      <div className="text-center">
        <h2 className="text-3xl font-extrabold tracking-tight text-[var(--pulse-text)]">
          Create your account
        </h2>
        <p className="mt-2 text-sm text-[var(--pulse-text-secondary)]">
          Set up a private space for your team.
        </p>
      </div>

      <div className="mt-8">
        <RegisterForm />
      </div>

      <p className="mt-8 text-center text-sm text-[var(--pulse-text-secondary)]">
        Already have an account?{' '}
        <Link 
          to="/login" 
          className="font-semibold text-[var(--pulse-primary-hover)] hover:underline"
        >
          Log in
        </Link>
      </p>
    </div>
  )
}