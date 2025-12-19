export function NalpIcon({ className = "w-6 h-6" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/* Chat bubble with @ symbol - inspired by nalp.png */}
      <path
        d="M50 10C28.46 10 11 25.67 11 45c0 11.33 6.31 21.42 16 27.71V85l12.29-7.38C43.04 79.21 46.44 80 50 80c21.54 0 39-15.67 39-35S71.54 10 50 10z"
        fill="#a8d5ba"
        opacity="0.8"
      />
      <path
        d="M50 10C28.46 10 11 25.67 11 45c0 11.33 6.31 21.42 16 27.71V85l12.29-7.38C43.04 79.21 46.44 80 50 80c21.54 0 39-15.67 39-35S71.54 10 50 10z"
        stroke="#7dbfa0"
        strokeWidth="3"
        fill="none"
      />
      {/* @ symbol */}
      <circle cx="50" cy="42" r="14" stroke="#7dbfa0" strokeWidth="3" fill="none" />
      <path
        d="M64 42c0 7.73-6.27 14-14 14-7.73 0-14-6.27-14-14s6.27-14 14-14c7.73 0 14 6.27 14 14z M64 42v6c0 3.31 2.69 6 6 6s6-2.69 6-6V42c0-11.05-8.95-20-20-20s-20 8.95-20 20"
        stroke="#7dbfa0"
        strokeWidth="3"
        fill="none"
        strokeLinecap="round"
      />
      <circle cx="50" cy="42" r="3" fill="#7dbfa0" />
    </svg>
  )
}
