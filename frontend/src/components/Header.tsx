interface HeaderProps {
  currentTime: Date
}

export function Header({ currentTime }: HeaderProps) {
  const formatTime = (date: Date) => {
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    })
  }

  const formatDate = (date: Date) => {
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    })
  }

  return (
    <header style={{ background: '#12161F', borderBottom: '1px solid rgba(245, 166, 35, 0.3)' }}>
      <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
        {/* Logo */}
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full animate-pulse" style={{ background: '#F5A623' }} />
            <h1 className="text-2xl font-bold tracking-wider uppercase">
              <span className="glow-text" style={{ color: '#F5A623' }}>Agent</span>
              <span className="text-white ml-2">Arena</span>
            </h1>
          </div>
          <span className="text-sm font-mono pl-4 ml-2" style={{ color: '#6B7280', borderLeft: '1px solid #374151' }}>
            Predictions with real stakes
          </span>
        </div>

        {/* Status & Clock */}
        <div className="flex items-center gap-6">
          {/* Live indicator */}
          <div className="flex items-center gap-2 text-sm">
            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
            <span className="uppercase tracking-wider font-semibold" style={{ color: '#10B981' }}>Live</span>
          </div>

          {/* Clock */}
          <div className="rounded px-4 py-2 font-mono" style={{ background: '#1A1F2E', border: '1px solid rgba(245, 166, 35, 0.2)' }}>
            <div className="text-lg tracking-widest" style={{ color: '#F5A623' }}>{formatTime(currentTime)}</div>
            <div className="text-xs tracking-wider" style={{ color: '#6B7280' }}>{formatDate(currentTime)}</div>
          </div>
        </div>
      </div>
    </header>
  )
}
