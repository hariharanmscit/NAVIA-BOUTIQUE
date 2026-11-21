import { Link } from 'react-router-dom'
import { EmptyState } from '../components/ui'

export default function NotFound() {
  return <div className="container page"><EmptyState icon="search" title="Page not found" text="The page you're looking for doesn't exist." action={<Link to="/" className="btn btn-primary">Go home</Link>} /></div>
}
