const TONES = {
  neon: 'text-[#c4b5fd]', cyan: 'text-cyan', ok: 'text-ok', warn: 'text-warn', volt: 'text-volt',
}

export default function StatCard({ label, value, icon: Icon, tone = 'neon', hint }) {
  return (
    <div className="panel panel-hover p-5">
      <div className="flex items-start justify-between">
        <span className="display text-[.72rem] tracking-wider text-mute font-semibold">{label}</span>
        {Icon && <Icon size={18} className={TONES[tone]} />}
      </div>
      <div className={`display text-2xl md:text-[1.7rem] font-bold mt-3 ${TONES[tone]}`}>{value}</div>
      {hint && <div className="text-xs text-mute mt-1">{hint}</div>}
    </div>
  )
}
