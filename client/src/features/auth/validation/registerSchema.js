import { z } from 'zod'

export const registerSchema = z.object({
  displayName: z.string().min(2, 'Name is required'),
  email: z.string().email('Invalid email'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
})