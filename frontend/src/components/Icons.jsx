function Icon({ className = 'h-5 w-5', children }) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      {children}
    </svg>
  )
}

export function SearchIcon({ className }) {
  return (
    <Icon className={className}>
      <circle cx="10.8" cy="10.8" r="6.3" />
      <path d="m15.5 15.5 4.2 4.2" />
    </Icon>
  )
}

export function ArrowRightIcon({ className }) {
  return (
    <Icon className={className}>
      <path d="M4 12h15" />
      <path d="m13 6 6 6-6 6" />
    </Icon>
  )
}

export function MouseIcon({ className }) {
  return (
    <Icon className={className}>
      <path d="M12 3a6.5 6.5 0 0 0-6.5 6.5v5a6.5 6.5 0 0 0 13 0v-5A6.5 6.5 0 0 0 12 3Z" />
      <path d="M12 3v6" />
    </Icon>
  )
}

export function InstagramIcon({ className }) {
  return (
    <Icon className={className}>
      <rect x="3.5" y="3.5" width="17" height="17" rx="4" />
      <circle cx="12" cy="12" r="4" />
      <path d="M17.5 6.5h.01" />
    </Icon>
  )
}

export function FacebookIcon({ className }) {
  return (
    <Icon className={className}>
      <path d="M14.5 21v-8h3l.5-3h-3.5V8c0-.9.4-1.5 1.6-1.5H18V3.7c-.7-.1-1.5-.2-2.5-.2-2.7 0-4.5 1.6-4.5 4.6V10H8v3h3v8h3.5Z" />
    </Icon>
  )
}

export function XSocialIcon({ className }) {
  return (
    <Icon className={className}>
      <path d="m4 4 16 16M20 4 4 20" />
      <path d="M4.5 4h4l11 16h-4L4.5 4Z" />
    </Icon>
  )
}

export function YouTubeIcon({ className }) {
  return (
    <Icon className={className}>
      <path d="M21 8.2a2.6 2.6 0 0 0-1.8-1.9C17.6 5.8 12 5.8 12 5.8s-5.6 0-7.2.5A2.6 2.6 0 0 0 3 8.2a26 26 0 0 0-.4 3.8 26 26 0 0 0 .4 3.8 2.6 2.6 0 0 0 1.8 1.9c1.6.5 7.2.5 7.2.5s5.6 0 7.2-.5a2.6 2.6 0 0 0 1.8-1.9 26 26 0 0 0 .4-3.8 26 26 0 0 0-.4-3.8Z" />
      <path d="m10 9 5 3-5 3V9Z" />
    </Icon>
  )
}

export function CheckIcon({ className }) {
  return (
    <Icon className={className}>
      <path d="M5 12.5 9.5 17 19 7" />
    </Icon>
  )
}

export function ClockIcon({ className }) {
  return (
    <Icon className={className}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </Icon>
  )
}

export function AlertIcon({ className }) {
  return (
    <Icon className={className}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 8v5" />
      <path d="M12 16.5h.01" />
    </Icon>
  )
}

export function FilterIcon({ className }) {
  return (
    <Icon className={className}>
      <path d="M4 6h16" />
      <path d="M7 12h10" />
      <path d="M10 18h4" />
    </Icon>
  )
}

export function CloseIcon({ className }) {
  return (
    <Icon className={className}>
      <path d="M6 6l12 12" />
      <path d="M18 6 6 18" />
    </Icon>
  )
}

export function ChevronLeftIcon({ className }) {
  return (
    <Icon className={className}>
      <path d="M15 6l-6 6 6 6" />
    </Icon>
  )
}

export function ChevronRightIcon({ className }) {
  return (
    <Icon className={className}>
      <path d="M9 6l6 6-6 6" />
    </Icon>
  )
}

export function TrashIcon({ className }) {
  return (
    <Icon className={className}>
      <path d="M4 7h16" />
      <path d="M9 7V5h6v2" />
      <path d="M6 7l1 13h10l1-13" />
      <path d="M10 11v5" />
      <path d="M14 11v5" />
    </Icon>
  )
}

export function MapPinIcon({ className }) {
  return (
    <Icon className={className}>
      <path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11Z" />
      <circle cx="12" cy="10" r="2.5" />
    </Icon>
  )
}

export function PackageIcon({ className }) {
  return (
    <Icon className={className}>
      <path d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3Z" />
      <path d="M12 12l8-4.5" />
      <path d="M12 12v9" />
      <path d="M12 12 4 7.5" />
    </Icon>
  )
}

export function ShieldIcon({ className }) {
  return (
    <Icon className={className}>
      <path d="M12 3l7 3v6c0 4.5-3 7.8-7 9-4-1.2-7-4.5-7-9V6l7-3Z" />
      <path d="M9 12.2l2 2 4-4.2" />
    </Icon>
  )
}

export function TruckIcon({ className }) {
  return (
    <Icon className={className}>
      <path d="M3 7h11v10H3Z" />
      <path d="M14 10h4l3 3v4h-7Z" />
      <circle cx="7.5" cy="17.5" r="1.8" />
      <circle cx="17.5" cy="17.5" r="1.8" />
    </Icon>
  )
}

export function HomeIcon({ className }) {
  return (
    <Icon className={className}>
      <path d="M3.5 10.5 12 3.5l8.5 7" />
      <path d="M6 9.5V20h12V9.5" />
      <path d="M10 20v-5.5h4V20" />
    </Icon>
  )
}

export function GridIcon({ className }) {
  return (
    <Icon className={className}>
      <path d="M4 4h6.5v6.5H4Z" />
      <path d="M13.5 4H20v6.5h-6.5Z" />
      <path d="M4 13.5h6.5V20H4Z" />
      <path d="M13.5 13.5H20V20h-6.5Z" />
    </Icon>
  )
}

export function UserIcon({ className }) {
  return (
    <Icon className={className}>
      <circle cx="12" cy="8" r="4" />
      <path d="M4.5 20a7.5 7.5 0 0 1 15 0" />
    </Icon>
  )
}

export function LogOutIcon({ className }) {
  return (
    <Icon className={className}>
      <path d="M10 4H5v16h5" />
      <path d="M14 8l4 4-4 4" />
      <path d="M9 12h9" />
    </Icon>
  )
}
