import RegisterForm from '@/features/auth/components/RegisterForm'
import { Link } from 'react-router-dom'

export default function RegisterPage() {
  return (
    <>
      <h2 className="text-2xl font-bold text-center mb-6">Create your account</h2>
      <RegisterForm />
      <p className="text-center mt-4 text-sm">
        Already have an account? <Link to="/login" className="text-primary-600">Log in</Link>
      </p>
    </>
  )
}