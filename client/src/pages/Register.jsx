import RegisterForm from '@/features/auth/components/RegisterForm'
import { Link } from 'react-router-dom'

export default function RegisterPage() {
  return (
    <div>
      <div className="text-center">
        <h2 className="text-4xl font-bold tracking-tight text-text">
          Create your account
        </h2>
        <p className="mt-3 text-muted">
          Sign up to start collaborating in real-time.
        </p>
      </div>

      <div className="mt-8">
        <RegisterForm />
      </div>

      <p className="mt-8 text-center text-sm text-muted">
        Already have an account?{' '}
        <Link 
          to="/login" 
          className="font-semibold text-primary transition-colors hover:text-primaryHover"
        >
          Log in
        </Link>
      </p>
    </div>
  )
}