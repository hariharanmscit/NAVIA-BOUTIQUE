import { Link } from 'react-router-dom'
import AuthLayout from './AuthLayout'
import Icon from '../components/Icon'

export default function ResetPassword() {
  return (
    <AuthLayout title="Forgot your password?" footer={<Link to="/login">Back to sign in</Link>}>
      <div className="notice notice-info"><Icon name="info" size={18} /> Email-based password reset isn&apos;t enabled on this store yet.</div>
      <p className="muted">Please contact the Navia Boutique team and an administrator will reset your password for you.</p>
    </AuthLayout>
  )
}
