import { cn } from '../../lib/utils'

export default function Badge({ children, className, ...props }) {
  return (
    <span
      className={cn(
        'inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border',
        className
      )}
      {...props}
    >
      {children}
    </span>
  )
}
