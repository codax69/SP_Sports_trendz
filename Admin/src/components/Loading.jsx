export default function Loading({ label = 'Loading...' }) {
  return (
    <div className="flex min-h-40 items-center justify-center p-6 text-muted" role="status">
      {label}
    </div>
  )
}
