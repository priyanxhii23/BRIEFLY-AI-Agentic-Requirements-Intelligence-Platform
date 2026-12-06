export default function Wordmark({ onClick }: { onClick?: () => void }) {
  return (
    <button onClick={onClick} className="group flex items-center gap-2.5 rounded-full px-1 py-1" aria-label="BRIEFLY AI home">
      <svg width="30" height="30" viewBox="0 0 30 30" aria-hidden>
        <circle cx="15" cy="15" r="13" fill="none" stroke="var(--periwinkle)" strokeWidth="1.2" strokeDasharray="2 3" />
        <circle cx="15" cy="15" r="5" fill="var(--peach)" />
        <circle cx="5" cy="10" r="2" fill="var(--powder)" />
        <circle cx="24" cy="21" r="2.2" fill="var(--lavender)" stroke="var(--periwinkle)" strokeWidth=".8" />
        <line x1="6.5" y1="10.8" x2="11" y2="13.5" stroke="var(--periwinkle)" strokeWidth=".9" />
        <line x1="19.2" y1="17.6" x2="22.4" y2="20" stroke="var(--periwinkle)" strokeWidth=".9" />
      </svg>
      <span className="font-display text-[1.35rem] leading-none tracking-tight text-ink">briefly</span>
    </button>
  );
}
